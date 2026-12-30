#!/bin/sh
# Kaikki testit rinnakkain, noin minuutti. Peli kootaan ensin osista väliaikaiseen tiedostoon.
# Yksi osa: sh aja.sh vartio | sladi | botit1 | botit2 | tonaisy | reitti | ajo | lento | lento2 | kisa | kisa2 | saadot | tietokone | kuorma. Julkaistu versio: PELI=../index.html sh aja.sh
set -eu
cd "$(dirname "$0")"
loki=$(mktemp -d)
trap 'rm -rf "$loki"' EXIT
if [ -z "${PELI:-}" ]; then PELI="$loki/index.html"; python3 ../kokoa.py "$PELI"; else PELI=$(realpath "$PELI"); fi
export PELI loki
osat="${*:-saadot kisa kisa2 lento lento2 ajo tietokone vartio sladi botit1 botit2 tonaisy reitti}"
kuorma=""
[ $# = 0 ] && kuorma=1
lista=""
for o in $osat; do if [ "$o" = kuorma ]; then kuorma=1; else lista="$lista $o"; fi; done
cat >"$loki/yksi.sh" <<'Y'
case $1 in vartio|sladi) f=$1;; botit1|botit2|tonaisy|reitti) f=peli;; *) f=selain;; esac
OSA=$1 node "$f.cjs" >"$loki/$1.txt" 2>&1 || touch "$loki/virhe"
Y
# Enintään viisi yhtä aikaa, pisimmät ensin.
[ -z "$lista" ] || printf '%s\n' $lista | xargs -P 5 -n 1 sh "$loki/yksi.sh"
for o in $lista; do cat "$loki/$o.txt"; done
# Kuorma mitataan yksin, jotta muut testit eivät vääristä sitä.
if [ -n "$kuorma" ]; then OSA=kuorma node peli.cjs || touch "$loki/virhe"; OSA=kuorma node selain.cjs || touch "$loki/virhe"; fi
if [ -e "$loki/virhe" ]; then echo "VIRHEITÄ"; exit 1; fi
echo "Kaikki läpi"
