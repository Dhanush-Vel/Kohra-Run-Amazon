"""Idempotent demo account and sample plans seeding for ephemeral serverless storage."""

from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any

from plan.auth import hash_password
from plan.brief import _build_template_brief
from plan.db import create_user_sql, get_user_by_email_sql
from plan.planner import plan as compute_plan
from plan.store import list_plans, save_plan

_DEMO_CITIES: list[dict[str, Any]] = [
    {
        "planId": "demo-chennai-01",
        "city": "Chennai",
        "startTime": "2026-12-20T06:00:00+05:30",
        "language": "en",
        "depot": {"lat": 13.0827, "lng": 80.2707},
        "stops": [
            {"id": "s1", "name": "Triplicane High Rd", "lat": 13.0588, "lng": 80.2756, "roadType": "open_road", "windowStart": "06:00", "windowEnd": "10:00", "serviceMinutes": 8},
            {"id": "s2", "name": "Mylapore Luz Corner", "lat": 13.0368, "lng": 80.2676, "roadType": "open_road", "windowStart": "06:00", "windowEnd": "10:30", "serviceMinutes": 8},
            {"id": "s3", "name": "T. Nagar Pondy Bazaar", "lat": 13.0418, "lng": 80.2341, "roadType": "highway", "windowStart": "06:00", "windowEnd": "10:30", "serviceMinutes": 8},
            {"id": "s4", "name": "Guindy Industrial Estate", "lat": 13.0067, "lng": 80.2206, "roadType": "dense_cluster", "windowStart": "07:00", "windowEnd": "11:00", "serviceMinutes": 5},
            {"id": "s5", "name": "Adyar Gandhi Nagar", "lat": 13.0063, "lng": 80.2574, "roadType": "dense_cluster", "windowStart": "07:00", "windowEnd": "11:00", "serviceMinutes": 5},
            {"id": "s6", "name": "ECR Thiruvanmiyur", "lat": 12.9830, "lng": 80.2594, "roadType": "open_road", "windowStart": "07:00", "windowEnd": "11:30", "serviceMinutes": 5},
            {"id": "s7", "name": "Velachery Bypass", "lat": 12.9756, "lng": 80.2207, "roadType": "dense_cluster", "windowStart": "07:00", "windowEnd": "11:30", "serviceMinutes": 6},
            {"id": "s8", "name": "OMR Sholinganallur", "lat": 12.9010, "lng": 80.2279, "roadType": "highway", "windowStart": "07:30", "windowEnd": "12:00", "serviceMinutes": 6},
            {"id": "s9", "name": "Porur Bypass", "lat": 13.0382, "lng": 80.1565, "roadType": "highway", "windowStart": "07:30", "windowEnd": "12:30", "serviceMinutes": 6},
        ],
    },
    {
        "planId": "demo-delhi-02",
        "city": "Delhi",
        "startTime": "2026-12-20T06:00:00+05:30",
        "language": "hi",
        "depot": {"lat": 28.6139, "lng": 77.2090},
        "stops": [
            {"id": "d1", "name": "Connaught Place", "lat": 28.6315, "lng": 77.2167, "roadType": "dense_cluster", "windowStart": "06:00", "windowEnd": "09:30", "serviceMinutes": 6},
            {"id": "d2", "name": "Karol Bagh", "lat": 28.6519, "lng": 77.1909, "roadType": "dense_cluster", "windowStart": "06:00", "windowEnd": "10:00", "serviceMinutes": 6},
            {"id": "d3", "name": "Dhaula Kuan Ring Rd", "lat": 28.5921, "lng": 77.1617, "roadType": "highway", "windowStart": "06:30", "windowEnd": "11:00", "serviceMinutes": 8},
            {"id": "d4", "name": "Dwarka Sector 10", "lat": 28.5823, "lng": 77.0500, "roadType": "open_road", "windowStart": "07:00", "windowEnd": "11:30", "serviceMinutes": 7},
            {"id": "d5", "name": "Noida Link Road", "lat": 28.6020, "lng": 77.2940, "roadType": "highway", "windowStart": "07:30", "windowEnd": "12:00", "serviceMinutes": 7},
        ],
    },
    {
        "planId": "demo-lucknow-03",
        "city": "Lucknow",
        "startTime": "2026-12-20T06:00:00+05:30",
        "language": "en",
        "depot": {"lat": 26.8467, "lng": 80.9462},
        "stops": [
            {"id": "l1", "name": "Hazratganj Market", "lat": 26.8500, "lng": 80.9499, "roadType": "dense_cluster", "windowStart": "06:00", "windowEnd": "09:30", "serviceMinutes": 6},
            {"id": "l2", "name": "Aminabad Chowk", "lat": 26.8458, "lng": 80.9277, "roadType": "dense_cluster", "windowStart": "06:00", "windowEnd": "10:00", "serviceMinutes": 6},
            {"id": "l3", "name": "Gomti Nagar Vibhuti", "lat": 26.8620, "lng": 81.0020, "roadType": "open_road", "windowStart": "07:00", "windowEnd": "11:00", "serviceMinutes": 7},
            {"id": "l4", "name": "Shaheed Path", "lat": 26.8012, "lng": 80.9911, "roadType": "highway", "windowStart": "07:30", "windowEnd": "12:00", "serviceMinutes": 8},
        ],
    },
]

_SEEDED = False


def ensure_demo_seeded(forecast_fn, disclaimer: str) -> None:
    """Seed a demo account and 3 demo plans idempotently on Vercel/demo startups."""
    global _SEEDED
    if _SEEDED:
        return
    if not (os.environ.get("VERCEL") or os.environ.get("SEED_DEMO_DATA", "").strip().lower() == "true"):
        return

    try:
        if not get_user_by_email_sql("demo@kohrarun.in"):
            create_user_sql(
                "usr_demo_01",
                "Demo Dispatcher",
                "demo@kohrarun.in",
                hash_password("kohra2026"),
                "dispatcher",
            )
    except Exception:
        pass

    try:
        if not list_plans(limit=1):
            for sample in _DEMO_CITIES:
                forecast = forecast_fn(sample["startTime"])
                result = compute_plan(
                    sample["stops"], forecast, sample["startTime"], sample["depot"]
                )
                brief_text = _build_template_brief(
                    result, sample["language"], sample["city"]
                )
                save_plan(
                    {
                        "planId": sample["planId"],
                        "city": sample["city"],
                        "startTime": sample["startTime"],
                        "language": sample["language"],
                        "depot": sample["depot"],
                        "stops": sample["stops"],
                        "original": result["original"],
                        "optimized": result["optimized"],
                        "hourlyForecast": result["hourlyForecast"],
                        "flags": result["flags"],
                        "warmBreak": result["warmBreak"],
                        "brief": brief_text,
                        "briefSource": "template",
                        "weatherSource": "simulated",
                        "createdAt": datetime.now(timezone.utc).isoformat(),
                        "disclaimer": disclaimer,
                    }
                )
    except Exception:
        pass

    _SEEDED = True
