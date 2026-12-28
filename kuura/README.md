# Kuura · Talvipelit

[Avaa valikko](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Lähde suoraan laskuun](https://kasibanaani.github.io/P-iv-kartta/kuura/#rattikelkka)

Valikossa on kolme lajia. Takaisin pääset kesken pelin nuolesta. [Lumisodassa](../lumisota/TILA.md) sinä ja kaveri pelaatte kahta vastustajaa vastaan. Valitse minuutin ottelu tai tutki Kivitorin ympäristöä Vapaa-tilassa ilman aikarajaa. Kameraa, karttaa ja peukalo-ohjausta voi säätää tauolla. [Lätkässä](../talvilatka/TILA.md) Halla ja Hehku kohtaavat 90 sekunnin ottelussa.

[Suunnitelma ja ohjeet animaatioiden viimeistelyyn](SUUNNITELMA.md)

## Rattikelkka

Valitse **Rattikelkka** ja tähtää oranssien lippujen väliin. Kuuravaaran rinteen pituus on 1,6 km ja korkeusero 495 m. Rinne antaa vauhdin ja nostaa kelkan ilmaan. Vaihtele temppuja ja laskeudu jalaksille. Kaikki temput ovat käytettävissä ensimmäisestä laskusta lähtien.

Kuuravaara on 1,44 km leveä. Kokeile ensin suoraa laskua, jolloin ensimmäinen hyppy tulee 58 metrin kohdalla. Seuraavalla laskulla suuntaa pitkässä loivassa kaarteessa oikealle Hissilehtoon tai käänny jyrkemmin kohti Itäseinän kumpuja. Vasemmalla Lumikuru mutkittelee sinivihreiden viirien välissä. Sen takana ovat Kallioselkä ja Tuulilaki. Kaikki linjat päättyvät Järvikylään leveälle maaliviivalle. Jäljellä oleva matka mitataan suoraan rinnettä alas.

## Pelaaminen

Toiminto | Puhelin tai hiiri | Näppäimistö
---|---|---
Käänny | Liu’uta ruudun vasemmalla puolella sivulle. Nosta sormi oikaistaksesi. | ← ja → tai A ja D, Shift loiventaa käännöstä
Katso sivulle | Aloita vaakaveto lumella oikealla puolella. Nosta sormi palauttaaksesi kameran. | J ja L
Kallista ilmassa | Vedä vasenta sormea ylös painaaksesi keulaa tai alas nostaaksesi sitä. | W ja S
Etusaltti | Pyyhkäise oikealla ylös | ↑
Takavoltti | Pyyhkäise oikealla alas | ↓
Kierre | Pyyhkäise oikealla vasemmalle tai oikealle | Q ja E
Kotka | Napauta oikealla | Välilyönti
Tauko tai ohjeet | Taukopainike, sitten kysymysmerkki | Esc tai P avaa tauon
Uusi lasku | Tauolta tai maalin jälkeen **Uusi lasku** | R kesken laskun

Kumpikin peukalo voi olla ruudulla yhtä aikaa. Ensimmäinen kosketuskohta on ohjauksen keskikohta. Lyhyt veto säilyttää vauhdin. Pitkä veto vie sivuluisuun, kääntää tiukemmin ja jarruttaa lumella. Ilmassa jatkat irtoamissuuntaan. Lumella alkanut kameraveto jatkuu hypyn yli. Nosta oikea peukalo ja aloita uusi ele temppua varten. Hiiri käyttää samoja ruudun puoliskoja.

**Säädöt** löytyvät valikon kysymysmerkistä ja laskun aikana suoraan tauolta. Vieritä alas pienellä näytöllä. Tauon ulkopuolelle napauttaminen jatkaa laskua. Valinnat tallentuvat heti.

Säätö | Vaikutus | Oletus
---|---|---
Ohjausherkkyys | Suurempi arvo lyhentää peukalon tai hiiren liikematkaa. | 3/5
Kameran herkkyys | Sivulle katsomisen herkkyys ja kameran liikkeen nopeus. | 3/5
Suunnan seuranta | Pienin arvo säilyttää enemmän näkymää alamäkeen. Suurin seuraa kulkusuuntaa myös luistossa. | 4/5
Kameran etäisyys | Perusetäisyys 6,35–10,45 m. Vauhti ja ilmalento vievät kameraa vähän taaksepäin. | 3/5 eli 7,16 m

**Oletukset** palauttaa taulukon arvot. Ennätystä ja vanhoja säätöjä voi käyttää sellaisinaan. Kolme aiempaa säätöä tallentuvat edelleen avaimeen `kuura:rattikelkka:saadot:1` ja seuranta erikseen avaimeen `kuura:rattikelkka:seuranta:1`. Vähennetty liike poistaa kameran kallistumisen, hypyn kamerajouston, tärähdyksen ja alastulon sivuheilahduksen.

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

Kokeile nykyisellä kuvakkeella avaamalla Rattikelkka, kääntämällä puhelinta laskun aikana ja palaamalla nuolesta. Avaa sitten Lumisota ja Lätkä samasta valikosta ja palaa kummastakin nuolesta. Jos selaimen osoitepalkki ilmestyy, tarkista näkyikö se jo käynnistyksessä vai vasta tietyn lajinvaihdon kohdalla. iOS:n tilapalkki ja kotinäytön osoitin voivat näkyä myös verkkoapissa.

- Valikko on `../kuura/`. Se avautuu ilman parametreja. Suora pelilinkki on `../kuura/#rattikelkka`.
- [Lumisota](https://kasibanaani.github.io/P-iv-kartta/kuura/#lumisota) ja [Lätkä](https://kasibanaani.github.io/P-iv-kartta/kuura/#talvilatka) pysyvät Kuuran sovellusalueella. Pelin nuoli palauttaa samaan valikkoon. Myös vanhat suorat osoitteet `../lumisota/` ja `../talvilatka/` toimivat. Pelien välillä ei siirry pelitilaa.
- Manifestin tunniste, sovellusalue ja aloitusosoite osoittavat edelleen samaan `kuura/`-hakemistoon. Verkkoapissa lajin vaihto korvaa nykyisen osoitteen loppuosan. Paluu sulkee kehyksen ja palauttaa valikon samassa dokumentissa. Tavallisessa selaimessa myös selaushistorian taakse- ja eteenpäin-painikkeet toimivat.
- Lajilinkit ovat suoraan valikossa. Rattikelkka käyttää WebGL:ää ja Lumisota WebGL 2:ta. Lätkä piirtää Canvas 2D:llä. Jos rinne ei käynnisty, muut valinnat pysyvät käytettävissä.

## Kehitys

Yksi `index.html` lajia kohti, [asennusmanifesti](manifest.webmanifest), paikalliset sovelluskuvakkeet, WebGL ja Canvas 2D pintakuvioille. Mallit, värit, hahmo ja maisema syntyvät tämän hakemiston koodista. Peli ei tarvitse käännöstä, ulkoisia kirjastoja, ladattavia kuvia tai ääntä. Kehityspalvelimen voi käynnistää repon juuressa komennolla `python3 -m http.server 8000`. Avaa `http://localhost:8000/kuura/`.

- `rinne` vastaa fysiikasta, tempuista ja pisteistä. `kuva` piirtää rinteen, hahmon, hiukkaset ja kameran. `talvipelit` liittää valikon, kellon, syötteen ja mittarit yhteen.
- `snow(s,x)` on yhteinen pinta simulaatiolle ja lähimaastolle. `terrain(s,x)` sisältää suuret muodot. `s` kasvaa laaksoon, `x` itään. Lähiverkon ruutu on 1, 2 tai 4 metriä etäisyyden mukaan. Kaukokuva käyttää 16 metrin ruudukkoa.
- Mittaa canvasin CSS-koko juuri ennen piirtoa. Molemmat projektiokertoimet johdetaan samasta kuvasuhteesta. Piirtotarkkuus sopeutuu laitteen pikselitiheyteen ja piirtonopeuteen. Pelialue torjuu selainzoomauksen. Valikoiden suurennus ja tauon sisäinen vieritys säilyvät.
- [Tila](TILA.md) ja [animaatioiden jatkotyö](ANIMAATIOT.md) kuvaavat rajat ja tarkistukset.

## Testit

Tarvitaan Node.js, Playwright ja sen Chromium tai WebKit. Yhteistesti käyttää Pythonin Playwrightia. Testikomentojen lähtöpaikka on repon juuri.

```sh
sh kuura/testit/aja.sh
WEBKIT=1 sh kuura/testit/aja.sh
LIVE=1 node kuura/testit/selain.cjs
KUURA_URL=https://kasibanaani.github.io/P-iv-kartta/kuura/ node kuura/testit/selain.cjs
python3 kuura/testit/valikko.py
python3 kuura/testit/valikko.py --webkit --profiili
python3 kuura/testit/valikko.py --live
```

`CHROMIUM` ja Pythonin `CHROMIUM_BIN` voivat osoittaa paikalliseen selaimeen. `SHOTS` on valinnainen kuvien tiedostopolun alku, käytä absoluuttista polkua repon ulkopuolelle. [Yhteistesti](testit/valikko.py) avaa kaikki kolme lajia ja tarkistaa paluut myös julkaistulta sivustolta valinnalla `--live`.

Valinta `--profiili` avaa saman väliaikaisen levyprofiilin kahdesti, simuloi `navigator.standalone`-tilan ja tarkistaa asetukset ja molemmat paluut. Yhdistä tarvittaessa `--live`- ja `--webkit`-valintoihin. Testi käyttää erillistä profiilia pelaajan tietojen suojaamiseksi.

Rinnetesti vertaa seitsemää linjaa, Lumikurua, eri jyrkkyyksiä, luistoa ja alastuloja. Selaintesti mittaa piirtäjän käyttämän kulman ja etäisyyden, kameran liikkeen ja vähennetyn liikkeen. Kesken saman laskun testi vaihtaa näyttökokoa, projisoi oikean kelkkamallin ja vertailuympyrän CSS-pikseleihin ja tarkistaa mittasuhteet. Selainkoe avaa pelin normaalisti, lukee laskun tilaa, ohjaa kelloa ja jättää osan väliruutujen piirtokutsuista väliin. Se ei aseta pisteitä, sijaintia tai nopeutta. Chromiumissa kaksi kosketusta kulkee selaimen CDP-syötteen kautta, WebKitissä PointerEvent-tapahtumina. `LIVE=1` pelaa oikealla ruutukellolla maaliviivan yli ja aloittaa uuden laskun. Julkisella osoitteella testi vertaa myös sivun tavut paikalliseen tiedostoon.
