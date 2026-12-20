"""Unit tests for Tier 2 modules: Departure Finder, Fleet Dispatch, and Assistant."""

import json
from pathlib import Path

from plan.assistant import answer_question
from plan.departure import find_safe_departures
from plan.fleet import dispatch_fleet
from plan.handler import _simulated_fog_forecast, lambda_handler

SAMPLE_DIR = Path(__file__).resolve().parents[2] / "sample-data"


def test_departure_finder_recommends_safe_window():
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    forecast = _simulated_fog_forecast(sample["startTime"])
    res = find_safe_departures(sample["stops"], forecast, sample["startTime"], sample["depot"])
    assert len(res["points"]) == 33  # 04:00 to 12:00 every 15m
    assert res["recommended"]["stopsInDanger"] == 0


def test_fleet_dispatch_splits_across_riders():
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    forecast = _simulated_fog_forecast(sample["startTime"])
    res = dispatch_fleet(sample["stops"], forecast, sample["startTime"], sample["depot"], num_riders=3)
    assert len(res["riders"]) == 3
    assert sum(r["stopCount"] for r in res["riders"]) == len(sample["stops"])
    assert len(res["leaderboard"]) == 3


def test_assistant_answers_with_evidence():
    sample = json.loads((SAMPLE_DIR / "stops_chennai.json").read_text(encoding="utf-8"))
    sample["simulateFog"] = True
    plan_resp = lambda_handler(
        {
            "requestContext": {"http": {"method": "POST", "path": "/plan"}},
            "body": json.dumps(sample),
        }
    )
    plan_data = json.loads(plan_resp["body"])

    ans = answer_question("Which stop is riskiest?", plan_data)
    assert ans["source"] == "deterministic-tools"
    assert len(ans["evidence"]) >= 2

    ans_time = answer_question("When is the safest time to leave?", plan_data)
    assert "200 m" in ans_time["answer"]
