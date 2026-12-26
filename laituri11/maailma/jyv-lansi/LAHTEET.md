# Jyväskylä · Kirkkopuistosta Harjulle

Karttatiedot © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
[Lataa muokattu karttatietokanta erikseen](alue.json). Tietokannan lisenssi on
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

## Lähde ja rajaus

Ote haettiin 26.12.2026 [OpenStreetMapin Overpass-rajapinnasta](https://overpass.openstreetmap.fr/api/interpreter).
Lähteen aikaleima on `2026-12-26T14:47:07Z`. Haun suorakulmio oli
62,232–62,251° N ja 25,733–25,773° E. Poimintaan kuuluivat rakennusten
ulkokuoret, katu- ja kävelyverkko, viheralueet, puut ja katukalusteet.
Yksityisiksi merkityt väylät, sisätilat ja maanalaiset yhteydet rajattiin pois.
Peli käyttää paikallista otetta. Lähde päivittyy itsenäisesti.

- Taso ETRS-TM35FIN (EPSG 3067), 1 karttametri vastaa yhtä pelimetriä.
  Yhteinen origo on sama kuin [Matkakeskuksella](../jyv/LAHTEET.md).
  Paikalliset metrit ovat x = E − 434900 ja z = 6902050 − N.
  Länsiruudun itäkoordinaatit ovat 434300–434900 ja pohjoiskoordinaatit 6901450–6902050.
- Rajat ovat `[-600,0,0,600]`. Länsi- ja pohjoisreunan pisteet kuuluvat
  tähän ruutuun. Itäreunan pisteet kuuluvat asemaruudulle. Tieyhteyksien
  päätepisteet ja leikatut renkaat ulottuvat rajalle.
- `b`, `g`, `t` ja `x` on pyöristetty kokonaisiin desimetreihin.
  Aineistossa on 147 rakennusgeometriaa, 259 pintaa, 432 puuta tai kalustetta,
  44 suojatieviivaa ja 35 erillistä koristeosaa. Muut sijainnit ovat metrejä.
  Pyöristys ei kuvaa lähteen mittaustarkkuutta.
- Kadut on muodostettu keskilinjoista. Jos leveys puuttui, se arvioitiin
  väyläluokan ja kaistojen perusteella. Pistemuotoisen suojatien suunta
  arvioitiin lähimmän ajoradan mukaan. Viivoja on yksinkertaistettu ja
  saman materiaalin pintoja yhdistetty. Rakennukset ja pinnat on leikattu
  rajaan. Itäreunan taitepisteitä on sovitettu enintään 0,2 m, ja kahden
  lyhyen kiveyksen reunat on jatkettu viereisestä aineistosta.

## Maamerkit ja pelin tulkinnat

Kirkkopuiston polut kiertävät kaupunginkirkon ristinmuotoista ulkokuorta.
Kirkon edustan kiveyksessä on risti. Kaupungintalon edustaa korostaa
pylväsrivi. Gummeruksenkadun jatkeelta näkyy Neron portaiden pitkä,
tasanteisiin jaksotettu linja. Harjulla Vesilinnan edustaa kiertävät
valaisimet ja kaarevat kiviraidat.

Maasto on tasainen. Portaiden rytmi on tehty pintakuvioilla. Korkeuserot,
rakennusten korkeudet ja tornien siluetit eivät vastaa todellisuutta.
Ovet, pylväät, korostusvalot ja koristekiveykset ovat pelin tulkintaa.
Harjun puustoa on täydennetty toistettavalla hajonnalla vihreille alueille
polkujen ulkopuolelle. Maamerkkipisteet sijaitsevat käveltävillä ulkoalueilla.

## Liitokset ja kulkukokeet

Kaupungin aloitus säilyy Matkakeskuksella (376, 319).
Länsiruudun oma vapaa aloituspiste on Kirkkopuistossa (−50, 440).
Yhdistetty alue on 1 200 × 600 m.

| Liitos | x (m) | z (m) | Käyttö |
| --- | ---: | ---: | --- |
| `vapaudenkatu-lansi` | 0 | 452,9 | Yhteinen asemaruudun kanssa |
| `vapaudenkatu-etela` | −142,5 | 600 | Jatkovara etelään |
| `harjukatu-pohjoinen` | −194,6 | 0 | Jatkovara pohjoiseen |
| `pitkakatu-lansi` | −600 | 183 | Jatkovara länteen |

Myös Asemakatu (z = 194,7), Kauppakatu (224,6) ja Kilpisenkatu (431,1)
ylittävät yhteisen rajan. Ulkoreunoilla peli pysäyttää hahmon.

Aja projektin juuresta `node laituri11/maailma/jyv-lansi/kulku.cjs`.
Ennen yhteisen valikon päivitystä koe yhdistää molemmat oikeat kartat
muistissa. Yhdistämisen jälkeen se käyttää pelin omaa `joinCity`-toimintoa.
Moottorikokeessa hahmo saa vahinkosuojan ja kulkee reitit ohjaussyötteillä.
Kääntöpisteessä peli tallennetaan, avataan uudelleen ja kävellään takaisin.

| Koereitti | Meno ja paluu yhteensä |
| --- | ---: |
| Matkakeskus – Vapaudenkadun eteläreuna | 1 463,1 m |
| Kompassi – Asemakatu | 342,7 m |
| Kompassi – Kauppakatu – Kirkkopuisto | 596,6 m |
| Kilpisenkatu | 318,2 m |
| Kirkkopuisto – kaupunginkirkko – kaupungintalo | 313,0 m |
| Kauppakatu – Gummeruksenkatu – Neron portaat – Vesilinna | 1 189,2 m |

Kokeet 26.12.2026 pohjalla `b5b07e56` ja erillisessä `f0f65d52`-koekopiossa,
johon lisättiin länsiruudun lataus ja rajat. Kaikki 29 yhteistä reunajaksoa
täsmäsivät. Kaikki viisi uutta maamerkkiä saavutettiin. Aiemman asemaruudun
tallenteen tunnukset, kohdevalinta ja löydöt säilyivät.
WebKitissä (390 × 844) avattiin Jyväskylä pelin aluevalikosta, liikuttiin,
valittiin Kirkkopuisto kartalta, tarkistettiin tallennus ja palattiin
alkuperäiseen peliin. Koe koski erillistä paikallista kopiota.
