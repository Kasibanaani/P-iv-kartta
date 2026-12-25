# Sudoku 1.0 · 25.12.2026

[Avaa Sudoku](https://kasibanaani.github.io/P-iv-kartta/sudoku/)

## Käyttö

- Napauta ruutua ja sitten numeroa. Puhelimen pystyasennossa ruudukko on ylhäällä ja numerot alhaalla. Vaaka-asennossa ne ovat vierekkäin. Pelissä ei tarvita näppäimistöä.
- Sininen numero on oma vastaus, punainen ja alleviivattu on väärin. Numeropainikkeen pisteet kertovat, montako kertaa luku on jo oikein ruudukossa.
- Alapalkissa ovat kumous, pyyhekumi, muistiinpanokynä, tallennus ja valikko. Kirjanmerkki lisää nykyisen pelin tallennettuihin peleihin. Seuraavat siirrot päivittävät samaa tallennusta. Myös pelin vaihtaminen säilyttää aloitetun pelin.
- Valitse **Valikko → Uusi sudoku** tai napauta vaikeustasoa. Helposta saa 100, keskitasosta 200 ja vaikeasta 400 pistettä. Pisteet saa kerran ratkaisun valmistuessa. Pokaalista näet tulokset.
- Keissin karttaruutujen värit, oletuksena tumma ilme. Valikossa on myös vaalea ilme ja laitteen mukainen valinta.

## Tiedot ja testaus

- Yksi `index.html`. Pelit, muistiinpanot, ratkaisumäärät ja ulkoasu säilyvät selaimen avaimessa `sudoku.v1`. Kumoushistoria säilyy vain avoimen pelin ajan. Varmuuskopio siirtyy JSON-tiedostona tai tekstinä. Tuonnissa tarkistetaan pelit ja pyydetään vahvistus ennen korvaamista.
- Generaattori poistaa lukuja satunnaisesta ratkaisusta vain, kun ratkaisu säilyy ainoana. Helpossa riittävät ruudun ainoat ehdokkaat. Keskitasolla tarvitaan myös luvun ainoan paikan etsimistä ryhmästä. Vaikeassa nämä keinot eivät yksin riitä. Yritysrajan jälkeen käytetään saman tason tarkistetun tehtävän numeromuunnosta.
- `sh sudoku/testit/aja.sh` (Node.js ja Playwright). Erillinen ratkaisija tarkisti 51 tehtävää tasoa kohden, myös varatehtävät. Chromiumissa tarkistettiin 11 näyttökokoa, mm. leveydet 320 ja 390 px, napautukset, muistiinpanot, virheet, kumous, pelinvaihto, palautuminen, kolme ratkaisua, pisteet, teema ja molemmat varmuuskopiotavat.
- Selainohjeet · Modern Web Guidance, responsive-design ja dialog.
- Ei tarkistettu oikealla iPhonella. WebKitin ajoa varten puuttui järjestelmäkirjastoja.

## Seuraava askel

Kokeile Safarissa ja kotinäytöltä avattuna, miten ruutujen koko ja alapalkki toimivat selaimen palkkien vaihtaessa kokoa.

## Avoimet kysymykset

Ei avoimia toteutuskysymyksiä.

## Emilin kommentit
