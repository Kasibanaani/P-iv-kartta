# Lautturi · Jyväskylän sisätilat

**26 uutta ulko-ovea, 73 kerrosta ja 734 nimettyä paikkaa.** Yksi
`rooms`-rivi tarkoittaa yhtä pelattavaa tasoa. Luku 734 sisältää myös
porrasaulat, käytäväkohteet ja esimerkiksi kahvilan istumaryhmän. Kaupungissa
on laajennuksen jälkeen 56 ulko-ovea ja 103 sisätilatasoa aiemmat mukaan
lukien. Alueen mitat pysyvät ennallaan, 1 800 × 1 200 metriä.

## Kaksi suurta kohdetta

- **Forum** avautuu Lasipihalle. Viidessä 40 × 40 m kerroksessa on
  85 nimettyä paikkaa. Lasipihan myymälöistä voi jatkaa kellosepän
  työpöydälle tai kirjakärryjen luo. Kangaskujalla lasikaiteet rajaavat
  ylikulkua ja keskellä on oma pieni kangasliike. Sen taakse jää kapea
  välikkö. Makutorilla pöytäryhmät erottavat ruokasalin keittiöistä.
  Kuvapasaasissa on estradi, levyjä ja julistenurkka, Viherterassilla
  puolestaan istutuskaari ja yrttihuone. Yhteensä 14 sivuhuoneeseen
  kuljetaan toisen huoneen kautta.
- **Matkakeskuksen** neljä 40 × 36 m kerrosta sisältävät 61 nimettyä
  paikkaa, joista kahdeksan on sivuhuoneita. Tiilihallissa penkkiryhmät
  ja lämmin tiski erottuvat lasin viileästä valosta. Sinisessä galleriassa
  voi kiertää lasikäytävän molemmin puolin. Iltaravintolassa on
  tarjoilusaarekkeita ja kabinetti. Kaupunkiparvella on työtiloja,
  lukuvaloja, pienryhmähuone ja ikkunoiden ääreen jääviä istuimia.

Muissa 24 rakennuksessa on 64 tasoa. Asumiseen kuuluvat esimerkiksi
Luhtitalo, Rinneasunnot, Lyhdyn asuntola ja Sataman majatalo. Työtiloja ovat
muun muassa piirtämö, lehtitoimitus, pienet korjaamot ja verstaat.
Palveluihin ja vapaa-aikaan kuuluvat Yötori, käsityöpuodit, hyvinvointitalo,
Kino Sointu, konserttisali, iltakoulu, valokuvagalleriat ja messuhalli.
Tilat eivät määrää tarinan henkilöitä, tapahtumia, löytöjä tai tehtäviä.

## Aineisto, tekijät ja lisenssi

Karttatiedot © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
[Lataa muokattu tietokanta ovipisteineen](sisat.json).
Tietokanta on erikseen saatavilla [ODbL 1.0 -lisenssillä](https://opendatacommons.org/licenses/odbl/1-0/).
Sisätilojen piirrokset, kalusteiden asettelu, valojen paikat, kerrosten
lukumäärät ja kaikki reitit ovat Lautturia varten luotua fiktiota.

Ulkoankkurit on sommiteltu [keskustan](../jyv/LAHTEET.md),
[länsiosan](../jyv-lansi/LAHTEET.md), [Lutakon](../jyv3-ita/LAHTEET.md)
ja [eteläosan](../jyv7-etela/LAHTEET.md) olemassa olevien katujen ja
rakennuskuorten perusteella 27.12.2026. Forumin sijainnin tunnistamisessa
käytettiin myös [OSM:n rakennuskuorta](https://www.openstreetmap.org/way/119294895)
eteläosan Overpass-otteesta. Ankkurit ovat vapaita pelipisteitä lähellä
ulkokuorta. Oikeiden sisäänkäyntien, huonejakojen tai kulkuyhteyksien
tietoja ei käytetty. Pelin koordinaatisto on EPSG 3067, x = E − 434900 ja
z = 6902050 − N. Käytetyt yleisesittelyt luettiin 27.12.2026.

- [Forumin liikkeet ja palvelut](https://forumjkl.fi/liikkeet-ja-palvelut)
  antoivat aiheita vaate-, hyvinvointi- ja erikoisliikkeisiin sekä ravintoloihin.
- [Harris–Kjisik, Jyväskylän matkakeskus](https://h-k.fi/jyvaskylan-matkakeskus/)
  antoi ajatuksen matkustamisen, kaupankäynnin ja työn yhdistämisestä.
- [Archiweb, Transportation terminal in Jyväskylä](https://www.archiweb.cz/en/b/dopravni-terminal-v-jyv-skyl)
  inspiroi hallin kaarevaa ilmettä sekä tiilen, teräksen ja lasin sävyjä.
  Kuvia, tekstejä tai malleja ei kopioitu peliin.

## Liittäminen yhteiseen pelipohjaan

1. Nouda `maailma/jyv-sisat12/sisat.json` Jyväskylässä aiemman
   `jyv3-ita`-sisäpaketin lisäksi. Tunnukset ovat `schema=1`,
   `city=jyv` ja `id=jyv-sisat12`. Paketti sisältää vain sisätiloja.
   Pohjan `c4029633` funktio `excursions` etsii jokaiselle
   `INDOORS`-avaimelle myös ulkoruudun `TILES[key].id`. Käytä erillistä
   sisäpakettien kaupunkitietoa. Älä lisää ulkoruutua tai muuta
   `joinCity`-järjestystä.
2. Säilytä kaikki tasot tunnistehakua, löytöjä ja V1-palautusta varten.
   Vain `level === 0` tai puuttuva `level` on katuovi. Rajaa näin myös
   `nearby`, karttamerkit, `places`, `streetView` ja kadulta valittavat
   kohteet. Vanhoilla 30 tilalla ei ole kerrostietoa. Yläkerrosten
   `door` on saman rakennuksen ulkoankkuri. Yksi rakennus näkyy kadulla
   kerran. Kokeen lähtöpohjan `retki.js` ei vielä tee tätä erottelua.
3. `buildingId` ryhmittelee tasot, `level` on kokonaisluku nollasta
   ylöspäin ja `levelLabel` käyttäjälle näytettävä nimi. `floor` on
   lattiamateriaali. Monikerroksisessa talossa `stairs` on yksi
   paikallinen metripari `[x,z]`, sama joka tasolla. Esimerkiksi Forumissa
   se on `[20,34.6]` ja Matkakeskuksessa `[20,30.6]`. Yksitasoisessa
   rakennuksessa kenttää ei ole. Yläkerroksen `entry` on porraspiste,
   katutason `entry` on ovi. Rajaa kadulle poistuminen katutasoon myös
   sisäkartan painikkeessa. Porraspisteellä E tai toimintopainike avaa
   saman rakennuksen muut kerrokset. Lyhyen siirtymän jälkeen aseta
   pelaaja kohteen `stairs`-kohtaan myös alakertaan palatessa. Ei hissiä.
4. Pidä pelaajan ulkopiste muuttumattomana. Käytä pelin pysyvää
   `retki.inside.id`-tunnusta ja huoneen paikallisia `x,z,a`-arvoja.
   Esimerkki on `jyv-sisat12/forum-kangas`. Valinnainen `zones` sisältää
   listan `{id,name,at:[x,z]}` kerroksen sisäisistä paikoista. Vakaana
   avaimena toimii kerroksen täysi tunnus ja sen sisällä paikan `id`.
   Näyttönimi tai järjestys ei ole avain. Esimerkiksi Lasipihan
   kellosepän piste on `jyv-sisat12/forum-katu` ja `n-kivikello-sivu`.
   Pisteitä voi käyttää tarinastudion muistiinpanoihin.
5. Mitat ovat pelimetrejä vasemmasta yläkulmasta, itä oikealle ja etelä
   alas. Seinän paksuus on 0,16 m ja pelaajan säde 0,32 m.
   Pelin alkuperäiset kaluste- ja pintamallit sekä neljä materiaalia
   riittävät. Valo syntyy erityisesti lämpimistä `lamp`- ja viileistä
   `window`-kohteista. Askelmat ovat ylitettäviä `mat`-pintoja.
   Piirrä vain aktiivinen kerros. Vapauta sen piirtopinta tai geometria
   vaihdossa ja käytä yhteistä WebGL-valaistusta, mittakaavaa ja kameraa.
   Älä esirakenna kaikkien kerrosten pintakuvia.

## Toistaminen ja rajat

Aja tästä kansiosta `node rakenna.cjs --check` ja `node testi.cjs`.
Ilman valitsinta `node rakenna.cjs` tuottaa tietokannan uudelleen.
Rakennustiedoston merkintä `tunnus#tyyppi:nimi:paletti` kuvaa yhtä tilaa,
`+` sen sivuhuonetta ja `|` seuraavaa tilaa. Säilytä alkuperäiset
tunnukset ja osoitteet. Paikkojen tarkistussumman muutos vaatii vertailun
aiempaan versioon sekä tarvittaessa tallenteiden ja muistiinpanojen siirron.

Koe lukee oikeat neljä ulkoruutua, pelimoottorin sekä sisätilalukijan.
Se tarkastaa mitat, kalusteet, paikat ja uudet ovet. Kaupunkikoe hakee
yhteyden aloituksesta oville metrin ruudukossa ja tarkastaa välipisteet.
Sisällä reitti haetaan 0,25 m verkossa ja kävellään molempiin suuntiin
moottorin omalla liikkeellä. Kerrosvaihtoa varten koe kutsuu pelin
`enter`-toimintoa portaan kohdalla. Se tarkastaa myös V1-palautuksen kaikilla
tasoilla, vanhat 30 sisätallennetta ja paluun oikealle ulkopisteelle.

Selainkokeen erilliskopioon liitettiin paikallinen lataus, katuovien suodatus
ja kerrosvalinta. Koetallenne asetti hahmon ulko-oven luo. Yhteinen WebGL-
sisätilapiirto, lopullinen porrassiirtymä, tarinastudion sidonta ja julkaisu
kuuluvat arkkitehdin integraatioon. Näitä ei muuteta tässä haarassa.
