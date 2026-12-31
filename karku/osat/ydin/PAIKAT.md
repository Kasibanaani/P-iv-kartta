# Maailmakoe C · paikan rajapinta 1

Kokoa `python3 karku/kokoa.py /tmp/c.html`. Alku `?maailma=c`, oma koe
`?maailma=c&kohde=tahkarivi`, toinen aika lisäksi `&aika=tuleva`.
Kokoaja lukee paikalliset JSON-tiedostot suoraan peliin. Ei verkkohakuja.
Puuttuvan paikan kohdalla toimii tie. Yksi rakentaja tekee vain oman tiedostonsa
`karku/osat/paikat/<id>.json`. Ei omia muutoksia ytimeen tai luetteloon.

| Nro | id | Ytimen tieportit |
|---|---|---|
| 1 | tahkarivi | E P L |
| 2 | mutkaposti | E P L |
| 3 | mittarinne | E P L |
| 4 | turvelaituri | E P L |
| 5 | laboratorio | E P |
| 6 | viuluketo | E P |
| 7 | kelloharju | E P I |
| 8 | ruuhinotko | E P I |
| 9 | savikello | E P I |
| 10 | riekkoaita | E P |

E etelä (0,−200), P pohjoinen (0,200), L länsi (−200,0), I itä (200,0).
Keskus (0,0), +x itään, +z pohjoiseen, metrit. Ydin tekee suorat kadut
porteista keskelle. Jätä vähintään 7 m ajolinjan kummallekin puolelle
vapaaksi rakennusten ja puiden ulkoreunaan asti. Myös viimeisen paikan
pohjoispää ja ensimmäisen eteläpää ovat vapaat kääntymiseen.
Tee oma korttelisto sisälle (|x|, |z| ≤ 180). Ytimen tasaama keskusta
liittyy reunoilla paikalliseen maastoon. Ei omia y-koordinaatteja.

```json
{
  "id": "tahkarivi",
  "talot": [
    {"id":"kauppa","malli":"keskusta/puoti","x":32,"z":56,"a":3.141593},
    {"id":"koti","malli":"talo","x":-32,"z":75,"a":1.570796,"i":0}
  ],
  "tiet": [{"id":"kuja","pisteet":[[0,38],[45,38],[75,45]],"leveys":5}],
  "puut": [{"id":"pihapuu","x":40,"z":66,"laji":1,"h":9}]
}
```

- Tunnukset `[a-z][a-z0-9-]*` ovat pysyviä, yksilöllisiä paikan sisällä.
  Kohteen koko avain on `paikka/id`. Listat voi jättää pois.
- `malli` on `sarjan-kansio/nimi` tiedostosta `osat/sarjat/<kansio>/mitat.js`
  tai talo, kerros, kauppa, kirkko, kioski, lato, siilo, torni, vaja.
  `a` radiaaneina, oletus 0, etuseinä +z. π/2 katsoo itään.
  `i` on valinnainen muunnelma alkaen nollasta. Sama paikka ja tunnus
  molemmissa ajoissa. Ydin valitsee aikakauden mallin, korkeuden ja seinät
  sekä tekee törmäykset automaattisesti. Mittatiedot ovat puolileveys,
  puolisyvyys ja korkeus. Ei päällekkäisiä pohjia tai omia näkymättömiä seiniä.
- `tiet` ovat omia sivukatuja. Liitä ensimmäinen piste olemassa olevaan
  keskilinjaan. Leveys on koko ajorata metreinä (4–8, oletus 5).
  Käytä loivia mutkia, vähintään 12 m pisteväliä. `sora:true` on valinnainen.
- `puut` käyttää samoja malleja ja törmäyksiä kuin metsä. Laji 0 havupuu,
  1 lehtipuu, 2 kapea puu, 3 kivi. Korkeus `h` metreinä. Jätä ajourat auki.
  Käytä pihoissa maltillisesti käsin sijoitettuja puita, ydin täyttää ympäristön.
- Testaa läpiajo, molemmat ajat, jalan kulkeminen ja poistuminen paluineen.
  Valitse muutama tunnistettava mallityyppi ja toista niitä kuormarajojen sisällä.

## K1:n luettelo

K1 omistaa `karku/osat/kartta/c.json`. Maailman metrit samoilla akseleilla.
Vain välietapit kenttään `pisteet`. Ydin täydentää päät, portit ja metsätiet.
Luonnoksen päätie kulkee 1–2–3–4–yhtyma–vaijerikentta–kaikukuru–5,
läntinen 1–6–7–8–9–10–yhtyma ja poikittaiset 7–2, 8–3, 9–4.
Paikkaan 1 saavutaan paikallista eteläkatua, paikasta 1 länteen pääsee
paikan 6 eteläportille. Valitse ensimmäinen välipiste kunkin portin suunnalle.
Nimet ja etäisyydet ovat kokeilua. Alla on muotoesimerkki.

```json
{
  "siemen":394117,
  "paikat":[{"id":"tahkarivi","nimi":"Tähkärivi","x":0,"z":0},
             {"id":"mutkaposti","nimi":"Mutkaposti","x":9000,"z":41000}],
  "tiet":[{"id":"t1","alku":"tahkarivi","loppu":"mutkaposti","pisteet":[[4000,9000]]}],
  "jarvet":[{"id":"vesi","x":3500,"z":4200,"r":500}]
}
```

## Kokeen käyttäminen

Valitse pääsivulta Koetilat, Maailmakoe C:n lähtöpaikka ja jompikumpi
aika. Valinta koskee vain uutta koeajoa. Valikko vie takaisin pääsivulle.
Kartassa Lähialue näyttää tienhaarat ja lähestyvän pysähdyksen.
Yleiskuvan numerot yhdistävät reittikaavion matkalistaan. Matka lasketaan
lyhintä tietä, joten se voi olla lyhyempi kuin pääreittiä pitkin ajettu matka.

## Matkanvarret

Kokoaja lukee tiedoston `karku/maailmakoe/matkanvarret.json` (versio 1),
jos se on mukana koosteessa. `maisemat` vaihtaa tienvierustan kasvillisuutta
jaksoittain. `kohteet` käyttää samanlaisia taloja, teitä ja puita kuin
paikkatiedostot. Origo sijaitsee kentän `tie` määrittämällä tiellä.
`osuus` on matka lähtösolmusta jaettuna koko tien kaaripituudella.
Paikallinen +z seuraa tien suuntaa kohti loppusolmua ja +x osoittaa oikealle.
Liittymän piste x = 0 sijoitetaan tarkasti kaaripituudelle
`osuus * tie.length + z`. Muut pisteet ovat tangenttitasossa.
Jos suuntavektori on (dx, dz), paikallinen (x, z) lisää maailman
koordinaatteihin (x·dz + z·dx, z·dz − x·dx). Kulmaan lisätään
`atan2(dx,dz)`. Tunnus on aina `kohteen-id/osan-id`. Esimerkiksi
`ruuhinotko/soutuvene` ja `venetela/soutuvene` ovat eri kohteita.
Maisemajakson `alku` kuuluu jaksoon ja `loppu` seuraavaan, paitsi
tien päässä. `puoli` −1 on vasen, 1 oikea, 0 molemmat.
Ajosuunnan vaihtaminen
ei käännä paikkaa eikä sen tunnisteita. Sisältöhaaran puuttuessa reitit
voi silti ajaa ja karttaa käyttää.

Pitkän pohjoisen osuuden voi ajaa kokonaan kumpaankin suuntaan.
Mahdollinen myöhempi ajan kulumisen valinta voi käyttää osuuksien t5,
t6 ja t7 solmuja. Tällöin alun ja lopun voisi ajaa itse ja valita
keskiosan ajamisen tai ajan kulumisen erikseen. Kokeessa ei ole aikahyppyä,
tehtäväehtoja tai pysyvää tallennusta.
