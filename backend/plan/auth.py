"""Local authentication with salted scrypt password hashing and HMAC-SHA256 tokens."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
import uuid
from typing import Any

from plan.db import create_user_sql, get_user_by_email_sql

_EPHEMERAL_SECRET = secrets.token_hex(32)

_EMAIL_RE = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")
_BLOCKED_EMAIL_DOMAINS = frozenset(
    {
        "example.com",
        "example.org",
        "example.net",
        "test.com",
        "fake.com",
        "dummy.com",
        "invalid.com",
        "localhost",
        "local",
        "mailinator.com",
        "tempmail.com",
        "throwawaymail.com",
        "yopmail.com",
        "guerrillamail.com",
        "10minutemail.com",
        "trashmail.com",
        "sharklasers.com",
    }
)
_FAILED_LOGINS: dict[str, list[float]] = {}
_MAX_FAILED_LOGINS = 5
_LOCKOUT_SECONDS = 300


def validate_email(email: str) -> str:
    """Validate email syntax and reject placeholder or disposable domains."""
    cleaned = email.strip().lower()
    if not cleaned or ".." in cleaned or not _EMAIL_RE.match(cleaned):
        raise ValueError("Please enter a valid email address (e.g. name@domain.com)")
    domain = cleaned.split("@", 1)[1]
    if domain in _BLOCKED_EMAIL_DOMAINS or domain.endswith((".local", ".invalid", ".test")):
        raise ValueError("Please use a real email domain (placeholder or disposable emails are not allowed)")
    return cleaned


def validate_password_strength(password: str) -> None:
    """Require at least 8 characters with both letters and numbers."""
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long")
    if not any(c.isalpha() for c in password) or not any(c.isdigit() for c in password):
        raise ValueError("Password must include at least one letter and one number")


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
    if not name.strip() or len(name.strip()) < 2:
        raise ValueError("Full name (at least 2 characters) is required")
    cleaned_email = validate_email(email)
    validate_password_strength(password)
    if role not in ("rider", "dispatcher"):
        raise ValueError("Role must be 'rider' or 'dispatcher'")
    if get_user_by_email_sql(cleaned_email):
        raise ValueError("An account with this email already exists")

    user_id = f"usr_{uuid.uuid4().hex[:10]}"
    pw_hash = hash_password(password)
    create_user_sql(user_id, name.strip(), cleaned_email, pw_hash, role)
    user = {"user_id": user_id, "name": name.strip(), "email": cleaned_email, "role": role}
    return {
        "user": {"userId": user_id, "name": user["name"], "email": user["email"], "role": role},
        "token": create_token(user),
    }


def login_user(email: str, password: str) -> dict[str, Any]:
    cleaned_email = email.strip().lower()
    if not cleaned_email or ".." in cleaned_email or not _EMAIL_RE.match(cleaned_email):
        raise ValueError("Please enter a valid email address")

    now = time.time()
    recent_failures = [t for t in _FAILED_LOGINS.get(cleaned_email, []) if now - t < _LOCKOUT_SECONDS]
    _FAILED_LOGINS[cleaned_email] = recent_failures
    if len(recent_failures) >= _MAX_FAILED_LOGINS:
        raise ValueError("Too many failed login attempts. Wait a few minutes or continue as guest.")

    record = get_user_by_email_sql(cleaned_email)
    if not record or not verify_password(password, record["password_hash"]):
        _FAILED_LOGINS.setdefault(cleaned_email, []).append(now)
        raise ValueError("Invalid email or password")

    _FAILED_LOGINS.pop(cleaned_email, None)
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
