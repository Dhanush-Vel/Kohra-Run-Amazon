"""DynamoDB persistence for KohraPlans with local in-memory + JSON-file fallback."""

from __future__ import annotations

import json
import os
from decimal import Decimal
from pathlib import Path
from typing import Any

_LOCAL_STORE: dict[str, dict[str, Any]] = {}
_DEFAULT_STORE_FILE = Path(__file__).resolve().parents[1] / ".kohra_plans_local.json"


def _store_file_path() -> Path:
    custom = os.environ.get("LOCAL_STORE_FILE", "").strip()
    return Path(custom) if custom else _DEFAULT_STORE_FILE


def _load_local_file() -> dict[str, dict[str, Any]]:
    path = _store_file_path()
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _save_local_file(store: dict[str, dict[str, Any]]) -> None:
    try:
        path = _store_file_path()
        path.write_text(json.dumps(store, ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception:
        pass


def _to_ddb_safe(obj: Any) -> Any:
    """Convert floats to Decimal for DynamoDB."""
    return json.loads(json.dumps(obj), parse_float=Decimal)


def _from_ddb_safe(obj: Any) -> Any:
    """Convert Decimals back to int/float for JSON serialization."""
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
    """Persist a plan by planId to DynamoDB (or local memory + JSON file if unavailable)."""
    plan_id = str(plan_data["planId"])
    _LOCAL_STORE[plan_id] = plan_data
    disk_data = _load_local_file()
    disk_data[plan_id] = plan_data
    _save_local_file(disk_data)

    try:
        table = _get_table()
        if table is not None:
            table.put_item(Item=_to_ddb_safe(plan_data))
    except Exception:
        pass


def get_plan(plan_id: str) -> dict[str, Any] | None:
    """Retrieve a saved plan by planId from DynamoDB, local memory, or local JSON file."""
    try:
        table = _get_table()
        if table is not None:
            resp = table.get_item(Key={"planId": plan_id})
            item = resp.get("Item")
            if item is not None:
                return _from_ddb_safe(item)
    except Exception:
        pass
    if plan_id in _LOCAL_STORE:
        return _LOCAL_STORE[plan_id]
    disk_data = _load_local_file()
    return disk_data.get(plan_id)
