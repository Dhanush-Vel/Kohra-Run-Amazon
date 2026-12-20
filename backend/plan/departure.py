"""Safe Departure Finder: simulate 04:00-12:00 in 15-min steps."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from plan.planner import plan as compute_plan


def find_safe_departures(
    stops: list[dict[str, Any]],
    forecast: list[dict[str, Any]],
    base_start_time: str,
    depot: dict[str, float],
) -> dict[str, Any]:
    """Simulate start times from 04:00 to 12:00 in 15-min steps."""
    base_dt = datetime.fromisoformat(base_start_time)
    start_cursor = base_dt.replace(hour=4, minute=0, second=0, microsecond=0)
    end_cursor = base_dt.replace(hour=12, minute=0, second=0, microsecond=0)

    points: list[dict[str, Any]] = []
    cur = start_cursor
    while cur <= end_cursor:
        iso = cur.isoformat()
        res = compute_plan(stops, forecast, iso, depot)
        opt = res["optimized"]
        points.append(
            {
                "startTime": cur.strftime("%H:%M"),
                "stopsInDanger": opt["stopsInDanger"],
                "totalRisk": opt["totalRisk"],
                "durationMinutes": opt["totalDurationMinutes"],
                "violations": len(opt.get("timeWindowViolations", [])),
            }
        )
        cur += timedelta(minutes=15)

    best = min(
        points,
        key=lambda p: (p["stopsInDanger"], p["violations"], p["totalRisk"], p["startTime"]),
    )
    return {
        "points": points,
        "recommended": {
            "startTime": best["startTime"],
            "stopsInDanger": best["stopsInDanger"],
            "totalRisk": best["totalRisk"],
            "explanation": (
                f"Departing at {best['startTime']} yields {best['stopsInDanger']} stops in dangerous fog "
                f"(risk score {best['totalRisk']}) while keeping {best['violations']} window violations."
            ),
        },
    }
