# Lautturi · kaksi pitkää pyöräilyväliä

[Lataa reitit.json](reitit.json) · © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
· muokattu tietokanta [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Tämä tiedosto sisältää koko pelin käyttämän reittitietokannan. Sitä voi käyttää
ja jakaa erillään pelistä. Näytä tekijät, lisenssi ja latauslinkki myös
pelin kartan lähteissä. [Ilmoita virheestä alkuperäiseen karttaan](https://www.openstreetmap.org/fixthemap).

## Pelimatka reunalta reunalle

| Väli | Linnuntie | Lähdeviiva | Peliviiva | Aika 20 km/h | Pisteitä |
| --- | ---: | ---: | ---: | ---: | ---: |
| Helsinki–Tampere | 160,439 km | 196,407 km | 196,187 km | 9 h 48 min 34 s | 4 764 |
| Tampere–Jyväskylä | 132,046 km | 184,867 km | 184,614 km | 9 h 13 min 50 s | 4 594 |

Tampereella ensimmäinen tie päättyy eteläreunaan, toinen alkaa idästä.
Pelaaja liikkuu liittymien välillä kaupungissa. Taulukon yhteensä 380,801 km
ja 19 h 2 min 24 s kattavat vain maantieosuudet tasavauhdilla ilman pysähdyksiä.
Paluussa käytetään samaa geometriaa käänteisesti. Pyöräilyprofiilin valitsemat
kadut, erilliset pyörätiet ja maantiet selittävät eron linnuntiehen. Pelissä
liikenne on kuvitteellista. Aineisto ei sovellu navigointiin.

## Lähde ja rajaus

- Haku 26.12.2026. [BRouter](https://brouter.de/brouter/index.html) 1.7.11-beta,
  [pyöräilyprofiili trekking](https://brouter.de/brouter/cycleroutes.html),
  ensimmäinen vaihtoehto, GeoJSON. Lähteen OSM-otoksen tarkkaa päiväystä
  ei ollut vastauksessa. Käytössä ovat vain muokatut viivat. Pelatessa ei
  tarvita ulkopuolista palvelua.
- Helsinki–Tampere haettiin kahdessa osassa palvelun aikarajan vuoksi.
  Välikohdaksi valittiin karkeasti osuuden puoliväli pyöräilyvertailusta
  ([FOSSGIS / OSRM](https://routing.openstreetmap.de/about.html)).
  Osissa oli 2 615 ja 2 435 pistettä. Yhteinen päätepiste täsmäsi. Se säilytettiin kerran.
  Tampere–Jyväskylä saatiin yhtenä 4 632 pisteen viivana.
- Tarkistetuissa reittiosuuksissa ei ollut moottoritieluokkaa. OSM-merkinnät
  ja pyöräilyprofiili ovat arvio julkisesta väylästä. Reittejä ei tarkistettu
  maastossa eikä niiden liikennesääntöjä mallinneta. Pyörälle erikseen
  merkitty väylä hyväksyttiin myös yleisen ajokiellon kohdalla.
- Sovita tekninen vaihto pelin oman ruudun reunaan. Liitoksissa käytettiin
  [Helsingin](../hki-asema/LAHTEET.md), [Tampereen aseman](../tre/LAHTEET.md)
  ja [Tammelan](../tre-ita/LAHTEET.md) yksittäisiä rajapisteitä
  (© Helsingin ja Tampereen kaupungit, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))
  sekä [Jyväskylän](../jyv/LAHTEET.md) OSM-pistettä. Kaupunkien alueaineistot
  säilyvät omissa tiedostoissaan.

## Mitat ja tulkinnat

`points` sisältää ETRS-TM35FIN-tasopareja [itä, pohjoinen] metreinä (EPSG 3067).
Muunna WGS84-viiva pyprojin `Transformer.from_crs(4326,3067,always_xy=True)`
-muunnoksella ennen mittausta. Helsingin liitoksessa lähde on EPSG 3879.
Kaupungin paikallinen piste on (E₀+x, N₀−z) ennen muunnosta.

| Tunnus | Kaupunkilinkki | E, N pelissä (m) |
| --- | --- | --- |
| hki-tre · alku | hki-asema/toolonlahdenkatu | 385631,2 / 6672504,3 |
| hki-tre · loppu | tre/hatanpaa-etela | 328037,9 / 6822250,0 |
| tre-jyv · alku | tre-ita/teiskontie-ita | 329200,0 / 6822667,8 |
| tre-jyv · loppu | jyv/rantavayla-etela | 435169,0 / 6901450,0 |

- Korvasin kaupungin sisään palaavat lähtömutkat ja loppujen sivusiirtymät
  pelin omilla lyhyillä yhdysviivoilla. Näiden pituudet ovat taulukon
  järjestyksessä noin 114, 4, 27 ja 95 m. Jyväskylässä jäi pois myös lyhyt
  kävelyosuus ja sisäkäytävä.
- Helsinki–Tampere-välillä korvasin yhden itsensä leikkaavan tasomutkan,
  rinnakkaisväylälle ohjatun kohdan ja lyhyen läpikulkurajoituksen pelin
  omilla noin 48, 28 ja 18 m viivoilla. Molemmat peliviivat ovat jatkuvia
  ja risteämättömiä itsensä kanssa. Nämä tulkinnat, maisema ja kaksisuuntaisuus
  kuuluvat pelimaailmaan.
- Laskin vaakamatkan peräkkäisten pisteiden euklidisten etäisyyksien summana.
  Korkeutta ei käytetä. Sovitettu viiva oli ennen yleistämistä 196 188,09 m
  ja 184 614,40 m. Douglas–Peucker 0,35 m, pitkien suorien tasajako enintään
  96 m väleihin ja pyöristys 0,1 m tarkkuuteen muuttivat pituuksia noin
  1,02 ja 0,60 m. Kaikkine sovituksineen peliviivat ovat 0,112 % ja 0,137 %
  lähdeviivoja lyhyempiä. Desimetri on tallennustarkkuus.
- Muunnoksen tarkistus alkuperäisten GeoJSON-viivojen nollasta alkavilla
  pisteindekseillä (loppu ei kuulu väliin). Helsinki–Tampere säilytti
  ensimmäisestä osasta [10,85), [91,2323), [2325,2614) ja toisesta
  [0,151), [153,2433). Tampere–Jyväskylä säilytti [5,4617). Lisäsin
  kummankin viivan päihin taulukon rajapisteet ennen yleistämistä.
  Alkuperäinen verkkopalvelu päivittyy, joten vertailussa käytetään
  julkaistua reitit.json-otosta.

## Liittäminen ja kokeet

Käytä reitin pysyvää tunnusta ja etäisyyttä alusta metreinä myös paluussa.
Piirtoa varten riittää kumulatiivisista matkoista haettu lähijakso. Käytä
samaa matkaa molempiin suuntiin, myös ympäristön satunnaissiementen pohjana.
Säilytä suunta, sivuttaisasema ja mahdollinen pyörän sijainti pääarkkitehdin
tallenteessa. V1-sijainnin on oltava kaupungin sisällä. Moottorin b5304854
koeversio hakee vapaan pisteen 3 m reunasta. Myös 2 m sisennys on tarkistettu.
Rajapiste pysyy samalla paikalla.

Aja juuresta `node laituri11/maailma/tiet3/kulku.cjs`. Koe tarkistaa
molemmat viivat sekunnin askelin 20 km/h vauhdilla, käänteisen sijainnin
ja matkan tallennuksen laskentamallissa. Nykyisellä kaupunkimoottorilla
se tarkistaa kaikkien neljän liittymän esteet, kävelyn, V1-palautuksen ja
paluun. Tampereella lähestyminen seuraa kadun suuntaa.

Yhteisen moottorin kokeessa avaa aloituksesta **Valitse alue**, saavu
liittymään, vaihda alueiden välillä ja palaa. Tarkista myös kesken matkan
suljetusta selaimesta jatkaminen, tien päässä jätetyn pyörän sijainti sekä
paluu vastakkaiseen suuntaan. Nämä edellyttävät maantien ja pyörän kytkentää peliin.
