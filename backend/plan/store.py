"""DynamoDB persistence for KohraPlans with SQLite local fallback."""

from __future__ import annotations

import json
import os
from decimal import Decimal
from typing import Any

from plan.db import (
    delete_plan_sql,
    get_plan_sql,
    list_plans_sql,
    save_plan_sql,
)


def _to_ddb_safe(obj: Any) -> Any:
    return json.loads(json.dumps(obj), parse_float=Decimal)


def _from_ddb_safe(obj: Any) -> Any:
    if isinstance(obj, list):
        return [_from_ddb_safe(x) for x in obj]
    if isinstance(obj, dict):
        return {k: _from_ddb_safe(v) for k, v in obj.items()}
    if isinstance(obj, Decimal):
        return int(obj) if obj % 1 == 0 else float(obj)
    return obj


def _get_table():
    table_name = os.environ.get("TABLE_NAME", "").strip()
    if not table_name:
        return None
    import boto3

    region = os.environ.get("AWS_REGION", "ap-south-1")
    ddb = boto3.resource("dynamodb", region_name=region)
    return ddb.Table(table_name)


def save_plan(plan_data: dict[str, Any]) -> None:
    """Persist a plan by planId to SQLite locally and DynamoDB if configured."""
    save_plan_sql(plan_data)
    try:
        table = _get_table()
        if table is not None:
            table.put_item(Item=_to_ddb_safe(plan_data))
    except Exception:
        pass


def get_plan(plan_id: str) -> dict[str, Any] | None:
    """Retrieve a saved plan by planId from DynamoDB or local SQLite."""
    try:
        table = _get_table()
        if table is not None:
            resp = table.get_item(Key={"planId": plan_id})
            item = resp.get("Item")
            if item is not None:
                return _from_ddb_safe(item)
    except Exception:
        pass
    return get_plan_sql(plan_id)


def list_plans(limit: int = 50) -> list[dict[str, Any]]:
    return list_plans_sql(limit=limit)


def delete_plan(plan_id: str) -> bool:
    return delete_plan_sql(plan_id)
