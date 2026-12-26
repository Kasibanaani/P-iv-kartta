# Vajoama

**Versio** 1.0 • 26.12.2026 • haara `studio/maailma`

**Osoite integraation jälkeen** https://kasibanaani.github.io/P-iv-kartta/pelistudio-maailma/

## Tavoite

Ruu tutkii uponneen kaupungin pohjasta kuuluvaa sykettä. Aktivoi ydin, käynnistä kahdeksan asemaa vapaassa järjestyksessä ja selvitä, miksi asukkaat avasivat sulut. Palaa ohjaamoon, lähetä kolme pulssia painehuipun aikana ja päätä kaupungin kohtalo. Yhdeksän arkistolevyä avaa kolmannen ratkaisun. Valinnan jälkeen maailma jää auki. Ytimellä voi vaihtaa ratkaisua.

## Suunnitelma ja toteutuksen tarkistuspisteet

- A • `index.html` / `engine` / `makeWorld`. Yhtenäinen 384 × 384 metrin allas, yhdeksän kaupunginosaa, 16 nopeaa kanavaosuutta sekä kuusi osittain sortunutta patoa. Jalan, laudalla tai pikamatkalla avattuun kohteeseen. Kaikki tehtävät onnistuvat perusvarustein.
- B • `create`, `routes`, `pipeGrid` ja `hit`. Louhoksen kolme ja Muistisuolan neljä kaivausta vaativat luotauksen ja pysähtymisen. Jääpadolla ja Ylivuodossa käännetään 3 × 3 ja 4 × 4 putkistot. Valimossa työnnetään kolme mäntää kolme pykälää oikealta puolelta. Sädekehän viisi purkausta liikkuvat. Murroksessa on kahdeksan mittauskehää ja uusittava ennätys. Kuonakentällä kytketään neljä toisiinsa vaikuttavaa varoketta. Epäonnistunutta osumaa voi yrittää uudelleen. Ei kuolemaa tai aikarajaa.
- C • `models`, `gfx` ja `ui`. Tuhkajäbä 1.5:n (`10c1df6577efa247dcd0c089bc3fff622ef8ac6c`) liike, kamera, luuranko ja sileä Toon / Ink / WebGL 2 omassa kopiossa. Oma hahmo, mallit, maamerkit, mitta-asteikot, luotain ja värimaailma. Äänet syntyvät selaimessa. Ei ulkoisia peliriippuvuuksia.
- D • Kartasta löytyvät tehtävät, paja ja arkisto. 45 malmia, yhdeksän levyä ja neljä valmistettavaa varustetta. Kuusi valinnaista sivulöytöä avaa laudalle pulssikiihdytyksen. Loppuvalinta vaikuttaa myös ohjaamon ympäristöön.
- E • `testit`. Node.js sekä Python ja Playwright tarvitaan vain testikoneella. `BROWSER=webkit` valitsee WebKitin, oletus on Chromium. `BROWSER_PATH` sallii oman selaintiedoston. Aja komennot pelihakemistosta.

## Pelaaminen

Vedä vasemmalla, tähtää oikealla ja päästä. Veto keskelle peruu, napautus oikealla auttaa tähtäämään. Kamera kääntyy sivuille kuljetun matkan mukaan. Ylös ja alas kuva pysyy vakaana. Vasen täpäytys oikaisee kuvan ja kameranapin pito vaihtaa käsiohjaukseen. Tauolla voi säätää kameraa, vauhtia, herkkyyttä, tärähdystä ja ääntä. Tietokoneella käytössä ovat WASD, hiiri, nuolet, E, Q tai välilyönti, M sekä P tai Esc.

## Tallennus

`vajoama:v1` sisältää asetukset ja pelin (`app=vajoama`, `ver=1`). Tallennus tapahtumissa, tauolla, sovellusta vaihdettaessa sekä kuuden pelisekunnin välein. Putkien asennot, paikannetut kohteet ja männän jokainen pykälä säilyvät. Keskeneräisen noston voi aloittaa uudelleen. Vienti ja tuonti tiedostolla `Vajoama.json` tai tekstillä. Asetukset jäävät laitteelle. Tuonti ja nollaus vaativat vahvistuksen. Aiemman julkaisemattoman pelin ja Tuhkajäbän tallennukset jäävät omille avaimilleen, eivätkä käy Vajoaman etenemiseksi.

## Testattu

- `sh testit/aja.sh` • 19 moottorikoetta. Kaikki 25 kameran säätöyhdistelmää, neljä keilaa, pysähdys, täpäytys ja käsiohjaus. Väärä männän suunta, virheelliset tallennukset, palautus kesken tehtävien, kaikki kolme loppua, kaikki löydöt, varusteet ja radan uusinta. Yhteensä 1 411 pelisekuntia. Alkuperäisen 1.5:n 25 moottorikoetta läpäistiin pohjaa tarkistettaessa.
- Sama komento avaa `/pelistudio-maailma/` paikallisen palvelimen kautta. WebKit ja Chromium, oikea WebGL-piirto, kaksoiskosketus, tähtäys, peruminen, vapautus, näppäimet, tauko, simuloitu sovelluksen vaihto, asetukset, nollaus, teksti- ja tiedostovarmistus, tuonti, lataus, Jääpadon putket ja lopun valinta moottoritestin tallennuksesta. Kartan painikkeiden koot ja sivurajat tarkistettu ko’oilla 320 × 568, 390 × 664, 390 × 844, 844 × 390, 1280 × 720 ja 1440 × 900.
- `python3 testit/lapipeluu.py` • WebKitin ja Chromiumin tulos 505,8 pelisekuntia kummassakin. Lähtee tyhjästä alkuruudusta, etenee asemat toiseen suuntaan kuin moottorikoe ja päätyy ensimmäiseen loppuun. Käyttää kosketustapahtumia, pelin valikkoja ja avattua pikamatkaa. Erillinen moottorikopio suunnittelee reitin. Testikello käy 50 ms askelin ja GPU-piirtokutsut ohitetaan reitin aikana. Peliin ei tuoda edistymistä eikä muuteta pelaajan sijaintia testeistä.
- `python3 testit/tyopoyta.py` • WebKit, 1280 × 720. Hiiren vapautus aktivoi ytimen. Liikkeen jälkeen katkaistiin WebGL-yhteys `WEBGL_lose_context`-laajennuksella. Peli avautui uudelleen, ja sekä sijainti että eteneminen palautuivat.

## Suorituskyky

3 685 maisemaesinettä. Aluehaku käyttää 16 × 16 metrin lohkoja. Yhdeksän metrin näyteverkossa enintään 104 esinettä 20 metrin säteellä. 36 000 askelta eli kymmenen minuuttia vei yhdessä Node-ajossa 724 ms ilman grafiikkaa. Korkeus ja varjostin käyttävät samaa N-mittaa. Kaksi 2 304² RGBA-maatekstuuria yhteensä 40,5 MiB. Kameran ulkopuoliset mallit karsitaan ennen varjopiirtoa. Kuormassa pienennetään 1 280² varjokartta 512²:een ja vähennetään paikallisvalojen peittotestejä. Hahmon geometria, muste, liike ja varjot säilyvät. Otsikon ruutu piirtyy kerran ja pysyy HUD-pinnalla myös WebKitissä.

`python3 testit/vertailu.py` • WebKit, ohjelmistopiirto pilvikoneella, näkymä 390 × 844, DPR 1. Alkupaikasta 24 ruutua, joista 16 W pohjassa. Mediaani viimeisestä 20 kuvavälistä. Viimeisessä pariajossa Tuhkajäbä 1.5 käynnistyi 14,81 sekunnissa ja mediaani oli 788 ms (390 × 844). Vajoama käynnistyi 5,13 sekunnissa ja mediaani oli 422,5 ms (195 × 422). Edeltävässä kuormitetummassa vertailussa vastaavat kuvavälit olivat 1 630 ja 519 ms. Kuorma vaihteli paljon. Eri piirtoresoluutiot kuvaavat pelien omia asetuksia, eivät saman pikselimäärän suorituskykyä.

Modern Web Guidance • form-factor-adaptation, break-up-long-tasks.

## Ei tarkistettu

Fyysinen iPhone, Mobile Safarin todellinen kuvataajuus, lämpeneminen, kotinäyttö, äänen kuuluvuus ja kahden peukalon tuntuma. Testit ajettiin tietokoneella. WebKitin ohjelmistopiirto jää hitaaksi. Julkista Pages-osoitetta ei testattu tällä versiolla.

## Seuraava askel

Riippumaton laadunvarmistus, laitekoe ja integraatio erikseen haaralta `studio/maailma`.

## Avoimet kysymykset

Ei odottavia toteutuspäätöksiä.

## Emilin kommentit
