# Kuuravaaran animaatiot ja koodin kartta

[Kuura](https://kasibanaani.github.io/P-iv-kartta/kuura/) → **Kuuravaara**. Emilin linja (28.12.2026): elävännäköistä, hallittavaa ja palkitsevaa, saa olla vähän överiä. Kuva on tietoisesti piirretyn näköinen, ei valokuvamainen eikä kulmikas, ja vahvasti kolmiulotteinen. Hahmo on 10-vuotias poika, mutta kuva ei saa olla lapsellinen. Voimakas koko kehon kieli kuuluu tyyliin. Lautturi on vaikuttavuuden malli. Kaikki muodot ja pinnat syntyvät koodista.

## Neljä osaa

Kaikki on tiedostossa `kuura/index.html`. Yksiköt ovat metri, sekunti ja radiaani. +X oikealle, +Y ylös, +Z laaksoon (`p.s`).

1. `#rinne` ratkaisee fysiikan 120 kertaa sekunnissa. `advance(p,dt,input)` saa akselit `steer, pitch, yaw, roll` ja pidon `hold`. `tap` ponnistaa, `trick(p,key,side,keep)` aloittaa tempun ja `steady(p)` oikaisee. Ei piirtoa eikä selainta.
2. `#kilpa` rajaa kilpailukäytävän ja käsittelee kolmen laskijan kilpailun. `Kilpa.advance(race,input)` vie kaikkia eteenpäin samalla fysiikka-askeleella.
3. `#kuva` lukee tilan ja piirtää. Se ei muuta laskua. `jousto(p,reduced)` antaa tärähdyksen, kallistuksen ja kellon nopeuden `tempo`. Kello ei saa pysähtyä tai hypätä, koska se näyttää nykäykseltä. `valikuva()` piirtää kuvan kahden viimeisen fysiikan askeleen välistä: piirto saa kopion, ei laskua itseään.
4. `#talvipelit` hoitaa valikon, kellon, eleet ja mittarit. `simulate` hidastaa fysiikan kelloa `tempo`-arvolla, ohjaus luetaan silti joka ruudulla.

## Laskun tila piirrolle

Kenttä | Merkitys
---|---
`p.track, yaw, bank, roll, lean, slip` | Kulkusuunta, välineen suunta, rinteen sivukaltevuus, kallistus, pehmennetty ohjaus ja luisto.
`p.carve` | `load` lataus 0–1, `chain` ketju, `at, value, power` viimeisin palkinto.
`p.air` | `t / total` vaihe, `height`, `peak`, `omega` kulmanopeus, `mode` (`spin`, `free`, `fix`), `fix` oikaisun voima, `log` ja `combo`. `hop` on pieni pomppu, jossa ohjaus toimii kuin lumella: käytä `Rinne.flying(p)`.
`p.open` | Käynnissä oleva temppu: `key, side, t, len, held`. `off` tarkoittaa, että väline on irti.
`p.last` | Viimeisin alastulo: `grade, impact, peak, value, combo, skew`.
`p.crash` | `now` ja `old` ovat 14 nivelen paikat, `kit` irronnut väline, `flips` kuperkeikat, `hit` viimeisin osuma, `rest` pysähtyminen 0–1.
`p.brush, p.close, p.bump` | Oksaosuma, läheltä piti -ketju ja kumpareen isku.

## Hahmon liike

- `stance` tekee ajoasennon ja `figures` yhden avainasennon jokaiselle tempulle. `aimPose` yhdistää ne vaiheen mukaan, `poseSpring` pehmentää jousilla ja `skeleton` ratkaisee kädet ja jalat kahden luun käänteiskinematiikalla. Kädet voi sitoa välineeseen kentällä `tie`.
- `strike(u)` ajoittaa temppuasennon: lyhyt vastaliike, nopea isku asentoon hieman yli, pitkä pito, jossa asento elää, ja nopea purku. Tempun kesto ja pisteet tulevat osiosta `#rinne`.
- Käännöksessä katse ja hartiat johtavat, lantio ja jalat seuraavat, ja keho nousee kantin vaihdossa. Kelkassa roikutaan ulkona, laudalla on varvas- ja kantapuoli, suksilla sisäjalka on edessä. Käsi ei mene lumen alle (`floor`).
- Pyörähdyksessä keho käpertyy. Vastavedossa hartiat lähtevät ensin takaisin menosuuntaan ja lantio seuraa. Voima tulee kentästä `p.air.fix`.
- `limp` muuttaa kaatumisen nivelet samoiksi luiksi, joten poika on sama malli koko ajan. Lumi tarttuu takkiin osumista ja karisee hiljalleen.
- `drawKit` piirtää kelkan, laudan tai sukset kehon mukaan tai omalla radallaan, kun väline on irti.

## Kilpailun animaatiot

- Käynnistys on `Kilpa.start(index,id,seed)`. Laskijat ovat `race.racers` järjestyksessä pelaaja, Aava ja Pyry. Kunkin oma `r.p` on tavallinen `Rinne.fresh`-tila. Jokaisella on oma `valikuva()`. Piirto käyttää yhteistä kameraa ja yhtä maisemaa. Pidä `aimPose`, `poseSpring` ja `skeleton` yhteisinä kaikille, mutta säilytä hahmon jouset erikseen. `competitor` ja `raceModels` piirtävät vastustajat kevyillä vaate- ja välinemalleilla 150 metrin säteellä.
- `r.valid` sisältää viimeisen hyväksytyn rataosuuden ja sijainnin. Käytä sitä etenemään. Rullaus tai välineen paikka ei saa vaikuttaa siinä mitattuun matkaan. Maalissa `r.finish` sisältää ylitysajan sekunteina.
- Kilpailussa `p.wall` on tavallisesti `null`. Lumivallilla `side` on reunan puoli (−1 vasen, +1 oikea), `power` vaikutus 0…1 ja `heading` kulkusuunta radiaaneina. `p.track`, `p.dx` ja kamera seuraavat kaarta. Lennossa käytä paikkana `a.at(t)` ja `a.pos(t)`, missä aika alkaa irtoamisesta sekunteina. `a.side` ja `a.vz` ovat lähtöhetken nopeudet. `a.guided` jää päälle hypyn loppuun. Reuna ei nollaa `p.rotation`-kiertoa, temppua tai asentoa eikä käynnistä kierähdystä.
- Kaatuminen alkaa yhteisellä `Rinne.crash`-kutsulla. Vapaalaskussa `tumble` jatkaa pitkää kierimistä. Kilpailussa `fall` ottaa talteen nivelten lähtöasennon ja `recover` ohjaa irronneen välineen ja laskijan samaan paikkaan. Kummassakin tapauksessa `limp` saa 14 niveltä (`p.crash.now`) ja väline saa sijainnin `kit.o` ja kierron `kit.q`.
- Kilpailun `r.pick` elää 1,55–2,07 s. Vaihe on `t = p.crash.t / r.pick.duration`. Kierähdys tapahtuu välillä 0,065–0,565, paluu radan puolelle välillä 0,22–0,75, käsien kurotus välillä 0,32–0,89 ja nousu välillä 0,46–0,90. Lopuksi laskija ponnistaa 9,5 m/s vauhtiin. Jatkossa käsien otteen ja ponnistuksen voi viimeistellä näissä vaiheissa. Älä vaihda fysiikan sijaintia tai siirrä kelloa animaation mukaan.
- `r.boost` kertoo puhtaan alastulon vauhtilisän. `at` on alkuaika laskijan kellolla, `trick` kertoo temppulisästä ja `extra` on käytössä oleva lisä m/s. Vauhtimittari korostuu enintään 1,6 sekunniksi. Lumivallilla lisä hiipuu (`fading`) ja vallin ohjaamasta hypystä ei myönnetä uutta lisäystä. Seuraava irtoaminen katkaisee lisän. Pidä keskialue luettavana ja vältä lisähiukkasia muille laskijoille.

## Lumi, kamera ja maisema

- `spray` hoitaa kaarteen verhon, alastulon aurauksen, kaatumisen ja irtoamisen. `burst` on yksi pöllähdys. Lumi on peittäviä varjostettuja palloja ryppäinä: ei läpikuultavia kerroksia, jotka maalaisivat ruudun moneen kertaan. `mark` piirtää urat.
- `camera` pitää pojan kuvassa myös 30 metrin lennoissa, laajentaa kuvakulmaa vauhdissa ja kiertää kaatumisessa sivulle.
- Värit ovat valmiita ruudun värejä ilman sävykorjausta. Valo jaetaan sävyportaisiin varjostimissa. Ääriviiva on mallin takapinta hieman paisutettuna (`inkProgram`), vain lähellä. Taivas, pilvet ja tunturit maalataan kerran kuvaksi `panorama`.
- Puista on neljä tarkkuutta, maastosta laatat 16–1 024 metriin. Puuttuvat laatat lasketaan lähin ensin, kaksi ruudussa, ja menosuunta ennakoidaan. `adapt(level)` keventää tarkkuutta, puita ja pölyä yhdessä, vain alaspäin.
- Hyppyreillä ei ole merkkejä. Lumen varjostin korostaa poikkeamaa rinteen yleisestä kaltevuudesta, jotta nokka erottuu.

## Uusi temppu

Lisää nimi, pisteet ja kesto taulukkoon `moves`, ele taulukkoon `gestures`, asento taulukkoon `figures` ja näppäin taulukkoon `trickKeys`. Ohjelista ja testit lukevat samat taulukot, mutta ohjeen eleteksti kirjoitetaan funktioon `guide`.

Aja `sh kuura/testit/aja.sh`. Kuvat saa asettamalla `SHOTS` absoluuttiseen polkuun repon ulkopuolelle. [Testit ja ohjaus](README.md) · [Tila](TILA.md).
