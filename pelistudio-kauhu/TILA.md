# Vastaaja

**Versio 1.0 · 26.12.2026 · studio/kauhu · pelistudio-kauhu/**

## Tila

Valmis erillisellä haaralla Dotin tarkistusta varten. Ei yhdistetty päähaaraan. Julkaisupolku integraation jälkeen on `/P-iv-kartta/pelistudio-kauhu/`. Pelkkä `index.html` riittää. Ei verkkoa vaativia pelitoimintoja, apukirjastoja tai ulkoisia aineistoja.

## Sisältö ja päätökset

- Aava palaa Särkkäluodon uponneeseen puhelinkeskukseen. Neljä osastoa yhdistävät puhelut, numerolukon, valolla viritettävät prismat, relejärjestyksen, kuvaputket ja paluun alkupuhelimelle.
- Kytkijä on yksi kuvitteellinen uhka. Se tottelee ensin katsetta ja sitten askelia. Arkistossa pitää pysähtyä ja katsoa sitä. Vastapäässä pelkkä katse ei enää auta. Punaisen merkin aikana pitää pysähtyä. Turvalo, odotus ja uusiutuva välähdys antavat aikaa. Kuoleman jälkeen osaston löydöt säilyvät.
- Vastaukset nopeuttavat olentoa. Kahdeksan vapaaehtoista nauhaa. Kolmas loppu vaatii vähintään kuusi nauhaa ja enintään kaksi vastausta. Uudessa yössä tunnus ja relejärjestys vaihtuvat. Loppulista säilyy.
- Vasemmalla liike, oikealla valon veto ja päästö. Keskelle palautus peruu. Oikean puolen napautus väläyttää lähimpään kohteeseen. Vasen täpäytys tai kameranappi kääntää. Pitkä painallus vaihtaa käsiohjaukseen. Tietokoneella WASD, hiiri tai nuolet, F, E, M, Q tai välilyönti ja Esc.
- Automaattitallennus vain avaimeen `pelistudio-kauhu:vastaaja:v1`. Tiedosto `vastaaja.json` tai teksti. Vienti sisältää yön ja loppulistan. Ääni-, tärähdys- ja kamera-asetukset jäävät laitteelle. Tuonti ja uusi yö vaativat vahvistuksen.

## Toteutuksen tarkistuspisteet

1. `engine` kopioi 1.5:n (10c1df6577efa247dcd0c089bc3fff622ef8ac6c) kulun, törmäyksen, reittikentän ja nelikeilaisen kameran. `makeWorld` rakentaa uudet siivet. `transact`, `hunt`, `surge` ja `okSave` käsittelevät kampanjan.
2. `models` käyttää Toon-muotoja, kokonaan uusia esineitä ja muokattua kävelyrunkoa. `gfx` käyttää Paint-, Ink- ja Gfx-piirtoa. Suuntaava valokeila, märät jäljet, sumu ja 1024 pikselin varjokartta. Vain sileä tyyli.
3. `ui` säilyttää Rig-liikkeen ja monikosketuksen. `inspect` haarautuu laitteittain. `journal` on tauottava pohjapiirros ja muistio. Äänet syntyvät Web Audiossa. Modern Web Guidance · form-factor-adaptation.

## Testattu

`sh pelistudio-kauhu/testit/aja.sh` vaatii Noden ja Playwrightin. Oletus on Chromium. WebKit valitaan muuttujalla `BROWSER=webkit`. Muuttuja `BROWSER_PATH` hyväksyy paikallisen selaimen ohjelmapolun.

- `moottori.cjs` tarkistaa karttojen käveltävyyden, kuusi relejärjestystä, kaikkien loppujen ehdot, virheelliset tallennusarvot, kameran 25 säätöparia sekä olennon ja punaisen linjan vaikutukset. Botti kulki kaikki kolme reittiä ilman siirtoja kohteisiin. Katkoksia oli 0, torjuntoja 8, 8 ja 14.
- `selain.cjs` avaa paikallisen HTTP-osoitteen `/pelistudio-kauhu/`. Chromium- ja WebKit-tietokoneselainten aloitus ja asetukset tarkistettu leveyksillä 320, 390, 844, 1280 ja 1440. Peliä testattiin 320 × 568 koossa. WebGL-kuvan pikselit tarkistettiin. Kahden sormen syötteet, peruminen ja päästö, hiiri, näppäimistö, mykistys, kartta, tauko, palautuminen, tuonti ja vienti, resetin vahvistus ja oma tallennusavain tarkistettu.
- Selainbotin mykistetty kierros alkaa alusta, kärsii tappion, vaihtaa pois pelistä blur-tapahtumalla ja pääsee takaisin. Uusi yö etenee WASD-, E- ja F-syötteillä ja omilla valintanapeilla toiseen loppuun. Testi tahdistaa kuvakelloa ja ohittaa pitkällä kierroksella väliruutujen raskaan WebGL-piirron. Pelitilaa tai sijaintia ei siirretä. Erillinen normaalikellon kuvakoe tehtiin molemmissa selaimissa.

## Ei tarkistettu

Oikean iPhonen Safari, kotinäyttö, todellinen kahden peukalon tuntuma, äänen voimakkuus ja tasapaino, lämpeneminen, suorituskyky ja julkaistu Pages-osoite. Kauhun toimivuus ja vaikeustaso tarvitsevat ihmispelaajan kokemuksen.

## Seuraava askel

Dotin riippumaton laadunvarmistus ja integraatio. Kokeile puhelimella ensimmäistä puhelua, valon torjuntaa ja matkalla alaspäin kulkemista.

## Avoimet kysymykset

Ei julkaisua estävää päätöstä.

## Emilin kommentit
