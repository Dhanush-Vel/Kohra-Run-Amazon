"""Scheduled nudge Lambda handler that publishes fog alerts to SNS (with local simulation preview)."""

from __future__ import annotations

import json
import os
from typing import Any


def _json_response(status: int, body: dict[str, Any]) -> dict[str, Any]:
    return {
        "statusCode": status,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type,Authorization",
            "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        },
        "body": json.dumps(body, ensure_ascii=False),
    }


def build_nudge_preview(plan_data: dict[str, Any]) -> dict[str, str]:
    """Build a human-readable dispatcher email preview."""
    plan_id = plan_data.get("planId", "unknown")
    city = plan_data.get("city", "City")
    orig_danger = plan_data.get("original", {}).get("stopsInDanger", 0)
    opt_danger = plan_data.get("optimized", {}).get("stopsInDanger", 0)
    subject = f"Kohra Run Fog Alert — {city} (Plan {plan_id})"
    body = (
        f"Dispatcher Alert for {city} (Plan {plan_id}):\n"
        f"Original route had {orig_danger} stop(s) in dangerous fog (<200m). "
        f"Optimized route reduces this to {opt_danger}.\n"
        "Please share the updated rider brief before departure."
    )
    return {"subject": subject, "body": body, "channel": "SNS Email (simulated)"}


def lambda_handler(event: dict[str, Any], context: Any = None) -> dict[str, Any]:
    """Publish a dispatcher fog alert to SNS (or return simulated preview when local/disabled)."""
    enabled = os.environ.get("ENABLE_NUDGES", "false").lower() == "true"
    topic_arn = os.environ.get("NUDGE_TOPIC_ARN", "").strip()

    payload = event
    if isinstance(event.get("body"), str):
        try:
            payload = json.loads(event["body"])
        except json.JSONDecodeError:
            payload = {}

    preview = build_nudge_preview(payload)

    if not enabled or not topic_arn:
        return _json_response(
            200,
            {
                "sent": False,
                "simulated": True,
                "reason": "ENABLE_NUDGES is false" if not enabled else "NUDGE_TOPIC_ARN not configured",
                "preview": preview,
            },
        )

    try:
        import boto3

        region = os.environ.get("AWS_REGION", "ap-south-1")
        sns = boto3.client("sns", region_name=region)
        resp = sns.publish(
            TopicArn=topic_arn,
            Subject=preview["subject"],
            Message=preview["body"],
        )
        return _json_response(
            200,
            {"sent": True, "simulated": False, "messageId": resp.get("MessageId"), "preview": preview},
        )
    except Exception as exc:
        return _json_response(
            200,
            {
                "sent": False,
                "simulated": True,
                "reason": f"SNS unavailable locally ({exc})",
                "preview": preview,
            },
        )
