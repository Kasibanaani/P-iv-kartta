# Kuura · Talvipelit

Päivitetty 28.12.2026 · Kuuravaaran neljäs versio · [Valikko](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Ohjaus ja testit](README.md) · [Animaatiot ja jatkotyö Claudelle](ANIMAATIOT.md) · [Suunnitelma](SUUNNITELMA.md)

## Tila

Valitse **Kuuravaara** ja napauta välinettä. [Rattikelkka](https://kasibanaani.github.io/P-iv-kartta/kuura/#rattikelkka) liukuu pitkälle, [lumilauta](https://kasibanaani.github.io/P-iv-kartta/kuura/#lumilauta) luistaa sivuttain ja ponnistaa voimakkaasti, [minisukset](https://kasibanaani.github.io/P-iv-kartta/kuura/#minisukset) reagoivat ja tarttuvat lumeen nopeasti. Kaikki ovat heti käytettävissä omilla ennätyksillään. Vanhan ennätyksen ja neljän säädön avaimet säilyvät. Uusinta säilyttää välineen.

Rinne on 1 440 m leveä ja 1 600 m pitkä. Keskilinjan korkeusero on noin 643 m. Lumikurun seinämät, harjanteet, jyrkät pudotukset ja 103 hyppyriä käyttävät samaa korkeuspintaa kuin fysiikka. Järvikylän maaliviivalle voi laskea koko leveydeltä. Metsäsaarekkeet ja kivet ovat maisemaa. Laskija jatkaa irrotuksen jälkeen samaan suuntaan, kunnes rinteen vietto kääntää kulkua. Luiston vastus kasvaa jyrkästi ääriasennoissa. Kovan poikittaisluiston aikana kantti voi tarttua vauhdin pudotessa.

Vasemmalla ohjataan ja oikealla katsotaan sivulle tai napautetaan ponnistus. Ilmassa oikean peukalon vedot pyörittävät volttia ja kierrettä, vasen tekee sivusalttia tai hienosäätää keulaa. Liikkeet voi yhdistää. Pyörintä jatkuu vapautuksen jälkeen. Lyhyt vastaveto pysäyttää valitun akselin siihen kulmaan, johon se ehtii. Pidempi vastaliike vaihtaa suunnan. Väärä asento kaataa, vinon alastulon voi pelastaa ohjaamalla kohti lumen puoleista reunaa. Kaatunut lasku hylätään. Perusasennot, tasapainon haku, kaatuminen, lyhyt lumiroiske ja vauhtiviivat toimivat. Hahmon syvempi animaatiotyö on vielä edessä.

Matala takakamera, näytön käännön korjaukset, tauon vieritys ja ulkopuolelta sulkeminen säilyvät. Vähennetty liike poistaa kameran heilahdukset, vauhtiviivat ja linssiroiskeen. [Manifesti](manifest.webmanifest) rajaa sovelluksen polkuun `kuura/`. [Lumisota](../lumisota/TILA.md) ja [Lätkä](../talvilatka/TILA.md) pysyvät Kuuran ikkunassa reiteillä `#lumisota` ja `#talvilatka`. Muiden lajien tiedostot ovat ennallaan.

## Tarkistettu

- [Rinnetestissä](testit/rinne.cjs) kaikki välineet pääsivät suoraan maaliin. Kelkan, laudan ja suksien ajat olivat 60,61 / 70,40 / 63,30 s ja huippunopeudet 197 / 156 / 168 km/h. Kelkan pisin lento kesti 8,34 s. Kuusi erilaista linjaa päätyi maaliin välillä −680…681 m. 120 ennalta määrätyssä laskussa 108 maalia ja 12 hylättyä, ei jumituksia tai ylityksiä.
- Samalla lähtövauhdilla 276–315 m välillä lännessä 82,7 ja idässä 142,5 km/h. Sekunnin ohjaus suoralla, loivassa kaarteessa ja täydessä luistossa tuotti 80,7 / 80,6 / 71,4 km/h. Vapautushetkellä suunta oli 53°, 0,2 s jälkeen 52° ja kahden sekunnin jälkeen 44°.
- Ensimmäisen hypyn korkeus oli 7,39 m ja ajoitettuna 13,66 m. Kumpareella lentoaika kasvoi 1,37 → 2,45 s. Puhdas ja pelastettu vino alastulo jättivät vauhtia 77 ja 48 km/h. Väärä korjaus, ylösalainen osuma ja luistosta tarttuva kantti kaatoivat erikseen.
- Kaikilla välineillä 0,30 s täyden kierteen jälkeen 6,23 rad/s. Tästä 0,20 s vapaana 4,76 rad/s ja samalla ajalla vastavedolla 0,00 rad/s. Paikalleen poikittain jääminen kaataa. Ajelehtimisen ja kahden aktiivisen korjauksen jälkeen 7° puhdas alastulo, sama kuin suorassa hypyssä. Myös 53° sivukallistus pelastui lumella jokaisella välineellä.
- [Selaintesti](testit/selain.cjs) pelasi tietokoneen Chromiumissa ja WebKitissä hiirellä, näppäimillä ja kahdella simuloidulla kosketuksella. Viistovoltti, kotka, maali, uusinta ja erikseen säilyvät ennätykset 827 / 627 / 877 p. Kaksi kierrettä samassa hypyssä 230 ja 150 p. Aktiivinen vastakierto palautti 12° alastuloon kaikilla välineillä. Samasta 53° osumasta sekä pelastus että kaatuminen. Kameran heilahdus 8°, vähennetyllä liikkeellä 0°.
- Kääntö saman laskun aikana ja ilmassa, 844 × 390, 390 × 844, 568 × 320 ja 320 × 568. Laskijan projisoitujen mittasuhteiden vaihtelu alle 1,5 %, ympyrän suhde 1,000. Myös zoomauksen esto, tauko, vieritys, ulkopuolinen napautus ja tallennus. Chromiumissa CDP-monikosketus ja pikselitiheydet 1, 3 ja 2. WebKitissä PointerEvent- ja eletapahtumat sekä ohjelmallinen vieritys.
- [Valikkotesti](testit/valikko.py) kokeili kaikissa kuudessa koossa (myös 1280 × 720 ja 1440 × 900) kelkan ohjauksen, lumipallon heiton, kiekkosyötön ja paluut. Molemmissa selaimissa simuloitu verkkoappi kahdella käynnistyksellä samaan levyprofiiliin, aiempi 4 321 p kelkkaennätys, asetukset ja paluut.
- Chromiumin omalla kellolla kelkka maaliin ja uusinta. Yhdeksän hyppyä, 450 p, 60,6 s peliaikaa ja 72 s todellista aikaa. Ohjelmistopiirto hidasti peliä. Neljän sekunnin otos oli 13 ruutukutsua sekunnissa.
- Modern Web Guidance, responsive-design, form-factor-adaptation, stack-drill-down, physics-based-easing ja motion.

## Ei tarkistettu

Fyysinen iPhone, Safarin ja Koti-valikon palkit, kahden oikean peukalon tuntuma sekä laitteen ruutunopeus ja lämpeneminen pitkällä pelijaksolla.

## Seuraavaksi

Tarkista puhelimella ponnistuksen ajoitus ja tasapainon korjaus kaikilla välineillä [nykyisestä Koti-valikon kuvakkeesta](README.md#kotinäyttö-ja-linkit). Viimeistele polvien, käsien, huivin ja lumikontaktin liike [animaatio-ohjeen](ANIMAATIOT.md) mukaan.

## Avoimet kysymykset

Ei julkaisua estäviä päätöksiä.

## Emilin kommentit
