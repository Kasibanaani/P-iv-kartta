#!/bin/sh
set -eu
cd "$(dirname "$0")"
node logiikka.cjs
if [ "${1:-}" = "--selain" ]; then node selain.cjs; fi
