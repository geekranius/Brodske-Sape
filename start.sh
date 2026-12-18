#!/usr/bin/env sh
# Brodske šape — pokretanje servera (Linux / macOS)
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js nije instaliran. Instaliraj ga s https://nodejs.org (LTS) i pokreni ponovno."
  exit 1
fi
exec node server.mjs
