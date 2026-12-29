# Karku · maailmanrakentajan ohje

Tämä on ohje tekoälylle, joka jatkaa laaksoa: uusia kyliä, teitä, taloja ja metsiä samalla ulkonäöllä ja samoilla ominaisuuksilla. Esimerkit on kokeiltu oikeasti ja ne ovat mukana testeissä. **Maailmaa kasvatetaan vain, kun Emil pyytää.** Ilme, liike ja se, mitä ei tehdä: [PERUSOHJE.md](PERUSOHJE.md).

## Aloita näin

1. Lue [TILA.md](TILA.md) ja katso mallikuvat kansiosta [mallit](mallit). Uuden pitää näyttää siltä, että se on ollut kuvissa alusta asti.
2. Koodi on kansiossa `osat/`, ja `python3 karku/kokoa.py` kokoaa siitä `index.html`:n. Sitä ei muokata käsin. Alla viitataan osioiden nimiin: `grep -rn "Pellot ja metsä" karku/osat` löytää paikan.
3. Ota kuvat ennen muutosta ja sen jälkeen samasta paikasta (kohta *Katso, mitä teit*).

`osat/ydin/maa.js` on maailma ilman piirtoa: sama tieto ohjaa törmäyksiä ja kuvaa kaikissa ajoissa. `osat/ydin/peli.js` on säännöt, `osat/ydin/kuva/` piirto ja `osat/ajat/<aika>/` ajan ulkonäkö. Mitä tässä lukee väreistä ja malleista, koskee nykyaikaa.

![Laakso](mallit/karku-maisema.jpg)

## Mikä on helppoa, mikä ei

| Työ | Miten | Vaikeus |
|---|---|---|
| Kylä olemassa olevan tien varteen | yksi rivi taulukkoon `hamlets` | helppo |
| Uusi tie | yksi rivi taulukkoon `roads` | helppo, metsä arpoutuu tien pohjoispuolella uudelleen |
| Yksittäinen talo, romu, tynnyri, hyppyri | rivi vastaavaan listaan osiossa *Rakennukset ja tavarat* | helppo |
| Pelto, metsän tiheys, joen linja, maaston muoto | luvut osioissa *Pellot ja metsä*, *Käyrät*, *Laakso* | kohtalainen |
| Uusi talotyyppi tai ajoneuvo | malli + mitat + törmäyslaatikko, samat luvut | kohtalainen, vaatii silmää |
| Uusi hahmo tai eläin | malli, asennot, kevennetty versio | vaikea |
| Maailma ruudukon reunojen yli tai paloiksi | maasto, varjot, kartta, törmäykset ja metsä kerralla | yksi rakentaja, yksi työ. Ei aloiteta ilman Emilin lupaa |

## Mitat ja suunnat

- Metrejä. `x` itään, `z` pohjoiseen, `y` ylös. Suunta 0 = pohjoinen, kasvaa itään päin.
- Ruudukko: x −640…640, z −830…930, 2 metrin välein. Siinä ovat tiet, metsä, joki, varjot ja törmäykset, joten rakenna vain sen sisään.
- Ruudukon ulkopuolella maa on silti oikeaa: korkeus tulee kaavasta (`land`), siellä voi ajaa ja vuorille pääsee. Siellä ei ole puita, teitä eikä vettä. Maasto piirretään horisonttiin asti joka suuntaan, ja laatat seuraavat kameraa (`roots`, isoin laatta 8 km). Taivaalle ei ole maalattu vuoria: kaikki, mikä näkyy, on olemassa.
- `s` = metrejä tien alusta, `side` 1 = oikea puoli kulkusuuntaan, −1 = vasen, `off` = metrejä keskiviivasta. `place(tie,s,side,off)` antaa paikan ja suunnan, jossa talon etuseinä katsoo tielle.
- Tiet: 0 Solatie (2 862 m, alku etelässä), 1 Rantatie (584), 2 Peltotie (750), 3 Metsäpolku (857).
- Tärkeät kohdat Solatiellä: alku 66, kylä 975–1198, huoltoasema 1141, silta 1316, serpentiini 1500–2600, sola 2775.

![Kartta](mallit/karku-kartta.jpg)

## Uusi kylä: yksi rivi

Osio *Lisätyt kylät*, taulukko `hamlets`:

```js
// [nimi, tie, alku s, loppu s, talojen väli m, talotyypit vuorotellen]
const hamlets=[['Rantakylä',1,300,430,24,['talo','talo','vaja','talo','kauppa']]];
```

Tästä syntyy itsestään: talot molemmin puolin tietä, värit vuorotellen, törmäykset, varjot, katulyhdyt, muutama zombi ja nimi kartalle. Talo jää pois, jos paikka on liian jyrkkä, vedessä, toisen talon päällä tai tien päällä. Edessä olevat puut poistuvat. Kylä tehdään viimeisenä eikä se käytä satunnaislukuja, joten **mikään muu maailmassa ei siirry**.

![Esimerkkikylä](mallit/esimerkki-rantakyla.jpg)

- Talojen väli 22–28 m. Leveä talo (`kerros`, `lato`) vaatii vähintään 28 m.
- Pidä kylät eri näköisinä: valitse 3–5 tyyppiä ja oma painotus. Maatila: `talo, lato, talo, vaja`. Ranta: `talo, vaja, talo, kauppa`. Isompi taajama: `kerros, kauppa, talo, kerros, talo`.
- Kylä kuuluu näkymään: ranta, notko, pellon reuna tai tienhaara. Ei rivitalomattoa keskelle tyhjää.
- Laatoitettu jalkakäytävä tulee vain pääkylään (`town`, 112 m).
- Kirkko, torni, siilot ja huoltoasema ovat maamerkkejä: enintään yksi kutakin kylää kohti, omana `build(...)`-rivinään.

## Uusi tie: yksi rivi

Osio *Tiet*, rivi taulukon `roads` loppuun:

```js
{name:'Etelätie',kind:0,w:3.2,pts:[[-196,-694],[-222,-632],[-196,-560],[-120,-524],[-30,-530],[76,-562]]}
```

- `kind` 0 = asfaltti, 2 = sorapolku. `w` on puolikas leveys: asfaltti 3,2–3,7, polku 1,9.
- Pisteitä 50–100 metrin välein, tie kaartuu niiden kautta. Ensimmäinen ja viimeinen piste ovat Solatien pisteitä, tai alku on tiellä `from:<numero>`. Tie ei saa päättyä tyhjään.
- Maasto leikkautuu, luiskat, reunapaalut, kaiteet, viivat ja kartta syntyvät itsestään.
- Jyrkkyys enintään 0,36 (polulla 0,75). Testi hylkää jyrkemmän. Loivenna kiertämällä, ei nostamalla rajaa.
- Älä vaihda vanhojen teiden järjestystä: taulukon numero on tien tunnus. Lisää aina loppuun.
- Uusi silta ei synny itsestään. Vie tie joen viereen, ei yli.
- Lisävalinnat: `waves:1` tekee aallot (Peltotie), `bumps:[[s,korkeus],…]` töyssyt, `ford:[x,z]` kahlaamon.
- Uusi tie muuttaa metsän arvontaa pohjoiseen päin: puut vaihtavat paikkaa, mutta tiheys ja ilme säilyvät. Katso mallipaikat uudelleen.
- Zombit: lisää rivi `on(tie,s,säde,määrä,juoksijoiden osuus)` funktion `populate` loppuun (osio *Uusi peli*). Ryhmä on 3–8 ja väli 100–130 m.

## Romut, tynnyrit ja hyppyrit

- `wreck(tie,s,sivu,kierto,'auto'|'bussi'|'rekka',väri)`. Ohi pitää mahtua: testi vaatii 1,5 metrin raon.
- Palava tynnyri: lista `fires`. Se on samalla lyhty. Pimeässä vain neljä lähintä valoa vaikuttaa.
- Hyppyri: `[tie,s,sivu,puolileveys,pituus,korkeus,…]`. Korkeus 2–3 m, pituus noin kolme kertaa korkeus, ja 40 m vapaata laskeutumista.
- Nämä listat ovat ennen metsää. Jos uuden esineen tieltä jää puu pois, sen pohjoispuolinen metsä arpoutuu uudelleen. Se ei haittaa, mutta katso mallipaikat.

## Ulkonäkö

**Tunnelma:** myöhäissyksyn ilta vuorilaaksossa. Kaunis ja lämmin maisema, josta ihmiset ovat lähteneet kiireellä. Uhka tulee hiljaisuudesta, savusta ja hämärästä, ei pääkalloista. Piirretty, ei valokuva eikä kulmikas palikkapeli.

**Valo:** aurinko on matalalla luoteessa solan takana. Kaikki muuttuu illasta (0) hämärään (0,5) ja yöhön (1) yhdessä paikassa (osio *Valo ja kellonaika*). **Älä tee omia yövärejä**: valitse iltaruskon väri ja anna pelin sävyttää se.

![Valo](mallit/karku-valo.jpg)

**Kolme sävyä joka pinnalla:** valo, puolivalo ja varjo selvin rajoin. Varjo ei ole musta vaan sinivioletti.

| Pinta | Valossa | Varjossa |
|---|---|---|
| Vihreä ruoho | `#a8a34d` | `#374f54` |
| Kuiva ruoho | `#e3b454` | `#495459` |
| Metsänpohja | `#997841` | `#2a3c46` |
| Vilja | `#ffcc66` | `#585458` |
| Sora ja tienpiennar | `#e6bc86` | `#545563` |
| Asfaltti | `#958080`–`#b0948b` | `#3e415b` |
| Kallio | `#b3786b`–`#fab38a` | `#3c4062`–`#545475` |

| Esine | Värit |
|---|---|
| Kuusi | `0x24504d` alla, `0x3f6f52`, latva `0x93a052` |
| Koivu | `0xc9742f`, `0xe9a93c`, `0xf6cb5c`, runko `0xe9e1da` |
| Talojen seinät | sarja A 13–16: `0xb5483a` punamulta, `0xd8b36a` keltainen, `0x7f9a94` harmaanvihreä, `0xd9cbb4` kerma |
| Rakennusosat | taulukko `wall`: kivijalka `0x8a8390`, katto `0x54465a`/`0x6b5563`, listat `0xf2ead8`, ikkuna `0x3c4c6c`, valaistu ikkuna `0xffca62` |
| Tehosteet | punainen `0xb23c30`, teräs `0x9aa3ae`, sillan ruoste `0x9c4a3c` |
| Turva | vihertävä `0x7fe7c8` **vain** solassa |

Uusi väri sekoitetaan näistä. Ei puhtaita päävärejä, ei harmaata, joka ei taita siniseen tai violettiin. Tarkka harmaa (r=g=b) ei ole väri vaan merkki: malli värjätään silloin värisarjasta (`dyes`). Hehkuvat värit luetellaan joukossa `glows`.

**Muodot:** vähän kolmioita, mutta selvä siluetti. Paksut listat, reilut räystäät, hieman liioitellut mittasuhteet. Yksi hallittu epätäydellisyys taloa kohti: laudoitettu ikkuna, puuttuva levy, vino kyltti. Ääriviiva piirretään vain lähellä (alle noin 60 m), joten kaukana muodon pitää erottua värillä. Ei oikeita merkkejä, nimiä eikä kylttitekstejä.

![Talot](mallit/karku-talot.jpg)

**Mittakaava:** jäbä 1,7 m, zombi 1,6–1,9 m (kumarassa vähemmän), ovi 2,2–2,4 m, kerroksen korkeus 3,1 m, kuusi 6–17 m, koivu 4,6–11,5 m, lyhtypylväs 5,8 m, sähkötolppa 8 m.

## Uusi talotyyppi

1. `sizes` (osio *Rakennukset ja tavarat*): `[puolikas leveys, puolikas syvyys, korkeus]`. Tämä on törmäys ja varjo.
2. Malli tiedostoon `osat/ajat/nyky/talot.js` samalla nimellä. Muut ajat lainaavat sen, kunnes niillä on oma. Samat `w`, `d`, `h` kuin `sizes`-rivillä: muuten seinään törmää ilmassa tai sen läpi kävelee. Origo maassa keskellä, etuseinä +z.
3. Kivijalka jatkuu vähintään 1,4 m maan alle, koska talo seisoo rinteessä korkeimman nurkkansa mukaan.
4. Rakennuspalikat: `s.box`, `s.quad`, `s.tri`, `s.tube`, `gable` (harjakatto), `windowOn` (ikkuna: 0 pimeä, 1 valaistu, 2 laudoitettu), `face(k,w,d)` (seinä 0 etu, 1 oikea, 2 taka, 3 vasen). Seinän väri `wall.base` = värisarja, `wall.white` = aina kerma.
5. `model(s,1)` = ääriviiva, `model(s)` = ei. Kauas syntyy kevennetty versio itsestään (`plainSheet` jättää ohuet osat pois).
6. Kaksi muunnelmaa (`[0,1].map`) riittää: värit tuovat loput.

Pyöreät ja orgaaniset asiat tehdään `sculpt([...],ruutukoko)`-muotoilulla osista `el, cap, box, ring, both, cut, bump, swing`. Ruutukoko ratkaisee painon: hahmo 0,02, auto 0,085, puu 0,03 kertaa korkeus. Tee aina myös karkeampi versio kauemmas (`three` puille, `[lähi,kauko]` muille).

## Liike

- **Jäbä: pose to pose kahdella kolmanneksella.** Selvät avainasennot, mutta väli pehmenee. Mailan pyyhkäisy on terävä (1–2 ruutua), ennakko ja palautus pehmeitä. Kädet kulkevat vastakkaisen jalan tahdissa.
- **Zombit valuvat ja laahaavat:** ei pose to posea. Epätasaista, painavaa, toinen käsi jäljessä. Kädet nousevat silti selvästi ennen iskua, koska siitä pelaaja tietää väistää.
- **Keho lentää aina samalla askeleella** (`tumble`), myös hidastuksessa. Zombi ei nouse taivaalle.
- Kaikki paikat hahmon omassa kehyksessä: x oikealle, y ylös, z eteen.

![Juoksu](mallit/karku-juoksu.jpg)
![Zombi](mallit/karku-zombi.jpg)

## Kuorma

- Rajat raskaimmassa kuvassa (kaukaisin kamera, 34 zombia): **enintään 310 piirtokutsua ja 560 000 kolmiota** tiellä, metsäpolulla 580 000. Nyt enintään noin 290 kutsua ja 532 000 tiellä, 556 000 metsäpolulla, joten väljyyttä on vähän.
- Kutsuja kasvattaa jokainen **erilainen** malli ruudulla, ei talojen määrä. Käytä samoja malleja uudelleen ja vaihda väri.
- Kolmioita syövät eniten lähipuut ja lauma. Tiheä metsä heti ison kylän vieressä on kallein yhdistelmä.
- Tarkkuus lasketaan etäisyydestä, jossa on mukana kameran korkeus. Ylhäältä katsottuna ruoho, puut ja zombit kevenevät itsestään.
- Puun tarkin malli liukuu karkeampaan (`towards`), joten karkeassa mallissa on oltava samat osat. Ohut runko katoaa ruudukkoon: lisää se putkena (`stem`), kuten koivussa.
- Vuoren taakse jäävä maastolaatta jätetään piirtämättä (`behind`). Sitä ei tarvitse ajatella, kun lisää taloja tai teitä.
- Maailmaa katsotaan nyt myös ylhäältä: talon katto ja pihan takaosa näkyvät. Yli 100 metrin torni tai masto olisi lentäjälle este, ja törmäys tulee samasta laatikosta kuin maassa.
- Piilota kaukaa: jokaisella kiinteällä esineellä on `far` (pikkutavara 330–520 m, talot 1 400 m).
- Raja on mitattu tietokoneella. Oikea iPhone voi olla eri mieltä, ja Emilin sana ratkaisee.

## Katso, mitä teit

```sh
node tyokalut/kuvaa.cjs karku maisema tie:1:285 tie:1:365:4:55   # tie:s[:sivu m][:käännös°]
node tyokalut/kuvaa.cjs karku maisema tie:0:560 --vertaa origin/main    # vanha ylhäällä, uusi alla
node tyokalut/kuvaa.cjs karku maisema tie:1:285 --valo 1         # yöllä
node tyokalut/kuvaa.cjs karku kartta
node tyokalut/kuvaa.cjs karku lento korkeus:50 korkeus:95        # ilmasta; myös auki, kaarto, kierre, silmukka, lasku
node tyokalut/kuvaa.cjs karku kuorma tie:1:285 tie:1:365
```

Kuvat menevät tilapäiskansioon, ei repoon. Katso ne oikeasti, ennen kuin väität mitään. Uudesta kylästä vähintään: tulo molemmista suunnista, sivulta, yöllä ja kartalta.

Tarkista kuvista: talo ei leiju eikä uppoa, ovi katsoo tielle, mikään ei seiso tiellä, puu ei kasva katon läpi, seinän väri ei toistu kolmesti peräkkäin, vuoret näkyvät talojen välistä.

Lopuksi `sh karku/testit/aja.sh` ja päivitys tiedostoon `TILA.md`.

## Sudenkuopat

- **Satunnaisluvut kulkevat jonossa.** Yksikin uusi `random()` tai `rand()` ennen metsää muuttaa kaiken sen jälkeisen. Käytä lisäyksissä kaavaa, esimerkiksi `sin(n*2.3)`, tai lisää loppuun. Malleissa käytä omaa siementä: `arpa(siemen,()=>…)`.
- Kuva ja törmäys ovat eri paikoissa koodia. Jos siirrät toista, siirrä toinen.
- `box` ja `build` kysyvät maan korkeuden heti. Älä muuta korkeutta niiden jälkeen.
- Pääkylän ympärillä 132 metriä on puutonta (`town`). Siksi sinne ei synny metsää.
- Peli ei lataa mitään: ei kuvia, ei fontteja, ei kirjastoja. Kaikki syntyy koodista.
- Käynnistys kestää, koska puut muotoillaan silloin. Jokainen `sculpt` pidentää sitä, ja ruutukoon puolittaminen moninkertaistaa ajan.
- Repo on julkinen: ei oikeita paikkoja, ihmisiä eikä merkkejä.

## Kun Emil joskus pyytää isompaa maailmaa

Nyt koko ruudukko, varjokuva ja metsä lasketaan käynnistyksessä. Se ei veny kymmeneen kilometriin. Pelkkä maaston muoto on jo loputon (versio 6). Silloin tarvitaan kerralla: palat, jotka syntyvät ajettaessa siemenluvusta ja paikasta (ei jonosta), tärkeät paikat käsin määrättyinä, varjokuva ja kartta paloittain, törmäyshaku paloittain ja zombit lähelle. Tämä on yhden rakentajan yksi työ. Kylät ja tiet voi suunnitella sitä ennen `hamlets`- ja `roads`-riveinä: muoto kelpaa myös paloille.
