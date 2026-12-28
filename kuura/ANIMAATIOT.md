# Kuuravaaran animaatiot ja koodin kartta

[Kuura](https://kasibanaani.github.io/P-iv-kartta/kuura/) → **Kuuravaara**. Emilin linja (28.12.2026): elävännäköistä, hallittavaa ja palkitsevaa, saa olla vähän överiä. Hahmo on 10-vuotias poika, mutta kuva ei saa olla lapsellinen. Lautturi on vaikuttavuuden malli. Kaikki muodot ja pinnat syntyvät koodista.

## Kolme osaa

Kaikki on tiedostossa `kuura/index.html`. Yksiköt ovat metri, sekunti ja radiaani. +X oikealle, +Y ylös, +Z laaksoon (`p.s`).

1. `#rinne` ratkaisee fysiikan 120 kertaa sekunnissa. `advance(p,dt,input)` saa akselit `steer, pitch, yaw, roll` ja pidon `hold`. `tap` ponnistaa, `trick(p,key,side,keep)` aloittaa tempun ja `steady(p)` oikaisee. Ei piirtoa eikä selainta.
2. `#kuva` lukee tilan ja piirtää. Se ei muuta laskua. `jousto(p,reduced)` antaa tärähdyksen, kallistuksen ja kellon nopeuden `tempo`.
3. `#talvipelit` hoitaa valikon, kellon, eleet ja mittarit. `simulate` hidastaa fysiikan kelloa `tempo`-arvolla, ohjaus luetaan silti joka ruudulla.

## Laskun tila piirrolle

Kenttä | Merkitys
---|---
`p.track, yaw, bank, roll, lean, slip` | Kulkusuunta, välineen suunta, rinteen sivukaltevuus, kallistus, pehmennetty ohjaus ja luisto.
`p.carve` | `load` lataus 0–1, `chain` ketju, `at, value, power` viimeisin palkinto.
`p.air` | `t / total` vaihe, `height`, `peak`, `omega` kulmanopeus, `mode` (`spin`, `free`, `fix`), `fix` oikaisun voima, `log` ja `combo`. `hop` on pieni pomppu, jossa ohjaus toimii kuin lumella: käytä `Rinne.flying(p)`.
`p.open` | Käynnissä oleva temppu: `key, side, t, len, held`. `off` tarkoittaa, että väline on irti.
`p.last` | Viimeisin alastulo: `grade, impact, peak, value, combo, skew`.
`p.crash` | `now` ja `old` ovat 14 nivelen paikat, `kit` irronnut väline, `flips` kuperkeikat, `hit` viimeisin osuma, `rest` pysähtyminen 0–1.
`p.brush, p.close, p.bump` | Oksaosuma, läheltä piti -ketju ja kumpareen isku.

## Hahmon liike

- `stance` tekee ajoasennon ja `figures` yhden avainasennon jokaiselle tempulle. `aimPose` yhdistää ne vaiheen mukaan, `settleBody` pehmentää jousilla ja `skeleton` ratkaisee kädet ja jalat kahden luun käänteiskinematiikalla. Kädet voi sitoa välineeseen kentällä `tie`.
- Pyörähdyksessä keho käpertyy. Vastavedossa hartiat lähtevät ensin takaisin menosuuntaan ja lantio seuraa. Voima tulee kentästä `p.air.fix`.
- `limp` muuttaa kaatumisen nivelet samoiksi luiksi, joten poika on sama malli koko ajan. Lumi tarttuu takkiin osumista ja karisee hiljalleen.
- `drawKit` piirtää kelkan, laudan tai sukset kehon mukaan tai omalla radallaan, kun väline on irti.

## Lumi, kamera ja maisema

- `spray` hoitaa kaarteen verhon, alastulon aurauksen, kaatumisen ja irtoamisen. `burst` on yksi pöllähdys. `mark` piirtää urat.
- `camera` pitää pojan kuvassa myös 30 metrin lennoissa, laajentaa kuvakulmaa vauhdissa ja kiertää kaatumisessa sivulle.
- Puista on neljä tarkkuutta, maastosta laatat 16–1 024 metriin. `adapt(level)` keventää tarkkuutta, puita ja pölyä yhdessä.
- Hyppyreillä ei ole merkkejä. Lumen varjostin korostaa poikkeamaa rinteen yleisestä kaltevuudesta, jotta nokka erottuu.

## Uusi temppu

Lisää nimi, pisteet ja kesto taulukkoon `moves`, ele taulukkoon `gestures`, asento taulukkoon `figures` ja näppäin taulukkoon `trickKeys`. Ohjelista ja testit lukevat samat taulukot, mutta ohjeen eleteksti kirjoitetaan funktioon `guide`.

Aja `sh kuura/testit/aja.sh`. Kuvat saa asettamalla `SHOTS` absoluuttiseen polkuun repon ulkopuolelle. [Testit ja ohjaus](README.md) · [Tila](TILA.md).
