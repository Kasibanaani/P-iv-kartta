#!/bin/sh
set -eu
cd "$(dirname "$0")"
node logiikka.js
node selain.js
