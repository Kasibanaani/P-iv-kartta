# Kuura · Talvipelit

Päivitetty 28.12.2026 · Rattikelkan ensimmäinen versio · [Valikko](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Suoraan rinteeseen](https://kasibanaani.github.io/P-iv-kartta/kuura/#rattikelkka)

## Tila

Rattikelkka on pelattavissa. Kuuravaarassa on 1,6 kilometrin rinne, 364 metriä korkeuseroa ja useita laskulinjoja. Keskilinjaa seuraten lasku kestää noin 81 sekuntia ja siinä on 16 ilmalentoa. Vauhti syntyy kaltevuudesta ja muuttuu kitkan, ilmanvastuksen, käännösten ja alastulojen mukaan. Pieni kulmavirhe säilyttää vauhdin, suurempi vähentää sitä. Huononkin hypyn jälkeen lasku jatkuu.

Matala takakamera seuraa koko matkan. Hahmo, rattikelkka, lumi, hyppyrit, metsä, hissi, vuoret ja kylä ovat itse mallinnettuja. Kaksi peukaloa, hiiri tai näppäimistö. Neljä tempputyyppiä, kierteen molemmat suunnat, vaihtelua palkitseva pisteytys ja paikallinen ennätys ovat käytössä heti. Pelissä ei ole musiikkia, lukituksia eikä uraa.

Kuuran valikko tarkistaa sisarpelien osoitteet `../lumisota/` ja `../talvilatka/` avattaessa. Peli näkyy valittavana, kun sen URL palauttaa HTML-sivun. Paluulinkki on `../kuura/`. Kummallakin sisarpelillä on oma toteutus ja testit. [Ohjaus, tiedostot ja testikomennot](README.md) · [Animaatioiden tilat ja jatkosuunnitelma](ANIMAATIOT.md)

## Tarkistettu

- Fysiikka, eri laskulinjat, kaksi temppua samassa hypyssä, jokainen ele, toistojen väheneminen ja vauhdin vaikutus seuraavaan lentoon. Ensimmäisen hypyn puhdas alastulo 71,3 km/h ja seuraava lento 2,23 s. Kova alastulo 41,3 km/h ja seuraava lento 1,96 s.
- Chromium ja WebKit tietokoneella. Aloitusvalikko, ohjeet, tauko, hiiri, näppäimistö, monikosketus, kesken jäänyt liike, maali, ennätyksen säilyminen, uusinta ja suora pelilinkki. Sama takavoltti tuotti peräkkäisillä hypyillä 390 ja 272 pistettä. Testilasku 2 212 pistettä kummallakin selaimella.
- 320 × 568, 390 × 844, 568 × 320, 844 × 390, 1280 × 720 ja 1440 × 900. Näytön kääntö, vierimättömyys ja simuloidut turvarajat. Kaksi kosketusta Chromiumissa CDP:n kautta ja WebKitissä PointerEvent-tapahtumina. Sisarlinkit paikallisilla testivastauksilla.
- Chromiumin omalla kellolla läpi maalin ja uudelleen lähtöön. Kotka ensimmäisestä hypystä, lopputulos 950 p. Testiympäristön ohjelmistopiirrossa neljän sekunnin otos 34 ruutukutsua sekunnissa.
- Modern Web Guidance, form-factor-adaptation, kosketuskohteet ja turvarajat.

## Ei tarkistettu

Oikean iPhonen Safari, kotinäytön tila, laitekohtaiset näyttöreunat, pitkän pelisession suorituskyky ja kahden oikean peukalon tuntuma. Sisarpelien omat sisällöt ja paluupainikkeet testataan niiden julkaisuissa.

## Seuraavaksi

Tarkista puhelimella vasemman peukalon liikerata, hypyn ennakointi ja alastulon luettavuus. Animaatioiden viimeistelyohje on ANIMAATIOT.md:ssä. Mahdollisia myöhempiä vaiheita ovat uudet laskuvälineet ja uratila.

## Avoimet kysymykset

Ei ensimmäisen version käyttöä estäviä päätöksiä.

## Emilin kommentit
