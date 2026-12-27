# Pelipohjan sopimus 1.1.0

## Mitä tähän siirrettiin

Lähtökohtana on Lautturin 27.12.2026 päähaara `7c3b3b95dd6e4eff5c6f297f03487f51adfa14bd`. Ohjaus, askelten ajoitus, kameran etäisyyteen sidottu kierto ja projektio on sovitettu itsenäiseen moottoriin. Pelikohtaisia tiedostoja, karttoja, hahmoverkkoja tai pelitallenteita ei haeta. Kevyt piirto käyttää nivelten ja esineiden kolmiulotteisia sijainteja ja ortografista projektiota Canvas 2D:ssä. Syvyysjärjestys perustuu kohteiden sijaintiin. Se voi poiketa täyden 3D-piirron peitosta lähekkäisillä kohteilla.

## Lohkot tiedostossa index.html

| script id | Vastuu |
| --- | --- |
| engine | Engine.create, ohjausvektori, askellus, hahmot, törmäys, aika, kamera. Toimii ilman selainta. |
| arcade, football | Alkuperäiset harjoitukset. Vain valittu tehdas luo pelitilan. |
| trio | Kuusi hahmoa, yksi pallo, syöttökohteen valinta, puolustaminen, riistot, maalit, aloitukset ja pelikello. |
| arena | Kolme bottia, liikkuminen esteiden ympäri, varoitus, pulssit, energiat ja pelikello. |
| graphics | Stage.create(canvas).draw(tila, valinnat), Stage.chart(canvas, tila). Maapinnan välimuisti, projektio, varjot ja nivelten piirto. |
| controls | Controls(canvas, active, game, commands). Pointer Events ja näppäimistö, kahden sormen erillinen käsittely, peruutus ja nollaus. |
| projects | Tietomallin tarkistus, oletusarvot, tuonti, kopio ja versiovertailu. |
| vault | Käsin käynnistettävä kaksisuuntainen synkka. |
| ui | Käynnistys, valikot, säädöt, projektikirjasto ja pelisilmukka. |

### Pelin luonti

```js
const cfg = { ...Projects.defaults()[1].settings }
const game = Engine.create(cfg, Football(cfg))
game.advance(1 / 60, { x: 0, y: -1 })
game.advance(1 / 60, { action: { long: false, a: null } })
```

Aika annetaan sekunteina. Kutsu `advance` kerran ruudulla. Se rajaa viiveen 58 millisekuntiin, jakaa ajan enintään 17 millisekunnin osiin ja toimittaa kertatoiminnon vain ensimmäiseen. Pelitesti voi kutsua myös `step(1/60, input)` suoraan. Pysäytä kutsut valikoissa ja taustalla. Tyhjennä kosketukset ja nollaa ruutukello palatessa.

- Maailma käyttää metrejä. +x osoittaa itään ja +z etelään. Kulma on radiaaneja, pohjoinen −π/2. Kartan keskipiste on (0, 0). Suorakulmiot ovat keskikohta ja leveys sekä syvyys `{x,z,w,h}`. Hahmon törmäyssäde on 0,32 m.
- Syöte on `{left, x, y, aim, action}`. Peukalon `left` sisältää eleen tunnuksen `seq`, alun `x0,y0` ja nykyisen `x,y` CSS-pikseleinä. Näppäimistön x ja y ovat välillä −1…1. `aim` on maailmankulma tai null. `action` on kertakäsky `{long, a}`. Pitkä tarkoittaa suunnattua vetoa. Puuttuva kulma käyttää katsesuuntaa.
- Ohjausvektorin säde on 44 px. Pieni veto suuntaa ensin, liike alkaa 42 prosentissa ja päättyy 30 prosentissa. Kääntö perustuu esteiden jälkeen kuljettuun matkaan. Kamera huomioi etu- ja takasektorin ja kiertää vektoria vastakkaiseen suuntaan. Suunnan oikaisu `align()` käyttää pehmeää S-käyrää. Käsikamera pysyy käyttäjän määräämässä suunnassa. Vaakanäkymässä automaatin kohdepiste on 2/3 ylhäältä ja käsikameran keskellä. Vaihto kestää 0,34 s.
- `P` sisältää sijainnin, katsesuunnan, nopeuden, askelvaiheen, tukijalat ja tilapäisen asennon. `G` sisältää liikesuunnan ja tehon. `C` on kameran tila. `time`, `score` ja `fx` kuuluvat pelisessioon. `halt()` lopettaa ohjauksen. Piirto ei liikuta pelin olioita.

### Ottelut versiossa 1.1

- `S.control(hahmo)` vaihtaa moottorin ohjaaman `S.P`-viitteen. Lue viite joka askeleella. Hahmot säilyttävät omat sijaintinsa ja askelvaiheensa. `Engine.runTo` liikuttaa muita hahmoja samoilla törmäys- ja askelsäännöillä. `Engine.clearance` mittaa etäisyyden janasta.
- Kolmikossa `game.holder` on pallonhaltija, `game.receiver` syötön tavoite ja `game.players` kaikki pelaajat. Omassa hallinnassa `S.P === game.holder`. Puolustuksessa vaihtoon vaaditaan selvä etäisyysetu ja viive. `map.track` edellyttää palloa ja painottaa kameraa sen suuntaan. Vaihdossa kamera pehmentää siirtymää 0,42 sekunnin ajan.
- Areenalla `game.bots` sisältää vastustajat. `S.P.energy` on jäljellä oleva energia. `game.aimable` sallii suunnatun vedon. Piirtoapurit `g.bar`, `g.tag` ja `g.goalCue` piirtävät tilatiedot hahmojen päälle.
- Ensimmäinen liike tai toiminto käynnistää ottelukellon. `S.finished` pysyy tyhjänä pelin ajan. Tulosmerkkijono pysäyttää simulaation. Uusinta luo samalla asetuskopiolla tuoreen pelitilan. Tallenteeseen jäävät vain asetukset.

### Oma moduuli

Luo tehdas, joka palauttaa aina uuden tilan. Anna `start: [x,z]`, `map: {w,h,blocks,surface}`, halutessasi `init(S)`, sekä `act(S, action)`, `tick(S, dt)`, `draw(S, g)`, `markers()`, `label()`, `score(S)` ja `help()`. Palauta karttamerkit pareina `[kohde, väri]`. `g` tarjoaa projektion pt, maaympyrän xy, syvyysjonon item, hahmon person ja piirtoapureita. Käytä sääntöihin vain moottorin tilaa. Näin esimerkiksi liikkumista tai syöttöpäätöksiä voi testata ilman hahmojen piirtämistä. Lisää uusi laji myös projektin tarkistukseen, tehtaan valintaan, tunnuskuvaan, käyttöohjeisiin, valikoihin sekä irrotustyökaluun.

## Projektitiedosto v1

Yksi UTF-8-JSON per projekti. Sama tietue kulkee JSON-viennissä ja yksityisessä synkassa. Oletusarvot saa komennolla `node pelipohja/testit/moottori.cjs --defaults`.

| Kenttä | Muoto |
| --- | --- |
| app, ver, engine | pelipohja, tietomalli 1, moottorin pääversio 1 |
| id | 3–63 merkkiä, ensimmäinen kirjain tai numero. Pienet a–z, numerot ja väliviiva. Uusi projekti tai kopio saa satunnaisen tunnuksen. |
| name, type | 1–54 merkkiä, arcade, football, trio tai arena |
| settings | Alla olevat yhteiset ja lajikohtaiset asetukset. Tarkat arvovälit ovat yhdessä paikassa Projects.ranges. |
| speed, accel | 1–9 m/s, nopeuden lähestymiskerroin 3–30 sekunnissa |
| auto, pitch, zoom, response, cone | totuusarvo, 45–90°, 9–18 (14 = 100 %), kaksi tasoa 1–5 |
| avatar, color, theme, light | Hahmon malli, väri, projektin teema, valoisuus. Sallitut valinnat Projects.enums. |
| arcade | pulse ja strike totuusarvoina, pulseSpeed 5–22 m/s, reach 1–2,8 m, targets 3–8 |
| football | kick 8–24 m/s, goal 2–5 m |
| trio | kick 8–24 m/s, goal 2–5 m, level kokonaislukuna 1–3 |
| arena | pulseSpeed 5–22 m/s, energy kokonaislukuna 3–12, level kokonaislukuna 1–3 |

Moottori 1.1.0 lukee vanhat v1-tiedostot sellaisinaan. Uudet lajit edellyttävät ohjelmaversiota 1.1. Avaus lisää puuttuvat `malli-kolmikko`- ja `malli-valopulssiareena`-tietueet kerran. Myös saman tunnuksen muokattu malli, aktiivinen valinta ja aiempi synkkapohja säilyvät.

V1 hylkää rakenteeltaan tuntemattomat tiedostot koskematta niihin. Uudelle versiolle tarvitaan vanhan lukija, muunnos ja paluutesti. Säilytä aina id ja päivitä mahdolliset riippuvat työkalut. Pelitilanne, käyttöliittymän teema, avain ja GitHubin versiotunnus eivät kuulu projektitiedostoon.

### Synkronoinnin rajat

Harjoitusten `arcade` ja `football` hakemisto on `data/pelipohja/`. Ottelut `trio` ja `arena` kuuluvat sen alikansioon `ottelut/`. Tiedostonimi on molemmissa `<id>.json`. Näin 1.0 voi edelleen synkronoida omia harjoituksiaan, sillä se ohittaa alikansion. 1.1 keskeyttää virheestä ennen vientiä, jos sama tunnus löytyy kahdesta kansiosta, laji on väärässä kansiossa tai listattu tiedosto puuttuu haettaessa. Kokeile tällöin uutta synkkaa.

Laitteen `pelipohja.v1` sisältää version, aktiivisen tunnuksen, editorin ulkoasun ja rivit `list: [{project, base, sha}]`. Base on viimeinen yhteinen sisältö. Uudella laitteella muuttamaton oletus toimii siemenprojektin yhteisenä pohjana. Jokainen synkka lukee yksityisen kohteen, molempien kansioiden nimilistat ja tiedostot. Vertailu tehdään tunnuksittain ennen kirjoituksia. Yhden tiedoston muutos vahvistetaan kerrallaan. Yhtäläinen sisältö hyväksytään ilman kirjoittamista myös yhteyskatkon jälkeen.

Jos vain Holvi muuttui, haetaan uusi. Jos vain laite muuttui, päivitetään luettua SHA:ta vasten. Uuden tiedoston luonnissa ei ole SHA:ta. Jos molemmat muuttuivat, säilytetään paikallinen ja etäversio erikseen. Käyttäjä voi nimenomaisesti luoda paikallisesta uuden projektin ja synkronoida sen. Puuttuva aiemmin tunnettu etätiedosto pysäyttää sen projektin viennin. 409 ja 422 keskeyttävät kirjoitukset ja vaativat uuden vertailun. Tiedoston enimmäiskoko on 16 kt ja kansion listauksen yläraja 999. Sovellus ei poista tiedostoja.

## Itsenäinen peli

1. Tee kopio, säädä ja valitse **… → Vie JSON → Lataa**. Säilytä oma tiedosto yksityisenä.
2. Aja omassa työkansiossa Node 22+:lla `node pelipohja/irrota.cjs oma.json oma-peli.html`. Kohteen pitää olla uusi. Työkalu tarkistaa tiedon ja kokoaa moottorin, yhteisen piirron, ohjauksen, valitun pelimoduulin, asetukset ja pienen käynnistimen. Syntyvä HTML toimii myös yksin tiedostona. Siinä ei ole verkkokutsuja, projektikirjastoa, Holvi-yhteyttä tai muiden pelien tallennusavaimia.
3. Tee julkaisuversiolle oma hakemisto ja oma versio. Vaihda grafiikka, valikot ja sisältö siellä. Jos lisäät tallennuksen, käytä omaa tunnusta. Julkaise vain erikseen sovittu ja julkiseksi tarkistettu sisältö. Pelipohjan päivitykset eivät muuta irrotettua peliä.

## Tarkistus

Aja `sh pelipohja/testit/aja.sh` Node-ympäristössä, jossa on Playwright, Chromium ja WebKit. Muuttujalla `CHROMIUM` voi valita oman Chromium-ohjelman. Pelkkä logiikka ilman selainriippuvuuksia käynnistyy komennolla `VAIN_MOOTTORI=1 sh pelipohja/testit/aja.sh`. Sisäänmenokokeeseen voi antaa julkaistun Pelipohjan URL-osoitteen argumenttina. Synkkakoe käyttää aina eristettyä rajapintaa. Testit eivät tarvitse henkilökohtaista avainta.
