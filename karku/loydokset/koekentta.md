# Koekenttä 29.12.2026 · T

Vertailuversio `72e5d2c`. Päähaaran päivitys `b91ba7f` ei muuttanut Karkua. Tämä ajo kuvaa lähtötilannetta ennen R-, L- ja V-haarojen liittämistä. Aja vertailu jokaisen liitoksen jälkeen. Kuvia ei tallenneta repoon.

## Sama koe liittämisen jälkeen

Aja repon juuresta. Tarvitaan Git, Python 3, Node, Playwright ja sen Chromium. Käynnistä uusi testi erikseen vanhan sarjan lisäksi.

```sh
sh karku/testit/aja.sh
node karku/testit/koekentta.cjs
```

Jälkimmäinen kokoaa pelin osista tilapäiskansioon ja lukee alkuperäisen pelin Gitistä. Käytä tarvittaessa `VERTAA=/polku/ennen.html` tai `VERTAA=<commit>`, jos vertailuversio puuttuu matalasta kloonista. `PELI=/polku/koottu.html` valitsee tutkittavan tiedoston. `KUVAT=/polku/tyhja-kansio` ohjaa kuvat omaan kansioon. Käytä eri kansiota kullekin ajolle.

Yksittäiset uusinnat onnistuvat samalla komennolla lisäämällä loppuun `--kuorma` tai `--muisti`. Kumpikaan ei yksin korvaa koko vertailua.

Vertaa tuloskansiossa kuvia, joiden nimet alkavat sanoilla `ennen`, `nyky` ja `tuleva`. Nimen numerot ovat tie, metrit alusta ja valo (0 ilta, 0.5 hämärä, 1 yö). Nykyajan kuvan ja kameran tulee vastata lähtöä. Tarkista erikseen reitin näkyminen, hahmo, rakennusten pohjat, siluetit ja siirtyminen kaukomalleihin. Pelkkä kuvien erilaisuus ei takaa ilmeen laatua.

## Lähtötulos

Testasin Chromiumilla (158.0.8127.0) ja WebKitillä (26.5). Uuden testin viimeinen rivi oli `Koekenttä läpi`. Chromiumin ensimmäisessä täydessä ajossa kuvat otettiin ennen kuormamittausta. Uusin mittaukset erillään ja ajoin lopullisen testin kokonaan WebKitillä. Vanhan sarjan virheet on eritelty alla.

- Kartta vastasi lähtöä nykyajassa, tulevaisuudessa ja paluussa. Vertailussa olivat neljä tieviivaa, 69 rakennusta, törmäyspohjat, 9 015 puu- ja kivikohdetta, joki, kiinteät maamerkit, kaiteet ja rampit sekä kahdeksan karttatasoa, joissa on kussakin 564 721 ruutua. Raunioiden törmäyskorkeudet verrattiin ilmoitettuihin mittoihin. Mallien todellisia ylimpiä pisteitä koe ei mittaa.
- Molemmilla selaimilla nykyajan kaikki kuusi PNG-paria vastasivat toisiaan tavulleen, kun vertasin saman selaimen kahta ajoa. Pellon, kylän, sillan tulotien ja metsäpolun sekä hämärän ja yön kuvissa ei muuttunut yksikään pikseli. Kylässä ja sillan tulotiellä tulevaisuuden esimerkkitalot olivat samoilla tonteilla. Pellolla ja metsäpolulla selvin ero oli hahmon asu. Myös kylän hämärä- ja yökuvissa tie erottui talojen välistä.
- Oletuslinkki avasi nykyajan ja ensimmäisen hahmon. `?aika=tuleva&hahmo=toka` avasi tulevaisuuden ja toisen hahmon samalla valikolla. Tuntemattomilla valinnoilla avautui nykyhetki. Testi seurasi tilaa pelissä, maailmassa ja piirrossa sekä hahmokortin tunnusta.
- Kokeilussa jatkoin sillalta, vaihdoin lauman kokoa ja ääniasetusta sekä aloitin uuden paon. Alkuperäinen `karku:v1` pysyi tavulleen samana. Uudelleenlataus ja paluu tavalliseen osoitteeseen palauttivat asetukset, ennätykset ja jatkopaikan. Koe käytti omaa testiprofiilia.

### Piirtokuorma

Kaukaisin kamera, 34 zombia aseteltuna lähistölle, 844 × 390, pikselisuhde 2. Chromiumin ja WebKitin mittaamat enimmäismäärät olivat samat jokaisessa 20 ruudun otoksessa. Rajat ovat 310 kutsua, 560 000 kolmiota tiellä ja 580 000 metsäpolulla. Piirtolistojen laskenta ilman väliruutujen piirtämistä ei mittaa puhelimen kuvataajuutta. Kolmiokaistassa lasketaan n − 2 kolmiota kutakin instanssia kohti. Alkuperäinen kuvatyökalu jakaa myös kaistan kärkimäärän kolmella ja pyöristää tuloksen tuhansiin.

| Paikka ja metrit | Nyky, kutsut | Nyky, kolmiot | Tuleva, kutsut | Tuleva, kolmiot |
|---|---:|---:|---:|---:|
| Solatie 560 | 282 | 492 475 | 282 | 493 835 |
| Solatie 760 | 289 | 500 614 | 289 | 501 486 |
| Kylä 975 | 290 | 532 090 | 290 | 527 776 |
| Serpentiini 1 500 | 263 | 485 352 | 263 | 485 352 |
| Peltotie 330 | 241 | 411 187 | 241 | 411 187 |
| Metsäpolku 250 | 277 | 551 704 | 277 | 551 772 |
| Rantatie 380 | 263 | 459 682 | 263 | 459 716 |

Vertailuksi alkuperäinen `node tyokalut/kuvaa.cjs karku kuorma --tiedosto "$PELI"` antoi tiellä nykyajalle 290 kutsua ja noin 532 000 kolmiota, lisävalinnoilla `--aika tuleva --hahmo toka` 290 ja noin 528 000. Metsäpolulla tulos oli 279 ja noin 556 000 molemmissa. Nykyajan ensimmäinen yritys ylitti latauksen 30 sekunnin aikarajan, uusinta onnistui. Työkalujen aloitusruudut ja kolmiolaskenta eroavat hieman. Vertaa saman työkalun tuloksia keskenään. Alkuperäinen työkalu näyttää molemmille maastoille 580 000 kolmion rajan. Tarkista tiellä aina myös tiukempi 560 000 kolmion raja, jonka uusi testi valvoo automaattisesti.

## Havainnot ja rajat

- **Osoitevalinnat toimivat myös erikseen jo lähtöversiossa.** `?aika=tuleva` käynnistää tulevaisuuden ensimmäisellä hahmolla ja `?hahmo=toka` nykyajan toisella. Valikossa ei ole valintaa. Koe tulostaa nämä havainnot erikseen. Jos molemmat parametrit täytyy vaatia yhdessä, muutos kuuluu [ytimelle](../osat/ydin/ohjaus.js#L22).
- Alkuperäinen `sh karku/testit/aja.sh` päättyi ensimmäisellä ja toisella kerralla riviin `VIRHEITÄ`. Molemmissa pako 4/4, muu logiikka 33/33 ja `vartio läpi`. Ensimmäisellä kerralla `ikkunat`, `tietokone` ja selaimen `kuorma` ylittivät 20 s odotuksen. Laskenta-askel oli 1,037 ms (raja alle 0,5 ms). Toisella kerralla askel oli 0,497 ms. Seitsemän selaintestiä ylitti 20 s latausajan ja kuormakokeessa kylän mediaani oli 9,2 ms (raja alle 8 ms). Koneella oli suuri kuorma.
- Yksittäin uusittaessa `tietokone` päättyi riviin `Kaikki läpi`. `ikkunat` ylitti taas 20 s sivun uudelleenlatauksessa (`selain.cjs` rivi 161). `kuorma` päättyi riviin `VIRHEITÄ`, koska laskenta-askel oli 0,909 ms. Samalla selaimen kuormakoe läpäisi kaikki ehdot ja kylän mediaani oli 3,3 ms.
- Tuoreen päähaaran liittämisen jälkeen `sh karku/testit/aja.sh` päättyi riviin `VIRHEITÄ`. Pako 4/4, muu logiikka 33/33 ja `vartio läpi`. Laskenta-askel 0,343 ms. `ajo` ja `kamera` menivät läpi. `lento`, `ikkunat`, `tietokone` ja `ajat` ylittivät 20 s jo sivua avattaessa. Selaimen kuormakokeessa kylän mediaani oli 11,5 ms.
- `jalan` sai ensimmäisen lyönnin tunnukseksi `null` (`selain.cjs` rivi 121). Sama kohta meni läpi ensimmäisessä koko sarjan ajossa. Myös erillinen `sh karku/testit/aja.sh jalan` päättyi riviin `Kaikki läpi`. Peli tulkitsee paikallaan pysyvän napautuksen lyönniksi vain alle 270 ms kestävällä kosketuksella. Epäonnistuneen eleen kestoa ei mitattu, joten syy jäi avoimeksi.
- Ensimmäisessä testiluonnoksessa tiepisteen viittaus omaan tiehensä esti vertailun. Vertailu käyttää nyt viitteen tilalla tien tunnusta. Kuvien ottaminen ennen kuormamittausta muutti nykyajan kolmiomääriä paikoittain 20–80 kolmiolla. Lopullinen testi aloittaa mittaukset aina puhtaassa istunnossa. Uuden kuvakokeen toimintojen odotusraja on 120 s hitaalla ohjelmistopiirrolla. Vanhojen testien aikarajoja ei muutettu.

[WebKit, pako ja lento](webkit.md). Oikea iPhone ja sormituntuma jäävät tarkistettaviksi.
