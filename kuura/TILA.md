# Kuura · Talvipelit

Päivitetty 28.12.2026 · Kuuravaaran sivurinteet, luisto ja kamera · [Suunnitelma ja ohjeet Claudelle](SUUNNITELMA.md) · [Valikko](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Suoraan rinteeseen](https://kasibanaani.github.io/P-iv-kartta/kuura/#rattikelkka)

## Tila

Rattikelkan Kuuravaara on nyt 1 440 m leveä. Laaksoon on 1 600 m ja korkeuseroa 495 m. Vasemmalla on mutkitteleva, enimmillään 10,8 m syvä Lumikuru ja kauempana Tuulilain kallioita. Oikealla Hissilehdon jälkeen avautuu Itäseinän kumpualue. Putoavien rinteiden sijainti, vietto, harjanteet ja 103 hyppyriä riippuvat sekä pitkittäisestä että poikittaisesta sijainnista. Lähiverkko ja kelkka käyttävät samaa korkeuspintaa. Kaikilta suunnilta pääsee Järvikylän maaliviivalle. Ulkoreunassa lumipenkka ja pehmeä suunnanmuutos estävät ajon ulos. Metsäsaarekkeet ja kivet ovat maisemaa ja väistyvät näkymästä lähietäisyydellä.

Painovoima antaa vauhdin paikallisen laskusuunnan mukaan. Lyhyt peukaloveto pitää vauhtia yllä. Pitkä veto irrottaa perän ja lisää kaarrevastusta luiston neliön mukaan. Ilmalennossa sekä sivu- että etenemisnopeus jatkuvat irtoamisesta. Laskeutumiskulmaan vaikuttavat myös rinteen sivukaltevuus ja kelkan asento. Huono alastulo hidastaa seuraavaa hyppyä.

Matala takakamera seuraa kelkan kulkusuuntaa. Seurannan voimakkuus, kameran herkkyys, etäisyys ja ohjausherkkyys ovat erilliset. Oikean puolen vaakaveto katsoo sivulle lumella. Laskussa ohjeen saa tauon kysymysmerkistä. Säädöt näkyvät suoraan vieritettävällä tauolla. Ulkopuolelle napauttaminen jatkaa laskua. Korkean tai vinon alastulon isku ja keinahdus vaimenevat 320 millisekunnissa. Vähennetty liike poistaa nämä, kameran jouston ja sivukallistuksen.

Hahmo, rattikelkka, lumi, hyppyrit, metsä, hissi, vuoret ja kylä ovat itse mallinnettuja. Ohjata voi kahdella peukalolla, hiirellä tai näppäimistöllä. Neljä tempputyyppiä, kierteen molemmat suunnat, vaihtelua palkitseva pisteytys ja paikallinen ennätys ovat käytössä heti. Pelissä ei ole musiikkia, lukituksia eikä uraa.

Kuura pysyy samassa ikkunassa kaikissa lajeissa. [Manifesti](manifest.webmanifest) rajaa sovelluksen polkuun `kuura/`. [Lumisota](../lumisota/TILA.md) ja [Lätkä](../talvilatka/TILA.md) käynnistyvät reiteillä `#lumisota` ja `#talvilatka`. Pelin nuoli palauttaa yhdellä painalluksella samaan valikkoon. Vanhat lajiosoitteet, ennätys ja lajien omat säädöt säilyvät. Lumisodan Kivitorilla voi valita minuutin ottelun tai liikkua vapaasti. Jos rinteen WebGL-piirto ei käynnisty, muut linkit toimivat edelleen. Laajennukset, työhaarat, vastuut ja animaatioiden suunnat on koottu [suunnitelmaan](SUUNNITELMA.md).

[Ohjaus, tiedostot ja testikomennot](README.md) · [Rattikelkan animaatiot](ANIMAATIOT.md)

## Animaatiot ja syötteet

- `#talvipelit` hallitsee näkymiä `home`, `ride`, `pause`, `guide`, `prefs` ja `end`. Vasen veto tai nuolet ohjaavat kelkkaa. Ilmassa vasen pystysuuntainen liike säätää asentoa, oikean puolen pyyhkäisy tai napautus käynnistää tempun. [Näppäimet ja eleet](README.md#pelaaminen).
- `#rinne` omistaa liikkeen, ilmalennon ja pisteet. `#kuva` lukee asennon funktiolla `poseFor(p,time,menu)`. Aika on sekunteina, kulmat radiaaneina ja alamäki kulkee +Z-suuntaan. Tauolla kuva pysähtyy.
- Vaihdettavia ovat kelkan malli `snowRacer`, hahmo `boy`, värit sekä lumi ja jäljet `spray`. Katso [asentokentät ja työtapa](ANIMAATIOT.md) ennen vaihtoa. Säilytä ohjaus sekä fysiikan 120 Hz:n askel.

## Tarkistettu

- [Rinnetesti](testit/rinne.cjs) ajoi seitsemän vakiolinjaa, Lumikurun, 24 mutkittelevaa laskua ja toistuvat kovat alastulot maaliin. Erillisessä 180 laskun kokeessa muuttuvat ohjausjaksot, temput ja kallistukset eivät jumittaneet kelkkaa tai vieneet sitä rajojen yli. Keskellä 15 hyppyä, 70,63 s. Lumikurun koe vietti kurussa 50,5 s.
- 400 metrin etenemän kohdalla ohjausvoimakkuudet 0,50, 0,78 ja 0,92 johtivat 111, 228 ja 368 m lähtöpisteestä itään. Täydellä ohjauksella länteen päästiin 464 m sivuun. Saman 276–315 m osuuden koenopeus nousi lähtövauhdista 61,2 km/h lännessä 71,8 ja idässä 104,5 kilometriin tunnissa.
- Samasta alkutilasta 112 askelta lumella tuotti suoralla 73,9 km/h, loivassa käännöksessä 73,6 ja täydessä luistossa 65,0 km/h. Ensimmäisen hyppyrin puhdas, vino ja kova alastulo tuottivat 71,2, 60,5 ja 41,3 km/h. Seuraavat lennot kestivät 2,21, 2,10 ja 1,95 s.
- [Selaintesti](testit/selain.cjs) pelasi Chromiumissa ja WebKitissä hiirellä, näppäimistöllä ja kahdella kosketuksella. Viisi temppuelettä, temppusarja, kesken jäänyt voltti, maali, ennätys ja uusinta. Kaksi peräkkäistä takavolttia eri hypyissä antoi 390 ja 272 p, koko lasku 2 162 p. Täydellä vasemmalla −51° kulkusuunta ja −48° kamera, oikealla 46° ja 44°. Vinon alastulon heilahdus 3,8° ja vähennetyllä liikkeellä 0°, sama vauhti.
- Saman laskuhetken kääntö 844 × 390 → 390 × 844 → 568 × 320 → 320 × 568 → 844 × 390. Oikeista mallipisteistä ruudulle projisoitu kelkan ja kuskin mittasuhde vaihteli alle 1,4 %. Kameraan päin olevan vertailuympyrän suhde 1,000. Tila, suunta ja peliaika säilyivät. Chromiumissa myös pikselitiheyden vaihdot 1 → 3 → 2. Lisäksi kääntö ilmassa ja tauon sulkeminen ulkoa ilman temppua. Chromiumissa monikosketus, nipistys ja vieritys CDP-syötteinä. WebKitissä monikosketus PointerEvent-tapahtumina, eleiden esto tapahtumakokeella ja paneelin vieritys ohjelmallisesti. Kolmoisnapautus kummallakin.
- [Yhteistesti](testit/valikko.py) tarkisti molemmissa selaimissa myös 1280 × 720 ja 1440 × 900. Kaikissa kuudessa koossa kelkan käännös, lumipallon heitto, kiekkosyöttö ja paluut. Manifesti, kuvakkeet, vanhat suorat osoitteet, sovellusikkunan säilyminen ja selaushistoria. Lisäksi kaksi käynnistystä samalla väliaikaisella levyprofiililla kummassakin selaimessa. Simuloitu `navigator.standalone`, aiempi ennätys ja säädöt, uusi seuranta sekä lajinvaihto ja paluu ilman ylimääräistä ikkunaa tai historia-askelta.
- Chromiumin omalla kellolla kaksi täyttä laskua ja uusinnat. Kotka ensimmäisestä hypystä, 15 puhdasta alastuloa, 900 p, 70,6 s peliaikaa ja 133 km/h huippu. Testikoneella ilman laitteistokiihdytystä 87 s todellista aikaa, neljän sekunnin otoksissa 11 ja 14 ruutukutsua sekunnissa. Ohjelmistopiirto hidasti laskua. Puhelimen suorituskykyä ei voi päätellä näistä luvuista.
- Modern Web Guidance, responsive-design, form-factor-adaptation, stack-drill-down ja physics-based-easing. Kosketuskohteet, turvarajat ja liikkeen vaimennus.

## Ei tarkistettu

Oikean iPhonen Safari, kotinäytön tila, laitekohtaiset näyttöreunat, pitkän pelisession suorituskyky ja kahden oikean peukalon tuntuma.

## Seuraavaksi

Avaa Kuura nykyisestä Koti-valikon kuvakkeesta [testiohjeen mukaan](README.md#kotinäyttö-ja-linkit) ja testaa, pysyykö ikkuna ilman selaimen palkkeja kaikissa lajeissa. Tarkista puhelimella molempien peukaloiden yhteispeli, kameran palautuminen ja alastulon luettavuus eri etäisyyksillä. Animaatioiden viimeistelyohje on ANIMAATIOT.md:ssä. Mahdollisia myöhempiä vaiheita ovat uudet laskuvälineet ja uratila.

## Avoimet kysymykset

Ei ensimmäisen version käyttöä estäviä päätöksiä.

## Emilin kommentit
