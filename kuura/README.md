# Kuura · Talvipelit

[Avaa Kuura](https://kasibanaani.github.io/P-iv-kartta/kuura/) ja valitse **Kuuravaara**. Napauta välinettä aloittaaksesi. Vaihda lajia paluunuolesta. Samassa valikossa ovat [Lumisota](../lumisota/TILA.md) ja [Lätkä](../talvilatka/TILA.md).

## Kuuravaara

Väline | Tuntuma
---|---
[Rattikelkka](https://kasibanaani.github.io/P-iv-kartta/kuura/#rattikelkka) | Hyvä liuku ja leveä tukipinta. Kerää pitkällä suoralla paljon vauhtia.
[Lumilauta](https://kasibanaani.github.io/P-iv-kartta/kuura/#lumilauta) | Kääntyy jyrkästi, jatkaa pidempään sivuluisussa ja ponnistaa korkeimmalle samasta vauhdista.
[Minisukset](https://kasibanaani.github.io/P-iv-kartta/kuura/#minisukset) | Kantit purevat nopeasti. Lyhyet suunnanvaihdot onnistuvat ilman sauvoja.

Kaikki välineet ja temput ovat heti käytettävissä. Rinne on 1,44 km leveä. Järvikylään on 1 600 m alamäen suunnassa ja korkeuseroa keskellä noin 643 m. Maaliviiva ulottuu koko laakson poikki. Vauhti syntyy painovoimasta, ja vauhdit sekä lennot ovat tarkoituksella liioiteltuja.

Ensimmäinen hyppyri on suoraan edessä 58 metrin kohdalla. Kokeile seuraavalla laskulla vasemmalla sinivihreiden viirien Lumikurua ja loivempaa selkää sen takana. Oikealla Hissilehdon suunnassa on jyrkkä pudotus ennen Itäseinän kumpuja. Merkittyjen hyppyjen lisäksi myös luonnonkummut kantavat ilmaan.

## Pelaaminen

Toiminto | Puhelin tai hiiri | Näppäimistö
---|---|---
Ohjaa ja hae tasapainoa lumella | Vedä vasemmalla sivulle | ← → tai A D, Shift loiventaa
Katso sivulle | Aloita vaakaveto lumella oikealla puolella | J L
Ponnista | Napauta oikealla juuri ennen hyppyrin nokkaa tai kumpareen lakea | Välilyönti
Voltti | Vedä ilmassa oikealla ylös tai alas | ↑ ↓
Kierre | Vedä ilmassa oikealla sivulle | Q E
Sivusaltti | Vedä ilmassa vasemmalla sivulle | ← → tai A D
Hienosäädä keulaa | Vedä ilmassa vasemmalla ylös tai alas | W S
Kotka | Napauta oikealla ilmassa | Välilyönti
Tauko ja ohjeet | Avaa tauko, tarvittaessa kysymysmerkki | Esc tai P
Uusi lasku samalla välineellä | **Uusi lasku** tauolla tai tulosruudussa | R kesken laskun

**Lumella** lyhyt veto säilyttää vauhtia. Vapautuksen jälkeen laskija jatkaa vanhaan suuntaan, kunnes rinteen vietto kääntää kulkua. Pitkällä vedolla perä luistaa. Vauhdin hidastuessa kantti voi tarttua äkisti. Lumella alkanut kameraveto jatkuu hypyn yli. Nosta oikea peukalo ja aloita uusi veto pyöriäksesi.

**Ilmassa** pidä vetoa ja yhdistä suuntia kummallakin peukalolla. Täysi veto kiertää noin kierroksen sekunnissa. Viistovolttiin voit esimerkiksi vetää oikealla ylös ja vasemmalla sivulle. Irrotus jättää laskijan pyörimään. **Lyhyt vastaveto** pysäyttää kierron ja **pitkä vastaveto** kääntää sen toiseen suuntaan. Esimerkiksi oikealle alkaneessa kierteessä vedä vasemmalle saman peukalon aloituskohdan yli tai nosta peukalo ja tee uusi veto vasemmalle. Täydessä vauhdissa aloita pysäytys noin 20° ennen tavoitetta. Viistovoltissa pysäytä kummankin peukalon liike vastavedolla. Tarkista asento, sillä pysäytys voi jättää laskijan vinoon. Hiirellä voit yhdistää oikean puoliskon vinovedon ja näppäimet.

**Ilmamittari** näyttää korkeuden lumesta, lentoajan loppuun ja asennon eron arvioituun alastulorinteeseen. Kun pyörintä hidastuu, noudata tarvittaessa oikaisuohjetta. Pyri lukemaan **OK** ennen kosketusta. Aikapalkki vaihtuu keltaiseksi alle 0,91 sekunnissa ja oranssiksi alle 0,60 sekunnissa.

**Tasapaino** voi horjua myös sivurinteessä. Jos toinen reuna nousee, ohjaa vasemmalla peukalolla nuolen suuntaan eli kohti lumeen jäänyttä reunaa. Vapauta kun tasapaino palautuu. Vastakkainen liike pahentaa kallistusta. Kaatuminen hylkää koko laskun.

## Pisteet ja säädöt

Kotka kestää 0,56 s ja antaa 150 pistettä. Täysi kierre antaa 230, sivusaltti 300, etusaltti 320, takavoltti 340 ja viistovoltti 410 pistettä. Jokainen saman tempun toisto pienentää arvoa. Pisteet ovat perusarvo jaettuna luvulla `1 + 0,53 × aiemmat suoritukset`, pyöristettynä. Kierteen suunnat kuuluvat samaan sarjaan. Toistot nollataan uudessa laskussa.

Alastulon asentovirhe | Pisteet | Säilyvä vauhti
---|---|---
Puhdas, 0–14° | Täydet ja 50 lisäpistettä | 100 %
Hyvä, 15–34° | 78 % | 88 %
Kova, 35° ja enemmän | 32 % | 62 %

Noin 80° kokonaisvirhe tai yli 64° sivukallistus kaataa suoraan. Pienemmälläkin kallistuksella voi menettää tasapainon. Maaliin päästyä paras tulos tallentuu selaimeen välineittäin. Avaimet ovat `kuura:rattikelkka:ennatys:1`, `kuura:board:ennatys:1` ja `kuura:skis:ennatys:1`. Vanha kelkkaennätys säilyy.

**Säädöt** löytyvät valikon kysymysmerkistä ja laskun aikana tauolta. Vieritä alas pienellä näytöllä. Tauon ulkopuolelle napauttaminen jatkaa laskua. Valinnat tallentuvat heti ja koskevat kaikkia kolmea välinettä.

Säätö | Vaikutus | Oletus
---|---|---
Ohjausherkkyys | Suurempi arvo lyhentää ohjausliikettä. | 3/5
Kameran herkkyys | Sivulle katsomisen herkkyys ja kameran liikkeen nopeus. | 3/5
Suunnan seuranta | Pienin arvo säilyttää enemmän näkymää alamäkeen. Suurin seuraa kulkusuuntaa myös luistossa. | 4/5
Kameran etäisyys | Perusetäisyys 6,35–10,45 m. Vauhti ja ilmalento vievät kameraa hieman taaksepäin. | 3/5 eli 7,16 m

**Oletukset** palauttaa taulukon arvot. Kolme aiempaa säätöä tallentuvat avaimeen `kuura:rattikelkka:saadot:1` ja seuranta avaimeen `kuura:rattikelkka:seuranta:1`. Järjestelmän vähennetty liike poistaa kameran kallistuksen, jouston ja tärähdyksen sekä linssin lumiroiskeen ja vauhtiviivat.

## Kotinäyttö ja linkit

Avaa [Kuura](https://kasibanaani.github.io/P-iv-kartta/kuura/) Koti-valikon kuvakkeesta. Jos vanha valikko on yhä auki, sulje Kuura kokonaan ja avaa sama kuvake uudelleen. Ensiasennuksessa lisää Kuuran valikko Safari-selaimesta Koti-valikkoon ja valitse avaaminen verkkoappina, jos iPhone kysyy sitä. Tavallisessa välilehdessä Safari hallitsee palkkeja. Älä poista sovellusta tai tyhjennä selaintietoja päivityksen vuoksi.

Kokeile nykyisellä kuvakkeella avaamalla Kuuravaara ja valitsemalla väline, kääntämällä puhelinta laskun aikana ja palaamalla nuolesta. Avaa sitten Lumisota ja Lätkä samasta valikosta ja palaa kummastakin nuolesta. Jos selaimen osoitepalkki ilmestyy, tarkista näkyikö se jo käynnistyksessä vai vasta tietyn lajinvaihdon kohdalla. iOS:n tilapalkki ja kotinäytön osoitin voivat näkyä myös verkkoapissa.

- Valikko on `../kuura/`. Se avautuu ilman parametreja. Suorat laskulinkit ovat `#rattikelkka`, `#lumilauta` ja `#minisukset`.
- [Lumisota](https://kasibanaani.github.io/P-iv-kartta/kuura/#lumisota) ja [Lätkä](https://kasibanaani.github.io/P-iv-kartta/kuura/#talvilatka) pysyvät Kuuran sovellusalueella. Pelin nuoli palauttaa samaan valikkoon. Myös vanhat suorat osoitteet `../lumisota/` ja `../talvilatka/` toimivat. Pelien välillä ei siirry pelitilaa.
- Manifestin tunniste, sovellusalue ja aloitusosoite osoittavat edelleen samaan `kuura/`-hakemistoon. Verkkoapissa lajin vaihto korvaa nykyisen osoitteen loppuosan. Paluu sulkee kehyksen ja palauttaa valikon samassa dokumentissa. Tavallisessa selaimessa myös selaushistorian taakse- ja eteenpäin-painikkeet toimivat.
- Lajilinkit ovat suoraan valikossa. Kuuravaara käyttää WebGL:ää ja Lumisota WebGL 2:ta. Lätkä piirtää Canvas 2D:llä. Jos rinne ei käynnisty, muut valinnat pysyvät käytettävissä.

## Kehitys

Yksi `index.html` lajia kohti, [asennusmanifesti](manifest.webmanifest), paikalliset sovelluskuvakkeet, WebGL ja Canvas 2D pintakuvioille. Mallit, värit, hahmo ja maisema syntyvät tämän hakemiston koodista. Peli ei tarvitse käännöstä, ulkoisia kirjastoja, ladattavia kuvia tai ääntä. Kehityspalvelimen voi käynnistää repon juuressa komennolla `python3 -m http.server 8000`. Avaa `http://localhost:8000/kuura/`.

- `rinne` vastaa fysiikasta, tempuista ja pisteistä. `kuva` piirtää rinteen, hahmon, hiukkaset ja kameran. `talvipelit` liittää valikon, kellon, syötteen ja mittarit yhteen.
- `snow(s,x)` on yhteinen pinta simulaatiolle ja lähimaastolle. `terrain(s,x)` sisältää suuret muodot. `s` kasvaa laaksoon, `x` itään. Lähiverkon ruutu on 1, 2 tai 4 metriä etäisyyden mukaan. Kaukokuva käyttää 16 metrin ruudukkoa.
- Mittaa canvasin CSS-koko juuri ennen piirtoa. Molemmat projektiokertoimet johdetaan samasta kuvasuhteesta. Piirtotarkkuus sopeutuu laitteen pikselitiheyteen ja piirtonopeuteen. Pelialue torjuu selainzoomauksen. Valikoiden suurennus ja tauon sisäinen vieritys säilyvät.
- [Tila](TILA.md) ja [animaatioiden jatkotyö](ANIMAATIOT.md) kuvaavat rajat ja tarkistukset.

## Testit

Tarvitaan Node.js, Playwright ja sen Chromium tai WebKit. Yhteistesti käyttää Pythonin Playwrightia. Testikomentojen lähtöpaikka on repon juuri.

```sh
sh kuura/testit/aja.sh
STRESS=1 node kuura/testit/rinne.cjs
WEBKIT=1 sh kuura/testit/aja.sh
LIVE=1 node kuura/testit/selain.cjs
KUURA_URL=https://kasibanaani.github.io/P-iv-kartta/kuura/ node kuura/testit/selain.cjs
python3 kuura/testit/valikko.py
python3 kuura/testit/valikko.py --webkit --profiili
python3 kuura/testit/valikko.py --live
```

`CHROMIUM` ja Pythonin `CHROMIUM_BIN` voivat osoittaa paikalliseen selaimeen. `SHOTS` on valinnainen kuvien tiedostopolun alku, käytä absoluuttista polkua repon ulkopuolelle. [Yhteistesti](testit/valikko.py) avaa kaikki kolme lajia ja tarkistaa paluut myös julkaistulta sivustolta valinnalla `--live`.

Valinta `--profiili` avaa saman väliaikaisen levyprofiilin kahdesti, simuloi `navigator.standalone`-tilan ja tarkistaa asetukset ja molemmat paluut. Yhdistä tarvittaessa `--live`- ja `--webkit`-valintoihin. Testi käyttää erillistä profiilia pelaajan tietojen suojaamiseksi.

Rinnetesti vertaa kaikkia välineitä, kuutta ajolinjaa, eri jyrkkyyksiä, luistoa, ponnistuksen ajoitusta, pyörintää kolmella akselilla, vapautusta ja vastavetoa saman alkuvedon jälkeen, pelastusta ja kaatumista. `STRESS=1` laajentaa 12 ennalta määrättyä laskua 120 laskuun. Selaintesti laskee kaikilla välineillä maaliin, uusii ja lukee tulokset uudelleenladatusta valikosta. Se mittaa piirtäjän käyttämän kulman ja etäisyyden, kameran liikkeen ja vähennetyn liikkeen. Kesken saman laskun testi vaihtaa näyttökokoa, projisoi oikean kelkkamallin ja vertailuympyrän CSS-pikseleihin ja tarkistaa mittasuhteet. Selainkoe avaa pelin normaalisti, lukee laskun tilaa, ohjaa kelloa ja jättää osan väliruutujen piirtokutsuista väliin. Se ei aseta pisteitä, sijaintia tai nopeutta. Chromiumissa kaksi kosketusta kulkee selaimen CDP-syötteen kautta, WebKitissä PointerEvent-tapahtumina. `LIVE=1` pelaa oikealla ruutukellolla maaliviivan yli ja aloittaa uuden laskun. Julkisella osoitteella testi vertaa myös sivun tavut paikalliseen tiedostoon.
