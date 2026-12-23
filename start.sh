#!/bin/sh
# Antares local preview (macOS / Linux). Requires Python 3.9+.
cd "$(dirname "$0")" || exit 1
exec python3 server.py --open --port 8080
