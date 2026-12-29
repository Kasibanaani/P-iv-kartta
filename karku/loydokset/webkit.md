# WebKit 29.12.2026 · S4

Lähtöversio `72e5d2c`. Käytin tietokoneella Playwrightia (1.62.1) ja Linuxin WebKitiä (26.5). Vertailin erikseen Chromiumilla (158.0.8127.0). Näyttökoot 390 × 844 ja 844 × 390, pikselisuhde 2, kosketus käytössä. WebKit sai WebGL 2 -yhteyden molemmissa koissa.

## Pelilinkki ja koereitti

Avaa [Karku](https://kasibanaani.github.io/P-iv-kartta/karku/) puhtaassa istunnossa ja toista koe lisäämällä osoitteen loppuun `?aika=tuleva&hahmo=toka`. Napauta **Pako**, tarkista tavoite **Silta** ja liidinnapin puuttuminen. Palaa tauolta valikkoon, napauta **Vapaa ajo** ja liidinnappia.

WebKitissä kumpikin osoite avasi pelin molemmissa asennoissa. Normaali linkki antoi nykyajan ja ensimmäisen hahmon, kokeiluosoite tulevaisuuden ja toisen hahmon. Tarkistin kuvista paon alun ja liitimen avautumisen. Kuvissa ensimmäisenä näkyvä ero on asun väri. Molemmista osoitteista saatu HTML vastasi osista koottua peliä tavulleen.

Ensimmäinen yritys testikoneen verkossa pysähtyi Chromiumissa varmennevirheeseen ja WebKitissä latauksen aikakatkaisuun. Uusinnassa avasin välityspalvelimen kautta erilliset selainistunnot, joissa ohitin varmennevirheen. Varmistin vastauksen sisällön vertaamalla tavuja paikalliseen koontiin. Chromiumissa tavallinen osoite avautui ja pako käynnistyi, mutta ensimmäinen kuvakaappaus ylitti 120 sekuntia. Julkisen linkin muuta Chromium-kierrosta ei saatu tuolloin tarkistettua.

## Pako ja lento

```sh
SELAIN=webkit node karku/testit/koekentta.cjs --kierros
SELAIN=chromium node karku/testit/koekentta.cjs --kierros
```

Testi avaa eristetyn kopion pelistä samassa osoitepolussa, napauttaa **Pako** ja tarkistaa, ettei liidinnappi näy. Automaattikuski ajaa tien alusta kylän ja sillan läpi solaan. Testi seuraa jatkopaikkaa ja parasta aikaa, lataa sivun uudelleen, napauttaa **Vapaa ajo** ja avaa liitimen napista. Ohjaus laskee tavoitenopeuden sataan kilometriin tunnissa ja tuo pyörän maahan. Pelaaja etenee koko reitin ajamalla. Väliruudut lasketaan tahdistetulla kellolla. Testi tallentaa lentoa ja laskua esittävät kuvat tilapäiskansioon. Ensimmäisellä yrityksellä WebKitin sivun avaus ylitti 30 sekuntia. Tämän kokeen toimintojen odotusaika on 120 s.

WebKitissä kierros onnistui molemmissa näyttökoissa. Silta ylittyi 61,5 sekunnissa ja solan loppuaika oli 131,0 s. Kuvanottohetken korkeus oli 6,7 m (mittarissa 7 m). Pyörä laskeutui, kun vapaata ajoa oli kulunut 6,2 s. Kuvista näkyi, että liidin oli lennossa auki ja laskun jälkeen kiinni. Laskeutumisilmoitus näytti 102 km/h. Pyörä jatkoi ajoa ja hahmo pysyi kyydissä. Chromiumissa kumpikin koko antoi samat neljä lukua. Kummankin selaimen viimeinen rivi oli `Koekenttä läpi`.

## Aiemmat selaintestit

`selain.cjs` käyttää Chromiumin CDP-kosketuksia. WebKitiä varten siitä tehtiin tilapäinen kopio. Käynnistys vaihdettiin WebKitiin ilman Chromiumin käynnistysvalintoja. CDP-kohdassa lähetettiin `pointerdown`, `pointermove` ja `pointerup` alkuperäiselle kosketuskohteelle, mukana kosketuksen tunniste ja koordinaatit. Playwrightin omat napautukset, tarkistukset ja aikarajat säilyivät. Ohjelmallisesti tuotettu veto ei varmista oikean sormen eleitä tai selaimen omaa kosketuskaappausta.

Molemmilla yrityksillä kaikki kahdeksan osaa jäivät kesken 20 sekunnin aikakatkaisuun. Ensimmäisellä kerralla `lento` ehti taukonapin napautukseen asti, muiden aikaraja ylittyi jo sivun latauksessa. Toisella kerralla kaikki pysähtyivät lataukseen. Samaan aikaan testikoneella oli suuri kuorma. Näillä ajoilla ei voi päätellä, olisivatko kosketus-, kamera- ja ajoehdot toteutuneet.

Uusintaa varten kokoa peli ensin tilapäiseen HTML-tiedostoon ja anna sen polku ympäristömuuttujassa `PELI`. Käynnistä edellä kuvattu selainkopio Node.js:llä yksi osa kerrallaan. Anna `OSA`-muuttujalle vuorollaan `kamera`, `ajat`, `lento`, `ikkunat`, `ajo`, `jalan`, `tietokone` ja `kuorma`. Tämän lisäksi `SELAIN=webkit node karku/testit/koekentta.cjs` tarkistaa kartan, kuvat, osoitevalinnat, tallennuksen ja piirtokuorman. Lähtöversiossa se päättyi riviin `Koekenttä läpi`.

Oikean iPhonen Safari, kotinäytön kirjanmerkki, nopeus, akun kuormitus, tuntuma ja äänet korvalla jäivät tarkistamatta. Pelin koodia, vanhoja testejä ja vartiorajoja ei muutettu.
