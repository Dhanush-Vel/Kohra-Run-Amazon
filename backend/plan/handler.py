"""AWS Lambda handler for POST /plan, GET /plan/{planId}, and POST /plan/{planId}/nudge."""

from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from nudge.handler import build_nudge_preview
from plan.brief import generate_brief
from plan.planner import plan as compute_plan
from plan.store import get_plan, save_plan
from plan.weather import fetch_forecast

DISCLAIMER = (
    "Decision aid only, not a safety guarantee. Orders are simulated. "
    "Not affiliated with Amazon."
)


def _cors_headers() -> dict[str, str]:
    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    }


def _response(status: int, body: dict[str, Any]) -> dict[str, Any]:
    return {
        "statusCode": status,
        "headers": _cors_headers(),
        "body": json.dumps(body, ensure_ascii=False),
    }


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
    if language not in ("en", "ta"):
        return "language must be 'en' or 'ta'"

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
    # Hourly visibility (m) and temp (C) anchored to winter morning hours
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
    """Route HTTP API requests for /plan, /plan/{planId}, and /plan/{planId}/nudge."""
    req_ctx = event.get("requestContext", {}).get("http", {})
    method = req_ctx.get("method") or event.get("httpMethod", "POST")
    raw_path = req_ctx.get("path") or event.get("path", "/plan")

    if method == "OPTIONS":
        return _response(200, {"ok": True})

    path_params = event.get("pathParameters") or {}
    plan_id = path_params.get("planId")

    if method == "GET" and plan_id:
        saved = get_plan(plan_id)
        if not saved:
            return _response(404, {"error": f"Plan '{plan_id}' not found"})
        return _response(200, saved)

    if method == "POST" and plan_id and raw_path.endswith("/nudge"):
        saved = get_plan(plan_id)
        if not saved:
            return _response(404, {"error": f"Plan '{plan_id}' not found"})
        try:
            nudge_res = _schedule_nudge(saved)
            return _response(200, nudge_res)
        except Exception as exc:
            return _response(500, {"error": f"Failed to send nudge: {exc}"})

    if method == "POST":
        raw_body = event.get("body", "{}")
        if isinstance(raw_body, str):
            try:
                body = json.loads(raw_body or "{}")
            except json.JSONDecodeError:
                return _response(400, {"error": "Invalid JSON in request body"})
        else:
            body = raw_body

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
            "disclaimer": DISCLAIMER,
        }
        save_plan(response_payload)
        return _response(200, response_payload)

    return _response(405, {"error": f"Unsupported method {method} on {raw_path}"})
