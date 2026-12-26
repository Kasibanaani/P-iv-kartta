# Paju · Kajokosken varjot

26.12.2026 · v2.0 · [Avaa peli](https://kasibanaani.github.io/P-iv-kartta/pandaseikkailu/)

Rakensin Pajun uudelleen noin 13-vuotiaalle. Paju sai meripihkanvärisen katseen, otsapannan, hartiasuojan ja liikkeessä seuraavan huivin. Alueen nimi, reitit, eläimet ja taikavoimat ovat tämän version ehdotuksia. WebGL 2 -piirto, kamera ja näkymättömät eleet pohjautuvat Lautturin ja Tuhkajäbän sileään versioon. Elepohja on Lautturin e500695. Oma grafiikka ja äänitehosteet, ei musiikkia eikä ulkoisia latauksia.

## Kokeile

- Kulje leiristä pohjoiseen ja seuraa ensimmäisestä haarasta tietä länteen Hiilloslehtoon. Kukista vartio ja astu sinetin kehään. Ukkostemppelin, Usvaportaan ja Hiilloslehdon voi kiertää haluamassaan järjestyksessä. Kuunportin vartija ilmestyy kolmannen sinetin jälkeen.
- Vedä vasemmalta. Napautus vasemmalta tai kameranapista kääntää kuvan Pajun suuntaan. Pitkä painallus kameranapista vaihtaa kameran automaattiseksi tai takaisin.
- Napauta oikealta tai pyyhkäise alas tai ylös. Viidennen osuman jälkeen sivuveto tekee Pyörteen. Käännä Paju kohti varjoa ja vaihtele liikkeitä. Oranssi viiva tai kehä varoittaa vastaliikkeestä.
- Tietokoneella WASD liikuttaa, Q kääntää kameran ja hiiri tai E tekee Kaaren. Nuolinäppäimillä valitset liikkeen. R tekee Pyörteen. M avaa kartan ja Esc tauon.
- Laakso ulottuu 320 m idästä länteen ja 288 m pohjoisesta etelään. Pienkartasta aukeaa vedettävä ja suurennettava kartta. Napauta määränpäätä. Kolme murtokiveä tuo yhden lisäsuojan. Tauolta voi siirtyä löydettyyn leiriin.

## Tallennus ja palautus

Oma avain `pandaseikkailu.kajokoski.v2`. Tauon valinnoista voit viedä ja tuoda v2-kopion. Pysyvä edistyminen, sijainti, kamera ja valinnat säilyvät. Reittimerkki, keskeneräiset liikesarjat ja kesken jääneiden vastusten tila nollautuvat ladattaessa. V1-tallennus jää omalle avaimelleen. [Versio 1.0](https://github.com/Kasibanaani/P-iv-kartta/tree/96bf669e35652fea203ef6aa241ecd1ed0ad0a21/pandaseikkailu) voidaan palauttaa ottamalla vain sen pandaseikkailu-hakemisto uuteen tavalliseen commitiin.

## Tarkistus ja seuraava kokeilu

Aja repon juuresta `sh pandaseikkailu/testit/aja.sh` (Node ja Playwright). `WEBKIT=1` valitsee WebKitin, `CHROMIUM` selaimen polun ja `LIVE=1` julkaisun osoitteen. Modern Web Guidance · drag, map.

Moottoritesti kulkee pelin ohjauksella kaikkien kolmen sinetin ja Portinvartijan kautta voittoon. Se tarkistaa myös kaikki 54 varjoa, 9 murtokiveä, 5 leiriä, kameran, eleet, osumahetket, paluun leiriin, näkymän rajauksen ja palautuksen. Selaintestissä on viisi näyttökokoa, kosketus (WebKitin osoitintapahtumat ja Chromiumin kahden sormen emulointi), näppäimistö, hiiri, kartta ja lataus uudelleen v1-tieto säilyttäen.

Pilvikoneen ohjelmistopiirto oli ajoittain hyvin hidasta. Oikealla iPhonella pitää vielä kokeilla Safaria ja kotinäyttöä, kahden peukalon tuntumaa, äänitasoja, ruudunpäivitystä ja lämpenemistä. Arvioi erityisesti liikesarjojen ajoitusta ja Portinvartijan haastavuutta. Seuraavat alueet ovat avoinna.

## Emilin kommentit
