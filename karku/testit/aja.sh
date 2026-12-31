#!/bin/sh
# Kaikki testit rinnakkain, noin minuutti. Peli kootaan ensin osista väliaikaiseen tiedostoon, joten index.html:ää ei tarvitse viedä haarassa.
# Yksi osa: sh aja.sh ajo | lento | jalan | taistelu | ikkunat | tietokone | kamera | ajat | vartio | pako | muu | kuorma. Julkaistu versio: PELI=../index.html sh aja.sh
set -eu
cd "$(dirname "$0")"
loki=$(mktemp -d)
trap 'rm -rf "$loki"' EXIT
if [ -z "${PELI:-}" ]; then PELI="$loki/index.html"; python3 ../kokoa.py "$PELI"; else PELI=$(realpath "$PELI"); fi
export PELI
osat="${*:-pako muu vartio ajo lento jalan taistelu ikkunat tietokone kamera ajat}"
n=0;tyot="";tulos=0;kuorma=""
[ $# = 0 ] && kuorma=1
for o in $osat; do
  case $o in kuorma) kuorma=1;continue;; pako|muu) f=peli;; vartio) f=vartio;; *) f=selain;; esac
  n=$((n+1));OSA=$o node "$f.cjs" >"$loki/$n" 2>&1 & tyot="$tyot $!"
done
for p in $tyot; do wait "$p" || tulos=1; done
[ $n = 0 ] || cat $(seq -f "$loki/%g" "$n")
# Kuorma mitataan yksin, jotta muut testit eivät vääristä sitä.
if [ -n "$kuorma" ]; then OSA=kuorma node peli.cjs || tulos=1; OSA=kuorma node selain.cjs || tulos=1; fi
[ $tulos = 0 ] && echo "Kaikki läpi" || echo "VIRHEITÄ"
exit $tulos
