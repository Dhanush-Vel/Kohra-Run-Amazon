"""Tests for Vercel ASGI entrypoint, stateless auth, and cold-start demo seeding."""

import asyncio
import json

import pytest

from plan.handler import lambda_handler
from vercel_handler import app


@pytest.fixture(autouse=True)
def isolated_vercel_db(tmp_path, monkeypatch):
    db_file = tmp_path / "test_vercel.db"
    monkeypatch.setenv("KOHRA_DB_PATH", str(db_file))
    monkeypatch.setenv("SECRET_KEY", "test-vercel-secret-key-2026")
    monkeypatch.setenv("BRIEF_PROVIDER", "template")
    monkeypatch.setenv("REQUIRE_LOGIN", "false")
    yield db_file


def _run_asgi(method: str, path: str, body: bytes = b"", headers: list[tuple[bytes, bytes]] | None = None):
    sent = []
    chunks = [body] if body else []

    async def receive():
        if chunks:
            return {"type": "http.request", "body": chunks.pop(0), "more_body": False}
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send(msg):
        sent.append(msg)

    scope = {
        "type": "http",
        "method": method,
        "path": path,
        "query_string": b"",
        "headers": headers or [],
    }
    asyncio.run(app(scope, receive, send))
    start = next(m for m in sent if m["type"] == "http.response.start")
    body_msg = next(m for m in sent if m["type"] == "http.response.body")
    return start["status"], dict(start["headers"]), json.loads(body_msg["body"].decode("utf-8"))


def test_asgi_health_and_options():
    status, headers, data = _run_asgi("GET", "/api/health")
    assert status == 200
    assert data["status"] == "ok"
    assert b"access-control-allow-origin" in headers

    opt_status, _, opt_data = _run_asgi("OPTIONS", "/api/plan")
    assert opt_status == 200
    assert opt_data["ok"] is True


def test_stateless_token_survives_ephemeral_db_reset(tmp_path, monkeypatch):
    signup = lambda_handler(
        {
            "requestContext": {"http": {"method": "POST", "path": "/api/auth/signup"}},
            "body": json.dumps(
                {
                    "name": "Priya Rider",
                    "email": "priya@kohrarun.in",
                    "password": "winter2026",
                    "role": "rider",
                }
            ),
        }
    )
    assert signup["statusCode"] == 201
    token = json.loads(signup["body"])["token"]

    # Simulate cold start / another serverless instance with a fresh empty DB
    monkeypatch.setenv("KOHRA_DB_PATH", str(tmp_path / "fresh_instance.db"))

    status, _, me_data = _run_asgi(
        "GET",
        "/api/auth/me",
        headers=[(b"authorization", f"Bearer {token}".encode("utf-8"))],
    )
    assert status == 200
    assert me_data["user"]["email"] == "priya@kohrarun.in"
    assert me_data["user"]["role"] == "rider"


def test_demo_seeding_on_cold_start(monkeypatch):
    import plan.seed as seed_mod

    monkeypatch.setattr(seed_mod, "_SEEDED", False)
    monkeypatch.setenv("SEED_DEMO_DATA", "true")

    status, _, plans_data = _run_asgi("GET", "/api/plans")
    assert status == 200
    assert len(plans_data["plans"]) == 3

    # Demo account should also be able to log in
    login_status, _, login_data = _run_asgi(
        "POST",
        "/api/auth/login",
        body=json.dumps({"email": "demo@kohrarun.in", "password": "kohra2026"}).encode("utf-8"),
    )
    assert login_status == 200
    assert login_data["user"]["role"] == "dispatcher"


def test_security_rejects_fake_emails_weak_passwords_and_brute_force():
    for bad_email in ("notanemail", "a@b.c", "fake@example.com", "bot@mailinator.com", "me@test.local"):
        resp = lambda_handler(
            {
                "requestContext": {"http": {"method": "POST", "path": "/api/auth/signup"}},
                "body": json.dumps(
                    {
                        "name": "Test User",
                        "email": bad_email,
                        "password": "password123",
                        "role": "rider",
                    }
                ),
            }
        )
        assert resp["statusCode"] == 400, f"Expected 400 for {bad_email}"

    for weak_pw in ("short1", "onlyletters", "12345678"):
        resp = lambda_handler(
            {
                "requestContext": {"http": {"method": "POST", "path": "/api/auth/signup"}},
                "body": json.dumps(
                    {
                        "name": "Real User",
                        "email": "realuser@kohrarun.in",
                        "password": weak_pw,
                        "role": "rider",
                    }
                ),
            }
        )
        assert resp["statusCode"] == 400, f"Expected 400 for weak password {weak_pw}"

    # Rate limit after 5 failed login attempts
    for _ in range(5):
        fail_resp = lambda_handler(
            {
                "requestContext": {"http": {"method": "POST", "path": "/api/auth/login"}},
                "body": json.dumps({"email": "victim@kohrarun.in", "password": "wrongpassword1"}),
            }
        )
        assert fail_resp["statusCode"] == 401

    locked_resp = lambda_handler(
        {
            "requestContext": {"http": {"method": "POST", "path": "/api/auth/login"}},
            "body": json.dumps({"email": "victim@kohrarun.in", "password": "wrongpassword1"}),
        }
    )
    assert locked_resp["statusCode"] == 401
    assert "Too many failed login attempts" in json.loads(locked_resp["body"])["error"]
