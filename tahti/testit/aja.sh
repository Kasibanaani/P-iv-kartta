#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ -d kehitys/tests ]; then
  node --experimental-strip-types --test --test-isolation=none kehitys/tests/*.test.mjs
else
  node --experimental-strip-types --test --test-isolation=none tests/*.test.mjs
fi
python3 testit/run.py "$@"
