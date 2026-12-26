# Lautturi · kaupungin vaihto

Lataa `siirtyma.js` tavallisena selainkomentosarjana tai käytä
`require('./siirtyma.js')`. Moduuli ei navigoi, lue tallennetta tai muuta pelitilaa.
[Liittymät ja käyttöehdot](LAHTEET.md) ovat erillään lippujen tarkistuksesta.

| Lähtö → kohde | id | exit | entry |
| --- | --- | --- | --- |
| hki → tre | hki-tre | hki7-tre | tre7-hki |
| tre → hki | hki-tre | tre7-hki | hki7-tre |
| tre → jyv | tre-jyv | tre7-jyv | jyv7-tre |
| jyv → tre | tre-jyv | jyv7-tre | tre7-jyv |

## Lippu

```js
const { plan, accept } = LautturiSiirtyma
const ticket = plan({ from: 'tre', to: 'hki', mode: 'auto', token: 'koe-1' })
// { v: 1, id: 'hki-tre', from: 'tre', to: 'hki', mode: 'auto',
//   token: 'koe-1', exit: 'tre7-hki', entry: 'hki7-tre' }
accept(ticket, 'hki', 'koe-1') // uusi, tarkistettu lippu
accept(ticket, 'tre', 'koe-1') // null
```

`plan` hyväksyy taulukon suunnat ja kulkutavat `auto`, `pyora`, `jalka`.
Anna jokaiselle matkalle uusi merkkijono tunnisteeksi. Tyhjä tai pelkistä
välilyönneistä koostuva tunniste hylätään. Vertailu on tarkka. Molemmat
funktiot palauttavat virheestä `null`. `accept` edellyttää täsmälleen yllä
kuvattuja kahdeksaa kenttää, versiota 1, oikeaa porttiparia, kohdetta ja
tunnistetta. Anna kohdekaupunki ja odotettu tunniste pelin omasta tilasta.
Tarkistin ei tunnista jo käytettyä lippua tai toisen sallitun kulkutavan
vaihtamista tilalle. Peli vertaa matkaa odottavaan lähtöönsä ja kuluttaa
hyväksytyn lipun kerran.

## Liittäminen peliin

1. Tarjoa aikahyppy vasta molempien päiden hyväksynnän jälkeen. Tarkista
   lähtökaupungin portti, kulkutapa ja molemmat tieosuudet. Pitkä matka
   säilyy omana vaihtoehtonaan.
2. Hae `liittymat.json`-tiedoston `links`-listasta `exit`. Etene pisteestä
   0 ulospäin. Keskiosalle ei ole viivaa tai annettua matka-aikaa.
3. Siirrä matka kohteeseen vain pelaajan valinnalla. Tarkista lippu ennen
   pelitilan muuttamista. Käytä `entry`-tunnuksen viivaa ulkopäästä kohti
   pistettä 0. Säilytä tietokannan järjestys myös paluuta varten.
4. Vaihda portilla kaupungin omaan `links`-tietueeseen. Lipun `entry` on
   tunnus, kaupungin `entry` on [x, z, kulma]. Käytä kaupungin tulopistettä
   ja suuntaa. Älä piirrä väliviivaa eri aineistojen leikkauspisteiden väliin.
5. Säilytä vanhat V1-matkat, niiden etenemä ja `tiet3`-viitteet. Sama
   välin tunnus esiintyy molemmissa järjestelmissä. Uusia ulko-osuuksia
   ei voi sijoittaa vanhan pyöräilyreitin kilometrilukemalla.

## Kokeet

Aja projektin juuresta `node laituri11/maailma/tiet7/testi.cjs`.
Koe tarkistaa CommonJS- ja selainviennin, 12 matkaa, virheelliset liput,
viivojen suunnat, rajat, pituudet ja löytyvät kaupungin portit.
Lisää `--kaupungit`, kun kaikki neljä aluepakettia ovat mukana.

Yhteisessä pelissä kokeile aluevalikosta lähtöä molempiin suuntiin,
aikahypyn ohittamista, hyväksyttyä saapumista ja sivun päivitystä.
Tarkista, ettei käytetty tai väärä lippu siirrä pelaajaa uudelleen eikä
vanhan pitkän matkan jatkaminen avaa uutta siirtymää.
