"""Lightweight local HTTP dev server wrapping Lambda handlers (no SAM CLI required)."""

from __future__ import annotations

import json
from http.server import BaseHTTPRequestHandler, HTTPServer

from plan.handler import lambda_handler as plan_handler


class LocalHandler(BaseHTTPRequestHandler):
    def _send_lambda_response(self, resp: dict):
        status = int(resp.get("statusCode", 200))
        headers = resp.get("headers", {})
        body = resp.get("body", "{}").encode("utf-8")
        self.send_response(status)
        for k, v in headers.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_lambda_response(
            plan_handler({"requestContext": {"http": {"method": "OPTIONS", "path": self.path}}})
        )

    def do_GET(self):
        plan_id = None
        if self.path.startswith("/plan/"):
            plan_id = self.path.split("/plan/", 1)[1].split("?")[0].strip("/")
        event = {
            "requestContext": {"http": {"method": "GET", "path": self.path}},
            "pathParameters": {"planId": plan_id} if plan_id else {},
        }
        self._send_lambda_response(plan_handler(event))

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
        path_params = {}
        if self.path.startswith("/plan/") and self.path.endswith("/nudge"):
            pid = self.path[len("/plan/") : -len("/nudge")].strip("/")
            path_params["planId"] = pid
        event = {
            "requestContext": {"http": {"method": "POST", "path": self.path}},
            "pathParameters": path_params,
            "body": raw_body,
        }
        self._send_lambda_response(plan_handler(event))


if __name__ == "__main__":
    server = HTTPServer(("127.0.0.1", 3000), LocalHandler)
    print("Kohra Run local API listening on http://127.0.0.1:3000")
    server.serve_forever()
