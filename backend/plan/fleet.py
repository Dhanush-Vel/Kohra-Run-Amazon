"""Multi-rider fleet dispatch with spatial clustering and per-rider fog optimization."""

from __future__ import annotations

import math
from typing import Any

from plan.planner import plan as compute_plan


def _cluster_stops(
    stops: list[dict[str, Any]],
    depot: dict[str, float],
    num_riders: int,
) -> list[list[dict[str, Any]]]:
    """Assign stops to riders by polar angle around depot for balanced geographic sectors."""
    if num_riders <= 1:
        return [list(stops)]

    d_lat = float(depot["lat"])
    d_lng = float(depot["lng"])
    sorted_stops = sorted(
        stops,
        key=lambda s: math.atan2(float(s["lat"]) - d_lat, float(s["lng"]) - d_lng),
    )

    buckets: list[list[dict[str, Any]]] = [[] for _ in range(num_riders)]
    chunk = max(1, math.ceil(len(sorted_stops) / num_riders))
    for idx, stop in enumerate(sorted_stops):
        b_idx = min(num_riders - 1, idx // chunk)
        buckets[b_idx].append(stop)
    return buckets


def dispatch_fleet(
    stops: list[dict[str, Any]],
    forecast: list[dict[str, Any]],
    start_time: str,
    depot: dict[str, float],
    num_riders: int = 3,
    custom_assignments: dict[str, list[str]] | None = None,
) -> dict[str, Any]:
    """Split stops across 1-6 riders and optimize each rider's route."""
    k = max(1, min(6, int(num_riders)))
    stop_by_id = {str(s["id"]): s for s in stops}

    if custom_assignments:
        buckets: list[list[dict[str, Any]]] = []
        for i in range(k):
            rider_id = f"rider-{i + 1}"
            ids = custom_assignments.get(rider_id, [])
            buckets.append([stop_by_id[sid] for sid in ids if sid in stop_by_id])
    else:
        buckets = _cluster_stops(stops, depot, k)

    riders_out: list[dict[str, Any]] = []
    for i, bucket in enumerate(buckets):
        rider_id = f"rider-{i + 1}"
        rider_name = f"Rider {i + 1}"
        if not bucket:
            riders_out.append(
                {
                    "riderId": rider_id,
                    "riderName": rider_name,
                    "stopCount": 0,
                    "stopsInDanger": 0,
                    "totalRisk": 0.0,
                    "durationMinutes": 0,
                    "order": [],
                    "stopDetails": [],
                }
            )
            continue
        res = compute_plan(bucket, forecast, start_time, depot)
        opt = res["optimized"]
        riders_out.append(
            {
                "riderId": rider_id,
                "riderName": rider_name,
                "stopCount": len(bucket),
                "stopsInDanger": opt["stopsInDanger"],
                "totalRisk": opt["totalRisk"],
                "durationMinutes": opt["totalDurationMinutes"],
                "order": opt["order"],
                "stopDetails": opt["stopDetails"],
            }
        )

    leaderboard = sorted(
        [r for r in riders_out if r["stopCount"] > 0],
        key=lambda r: (r["stopsInDanger"], r["totalRisk"]),
    )
    return {
        "riders": riders_out,
        "leaderboard": [
            {
                "riderId": r["riderId"],
                "riderName": r["riderName"],
                "stopsInDanger": r["stopsInDanger"],
                "totalRisk": r["totalRisk"],
                "stopCount": r["stopCount"],
            }
            for r in leaderboard
        ],
        "totalStopsInDanger": sum(r["stopsInDanger"] for r in riders_out),
    }
