# Viimeinen kuulutus · Rautatientori

25.12.2026 · Uusi pikseliversio korvaa edellisen pelin [samassa osoitteessa](https://kasibanaani.github.io/P-iv-kartta/rautatientori/).

- Rajattu, kuviteltu Rautatientori piirtyy 280 pikselin levyiselle kankaalle suoraan index.html:n koodista. Märkä kiveys, aseman valot, ratikka, metron portaat, keltatakkinen hahmo, zombit ja tela-auraksi vaihdettu raivaaja. Vanha WebP-kuvitus poistettu.
- Vasen tatti liikuttaa, tähti ampuu ja nuoli väistää. Kameran napautus kääntää näkymän hahmon taakse, sivupyyhkäisy samasta napista kääntää 45°. Tauosta saa kuvakulman 80–90° (oletus 86°), zoomin, käännösajan, ohjeet, äänet, uuden pelin sekä tallennuksen viennin ja tuonnin.
- Etsi maadoitin ratikasta tai kierrä raivaaja. Hae sulake keltaisesta autosta ja vie se asemalle. Länsipysäkki, 12 palaajaa, raivaaja, haavat, väistö, kaatuneet, kaksi loppua ja vapaa jatko. Kesken jäänyt matka on laitekohtainen (rautatientori.v1).
- `sh rautatientori/testit/aja.sh` testaa Chromiumissa tietokoneella 320 ja 390 pikselin mobiilinäkymät. Mukana vanha kulma-asetus, molemmat uudet rajat, kahden sormen ohjaus, tähtäys käännöksen jälkeen, esteestä vapautuminen, esineet, suojan purku, kuolema, valinnat ja tallennuksen palautus. Osassa testeistä asetetaan pelitilanne suoraan. Modern Web Guidance -paketin ajo estyi automaattisessa tarkistuksessa.
- Oikean iPhonen kuvataajuus, kosketustuntuma, ääni, tallennus, kotinäyttötila ja kaikki kiertoreitit jäivät tarkistamatta. Korkeusvaikutelma syntyy kuvakerroksista ja kulman muutos on tarkoituksella pieni. Ei vielä laajempaa kaupunkia.
- Seuraavaksi arvioidaan iPhonella tähtäys, näkyvyys ja vaikeus ennen seuraavaa korttelia. Avoinna etenemissuunta ja jatkotarinan valinnat.

## Emilin kommentit
