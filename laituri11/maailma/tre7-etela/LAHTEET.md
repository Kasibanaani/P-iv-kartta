# Tampere · Ratina, Sori ja Hatanpään valtatie

Aseman suunnalta Rautatienkatu johtaa Sorin aukiolle ja Kalevantien sillalle.
Hatanpään valtatie vie linja-autoaseman ohi etelään.
Ratapihankadulta voi seurata radan itäreunaa kaakkoon.
Laukontorilta voi kävellä Laukonsillan yli Ratinanniemelle.
Peliruudun vapaa koepiste on Sorin aukiolla (109, 666).

[Lataa muokattu karttatietokanta](./alue.json) · CC BY 4.0.

## Avoimet kartta-aineistot

Karttatiedot © Tampereen kaupunki 2026.
[Creative Commons Nimeä 4.0 Kansainvälinen](https://creativecommons.org/licenses/by/4.0/).
Aineistot on rajattu, muunnettu, yleistetty ja täydennetty peliin.
Kaikki karttalähteet ovat saman lisenssin alaisia.

[Tampereen kaupungin rajapinnat](https://www.tampere.fi/kartta/paikkatietoaineistojen-latauspalvelut-ja-rajapinnat)
ja [WFS-tasot](https://geodata.tampere.fi/geoserver/ows?service=WFS&version=1.0.0&request=GetCapabilities).
Alla ovat palvelun vastausajat 26.12.2026 UTC. Kohteiden omat
päivityspäivät vaihtelevat.

- [Tampereen katuosa](https://data.tampere.fi/data/dataset/tampereen-katuosa),
  22.42.54 ja 22.43.00. Tasot `locus:katuosa_RpaStreetPart_CenterLine_gsview`
  ja `locus:klv_osa_RpaStreetPart_CenterLine_gsview`.
- [Puistot ja suojaviheralueet](https://data.tampere.fi/data/dataset/tampereen-asemakaavoitettujen-puistojen-ja-suojaviheralueiden-osat),
  22.43.08. Taso `locus:Asemakaavoitettu_vihera_RpaParkPart_Polygon_gsview`.
- [Tampereen rakennukset](https://data.tampere.fi/data/dataset/tampereen-rakennukset),
  22.43.04. Maanpäälliset ulkoreunat `julkinen:RAKENNUKSET_MAANP_ALUE_MVIEW`.
- [Tampereen bussipysäkit](https://data.tampere.fi/data/dataset/tampereen-bussipysakit),
  22.43.13. Taso `joukkoliikenne:joli_bussi_ja_ratikkapysakit_gsview`.

Haku tehtiin WFS 1.0.0 GetFeature -pyynnöillä GeoJSON-muodossa.
Hakuikkuna oli `327300,6821550,329900,6822350` (ETRS-TM35FIN, EPSG 3067).
Pelialue on E 327400–329200 ja N 6821650–6822250. Yksi tasometri on yksi
pelimetri. Paikallisesti x = E − 328000 ja z = 6822850 − N.

## Kartasta peliksi

Ruudun rajalle leikattiin 651 katuosaa (11,90 km) ja 1 636 kävelyn ja
pyöräilyn linjan osaa (25,45 km). Luvuissa on rinnakkaisia väyliä.
Ajoratojen leveydet (6,6–11 m), jalkakäytävät ja pyöräväylät (2,4–3 m),
materiaalit ja suojatiet ovat tulkintoja. Saman materiaalin pinnat
yhdistettiin. Ulkokuoria avattiin kartan kulkuväylien kohdalta.
Rakennukset ja pinnat yksinkertaistettiin enintään 0,15 m toleranssilla
ja pyöristettiin desimetreihin. Vanhaa aluetta vasten reunat sovitettiin
viereisen tiedoston tarkkoihin rajajaksoihin. Tallennustarkkuus ei kuvaa
lähteen mittausvirhettä.

Hatanpään valtatien ja Tampereen valtatien risteyksessä yhdistettiin
katkeavien keskilinjojen päät ajettavaksi pinnaksi. Areenan kansi, radan
näkyvät osuudet ja Kalevantien silta on tulkittu yhteen tasoon.
Ratinan suvannon ja Pyhäjärven rantaviiva on arvioitu julkisten
rantakäytävien ja puistojen reunoista. Vesi on este. Sillat ja kulkuväylät
on leikattu pois vesipinnoista (yleistys 0,30 m).
Kalusteet, valot, kasvillisuus, kiskot ja kulkuneuvot ovat lavastusta.
Maamerkit ovat pelissä saavutettavia ulkopisteitä. Sisätilat,
kaupunkien välinen siirtymä ja maantiegeometria eivät kuulu pakettiin.

Paketissa on 170 rakennusmonikulmiota, 235 maanpintaa, 1557 pistettä,
70 suojatietä, 9 kiskolinjaa ja 26 esinettä. Tiedoston koko on 171408 tavua.

## Liitokset

| Tunnus | Suunta | x (m) | z (m) |
| --- | --- | ---: | ---: |
| `rautatie-etela` | Rautatienkatu etelään | 221.5 | 600 |
| `ratapiha-etela` | Ratapihankatu etelään | 334.6 | 600 |
| `hatanpaa-etela` | Hatanpään valtatie etelään | 37.9 | 600 |
| `laukontori-etela` | Laukontori etelään | -403.5 | 600 |
| `yliopisto-etela` | Yliopistonkatu etelään | 606.1 | 600 |
| `viinikka-etela` | Viinikankatu etelään | 845.8 | 600 |
| `oravanpolku` | Oravanpolku | 1200 | 646.2 |
| `kalevantie` | Kalevantie | 1200 | 702.6 |
| `jarvensivuntie` | Järvensivuntie | 1200 | 1101.7 |
| `iidesranta` | Iidesranta | 1200 | 1158.3 |
| `tre7-hki` | Hatanpään valtatie etelään | 123.6 | 1200 |
| `viinikka-jatko` | Viinikankatu etelään | 635.6 | 1200 |

Kummankin paketin sivulla x = 1200 ovat yhteiset liittymät Oravanpolku,
Kalevantie, Järvensivuntie ja Iidesranta. Keskilinjojen leikkauskohdat on
pyöristetty 0,1 metriin. Vanhojen alueiden liitokset on säilytetty sellaisinaan.

Hatanpään valtatien etelärajan leikkaus on x = 123,594 m. Auton paluupiste on ~15 m pohjoiseen, `[123.8,1185,-1.555]`.
Paluupisteen kulma on radiaaneina itäsuunnasta kohti etelää.

## Pelikoe

Kokeile molemmat tiedostot repon juuresta.

- `node laituri11/maailma/tre7-etela/kulku.cjs` tarkistaa kaupungin yhdistelmän,
  12 ylitystä molempiin suuntiin, porttien poistumistilat, viisi edestakaista
  ajoreittiä ja kymmenen kävelykohdetta.
- `node laituri11/maailma/tre7-ita/kulku.cjs` tarkistaa erikseen vastakkaiset
  ajoradat Teiskontiellä, Sammonkadulla ja Hatanpään valtatiellä.

Pohja on `b522eced`. Ennen integraatiota molemmat uudet paketit
lisätään vain koemoottorin muistissa olevaan alueluetteloon.
Koe käyttää pelin kokoajaa sekä liike-, törmäys- ja tallennuslogiikkaa.
Liikkuvat hahmot poistetaan reitiltä kokeen ajaksi. Lähtöpaikat ovat
koepisteitä. Ajo testataan kumpaankin suuntaan ja maamerkkeihin kävellään
aseman aloituspisteestä. Auto lähtee aseman pysäköintipaikalta. Tallenteesta tarkistetaan auton ja pelaajan paikka
sekä kohdemerkintä. Kokeen alussa tarkistetaan aiemman V1-tallenteen
hahmotunnukset ja 30 vanhan oven esteettömyys.
