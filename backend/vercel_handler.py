"""Vercel Python runtime entrypoint (ASGI app + BaseHTTPRequestHandler fallback)."""

from __future__ import annotations

from http.server import BaseHTTPRequestHandler
from typing import Any, Awaitable, Callable

from plan.handler import lambda_handler as plan_handler


async def app(
    scope: dict[str, Any],
    receive: Callable[[], Awaitable[dict[str, Any]]],
    send: Callable[[dict[str, Any]], Awaitable[None]],
) -> None:
    """Framework-free ASGI 3.0 entrypoint for Vercel Python Services."""
    scope_type = scope.get("type")
    if scope_type == "lifespan":
        while True:
            msg = await receive()
            if msg.get("type") == "lifespan.startup":
                await send({"type": "lifespan.startup.complete"})
            elif msg.get("type") == "lifespan.shutdown":
                await send({"type": "lifespan.shutdown.complete"})
                return
        return

    if scope_type != "http":
        return

    method = str(scope.get("method", "GET")).upper()
    path = str(scope.get("path", "/"))
    query_bytes = scope.get("query_string") or b""
    query_str = query_bytes.decode("latin-1") if isinstance(query_bytes, (bytes, bytearray)) else str(query_bytes)
    full_path = f"{path}?{query_str}" if query_str else path

    headers: dict[str, str] = {}
    for raw_k, raw_v in scope.get("headers") or []:
        k = raw_k.decode("latin-1") if isinstance(raw_k, (bytes, bytearray)) else str(raw_k)
        v = raw_v.decode("latin-1") if isinstance(raw_v, (bytes, bytearray)) else str(raw_v)
        headers[k] = v

    body_chunks: list[bytes] = []
    while True:
        message = await receive()
        if message.get("type") == "http.request":
            chunk = message.get("body") or b""
            if chunk:
                body_chunks.append(chunk)
            if not message.get("more_body", False):
                break
        elif message.get("type") == "http.disconnect":
            break

    raw_body = b"".join(body_chunks).decode("utf-8") if body_chunks else "{}"
    event = {
        "requestContext": {"http": {"method": method, "path": full_path}},
        "headers": headers,
        "body": raw_body,
    }
    resp = plan_handler(event)

    status = int(resp.get("statusCode", 200))
    resp_headers = [
        (str(k).lower().encode("latin-1"), str(v).encode("latin-1"))
        for k, v in (resp.get("headers") or {}).items()
    ]
    resp_body = str(resp.get("body", "{}")).encode("utf-8")

    await send(
        {
            "type": "http.response.start",
            "status": status,
            "headers": resp_headers,
        }
    )
    await send(
        {
            "type": "http.response.body",
            "body": resp_body,
            "more_body": False,
        }
    )


class handler(BaseHTTPRequestHandler):
    """Fallback @vercel/python BaseHTTPRequestHandler entrypoint."""

    def _send_lambda_response(self, resp: dict) -> None:
        status = int(resp.get("statusCode", 200))
        headers = resp.get("headers", {})
        body = resp.get("body", "{}").encode("utf-8")
        self.send_response(status)
        for k, v in headers.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _forward(self, method: str) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
        hdrs = {k: v for k, v in self.headers.items()}
        event = {
            "requestContext": {"http": {"method": method, "path": self.path}},
            "headers": hdrs,
            "body": raw_body,
        }
        self._send_lambda_response(plan_handler(event))

    def do_OPTIONS(self) -> None:
        self._forward("OPTIONS")

    def do_GET(self) -> None:
        self._forward("GET")

    def do_POST(self) -> None:
        self._forward("POST")

    def do_DELETE(self) -> None:
        self._forward("DELETE")
