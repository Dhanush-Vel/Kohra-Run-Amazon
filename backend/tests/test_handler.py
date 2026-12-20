"""Tests for Lambda handler, auth, SQLite persistence, alerts, and fallbacks."""

import json
from pathlib import Path

import pytest

from plan.auth import hash_password, verify_password
from plan.handler import lambda_handler

SAMPLE_DIR = Path(__file__).resolve().parents[2] / "sample-data"


@pytest.fixture(autouse=True)
def isolated_db(tmp_path, monkeypatch):
    db_file = tmp_path / "test_kohra.db"
    monkeypatch.setenv("KOHRA_DB_PATH", str(db_file))
    monkeypatch.setenv("REQUIRE_LOGIN", "false")
    monkeypatch.setenv("BRIEF_PROVIDER", "template")
    yield


def test_health_endpoint():
    resp = lambda_handler(
        {"requestContext": {"http": {"method": "GET", "path": "/health"}}}
    )
    assert resp["statusCode"] == 200
    data = json.loads(resp["body"])
    assert data["status"] == "ok"


def test_chennai_sample_reduces_danger_from_3_to_0():
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    sample["simulateFog"] = True

    resp = lambda_handler(
        {
            "requestContext": {"http": {"method": "POST", "path": "/plan"}},
            "body": json.dumps(sample),
        }
    )
    assert resp["statusCode"] == 200
    data = json.loads(resp["body"])
    assert data["original"]["stopsInDanger"] == 3
    assert data["optimized"]["stopsInDanger"] == 0
    assert data["weatherSource"] == "simulated"
    assert data["briefSource"] == "template"

    # Verify SQLite persistence via GET /plan/{planId} and GET /plans
    get_resp = lambda_handler(
        {
            "requestContext": {"http": {"method": "GET", "path": f"/plan/{data['planId']}"}},
        }
    )
    assert get_resp["statusCode"] == 200
    assert json.loads(get_resp["body"])["planId"] == data["planId"]

    list_resp = lambda_handler(
        {"requestContext": {"http": {"method": "GET", "path": "/plans"}}}
    )
    assert len(json.loads(list_resp["body"])["plans"]) == 1


def test_auth_scrypt_hashing_and_signup_login():
    hashed = hash_password("winter2026")
    assert hashed.startswith("scrypt$")
    assert verify_password("winter2026", hashed) is True
    assert verify_password("wrong", hashed) is False

    signup_resp = lambda_handler(
        {
            "requestContext": {"http": {"method": "POST", "path": "/auth/signup"}},
            "body": json.dumps(
                {
                    "name": "Ravi Rider",
                    "email": "ravi@example.com",
                    "password": "password123",
                    "role": "rider",
                }
            ),
        }
    )
    assert signup_resp["statusCode"] == 201
    token = json.loads(signup_resp["body"])["token"]

    me_resp = lambda_handler(
        {
            "requestContext": {"http": {"method": "GET", "path": "/auth/me"}},
            "headers": {"Authorization": f"Bearer {token}"},
        }
    )
    assert me_resp["statusCode"] == 200
    assert json.loads(me_resp["body"])["user"]["email"] == "ravi@example.com"


def test_brief_provider_fallback_when_bedrock_or_ollama_unavailable(monkeypatch):
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    sample["simulateFog"] = True

    for provider in ("bedrock", "ollama"):
        monkeypatch.setenv("BRIEF_PROVIDER", provider)
        resp = lambda_handler(
            {
                "requestContext": {"http": {"method": "POST", "path": "/plan"}},
                "body": json.dumps(sample),
            }
        )
        assert resp["statusCode"] == 200
        data = json.loads(resp["body"])
        assert data["briefSource"] == "template"


def test_hindi_and_tamil_brief_fallbacks():
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    sample["simulateFog"] = True

    for lang, marker in (("ta", "பனி"), ("hi", "कोहरा")):
        sample["language"] = lang
        resp = lambda_handler(
            {
                "requestContext": {"http": {"method": "POST", "path": "/plan"}},
                "body": json.dumps(sample),
            }
        )
        assert resp["statusCode"] == 200
        assert marker in json.loads(resp["body"])["brief"]


def test_nudge_and_sos_create_alerts():
    sos_resp = lambda_handler(
        {
            "requestContext": {"http": {"method": "POST", "path": "/checkins"}},
            "body": json.dumps({"riderName": "Arjun", "city": "Delhi", "status": "sos"}),
        }
    )
    assert sos_resp["statusCode"] == 201
    assert json.loads(sos_resp["body"])["alert"]["severity"] == "critical"

    alerts_resp = lambda_handler(
        {"requestContext": {"http": {"method": "GET", "path": "/alerts"}}}
    )
    assert len(json.loads(alerts_resp["body"])["alerts"]) == 1


def test_validation_rejects_over_12_stops():
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    sample["stops"] = sample["stops"] + sample["stops"][:4]
    resp = lambda_handler(
        {
            "requestContext": {"http": {"method": "POST", "path": "/plan"}},
            "body": json.dumps(sample),
        }
    )
    assert resp["statusCode"] == 400
    assert "12" in json.loads(resp["body"])["error"]
