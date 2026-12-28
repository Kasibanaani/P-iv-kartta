# Kuura · Talvipelit

Päivitetty 28.12.2026 · Kolme pelattavaa lajia · [Suunnitelma ja ohjeet Claudelle](SUUNNITELMA.md) · [Valikko](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Suoraan rinteeseen](https://kasibanaani.github.io/P-iv-kartta/kuura/#rattikelkka)

## Tila

Rattikelkka on pelattavissa. Kuuravaarassa on 1,6 kilometrin rinne, 364 metriä korkeuseroa ja useita laskulinjoja. Keskilinjaa seuraten lasku kestää noin 81 sekuntia ja siinä on 16 ilmalentoa. Vauhti syntyy kaltevuudesta ja muuttuu kitkan, ilmanvastuksen, käännösten ja alastulojen mukaan. Pieni kulmavirhe säilyttää vauhdin, suurempi vähentää sitä. Huononkin hypyn jälkeen lasku jatkuu.

Matala takakamera seuraa koko matkan. Hahmo, rattikelkka, lumi, hyppyrit, metsä, hissi, vuoret ja kylä ovat itse mallinnettuja. Kaksi peukaloa, hiiri tai näppäimistö. Neljä tempputyyppiä, kierteen molemmat suunnat, vaihtelua palkitseva pisteytys ja paikallinen ennätys ovat käytössä heti. Pelissä ei ole musiikkia, lukituksia eikä uraa.

Kuura pysyy samassa ikkunassa kaikissa lajeissa. [Manifesti](manifest.webmanifest) rajaa sovelluksen polkuun `kuura/`. [Lumisota](../lumisota/TILA.md) ja [Lätkä](../talvilatka/TILA.md) käynnistyvät reiteillä `#lumisota` ja `#talvilatka`. Pelin nuoli palauttaa yhdellä painalluksella samaan valikkoon. Vanhat lajiosoitteet ja ennätysavain säilyvät. Jos rinteen WebGL-piirto ei käynnisty, muut linkit toimivat edelleen. Laajennukset, työhaarat, vastuut ja animaatioiden suunnat on koottu [suunnitelmaan](SUUNNITELMA.md).

[Ohjaus, tiedostot ja testikomennot](README.md) · [Rattikelkan animaatiot](ANIMAATIOT.md)

## Animaatiot ja syötteet

- `#talvipelit` hallitsee näkymiä `home`, `ride`, `pause`, `guide` ja `end`. Vasen veto tai nuolet ohjaavat kelkkaa. Ilmassa vasen pystysuuntainen liike säätää asentoa, oikean puolen pyyhkäisy tai napautus käynnistää tempun. [Näppäimet ja eleet](README.md#pelaaminen).
- `#rinne` omistaa liikkeen, ilmalennon ja pisteet. `#kuva` lukee asennon funktiolla `poseFor(p,time,menu)`. Aika on sekunteina, kulmat radiaaneina ja alamäki kulkee +Z-suuntaan. Tauolla kuva pysähtyy.
- Vaihdettavia ovat kelkan malli `snowRacer`, hahmo `boy`, värit sekä lumi ja jäljet `spray`. Katso [asentokentät ja työtapa](ANIMAATIOT.md) ennen vaihtoa. Säilytä ohjaus sekä fysiikan 120 Hz:n askel.

## Tarkistettu

- Fysiikka, eri laskulinjat, kaksi temppua samassa hypyssä, jokainen ele, toistojen väheneminen ja vauhdin vaikutus seuraavaan lentoon. Ensimmäisen hypyn puhdas alastulo 71,3 km/h ja seuraava lento 2,23 s. Kova alastulo 41,3 km/h ja seuraava lento 1,96 s.
- Chromium ja WebKit tietokoneella. Aloitusvalikko, ohjeet, tauko, hiiri, näppäimistö, monikosketus, kesken jäänyt liike, maali, ennätyksen säilyminen, uusinta ja suora pelilinkki. Sama takavoltti tuotti peräkkäisillä hypyillä 390 ja 272 pistettä. Testilasku 2 212 pistettä kummallakin selaimella.
- 320 × 568, 390 × 844, 568 × 320, 844 × 390, 1280 × 720 ja 1440 × 900. Näytön kääntö, vierimättömyys ja simuloidut turvarajat. Kaksi kosketusta Chromiumissa CDP:n kautta ja WebKitissä PointerEvent-tapahtumina. [Yhteistesti](testit/valikko.py) käy läpi kaikki kolme oikeaa lajia. Se tarkistaa käännöksen, lumipallon heiton, kiekkosyötön ja paluun jälkeen kaikki kolme valintaa.
- Chromiumin omalla kellolla läpi maalin ja uudelleen lähtöön. Kotka ensimmäisestä hypystä, lopputulos 950 p. Testiympäristön ohjelmistopiirrossa neljän sekunnin otos 34 ruutukutsua sekunnissa.
- [Yhteistesti](testit/valikko.py) tarkistaa manifestin ja kuvakkeet, pääikkunan pysymisen Kuuran osoitteessa, paluun myös tauolta ja suorista osoitteista, näytön reunat, selaushistorian ja ennätysavaimen säilymisen.
- Modern Web Guidance, form-factor-adaptation ja stack-drill-down.

## Ei tarkistettu

Oikean iPhonen Safari, kotinäytön tila, laitekohtaiset näyttöreunat, pitkän pelisession suorituskyky ja kahden oikean peukalon tuntuma.

## Seuraavaksi

Avaa Kuura nykyisestä Koti-valikon kuvakkeesta ja testaa, pysyykö ikkuna ilman selaimen palkkeja kaikissa lajeissa. Tarkista puhelimella vasemman peukalon liikerata, hypyn ennakointi ja alastulon luettavuus. Animaatioiden viimeistelyohje on ANIMAATIOT.md:ssä. Mahdollisia myöhempiä vaiheita ovat uudet laskuvälineet ja uratila.

## Avoimet kysymykset

Ei ensimmäisen version käyttöä estäviä päätöksiä.

## Emilin kommentit
