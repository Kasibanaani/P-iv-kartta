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
node tormays21.cjs
node moottori.cjs
node modet10.cjs
node tarinadata11.cjs
node ../harjoitus/testi.cjs
node kokeilu5.cjs "$@"
node ../harjoitus/kaupunki5.cjs
node ../botit/testi.cjs
node npc-koe.cjs
node tappelu.cjs
node kohtaamiset8.cjs
node maailma.cjs
node kadut7.cjs
node ../maailma/tiet7/testi.cjs --kaupungit
node matka7.cjs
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
# Aloitusvalikko ja pelitilat. Aiemmat harjoituksen, luvun ja V1-
# jatkamisen valikkokokeet tarvitsevat ennen kierrosta 11 käytetyn liittymän.
# Niiden moottori- ja tallennetestit ovat edelleen yllä.
node ajo21-selain.cjs
node valineet21-selain.cjs
node matka7-selain.cjs
node valikot9.cjs
PEUKALO=1 node modet10-selain.cjs
node modet10-selain.cjs
# Yhdistetyn version rinnalla tarkistetaan myös tekijöiden reittiaineistot.
node kerrokset12.cjs
node valopaja.cjs
node sisat16.cjs
node ../maailma/hki-meilahti12/tilat.cjs
node ../maailma/hki-meilahti12/kulku.cjs
node ../maailma/tre-sisat12/kulku.cjs
node ../maailma/jyv-sisat12/testi.cjs
node kerrokset12-selain.cjs
node npc-koe-selain.cjs
VUORO=1 node npc-koe-selain.cjs
node tappelu-selain.cjs
node valopaja-selain.cjs
node sisat16-selain.cjs
node sisat16-ovet.cjs
node tarkastelu-selain.cjs
node takaa22.cjs
node takaa22-selain.cjs
TAKAA=1 node ajo21-selain.cjs
