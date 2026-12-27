#!/bin/sh
set -eu
# Valinnainen vertailuversio suhteessa kutsujan hakemistoon.
case "${1-}" in
  ""|/*) ;;
  *) set -- "$PWD/$1" ;;
esac
cd "$(dirname "$0")"
node ../auto/testi.cjs
node auto6.cjs "$@"
node moottori.cjs
node modet10.cjs
node ../harjoitus/testi.cjs
node kokeilu5.cjs "$@"
node ../harjoitus/kaupunki5.cjs
node ../botit/testi.cjs
node kohtaamiset8.cjs
node maailma.cjs
node kadut7.cjs
node ../maailma/tiet7/testi.cjs --kaupungit
node matka7.cjs
node matka7-selain.cjs
node ../maailma/jyv7-etela/kulku.cjs
node ../maailma/tre7-etela/kulku.cjs
node ../maailma/tre7-ita/kulku.cjs
node ../maailma/hki7-lansi/kulku.cjs
node ../maailma/hki7-ita/kulku.cjs
node laajennus.cjs
node retki.cjs
node ../pyora/testi.cjs
node taidot.cjs "$@"
node ../maailma/hki-asema/kulku.cjs
node ../maailma/hki-lansi/kulku.cjs
node ../maailma/tre/reitit.cjs
node ../maailma/jyv/reitit.cjs
node ../maailma/hki-ita/kulku.cjs
node ../maailma/hki-arkadia/kulku.cjs
node ../maailma/tre-ita/kulku.cjs
node ../maailma/jyv-lansi/kulku.cjs
node ../maailma/hki3-ita/kulku.cjs
node ../maailma/hki3-lansi/kulku.cjs
node ../maailma/tre3-lansi/kulku.cjs
node ../maailma/jyv3-ita/kulku.cjs
node ../maailma/tiet3/kulku.cjs
ROAD=1 node auto6-selain.cjs
node selain.cjs
node alueet.cjs
node taidot-selain.cjs
node ele3.cjs
CHROME=1 node retki-selain.cjs
node kamera3.cjs
node ../harjoitus/selain.cjs
node ilme3b.cjs
node kokeilu5-selain.cjs
node kohtaamiset8-selain.cjs
node valikot9.cjs
node modet10-selain.cjs
