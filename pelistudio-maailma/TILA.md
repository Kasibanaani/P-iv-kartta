# Tuuliposti

**Versio** 1.0 • 26.12.2026 • studio/maailma

**Osoite integraation jälkeen** https://kasibanaani.github.io/P-iv-kartta/pelistudio-maailma/

## Tavoite

Kajo yhdistää yhdeksän satamaa myrskyn jälkeen. Tuulihanskan ensimmäinen puuska käynnistää Lennättimen. Kahdeksan reittiä voi avata vapaassa järjestyksessä. Kolme ajoitettua kaikua kotisatamassa kutsuvat ilmavalaan. Sen jälkeen voi jatkaa tutkimista, jakaa loput kirjeet ja parantaa ratojen ennätyksiä.

## Suunnitelma ja toteutuksen tarkistuspisteet

- A • `index.html` / `engine` / `makeWorld`. 384 × 384 m, yhdeksän aluetta, 16 nopeaa meriosuutta, jalan ja laudalla. Kaikki tehtävät onnistuvat perusvarustein. Lähtökohta on Tuhkajäbä 1.5, `10c1df6577efa247dcd0c089bc3fff622ef8ac6c`.
- B • `create`. 14 pujottelukehää kahdella ajanottoradalla, kaksi sävelketjua, seitsemän saatettavaa poikasta, viisi liikkuvaa kipinää ja neljän lyhdyn pulma. Väärä sävel palauttaa säkeen alkuun. Väärään aikaan annettu puuska ei kuluta edistymistä. Ei kuolemaa eikä aikarajaa.
- C • `models` / `gfx`. Toon-muodot, Ink-varjostus, WebGL 2 ja luuranko pohjapelistä. Uudet hahmot, esineet, värit, veden liike ja lauta. 16 × 16 metrin lohkot rajaavat näkyvää esineistöä. Korkeus ja varjostin käyttävät samaa N-mittaa. Kaksi 2304² RGBA-maatekstuuria vievät yhteensä 40,5 MiB. Varjokartta 1536² tai ohjelmistopiirrossa 512². Tarkkuus laskee kuormassa automaattisesti.
- D • `ui`. Alkuneuvot, kartta, tavoitenuoli, pikamatkat avattuihin satamiin, 45 simpukkaa, yhdeksän kirjettä, neljä varustetta ja kuusi avomeren muistoa. Kaikki muistot antavat laudalle puuskakiihdytyksen. Äänet syntyvät selaimessa. Tiedot ovat paikallisia, kirjautumista ei tarvita.
- E • `testit/aja.sh` ajaa moottorin Node.js:llä ja selaimen Python Playwrightilla. `BROWSER=webkit` valitsee WebKitin, oletus on Chromium. Tarvittaessa `BROWSER_PATH` osoittaa selaimen suoritustiedostoon. Testisivu avataan osoitteen `/pelistudio-maailma/` kautta tilapäisellä paikallisella palvelimella.

## Pelaaminen

Vedä vasemmalla, tähtää oikealla ja päästä. Keskelle veto peruu, oikea napautus auttaa tähtäämään. Automaatissa kamera kääntyy sivuttaisesta matkasta, pysyy ylös ja alas kuljettaessa ja oikenee vasemman puolen täpäytyksellä. Kameranapin pito vaihtaa käsiohjaukseen. Tauolta löytyvät kamera, vauhti, herkkyys, tärähdys, ääni ja tallennus. Tietokoneella WASD, hiiri, nuolet, E, Q tai välilyönti, M ja P tai Esc.

## Tallennus

`tuuliposti:v1` sisältää asetukset ja erillisen peliolion `app=tuuliposti, ver=1`. Automaattinen tallennus tapahtumissa, tauolla, sovellusta vaihdettaessa sekä kuuden pelisekunnin välein. Peliolion vienti ja tuonti tiedostona `Tuuliposti.json` tai tekstinä. Asetukset jäävät laitteelle. Nollaus ja tuonti kysyvät vahvistuksen.

## Testaus

- Alkuperäisen 1.5:n 25 moottoritestiä läpi. Uuden pelin 19 moottorikoetta läpi. Botti käytti kulkemiseen samaa ohjaussyötettä kuin pelaaja. Se kävi kaikissa satamissa ja suoritti eri tehtävät, jatkoi kesken reittien tallennuksista, saavutti lopun ja keräsi jatkopelissä kaikki kirjeet, simpukat, muistot ja varusteet. Kokonaisaika 1 286 pelisekuntia sisältää myös radan uusinnan ja avatut pikamatkat.
- Kameran 25 säätöyhdistelmää, etelä, pysähdys, ylöspäin kulku, sivut, tähtäys ja käsiohjaus. Sävelvirhe ja uusi yritys, tallenteen tunnisteiden, rajojen ja etenemisen tarkistukset.
- Maisemaesineitä 3 469. Yhdeksän metrin näyteverkossa enintään 95 oli 20 metrin läheisyydessä. 36 000 moottoriaskelta (10 min) yhdessä pilvikoneen Node-ajossa 1,66 s ilman grafiikkaa.
- WebKitillä ja Chromiumilla avattu oikea pelikansio. Kahden sormen liike, tähtäys, peruutus ja laukaisu, näppäimistö, asetukset, tauko, nollauksen peruutus ja vahvistus, virheellisen tuonnin esto, tiedosto- ja tekstivienti sekä tuonti ja uudelleenlataus. Botin oikea tallennus tuotiin selaimeen, kolme viimeistä kaikua soitettiin nuolinäppäimellä ja voitosta jatkettiin pelaamista. Kartan painikkeiden leveys ja sivurajat tarkistettu ko’oilla 320 × 568, 390 × 664, 390 × 844, 844 × 390, 1280 × 720 ja 1440 × 900.
- WebKitin lisäkokeessa hiirellä tehty laukaus, simuloitu piilotustapahtuma → tauko sekä simuloitu WebGL-kontekstin menetystapahtuma → lataus ja jatkaminen.
- Modern Web Guidance • form-factor-adaptation, break-up-long-tasks.

## Ei tarkistettu

Oikean iPhonen ruudunpäivitys, lämpeneminen, ääni, kotinäyttötila ja kahden peukalon fyysinen tuntuma. Pilvikoneen ohjelmistopiirto oli hidas ja vaihteli paljon. WebKitissä kahdeksan ensimmäistä mitattua kuvaväliä olivat 408–1 574 ms. Chromiumissa vastaava näyte oli 7–50 ms, mutta pidemmässä ajossa esiintyi selviä viiveitä. Pelkkä moottorimittaus ei kerro piirtonopeutta. Selaimessa kokeiltiin erikseen alkua ja loppua. Koko reitti pelattiin moottorissa.

## Seuraava askel

Riippumaton laadunvarmistus ja integraatio omalta haaralta. Tarkista erityisesti pitkän merimatkan tuntuma ja lämpö oikealla iPhonella.

## Avoimet kysymykset

Ei odottavia toteutuspäätöksiä.

## Emilin kommentit
