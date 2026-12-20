"""Unit tests for pure fog-aware route planner."""

from plan.planner import plan


DEPOT = {"lat": 13.0827, "lng": 80.2707}
START_TIME = "2026-12-20T06:00:00+05:30"


def _fog_morning_forecast():
    # Dense fog (<200m) at 06:00 and 07:00, clearing at 08:00+
    return [
        {"hour": "06:00", "visibilityM": 120, "tempC": 7.0},
        {"hour": "07:00", "visibilityM": 160, "tempC": 7.5},
        {"hour": "08:00", "visibilityM": 600, "tempC": 10.0},
        {"hour": "09:00", "visibilityM": 1500, "tempC": 13.0},
        {"hour": "10:00", "visibilityM": 3000, "tempC": 16.0},
        {"hour": "11:00", "visibilityM": 5000, "tempC": 19.0},
    ]


def _clear_forecast():
    return [
        {"hour": f"{h:02d}:00", "visibilityM": 5000, "tempC": 18.0}
        for h in range(6, 14)
    ]


def test_fog_pushes_open_road_later_and_dense_cluster_earlier():
    forecast = [
        {"hour": "06:00", "visibilityM": 120, "tempC": 7.0},
        {"hour": "07:00", "visibilityM": 1200, "tempC": 11.0},
        {"hour": "08:00", "visibilityM": 2500, "tempC": 14.0},
        {"hour": "09:00", "visibilityM": 4000, "tempC": 17.0},
    ]
    stops = [
        {
            "id": "open1",
            "name": "Outer Highway",
            "lat": 13.0300,
            "lng": 80.2400,
            "roadType": "highway",
            "windowStart": "06:00",
            "windowEnd": "10:00",
            "serviceMinutes": 10,
        },
        {
            "id": "dense1",
            "name": "Near Market 1",
            "lat": 13.0780,
            "lng": 80.2680,
            "roadType": "dense_cluster",
            "windowStart": "06:00",
            "windowEnd": "10:00",
            "serviceMinutes": 20,
        },
        {
            "id": "dense2",
            "name": "Near Market 2",
            "lat": 13.0750,
            "lng": 80.2650,
            "roadType": "dense_cluster",
            "windowStart": "06:00",
            "windowEnd": "10:00",
            "serviceMinutes": 20,
        },
        {
            "id": "dense3",
            "name": "Near Market 3",
            "lat": 13.0720,
            "lng": 80.2620,
            "roadType": "dense_cluster",
            "windowStart": "06:00",
            "windowEnd": "10:00",
            "serviceMinutes": 20,
        },
    ]
    res = plan(stops, forecast, START_TIME, DEPOT)
    opt_order = res["optimized"]["order"]
    assert opt_order[0].startswith("dense"), f"Expected dense cluster first in fog, got {opt_order}"
    assert opt_order.index("open1") > 1, f"Expected highway stop pushed later, got {opt_order}"
    assert res["optimized"]["totalRisk"] < res["original"]["totalRisk"]


def test_time_window_violations_reported():
    stops = [
        {
            "id": "s1",
            "name": "Far Stop Tight Window",
            "lat": 12.8000,
            "lng": 80.2000,
            "roadType": "open_road",
            "windowStart": "06:00",
            "windowEnd": "06:15",
            "serviceMinutes": 5,
        }
    ]
    res = plan(stops, _clear_forecast(), START_TIME, DEPOT)
    violations = res["optimized"]["timeWindowViolations"]
    assert len(violations) == 1
    assert violations[0]["stopId"] == "s1"
    assert violations[0]["lateMinutes"] > 0


def test_clear_forecast_preserves_order():
    stops = [
        {
            "id": "s1",
            "name": "Stop 1",
            "lat": 13.0600,
            "lng": 80.2500,
            "roadType": "open_road",
            "windowStart": "06:00",
            "windowEnd": "11:00",
            "serviceMinutes": 5,
        },
        {
            "id": "s2",
            "name": "Stop 2",
            "lat": 13.0400,
            "lng": 80.2400,
            "roadType": "dense_cluster",
            "windowStart": "06:00",
            "windowEnd": "11:00",
            "serviceMinutes": 5,
        },
        {
            "id": "s3",
            "name": "Stop 3",
            "lat": 13.0100,
            "lng": 80.2300,
            "roadType": "highway",
            "windowStart": "06:00",
            "windowEnd": "11:00",
            "serviceMinutes": 5,
        },
    ]
    res = plan(stops, _clear_forecast(), START_TIME, DEPOT)
    assert res["optimized"]["order"] == ["s1", "s2", "s3"]
    assert res["optimized"]["totalRisk"] == 0.0


def test_null_weather_data_handled_gracefully():
    stops = [
        {
            "id": "s1",
            "name": "Stop 1",
            "lat": 13.0700,
            "lng": 80.2600,
            "roadType": "open_road",
            "windowStart": "06:00",
            "windowEnd": "10:00",
            "serviceMinutes": 5,
        }
    ]
    null_forecast = [
        {"hour": "06:00", "visibilityM": None, "tempC": None},
        {"hour": "07:00", "visibilityM": None, "tempC": None},
    ]
    res = plan(stops, null_forecast, START_TIME, DEPOT)
    assert res["optimized"]["order"] == ["s1"]
    assert res["optimized"]["stopsInDanger"] == 0


def test_warm_break_inserted_for_long_cold_route():
    stops = [
        {
            "id": f"s{i}",
            "name": f"Stop {i}",
            "lat": 13.0700 - i * 0.01,
            "lng": 80.2600,
            "roadType": "dense_cluster",
            "windowStart": "06:00",
            "windowEnd": "14:00",
            "serviceMinutes": 35,
        }
        for i in range(1, 6)
    ]
    res = plan(stops, _fog_morning_forecast(), START_TIME, DEPOT)
    assert res["warmBreak"] is not None
    assert res["warmBreak"]["durationMinutes"] == 10
