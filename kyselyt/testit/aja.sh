#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node --check kuori.js
node --check sw.js
node testit/moottori.cjs
node testit/selain.cjs
