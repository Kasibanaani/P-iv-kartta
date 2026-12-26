# Tampere · Kaleva, Teiskontie ja Sammonkatu

Sammonaukiolta voi jatkaa Teiskontietä koilliseen tai Sammonkatua itään.
Katujen väliin jäävällä puistoalueella voi kulkea Liisanpuiston kautta
Kalevan kirkolle ja sieltä edelleen Kiovanpuistoon.
Peliruudun vapaa koepiste on Kalevan kirkon edustalla (1334, 265).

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
Hakuikkuna oli `329100,6821550,329900,6822950` (ETRS-TM35FIN, EPSG 3067).
Pelialue on E 329200–329800 ja N 6821650–6822850. Yksi tasometri on yksi
pelimetri. Paikallisesti x = E − 328000 ja z = 6822850 − N.

## Kartasta peliksi

Ruudun rajalle leikattiin 541 katuosaa (8,89 km) ja 1 200 kävelyn ja
pyöräilyn linjan osaa (16,90 km). Luvuissa on rinnakkaisia väyliä.
Ajoratojen leveydet (6,6–8 m), jalkakäytävät ja pyöräväylät (2,4–3 m),
materiaalit ja suojatiet ovat tulkintoja. Saman materiaalin pinnat
yhdistettiin. Ulkokuoria avattiin kartan kulkuväylien kohdalta.
Rakennukset ja pinnat yksinkertaistettiin enintään 0,15 m toleranssilla
ja pyöristettiin desimetreihin. Vanhaa aluetta vasten reunat sovitettiin
viereisen tiedoston tarkkoihin rajajaksoihin. Tallennustarkkuus ei kuvaa
lähteen mittausvirhettä.

Raitioteiden linjat jatkuvat edellisestä ruudusta katujen suuntaisesti.
Pysäkkien laiturit, kirkon edustan aukio ja pylväät on sommiteltu peliin.
Kalevantien eteläpuolen puustoinen alue on tulkinta viereisistä puistoista
ja kulkuväylistä. Alueella on vain ulkoista maisemaa.
Kalusteet, valot, kasvillisuus, kiskot ja kulkuneuvot ovat lavastusta.
Maamerkit ovat pelissä saavutettavia ulkopisteitä. Sisätilat,
kaupunkien välinen siirtymä ja maantiegeometria eivät kuulu pakettiin.

Paketissa on 186 rakennusmonikulmiota, 205 maanpintaa, 2554 pistettä,
49 suojatietä, 4 kiskolinjaa ja 13 esinettä. Tiedoston koko on 170061 tavua.

## Liitokset

| Tunnus | Suunta | x (m) | z (m) |
| --- | --- | ---: | ---: |
| `teiskontie-ita` | Teiskontie itään | 1200 | 182.2 |
| `sammonkatu-ita` | Sammonkatu itään | 1200 | 349.9 |
| `oravanpolku` | Oravanpolku | 1200 | 646.2 |
| `kalevantie` | Kalevantie | 1200 | 702.6 |
| `jarvensivuntie` | Järvensivuntie | 1200 | 1101.7 |
| `iidesranta` | Iidesranta | 1200 | 1158.3 |
| `tre7-jyv` | Teiskontie koilliseen | 1731.3 | 0 |
| `sammonkatu-jatko` | Sammonkatu itään | 1800 | 583.5 |
| `pellervonkatu-ita` | Pellervonkatu itään | 1800 | 391.8 |

Kummankin paketin sivulla x = 1200 ovat yhteiset liittymät Oravanpolku,
Kalevantie, Järvensivuntie ja Iidesranta. Keskilinjojen leikkauskohdat on
pyöristetty 0,1 metriin. Vanhojen alueiden liitokset on säilytetty sellaisinaan.

Teiskontien pohjoisen ajoradan pohjoisrajan leikkaus on x = 1731,296 m. Auton paluupiste on ~22 m tietä lounaaseen, `[1710.4,7,2.81855]`.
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
