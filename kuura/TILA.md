# Kuura · Talvipelit

Päivitetty 29.12.2026 · Kuuravaaran kilpailun lumivallit · [Valikko](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Ohjaus ja testit](README.md) · [Animaatiot ja koodin kartta](ANIMAATIOT.md) · [Suunnitelma](SUUNNITELMA.md) · [Rinteenrakentajan ohje](MAAILMA.md)

## Tila

Kuuravaaran [kilpailussa](https://kasibanaani.github.io/P-iv-kartta/kuura/#kilpailu) radan reuna ohjaa takaisin ja hidastaa hieman. Lentolinja kaartuu pehmeästi ja temppu jatkuu. Pelkkä reunaan osuminen ei kaada. Vapaalasku on edelleen oletus.

- **Kilpailu** alkaa kolmen sekunnin lähtölaskennalla. Aava ja Pyry käyttävät pelaajalta jääviä välineitä. Kaikilla on sama fysiikka ja säännöt. Vastustajat ennakoivat alastuloja, tekevät temppuja ja voivat kaatua. Laskijat voivat ohittaa toisensa samasta kohdasta.
- **Viisi rataa** ovat Tunturitie, Tykkypolku, Lumikuru, Harjanne ja Itäseinä. Pituus 1 394–2 607 m, jokaisella 8–12 hyppyriä. [Reittien tiedot](README.md#kilpailu) ja [ratojen muokkaus](MAAILMA.md#kilparadat).
- **Sijoitus** perustuu järjestyksessä hyväksyttyihin rataosuuksiin. Reunat tarkistetaan myös ilmassa. Maalissa ratkaisee viivan ylitysaika. Aika tallentuu erikseen joka rata- ja välineparille. Vanhoihin pisteisiin ei kirjoiteta kilpailusta.
- **Puhdas alastulo** antaa hetkeksi enintään noin 5 km/h lisää, onnistuneen tempun kanssa noin 10 km/h. Vallin ohjaamasta hypystä saa temppupisteet mutta ei vauhtilisää. Reunassa myös aiempi vauhtilisä hiipuu.
- **Kaatuminen** esimerkiksi huonossa alastulossa katkaisee vauhtilisän. Laskija kierähtää, hakee välineen vierestään ja palaa 1,55–2,07 sekunnissa viimeiseen hyväksyttyyn kohtaan. Kello käy koko ajan.

## Vapaalasku ja yhteinen toteutus

- **Piirrostyyli:** selvärajaiset valot ja varjot, ääriviiva hahmossa ja lähellä olevissa kohteissa, siveltimenjälki lumessa, vedetty taivas ja tunturit. Kolmiulotteisuus säilyi. Laskija on 10-vuotias poika: oranssi talvitakki, musta pipo, hiukset pipon alta.
- **Kehonkieli:** käännöksessä katse ja hartiat lähtevät ensin ja koko keho painuu kaarteeseen kaikilla välineillä. Temppuasento otetaan napakasti ja pidetään pitkään, sitten puretaan nopeasti. Alastulossa syvä jousto ja tuuletus.
- **Nykiminen:** syyt löytyivät ja poistettiin. Kello pysähtyi iskuun, fysiikan askeleet näkyivät epätasaisina hidastuksessa, piirtotarkkuus vaihteli edestakaisin, lumipöly maalasi ruudun moneen kertaan ja rinnettä laskettiin väärässä järjestyksessä. Alastulon hidastus on nyt loivempi (70 %) eikä pysähdy.

- **Rinne** 2 400 m pitkä, 1 440 m leveä, pudotusta 972 m. Kymmenen paikkaa päälinjalla: Laki, Lippa, Kumpareikko, Tykkymetsä, Rotko, Aallot, Portaat, Kelometsä, Seinä ja Järvikylä. Sivuilla Lumikuru, Harjut, Itäseinä ja Tuulilaki. Jyrkimmillään 46°, loivimmillaan 6°. Huippunopeus 150 km/h. Hyppyrien viirit ja merkit on poistettu: muodot erottuvat varjoista.
- **Vapaalaskun esteet:** puun runko, kivi, mökki ja hissin pylväs kaatavat. Oksaosuma hidastaa ja horjuttaa.
- **Temput:** 13 asentotemppua ja 5 pyörähdystä. Nopea pyyhkäisy tai napautus on temppu, veto ja pito pyörittää. Molemmilla peukaloilla yhtä aikaa viisi omaa temppua. Kuudessa väline on irti kuskista. Eri temput ketjuttuvat ja nostavat kerrointa.
- **Hallinta ilmassa:** vastaveto, vastapyyhkäisy tai kahden peukalon napautus kääntää takaisin menosuuntaan. Vapautettu pyörähdys viedään loppuun, jos aikaa on. Pitkä vastaveto vaihtaa yhä suunnan.
- **Kaarteet:** pitkä kaarre lataa kantin (viiva nopeuden alla), puolen vaihto muuttaa latauksen vauhdiksi ja ketju pisteiksi.
- **Vapaalaskun kaatuminen:** nivelletty keho ja irronnut väline kierivät rinnettä 40–80 metriä, poika nostaa lopuksi kätensä.
- **Kamera:** loiva hidastus ison alastulon ympärillä, tärähdys ja lumiverho. Vähennetty liike poistaa nämä.

Vapaalaskun ennätysavaimet ja yhteiset säädöt säilyvät. Kilpailulla on omat aika-avaimet. Rinne vaatii WebGL 2:n. Lumisota, Lätkä, lajien välinen siirtyminen ja manifesti ovat ennallaan.

## Kilpailun tarkistukset

- [Kilpailutesti](testit/kilpailu.cjs) ajoi 15 yhdistelmää ja 45 maaliintuloa. Kaikki sijat toteutuivat. Aava ja Pyry tekivät 167 temppua. Jokaisella välineellä ja molemmilla boteilla erikseen aiheutettu väärä alastulo johti kaatumiseen ja paluuseen samasta kohdasta 1,56 sekunnissa. Pitkä sladi kaatoi kolmella välineellä samalla hetkellä keskellä ja reunalla.
- Myös kaikki 15 ohjaamatonta laskua pääsivät perille, 5,88–14,27 s ohjattua hitaammin. Hyväksyttyjä osuuksia ei jäänyt välistä. Harjanteen sisäkaarteen leikkaus hävisi puhtaalle linjalle 0,15–0,18 s.
- Harjanteen hypyssä 126–129 km/h ja 54–59° poikittain valli ohjasi 0,78 s. Voltti onnistui pisteineen, myöhäinen pyöritys johti kaatumiseen. Tunturitien maavalli hidasti 6–7 km/h.
- [Selaintesti](testit/kilpaselain.cjs) lähti valikosta Chromiumilla ja WebKitillä. Kosketusohjaus, pysty ja vaaka, tauko, voitto, uusinta, lumivalli, sivuttaishyppy 125 km/h, väärä alastulo ja paluu vapaalaskuun toimivat. Kaikki kolme maaliaikaa täsmäsivät erilliseen syötetoistoon sadasosalleen.
- Vapaalaskun `sh kuura/testit/aja.sh` läpäisi Chromiumilla fysiikan, kaatumiset, eleet, näppäimistön, ennätykset ja kameran tarkistukset. Vertailussa edelliseen kilpailujulkaisuun 7 289 pelitilaa täsmäsi 15 vapaalaskussa, myös kaatumisten jälkeen.
- Lähtökuva samalla kameralla ja radalla. Kolme laskijaa käytti 153 piirtokutsua ja 224 543 kolmiota. Yhdellä näkyvällä laskijalla luvut olivat 142 ja 222 455. Mittaus tehtiin ohjelmistopiirrolla, joten sen perusteella ei voi arvioida iPhonen ruutunopeutta.
- Modern Web Guidance · `physics-based-easing`. Lentolinja lasketaan 120 Hz:n välein ja väliarvot interpoloidaan samalla käyrällä myös alastulokohtaa etsittäessä.

## Vapaalaskun vertailukohta kuudennesta versiosta

- [Rinnetesti](testit/rinne.cjs): kaikki välineet maaliin (92–95 s, 15–16 lentoa, noin 40 s ilmassa, pisin lento 4,4–4,7 s ja korkein 30 m), 13 temppua ja viisi pyörähdystä kaikilla välineillä, vastaveto, 12 kaatumista, puuhun törmäys. Kello ei pysähdy eikä hyppää alastulossa, piirretty liike on tasaista eri ruutunopeuksilla eikä piirto muuta laskua. 120 satunnaista laskua: 50 maaliin, muut hylättyjä, ei jumeja.
- [Selaintesti](testit/selain.cjs), Chromium: 390 × 844, 320 × 568, 568 × 320, 844 × 390, 1280 × 720 ja 1440 × 900. Kaikki 16 peukaloelettä, eriaikaiset peukalot, pito, kuusi pyöritystä vastavetoineen, temppu pyörähdyksen aikana, rynnäkkö, ennätykset, säädöt ja suorat linkit. Poika pysyy kuvassa koko laskun kaikilla välineillä.
- Lumisota ja Lätkä avautuvat valikosta ja palaavat. Ilman WebGL:ää ne pysyvät käytettävissä.
- Kuorma edelliseen versioon verrattuna samoissa viidessä kohdassa, prosessorilla piirrettynä: ruutu 2,8–4,1 kertaa nopeampi (esim. 652 → 160 ms), kolmioita noin 300 000–440 000 aiemman 480 000–760 000 sijaan. Piirtokutsuja hieman enemmän (124–178), koska ääriviiva piirretään erikseen.
- Alastulon tasaisuus 60 Hz:n näytöllä: ruutujen välinen vaihtelu 79 % → 2 % (90. persentiili), pysähtyneitä ruutuja 58 → 0. Keskeneräistä rinnettä ei näkynyt yhdessäkään ruudussa radalla.

## Ei tarkistettu

- Oikea iPhone: ruudunpäivitys, lämpeneminen, peukaloiden tuntuma ja pyyhkäisyn aikaraja (0,22 s). Kevennys on mitattu vain testikoneella. Jos kuva silti hidastuu, tarkkuus laskee itsestään enintään pari kertaa. Jos siitä ei ole apua, tarkkuus palaa täyteen ja pysyy siinä.
- Tasainen kuva oikealla kellolla: testikoneessa ei ole näytönohjainta.

## Seuraavaksi

Tarkista oikealla puhelimella Tunturitien lumivallin jarrutus ja Harjanteen poikittaisen hypyn tuntuma. Säädettävät luvut: `quick` osiossa `#talvipelit`, `lane` ja `top` osiossa `#rinne`, `strike` (asennon napakkuus ja pito) ja `aimPose` (kehonkieli) osiossa `#kuva`.

## Avoimet kysymykset

- Karkussa pose to posea pehmennettiin (Emil 29.12.2026). Halutaanko sama Kuuraan? Säädettävä luku on `strike` osiossa `#kuva`. Ei muutettu.
- Tekoälyn ehdotus: tuulen kohina, kantin suihke ja alastulon tömähdys ääninä. Pelissä ei ole ääntä.

## Emilin kommentit
