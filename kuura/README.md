# Kuura · Talvipelit

[Avaa valikko](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Lähde suoraan laskuun](https://kasibanaani.github.io/P-iv-kartta/kuura/#rattikelkka)

Valikossa on kolme lajia. Takaisin pääset kesken pelin nuolesta. [Lumisodassa](../lumisota/TILA.md) sinä ja kaveri pelaatte kahta vastustajaa vastaan. Valitse minuutin ottelu tai tutki Kivitorin ympäristöä Vapaa-tilassa ilman aikarajaa. Kameraa, karttaa ja peukalo-ohjausta voi säätää tauolla. [Lätkässä](../talvilatka/TILA.md) Halla ja Hehku kohtaavat 90 sekunnin ottelussa.

[Suunnitelma ja ohjeet animaatioiden viimeistelyyn](SUUNNITELMA.md)

## Rattikelkka

Valitse **Rattikelkka** ja tähtää oranssien lippujen väliin. Kuuravaaran rinteen pituus on 1,6 km ja korkeusero 364 m. Rinne antaa vauhdin ja nostaa kelkan ilmaan. Vaihtele temppuja ja laskeudu jalaksille. Kaikki temput ovat käytettävissä ensimmäisestä laskusta lähtien.

Laskualue on 80 metriä leveä. Suoraan laskiessa ensimmäinen nokka on 58 metrin kohdalla. Vasemmalla tuulenpuoleisessa maastossa on pitkävälistä hyppelyä ja leveitä kumpuja. Hissin puolella oikealla on tiheämpi hyppyrisarja. Linjaa saa vaihtaa kesken laskun ja kaikki päättyvät samalle maaliviivalle. Voit myös kiertää hyppyrit.

## Pelaaminen

Toiminto | Puhelin tai hiiri | Näppäimistö
---|---|---
Käänny | Liu’uta ruudun vasemmalla puolella sivulle. Nosta sormi oikaistaksesi. | ← ja → tai A ja D
Katso sivulle | Aloita vaakaveto lumella oikealla puolella. Nosta sormi palauttaaksesi kameran. | J ja L
Kallista ilmassa | Vedä vasenta sormea ylös painaaksesi keulaa tai alas nostaaksesi sitä. | W ja S
Etusaltti | Pyyhkäise oikealla ylös | ↑
Takavoltti | Pyyhkäise oikealla alas | ↓
Kierre | Pyyhkäise oikealla vasemmalle tai oikealle | Q ja E
Kotka | Napauta oikealla | Välilyönti
Tauko tai ohjeet | Taukopainike, sitten kysymysmerkki | Esc tai P avaa tauon
Uusi lasku | Tauolta tai maalin jälkeen **Uusi lasku** | R kesken laskun

Kumpikin peukalo voi olla ruudulla yhtä aikaa. Ensimmäinen kosketuskohta on ohjauksen keskikohta. Tiukka mutka syö vauhtia loivaa enemmän. Lumella alkanut kameraveto jatkuu hypyn yli. Nosta oikea peukalo ja aloita uusi ele temppua varten. Hiiri käyttää samoja ruudun puoliskoja.

**Säädöt** löytyvät valikon kysymysmerkistä ja laskun aikana tauolta. Valitse ohjausherkkyys, kameran herkkyys ja etäisyys asteikolla 1–5. Suurempi ohjausherkkyys lyhentää peukalon tai hiiren liikematkaa. Kameran herkkyys vaikuttaa sekä sivukatseluun että seurannan nopeuteen. Etäisyys siirtää kameraa matalaa takakulmaa pitkin. **Oletukset** palauttaa kaikki kolme tasolle 3. Asetukset tallentuvat avaimeen `kuura:rattikelkka:saadot:1`. Laitteen vähennetty liike poistaa hypyn kamerajouston ja alastulon tärähdyksen.

**Ilmamittari** näyttää korkeuden lumenpinnasta, sekunnit kosketukseen sekä keulan asentokulman suhteessa alastuloon. Palkki vaihtuu keltaiseksi alle 0,91 sekunnissa ja oranssiksi alle 0,60 sekunnissa. Kesken liikkeen kulman tilalla näkyy kolme pistettä. Muulloin OK tarkoittaa, että keula on lähellä rinteen kulmaa. Vapauta vasen peukalo ajoissa, niin kelkka hakeutuu alastulon suuntaan.

**Pisteet** syntyvät loppuun tehdyistä tempuista. Kotka kestää 0,56 s ja antaa 150 pistettä, kierre 0,72 s ja 230, etusaltti 0,84 s ja 320, takavoltti 0,89 s ja 340. Seuraavan tempun voi antaa edellisen viimeisten 0,24 sekunnin aikana. Toiston arvo on peruspisteet jaettuna luvulla `1 + 0,53 × aiempien suoritusten määrä`, pyöristettynä. Kierteen molemmat suunnat kuuluvat samaan sarjaan. Uusi lasku nollaa toistot.

Alastulo | Pisteet | Törmäystä edeltävä vauhti
---|---|---
Puhdas, enintään 11° | Täydet ja 50 lisäpistettä | 100 %
Hyvä, 12–28° | 75 % | 85 %
Kova, yli 28° tai kesken jäänyt temppu | 25 % valmiista tempuista | 58 %

Ennätys tallentuu maalissa tämän selaimen paikallismuistiin avaimella `kuura:rattikelkka:ennatys:1`. Jos tallennus estyy, peli toimii istunnon ajan.

## Kotinäyttö ja linkit

Avaa [Kuura](https://kasibanaani.github.io/P-iv-kartta/kuura/) Koti-valikon kuvakkeesta. Jos vanha valikko on yhä auki, sulje Kuura kokonaan ja avaa sama kuvake uudelleen. Ensiasennuksessa lisää Kuuran valikko Safari-selaimesta Koti-valikkoon ja valitse avaaminen verkkoappina, jos iPhone kysyy sitä. Tavallisessa välilehdessä Safari hallitsee palkkeja. Älä poista sovellusta tai tyhjennä selaintietoja päivityksen vuoksi.

- Valikko on `../kuura/`. Se avautuu ilman parametreja. Suora pelilinkki on `../kuura/#rattikelkka`.
- [Lumisota](https://kasibanaani.github.io/P-iv-kartta/kuura/#lumisota) ja [Lätkä](https://kasibanaani.github.io/P-iv-kartta/kuura/#talvilatka) pysyvät Kuuran sovellusalueella. Pelin nuoli palauttaa samaan valikkoon. Myös vanhat suorat osoitteet `../lumisota/` ja `../talvilatka/` toimivat. Pelien välillä ei siirry pelitilaa.
- Lajilinkit ovat suoraan valikossa. Rattikelkka käyttää WebGL:ää ja Lumisota WebGL 2:ta. Lätkä piirtää Canvas 2D:llä. Jos rinne ei käynnisty, muut valinnat pysyvät käytettävissä.

## Kehitys

Yksi `index.html` lajia kohti, [asennusmanifesti](manifest.webmanifest), paikalliset sovelluskuvakkeet, WebGL ja Canvas 2D pintakuvioille. Mallit, värit, hahmo ja maisema syntyvät tämän hakemiston koodista. Peli ei tarvitse käännöstä, ulkoisia kirjastoja, ladattavia kuvia tai ääntä. Kehityspalvelimen voi käynnistää repon juuressa komennolla `python3 -m http.server 8000`. Avaa `http://localhost:8000/kuura/`.

- `rinne` vastaa fysiikasta, tempuista ja pisteistä. `kuva` piirtää rinteen, hahmon, hiukkaset ja kameran. `talvipelit` liittää valikon, kellon, syötteen ja mittarit yhteen.
- [Tila](TILA.md) ja [animaatioiden jatkotyö](ANIMAATIOT.md) kuvaavat rajat ja tarkistukset.

## Testit

Tarvitaan Node.js, Playwright ja sen Chromium tai WebKit. Testikomentojen lähtöpaikka on repon juuri.

```sh
sh kuura/testit/aja.sh
WEBKIT=1 sh kuura/testit/aja.sh
LIVE=1 node kuura/testit/selain.cjs
KUURA_URL=https://kasibanaani.github.io/P-iv-kartta/kuura/ node kuura/testit/selain.cjs
```

`CHROMIUM` voi osoittaa paikalliseen selaimeen. `SHOTS` on valinnainen kuvien tiedostopolun alku, käytä absoluuttista polkua repon ulkopuolelle. [Yhteistesti](testit/valikko.py) avaa kaikki kolme lajia ja tarkistaa paluut myös julkaistulta sivustolta valinnalla `--live`.

Rinnetesti vertaa keskilinjaa, molempien sivujen hyppyreitä, reunoja ja eri alastuloja. Se mittaa kaarteen vauhtivaikutuksen ja kameran iskun keston. Selaintesti tarkistaa myös kameran suunnan ja etäisyyden, säätöjen tallennuksen ja palautuksen sekä katselun jatkumisen hypyn yli. Selainkoe avaa pelin normaalisti, lukee laskun tilaa, ohjaa kelloa ja jättää osan väliruutujen piirtokutsuista väliin. Se ei aseta pisteitä, sijaintia tai nopeutta. Chromiumissa kaksi kosketusta kulkee selaimen CDP-syötteen kautta, WebKitissä PointerEvent-tapahtumina. `LIVE=1` pelaa oikealla ruutukellolla maaliviivan yli ja aloittaa uuden laskun. Julkisella osoitteella testi vertaa myös sivun tavut paikalliseen tiedostoon.
