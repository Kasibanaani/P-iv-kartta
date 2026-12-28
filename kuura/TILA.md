# Kuura · Talvipelit

Päivitetty 28.12.2026 · Avoin Kuuravaara ja säädettävä takakamera · [Suunnitelma ja ohjeet Claudelle](SUUNNITELMA.md) · [Valikko](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Suoraan rinteeseen](https://kasibanaani.github.io/P-iv-kartta/kuura/#rattikelkka)

## Tila

Rattikelkka on pelattavissa. Kuuravaarassa on 1,6 kilometrin rinne, 364 metriä korkeuseroa ja useita laskulinjoja. Keskilinjaa seuraten lasku kestää noin 81 sekuntia ja siinä on 16 ilmalentoa. Vauhti syntyy kaltevuudesta ja muuttuu kitkan, ilmanvastuksen, käännösten ja alastulojen mukaan. Pieni kulmavirhe säilyttää vauhdin, suurempi vähentää sitä. Huononkin hypyn jälkeen lasku jatkuu.

Laskualue on 80 metriä leveä. Tuulenpuoleinen vasen laita tarjoaa leveitä nokkia ja kumpuja, oikealla hissin vieressä on tiheämpi hyppyrisarja. Keskeltä voi ajaa kummallekin puolelle. Rinteessä on yhteensä 41 merkittyä nokkaa ja koko rinteen levyinen maaliviiva. Kaarrevastus kasvaa ohjauksen voimakkuuden ja vauhdin mukana. Hitaassa vauhdissa se väistyy, jotta kelkka selviää nousuista. Suoraan laskiessa ja lennossa tätä vastusta ei ole.

Matala takakamera seuraa koko matkan hieman aiempaa kauempaa. Oikean puolen vaakavedolla voi katsoa sivulle lumella. Ohjeet ovat kysymysmerkissä. Sieltä ja tauolta löytyvät viisiportaiset ohjaus-, kamera- ja etäisyyssäädöt. Kelkka painuu nokalla, kaartaa painonsiirrolla ja nostaa lunta jalaksista. Korkean alastulon tärähdys vaimenee 235 millisekunnissa. Vähennetty liike poistaa tärähdyksen ja irtoamisen kamerajouston.

Hahmo, rattikelkka, lumi, hyppyrit, metsä, hissi, vuoret ja kylä ovat itse mallinnettuja. Ohjata voi kahdella peukalolla, hiirellä tai näppäimistöllä. Neljä tempputyyppiä, kierteen molemmat suunnat, vaihtelua palkitseva pisteytys ja paikallinen ennätys ovat käytössä heti. Pelissä ei ole musiikkia, lukituksia eikä uraa.

Kuura pysyy samassa ikkunassa kaikissa lajeissa. [Manifesti](manifest.webmanifest) rajaa sovelluksen polkuun `kuura/`. [Lumisota](../lumisota/TILA.md) ja [Lätkä](../talvilatka/TILA.md) käynnistyvät reiteillä `#lumisota` ja `#talvilatka`. Pelin nuoli palauttaa yhdellä painalluksella samaan valikkoon. Vanhat lajiosoitteet, ennätys ja lajien omat säädöt säilyvät. Lumisodan Kivitorilla voi valita minuutin ottelun tai liikkua vapaasti. Jos rinteen WebGL-piirto ei käynnisty, muut linkit toimivat edelleen. Laajennukset, työhaarat, vastuut ja animaatioiden suunnat on koottu [suunnitelmaan](SUUNNITELMA.md).

[Ohjaus, tiedostot ja testikomennot](README.md) · [Rattikelkan animaatiot](ANIMAATIOT.md)

## Animaatiot ja syötteet

- `#talvipelit` hallitsee näkymiä `home`, `ride`, `pause`, `guide`, `prefs` ja `end`. Vasen veto tai nuolet ohjaavat kelkkaa. Ilmassa vasen pystysuuntainen liike säätää asentoa, oikean puolen pyyhkäisy tai napautus käynnistää tempun. [Näppäimet ja eleet](README.md#pelaaminen).
- `#rinne` omistaa liikkeen, ilmalennon ja pisteet. `#kuva` lukee asennon funktiolla `poseFor(p,time,menu)`. Aika on sekunteina, kulmat radiaaneina ja alamäki kulkee +Z-suuntaan. Tauolla kuva pysähtyy.
- Vaihdettavia ovat kelkan malli `snowRacer`, hahmo `boy`, värit sekä lumi ja jäljet `spray`. Katso [asentokentät ja työtapa](ANIMAATIOT.md) ennen vaihtoa. Säilytä ohjaus sekä fysiikan 120 Hz:n askel.

## Tarkistettu

- Testiohjauksella vasemmalla 14 hyppyä ja 29,6 s ilmaa, keskellä 16 hyppyä ja oikealla 17 hyppyä ja 39,4 s ilmaa. Kaikki maaliin. 136 metrin kohdalla suora ajo 75,8 km/h, loiva S-mutka 74,9 ja tiukka 72,0. Seuraava hyppy 156 metrissä kesti vastaavasti 2,23, 2,21 ja 2,15 s. Jatkuva ohjaus molemmille reunoille, 24 mutkittelevaa laskua ja hitaiden alastulojen sarja sisältyvät rinnetestiin. Erillisessä 380 ohjausyhdistelmän rasituskokeessa kaikki pääsivät maaliin.
- Fysiikka, eri laskulinjat, kaksi temppua samassa hypyssä, jokainen ele, toistojen väheneminen ja vauhdin vaikutus seuraavaan lentoon. Ensimmäisen hypyn puhdas alastulo 71,3 km/h ja seuraava lento 2,23 s. Kova alastulo 41,3 km/h ja seuraava lento 1,96 s.
- Chromium ja WebKit tietokoneella. Aloitusvalikko, ohjeet, säätöjen vaikutus, tallennus ja palautus, sivukatselun jatkuminen nokan yli, tauko, hiiri, näppäimistö, monikosketus, kesken jäänyt liike, maali, ennätyksen säilyminen, uusinta ja suora pelilinkki. Sama takavoltti tuotti peräkkäisillä hypyillä 390 ja 272 pistettä. Testilasku 2 212 pistettä kummallakin selaimella.
- 320 × 568, 390 × 844, 568 × 320, 844 × 390, 1280 × 720 ja 1440 × 900. Näytön kääntö, vierimättömyys ja simuloidut turvarajat. Kaksi kosketusta Chromiumissa CDP:n kautta ja WebKitissä PointerEvent-tapahtumina. [Yhteistesti](testit/valikko.py) käy läpi kaikki kolme oikeaa lajia. Se tarkistaa käännöksen, lumipallon heiton, kiekkosyötön ja paluun jälkeen kaikki kolme valintaa.
- Chromiumin omalla kellolla läpi maalin ja uudelleen lähtöön. Kotka ensimmäisestä hypystä, lopputulos 950 p. Keskilinjan peliaika 80,8 s, 16 puhdasta alastuloa. Testikoneen ohjelmistopiirrossa kahden kokonaisen laskun neljän sekunnin otokset olivat 16 ja 17 ruutukutsua sekunnissa. Pelkkä ohjelmistopiirto ei kerro puhelimen ruutunopeutta. WebKitin omalla kellolla tarkistettiin neljä puhelinasentoa, ensimmäinen temppu, alastulo, tauko, säädöt ja jatkaminen.
- [Yhteistesti](testit/valikko.py) tarkistaa manifestin ja kuvakkeet, pääikkunan pysymisen Kuuran osoitteessa, paluun myös tauolta ja suorista osoitteista, näytön reunat, selaushistorian sekä ennätyksen ja kummankin kameran säätöjen säilymisen uudelleenavauksessa. Mukana on myös heitto Vapaa-tilassa.
- Modern Web Guidance, form-factor-adaptation, stack-drill-down ja physics-based-easing. Kosketuskohteet, turvarajat ja liikkeen vaimennus.

## Ei tarkistettu

Oikean iPhonen Safari, kotinäytön tila, laitekohtaiset näyttöreunat, pitkän pelisession suorituskyky ja kahden oikean peukalon tuntuma.

## Seuraavaksi

Avaa Kuura nykyisestä Koti-valikon kuvakkeesta ja testaa, pysyykö ikkuna ilman selaimen palkkeja kaikissa lajeissa. Tarkista puhelimella molempien peukaloiden yhteispeli, kameran palautuminen ja alastulon luettavuus eri etäisyyksillä. Animaatioiden viimeistelyohje on ANIMAATIOT.md:ssä. Mahdollisia myöhempiä vaiheita ovat uudet laskuvälineet ja uratila.

## Avoimet kysymykset

Ei ensimmäisen version käyttöä estäviä päätöksiä.

## Emilin kommentit
