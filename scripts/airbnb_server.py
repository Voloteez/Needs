#!/usr/bin/env python3
"""
Airbnb scraper HTTP service.
Runs on port 8123 and exposes a POST /scrape endpoint.

Usage: python3 scripts/airbnb_server.py
"""

import json
from http.server import HTTPServer, BaseHTTPRequestHandler
from airbnb_scrape import scrape_listing


class ScrapeHandler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path != '/scrape':
            self.send_error(404)
            return

        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length)

        try:
            data = json.loads(body)
        except json.JSONDecodeError:
            self.send_json({"error": "Invalid JSON"}, 400)
            return

        url = data.get('url', '')
        if not url:
            self.send_json({"error": "Missing url"}, 400)
            return

        print(f"Scraping: {url}")
        result = scrape_listing(url)
        status = 200 if result.get('success') else 502
        self.send_json(result, status)

    def do_GET(self):
        if self.path == '/health':
            self.send_json({"status": "ok"})
        else:
            self.send_error(404)

    def send_json(self, data: dict, status: int = 200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def log_message(self, format, *args):
        print(f"[airbnb-scraper] {args[0]}")


if __name__ == '__main__':
    port = 8123
    server = HTTPServer(('127.0.0.1', port), ScrapeHandler)
    print(f"Airbnb scraper service running on http://localhost:{port}")
    print(f"  POST /scrape  - Scrape a listing")
    print(f"  GET  /health  - Health check")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...")
        server.server_close()
