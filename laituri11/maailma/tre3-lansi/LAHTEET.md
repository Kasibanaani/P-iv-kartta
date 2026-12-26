# Lautturi · Tampereen keskusta ja 30 kuvitteellista sisätilaa

Kun paketti on avattu pelin valikossa, valitse **Tampere**. Lähtöpaikka
säilyy aseman edustalla. Hämeenkatu jatkuu länteen Hämeensillan yli
Keskustorille. Palaa itään samaa reittiä tai kierrä kosken yli etelässä
Kehräsaaren sillalta tai pohjoisessa Rongankadun suuntaan.
Kaupunkikartta on 1 800 × 600 m. Länsiruudun oma koepiste
(−405 m, 308 m) on Keskustorilla.

## Kuvitteelliset sisätilat

`sisat.json` on tätä peliä varten tehty. Ulko-ovista 15 on pelin
asema-alueella ja 15 itäalueella. Pisteet on sovitettu valmiin pelikartan
kaduille ja julkisivuille. Aineistossa ei ole todellisten sisäänkäyntien
tietoja, osoitteita tai oikeiden rakennusten sisäkarttoja.
Nimet, käyttötarkoitukset, sisämitat, väritys ja kalustus ovat keksittyjä.
Sisätiloilla ei ole ennalta määrättyjä tehtäviä tai tapahtumia.

- Kaikilla tiloilla on oma tunnus, sisäänkäynti, mitat ja kalustus.
  Neljä lattiamateriaalia, 56 väliseinää ja 828 kaluste- ja somisteriviä.
  Ulkoseinät syntyvät huoneiston mitoista. Sisäkoordinaatit ovat omia
  paikallisia pelimetrejä ja ulkopisteet käyttävät kaupungin origoa.
- Pienessä Kirsikkapihan yksiössä kierretään väliseinän päästä.
  Kelan elokuvakerhossa voi kulkea penkkirivien välistä. Puutarhassa
  reitti kiertää kasviryhmiä. Keilahallin pitkät radat ja kirpputorin
  lomittaiset hyllyt muuttavat näkymää pelaajan kääntyessä.
- Paluupiste on sama ulkopiste kuin tultaessa. Peliä varten laaditussa
  geometriakokeessa pelaajan säde on 0,32 m ja seinän paksuus 0,16 m.
  Tallennusten toteutus kuuluu yhteiseen pelimoottoriin.

## Avoin ulkokartta

Karttatiedot © Tampereen kaupunki 2026.
[Creative Commons Nimeä 4.0 Kansainvälinen](https://creativecommons.org/licenses/by/4.0/).
Aineistoja on rajattu, muunnettu, yleistetty ja täydennetty peliin.
Ovipisteiden sovituksessa käytettiin samalla lisenssillä muokattuja
[asema-alueen](../tre/LAHTEET.md) ja [itäalueen](../tre-ita/LAHTEET.md)
pelikarttoja.

[Tampereen kaupungin rajapinnat](https://www.tampere.fi/kartta/paikkatietoaineistojen-latauspalvelut-ja-rajapinnat)
ja [WFS-tasot](https://geodata.tampere.fi/geoserver/ows?service=WFS&version=1.0.0&request=GetCapabilities).
Tampereen länsiosa käyttää samaa otosta kuin itäosa. Vastausajat alla
ovat 26.12.2026 UTC. Kohteiden omat päivityspäivät vaihtelevat.

- [Tampereen katuosa](https://data.tampere.fi/data/dataset/tampereen-katuosa),
  14.47.14. `locus:katuosa_RpaStreetPart_CenterLine_gsview`
  ja `locus:klv_osa_RpaStreetPart_CenterLine_gsview`.
- [Puistot ja suojaviheralueet](https://data.tampere.fi/data/dataset/tampereen-asemakaavoitettujen-puistojen-ja-suojaviheralueiden-osat),
  14.47.17. `locus:Asemakaavoitettu_vihera_RpaParkPart_Polygon_gsview`.
- [Tampereen rakennukset](https://data.tampere.fi/data/dataset/tampereen-rakennukset),
  14.47.18. Maanpäälliset ulkoreunat `julkinen:RAKENNUKSET_MAANP_ALUE_MVIEW`.
- [Tampereen bussipysäkit](https://data.tampere.fi/data/dataset/tampereen-bussipysakit),
  14.47.23. `joukkoliikenne:joli_bussi_ja_ratikkapysakit_gsview`.

WFS 1.0.0 GetFeature, GeoJSON, ETRS-TM35FIN (EPSG 3067), itä ensin.
Hakuikkuna oli `327250,6821500,329350,6823600`. Ruudussa E 327400–328000,
N 6822250–6822850. x = E − 328000 ja z = 6822850 − N.
Yksi tasometri on yksi peliyksikkö. Rakennukset ja pinnat leikattiin
ruutuun, yksinkertaistettiin enintään 0,16 m toleranssilla ja pyöristettiin
desimetreihin. Pyöristys kuvaa tallennusta. Lähteen sijaintitarkkuus vaihtelee.

Katuviivoja oli 269 (noin 4,48 km), kävelyn ja pyöräilyn viivoja
1 056 (noin 14,30 km). Mukana on rinnakkaisia osuuksia. Pinnoiksi
tulkitut leveydet ovat 6,6–10 m ja 2,4–3 m. Päällekkäiset saman
lajin pinnat yhdistettiin ja liittymät sovitettiin aiempaan aseman
karttaan. Julkiset kulkuväylät pidettiin vapaina leikkaamalla tasossa
päällekkäiset ulkokuoret.

Tammerkoski on kuvattu tummana pintana, jonka raja arvioitiin puistojen
ja kävelyväylien mukaan. Pelin reunakaiteet ja kolme avointa ylitystä
sovitettiin tähän rantaan. Siltojen korkeuksia ja virtausta ei simuloida.
Aukioiden kiveys, julkisivut, pylväät, ratikkakiskot, suojatiet, kasvillisuus,
kalusteet, pysäkkimerkit ja ajoneuvot ovat tyyliteltyjä. Pelin aikana ei
tarvita yhteyttä karttapalveluun.

## Liitokset

| Tunnus | Yhteys | x (m) | z (m) |
| --- | --- | ---: | ---: |
| `hameenkatu-lansi` | Aseman yhteinen sauma | 0 | 297,5 |
| `hameenkatu-kuninkaankatu` | Hämeenkatu länteen | −600 | 357,1 |
| `puutarha-lansi` | Puutarhakatu länteen | −600 | 167,7 |
| `hallitus-lansi` | Hallituskatu länteen | −600 | 477,2 |
| `laukontori-etela` | Laukontori etelään | −403,5 | 600 |
| `satakunta-lansi` | Satakunnankatu länteen | −600 | 18,2 |

## Tarkistus 26.12.2026

Lähtöversio `5655e0ed`. `alue.json` on 156 086 tavua ja
`sisat.json` 33 379 tavua. Aja
`node laituri11/maailma/tre3-lansi/kulku.cjs` pelirepon juuresta.

- Testi lukee oikeat kolme aluetiedostoa ja käyttää pelin `joinCity`-
  ja `makeEngine`-funktioita. Ennen yhteistä julkaisua se rekisteröi
  länsiruudun vain testiprosessin muistissa.
- Aseman puolen 12 rakennusreunaa, 23 pintajaksoa ja kaksi kiskoparia
  tarkistetaan rajalla. Kaikki kuusi uutta maamerkkiä ja kuusi liitosta
  saavutettiin alle kolmen metrin päähän. Kymmenen meno-paluuta, yhteensä
  17 170,62 m. Pelin liike ja törmäykset olivat käytössä. Liikkuvat vastukset
  ja huoltokoneet poistettiin koereittien ajaksi.
- V1-tallenne palautettiin ennen laajennusta luodusta tilanteesta ja
  tarkistettiin vanhojen vastustajien tunnukset. Uudella alueella koe tallensi
  ja palautti sijainnin saumalla, määränpäässä ja aseman edustalla.
- Aseman aloituspisteestä pääsi metrin ruudukolla kaikkien 30 oven luo.
  Sisätilakoe tarkisti mitat, kalusteet, törmäykset, sisääntulon,
  kävelyn kaukaisimpaan vapaaseen ruutupisteeseen ja paluun. Askel oli
  0,25 m ja reittien yhteispituus 1 425 m. Vierailu tallennettiin
  testin omana JSON-tietona ulkopelin oikean V1-tallenteen rinnalla.
- Erillisessä selainkopiossa avattiin länsialue lisäämällä ruutu
  alueluetteloon. WebKitin 320 × 568 -näkymässä kokeiltiin alueen
  valinta, liike, 1 800 × 600 m kartta, 17 maamerkkiä, lähteet ja
  Hämeensillan valinta, harjoitus ja tarinan tallenteen erillisyys.
- Arkkitehdin pohjalla `b5304854` koe toisti myös pelin `retki.js`-
  moduulilla kaikki 30 sisäänmenoa, kävelyä, sisäsijainnin tallennusta,
  latausta ja paluuta. Reitti laskettiin 4 cm pelihahmoa suuremmalla
  turvavälillä kalusteiden reunoihin. Kymmenen ulkokierrosta läpäistiin
  uudelleen. Julkaistun version tarkistus kuuluu integraatioon.

**Integraatiohuomio** · Pohjassa `b5304854` vanhojen ruutujen tulee
säilyä kokoamisjärjestyksessä ennen uusia. Muuten `testit/retki.cjs`
havaitsee muutoksen vanhojen vastustajien järjestyksessä. Tampereen
osuus läpäisi tämänkin kokeen, kun uuden kierroksen TILES-avaimet
siirrettiin koemuistissa vanhojen perään. Aluepaketti ei muuta
yhteistä latausjärjestystä.
