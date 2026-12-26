# Paju ja Kajokoski

26.12.2026 · v1.0 · [Avaa peli](https://kasibanaani.github.io/P-iv-kartta/pandaseikkailu/)

Ensimmäinen pelattava saari. Työnimi, Paju ja sen eläinystävät ovat tämän toteutuksen ehdotuksia. Itsenäinen WebGL 2 -peli. Piirto perustuu Tuhkajäbän ja Lautturin sileään vaihtoehtoon. Matriisit, aurinkovarjo, matkan mukaan kääntyvä kamera ja peukalo-ohjaus on sovitettu näistä peleistä. Mallit, värit, saari, tehtävät ja äänitehosteet on tehty tätä peliä varten. Ei musiikkia eikä ulkoisia latauksia.

## Kokeile

- Liiku vasemmalta. Oikean puolen napautus tekee bō-sauvan taikarenkaan. Sivupyyhkäisy valitsee pyörimissuunnan, ylös pomppaa, alas ulottuu pisimmälle. Paluu vedon alkuun peruu sen.
- Vasen täpäytys tai kameranappi kääntää kuvan Pajun suuntaan. Kameranapin pito vaihtaa automaattisen ja käsin kääntyvän kameran. Pienkartta avaa saarikartan.
- Tietokoneella WASD, hiiri tai E, nuolinäppäimet, Q, M ja Esc.
- Kesytä viisi pörröä ja kävele kolmen kukan luo. Kultavöinen tarvitsee kaksi taikarengasta. Pörrön loikka kimmottaa Pajun takaisin. Retki voi jatkua voiton jälkeenkin. Saarella on kuusi vapaaehtoista kidetähteä.
- Oma avain `pandaseikkailu.kajokoski.v1`. Automaattitallennus muistaa Pajun paikan, kameran, valinnat ja pysyvän edistymisen. Kesken jäänyt hyppy, kesyttämättömien pörröjen tarkat paikat ja ensimmäinen osuma kultavyöhön eivät tallennu. Kopion voi viedä ja palauttaa taukovalikon kautta tiedostona tai tekstinä.

## Tarkistus

Aja repon juuresta `sh pandaseikkailu/testit/aja.sh` (Node ja Playwright). `WEBKIT=1` valitsee WebKitin, `CHROMIUM` selaimen polun ja `SIZES=390x844,320x568` koot. `LIVE=1` tarkistaa myös julkaistun sivun tavut. Modern Web Guidance · drag.

Moottoritesti kulkee alkupaikalta kaikkiin kukkiin, molemmille silloille ja kaikkiin kuuteen löytöön. Se tarkistaa myös vastusreaktiot, käännöt, saaren reunan ja tallennuksen palautuksen.

Peliajon lisäksi aloitus, liikkuminen, pienkartta, tauko ja pelin palautus tarkistettiin tietokoneella Playwrightissa (WebKit ja Chromium). WebKitin peukaloveto testattiin pointer-tapahtumilla ja Chromiumin kahden sormen ele kosketusemuloinnilla. Työpöydällä mukana myös näppäimistö ja hiiri. Pilvikoneen ohjelmistopiirrossa ruutuväli vaihteli paljon ja ajo oli välillä hyvin hidasta. Tulokset eivät mittaa iPhonen nopeutta.

## Seuraava kokeilu

Oikealla iPhonella ovat vielä auki Safari ja kotinäyttö, kahden peukalon tuntuma, äänet, lämpeneminen ja ruudunpäivitys. Arvioi ensin kameran kääntöä ja sitä, hahmottuuko kukkien herättäminen ilman ohjetta. Muiden alueiden sisältö on avoin.

## Emilin kommentit
