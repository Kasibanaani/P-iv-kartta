#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test pruju.cjs
