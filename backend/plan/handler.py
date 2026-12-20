"""HTTP API router & Lambda handler for Kohra Run."""

from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import parse_qs

from nudge.handler import build_nudge_preview
from plan.assistant import answer_question
from plan.auth import (
    ensure_user_from_token,
    login_user,
    require_login_enabled,
    signup_user,
    verify_token,
)
from plan.brief import generate_brief
from plan.departure import find_safe_departures
from plan.fleet import dispatch_fleet
from plan.db import (
    add_alert_sql,
    add_checkin_sql,
    list_alerts_sql,
    list_checkins_sql,
    mark_alert_read_sql,
    reset_local_data_sql,
)
from plan.planner import plan as compute_plan
from plan.seed import ensure_demo_seeded
from plan.store import delete_plan, get_plan, list_plans, save_plan
from plan.weather import fetch_cities_fog_risk, fetch_forecast, geocode_city

DISCLAIMER = (
    "Decision aid only, not a safety guarantee. Orders are simulated. "
    "Not affiliated with Amazon."
)


def _cors_headers() -> dict[str, str]:
    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "strict-origin-when-cross-origin",
    }


def _response(status: int, body: dict[str, Any]) -> dict[str, Any]:
    return {
        "statusCode": status,
        "headers": _cors_headers(),
        "body": json.dumps(body, ensure_ascii=False),
    }


def _parse_body(event: dict[str, Any]) -> dict[str, Any] | None:
    raw_body = event.get("body", "{}")
    if isinstance(raw_body, dict):
        return raw_body
    try:
        parsed = json.loads(raw_body or "{}")
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


def _extract_user(event: dict[str, Any]) -> dict[str, Any] | None:
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    auth_header = headers.get("authorization", "")
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        payload = verify_token(token)
        if payload:
            return ensure_user_from_token(payload)
    return None


def _validate_hhmm(value: Any, field: str) -> str | None:
    if not isinstance(value, str) or ":" not in value:
        return f"Invalid {field}: expected HH:MM"
    parts = value.strip().split(":")
    if len(parts) != 2:
        return f"Invalid {field}: expected HH:MM"
    try:
        h, m = int(parts[0]), int(parts[1])
    except ValueError:
        return f"Invalid {field}: non-numeric HH:MM"
    if not (0 <= h <= 23 and 0 <= m <= 59):
        return f"Invalid {field}: hour or minute out of range"
    return None


def _validate_plan_request(body: dict[str, Any]) -> str | None:
    if not isinstance(body, dict):
        return "Request body must be a JSON object"

    language = body.get("language", "en")
    if language not in ("en", "ta", "hi"):
        return "language must be 'en', 'ta', or 'hi'"

    start_time = body.get("startTime")
    if not isinstance(start_time, str):
        return "startTime is required (ISO-8601 string)"
    try:
        datetime.fromisoformat(start_time)
    except ValueError:
        return "Invalid startTime ISO-8601 format"

    depot = body.get("depot")
    if not isinstance(depot, dict):
        return "depot with lat and lng is required"
    try:
        d_lat = float(depot["lat"])
        d_lng = float(depot["lng"])
    except (KeyError, TypeError, ValueError):
        return "depot.lat and depot.lng must be numbers"
    if not (-90.0 <= d_lat <= 90.0 and -180.0 <= d_lng <= 180.0):
        return "depot coordinates out of valid range"

    stops = body.get("stops")
    if not isinstance(stops, list) or len(stops) == 0:
        return "stops must be a non-empty list"
    if len(stops) > 12:
        return "Maximum 12 stops allowed per plan"

    valid_roads = {"open_road", "dense_cluster", "highway"}
    for idx, stop in enumerate(stops):
        if not isinstance(stop, dict):
            return f"Stop at index {idx} must be an object"
        if not stop.get("id") or not stop.get("name"):
            return f"Stop at index {idx} must include id and name"
        try:
            lat = float(stop["lat"])
            lng = float(stop["lng"])
        except (KeyError, TypeError, ValueError):
            return f"Stop {stop.get('id', idx)} lat/lng must be numbers"
        if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
            return f"Stop {stop.get('id', idx)} coordinates out of valid range"

        road_type = stop.get("roadType", "open_road")
        if road_type not in valid_roads:
            return f"Stop {stop.get('id', idx)} roadType must be one of {sorted(valid_roads)}"

        for tf in ("windowStart", "windowEnd"):
            if tf in stop and stop[tf]:
                err = _validate_hhmm(stop[tf], f"stops[{idx}].{tf}")
                if err:
                    return err

    return None


def _simulated_fog_forecast(start_time: str) -> list[dict[str, Any]]:
    """Simulated winter-morning visibility curve (dense <200m fog at 05:00-06:59, lifting to 2km+ by 10:00)."""
    base_date = datetime.fromisoformat(start_time)
    start_h = base_date.hour
    curve = [
        (0, 150.0, 7.0),
        (1, 320.0, 8.2),
        (2, 850.0, 10.5),
        (3, 1600.0, 13.0),
        (4, 2200.0, 15.5),
        (5, 3400.0, 17.5),
        (6, 4500.0, 19.0),
        (7, 5200.0, 20.0),
    ]
    out = []
    for offset, vis, temp in curve:
        h = (start_h + offset) % 24
        out.append({"hour": f"{h:02d}:00", "visibilityM": vis, "tempC": temp})
    return out


def _schedule_nudge(plan_data: dict[str, Any]) -> dict[str, Any]:
    """Trigger EventBridge Scheduler / SNS, or return a simulated preview when local/disabled."""
    enabled = os.environ.get("ENABLE_NUDGES", "false").lower() == "true"
    preview = build_nudge_preview(plan_data)

    # Record alert in local Alerts Center
    add_alert_sql(
        {
            "alertId": f"alt_{uuid.uuid4().hex[:10]}",
            "planId": plan_data.get("planId"),
            "city": plan_data.get("city", "City"),
            "severity": "warning",
            "kind": "fog_nudge",
            "title": preview["subject"],
            "message": preview["body"],
            "channel": preview["channel"],
            "isRead": False,
        }
    )

    if not enabled:
        return {
            "scheduled": False,
            "simulated": True,
            "reason": "ENABLE_NUDGES is false (local simulation mode)",
            "preview": preview,
        }

    role_arn = os.environ.get("SCHEDULER_ROLE_ARN", "").strip()
    target_arn = os.environ.get("NUDGE_FUNCTION_ARN", "").strip()
    topic_arn = os.environ.get("NUDGE_TOPIC_ARN", "").strip()
    region = os.environ.get("AWS_REGION", "ap-south-1")

    payload = {
        "planId": plan_data["planId"],
        "city": plan_data.get("city", "City"),
        "stopsInDanger": plan_data.get("optimized", {}).get("stopsInDanger", 0),
    }

    try:
        import boto3

        if role_arn and target_arn:
            scheduler = boto3.client("scheduler", region_name=region)
            run_at = (datetime.now(timezone.utc) + timedelta(minutes=1)).strftime(
                "%Y-%m-%dT%H:%M:%S"
            )
            schedule_name = f"kohra-nudge-{plan_data['planId'][:16]}"
            scheduler.create_schedule(
                Name=schedule_name,
                ScheduleExpression=f"at({run_at})",
                FlexibleTimeWindow={"Mode": "OFF"},
                Target={
                    "Arn": target_arn,
                    "RoleArn": role_arn,
                    "Input": json.dumps(payload),
                },
            )
            return {
                "scheduled": True,
                "simulated": False,
                "scheduleName": schedule_name,
                "preview": preview,
            }

        if topic_arn:
            sns = boto3.client("sns", region_name=region)
            resp = sns.publish(
                TopicArn=topic_arn,
                Subject=preview["subject"],
                Message=preview["body"],
            )
            return {
                "scheduled": True,
                "simulated": False,
                "messageId": resp.get("MessageId"),
                "preview": preview,
            }
    except Exception as exc:
        return {
            "scheduled": False,
            "simulated": True,
            "reason": f"AWS SNS/Scheduler unavailable locally ({exc})",
            "preview": preview,
        }

    return {
        "scheduled": False,
        "simulated": True,
        "reason": "Nudge AWS resources not configured (local simulation mode)",
        "preview": preview,
    }


def lambda_handler(event: dict[str, Any], context: Any = None) -> dict[str, Any]:
    """Route HTTP API requests for Kohra Run."""
    ensure_demo_seeded(_simulated_fog_forecast, DISCLAIMER)
    req_ctx = event.get("requestContext", {}).get("http", {})
    method = req_ctx.get("method") or event.get("httpMethod", "POST")
    raw_full_path = req_ctx.get("path") or event.get("path", "/plan")
    raw_path, _, query_str = raw_full_path.partition("?")
    if raw_path == "/api":
        raw_path = "/"
    elif raw_path.startswith("/api/"):
        raw_path = raw_path[len("/api") :]
    query_params = parse_qs(query_str)

    if method == "OPTIONS":
        return _response(200, {"ok": True})

    # Public health & weather endpoints
    if method == "GET" and raw_path == "/health":
        return _response(
            200,
            {
                "status": "ok",
                "service": "kohra-run",
                "mode": "vercel" if os.environ.get("VERCEL") else "local",
                "requireLogin": require_login_enabled(),
                "briefProvider": os.environ.get("BRIEF_PROVIDER", "template"),
            },
        )

    if method == "GET" and raw_path == "/weather/cities":
        limit = int((query_params.get("limit") or ["5"])[0])
        return _response(200, {"cities": fetch_cities_fog_risk(limit=max(1, min(limit, 8)))})

    if method == "GET" and raw_path == "/geocode":
        q = (query_params.get("q") or [""])[0]
        return _response(200, {"results": geocode_city(q)})

    # Auth endpoints
    if method == "POST" and raw_path == "/auth/signup":
        body = _parse_body(event)
        if body is None:
            return _response(400, {"error": "Invalid JSON body"})
        try:
            res = signup_user(
                str(body.get("name", "")),
                str(body.get("email", "")),
                str(body.get("password", "")),
                str(body.get("role", "rider")),
            )
            return _response(201, res)
        except ValueError as exc:
            return _response(400, {"error": str(exc)})

    if method == "POST" and raw_path == "/auth/login":
        body = _parse_body(event)
        if body is None:
            return _response(400, {"error": "Invalid JSON body"})
        try:
            res = login_user(str(body.get("email", "")), str(body.get("password", "")))
            return _response(200, res)
        except ValueError as exc:
            return _response(401, {"error": str(exc)})

    if method == "GET" and raw_path == "/auth/me":
        user = _extract_user(event)
        if not user:
            return _response(401, {"error": "Not authenticated"})
        return _response(200, {"user": user})

    # Optional auth enforcement when REQUIRE_LOGIN=true
    if require_login_enabled() and not raw_path.startswith("/plan/"):
        if not _extract_user(event):
            return _response(401, {"error": "Authentication required (REQUIRE_LOGIN=true)"})

    # Dashboard summary
    if method == "GET" and raw_path == "/dashboard":
        plans = list_plans(limit=50)
        alerts = list_alerts_sql(limit=10)
        total_avoided = sum(
            max(0, p.get("original", {}).get("stopsInDanger", 0) - p.get("optimized", {}).get("stopsInDanger", 0))
            for p in plans
        )
        risk_drops = [
            round(
                ((p["original"]["totalRisk"] - p["optimized"]["totalRisk"]) / p["original"]["totalRisk"]) * 100
            )
            for p in plans
            if p.get("original", {}).get("totalRisk", 0) > 0
        ]
        avg_drop = round(sum(risk_drops) / len(risk_drops)) if risk_drops else 0
        saved_minutes = sum(
            max(0, p.get("original", {}).get("stopsInDanger", 0) - p.get("optimized", {}).get("stopsInDanger", 0)) * 18
            for p in plans
        )
        return _response(
            200,
            {
                "kpis": {
                    "plansCreated": len(plans),
                    "stopsInDangerAvoided": total_avoided,
                    "avgRiskReductionPct": avg_drop,
                    "savedHoursAtRisk": round(saved_minutes / 60.0, 1),
                },
                "recentPlans": plans[:5],
                "recentAlerts": alerts[:5],
                "cities": fetch_cities_fog_risk(limit=5),
            },
        )

    # Plans list
    if method == "GET" and raw_path == "/plans":
        return _response(200, {"plans": list_plans(limit=50)})

    # Alerts & Check-ins
    if method == "GET" and raw_path == "/alerts":
        return _response(200, {"alerts": list_alerts_sql(limit=50)})

    if method == "POST" and raw_path.startswith("/alerts/") and raw_path.endswith("/read"):
        alert_id = raw_path[len("/alerts/") : -len("/read")].strip("/")
        ok = mark_alert_read_sql(alert_id)
        return _response(200, {"markedRead": ok, "alertId": alert_id})

    if method == "GET" and raw_path == "/checkins":
        return _response(200, {"checkins": list_checkins_sql(limit=30)})

    if method == "POST" and raw_path == "/checkins":
        body = _parse_body(event)
        if body is None:
            return _response(400, {"error": "Invalid JSON body"})
        status = str(body.get("status", "ok"))
        rider_name = str(body.get("riderName", "Rider"))
        plan_id = body.get("planId")
        city = str(body.get("city", "Chennai"))
        checkin = add_checkin_sql(
            {
                "checkinId": f"chk_{uuid.uuid4().hex[:10]}",
                "riderName": rider_name,
                "planId": plan_id,
                "status": status,
                "note": str(body.get("note", "")),
            }
        )
        alert_created = None
        if status in ("missed", "sos"):
            sev = "critical" if status == "sos" else "warning"
            title = (
                f"SIMULATED SOS ALERT — {rider_name} ({city})"
                if status == "sos"
                else f"Missed Check-In — {rider_name} ({city})"
            )
            msg = (
                f"[SIMULATED] Rider {rider_name} triggered SOS in {city}. Last plan: {plan_id or 'N/A'}. Not a real emergency dispatch."
                if status == "sos"
                else f"[SIMULATED] Rider {rider_name} missed scheduled fog check-in in {city}."
            )
            alert_created = add_alert_sql(
                {
                    "alertId": f"alt_{uuid.uuid4().hex[:10]}",
                    "planId": plan_id,
                    "city": city,
                    "severity": sev,
                    "kind": status,
                    "title": title,
                    "message": msg,
                    "channel": "SNS Email (simulated)",
                    "isRead": False,
                }
            )
        return _response(201, {"checkin": checkin, "alert": alert_created})

    if method == "POST" and raw_path == "/settings/reset":
        reset_local_data_sql()
        return _response(200, {"reset": True})

    if method == "POST" and raw_path == "/departure-finder":
        body = _parse_body(event)
        if body is None:
            return _response(400, {"error": "Invalid JSON body"})
        stops = body.get("stops") or []
        depot = body.get("depot") or {"lat": 13.0827, "lng": 80.2707}
        start_time = body.get("startTime", "2026-12-20T06:00:00+05:30")
        forecast = (
            _simulated_fog_forecast(start_time)
            if body.get("simulateFog", True)
            else fetch_forecast(depot["lat"], depot["lng"], start_time)
        )
        return _response(200, find_safe_departures(stops, forecast, start_time, depot))

    if method == "POST" and raw_path == "/fleet":
        body = _parse_body(event)
        if body is None:
            return _response(400, {"error": "Invalid JSON body"})
        stops = body.get("stops") or []
        depot = body.get("depot") or {"lat": 13.0827, "lng": 80.2707}
        start_time = body.get("startTime", "2026-12-20T06:00:00+05:30")
        num_riders = int(body.get("numRiders", 3))
        custom_assignments = body.get("assignments")
        forecast = (
            _simulated_fog_forecast(start_time)
            if body.get("simulateFog", True)
            else fetch_forecast(depot["lat"], depot["lng"], start_time)
        )
        return _response(
            200,
            dispatch_fleet(
                stops,
                forecast,
                start_time,
                depot,
                num_riders=num_riders,
                custom_assignments=custom_assignments,
            ),
        )

    if method == "POST" and raw_path == "/assistant":
        body = _parse_body(event)
        if body is None:
            return _response(400, {"error": "Invalid JSON body"})
        plan_ctx = body.get("planContext")
        if not plan_ctx and body.get("planId"):
            plan_ctx = get_plan(str(body["planId"]))
        return _response(200, answer_question(str(body.get("question", "")), plan_ctx))

    # Plan CRUD & Nudge
    path_params = event.get("pathParameters") or {}
    plan_id = path_params.get("planId")
    if not plan_id and raw_path.startswith("/plan/"):
        tail = raw_path[len("/plan/") :].strip("/")
        if tail.endswith("/nudge"):
            plan_id = tail[: -len("/nudge")].strip("/")
        elif "/" not in tail and tail:
            plan_id = tail

    if method == "GET" and plan_id:
        saved = get_plan(plan_id)
        if not saved:
            return _response(404, {"error": f"Plan '{plan_id}' not found"})
        return _response(200, saved)

    if method == "DELETE" and plan_id:
        deleted = delete_plan(plan_id)
        if not deleted:
            return _response(404, {"error": f"Plan '{plan_id}' not found"})
        return _response(200, {"deleted": True, "planId": plan_id})

    if method == "POST" and plan_id and raw_path.endswith("/nudge"):
        saved = get_plan(plan_id)
        if not saved:
            return _response(404, {"error": f"Plan '{plan_id}' not found"})
        try:
            nudge_res = _schedule_nudge(saved)
            return _response(200, nudge_res)
        except Exception as exc:
            return _response(500, {"error": f"Failed to send nudge: {exc}"})

    if method == "POST" and raw_path == "/plan":
        body = _parse_body(event)
        if body is None:
            return _response(400, {"error": "Invalid JSON in request body"})

        err = _validate_plan_request(body)
        if err:
            return _response(400, {"error": err})

        city = str(body.get("city", "City"))
        start_time = body["startTime"]
        language = body.get("language", "en")
        depot = body["depot"]
        stops = body["stops"]

        weather_source = "simulated" if body.get("simulateFog") else "open-meteo"
        try:
            if body.get("simulateFog"):
                forecast = _simulated_fog_forecast(start_time)
            else:
                forecast = fetch_forecast(depot["lat"], depot["lng"], start_time)
        except Exception as exc:
            return _response(502, {"error": f"Weather service error: {exc}"})

        plan_result = compute_plan(stops, forecast, start_time, depot)
        brief_text, brief_source = generate_brief(plan_result, language=language, city=city)

        new_plan_id = uuid.uuid4().hex[:12]
        response_payload = {
            "planId": new_plan_id,
            "city": city,
            "startTime": start_time,
            "language": language,
            "depot": depot,
            "stops": stops,
            "original": plan_result["original"],
            "optimized": plan_result["optimized"],
            "hourlyForecast": plan_result["hourlyForecast"],
            "flags": plan_result["flags"],
            "warmBreak": plan_result["warmBreak"],
            "brief": brief_text,
            "briefSource": brief_source,
            "weatherSource": weather_source,
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "disclaimer": DISCLAIMER,
        }
        save_plan(response_payload)
        return _response(200, response_payload)

    return _response(404, {"error": f"Route not found: {method} {raw_path}"})
