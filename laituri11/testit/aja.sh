#!/bin/sh
set -eu
cd "$(dirname "$0")"
node moottori.cjs
node maailma.cjs
node ../maailma/hki-asema/kulku.cjs
node ../maailma/hki-lansi/kulku.cjs
node ../maailma/tre/reitit.cjs
node ../maailma/jyv/reitit.cjs
node selain.cjs
node alueet.cjs
