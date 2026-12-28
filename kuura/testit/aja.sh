#!/bin/sh
# Rinne ensin, sitten selaintestin kolme osaa rinnakkain. Noin minuutti.
set -eu
cd "$(dirname "$0")"
node rinne.cjs
loki=$(mktemp -d)
trap 'rm -rf "$loki"' EXIT
OSA=puhelin node selain.cjs >"$loki/1" 2>&1 & a=$!
OSA=temput node selain.cjs >"$loki/2" 2>&1 & b=$!
OSA=tietokone node selain.cjs >"$loki/3" 2>&1 & c=$!
tulos=0
wait $a || tulos=1
wait $b || tulos=1
wait $c || tulos=1
cat "$loki/1" "$loki/2" "$loki/3"
exit $tulos
