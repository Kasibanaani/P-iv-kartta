#!/bin/sh
set -eu
cd "$(dirname "$0")"
node moottori.cjs
node selain.cjs
