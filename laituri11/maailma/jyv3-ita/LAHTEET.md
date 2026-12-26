# Lautturi · Jyväskylä, Lutakko ja 30 kuvitteellista sisätilaa

## Karttatiedot ja käyttöehdot

Karttatiedot © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
[Lataa Lutakon karttatietokanta](alue.json) ja [pelitilat ovipisteineen](sisat.json).
Molemmat JSON-tietokannat ovat erikseen saatavilla
[ODbL 1.0 -lisenssillä](https://opendatacommons.org/licenses/odbl/1-0/).
Sisätilojen muodot ja kalustus ovat tätä peliä varten tehtyä fiktiota.
Ovipisteet on sovitettu [aseman](../jyv/LAHTEET.md) ja
[länsiosan](../jyv-lansi/LAHTEET.md) peligeometriaan.

Käytin 26.12.2026 haettua [Overpass-otetta](https://overpass.openstreetmap.fr/api/interpreter).
Lähteen aikaleima on `2026-12-26T14:47:07Z`. Haun rajat olivat 62,232–62,251° N
ja 25,733–25,773° E. Mukana ovat rakennusten ulkokuoret, kadut, jalankulku-
ja pyöräilyväylät, puistot, rantaviiva ja katukalusteita. Yksityisiksi merkityt
väylät, sisätilat ja maanalaiset yhteydet jätettiin pois. Peli käyttää
kiinteää paikallista otetta.

## Tasokartta

- ETRS-TM35FIN (EPSG 3067). Paikalliset metrit x = E − 434900 ja
  z = 6902050 − N. Rajat ovat `[600,0,1200,600]`. Yksi karttametri on yksi
  pelimetri. Pistemuotoiset kohteet kuuluvat länsi- ja pohjoisreunalla
  tähän ruutuun. Pinnat ja jatkuvat linjat ulottuvat rajaan asti.
- `b`, `g`, `t` ja `x` ovat kokonaisia desimetrejä. Muut mitat ovat metrejä.
  Tiedostossa on 47 rakennusgeometriaa, 162 pintaa, 287 puuta tai kalustetta,
  12 suojatieviivaa ja kahdeksan koristepylvästä.
- Väylien keskilinjat seuraavat karttaotetta. Puuttuvat leveydet arvioin
  kaistojen ja väylätyypin perusteella. Pistemäisten suojateiden suunta
  perustuu läheiseen ajorataan. Yhdistin pintoja, yksinkertaistin renkaat ja
  leikkasin ne rajoihin. Sovitin muutaman taitteen 0,1 m verran naapuriruutuun.
  Rakennusten korkeudet ja julkisivut ovat tyyliteltyjä.
- Rannan polut seuraavat lähteen linjoja. Neliötorin sisäkkäiset kiveykset,
  Lutakonrannan kaarikuviot ja Lutakonpuiston valokehä ovat pelin tuntomerkkejä.
  Puustoa ja valoja on täydennetty. Kolme raidekuviota jatkaa viereisen ruudun
  graafisia linjoja. Ne eivät kuvaa todellista raidejärjestelyä.
- Jyväsjärvi ja Tourujoen suu näkyvät tasossa tummana, käveltävänä pelijäänä.
  Jään juovat ovat piirrettyä tekstuuria. Sama kulkutaso koskee myös pelin
  satunnaisesti sijoittamia esineitä ja liikkujia. Korkeuseroja, kellumista tai
  veden fysiikkaa ei ole. Pelikartta ei kerro luonnonjään kantavuudesta.

Yhdistetty alue on 1 800 × 600 m. Vanha aloitus Matkakeskuksella (376, 319)
säilyy. Itäruudun oma vapaa aloituspiste on (693, 495) Neliötorin laidalla.

| Yhteys | x (m) | z (m) | Tarkoitus |
| --- | ---: | ---: | --- |
| `rantavayla-ita` | 600 | 262,5 | Yhteinen asemaruudun kanssa |
| `rantavayla-koillinen` | 837,2 | 0 | Jatkovara pohjoiseen |
| `heikinkatu-pohjoinen` | 735,4 | 0 | Jatkovara pohjoiseen |
| `schaumanin-puistotie-etela` | 712,2 | 600 | Jatkovara etelään |

Myös Veturitallinkatu (z = 49,7), Rantaväylän toinen ajorata (241,7),
Fortunakuja (304,8) ja Piippukatu (404,0) kohtaavat aseman itäreunan.
Jatkopisteet jäävät myöhempään käyttöön.

## Sisätilat

Nykyisessä asemaruudussa on 15 ovipistettä ja länsiruudussa 15.
Valitsin ne pelin katujen ja ulkoseinien vierestä vapaista pisteistä.
En käyttänyt rakennusten sisäänkäyntitietoja tai todellisia huonejakoja.
Huoneiston mitat, oviaukot, käyttötarkoitus ja sisustus on keksitty peliä
varten. Ulkokuoren koko ei määrää sisätilan mittoja. Ovelta siirrytään omaan
paikalliseen metriavaruuteen. Huoneistojen tunnukset pysyvät samoina.

Värillinen matto osoittaa paluukohdan. Varjoteatterin katsomon voi
kiertää kahdelta sivulta. Soutuverstaan keskiväylä kulkee kahden pitkän
työryhmän välissä. Loisteputkigalleriassa reitti mutkittelee väliseinien
lomassa. Savikaksiossa voi palata työhuoneesta olohuoneen kautta.
Tilojen koko vaihtelee 11,75 × 11,75 metristä 27,65 × 24,85 metriin.
Mukana on neljä lattiamateriaalia, 66 väliseinää sekä 605 kaluste- ja pintamerkintää.
Tiloihin ei ole sidottu tehtäviä, henkilöitä tai löytöpalkintoja.

## Toistettava koe

Aja projektin juuresta `node laituri11/maailma/jyv3-ita/kulku.cjs`.
Pohjalla `5655e0ed` koe lisää vain oman prosessinsa ruutuluetteloon
uuden alueen ja käyttää pelin omaa `joinCity`-toimintoa, liikettä ja
törmäyksiä. Hahmolle annetaan vahinkosuoja kulun ajaksi.

- Vertaile kaikki 35 yhteistä rajajaksoa, suojateiden leikkaukset ja
  kolme raidekuvion päätä. Kokeile vanhan Jyväskylä-tallenteen palautusta.
- Kulje Rantaväylä, Veturitallinkatu ja Fortunakuja–Piippukatu kumpaankin
  suuntaan. Käy Neliötorilla, Lutakonpuistossa ja Lutakonrannassa.
  Tallenna kääntöpisteessä ja palaa palautetusta tallenteesta.
- Tarkista ovien vapaa tila ennen laajennusta ja sen jälkeen.
  Erilliskoe muuntaa seinät ja kiinteät kalusteet törmäysrenkaiksi.
  Reitti haetaan 0,4 m ruudukossa ja kävellään pelin ohjauksella.
  Erilliskoe avaa tilan, tallentaa perällä, palauttaa sijainnin, kävelee
  takaisin sisääntuloon ja tarkistaa ulkopisteen sekä vanhan kohdevalinnan.
  Sisätilan tunniste ja paluupiste kulkevat kokeen omassa tietorakenteessa.

Kun pelipohjassa on `retki.js`, sama koe käyttää sen ovivalintaa, huoneessa
liikkumista, tallennusta ja poistumista. Se varmistaa myös, että käynti
jää muistiin ja pelaaja palaa saman oven kohdalle. Yhteisen kokeen pohja
on `b5304854`. Integroitaessa lisää itäruutu sekä ruutuluetteloon että
latausjärjestykseen vanhojen ruutujen jälkeen. Muuten Kirkkopuiston
numero siirtyy. Järjestyksellä jyv, jyv-lansi, jyv3-ita Kirkkopuisto
pysyy numerona 7 ja itäosan kohteet saavat numerot 12–14.
