# Kuura · Talvipelit

Päivitetty 28.12.2026 · Kuuravaaran viides versio · [Valikko](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Ohjaus ja testit](README.md) · [Animaatiot ja koodin kartta](ANIMAATIOT.md) · [Suunnitelma](SUUNNITELMA.md)

## Tila

Rinne, hahmo, temput, kamera ja lumi tehtiin uudelleen Emilin toiveesta (28.12.2026). Laskija on 10-vuotias poika: oranssi talvitakki, musta pipo, realistinen ilme.

- **Rinne** 2 400 m pitkä, 1 440 m leveä, pudotusta 972 m. Kymmenen paikkaa päälinjalla: Laki, Lippa, Kumpareikko, Tykkymetsä, Rotko, Aallot, Portaat, Kelometsä, Seinä ja Järvikylä. Sivuilla Lumikuru, Harjut, Itäseinä ja Tuulilaki. Jyrkimmillään 46°, loivimmillaan 6°. Huippunopeus 150 km/h. Hyppyrien viirit ja merkit on poistettu: muodot erottuvat varjoista.
- **Esteet:** puun runko, kivi, mökki ja hissin pylväs kaatavat. Oksaosuma hidastaa ja horjuttaa.
- **Temput:** 13 asentotemppua ja 5 pyörähdystä. Nopea pyyhkäisy tai napautus on temppu, veto ja pito pyörittää. Molemmilla peukaloilla yhtä aikaa viisi omaa temppua. Kuudessa väline on irti kuskista. Eri temput ketjuttuvat ja nostavat kerrointa.
- **Hallinta ilmassa:** vastaveto, vastapyyhkäisy tai kahden peukalon napautus kääntää takaisin menosuuntaan. Vapautettu pyörähdys viedään loppuun, jos aikaa on. Pitkä vastaveto vaihtaa yhä suunnan.
- **Kaarteet:** pitkä kaarre lataa kantin (viiva nopeuden alla), puolen vaihto muuttaa latauksen vauhdiksi ja ketju pisteiksi.
- **Kaatuminen:** nivelletty keho ja irronnut väline kierivät rinnettä 40–80 metriä, poika nostaa lopuksi kätensä.
- **Kamera:** hidastus ennen isoa alastuloa, pysäys iskussa, tärähdys ja lumiverho. Vähennetty liike poistaa nämä.

Ennätysten ja säätöjen avaimet ovat ennallaan. Pisteytys ja rata muuttuivat, joten vanhat ennätykset eivät ole vertailukelpoisia. Rinne vaatii nyt WebGL 2:n. Lumisota, Lätkä, valikko ja manifesti ovat ennallaan.

## Tarkistettu

- [Rinnetesti](testit/rinne.cjs): kaikki välineet maaliin (92–95 s, 15–16 lentoa, noin 40 s ilmassa, pisin lento 4,4–4,7 s ja korkein 30 m), 13 temppua ja viisi pyörähdystä kaikilla välineillä, vastaveto, 12 kaatumista, puuhun törmäys, hidastus. 120 satunnaista laskua: 50 maaliin, muut hylättyjä, ei jumeja.
- [Selaintesti](testit/selain.cjs), Chromium: 390 × 844, 320 × 568, 568 × 320, 844 × 390, 1280 × 720 ja 1440 × 900. Kaikki 16 peukaloelettä, eriaikaiset peukalot, pito, kuusi pyöritystä vastavetoineen, temppu pyörähdyksen aikana, rynnäkkö, ennätykset, säädöt ja suorat linkit. Poika pysyy kuvassa koko laskun kaikilla välineillä.
- Lumisota ja Lätkä avautuvat valikosta ja palaavat. Ilman WebGL:ää ne pysyvät käytettävissä.
- Kuorma 0,43–0,94 miljoonaa kolmiota ja 140–170 piirtokutsua ruutua kohden. Oma laskenta noin 0,7 ms ruutua kohden ja lataus noin 1 s testikoneella.
- Modern Web Guidance: motion, physics-based-easing ja form-factor-adaptation.

## Ei tarkistettu

- Oikea iPhone: ruudunpäivitys, lämpeneminen, peukaloiden tuntuma ja pyyhkäisyn aikaraja (0,22 s). Piirto on selvästi aiempaa raskaampi. Tarkkuus, puut ja lumipöly kevenevät itsestään, jos kuva hidastuu.
- WebKit ja [valikko.py](testit/valikko.py): puuttuivat ympäristöstä. Valikon reitit kokeiltiin erikseen Chromiumilla.
- Tasainen kuva oikealla kellolla: testikoneessa ei ole näytönohjainta.

## Seuraavaksi

Emil kokeilee puhelimella: pyöriikö sulavasti, tunnistuvatko pyyhkäisyt, onko Tykkymetsän väylä sopiva. Säädettävät luvut: `quick` osiossa `#talvipelit`, `lane` ja `top` osiossa `#rinne`.

## Avoimet kysymykset

- Tekoälyn ehdotus: tuulen kohina, kantin suihke ja alastulon tömähdys ääninä. Pelissä ei ole ääntä.

## Emilin kommentit
