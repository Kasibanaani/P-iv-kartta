# Vastaaja

**Versio 1.1 · 26.12.2026 · studio/kauhu · pelistudio-kauhu/**

## Tila

Ensimmäisen QA-kierroksen kolme löydöstä korjattu erillisellä haaralla. Valmis uusintatarkistukseen. Ei yhdistetty päähaaraan. Julkaisupolku integraation jälkeen on `/P-iv-kartta/pelistudio-kauhu/`. Pelkkä `index.html` riittää. Ei verkkoa vaativia pelitoimintoja, apukirjastoja tai ulkoisia aineistoja.

## Sisältö ja päätökset

- Aava palaa Särkkäluodon uponneeseen puhelinkeskukseen. Neljä osastoa yhdistävät puhelut, numerolukon, valolla viritettävät prismat, relejärjestyksen, kuvaputket ja paluun alkupuhelimelle.
- Kytkijä on yksi kuvitteellinen uhka. Se tottelee ensin katsetta ja sitten askelia. Arkistossa pitää pysähtyä ja katsoa sitä. Vastapäässä pelkkä katse ei enää auta. Punaisen merkin aikana pitää pysähtyä. Kahdessa viimeisessä osastossa Kytkijä voi tulla reitille vastaan. Hissi palauttaa yhden voimapisteen. Loppuvalinta palauttaa vain valon. Suojavalo palauttaa täydet voimat. Kuoleman jälkeen osaston löydöt säilyvät.
- Vastaus palauttaa molemmat valovaraukset, mutta nopeuttaa olentoa. Vaikenemisen jälkeen toinen varaus palaa noin 10 sekunnissa. Kahdeksan vapaaehtoista nauhaa. Kolmas loppu vaatii vähintään kuusi nauhaa ja enintään kaksi vastausta. Uudessa yössä tunnus ja relejärjestys vaihtuvat. Loppulista säilyy.
- Vasemmalla liike, oikealla valon veto ja päästö. Paluu alkuperäiseen kosketuskohtaan peruu tähtäyksen myös ruudun reunassa. Oikean puolen napautus väläyttää lähimpään kohteeseen. Vasen täpäytys tai kameranappi kääntää. Pitkä painallus vaihtaa käsiohjaukseen. Tietokoneella WASD, hiiri tai nuolet, F, E, M, Q tai välilyönti ja Esc.
- Automaattitallennus vain avaimeen `pelistudio-kauhu:vastaaja:v1`. Tiedosto `vastaaja.json` tai teksti. Vienti sisältää yön ja loppulistan. V1:n uusi valinnainen `chase` säilyttää takaa-ajon, valon, punaisen linjan vaiheen ja suojan jäljellä olevan ajan. Vanha tallennus toimii edelleen ja saa lisätiedot seuraavassa tallennuksessa. Ääni-, tärähdys- ja kamera-asetukset jäävät laitteelle. Tuonti ja uusi yö vaativat vahvistuksen.

## Toteutuksen tarkistuspisteet

1. `engine` kopioi 1.5:n (10c1df6577efa247dcd0c089bc3fff622ef8ac6c) kulun, törmäyksen, reittikentän ja nelikeilaisen kameran. `makeWorld` rakentaa uudet siivet. `transact`, `hunt`, `surge` ja `okSave` käsittelevät kampanjan.
2. `models` käyttää Toon-muotoja, kokonaan uusia esineitä ja muokattua kävelyrunkoa. `gfx` käyttää Paint-, Ink- ja Gfx-piirtoa. Suuntaava valokeila, märät jäljet, sumu ja 1024 pikselin varjokartta. Vain sileä tyyli.
3. `ui` säilyttää Rig-liikkeen ja monikosketuksen. `inspect` haarautuu laitteittain. `journal` on tauottava pohjapiirros ja muistio. Äänet syntyvät Web Audiossa. Modern Web Guidance · form-factor-adaptation ja drag.

## Testattu

`sh pelistudio-kauhu/testit/aja.sh` vaatii Noden ja Playwrightin. Oletus on Chromium. WebKit valitaan muuttujalla `BROWSER=webkit`. Muuttuja `BROWSER_PATH` hyväksyy paikallisen selaimen ohjelmapolun.

- `moottori.cjs` tarkistaa karttojen käveltävyyden, kuusi relejärjestystä, kaikkien loppujen ehdot, virheelliset tallennusarvot, kameran 25 säätöparia sekä olennon ja punaisen linjan vaikutukset. Botti kulki kaikki kolme reittiä ilman siirtoja kohteisiin. Puolustautuen katkoksia oli 0, torjuntoja 14, 13 ja 19. Neljäs, vaarat ohittava ajo aloitusarvolla 746221 johti kolmeen katkokseen.
- `selain.cjs` avaa paikallisen HTTP-osoitteen `/pelistudio-kauhu/`. Chromium- ja WebKit-tietokoneselainten aloitus ja asetukset tarkistettu leveyksillä 320, 390, 844, 1280 ja 1440. Peliä testattiin 320 × 568 koossa. WebGL-kuvan pikselit tarkistettiin. Kahden sormen syötteet, peruminen ja päästö, hiiri, näppäimistö, mykistys, kartta, tauko, palautuminen, tuonti ja vienti, resetin vahvistus ja oma tallennusavain tarkistettu.
- Selainbotin mykistetty kierros alkaa alusta, kärsii tappion, vaihtaa pois pelistä blur-tapahtumalla ja pääsee takaisin. Uusi yö etenee WASD-, E- ja F-syötteillä ja omilla valintanapeilla toiseen loppuun. Testi tahdistaa kuvakelloa ja ohittaa pitkällä kierroksella väliruutujen raskaan WebGL-piirron. Pelitilaa tai sijaintia ei siirretä. Erillinen normaalikellon kuvakoe tehtiin versiossa 1.0.

### Korjauskierros 1.1

- Reunaperuutus pisteistä (309, 475), (372, 760) ja (240, 475) säilytti molemmat varaukset. Chromiumissa käytettiin selaimen kosketustapahtumia ja WebKitissä synteettisiä osoitintapahtumia. Kesken kohtaamisen viety ja palautettu teksti säilytti Kytkijän ja pelaajan tilan kummassakin selaimessa. Erillinen moottorikoe palautti takaa-ajon tilan muuttumattomana 692 kohdassa neljän kävelyreitin varrella.
- QA:n reittitesti toistettiin paikallisesti 12 aloitusarvolla ryhmää kohti. Kaikkiin puheluihin vastannut ja vaarat ohittanut juoksija kuoli yhteensä 24 kertaa. Vaiennut sai myös 24 katkosta. Pysähtymällä punaisella ja käyttämällä välähdyksiä vastaaja selvitti kaikki 12 ilman katkoksia. Reittitestin keskeytysraja nostettiin kolmesta kymmeneen kuolemaan, jotta myös varomattomat nauhankeruureitit pääsevät loppuun. QA:n omia tiedostoja ei muutettu.

## Ei tarkistettu

Oikean iPhonen Safari, kotinäyttö, todellinen kahden peukalon tuntuma, äänen voimakkuus ja tasapaino, lämpeneminen, suorituskyky ja julkaistu Pages-osoite. Kauhun toimivuus ja vaikeustaso tarvitsevat ihmispelaajan kokemuksen.

## Seuraava askel

Dotin uusintatarkistus ja integraatio. Puhelimella kannattaa tarkistaa oikean laidan veto, peruutus ja torjunnan ajoitus.

## Avoimet kysymykset

Ei julkaisua estävää päätöstä.

## Emilin kommentit
