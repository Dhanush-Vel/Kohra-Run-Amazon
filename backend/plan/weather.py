"""Open-Meteo hourly weather client with in-memory TTL caching."""

from __future__ import annotations

import time
from datetime import datetime
from typing import Any

import requests

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
OPEN_METEO_GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
CACHE_TTL_SECONDS = 900  # 15 minutes

_CACHE: dict[tuple[float, float, str], tuple[float, list[dict[str, Any]]]] = {}
_CITY_RISK_CACHE: dict[str, tuple[float, list[dict[str, Any]]]] = {}

DEFAULT_CITIES = [
    {"city": "Delhi", "lat": 28.6139, "lng": 77.2090},
    {"city": "Lucknow", "lat": 26.8467, "lng": 80.9462},
    {"city": "Amritsar", "lat": 31.6340, "lng": 74.8723},
    {"city": "Chennai", "lat": 13.0827, "lng": 80.2707},
    {"city": "Kolkata", "lat": 22.5726, "lng": 88.3639},
    {"city": "Mumbai", "lat": 19.0760, "lng": 72.8777},
    {"city": "Bengaluru", "lat": 12.9716, "lng": 77.5946},
    {"city": "Hyderabad", "lat": 17.3850, "lng": 78.4867},
]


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


def geocode_city(query: str, count: int = 5) -> list[dict[str, Any]]:
    """Search cities via Open-Meteo Geocoding API (no key required)."""
    q = query.strip()
    if len(q) < 2:
        return []
    try:
        resp = requests.get(
            OPEN_METEO_GEOCODE_URL,
            params={"name": q, "count": count, "language": "en", "format": "json"},
            timeout=6.0,
        )
        resp.raise_for_status()
        results = resp.json().get("results") or []
        return [
            {
                "name": r.get("name"),
                "admin1": r.get("admin1", ""),
                "country": r.get("country", ""),
                "lat": r.get("latitude"),
                "lng": r.get("longitude"),
            }
            for r in results
            if r.get("latitude") is not None and r.get("longitude") is not None
        ]
    except Exception:
        return []


def fetch_cities_fog_risk(limit: int = 5) -> list[dict[str, Any]]:
    """Return live morning/current fog risk summary for Indian cities from Open-Meteo."""
    now = time.time()
    cache_key = f"cities_{limit}"
    cached = _CITY_RISK_CACHE.get(cache_key)
    if cached and (now - cached[0]) < CACHE_TTL_SECONDS:
        return cached[1]

    today_iso = datetime.now().date().isoformat() + "T06:00:00+05:30"
    out: list[dict[str, Any]] = []
    for entry in DEFAULT_CITIES[:limit]:
        city_name = entry["city"]
        try:
            hours = fetch_forecast(entry["lat"], entry["lng"], today_iso, timeout_s=4.5)
            morning = [h for h in hours if h["hour"] in ("05:00", "06:00", "07:00", "08:00")]
            sample = morning or hours[:4]
            vis_vals = [h["visibilityM"] for h in sample if h.get("visibilityM") is not None]
            temp_vals = [h["tempC"] for h in sample if h.get("tempC") is not None]
            min_vis = min(vis_vals) if vis_vals else 2000.0
            min_temp = min(temp_vals) if temp_vals else 15.0
            risk_level = "high" if min_vis < 200 else "moderate" if min_vis < 600 else "low"
            out.append(
                {
                    "city": city_name,
                    "lat": entry["lat"],
                    "lng": entry["lng"],
                    "minVisibilityM": round(min_vis),
                    "tempC": round(min_temp, 1),
                    "riskLevel": risk_level,
                    "source": "open-meteo",
                }
            )
        except Exception:
            out.append(
                {
                    "city": city_name,
                    "lat": entry["lat"],
                    "lng": entry["lng"],
                    "minVisibilityM": None,
                    "tempC": None,
                    "riskLevel": "unknown",
                    "source": "offline",
                }
            )

    _CITY_RISK_CACHE[cache_key] = (now, out)
    return out
