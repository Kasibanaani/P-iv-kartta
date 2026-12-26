# Lautturi · Kaupunkipaketit · formaatti 1

Pelin juuriosoite ja tallenne `laituri11:v1` kuuluvat ensimmäiselle luvulle.
Etusivun ja taukovalikon **Valitse alue** avaa valitun kierroksen suoraan peliin.
Koealueet käyttävät osoitteita `?alue=hki`, `?alue=tre` ja `?alue=jyv`.
Jokaisen koepelin omat asetukset ja tila ovat avaimessa `laituri11:koe:<kaupunki>:v1`.
Omalle laitteelle voi viedä jokaisen tallenteen erikseen. Palautuksessa tarkistetaan
kaupunki ja versio ennen tallennuksen korvaamista.

## Rajat

Paikallinen x = E − E₀ ja z = N₀ − N. Yksi yksikkö on yksi karttametri.
Projisoidun tasokartan pohjoinen on ylhäällä. Pystysuuntainen ilme on tyylitelty.

| Tiedoston alue-ID | EPSG | E₀ | N₀ | x metreinä | z metreinä |
| --- | --- | --- | --- | --- | --- |
| hki-asema | 3879 | 25496520 | 6673390 | 0…500 | 0…500 |
| hki-lansi | 3879 | 25496520 | 6673390 | −500…0 | 0…500 |
| tre | 3067 | 328000 | 6822850 | 0…600 | 0…600 |
| jyv | 3067 | 434900 | 6902050 | 0…600 | 0…600 |

Maailma-avaimena säilyy kaupungin tunnus, projektion numero, origo ja paikallinen
metripiste. Myöhempien maanteiden viitejärjestelmä on ETRS-TM35FIN (EPSG 3067).
Muunnos tehdään ennen yhdistämistä aineistoa rakennettaessa. Esimerkiksi
`Transformer.from_crs(3879,3067,always_xy=True).transform(E0+x,N0-z)` pyprojilla.
Tallenna tien päätepiste kerran ja viittaa viereisestä alueesta samaan tunnukseen.
Helsingin alueilla on yhteinen origo. Rajalla x = 0 asema omistaa pistemäiset
kohteet. Alueiden sisällä rajat käsitellään puoliavoimina, länsi ja pohjoinen
mukana. Kaikkien reitin jatkuvuutta kuvaavien pisteiden pitää kuitenkin ulottua
rajalle. Kokonaisen kohteen identtinen kopio kahdessa aineistoikkunassa
poistetaan kokoamisessa. Älä tuki kulkua ylimääräisillä rakennusten leikkauksilla.

## Toimitus

Yksi kansio ja erillinen haara per alue. Hakemistoon `maailma/<id>/` kuuluvat
`alue.json`, `LAHTEET.md` ja tarvittaessa muunnin ja testit. Tallenna tekijä,
lähteen URL, aineiston ajankohta ja haku, lisenssin nimi ja linkki, muutokset,
mittatarkkuus ja käsin tehdyt tulkinnat. Käytä vain avointa aineistoa,
julkisia ulkotiloja ja omaa grafiikkaa. Peli hakee valitun alueen tiedostot
samasta palvelusta. Pelitilanteessa ei tarvita karttapalvelua.

- `schema: 1`, `id`, `bounds: [vasen,ylä,oikea,ala]`, `crs` ja `origin: [E₀,N₀]` vastaavat taulukkoa.
- `b,g,t,x` vastaavat pelin kartta.py-muunninta. Ainoastaan nämä neljä kenttää
  ovat kokonaisia desimetrejä. `b` sisältää rakennusten suljetut renkaat
  muodossa `[[x,z,x,z,…],…]` rakennusta kohden, ulkokehä ennen aukkoja.
  `g` sisältää `[materiaali,rengas,…]` ja `x` suojatiet viivoina `[x,z,…]`.
  `t` sisältää rivejä `[malli,x,z]`, kuten tree, bench, post, drain, light ja sign.
- `spawn: [x,z]`, `landmarks` ja `links` metreinä. Jokainen paikka ja tien
  pää on olio `{id,name,x,z}`. Pidä tunnukset pysyvinä ja alueellaan
  yksilöllisinä. Kokeile vähintään kahta julkista kulkureittiä ja kolmea
  tunnistettavaa paikkaa. `sauma1` ja `sauma2` ovat yhteiset liittymät x = 0.
- `rails` on lista reiteistä, jokaisella sarja `[x,z]`-pareja. `props` sisältää
  rivejä `[malli,x,z,kulmaRad]`. Mallit ovat door, column, bearer, car0, car1,
  car2, bus, tram, barrel, case, bag, paper ja railEnd. Käsin tehdyt Helsingin
  keskustan yksityiskohdat ovat jo moottorissa.
- `credit` ja `licenseUrl` näkyvät pelin kartan alla linkkeineen.
- Maamerkit viitataan muodossa `alue/id`. Kentät `seen` ja `pin` sisältävät
  tunnisteet. Vastustajilla on pysyvä alue- ja solupohjainen `foeIds`-tunnus
  kunkin `foes`-rivin rinnalla. Simulaation latausjärjestys ei määrää tunnusta.
  Sijoittelun siemen riippuu alueesta ja 40 metrin solusta. Tallenne
  palauttaa aiempien kohteiden tilan. Huoltokoneet palaavat lähtöpaikoilleen.
  Valittu kaupunki on kokonaan muistissa. Jatkuva kaupunkien välinen
  lohkolataus ja pitkät maantiet ovat erillinen myöhempi työ.

## Toinen kierros

Kadut, mittasuhteet ja alueiden keskinäiset sijainnit perustuvat oikeaan karttaan.
Mallinna tunnistettavia julkisia maamerkkejä, vähintään kolme uudessa ruudussa.
Koristeet voivat olla generoituja tai keksittyjä. Kerro lähdetiedostossa
mittausten ja tulkintojen ero. Jätä vähintään kaksi reittiä tuleviin laajennuksiin.
Origo ja EPSG säilyvät yllä olevan lähtöruudun mukaisina. Sauma on sama piste
molemmissa paketeissa. Pistetunnus on paikallinen, karttamerkin viite on aluekohtainen.

| Lisäruutu | Lähtöruutu | x m | z m | Liitos ja sijainti (x, z) m |
| --- | --- | --- | --- | --- |
| hki-ita | hki-asema | 500…1000 | 0…500 | `kaisaniemenkatu` (500, 263.9) ja `aleksanterinkatu` (500, 496.1) |
| hki-arkadia | hki-lansi | −1000…−500 | 0…500 | `arkadiankatu` (−500, 248.2) |
| tre-ita | tre | 600…1200 | 0…600 | `itsenaisyys-ita` (600, 245.3) |
| jyv-lansi | jyv | −600…0 | 0…600 | `vapaudenkatu-lansi` (0, 452.9) |

`TILES` varaa rajat. Vasta `OPEN_AREAS` avaa hyväksytyn ruudun pelaajalle.
Kaupunki latautuu paketti kerrallaan valinnan jälkeen, lähtöalue ensin.
Raja on 512 KiB purettua JSONia pakettia kohti. Koko kaupunki valmistellaan ennen
pelin käynnistymistä. Latausvirheessä ei käynnistetä vajaata kaupunkia.
Toisen kierroksen ruuduilla Helsinki on 2 000 × 500 m, muut 1 200 × 600 m.
Pohjan kukin tekstuuri on enintään 4,5 miljoonaa pikseliä ja sivu enintään
4 096 pikseliä tai laitteen pienempi raja. Kolmen RGBA8-pinnan raakadata on
enintään 54 MB. Lisäksi muistia käyttävät muun muassa selaimen piirtoalustat,
pienkartta, geometria ja pelitila.

Lähtöruutujen ryhmä säilyttää vanhan siemenen ja sijoitusalueen. Lisäruutu saa
oman siemenen pysyvästä tunnuksesta. Yhdistäminen järjestää osat samalla tavalla
latausjärjestyksestä riippumatta. Säilytä kaupungin V1-avain sekä alkuperäiset
kohteiden ja tallennetun tilan tunnukset.

## Kolmas kierros

Vanhempi naapuriruutu liitetään ennen jatkoruutua. Reunojen vastinpisteet ovat samassa kaupungin paikallisessa metristössä kuin aiemmin.

| Ruutu | Naapuri | x | z | Yhteiset pisteet (x, z) |
|---|---|---|---|---|
| [Hietaniemi](hki3-lansi/LAHTEET.md) | hki-arkadia | −1500…−1000 | 0…500 | Arkadiankatu (−1000, 197.6) ja Hietaniemenkatu (−1000, 334.6) |
| [Kruununhaka](hki3-ita/LAHTEET.md) | hki-ita | 1000…1500 | 0…500 | Hallituskatu (1000, 371.3) ja Aleksanterinkatu (1000, 471.8) |
| [Keskustori](tre3-lansi/LAHTEET.md) | tre | −600…0 | 0…600 | Hämeenkatu (0, 297.5) |
| [Lutakko](jyv3-ita/LAHTEET.md) | jyv | 600…1200 | 0…600 | Rantaväylä (600, 262.5) |

Helsinki kattaa 3 000 × 500 m. Tampere ja Jyväskylä kattavat kumpikin 1 800 × 600 m. Pienellä tekstuurirajalla pohjan pikselitiheys voi laskea puoleen. Törmäysten, liikkeen ja tallenteiden metrit pysyvät samoina.

Kussakin uudessa paketissa on `sisat.json`, jonka 30 ovea voivat olla koko kaupunkialueella. Ovipiste kuuluu kadun koordinaatistoon. Jokaisen fiktiivisen sisätilan koko, sisääntulo, väliseinät ja kalusteet ovat metrejä huoneen omasta vasemmasta yläkulmasta. Kaluste määritellään lajilla, keskipisteellä, leveydellä, syvyydellä ja värillä. Huoneen pysyvä tunnus on paketin ja huoneen tunnuksen yhdistelmä. Selaimessa piirretään yksi pohja kerrallaan.

Helsingin ja Tampereen uudet kaupunginosat perustuvat kaupunkien avoimeen aineistoon (CC BY 4.0). © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Lutakko](jyv3-ita/alue.json), [ovet ja tilat](jyv3-ita/sisat.json) sekä [maantiereitit](tiet3/reitit.json) ovat erillisiä muokattuja tietokantoja [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) -ehdoin.

[Kaksi pyöräilyreittiä](tiet3/LAHTEET.md) yhdistää kaupungit. EPSG:3067-viivan kumulatiivinen pituus määrittää sijainnin ja matkan. Tie on erillinen pelinäkymä. Tulosuunta määrää, kummasta päästä viivaa matka lasketaan. Pelaaja voi kulkea matkan tai valita suoran siirtymän. Reitin pituus on 196,187 km Helsingistä Tampereelle ja 184,614 km Tampereelta Jyväskylään. Maisema on kuvitteellinen.

## Muut yhteydet

Kahden Helsingin ruudun yhteiset kulkukohdat ovat Kansalaistori
(0 m, 51,4 m) ja Simonaukio (0 m, 401,9 m). Tarkista molemmat suunnat
moottorilla myös pystysuuntaisten rakennusreunojen muuttuessa.
`python3 laituri11/maailma/liitokset.py` tulostaa yhteiset koordinaatit
ja alkuperäisten alueiden jatkosuunnat. Rajanylitykset tielle avataan erikseen pelin valikosta. Tarkkuus on 0,1 m tallennuksessa.
Lähteen oma sijaintitarkkuus ja katujen tulkitut leveydet vaihtelevat.

Myöhempiä laajennusmahdollisuuksia.

1. Jatka Helsingissä Töölönlahdenkatua pohjoiseen.
   Mittaa Mannerheimintien suuntaan liittyvät katujaksot julkisesta
   aineistosta. Asemalta pääsee jo kävellen Kamppiin.
2. Jatka Tampereella Hatanpään valtatietä etelään. Varmista kulkutasot erikseen ennen useamman kerroksen toteutusta.
3. Jatka Jyväskylässä Rantaväylän kahta suuntaa ja Hannikaisenkatua.
   Pidä ODbL-tietokanta ja muut aineistot erillisinä paketteina.
4. Muodosta myöhemmin valtatien 3 ja 9 tai valtatien 4 suunnan osuudet
   todellisista liittymistä. Avoin reuna ei vielä ole moottoritien ramppi.
   Jaa pitkät jaksot pysyviin alueisiin. Testaa rajan ylitys, paluu,
   tallennus ja muistiraja ennen avaamista.

## Aineistot

- [Asema](hki-asema/LAHTEET.md), [Kamppi](hki-lansi/LAHTEET.md), [itäosa](hki-ita/LAHTEET.md) ja [Arkadiankatu](hki-arkadia/LAHTEET.md) ·
  © Helsingin kaupunki 2026, muokattu, CC BY 4.0.
- [Tampereen asema](tre/LAHTEET.md) ja [Tammela](tre-ita/LAHTEET.md) · © Tampereen kaupunki 2026, muokattu, CC BY 4.0.
- [Matkakeskus](jyv/LAHTEET.md) ja [Harju](jyv-lansi/LAHTEET.md) · © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
  Muokatut tietokannat [Matkakeskus](jyv/alue.json) ja [Harju](jyv-lansi/alue.json) ovat saatavilla [ODbL 1.0 -lisenssillä](https://opendatacommons.org/licenses/odbl/1-0/).

## Tarkistus

- `node laituri11/testit/laajennus.cjs laituri11/maailma/hki-arkadia/alue.json` kokeilee omaa lisäruutua. Anna tarvittaessa useampi tiedosto. Puuttuviin ruutuihin testi käyttää keinotekoista aineistoa, jonka se nimeää tulosteessa. Aja lisäksi alueen oma `kulku.cjs` oikeilla aineistoilla.

- `node laituri11/testit/maailma.cjs --pohja` kokeilee pienillä rakennetuilla koeaineistoilla.
  Ilman valitsinta ajetaan lisäksi todelliset alueet.
- `node laituri11/testit/alueet.cjs` avaa selaimessa pelin etusivulta ja pelaa kaikki alueet.
  Asetuksilla `WEBKIT=1`, `WIDTH=820 HEIGHT=1180` voi vaihtaa selainmoottoria ja näyttöä.
  `LIVE=1` käyttää julkaistua osoitetta. `CHROMIUM` voi osoittaa paikalliseen selaimeen.
- `sh laituri11/testit/aja.sh` testaa vanhan luvun ja uuden sisällön ennen vientiä.
  Hitaassa ohjelmistopiirrossa odotusaikaa voi kasvattaa, esimerkiksi `PW_TIMEOUT=360000` (ms).
