#!/bin/sh
set -eu
cd "$(dirname "$0")"
node peli.cjs
python3 selain.py "$@"
