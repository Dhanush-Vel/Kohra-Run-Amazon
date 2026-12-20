"""Tests for Lambda handler, input validation, brief fallback, store, and nudge preview."""

import json
import os
from pathlib import Path

from plan.handler import lambda_handler

SAMPLE_DIR = Path(__file__).resolve().parents[2] / "sample-data"


def test_chennai_sample_reduces_danger_from_3_to_0():
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    sample["simulateFog"] = True

    event = {
        "requestContext": {"http": {"method": "POST", "path": "/plan"}},
        "body": json.dumps(sample),
    }
    resp = lambda_handler(event)
    assert resp["statusCode"] == 200
    data = json.loads(resp["body"])

    assert data["original"]["stopsInDanger"] == 3
    assert data["optimized"]["stopsInDanger"] == 0
    assert data["weatherSource"] == "simulated"
    assert data["briefSource"] == "template"
    assert "decision aid" in data["disclaimer"].lower()

    # Verify GET /plan/{planId}
    get_event = {
        "requestContext": {"http": {"method": "GET", "path": f"/plan/{data['planId']}"}},
        "pathParameters": {"planId": data["planId"]},
    }
    get_resp = lambda_handler(get_event)
    assert get_resp["statusCode"] == 200
    fetched = json.loads(get_resp["body"])
    assert fetched["planId"] == data["planId"]


def test_brief_provider_fallback_when_bedrock_or_ollama_unavailable(monkeypatch):
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    sample["simulateFog"] = True

    for provider in ("bedrock", "ollama"):
        monkeypatch.setenv("BRIEF_PROVIDER", provider)
        event = {
            "requestContext": {"http": {"method": "POST", "path": "/plan"}},
            "body": json.dumps(sample),
        }
        resp = lambda_handler(event)
        assert resp["statusCode"] == 200
        data = json.loads(resp["body"])
        assert data["briefSource"] == "template"
        assert "1." in data["brief"]


def test_nudge_returns_simulated_preview_when_disabled(monkeypatch):
    monkeypatch.setenv("ENABLE_NUDGES", "false")
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    sample["simulateFog"] = True

    create_resp = lambda_handler(
        {
            "requestContext": {"http": {"method": "POST", "path": "/plan"}},
            "body": json.dumps(sample),
        }
    )
    plan_id = json.loads(create_resp["body"])["planId"]

    nudge_resp = lambda_handler(
        {
            "requestContext": {"http": {"method": "POST", "path": f"/plan/{plan_id}/nudge"}},
            "pathParameters": {"planId": plan_id},
        }
    )
    assert nudge_resp["statusCode"] == 200
    nudge_data = json.loads(nudge_resp["body"])
    assert nudge_data["simulated"] is True
    assert "preview" in nudge_data
    assert "Chennai" in nudge_data["preview"]["subject"]


def test_tamil_brief_fallback():
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    sample["simulateFog"] = True
    sample["language"] = "ta"

    event = {
        "requestContext": {"http": {"method": "POST", "path": "/plan"}},
        "body": json.dumps(sample),
    }
    resp = lambda_handler(event)
    assert resp["statusCode"] == 200
    data = json.loads(resp["body"])
    assert data["briefSource"] == "template"
    assert "பனி" in data["brief"]


def test_validation_rejects_over_12_stops():
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    sample["stops"] = sample["stops"] + sample["stops"][:4]  # 13 stops
    event = {
        "requestContext": {"http": {"method": "POST", "path": "/plan"}},
        "body": json.dumps(sample),
    }
    resp = lambda_handler(event)
    assert resp["statusCode"] == 400
    assert "12" in json.loads(resp["body"])["error"]
