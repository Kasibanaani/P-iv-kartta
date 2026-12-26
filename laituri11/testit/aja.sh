#!/bin/sh
set -eu
# Valinnainen vertailuversio suhteessa kutsujan hakemistoon.
case "${1-}" in
  ""|/*) ;;
  *) set -- "$PWD/$1" ;;
esac
cd "$(dirname "$0")"
node moottori.cjs
node maailma.cjs
node laajennus.cjs
node taidot.cjs "$@"
node ../maailma/hki-asema/kulku.cjs
node ../maailma/hki-lansi/kulku.cjs
node ../maailma/tre/reitit.cjs
node ../maailma/jyv/reitit.cjs
node selain.cjs
node alueet.cjs
node taidot-selain.cjs
