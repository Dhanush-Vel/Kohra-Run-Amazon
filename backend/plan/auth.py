"""Local authentication with salted scrypt password hashing and HMAC-SHA256 tokens."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
import uuid
from typing import Any

from plan.db import create_user_sql, get_user_by_email_sql

_EPHEMERAL_SECRET = secrets.token_hex(32)


def _signing_secret() -> bytes:
    secret = (
        os.environ.get("SECRET_KEY", "").strip()
        or os.environ.get("AUTH_SECRET", "").strip()
        or _EPHEMERAL_SECRET
    )
    return secret.encode("utf-8")


def require_login_enabled() -> bool:
    return os.environ.get("REQUIRE_LOGIN", "false").strip().lower() == "true"


def hash_password(password: str) -> str:
    """Hash password using salted hashlib.scrypt."""
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=32
    )
    return f"scrypt${base64.b64encode(salt).decode()}${base64.b64encode(derived).decode()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify password against stored salted scrypt hash."""
    try:
        algo, salt_b64, key_b64 = stored_hash.split("$")
        if algo != "scrypt":
            return False
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(key_b64)
        actual = hashlib.scrypt(
            password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=32
        )
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def create_token(user: dict[str, Any], ttl_seconds: int = 86400 * 7) -> str:
    """Create a signed HMAC-SHA256 session token."""
    payload = {
        "sub": user["user_id"],
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
        "exp": int(time.time()) + ttl_seconds,
    }
    raw = base64.urlsafe_b64encode(json.dumps(payload).encode("utf-8")).decode("ascii")
    sig = hmac.new(_signing_secret(), raw.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{raw}.{sig}"


def verify_token(token: str) -> dict[str, Any] | None:
    """Verify signed session token and return payload if valid and unexpired."""
    try:
        raw, sig = token.split(".", 1)
        expected_sig = hmac.new(
            _signing_secret(), raw.encode("ascii"), hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(sig, expected_sig):
            return None
        payload = json.loads(base64.urlsafe_b64decode(raw.encode("ascii")).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def ensure_user_from_token(payload: dict[str, Any]) -> dict[str, Any]:
    """Recreate user row in SQLite from valid token claims if ephemeral storage reset."""
    email = str(payload.get("email", "")).strip().lower()
    user_id = str(payload.get("sub", "")).strip() or f"usr_{uuid.uuid4().hex[:10]}"
    name = str(payload.get("name", "Rider")).strip() or "Rider"
    role = str(payload.get("role", "rider")).strip()
    if role not in ("rider", "dispatcher"):
        role = "rider"

    if email and not get_user_by_email_sql(email):
        try:
            create_user_sql(user_id, name, email, "stateless-token", role)
        except Exception:
            pass
    return {
        "sub": user_id,
        "userId": user_id,
        "name": name,
        "email": email,
        "role": role,
    }


def signup_user(name: str, email: str, password: str, role: str = "rider") -> dict[str, Any]:
    if not name.strip() or not email.strip() or len(password) < 6:
        raise ValueError("Name, valid email, and password (min 6 chars) are required")
    if role not in ("rider", "dispatcher"):
        raise ValueError("Role must be 'rider' or 'dispatcher'")
    if get_user_by_email_sql(email):
        raise ValueError("An account with this email already exists")

    user_id = f"usr_{uuid.uuid4().hex[:10]}"
    pw_hash = hash_password(password)
    create_user_sql(user_id, name.strip(), email.strip(), pw_hash, role)
    user = {"user_id": user_id, "name": name.strip(), "email": email.lower().strip(), "role": role}
    return {
        "user": {"userId": user_id, "name": user["name"], "email": user["email"], "role": role},
        "token": create_token(user),
    }


def login_user(email: str, password: str) -> dict[str, Any]:
    record = get_user_by_email_sql(email)
    if not record or not verify_password(password, record["password_hash"]):
        raise ValueError("Invalid email or password")
    token = create_token(record)
    return {
        "user": {
            "userId": record["user_id"],
            "name": record["name"],
            "email": record["email"],
            "role": record["role"],
        },
        "token": token,
    }
