# Appien suunnitteluappi

Paikallinen selainprototyyppi iPadille ja tietokoneelle. Käynnistä repon juuressa.

```sh
python3 -m http.server 3000 --directory appien-suunnitteluappi
```

Avaa selaimessa `http://localhost:3000/`. Appi on yksi HTML-tiedosto. HTTP-palvelin tarjoilee tiedoston ja selain käsittelee projektin, kokeilun sekä viennit paikallisesti.

## Käyttö

1. **Luonnostele.** Valitse Rupeama, Mittari tai Yhteenveto. Lisää ruutu pluspainikkeella. Ruudun tiedoista voit nimetä ruudun, valita laitekehyksen ja kirjoittaa selitteen. Lisää osa paletista napauttamalla tai työpöydällä raahaamalla. Siirrä valittua osaa hiirellä, kosketuksella, nuolinäppäimillä tai syöttämällä X- ja Y-arvot. Vaihto-nuoli siirtää kymmenen yksikköä. Painikkeelle voi valita kohderuudun ja osalle kirjoittaa toteutushuomion.
2. **Kynä ja mittakaava.** Kynätyökalu vastaanottaa Pencilin ja hiiren. Kaksi sormea zoomaa ja siirtää piirtoaluetta. Kynätason voi piilottaa tasoista. Avaa **Kalibroi 50 mm** ja säädä viiva viivaimen avulla. **Todellinen koko** käyttää kalibrointia iPhone- ja iPad-kehyksille. Kalibrointi tallentuu selaimeen näyttömittojen ja pikselisuhteen mukaan. Tarkista mitta, jos näyttö tai selaimen zoom vaihtuu. Työpöytäkehys käyttää loogisia pikseleitä.
3. **Kokeile.** Avaa mittari Rupeamasta. Asteikon arvo 3 tai 4 näyttää tarkenteen. Valitse 3 ja paina **Valmis**, niin Yhteenvedossa näkyy 75 %. Kokeile myös laskea arvoon 2 täytettyäsi tarkenteen. Yhteenvedossa näkyy 50 % ja yksi simuloitu kirjaus ilman tarkennetta. Yksi kokeilu tekee enintään yhden kirjauksen. **Aloita alusta** tyhjentää kokeilun.
4. **Jaa tekoälylle.** Valitse kuvaan tulevat ruudut ja paina **Muodosta vienti**. Lataa tai kopioi PNG ja liitä se itse chattiin. Markdown, JSON ja PNG:n alatunniste sisältävät saman vientitunnuksen. Tekstipaketti sisältää koko projektin ruudut, osat ja toimintamääritykset. Pikselit ja kynäviivojen koordinaatit jäävät kuvan ja muokattavan projektin puolelle.
5. **Projekti.** Selain tallentaa yhden avoimen projektin samalla selaimella ja osoitteella avattavaksi. Vie projektitiedosto varmuuskopioksi tai siirrä se toiselle laitteelle. Tuo muokattava projekti **Tuo tiedosto** -painikkeesta tai liitä projektin JSON. Käynnissä olevan kokeilun arvot ovat tilapäisiä. Avoimella sivulla voi työskennellä ja viedä aineistoa myös yhteyden katketessa.

iPhone 17:n ja iPad Airin fyysiset leveydet on laskettu näyttöpikseleistä ja pikselitiheydestä. [iPhone 17](https://support.apple.com/en-us/125089) · [iPad Air 11″](https://www.apple.com/ipad/compare/?modelList=ipad-pro-11-m5%2Cipad-air-11-m3%2Cipad-mini-a17pro)

## Testit

Aja testit Playwrightilla ja Chromiumilla.

```sh
sh appien-suunnitteluappi/testit/aja.sh
```

Asenna tarvittaessa testiriippuvuus repon ulkopuolelle.

```sh
npm install --prefix /tmp/appipaja-test playwright
/tmp/appipaja-test/node_modules/.bin/playwright install chromium
NODE_PATH=/tmp/appipaja-test/node_modules sh appien-suunnitteluappi/testit/aja.sh
```

Aseta tarvittaessa `CHROMIUM_PATH` paikallisen Chromiumin poluksi. Testi avaa oman paikallisen HTTP-palvelimen ja käyttää tuoreita selainprofiileja.
