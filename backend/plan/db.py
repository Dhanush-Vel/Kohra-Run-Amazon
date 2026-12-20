"""SQLite local persistence for plans, users, alerts, and check-ins."""

from __future__ import annotations

import json
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

_DEFAULT_DB_PATH = Path(__file__).resolve().parents[1] / ".kohra_local.db"


def get_db_path() -> Path:
    custom = os.environ.get("KOHRA_DB_PATH", "").strip()
    if custom:
        return Path(custom)
    if os.environ.get("VERCEL"):
        return Path("/tmp/.kohra_local.db")
    return _DEFAULT_DB_PATH


def _connect() -> sqlite3.Connection:
    path = get_db_path()
    conn = sqlite3.connect(str(path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create local SQLite tables if they do not exist."""
    with _connect() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS plans (
                plan_id TEXT PRIMARY KEY,
                city TEXT NOT NULL,
                start_time TEXT NOT NULL,
                language TEXT NOT NULL,
                orig_danger INTEGER NOT NULL,
                opt_danger INTEGER NOT NULL,
                orig_risk REAL NOT NULL,
                opt_risk REAL NOT NULL,
                duration_min INTEGER NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS alerts (
                alert_id TEXT PRIMARY KEY,
                plan_id TEXT,
                city TEXT,
                severity TEXT NOT NULL,
                kind TEXT NOT NULL,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                channel TEXT NOT NULL,
                is_read INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS checkins (
                checkin_id TEXT PRIMARY KEY,
                rider_name TEXT NOT NULL,
                plan_id TEXT,
                status TEXT NOT NULL,
                note TEXT,
                created_at TEXT NOT NULL
            );
            """
        )


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def save_plan_sql(plan_data: dict[str, Any]) -> None:
    init_db()
    orig = plan_data.get("original", {})
    opt = plan_data.get("optimized", {})
    with _connect() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO plans (
                plan_id, city, start_time, language,
                orig_danger, opt_danger, orig_risk, opt_risk,
                duration_min, payload_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(plan_data["planId"]),
                str(plan_data.get("city", "Chennai")),
                str(plan_data.get("startTime", "")),
                str(plan_data.get("language", "en")),
                int(orig.get("stopsInDanger", 0)),
                int(opt.get("stopsInDanger", 0)),
                float(orig.get("totalRisk", 0.0)),
                float(opt.get("totalRisk", 0.0)),
                int(opt.get("totalDurationMinutes", 0)),
                json.dumps(plan_data, ensure_ascii=False),
                plan_data.get("createdAt") or _now_iso(),
            ),
        )


def get_plan_sql(plan_id: str) -> dict[str, Any] | None:
    init_db()
    with _connect() as conn:
        row = conn.execute(
            "SELECT payload_json FROM plans WHERE plan_id = ?", (plan_id,)
        ).fetchone()
        if not row:
            return None
        return json.loads(row["payload_json"])


def list_plans_sql(limit: int = 50) -> list[dict[str, Any]]:
    init_db()
    with _connect() as conn:
        rows = conn.execute(
            "SELECT payload_json, created_at FROM plans ORDER BY created_at DESC LIMIT ?",
            (limit,),
        ).fetchall()
        out = []
        for r in rows:
            item = json.loads(r["payload_json"])
            item.setdefault("createdAt", r["created_at"])
            out.append(item)
        return out


def delete_plan_sql(plan_id: str) -> bool:
    init_db()
    with _connect() as conn:
        cur = conn.execute("DELETE FROM plans WHERE plan_id = ?", (plan_id,))
        return cur.rowcount > 0


def create_user_sql(user_id: str, name: str, email: str, password_hash: str, role: str) -> None:
    init_db()
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO users (user_id, name, email, password_hash, role, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (user_id, name, email.lower().strip(), password_hash, role, _now_iso()),
        )


def get_user_by_email_sql(email: str) -> dict[str, Any] | None:
    init_db()
    with _connect() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?", (email.lower().strip(),)
        ).fetchone()
        return dict(row) if row else None


def add_alert_sql(alert: dict[str, Any]) -> dict[str, Any]:
    init_db()
    created_at = alert.get("createdAt") or _now_iso()
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO alerts (alert_id, plan_id, city, severity, kind, title, message, channel, is_read, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                alert["alertId"],
                alert.get("planId"),
                alert.get("city"),
                alert.get("severity", "warning"),
                alert.get("kind", "fog_nudge"),
                alert["title"],
                alert["message"],
                alert.get("channel", "SNS Email (simulated)"),
                1 if alert.get("isRead") else 0,
                created_at,
            ),
        )
    return {**alert, "createdAt": created_at, "isRead": bool(alert.get("isRead", False))}


def list_alerts_sql(limit: int = 50) -> list[dict[str, Any]]:
    init_db()
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM alerts ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
        return [
            {
                "alertId": r["alert_id"],
                "planId": r["plan_id"],
                "city": r["city"],
                "severity": r["severity"],
                "kind": r["kind"],
                "title": r["title"],
                "message": r["message"],
                "channel": r["channel"],
                "isRead": bool(r["is_read"]),
                "createdAt": r["created_at"],
            }
            for r in rows
        ]


def mark_alert_read_sql(alert_id: str) -> bool:
    init_db()
    with _connect() as conn:
        cur = conn.execute(
            "UPDATE alerts SET is_read = 1 WHERE alert_id = ?", (alert_id,)
        )
        return cur.rowcount > 0


def add_checkin_sql(checkin: dict[str, Any]) -> dict[str, Any]:
    init_db()
    created_at = checkin.get("createdAt") or _now_iso()
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO checkins (checkin_id, rider_name, plan_id, status, note, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                checkin["checkinId"],
                checkin.get("riderName", "Rider"),
                checkin.get("planId"),
                checkin.get("status", "ok"),
                checkin.get("note", ""),
                created_at,
            ),
        )
    return {**checkin, "createdAt": created_at}


def list_checkins_sql(limit: int = 30) -> list[dict[str, Any]]:
    init_db()
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM checkins ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
        return [
            {
                "checkinId": r["checkin_id"],
                "riderName": r["rider_name"],
                "planId": r["plan_id"],
                "status": r["status"],
                "note": r["note"],
                "createdAt": r["created_at"],
            }
            for r in rows
        ]


def reset_local_data_sql() -> None:
    init_db()
    with _connect() as conn:
        conn.execute("DELETE FROM plans")
        conn.execute("DELETE FROM alerts")
        conn.execute("DELETE FROM checkins")
