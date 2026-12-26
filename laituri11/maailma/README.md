# Laituri 11 · Kaupunkipaketit 1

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

## Tarkistus

- `node laituri11/testit/maailma.cjs --pohja` kokeilee pienillä rakennetuilla koeaineistoilla.
  Ilman valitsinta ajetaan lisäksi todelliset alueet.
- `node laituri11/testit/alueet.cjs` avaa selaimessa pelin etusivulta ja pelaa kaikki alueet.
  Asetuksilla `WEBKIT=1`, `WIDTH=820 HEIGHT=1180` voi vaihtaa selainmoottoria ja näyttöä.
  `LIVE=1` käyttää julkaistua osoitetta. `CHROMIUM` voi osoittaa paikalliseen selaimeen.
- `sh laituri11/testit/aja.sh` testaa vanhan luvun ja uuden sisällön ennen vientiä.
