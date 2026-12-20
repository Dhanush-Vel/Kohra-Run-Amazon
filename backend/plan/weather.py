"""Open-Meteo hourly weather client with in-memory TTL caching."""

from __future__ import annotations

import time
from datetime import datetime
from typing import Any

import requests

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
CACHE_TTL_SECONDS = 900  # 15 minutes

_CACHE: dict[tuple[float, float, str], tuple[float, list[dict[str, Any]]]] = {}


def _safe_float(val: Any) -> float | None:
    if val is None:
        return None
    try:
        return float(val)
    except (TypeError, ValueError):
        return None


def fetch_forecast(
    lat: float,
    lng: float,
    start_time: str,
    timeout_s: float = 8.0,
) -> list[dict[str, Any]]:
    """Fetch hourly visibility, temperature, humidity, and dew point from Open-Meteo."""
    target_date = datetime.fromisoformat(start_time).date().isoformat()
    cache_key = (round(float(lat), 2), round(float(lng), 2), target_date)

    now = time.time()
    cached = _CACHE.get(cache_key)
    if cached and (now - cached[0]) < CACHE_TTL_SECONDS:
        return cached[1]

    params = {
        "latitude": lat,
        "longitude": lng,
        "hourly": "visibility,temperature_2m,relative_humidity_2m,dew_point_2m",
        "timezone": "auto",
        "forecast_days": 3,
    }
    resp = requests.get(OPEN_METEO_URL, params=params, timeout=timeout_s)
    resp.raise_for_status()
    data = resp.json()

    hourly = data.get("hourly", {})
    times = hourly.get("time") or []
    vis_list = hourly.get("visibility") or []
    temp_list = hourly.get("temperature_2m") or []
    rh_list = hourly.get("relative_humidity_2m") or []
    dew_list = hourly.get("dew_point_2m") or []

    parsed: list[dict[str, Any]] = []
    for idx, iso_ts in enumerate(times):
        if not isinstance(iso_ts, str) or not iso_ts.startswith(target_date):
            continue
        hour_part = iso_ts.split("T")[1][:5] if "T" in iso_ts else "00:00"
        parsed.append(
            {
                "hour": hour_part,
                "visibilityM": _safe_float(vis_list[idx]) if idx < len(vis_list) else None,
                "tempC": _safe_float(temp_list[idx]) if idx < len(temp_list) else None,
                "humidityPct": _safe_float(rh_list[idx]) if idx < len(rh_list) else None,
                "dewPointC": _safe_float(dew_list[idx]) if idx < len(dew_list) else None,
            }
        )

    # Fallback if target_date is outside Open-Meteo's forecast window
    if not parsed and times:
        for idx in range(min(24, len(times))):
            iso_ts = str(times[idx])
            hour_part = iso_ts.split("T")[1][:5] if "T" in iso_ts else f"{idx:02d}:00"
            parsed.append(
                {
                    "hour": hour_part,
                    "visibilityM": _safe_float(vis_list[idx]) if idx < len(vis_list) else None,
                    "tempC": _safe_float(temp_list[idx]) if idx < len(temp_list) else None,
                    "humidityPct": _safe_float(rh_list[idx]) if idx < len(rh_list) else None,
                    "dewPointC": _safe_float(dew_list[idx]) if idx < len(dew_list) else None,
                }
            )

    _CACHE[cache_key] = (now, parsed)
    return parsed
