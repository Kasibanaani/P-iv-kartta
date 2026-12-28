#!/bin/sh
set -eu
cd "$(dirname "$0")"
node peli.cjs
if [ "${1:-}" != "--peli" ]; then
  node selain.cjs
fi
