#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -f "$tmp/loppu.json"; rmdir "$tmp"' EXIT
node moottori.cjs "$tmp/loppu.json"
python3 -u selain.py "$tmp/loppu.json"
