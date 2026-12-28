# Lumisota

Päivitetty 28.12.2026 · Ensimmäinen pelattava versio · [Talvipelien suunnitelma](../kuura/SUUNNITELMA.md)

## Tilanne

Yksi peli tiedostossa [index.html](index.html). Kuuran valikon `#lumisota` avaa pelin Kuuran ikkunaan. Turvarajat tulevat Kuuralta tai suoraan laitteelta. Takaisin pääsee alusta, kentän nuolesta, tauolta ja tuloksesta linkillä `../kuura/`. Peli käynnistyy myös suoraan omasta hakemistosta. Ensiversion työhaara on `peli/lumisota-v1`. Kuuran yhteisessä versiossa otsikko jättää tilaa paluulle myös lyhyessä 320 × 480 -pystynäkymässä.

Sinä ja yksi kaveri pelaatte kahta punaista pipoa vastaan. Keltainen nuoli osoittaa sinut. Jokainen pallon osuma vastapuoleen tuo pisteen. Lumivallit pysäyttävät pallot. Osuman jälkeen takki pysyy lumisena 1,15 sekuntia, jolloin uutta pistettä samasta pelaajasta ei saa. Juoksua voi jatkaa koko ajan. Ensimmäinen seitsemään ehtinyt voittaa. Muuten minuutin kohdalla johtava joukkue voittaa tai tulee tasapeli. **Uusi peli** aloittaa suoraan uuden kierroksen.

Lautturin nykyisestä `laituri11/`-versiosta katsottiin kameran seuranta, peukalotuntuma ja pelinäkymän rakenne. Kenttä, hahmot ja piirto ovat Lumisodan omia. Ei musiikkia, verkkolatauksia, ulkoisia kirjastoja, tallennusta eikä muutoksia muihin peleihin tai Holviin. WebGL 2 tarvitaan peliin. Jos piirtoa ei saa käyntiin, valikkoon pääsee yhä takaisin.

## Kokeile

- Paina **Pelaa**. Aika ja muut pelaajat odottavat ensimmäistä liikettä tai heittoa. Tauko ja selaimesta poistuminen pysäyttävät kierroksen.
- Vedä vasemmalla. Pieni liike kääntää, pidempi juoksuttaa. Peukalon lähtökohta kulkee mukana. Näpäytä vasenta puolta oikaistaksesi kameran. **A** seuraa sivulle juostessa. **M** pitää suunnan.
- Napauta oikealla pikaheittoa varten tai vedä suunta, katso pistekaarta ja irrota. Vedon palautus lähtöön peruu heiton. Pikaheitto suosii katseen suunnalla olevaa näkyvää vastustajaa. Osumasta nousee joukkueen värinen +1. Huutomerkki kertoo valmistautuvasta heittäjästä.
- Tietokoneella WASD liikuttaa. Osoita ja napsauta tai vedä hiirellä. Välilyönti tai E heittää nopeasti. Nuolinäppäimet heittävät ruudun suuntiin. Q oikaisee, C vaihtaa kameraa, Esc avaa ja sulkee tauon.

## Animaatiot ja jatkotyö

Lue [repon ohje](../AGENTS.md). Hae lohkot komennolla `python3 tyokalut/kartta.py lumisota`. Aloita samasta heitosta paikallaan ja juoksussa. Ensimmäinen viimeistely on sovittaa heittokäsi ja tukijalka irrotushetkeen. Tarkista myös vasemmalle juostessa oikealle heittäminen.

| Lohko | Mitä voi vaihtaa |
| --- | --- |
| `#animation` | `pose(p,t)` palauttaa askelrytmin, valmistelun, saaton, osumareaktion, nousun, kierron ja kallistuksen. `person(draw,p,t,show)` piirtää pelaajan. `kits[id]` määrittää asun värit. `flying(draw,b)` piirtää pallon ja vanan. `intro(draw,t)` on valikon asetelma. |
| `#world-models` | `snowTexture()` tekee lumen pinnan. `buildWorld(draw)` tekee kiinteät mallit, lumilinnat ja taustan. Käytä vallien mitoissa `Snow.walls`-tietoja. |
| `#gfx` | `draw.shape(type,x,y,z,w,h,d,color,yaw,mat,tilt)` ottaa keskipisteen ja puolimitat. Muotoja ovat `puff`, `small`, `box`, `cylinder` ja `fir`. `draw.limb(a,b,r,color,type,mat)` yhdistää kaksi [x,y,z]-pistettä. `viewAt(...).point(x,y,z)` antaa näyttöpisteen. |
| `#ui` | `models` kokoaa kuvan, `events` tekee jäljet ja lumipölyn, `mark` näyttää havainnot ja pisteet, `snowfall` hiutaleet. Vähennetty liike rauhoittaa lumisateen, alkuvalikon ja pölyn. |

`#engine` omistaa säännöt, 1/60 s peliaskeleen, törmäykset, kameran ja pisteet. Piirto lukee tilaa. Käytä pelissä aikaa `g.t` sekunteina ja valikossa aikaa `worldTime`. Vältä animaation omaa ajastinta, jotta tauko pysäyttää myös saatot ja jäljet.

- `mode` on `menu`, `play`, `pause`, `end` tai `error`. `guide` näyttää ohjeet, `started` erottaa ensimmäisen syötteen odotuksen. `g.players[0]` on oma hahmo, 1 kaveri, 2 ja 3 vastapuoli. `team` on 0 tai 1.
- Vaakataso on x,z ja korkeus y metreissä. Kulma 0 osoittaa suuntaan −z, positiivinen kiertää kohti +x. `p.a` on ylävartalon suunta, `dir` liike- tai katsesuunta, `vx,vz` nopeuskomponentit, `pace` vauhti ja `walk` kävelyn vaihe radiaaneina. `aim` on heittokulma vedossa tai `null`.
- `wind` laskee kohti nollaa, omalla hahmolla 0,105 sekunnista ja muilla 0,34 sekunnista. `launch` irrottaa pallon ja nollaa `cast`-ajan. Saatto kestää nyt 0,33 s. `cd` on aika seuraavaan heittoon ja `coat` lumisen takin jäljellä oleva aika. Arvot voivat esiintyä yhtä aikaa.
- `g.events` sisältää tapahtumat `step`, `throw`, `point` ja `poof`. Käytä niitä nykyisessä `events()`-käsittelijässä ennen jonon tyhjennystä. `g.balls` sisältää pallojen paikat, vauhdit, iän, lentoajan, heittäjän ja joukkueen. Animaation vaihto ei saa siirtää osuman tai irrotuksen ajankohtaa.

## Tarkistus

Aja repon juuresta `sh lumisota/testit/aja.sh`. Node ja Playwrightin Chromium sekä WebKit tarvitaan selainkokeeseen. `CHROMIUM_BIN` voi osoittaa paikalliseen selaimeen. Pelkän moottorin saa valinnalla `--peli`. `BROWSER=webkit` rajaa selaimen ja `WIDTH=390` leveyden. `LAUNCH_URL` voi osoittaa julkaistuun hakemisto-osoitteeseen.

- Moottorissa tarkistettu liike, kameran suunta, vallit, suojajakso, heiton ajoitus, pisteet, tasapeli ja 36 simuloitua kierrosta.
- Chromium ja WebKit läpäisivät hakemisto-osoitteesta käynnistetyt kokeet koossa 320 × 568, 390 × 844, 568 × 320, 844 × 390, 1280 × 720 ja 1440 × 900. Ohjeet, kameran vaihto, ajan eteneminen, tauko, asennon vaihto ja toisen sovelluksen tallennusavaimen säilyminen tarkistettiin. Chromiumissa kokeiltiin myös kahta kosketusta ja peruutusta. WebKitissä 568 × 320 pelattiin loppuun ja aloitettiin uusinta.
- Paikallisen Kuuran kehitysvalikosta avaus, heitto ja suora paluu onnistuvat WebKitissä koossa 390 × 844, 844 × 390 ja 1280 × 720.
- Selainohjeena käytettiin Modern Web Guidancen `drag`-ohjetta.

**Ei tarkistettu** oikeaa iPhonea, peukalotuntumaa laitteella, kotinäytön kirjanmerkkiä tai saareketta.

[Yhteistesti](../kuura/testit/valikko.py) tarkistaa Kuuran valikon, oman pallon lennon ja paluun. **Seuraava askel** on kierros oikealla puhelimella kummassakin asennossa.

**Avoin kysymys** on, miltä pikaheiton suunta-apu ja kierroksen pituus tuntuvat oikeilla peukaloilla.

## Emilin kommentit
