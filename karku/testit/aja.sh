#!/bin/sh
# Kaikki testit rinnakkain, noin minuutti. Yksi osa: OSA=ajo node selain.cjs
set -eu
cd "$(dirname "$0")"
loki=$(mktemp -d)
trap 'rm -rf "$loki"' EXIT
n=0;tyot=""
for t in "pako peli" "muu peli" "ajo selain" "lento selain" "jalan selain" "ikkunat selain" "tietokone selain"; do
  set -- $t;n=$((n+1))
  OSA=$1 node "$2.cjs" >"$loki/$n" 2>&1 & tyot="$tyot $!"
done
tulos=0
for p in $tyot; do wait "$p" || tulos=1; done
cat "$loki"/*
# Kuorma mitataan yksin, jotta muut testit eivät vääristä sitä.
OSA=kuorma node peli.cjs || tulos=1
OSA=kuorma node selain.cjs || tulos=1
[ $tulos = 0 ] && echo "Kaikki läpi" || echo "VIRHEITÄ"
exit $tulos
