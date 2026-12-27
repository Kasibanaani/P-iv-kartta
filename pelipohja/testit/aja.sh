#!/bin/sh
set -eu
cd "$(dirname "$0")"
node moottori.cjs
if [ "${VAIN_MOOTTORI:-0}" != 1 ]; then
  node selain.cjs chromium "$@" &
  pid=$!
  status=0
  node selain.cjs webkit "$@" || status=1
  wait "$pid" || status=1
  exit "$status"
fi
