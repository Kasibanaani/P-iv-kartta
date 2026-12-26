# Lautturi · Jyväskylän eteläreuna ja Lutakon satama

## Lähde ja lisenssi

Karttatiedot © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
[Lataa muokattu tietokanta](alue.json). Karttatietokanta ja kokeen reittipisteet
ovat saatavilla [ODbL 1.0 -lisenssillä](https://opendatacommons.org/licenses/odbl/1-0/).

[Overpass](https://overpass.openstreetmap.fr/api/interpreter) · haku 27.12.2026
Suomen aikaa, aineiston aikaleima `2026-12-26T22:17:21Z`. Haun rajat olivat
62,224–62,252° N ja 25,725–25,773° E. Poimin rakennusten ulkokuoria, katuja,
kävely- ja pyöräteitä, suojateitä, puistoja, rantaviivan ja katukalusteita.
Jätin pois yksityisiksi merkityt väylät, tonttiliittymät, tunnelit ja sisätilat.
Peli lukee valmiin otteen ilman yhteyttä karttapalveluun.

## Mittakaava ja tulkinnat

- EPSG 3067, x = E − 434900 ja z = 6902050 − N. Yksi pelimetri vastaa
  yhtä metriä tasokartalla. Rajat `[-600,600,1200,1200]`. Pisteet kuuluvat
  länsi- ja pohjoisrajoilla tähän alueeseen. Jatkuvat pinnat on leikattu rajoille.
- `b,g,t,x` on pyöristetty desimetreihin, muut sijainnit ovat metrejä.
  Aineistossa on 208 rakennusgeometriaa, 540 pintaa, 580 puuta tai muuta
  katukalustetta, 47 suojatieviivaa, kolme raidekuviota ja viisi pylvästä.
  Pyöristys ei kuvaa lähteen mittaustarkkuutta. Viivoja on yksinkertaistettu,
  ja puuttuvia leveyksiä on arvioitu väyläluokan ja kaistamäärän perusteella.
- Tasokartassa sillat ja alla kulkevat väylät jakavat saman kulkutason.
  Jyväsjärven pinta on itäruudun tavoin tyyliteltyä tummaa jäätä. Pelimoottori
  sallii liikkumisen ja kohteiden syntymisen myös jäällä. Oikeasta jäätilanteesta
  tämä ei kerro mitään.
- Lounaispuiston esiintymispaikan kaaret, kirjaston kiveys, sataman
  kompassikuvio, siltavalot, osa puista ja ratapihan raidat on sommiteltu
  peliä varten. Kilpisen sillan ja Kuokkalan sillan merkit ovat kulkureitillä.
  Kartan vanha aloitus säilyy Matkakeskuksella pisteessä (376, 319).

## Reunat ja kulku

| Katu | x (m) | z (m) |
| --- | ---: | ---: |
| Vapaudenkatu | −142,5 | 600 |
| Hannikaisenkatu | 76,9 | 600 |
| Rantaväylä Tampereen suuntaan | 269 | 600 |
| Rantaväylä keskustan suuntaan | 292,2 | 600 |
| Schaumanin puistotie | 712,2 | 600 |
| Rantaväylä Tampereen suuntaan | −517,5 | 1200 |
| Rantaväylä keskustan suuntaan | −494,6 | 1200 |
| Siltakatu Kuokkalan suuntaan | 918 | 1200 |

Vanhoissa ruuduissa on neljä nimettyä liitosta. Rantaväylän toinen ajorata
jatkuu pinnan kautta. Uudelle reunalle asti kuljetaan kaupunkikartalla.
Tähän pakettiin ei sisälly kaupunkien välistä tielinjaa.

### Portti `jyv7-tre`

Tampereen suuntaan vievä [Rantaväylän ajorata](https://www.openstreetmap.org/way/35869001)
leikkaa eteläreunan pisteessä E 434382,5 ja N 6900850,0.
[Toinen ajorata](https://www.openstreetmap.org/way/36830822) leikkaa reunan
pisteessä E 434405,4 ja N 6900850,0. Molemmat ajoradat on mitattu erikseen.
Reittitekijän Digiroad-vertailussa vastaavat leikkaukset ovat 0,36 ja
0,89 metriä lännempänä. Alueen karttapisteet perustuvat OpenStreetMapiin.

Saapuva auto on kaupungin puolella kymmenen metriä eteläreunasta, noin
18 metriä keskustaan päin tuloajorataa pitkin. Kenttä
`entry: [-479.6,1190,-0.588042]` sisältää metreinä x- ja z-sijainnin
sekä suunnan radiaaneina +x-akselilta kohti +z-akselia. Vanhan
`tre-jyv`-matkan tunnus `jyv/rantavayla-etela` säilytetään yhteisessä
pelipohjassa erikseen sisärajalla (269, 600).

## Koe

Aja projektin juuresta `node laituri11/maailma/jyv7-etela/kulku.cjs`.
Koe lisää alueen tarvittaessa pelkästään testiprosessin ruutuluetteloon.
Se vertaa 102 pintojen ja rakennusten reunajaksoa, kahta suojatiekohtaa ja
kolmea raidekuvion päätä aiempien kolmen todellisen ruudun tietoihin.
Se varmistaa vanhan aloituksen, maamerkkijärjestyksen, tallennetun kohteen ja
aikaisemmat vastustajatunnukset. Pohjan `b522eced` kokeessa vanhan matkan
linkki lisätään vain testin omaan listaan, koska se jää nyt sisärajalle.
Kun alue on valikossa, koe edellyttää pelin omaa kytkentää.

- Palauta vanha matkatallenne autolla, pyörällä ja jalan. Tarkista 30 ovea.
- Kokeile tuloa ja lähtöä portilla. Tarkista auton kori, poistuminen ja
  paluu autoon. Reittiajoissa ja kävelyissä liikkuvat esteet on poistettu,
  jotta pysyvät törmäykset voi testata toistettavasti.
- Kävele edestakaisin neljän liitoksen yli sekä viidellä maamerkillä.
- Aja kumpikin Rantaväylän ajorata oman liikennesuuntansa mukaan. Tuloreitti
  alkaa entry-pisteestä ja lähtöreitti päättyy alle neljän metrin päähän
  portista, jotta koko kori pysyy kaupungin puolella.
  Kokeile myös Hannikaisenkatua, Vapaudenkatua, Schaumanin puistotietä,
  Satamakatua ja Siltakatua. Palauta auto kesken kunkin testiosuuden ja
  varmista sijainti sekä pysähtyminen.
