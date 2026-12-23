#!/usr/bin/env python3
"""Antares brand website — zero-dependency local preview and inquiry server.

Usage:
    python server.py                      # http://127.0.0.1:8080
    python server.py --port 8090          # another port
    python server.py --host 0.0.0.0       # make the preview reachable on your LAN
    python server.py --no-store           # demo mode: don't persist inquiries
    python server.py --open               # open the site in the default browser

Serves the static, pre-built site from ./site and accepts JSON POSTs to
/api/contact. Valid inquiries are appended to ./data/inquiries.jsonl.
Only the Python standard library is required.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import secrets
import threading
import time
import webbrowser
from collections import defaultdict, deque
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
SITE = (ROOT / "site").resolve()
DATA_DIR = Path(os.environ.get("ANTARES_DATA_DIR", str(ROOT / "data"))).resolve()
LEADS_FILE = DATA_DIR / "inquiries.jsonl"

INTEREST_KEYS = {
    "hpc-data-center",
    "ai-infrastructure",
    "cloud-services",
    "financial-services",
    "healthcare",
    "machine-learning",
    "media-entertainment",
    "other-industries",
    "physical-ai-robotics",
    "retail-commerce",
}
GPU_OPTIONS = {
    "nvidia-vr200-nvl72",
    "nvidia-gb300-nvl72",
    "nvl72-hgx-b300",
    "other",
}
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$")
SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "Content-Security-Policy": (
        "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "
        "script-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; "
        "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    ),
}

STORE_LOCK = threading.Lock()
RATE_LOCK = threading.Lock()
RATE_SEEN: dict[str, deque[float]] = defaultdict(deque)
RATE_WINDOW = 600.0
RATE_LIMIT = int(os.environ.get("ANTARES_RATE_LIMIT", "20"))
NO_STORE = os.environ.get("ANTARES_NO_STORE", "") == "1"


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def clean_text(value: object, limit: int) -> str:
    """Return a trimmed single-line safe string (control chars removed)."""
    if not isinstance(value, str):
        return ""
    value = "".join(" " if ord(ch) < 32 or ord(ch) == 127 else ch for ch in value)
    return value.strip()[:limit]


def validate_inquiry(payload: object) -> tuple[dict | None, dict[str, str]]:
    """Return (normalised lead, errors). Errors are keyed by field name."""
    if not isinstance(payload, dict):
        return None, {"form": "Invalid request body."}

    data = {
        "firstName": clean_text(payload.get("firstName"), 81),
        "lastName": clean_text(payload.get("lastName"), 81),
        "company": clean_text(payload.get("company"), 141),
        "email": clean_text(payload.get("email"), 181),
        "interest": clean_text(payload.get("interest"), 101),
        "gpu": clean_text(payload.get("gpu"), 101),
        "message": clean_text(payload.get("message"), 2001),
        "lang": clean_text(payload.get("lang"), 10) or "en",
        "page": clean_text(payload.get("page"), 300),
    }
    errors: dict[str, str] = {}
    if not data["firstName"]:
        errors["firstName"] = "First name is required."
    elif len(data["firstName"]) > 80:
        errors["firstName"] = "First name is too long."
    if not data["lastName"]:
        errors["lastName"] = "Last name is required."
    elif len(data["lastName"]) > 80:
        errors["lastName"] = "Last name is too long."
    if not data["company"]:
        errors["company"] = "Company name is required."
    elif len(data["company"]) > 140:
        errors["company"] = "Company name is too long."
    if not data["email"]:
        errors["email"] = "A business email is required."
    elif len(data["email"]) > 180 or not EMAIL_RE.match(data["email"]):
        errors["email"] = "Please enter a valid email address."
    if data["interest"] not in INTEREST_KEYS:
        errors["interest"] = "Please select a valid area of interest."
    if data["gpu"] and data["gpu"] not in GPU_OPTIONS:
        errors["gpu"] = "Please select a listed platform or leave it blank."
    if len(data["message"]) > 2000:
        errors["message"] = "Message must be 2000 characters or fewer."

    consent = payload.get("consent")
    if consent not in (True, "yes", "true", "1", "on"):
        errors["consent"] = "Consent is required to respond to your inquiry."
    if data["lang"] not in {"en", "zh"}:
        data["lang"] = "en"

    return (None, errors) if errors else (data, {})


def rate_limited(ip: str) -> bool:
    if RATE_LIMIT <= 0:
        return False
    now = time.monotonic()
    with RATE_LOCK:
        seen = RATE_SEEN[ip]
        while seen and now - seen[0] > RATE_WINDOW:
            seen.popleft()
        if len(seen) >= RATE_LIMIT:
            return True
        seen.append(now)
        return False


def save_lead(data: dict, ip: str, user_agent: str) -> str:
    lead_id = secrets.token_hex(6)
    record = {
        "id": lead_id,
        "receivedAt": now_iso(),
        **data,
        "source": {
            "ip": ip,
            "userAgent": user_agent[:300],
        },
    }
    if NO_STORE:
        return lead_id
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    line = json.dumps(record, ensure_ascii=False, separators=(",", ":")) + "\n"
    with STORE_LOCK:
        with LEADS_FILE.open("a", encoding="utf-8", newline="\n") as handle:
            handle.write(line)
    return lead_id


class Handler(SimpleHTTPRequestHandler):
    server_version = "AntaresPreview/1.0"
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE), **kwargs)

    # ---------- helpers ----------------------------------------------------
    def end_headers(self) -> None:
        for name, value in SECURITY_HEADERS.items():
            self.send_header(name, value)
        request_path = urlsplit(self.path).path
        if request_path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store")
        elif self.command in ("GET", "HEAD") and request_path.startswith("/assets/"):
            self.send_header("Cache-Control", "public, max-age=3600")
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _json(self, status: int, obj: dict, *, allow: str | None = None) -> None:
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        if allow:
            self.send_header("Allow", allow)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(raw)

    def translate_path(self, path: str) -> str:
        """Resolve a URL path inside ./site; never escape it."""
        raw_path = unquote(urlsplit(path).path)
        rel = raw_path.lstrip("/")
        candidate = (SITE / rel).resolve()
        try:
            candidate.relative_to(SITE)
        except ValueError:
            return str(SITE / "__not_found__")
        return str(candidate)

    def _request_path(self) -> str:
        return unquote(urlsplit(self.path).path)

    # ---------- HTTP verbs -------------------------------------------------
    def do_HEAD(self) -> None:
        path = self._request_path()
        if path in ("/api/health", "/api/contact"):
            if path == "/api/health":
                self._json(200, {"ok": True, "service": "antares-emerald"})
            else:
                self._json(405, {"ok": False}, allow="POST")
            return
        super().do_HEAD()

    def do_GET(self) -> None:
        path = self._request_path()
        if path == "/api/health":
            self._json(200, {"ok": True, "service": "antares-emerald", "storage": "disabled" if NO_STORE else "file"})
            return
        if path == "/api/contact":
            self._json(405, {"ok": False, "error": "Use POST to submit an inquiry."}, allow="POST")
            return
        super().do_GET()

    def do_POST(self) -> None:
        # One-shot connections keep unread error bodies from confusing keep-alive.
        self.close_connection = True
        path = self._request_path()
        if path != "/api/contact":
            if path.startswith("/api/"):
                self._json(404, {"ok": False, "error": "Not found."})
            else:
                self._json(405, {"ok": False, "error": "Method not allowed."}, allow="GET, HEAD")
            return

        ctype = (self.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        if ctype != "application/json":
            self._json(415, {"ok": False, "error": "Send application/json."})
            return
        try:
            length = int(self.headers.get("Content-Length") or "0")
        except ValueError:
            self._json(400, {"ok": False, "error": "Invalid Content-Length."})
            return
        if length <= 0:
            self._json(400, {"ok": False, "error": "Request body is empty."})
            return
        if length > 32768:
            self._json(413, {"ok": False, "error": "Request body is too large."})
            return

        try:
            raw = self.rfile.read(length)
            payload = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._json(400, {"ok": False, "error": "Request body must be valid UTF-8 JSON."})
            return

        if not isinstance(payload, dict):
            self._json(400, {"ok": False, "error": "Request body must be a JSON object."})
            return

        ip = self.client_address[0] if self.client_address else "unknown"
        if rate_limited(ip):
            self._json(429, {"ok": False, "error": "Too many inquiries. Please try again later."})
            return

        # Honeypot: acknowledge silently, never store or forward the submission.
        if str(payload.get("website") or "").strip():
            self._json(200, {"ok": True, "id": "received"})
            return

        data, errors = validate_inquiry(payload)
        if errors:
            self._json(400, {"ok": False, "errors": errors})
            return

        try:
            lead_id = save_lead(data, ip, self.headers.get("User-Agent", ""))
        except OSError:
            self.log_error("Could not write lead to %s", LEADS_FILE)
            self._json(500, {"ok": False, "error": "The inquiry could not be saved. Please email hello@antares.cloud."})
            return
        self._json(200, {"ok": True, "id": lead_id})

    # ---------- routing polish --------------------------------------------
    def send_error(self, code: int, message: str | None = None, explain: str | None = None) -> None:
        """Serve the branded 404 for missing pages, while keeping 4xx honest for assets."""
        if code == 404 and self.command in ("GET", "HEAD"):
            path = self._request_path()
            not_found_file = SITE / "404.html"
            is_asset = path.startswith("/assets/") or "." in Path(path).name
            if not is_asset and not path.startswith("/api/") and not_found_file.is_file():
                try:
                    raw = not_found_file.read_bytes()
                    self.send_response(404)
                    self.send_header("Content-Type", "text/html; charset=utf-8")
                    self.send_header("Content-Length", str(len(raw)))
                    self.end_headers()
                    if self.command != "HEAD":
                        self.wfile.write(raw)
                    return
                except (BrokenPipeError, ConnectionResetError):
                    return
        super().send_error(code, message, explain)

    def log_message(self, fmt: str, *args) -> None:
        # A compact access log; no query strings or bodies are printed.
        print(f"[{self.log_date_time_string()}] {self.client_address[0]} {fmt % args}", flush=True)


class Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main() -> None:
    parser = argparse.ArgumentParser(description="Antares brand website preview server")
    parser.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8080")))
    parser.add_argument("--no-store", action="store_true", help="accept inquiries but do not write leads.jsonl (demo)")
    parser.add_argument("--open", action="store_true", help="open the site in your default browser")
    args = parser.parse_args()

    global NO_STORE
    NO_STORE = bool(args.no_store) or NO_STORE
    if not (SITE / "index.html").is_file():
        raise SystemExit("Build output not found. Run: python tools/build_site.py")

    httpd = Server((args.host, args.port), Handler)
    host = args.host if args.host not in ("0.0.0.0", "::") else "127.0.0.1"
    print(f"Antares site → http://{host}:{args.port}/", flush=True)
    if args.host in ("0.0.0.0", "::"):
        print("LAN preview enabled; use this computer's IP address from phones and tablets.", flush=True)
    print(f"Inquiry storage → {'DISABLED (demo mode)' if NO_STORE else LEADS_FILE}", flush=True)
    print("Press Ctrl+C to stop.", flush=True)
    if args.open:
        threading.Timer(0.6, lambda: webbrowser.open(f"http://{host}:{args.port}/")).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Antares preview server.", flush=True)
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
