"""Lightweight local HTTP dev server wrapping Lambda handlers (no SAM CLI required)."""

from __future__ import annotations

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

    def _forward(self, method: str):
        length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
        hdrs = {k: v for k, v in self.headers.items()}
        event = {
            "requestContext": {"http": {"method": method, "path": self.path}},
            "headers": hdrs,
            "body": raw_body,
        }
        self._send_lambda_response(plan_handler(event))

    def do_OPTIONS(self):
        self._forward("OPTIONS")

    def do_GET(self):
        self._forward("GET")

    def do_POST(self):
        self._forward("POST")

    def do_DELETE(self):
        self._forward("DELETE")


if __name__ == "__main__":
    server = HTTPServer(("127.0.0.1", 3000), LocalHandler)
    print("Kohra Run local API listening on http://127.0.0.1:3000")
    server.serve_forever()
