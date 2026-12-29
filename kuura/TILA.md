# Kuura · Talvipelit

Päivitetty 29.12.2026 · Kuuravaaran kuudes versio · [Valikko](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Ohjaus ja testit](README.md) · [Animaatiot ja koodin kartta](ANIMAATIOT.md) · [Suunnitelma](SUUNNITELMA.md) · [Rinteenrakentajan ohje](MAAILMA.md)

## Tila

Kuudes versio (28.12.2026) muutti Emilin toiveesta vain ulkoasun ja liikkeen. Rinne, ohjaus, temput, niiden kestot ja pisteet ovat samat kuin viidennessä: osio `#rinne` on muuttumaton.

- **Piirrostyyli:** selvärajaiset valot ja varjot, ääriviiva hahmossa ja lähellä olevissa kohteissa, siveltimenjälki lumessa, vedetty taivas ja tunturit. Kolmiulotteisuus säilyi. Laskija on 10-vuotias poika: oranssi talvitakki, musta pipo, hiukset pipon alta.
- **Kehonkieli:** käännöksessä katse ja hartiat lähtevät ensin ja koko keho painuu kaarteeseen kaikilla välineillä. Temppuasento otetaan napakasti ja pidetään pitkään, sitten puretaan nopeasti. Alastulossa syvä jousto ja tuuletus.
- **Nykiminen:** syyt löytyivät ja poistettiin. Kello pysähtyi iskuun, fysiikan askeleet näkyivät epätasaisina hidastuksessa, piirtotarkkuus vaihteli edestakaisin, lumipöly maalasi ruudun moneen kertaan ja rinnettä laskettiin väärässä järjestyksessä. Alastulon hidastus on nyt loivempi (70 %) eikä pysähdy.

- **Rinne** 2 400 m pitkä, 1 440 m leveä, pudotusta 972 m. Kymmenen paikkaa päälinjalla: Laki, Lippa, Kumpareikko, Tykkymetsä, Rotko, Aallot, Portaat, Kelometsä, Seinä ja Järvikylä. Sivuilla Lumikuru, Harjut, Itäseinä ja Tuulilaki. Jyrkimmillään 46°, loivimmillaan 6°. Huippunopeus 150 km/h. Hyppyrien viirit ja merkit on poistettu: muodot erottuvat varjoista.
- **Esteet:** puun runko, kivi, mökki ja hissin pylväs kaatavat. Oksaosuma hidastaa ja horjuttaa.
- **Temput:** 13 asentotemppua ja 5 pyörähdystä. Nopea pyyhkäisy tai napautus on temppu, veto ja pito pyörittää. Molemmilla peukaloilla yhtä aikaa viisi omaa temppua. Kuudessa väline on irti kuskista. Eri temput ketjuttuvat ja nostavat kerrointa.
- **Hallinta ilmassa:** vastaveto, vastapyyhkäisy tai kahden peukalon napautus kääntää takaisin menosuuntaan. Vapautettu pyörähdys viedään loppuun, jos aikaa on. Pitkä vastaveto vaihtaa yhä suunnan.
- **Kaarteet:** pitkä kaarre lataa kantin (viiva nopeuden alla), puolen vaihto muuttaa latauksen vauhdiksi ja ketju pisteiksi.
- **Kaatuminen:** nivelletty keho ja irronnut väline kierivät rinnettä 40–80 metriä, poika nostaa lopuksi kätensä.
- **Kamera:** loiva hidastus ison alastulon ympärillä, tärähdys ja lumiverho. Vähennetty liike poistaa nämä.

Ennätysten ja säätöjen avaimet ovat ennallaan. Viidettä versiota vanhemmat ennätykset eivät ole vertailukelpoisia. Rinne vaatii WebGL 2:n. Lumisota, Lätkä, valikko ja manifesti ovat ennallaan.

**Rinteen jatkaminen (29.12.2026):** [MAAILMA.md](MAAILMA.md) kertoo toiselle tekoälylle mitat, värit, rajat ja esimerkin, mallikuvat ovat kansiossa [mallit](mallit). Kuvat omasta työstä: `node tyokalut/kuvaa.cjs kuura maisema`. Peli itse on ennallaan.

## Tarkistettu

- [Rinnetesti](testit/rinne.cjs): kaikki välineet maaliin (92–95 s, 15–16 lentoa, noin 40 s ilmassa, pisin lento 4,4–4,7 s ja korkein 30 m), 13 temppua ja viisi pyörähdystä kaikilla välineillä, vastaveto, 12 kaatumista, puuhun törmäys. Kello ei pysähdy eikä hyppää alastulossa, piirretty liike on tasaista eri ruutunopeuksilla eikä piirto muuta laskua. 120 satunnaista laskua: 50 maaliin, muut hylättyjä, ei jumeja.
- [Selaintesti](testit/selain.cjs), Chromium: 390 × 844, 320 × 568, 568 × 320, 844 × 390, 1280 × 720 ja 1440 × 900. Kaikki 16 peukaloelettä, eriaikaiset peukalot, pito, kuusi pyöritystä vastavetoineen, temppu pyörähdyksen aikana, rynnäkkö, ennätykset, säädöt ja suorat linkit. Poika pysyy kuvassa koko laskun kaikilla välineillä.
- Lumisota ja Lätkä avautuvat valikosta ja palaavat. Ilman WebGL:ää ne pysyvät käytettävissä.
- Kuorma edelliseen versioon verrattuna samoissa viidessä kohdassa, prosessorilla piirrettynä: ruutu 2,8–4,1 kertaa nopeampi (esim. 652 → 160 ms), kolmioita noin 300 000–440 000 aiemman 480 000–760 000 sijaan. Piirtokutsuja hieman enemmän (124–178), koska ääriviiva piirretään erikseen.
- Alastulon tasaisuus 60 Hz:n näytöllä: ruutujen välinen vaihtelu 79 % → 2 % (90. persentiili), pysähtyneitä ruutuja 58 → 0. Keskeneräistä rinnettä ei näkynyt yhdessäkään ruudussa radalla.
- Modern Web Guidance: motion, physics-based-easing ja form-factor-adaptation.

## Ei tarkistettu

- Oikea iPhone: ruudunpäivitys, lämpeneminen, peukaloiden tuntuma ja pyyhkäisyn aikaraja (0,22 s). Kevennys on mitattu vain testikoneella. Jos kuva silti hidastuu, tarkkuus laskee itsestään enintään pari kertaa. Jos siitä ei ole apua, tarkkuus palaa täyteen ja pysyy siinä.
- WebKit ja [valikko.py](testit/valikko.py): puuttuivat ympäristöstä. Valikon reitit kokeiltiin erikseen Chromiumilla.
- Tasainen kuva oikealla kellolla: testikoneessa ei ole näytönohjainta.

## Seuraavaksi

Emil kokeilee puhelimella: pyöriikö sulavasti myös alastuloissa, onko piirrostyylin aste sopiva, onko kehonkieli tarpeeksi vahvaa tai liikaa. Säädettävät luvut: `quick` osiossa `#talvipelit`, `lane` ja `top` osiossa `#rinne`, `strike` (asennon napakkuus ja pito) ja `aimPose` (kehonkieli) osiossa `#kuva`.

## Avoimet kysymykset

- Karkussa pose to posea pehmennettiin (Emil 29.12.2026). Halutaanko sama Kuuraan? Säädettävä luku on `strike` osiossa `#kuva`. Ei muutettu.
- Tekoälyn ehdotus: tuulen kohina, kantin suihke ja alastulon tömähdys ääninä. Pelissä ei ole ääntä.

## Emilin kommentit
