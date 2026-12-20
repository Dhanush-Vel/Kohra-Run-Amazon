"""Pure fog-aware route planning logic (no AWS or network calls)."""

from __future__ import annotations

import math
from datetime import datetime, timedelta
from typing import Any

ROAD_WEIGHTS: dict[str, float] = {
    "highway": 1.5,
    "open_road": 1.2,
    "dense_cluster": 0.6,
}

BASE_SPEED_KMH = 25.0
DANGEROUS_VISIBILITY_M = 200.0
DEFAULT_VISIBILITY_M = 1000.0
DEFAULT_TEMP_C = 15.0


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Return great-circle distance in kilometers between two coordinates."""
    r = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)
    a = (
        math.sin(d_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    )
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def visibility_factor(visibility_m: float) -> float:
    """Return risk factor based on visibility in meters."""
    if visibility_m < 200.0:
        return 1.0
    if visibility_m < 500.0:
        return 0.6
    if visibility_m < 1000.0:
        return 0.3
    return 0.0


def speed_multiplier(visibility_m: float) -> float:
    """Return travel-time multiplier for low visibility."""
    if visibility_m < 200.0:
        return 1.4
    if visibility_m < 500.0:
        return 1.2
    return 1.0


def cold_factor(temp_c: float) -> float:
    """Return small risk penalty when temperature is below 8 C."""
    return 0.15 if temp_c < 8.0 else 0.0


def _parse_hhmm(hhmm: str, base_date: datetime) -> datetime:
    parts = hhmm.strip().split(":")
    hour = int(parts[0])
    minute = int(parts[1])
    return base_date.replace(hour=hour, minute=minute, second=0, microsecond=0)


def _normalize_forecast(
    forecast: list[dict[str, Any]] | None,
) -> dict[int, tuple[float, float]]:
    """Map hour (0-23) -> (visibilityM, tempC) with null/missing handling."""
    raw: dict[int, tuple[float | None, float | None]] = {}
    for entry in forecast or []:
        hour_str = str(entry.get("hour", "")).strip()
        if not hour_str:
            continue
        try:
            hour = int(hour_str.split(":")[0]) % 24
        except (ValueError, IndexError):
            continue
        vis = entry.get("visibilityM")
        temp = entry.get("tempC")
        vis_val = float(vis) if vis is not None else None
        temp_val = float(temp) if temp is not None else None
        raw[hour] = (vis_val, temp_val)

    valid_vis = [(h, v) for h, (v, _) in raw.items() if v is not None]
    valid_temp = [(h, t) for h, (_, t) in raw.items() if t is not None]

    normalized: dict[int, tuple[float, float]] = {}
    for h in range(24):
        vis_val: float | None = raw.get(h, (None, None))[0]
        temp_val: float | None = raw.get(h, (None, None))[1]

        if vis_val is None:
            if valid_vis:
                nearest = min(valid_vis, key=lambda item: abs(item[0] - h))
                vis_val = nearest[1]
            else:
                vis_val = DEFAULT_VISIBILITY_M

        if temp_val is None:
            if valid_temp:
                nearest = min(valid_temp, key=lambda item: abs(item[0] - h))
                temp_val = nearest[1]
            else:
                temp_val = DEFAULT_TEMP_C

        normalized[h] = (vis_val, temp_val)
    return normalized


def _weather_at(
    dt: datetime, forecast_map: dict[int, tuple[float, float]]
) -> tuple[float, float]:
    return forecast_map.get(dt.hour, (DEFAULT_VISIBILITY_M, DEFAULT_TEMP_C))


def evaluate_route(
    order: list[dict[str, Any]],
    forecast_map: dict[int, tuple[float, float]],
    start_dt: datetime,
    depot: dict[str, float],
) -> dict[str, Any]:
    """Simulate a stop sequence and compute ETAs, risk, danger count, and violations."""
    current_dt = start_dt
    prev_lat = float(depot["lat"])
    prev_lng = float(depot["lng"])

    eta_per_stop: dict[str, str] = {}
    stop_details: list[dict[str, Any]] = []
    violations: list[dict[str, Any]] = []
    flags: list[dict[str, str]] = []

    total_risk = 0.0
    stops_in_danger = 0
    violation_penalty = 0.0
    min_temp = 999.0

    for stop in order:
        stop_id = str(stop["id"])
        lat = float(stop["lat"])
        lng = float(stop["lng"])
        road_type = str(stop.get("roadType", "open_road"))
        road_w = ROAD_WEIGHTS.get(road_type, 1.2)
        service_min = int(stop.get("serviceMinutes", 5))

        vis_depart, temp_depart = _weather_at(current_dt, forecast_map)
        dist_km = haversine_km(prev_lat, prev_lng, lat, lng)
        mult = speed_multiplier(vis_depart)
        travel_minutes = (dist_km / BASE_SPEED_KMH) * 60.0 * mult
        arrival_dt = current_dt + timedelta(minutes=travel_minutes)

        # Check time window
        win_start_str = stop.get("windowStart")
        win_end_str = stop.get("windowEnd")
        if win_start_str:
            win_start_dt = _parse_hhmm(win_start_str, start_dt)
            if arrival_dt < win_start_dt:
                early_min = (win_start_dt - arrival_dt).total_seconds() / 60.0
                # Rider waits for window to open
                arrival_dt = win_start_dt
                if early_min > 45:
                    violation_penalty += early_min * 0.005

        if win_end_str:
            win_end_dt = _parse_hhmm(win_end_str, start_dt)
            if arrival_dt > win_end_dt:
                late_min = (arrival_dt - win_end_dt).total_seconds() / 60.0
                violation_penalty += 2.0 + late_min * 0.1
                violations.append(
                    {
                        "stopId": stop_id,
                        "stopName": stop.get("name", stop_id),
                        "eta": arrival_dt.strftime("%H:%M"),
                        "windowEnd": win_end_str,
                        "lateMinutes": round(late_min),
                    }
                )

        vis_eta, temp_eta = _weather_at(arrival_dt, forecast_map)
        min_temp = min(min_temp, temp_eta)
        v_factor = visibility_factor(vis_eta)
        c_factor = cold_factor(temp_eta)
        stop_risk = round(v_factor * road_w + c_factor, 3)
        total_risk += stop_risk

        in_danger = vis_eta < DANGEROUS_VISIBILITY_M
        if in_danger:
            stops_in_danger += 1
            flags.append(
                {
                    "stopId": stop_id,
                    "reason": f"Visibility {int(round(vis_eta))} m at ETA {arrival_dt.strftime('%H:%M')}",
                }
            )

        eta_str = arrival_dt.strftime("%H:%M")
        eta_per_stop[stop_id] = eta_str
        stop_details.append(
            {
                "stopId": stop_id,
                "name": stop.get("name", stop_id),
                "roadType": road_type,
                "eta": eta_str,
                "visibilityM": round(vis_eta),
                "tempC": round(temp_eta, 1),
                "risk": stop_risk,
                "inDanger": in_danger,
            }
        )

        current_dt = arrival_dt + timedelta(minutes=service_min)
        prev_lat, prev_lng = lat, lng

    total_duration_min = (current_dt - start_dt).total_seconds() / 60.0

    # Warm break suggestion if route > 2.5h and temp < 10C
    warm_break = None
    if total_duration_min > 150.0 and min_temp < 10.0 and stop_details:
        target_dt = start_dt + timedelta(minutes=150.0)
        best_detail = min(
            stop_details,
            key=lambda d: abs(
                (_parse_hhmm(d["eta"], start_dt) - target_dt).total_seconds()
            ),
        )
        warm_break = {
            "afterStopId": best_detail["stopId"],
            "afterStopName": best_detail["name"],
            "atTime": best_detail["eta"],
            "durationMinutes": 10,
            "reason": f"Route exceeds 2.5 hours in cold weather ({min_temp:.1f}°C); take a 10-min warm break.",
        }

    return {
        "order": [str(s["id"]) for s in order],
        "stopsInDanger": stops_in_danger,
        "totalRisk": round(total_risk, 3),
        "etaPerStop": eta_per_stop,
        "stopDetails": stop_details,
        "timeWindowViolations": violations,
        "flags": flags,
        "warmBreak": warm_break,
        "totalDurationMinutes": round(total_duration_min),
        "_score": round(total_risk + violation_penalty + total_duration_min * 0.0005, 6),
    }


def _greedy_order(
    stops: list[dict[str, Any]],
    forecast_map: dict[int, tuple[float, float]],
    start_dt: datetime,
    depot: dict[str, float],
) -> list[dict[str, Any]]:
    remaining = list(stops)
    ordered: list[dict[str, Any]] = []
    current_dt = start_dt
    prev_lat = float(depot["lat"])
    prev_lng = float(depot["lng"])

    while remaining:
        best_idx = 0
        best_cost = float("inf")
        vis_depart, _ = _weather_at(current_dt, forecast_map)
        mult = speed_multiplier(vis_depart)

        for idx, stop in enumerate(remaining):
            lat = float(stop["lat"])
            lng = float(stop["lng"])
            dist_km = haversine_km(prev_lat, prev_lng, lat, lng)
            travel_min = (dist_km / BASE_SPEED_KMH) * 60.0 * mult
            arrival_dt = current_dt + timedelta(minutes=travel_min)

            win_penalty = 0.0
            win_start_str = stop.get("windowStart")
            win_end_str = stop.get("windowEnd")
            if win_start_str:
                win_start_dt = _parse_hhmm(win_start_str, start_dt)
                if arrival_dt < win_start_dt:
                    wait_min = (win_start_dt - arrival_dt).total_seconds() / 60.0
                    arrival_dt = win_start_dt
                    win_penalty += wait_min * 0.005
            if win_end_str:
                win_end_dt = _parse_hhmm(win_end_str, start_dt)
                if arrival_dt > win_end_dt:
                    late_min = (arrival_dt - win_end_dt).total_seconds() / 60.0
                    win_penalty += 2.0 + late_min * 0.1

            vis_eta, temp_eta = _weather_at(arrival_dt, forecast_map)
            road_w = ROAD_WEIGHTS.get(str(stop.get("roadType", "open_road")), 1.2)
            step_risk = visibility_factor(vis_eta) * road_w + cold_factor(temp_eta)
            cost = step_risk + win_penalty + travel_min * 0.002

            if cost < best_cost:
                best_cost = cost
                best_idx = idx

        chosen = remaining.pop(best_idx)
        ordered.append(chosen)

        dist_km = haversine_km(prev_lat, prev_lng, float(chosen["lat"]), float(chosen["lng"]))
        travel_min = (dist_km / BASE_SPEED_KMH) * 60.0 * mult
        arrival_dt = current_dt + timedelta(minutes=travel_min)
        if chosen.get("windowStart"):
            win_start_dt = _parse_hhmm(chosen["windowStart"], start_dt)
            if arrival_dt < win_start_dt:
                arrival_dt = win_start_dt
        current_dt = arrival_dt + timedelta(minutes=int(chosen.get("serviceMinutes", 5)))
        prev_lat, prev_lng = float(chosen["lat"]), float(chosen["lng"])

    return ordered


def _two_opt_improve(
    initial_order: list[dict[str, Any]],
    forecast_map: dict[int, tuple[float, float]],
    start_dt: datetime,
    depot: dict[str, float],
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    best_order = list(initial_order)
    best_eval = evaluate_route(best_order, forecast_map, start_dt, depot)
    n = len(best_order)
    if n < 2:
        return best_order, best_eval

    improved = True
    while improved:
        improved = False
        for i in range(n - 1):
            for j in range(i + 1, n):
                candidate = (
                    best_order[:i]
                    + list(reversed(best_order[i : j + 1]))
                    + best_order[j + 1 :]
                )
                cand_eval = evaluate_route(candidate, forecast_map, start_dt, depot)
                if cand_eval["_score"] + 1e-9 < best_eval["_score"]:
                    best_order = candidate
                    best_eval = cand_eval
                    improved = True
                    break
            if improved:
                break

    return best_order, best_eval


def plan(
    stops: list[dict[str, Any]],
    forecast: list[dict[str, Any]] | None,
    start_time: str,
    depot: dict[str, float],
) -> dict[str, Any]:
    """Compute original vs fog-optimized route plan."""
    start_dt = datetime.fromisoformat(start_time)
    forecast_map = _normalize_forecast(forecast)

    original_eval = evaluate_route(stops, forecast_map, start_dt, depot)

    # If original route already has zero risk and zero window violations, keep it unchanged
    if original_eval["totalRisk"] == 0.0 and not original_eval["timeWindowViolations"]:
        optimized_eval = dict(original_eval)
    else:
        greedy_seq = _greedy_order(stops, forecast_map, start_dt, depot)
        _, greedy_opt = _two_opt_improve(greedy_seq, forecast_map, start_dt, depot)
        _, orig_opt = _two_opt_improve(stops, forecast_map, start_dt, depot)

        optimized_eval = (
            greedy_opt if greedy_opt["_score"] <= orig_opt["_score"] else orig_opt
        )
        # Never return a worse route than original
        if original_eval["_score"] <= optimized_eval["_score"]:
            optimized_eval = dict(original_eval)

    # Strip internal _score before returning
    orig_clean = {k: v for k, v in original_eval.items() if k != "_score"}
    opt_clean = {k: v for k, v in optimized_eval.items() if k != "_score"}

    hourly_summary = [
        {
            "hour": f"{h:02d}:00",
            "visibilityM": round(forecast_map[h][0]),
            "tempC": round(forecast_map[h][1], 1),
        }
        for h in range(start_dt.hour, min(start_dt.hour + 8, 24))
    ]

    return {
        "original": orig_clean,
        "optimized": opt_clean,
        "hourlyForecast": hourly_summary,
        "flags": opt_clean["flags"],
        "warmBreak": opt_clean["warmBreak"],
    }
