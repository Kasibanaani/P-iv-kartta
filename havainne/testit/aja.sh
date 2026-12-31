#!/bin/sh
set -eu
cd "$(dirname "$0")/../kehitys"
if [ ! -d node_modules ]; then npm ci; fi
if [ -z "${URL:-}" ]; then
  port=${PORT:-4178}
  python3 -m http.server "$port" --bind 127.0.0.1 --directory .. >/dev/null 2>&1 &
  server=$!
  trap 'kill "$server" 2>/dev/null || true' EXIT
  sleep 1
  kill -0 "$server"
  export URL="http://127.0.0.1:$port/"
fi
node geometry.test.mjs
npm test
