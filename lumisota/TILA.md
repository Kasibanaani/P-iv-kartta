# Lumisota

Päivitetty 28.12.2026 · Kivitori ja ympäröivä kaupunginosa · [Talvipelien suunnitelma](../kuura/SUUNNITELMA.md)

## Tilanne

Yksi peli tiedostossa [index.html](index.html). Kuuran valikon `#lumisota` avaa pelin Kuuran ikkunaan. Takaisin pääsee alusta, kentän nuolesta, tauolta ja tuloksesta linkillä `../kuura/`. Peli käynnistyy myös suoraan omasta hakemistosta. Ensiversion työhaara on `peli/lumisota-v1`. Kuuran yhteisessä versiossa otsikko jättää tilaa paluulle myös lyhyessä 320 × 480 -pystynäkymässä.

Haarassa `peli/lumisota-ilme` on uusi aloituskuva ja pelimaailma. Lautturin (`laituri11/`) tapaan kamera katsoo yläviistosta. Kiveys, kadut, talot, varjot ja lumipöly ympäröivät talvivaatteisiin pukeutuneita pelaajia. Maailma, piirto ja asut ovat Lumisodan omia. Kuura voi välittää turvareunat muuttujilla `--kuura-top`, `--kuura-right`, `--kuura-bottom` ja `--kuura-left`. Yhteinen navigointi kuuluu Kuuralle.

**Pelaa** aloittaa minuutin kierroksen. Sinä ja yksi kaveri pelaatte kahta punaista vastaan. Keltainen nuoli osoittaa sinut. Osuma vastapuoleen tuo pisteen. Esteet pysäyttävät pallot. Takki pysyy lumisena 1,15 sekuntia. Silloin sama pelaaja voi juosta, mutta hänestä ei saa uutta pistettä. Seitsemän pistettä tai johto ajan päättyessä tuo voiton. Myös tasapeli on mahdollinen. **Uusi peli** aloittaa uuden kierroksen.

**Vapaa** avaa saman 78 × 64 metrin kaupunginosan ilman aika- tai pisterajaa. Muut pelaajat pysyvät Kivitorin tuntumassa. Voit osallistua peliin tai juosta Puistokadulle, patsaan ohi, Koivupuistoon, kioskille ja rantaan. Kauempana pienkartan keltainen rengas ohjaa takaisin. Ei tehtäviä eikä sisätiloja.

Peli tarvitsee WebGL 2:n. Piirtovirheestä pääsee takaisin valikkoon. Ei musiikkia, ulkoisia kirjastoja, verkkolatauksia tai yhteyttä Holviin.

## Kokeile

- Peliohjeet avautuvat kysymysmerkistä ja tauolta. Aika ja muut pelaajat odottavat ensimmäistä liikettä tai heittoa. Tauko ja selaimesta poistuminen pysäyttävät pelin.
- Vedä vasemmalla. Peukalon lähtökohta kulkee mukana. Napautus kääntää kameran kulkusuuntaan. Kamerapainike vaihtaa tilaa. **A** seuraa kuljettua matkaa sivulle. Lyhyt veto kääntää vain hahmoa. **M** pitää suunnan. Lyhyt veto kävelyttää ja pitkä juoksuttaa.
- Napauta oikealla pikaheittoa varten tai vedä suunta, katso pistekaarta ja irrota. Palautus lähtöön peruu heiton. Pikaheitto suosii katseen suunnalla olevaa näkyvää vastustajaa. Osumasta nousee +1. Huutomerkki kertoo heittoon valmistautuvasta pelaajasta.
- Tietokoneella WASD liikuttaa. Osoita ja napsauta tai vedä hiirellä. Välilyönti tai E heittää nopeasti. Nuolet heittävät ruudun suuntiin. Q oikaisee kameran, C vaihtaa kameraa, Esc avaa tai sulkee tauon.

## Tauko → Ohjaus

| Säätö | Arvot ja oletus |
| --- | --- |
| Kamera ja kartta | Automaatti (A) tai käsin (M), kartta pieni, suuri tai pois. Oletuksena A ja pieni kartta. |
| Kuvakulma ja suurennus | 45–90°, oletus 62°. Suurennus 9–18, näytöllä 64–129 %. Oletus 14 eli 100 %. |
| Käännön nopeus ja herkkyys | Viisi askelta, oletus 3. Automaattikamerassa nopeus vaikuttaa kiertovauhtiin ja herkkyys siihen, kuinka sivulle pitää juosta ennen kääntymistä. |
| Ohjausherkkyys | Viisi askelta, oletus 3. Suurempi arvo lyhentää peukalon liikettä. Säteet ovat 67, 54, 44, 36 ja 29 CSS-pikseliä. |
| Liikealue vasemmalla | 35–65 % leveydestä, oletus 50 %. Loppu on heittokättä varten. Alue määräytyy kosketuksen alussa. |

Vain asetukset säilyvät selaimen avaimessa `lumisota:ohjaus:1`. Vieraat arvot ohitetaan. **Palauta oletukset** palauttaa yllä olevat arvot. Jos selain estää tallennuksen, asetukset toimivat istunnon ajan. Kierros ei tallennu.

## Animaatiot ja jatkotyö

Lue [repon ohje](../AGENTS.md). Hae lohkot komennolla `python3 tyokalut/kartta.py lumisota`. Aloita samasta heitosta paikallaan ja juoksussa. Ensimmäinen viimeistely on sovittaa heittokäsi ja tukijalka irrotushetkeen. Tarkista myös vasemmalle juostessa oikealle heittäminen.

| Lohko | Mitä voi vaihtaa |
| --- | --- |
| `#animation` | `pose(p,t)` palauttaa askelrytmin, valmistelun, saaton, osumareaktion, nousun, kierron ja kallistuksen. `person(draw,p,t,show)` piirtää pelaajan. `kits[id]` määrittää asun värit. `flying(draw,b)` piirtää pallon ja vanan. `intro(draw,t)` on valikon asetelma. |
| `#world-models` | `snowTexture()` tekee lumen pinnan. `buildWorld(draw)` tekee kiinteät mallit, rakennukset, puut ja kinokset. Käytä esteiden mitoissa `Snow.walls`-tietoja. |
| `#gfx` | `draw.shape(type,x,y,z,w,h,d,color,yaw,mat,tilt)` ottaa keskipisteen ja puolimitat. Muotoja ovat `puff`, `small`, `box`, `cylinder`, `coat`, `sleeve` ja `drift`. Pintatyyppi 0 on peruspinta, 1 maa, 2 valaiseva, 3 kangas ja 4 ympäristö. `draw.limb(a,b,r,color,type,mat)` yhdistää kaksi [x,y,z]-pistettä. `viewAt(...).point(x,y,z)` antaa näyttöpisteen. |
| `#ui` | `models` kokoaa kuvan, `events` tekee jäljet ja lumipölyn, `mark` näyttää havainnot ja pisteet, `snowfall` hiutaleet. Vähennetty liike rauhoittaa lumisateen, alkuvalikon ja pölyn. |

`#engine` omistaa säännöt, 1/60 s peliaskeleen, törmäykset, kameran ja pisteet. Piirto lukee tilaa. Käytä pelissä aikaa `g.t` sekunteina ja valikossa aikaa `worldTime`. Vältä animaation omaa ajastinta, jotta tauko pysäyttää myös saatot ja jäljet.

- `mode` on `menu`, `play`, `pause`, `end` tai `error`. `guide` on `false`, `true` (ohjeet) tai `'settings'`. `g.free` kertoo vapaan tilan. `started` erottaa ensimmäisen syötteen odotuksen. `g.players[0]` on oma hahmo, 1 kaveri, 2 ja 3 vastapuoli. `team` on 0 tai 1.
- Vaakataso on x,z ja korkeus y metreissä. Kulma 0 osoittaa suuntaan −z, positiivinen kiertää kohti +x. `p.a` on ylävartalon suunta, `dir` liike- tai katsesuunta, `vx,vz` nopeuskomponentit, `pace` vauhti ja `walk` kävelyn vaihe radiaaneina. `aim` on heittokulma vedossa tai `null`.
- `wind` laskee kohti nollaa, omalla hahmolla 0,105 sekunnista ja muilla 0,34 sekunnista. `launch` irrottaa pallon ja nollaa `cast`-ajan. Saatto kestää 0,34 s. `cd` on aika seuraavaan heittoon ja `coat` lumisen takin jäljellä oleva aika. Arvot voivat esiintyä yhtä aikaa.
- `g.events` sisältää tapahtumat `step`, `throw`, `point` ja `poof`. Käytä niitä nykyisessä `events()`-käsittelijässä ennen jonon tyhjennystä. `g.balls` sisältää pallojen paikat, vauhdit, iän, lentoajan, heittäjän ja joukkueen. Animaation vaihto ei saa siirtää osuman tai irrotuksen ajankohtaa.

## Tarkistus

Aja repon juuresta `sh lumisota/testit/aja.sh`. Node ja Playwrightin Chromium sekä WebKit tarvitaan selainkokeeseen. `CHROMIUM_BIN` voi osoittaa paikalliseen selaimeen. Pelkän moottorin saa valinnalla `--peli`. `BROWSER=webkit` rajaa selaimen ja `WIDTH=390` leveyden. `LAUNCH_URL` voi osoittaa julkaistuun hakemisto-osoitteeseen.

- Moottorikokeet kattavat 36 ottelua, heiton ja osuman ajoituksen, liike- ja kameratilat sekä vapaan pelin. Molemmilta reunoilta palataan torille. Esteiden välit ja hahmopiirron lukukäyttö tarkistetaan.
- Tarkistetut selainkoot ovat 320 × 568, 390 × 844, 568 × 320, 844 × 390, 1280 × 720 ja 1440 × 900. Lisäksi kokeiltiin lyhyttä 320 × 480 -näkymää. Kokeissa ovat mukana ohjeet, tauko, asennon vaihto, asetusten tallennus, palautus ja muiden avainten säilyminen. Chromiumissa kokeiltiin kahden sormen ohjausta, peruutusta, peukaloalueen siirtoa, kävelyn herkkyyttä ja kameran oikaisua. WebKitissä pelattiin loppuun ja aloitettiin uusinta.
- Kuuran paikallinen kehitysvalikko → Lumisota → oma heitto → paluu samaan Kuuran ikkunaan testattiin WebKitissä pystyssä ja vaa’assa sekä tietokoneen koossa. Kuuran oma [yhteistesti](../kuura/testit/valikko.py) tarkistaa myös muut lajit.
- Vanha Lumisota, Lautturi ja uusi ilme vertailtiin ruutukaappauksista. Selainohjeina olivat Modern Web Guidancen `drag` ja `visual-effects`.

**Ei tarkistettu** oikeaa iPhonea, kotinäytön kuvakkeesta käynnistystä, saareketta, laitteen suorituskykyä tai pelituntumaa aidon puhelimen kahdella peukalolla. Testit ajettiin tietokoneen selaimissa.

**Seuraavaksi** kokeile Koti-valikon Kuura-kuvakkeesta sekä ottelua että Vapaa-tilaa. Tarkista paluu ja kameran säilyminen samalla kuvakkeella. Claude voi jatkaa animaatioista yllä kuvatun rajapinnan kautta.

**Avoin kysymys** on, miltä kameran vauhti ja peukaloalueiden oletukset tuntuvat oikealla puhelimella.

## Emilin kommentit
