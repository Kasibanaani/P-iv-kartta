# Kyselyt

**Versio 1.1** · **30.11.2026** · [Avaa Kyselyt](https://kasibanaani.github.io/P-iv-kartta/kyselyt/)

- iPad Airin pystynäkymän yhden palstan asettelu säilyy. Yläpalkki huomioi ulkoisen selaimen turva-alueen ja saa hieman lisätilaa yläreunaan. Kapea puhelinnäkymä tiivistää osionvaihdot ja asettelee vastaamisen painikkeet peukalolle. Näppäimistön näkyessä työtila mitoitetaan näkyvän alueen mukaan ja kohdistettu kenttä pidetään sisäisessä vieritysalueessa.
- **Kyselyt-valikossa** voi luoda, avata ja vaihtaa kyselypohjaa. **Tallenna tähän selaimeen** säilyttää valitun pohjan tällä laitteella. Pohjat voi viedä JSON-tiedostoina tai tuoda JSON-/Sivut-Markdown-tiedostoista. Version 1 JSON-pohjat avautuvat edelleen. Uusi pohjavienti on versiota 2.
- Kyselykohtainen näkymä näyttää yhden kysymyksen tai yhden osion kaikki näkyvät kysymykset kerralla. Rakentajassa uusi osio alkaa siirrettävästä jakoviivasta. Avaamis- ja poissulkuehto voivat käyttää aiempia kysymyksiä ja välituloksia. Poissulku voittaa. Ehdot ratkaistaan osioiden järjestyksessä, ja useampi osio voi tulla mukaan samalla tuloksella.
- Lopputuloksia ja osioiden välituloksia voi lisätä useita. Kaavaeditorissa voi kirjoittaa tai lisätä viitteitä, laskumerkkejä ja funktioita valikoista. Esimerkkiviitteet ovat `NIMETTY("Kysymyksen nimi")` ja `"Osion nimi"."Tuloksen nimi"`. Välituloksen voi näyttää osion aikana. Käydyt osiot näkyvät välituloksineen loppukoosteessa ja A4-PDF:ssä. JSON-vientiin valitaan tulokset tuloskohtaisesti.
- **Lukittu täyttö** näyttää kertakäyttöisen nelinumeroisen avauskoodin ennen aloitusta. Rakentaja, kyselyvalikko ja vienti avautuvat vasta lukituksen purun jälkeen. Työtila on eristetyssä kehyksessä. Vastaukset säilyvät työmuistissa ja lähtevät kehyksestä käyttäjän käynnistämässä JSON- tai PDF-viennissä.
- Automaattiset testit kattavat laskennan, haarautumisen, aiempien vastausten poistumisen, lukituksen, paikallisen pohjakirjaston, 320/390 px puhelimen ja 820 px tabletin, simuloidun näppäimistönäkymän, offline-tilan ja viennin. Oikealla iPadilla ja iPhonella Safarin näppäimistö, kosketuseleiden toiminta ja latauskansio ovat vielä tarkistamatta.
- Testit: `sh kyselyt/testit/aja.sh` (Chromium; WebKitillä `KYSELYT_ENGINE=webkit`). Kun `appi.html`:n skripti muuttuu, aja `python3 kyselyt/testit/paivita-suojaus.py`. Kun offline-paketin tiedosto muuttuu, kasvata `sw.js`:n välimuistiversiota.

## Emilin kommentit
