# Appi-appi · Havainne

[Avaa Havainne](https://kasibanaani.github.io/P-iv-kartta/havainne/) · [Ohje](kehitys/README.md) · [Kehityksen tila](TILA.md)

Havainne on puhelimella ja tietokoneella toimiva sovellusten ulkoasun ja siirtymien muokkain. Tämä versio on erillinen kokoelman aiemmasta `appiappi/`-sovelluksesta. Kohdista muutospyynnöt kansioon `havainne/`.

Aloita valitsemalla **Polku → Uusi tyhjä projekti**. Lisää alapalkki, napauta Haku-painiketta ja valitse **Luo ja avaa uusi sivu**. Kokeile siirtymiä esikatselussa.

Projektit tallentuvat selaimeesi. Voit siirtää projektin aiemmasta esikatselusta, toisesta selaimesta tai toiselta laitteelta valitsemalla ensin **Vie projekti** ja avaamalla ladatun JSON-tiedoston täällä toiminnolla **Tuo projekti**.

## Muutokset ja julkaisu

Muokkaa tiedostoja hakemistossa `havainne/kehitys/src/`. Käytä Node.js 24:ää ja npm:ää. Aja repon juuresta seuraavat komennot.

```sh
cd havainne/kehitys
npm ci
npm run build
cp dist/Appi-appi.html ../index.html
cd ../..
sh havainne/testit/aja.sh
```

Julkaisuun tarvitaan sekä lähdekoodin muutokset että niistä luotu `havainne/index.html`. HTML sisältää kuvan, kirjasimen, ohjelman ja kirjastojen lisenssit. Testit käyttävät Python 3:a ja Chromiumia. Testaa nimenomaan julkaistava tiedosto. Pelkkä kehityspalvelimen tarkistus ei kata yhden tiedoston koontia.
