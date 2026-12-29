# Kuura · rinteenrakentajan ohje

Tämä on ohje tekoälylle, joka jatkaa Kuuravaaraa: uusia mökkejä, hyppyjä, metsiä ja rinteen paikkoja samalla ulkonäöllä ja samoilla ominaisuuksilla. Esimerkki on kokeiltu kopiossa, rinnetesti meni läpi. **Rinnettä muutetaan vain, kun Emil pyytää.** Vain yksi rakentaja kerrallaan.

## Aloita näin

1. Lue [TILA.md](TILA.md) ja katso mallikuvat kansiosta [mallit](mallit). Hahmosta ja liikkeestä kertoo [ANIMAATIOT.md](ANIMAATIOT.md), pelaamisesta [README.md](README.md). Niitä ei toisteta tässä.
2. Hae rivit osioittain: `python3 tyokalut/kartta.py kuura`. Älä lue `index.html`:ää kokonaan. Alla viitataan osioiden nimiin.
3. Ota kuvat ennen muutosta ja sen jälkeen samasta paikasta (kohta *Katso, mitä teit*).

Lohko `#rinne` on rinne, hypyt, puut ja fysiikka. `#kuva` piirtää sen. Sama `snow(s,x)` ohjaa laskijaa ja kuvaa, joten muoto muutetaan yhdessä paikassa.

![Rinne](mallit/kuura-maisema.jpg)

## Mikä on helppoa, mikä ei

| Työ | Miten | Vaikeus |
|---|---|---|
| Mökki | rivi listaan `built` (osio *Puut ja kivet*) | helppo |
| Kota, porot, linnut | rivi listoihin osiossa *Ympäristö ruudulle* | helppo |
| Hyppy tai kumpare | rivi listaan `ramps` tai `hills` (osio *Hyppypaikat*) | helppo, mutta kokeile laskemalla |
| Metsän tiheys tai puulaji alueittain | funktiot `wood` ja `kind` | kohtalainen |
| Rinteen jyrkkyys, kourut, harjut | `grades` ja `terrain` (osio *Maasto*) | kohtalainen, muuttaa vauhtia ja pisteitä |
| Uusi paikka nimineen | muoto funktioon `terrain`, nimi funktioon `district` | kohtalainen |
| Uusi rakennus tai eläin | malli osioon *Mökit, köysirata, maali* | kohtalainen, vaatii silmää |
| Pidempi tai leveämpi rinne | `end` ja `edge` sekä samat luvut varjostimissa, maaliportissa ja laaksossa | yksi rakentaja, yksi työ. Ei ilman Emilin lupaa |

## Mitat ja suunnat

- Metrejä. `s` = matka lähdöstä alamäkeen (0…2 400), `x` = sivusuunta (−720…720), `y` ylös. Pääreitti on `x` = 0.
- Pudotus 972 m. Perusprofiili `grades` on 0–46°, hypyt ja kumpareet tulevat sen päälle.
- Paikat pääreitillä: Laki 0, Lippa 258, Kumpareikko 436, Tykkymetsä 680, Rotko 872, Aallot 1052, Portaat 1412, Kelometsä 1656, Seinä 1888, Järvikylä 2230. Rajat kulkevat vinosti sivuille mentäessä (`zone`).
- Sivuilla: Lumikuru (`gully(s)`, noin −180), Harjut (126…340), Itäseinä (yli 374), Tuulilaki (alle −370). Köysirata kulkee kohdassa `wire(s)`, noin 82…93.

## Esimerkki: mökkiryhmä ja hyppy

Aaltojen länsireunalle kolme mökkiä, kota ja hyppy:

```js
// built: [s, x, laji 5 = mökki, korkeus, törmäyssäde, kierto]
[1150,-70,5,5,3.4,.4],[1172,-84,5,5,3.4,.9],[1168,-52,5,5,3.4,-.2],
// ramps: [nokka s, keskikohta x, puolileveys, nousumatka, korkeus, pudotuksen pituus, reunan mutka]
[1210,-62,9,18,4.4],
// kotien lista funktiossa scenery: [s, x, kierto]
[1186,-74,1.4],
```

![Esimerkki](mallit/esimerkki-mokit.jpg)

- Mökkejä 2–4 ryhmässä, vähintään 14 m välein, ovi (−z) ylämäkeen eli laskijaa kohti, kierto pieni ja epätasainen.
- Pääreitin keskiosa (`lane`, yleensä 31 m kummallekin puolelle) pysyy vapaana. Mökki reunassa kehystää, keskellä se on seinä.
- Puut väistävät mökkejä, hyppyjä ja niiden alastuloa itsestään (`open`).
- Mökki kaataa laskijan, kota ei: se on vain kuvaa. Pidä kota yli 20 metrin päässä reitistä.
- **Hyppy tarvitsee alamäen.** Laskeutumisrinteen pitää jatkua vähintään 60 m eikä sen saa loiventua heti. Korkeus 3–5 m tavalliselle, 5–9 m vain jyrkänteen reunaan. Nousumatka noin neljä kertaa korkeus.
- Hyppyjä ei merkitä viireillä eikä nuolilla: nokka erottuu varjosta.

## Ulkonäkö

**Tunnelma:** kirkas pakkaspäivä tunturilla, matala aurinko, valtava avaruus. Leikkisä ja vauhdikas, ei lapsellinen. Piirretty, ei valokuva eikä kulmikas palikkapeli.

**Lumi on neljä sävyä, ei koskaan harmaata:** valo `#fefbf6`, puolivalo `#c9e2fb`, varjo `#95bbf4`, syvä varjo `#7198e2`. Muoto näkyy sävyistä, joten jokaisessa näkymässä pitää olla sekä valoa että sinistä varjoa.

| Esine | Värit |
|---|---|
| Kuusi | havu `0x2f6b6c`, lumi `0xf8fbff` |
| Tykkypuu | varjo `0x9db9dc`, lumi `0xfafcff` |
| Kivi | `0x6d7291`–`0x8b8ca3`, lumi laella |
| Kuurakoivu ja kelo | `0x8f8fb0`, `0x8c869c`–`0xb3a9b4`, kuura `0xd6e4f8` |
| Mökit | taulukko `wood`: hirsi `0xa8643c`, tumma `0x6a3f35`, lankku `0xc07b48`, ikkuna `0xffca62` |
| Köysirata | teräs `0x7387a3`, vaunu `0xe8512f` |
| Laskija | takki `0xf46a1f`, housut `0x37405f`, pipo `0x22263a` |
| Kaukainen utu | `#bedcf6`, auringon puolella `#ffe7c6` |

- Lämmin väri on harvinainen: takki, vaunut, hirsi, ikkunat. Siksi laskija erottuu. Älä tee taustaan oranssia pintaa pääreitin eteen.
- Valo tulee aina samasta suunnasta (`sun`, edestä vasemmalta). Älä lisää omia valoja.
- Lumi kuuluu jokaisen esineen päälle ja kasaantuu sen juurelle. Lumeton uusi esine näyttää liimatulta.
- Muodot pehmeitä ja paksuja, siluetti selvä. Ääriviiva vain lähellä.

**Mittakaava:** laskija 1,4 m, mökki 5 × 6 m ja harja 4 m, kuuset ja tykkypuut 3,6–13 m, koivut 3,4–6,4 m, hissin pylväs 15 m.

## Kilparadat

Kilpailu käyttää samaa koordinaatistoa kuin vapaalasku. Valitse `#kilpa`-osiosta `routes`. Taulukon järjestys on ratavalikon järjestys. Älä kierrätä radan `id`-arvoa toiselle reitille, koska ennätykset tunnistetaan sillä.

- `start` on lähdön s-koordinaatti, `x` sivusijainti ja `w` keskimääräinen puolileveys. `nodes` sisältää kaarteen päätepisteet muodossa `[s alusta, x lähtölinjasta, hyppyrin kirjain, kohta välillä 0…1]`. Kirjaimen pois jättäminen tekee tavallisen kaarteen. Oletuspaikka on 39 % edelliseltä pisteeltä.
- `jumps` määrittelee nokan pituuden, korkeuden, puolileveyden, sivun ja takarinteen pituuden metreinä. C on oikealla ja D vasemmalla. Harjanteen kaksi lisänokkaa ovat kohdissa 289 ja 871. Muuta paikkaa tai korkeutta, jos hypystä ei enää pääse kaarteen sisään millään linjalla.
- `course(index)` laskee puolen metrin välein sijainnin, leveyden, sivukallistuksen, korkeuden ja kartalta mitatun kaaripituuden. `surface` liittää radan omaan tunturiin. `Rinne.use(c)` kytkee saman pinnan fysiikkaan, kameraan ja piirtoon. `Rinne.use(null)` palauttaa avoimen rinteen. Laatat vaihtuvat samalla. Reitillä ei ole vapaalaskun törmäysesteitä.
- `guide` käyttää etäisyyttä lähimpään siniseen viivaan ja kulmaa sen paikalliseen tangenttiin. Vinosti lähestyvälle jää enemmän kääntymismatkaa. Maassa `bank` kääntää laskijaa ja jarruttaa suhteessa nopeuteen sekä vallin vaikutukseen. Ilmassa `flight` laskee kaartuvan liikkeen askelittain. Sama lentolinja määrää lasketun osumahetken, alastulokulmat ja näkyvän sijainnin. Jos lähtötila on jo viivan ulkopuolella, palataan sivuttain ennen kuin etenemä jatkuu.
- `accept` tarkistaa jokaisen ylitetyn poikkileikkauksen molemmat reunat sekä liikkeen päätepisteen. Etenemä `r.valid.meters` kasvaa vain hyväksytyllä osuudella. Suurin askel on alle 0,35 m (150 km/h, 120 Hz). Jos nostat huippunopeutta tai harvennat fysiikkaa, tarkista puolen metrin raja.
- Kilpailun siniset reunat ja maaliruudutus piirretään lumen varjostimessa. Maastolaatan normaalin neljäs tavu riittää sivuetäisyyteen. `courseEdges` sijoittaa reunakepit, hitaasti vaihtuvat opasteet ja maaliportin. Puita kevennetään etäisyyden mukaan. Mallien ja piirron budjetti koskee myös kilpailua.

Aja `node kuura/testit/kilpailu.cjs` ja `OSA=kilpailu node kuura/testit/selain.cjs`. Kokeile myös nostaa katse kauas, ohjata liian aikaisin Harjanteen sisäreunaan ja laskea uudelleen sama kohta puhtaasti. Harjanteen 213 metrin nokalla jyrkkä veto vasemmalle juuri ennen irtoamista testaa vallin vaikutusta ilmalentoon.

## Uusi malli

1. `sheet()` ja `box, quad, tri, tube` koviin osiin, `sculpt([...],ruutukoko)` pehmeisiin: `el, cap, box, ring, both, cut, bump, swing`. Origo maassa, x leveys, z syvyys.
2. `model(s,1)` = ääriviiva, `model(s)` = ei. Tee pehmeästä mallista kaksi tarkkuutta kuten `roofModel`, puista neljä kuten `three` + `distant`.
3. Piirto funktioon `scenery`: `put(malli, turn(basis([x,snow(s,x)-.1,s]),kierto))` ja etäisyysraja.
4. Jos esineeseen saa törmätä, se tulee listaan `built` omalla lajillaan, ja kaatumisen syy sekä piirto lisätään lajille. Pelkkä kuva ei pysäytä ketään.

## Kuorma

- Rajat: **enintään 200 piirtokutsua ja 480 000 kolmiota**. Nyt 122–174 ja 252 000–461 000. Raskain on Tykkymetsä: sinne ei lisätä mitään ilman, että jotain poistuu.
- Kutsuja kasvattaa jokainen erilainen malli, ei esineiden määrä.
- Lumipöly on peittäviä palloja. Ei läpikuultavia kerroksia: ne tukkivat puhelimen.
- Raja on mitattu tietokoneella, ei iPhonella.

## Katso, mitä teit

```sh
node tyokalut/kuvaa.cjs kuura maisema                          # kaikki kaksitoista paikkaa
node tyokalut/kuvaa.cjs kuura maisema rinne:1110:-60 rinne:1140:-30:-25   # s, x, katse°
node tyokalut/kuvaa.cjs kuura maisema rinne:1110:-60 --vertaa main
node tyokalut/kuvaa.cjs kuura kaarre --valine kelkka           # kelkka | lauta | sukset
node tyokalut/kuvaa.cjs kuura temppu lento
node tyokalut/kuvaa.cjs kuura kuorma
```

Kuvat menevät tilapäiskansioon, ei repoon. Tarkista: esine ei leiju, lumi on sen päällä, nokka erottuu ylhäältä tullessa, laskija erottuu taustasta.

Lopuksi `sh kuura/testit/aja.sh` ja päivitys tiedostoon `TILA.md`. Rinnetesti laskee kaikilla välineillä maaliin: jos se kaatuu uuteen esineeseen, esine on väärässä paikassa, ei testi.

![Kaarre](mallit/kuura-kaarre.jpg)

## Sudenkuopat

- **Satunnaisluvut kulkevat jonossa** (`random`, `rand`). Uusi hyppy tai mökki voi arpoa sivurinteiden hypyt ja puut uudelleen. Katso silloin kaikki kaksitoista paikkaa. Älä lisää arvontaa listojen väliin.
- Rinteen jyrkkyyden muutos muuttaa vauhtia, lentoja ja pisteitä, joten vanhat ennätykset eivät ole vertailukelpoisia. Kysy ensin Emililtä.
- Maailman rakentaja ei koske fysiikkaan (`advance`, `gear`, `airG`, `top`). Rinne sovitetaan laskuun, ei toisin päin.
- Peli ei lataa mitään: ei kuvia, ei fontteja, ei kirjastoja. Repo on julkinen: ei oikeita paikkoja, ihmisiä eikä merkkejä.
