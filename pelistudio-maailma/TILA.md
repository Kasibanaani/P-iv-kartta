# Vajoama

**Versio** 1.1 • 26.12.2026 • haara `studio/maailma`

**Osoite integraation jälkeen** https://kasibanaani.github.io/P-iv-kartta/pelistudio-maailma/

## Tavoite

Ruu tutkii uponneen kaupungin pohjasta kuuluvaa sykettä. Aktivoi ydin, käynnistä kahdeksan asemaa vapaassa järjestyksessä ja selvitä, miksi asukkaat avasivat sulut. Palaa ohjaamoon, lähetä kolme pulssia painehuipun aikana ja päätä kaupungin kohtalo. Yhdeksän arkistolevyä avaa kolmannen ratkaisun. Valinnan jälkeen maailma jää auki. Ytimellä voi vaihtaa ratkaisua.

## Suunnitelma ja toteutuksen tarkistuspisteet

- A • `index.html` / `engine` / `makeWorld`. Yhtenäinen 384 × 384 metrin allas, yhdeksän kaupunginosaa, 16 nopeaa kanavaosuutta sekä kuusi osittain sortunutta patoa. Jalan, laudalla tai pikamatkalla avattuun kohteeseen. Kaikki tehtävät onnistuvat perusvarustein.
- B • `create`, `routes`, `pipeGrid` ja `hit`. Louhoksen kolme ja Muistisuolan neljä kaivausta vaativat luotauksen ja pysähtymisen. Jääpadolla ja Ylivuodossa käännetään 3 × 3 ja 4 × 4 putkistot. Valimossa työnnetään kolme mäntää kolme pykälää oikealta puolelta. Sädekehän viisi purkausta liikkuvat. Murroksessa on kahdeksan mittauskehää ja uusittava ennätys. Kuonakentällä kytketään neljä toisiinsa vaikuttavaa varoketta. Epäonnistunutta osumaa voi yrittää uudelleen. Ei kuolemaa tai aikarajaa.
- C • `models`, `gfx` ja `ui`. Tuhkajäbä 1.5:n (`10c1df6577efa247dcd0c089bc3fff622ef8ac6c`) liike, kamera, luuranko ja sileä Toon / Ink / WebGL 2 omassa kopiossa. Oma hahmo, mallit, maamerkit, mitta-asteikot, luotain ja värimaailma. Äänet syntyvät selaimessa. Ei ulkoisia peliriippuvuuksia.
- D • Kartasta löytyvät tehtävät, paja ja arkisto. 45 malmia, yhdeksän levyä ja neljä valmistettavaa varustetta. Kuusi valinnaista sivulöytöä avaa laudalle pulssikiihdytyksen. Loppuvalinta vaikuttaa myös ohjaamon ympäristöön.
- E • `testit`. Node.js sekä Python ja Playwright tarvitaan vain testikoneella. `BROWSER=webkit` valitsee WebKitin, oletus on Chromium. `BROWSER_PATH` sallii oman selaintiedoston. Aja komennot pelihakemistosta.
- F • `basins`, `marks`, `survey` ja `pressure` määrittävät seitsemän syvännettä, 28 avovesikohdetta, vaihtuvat reitit ja venttiilien lähtötilat. Neljän merkin luotaus avaa alueen kenttämuistiinpanon. Kaikki 28 avaavat yhteisen päätöstekstin.
- G • `soundDepth`, `advance`, `adjust` ja `warp` hoitavat sivutyöt. Molemmat ovat vapaaehtoisia heti ytimen avauduttua ja toistuvat myös lopun jälkeen.
- H–I • `depths`, `sector`, `valves` ja `draw`. Kartan Retket-välilehti, alueet, painemittarit, ruudun etäisyyslukema ja luotauksen merkit vedessä. Piilokaikua etsitään lähietäisyydellä mittarilla. Retket käyttävät nykyisiä sileitä malleja ja näkymän rajausta.

## Syvänteet

**Kaikulinja** vaatii kaksi näytettä ja kolmannen piilokaiun. Luotaa viiden metrin päästä. Kun nuoli sammuu, etsi pienenevää lukemaa ja lähetä pulssi kolmen metrin päästä. Palkkio on kaksi malmia. Halutessasi voit käyttää kaksi malmia yhden retken tarkennukseen, joka näyttää piilokaiun ja kasvattaa kantamaa. Ensimmäiset 168 tutkimusreittiä ovat eri järjestyksiä. Myös piilokaiun suunta vaihtuu.

**Vuotovahti** vaatii kahden venttiilin korjaamista eri alueilla. Pulssi luukun vieressä avaa painepaneelin. Siirrä painetta seuraavalle mittarille, kunnes kaikki kolme näyttävät nollaa. Vihje tulee viiden säädön jälkeen. Kaksi korjausta tuottaa kolme malmia. Ensimmäisissä 168 korjaustyössä on 84 erilaista järjestettyä kohdeparia. Mittareissa on 15 erilaista lähtötilaa.

**Poijut** maksavat seitsemän malmia per alue. Luotaa vähintään yksi merkki, ankkuroi poiju alueen valikosta ja siirry jatkossa suoraan alueella luotaamiisi kohteisiin. Kaikki seitsemän poijua ja neljä perusvarustetta saa kentän 45 malmilla ja levyistä irtoavalla 18 malmilla ilman toistotehtäviä. Uusista töistä saa lisää malmia.

## Pelaaminen

Vedä vasemmalla, tähtää oikealla ja päästä. Veto keskelle peruu, napautus oikealla auttaa tähtäämään. Kamera kääntyy sivuille kuljetun matkan mukaan. Ylös ja alas kuva pysyy vakaana. Vasen täpäytys oikaisee kuvan ja kameranapin pito vaihtaa käsiohjaukseen. Tauolla voi säätää kameraa, vauhtia, herkkyyttä, tärähdystä ja ääntä. Tietokoneella käytössä ovat WASD, hiiri, nuolet, E, Q tai välilyönti, M sekä P tai Esc.

## Tallennus

`vajoama:v1` sisältää asetukset ja pelin (`app=vajoama`, `ver=1`). Tallennus tapahtumissa, tauolla, sovellusta vaihdettaessa sekä kuuden pelisekunnin välein. Putkien asennot, paikannetut kohteet ja männän jokainen pykälä säilyvät. Keskeneräisen noston voi aloittaa uudelleen. Vienti ja tuonti tiedostolla `Vajoama.json` tai tekstillä. Asetukset jäävät laitteelle. Tuonti ja nollaus vaativat vahvistuksen. Aiemman julkaisemattoman pelin ja Tuhkajäbän tallennukset jäävät omille avaimilleen, eivätkä käy Vajoaman etenemiseksi.

1.1 lukee aiemmat Vajoaman 1.0-tallennukset. QA:n 27476d9-version kolmannen lopun tallennus avattiin ja kaikki vanhat kentät vastasivat alkuperäistä. Uusi `deep`-osa sisältää löytyneet merkit, poijut, molempien retkityyppien vaiheet, painepaneelin asennot ja tarkennukseen käytetyt hankinnat. Sijainti ja eteneminen tarkistetaan ennen tallennusavaimen korvaamista. Ajastimet ja laskurit on rajattu. Vanhan keskeytetyn ratauusinnan lyhyt aika korvataan aiemmalla ennätyksellä.

## QA-korjaukset 26.12.2026

1. Uusi kosketus saa järjestysnumeron ja nollaa vanhan liikkeen, vaikka tunniste käytettäisiin uudelleen samassa ruudussa. Vertailussa 27476d9 liikkui annetulla syötteellä 4,30 m ja kääntyi 1,18 rad. 1.1 pysyi paikallaan.
2. Varokkeiden tila vaatii saavutettavan määrän painalluksia. Kilpailun vaihe, aikojen rajat, reitin vähimmäisaika ja ennätys tarkistetaan yhdessä. Myös retkien talous ja eteneminen tarkistetaan. Epäonnistunut tarkistus säilyttää edellisen tallennuksen.
3. Oikean peukalon vapautus käyttää lopullisia koordinaatteja. Palautus keskelle peruu myös silloin, kun viimeinen liike ei tullut erikseen.
4. Ikkunan tarkennuksen menetys avaa tauon ja katkaisee peliajan sekä kilpailukellon.

## Testattu

- `sh testit/aja.sh` • 25 moottorikoetta, 25 kameran säätöparia, kaikki kolme loppua, 28 uutta luotausta, kaikki poijut, 168 reitin tarkistus ja neljä kierrosta molempia töitä. Väärät tallenteet hylättiin. Kesken tehtävän tallennettu peli jatkui. Yhteensä 1 805 simuloitua pelisekuntia.
- Sama komento avaa `/pelistudio-maailma/` paikallisen palvelimen kautta. WebKit ja Chromium, oikea WebGL-piirto, kaksoiskosketus, tähtäys, peruminen, vapautus, näppäimet, tauko, simuloitu sovelluksen vaihto, asetukset, nollaus, teksti- ja tiedostovarmistus, tuonti, lataus, Jääpadon putket ja lopun valinta moottoritestin tallennuksesta. Kartan painikkeiden koot ja sivurajat tarkistettu ko’oilla 320 × 568, 390 × 664, 390 × 844, 844 × 390, 1280 × 720 ja 1440 × 900. Painepaneelin tila tuotiin tiedostosta, yhtä mittaria muutettiin ja pulma ratkaistiin sivun latauksen jälkeen. Testissä pakotettu tallennustarkistuksen virhe säilytti viimeisen toimivan kopion.
- `python3 testit/lapipeluu.py` • WebKit ja Chromium, molemmissa voitto 508,6 s ja koko reitti 739,6 s testikellon mukaan. Tyhjästä ensimmäiseen loppuun ja sen jälkeen kaksi Kaikulinjaa, kaksi Vuotovahtia, poijun rakentaminen ja pikamatka. Mukana myös nopea uusintakosketus, palautus keskelle vasta vapautuksessa ja tarkennuksen menetys mittauksen aikana. Testikello käy 50 ms askelin. Botti käyttää kosketustapahtumia ja valikoita. Erillinen moottorikopio suunnittelee reitin. GPU-piirtokutsut ohitetaan ajon ajaksi.
- `python3 testit/kosketus.py` • Chromiumin selaintason kaksoiskosketus 390 × 844. Uusintakosketus ennen seuraavaa piirtoa. Sijainti ja kulma pysyivät alkuvedon jälkeen paikallaan.
- `python3 testit/tyopoyta.py` • WebKit, 1280 × 720. Hiiren vapautus aktivoi ytimen. Liikkeen jälkeen katkaistiin WebGL-yhteys `WEBGL_lose_context`-laajennuksella. Peli avautui uudelleen, ja sekä sijainti että eteneminen palautuivat.

## Suorituskyky

3 685 maisemaesinettä ja 28 erikseen piirrettävää luotauspaikkaa. Aluehaku käyttää 16 × 16 metrin lohkoja. Yhdeksän metrin näyteverkossa enintään 104 esinettä 20 metrin säteellä. 36 000 askelta eli kymmenen minuuttia vei yhdessä Node-ajossa 1 867 ms ilman grafiikkaa. Korkeus ja varjostin käyttävät samaa N-mittaa. Kaksi 2 304² RGBA-maatekstuuria yhteensä 40,5 MiB. Kameran ulkopuoliset mallit karsitaan ennen varjopiirtoa. Kuormassa pienennetään 1 280² varjokartta 512²:een ja vähennetään paikallisvalojen peittotestejä. Hahmon geometria, muste, liike ja varjot säilyvät. Otsikon ruutu piirtyy kerran ja pysyy HUD-pinnalla myös WebKitissä.

`python3 testit/vertailu.py pelistudio-maailma` • WebKit, 390 × 844, DPR 1. Aloitus 4,71 s ja viimeisten 20 kuvavälin mediaani 174,5 ms 24 ruudun otoksesta (piirtopinta 195 × 422). Pilvikoneen ohjelmistopiirto vaihtelee kuorman mukaan.

Modern Web Guidance • form-factor-adaptation, break-up-long-tasks.

## Ei tarkistettu

Fyysinen iPhone, Mobile Safarin todellinen kuvataajuus, lämpeneminen, kotinäyttö, äänen kuuluvuus ja kahden peukalon tuntuma. Testit ajettiin tietokoneella. WebKitin ohjelmistopiirto jää hitaaksi. Julkista Pages-osoitetta ei testattu tällä versiolla.

## Seuraava askel

Riippumaton laadunvarmistus, laitekoe ja integraatio erikseen haaralta `studio/maailma`.

## Avoimet kysymykset

Ei odottavia toteutuspäätöksiä.

## Emilin kommentit
