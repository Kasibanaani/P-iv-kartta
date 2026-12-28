# Rattikelkan animaatiot · jatkotyö Claudelle

## Ensimmäinen tarkistus

Avaa [Kuura](https://kasibanaani.github.io/P-iv-kartta/kuura/) vaakasuunnassa. Katso aloituskuvasta huivi, kädet ja jalakset. Paina Rattikelkka. Anna ensimmäisen hyppyrin tulla suoraan ja kokeile kotkaa, takavolttia ja kierrettä eri laskuilla. Laske myös yksi hyppy ilman temppua. Aloita liian myöhäinen voltti oranssin palkin aikana. Vauhdin ja animaation pitäisi kertoa yhdessä, miksi lasku jatkuu hitaampana.

## Mistä asento tulee

Kaikki on tiedostossa `kuura/index.html`. Hae funktiot nimellä. Mallin mittayksikkö on metri, aika on sekunteja ja kulmat radiaaneja. Koordinaatistossa +x on oikea, +y ylös ja +z alamäkeen. Malli piirretään jalasten keskikohdan kautta. `shift` siirtää ja `turn` kiertää paikallisen kannan. Positiivinen pitch nostaa keulaa.

1. `Rinne.advance` ratkaisee kontaktin 120 askeleella sekunnissa. `fly` ennustaa ilmalennon ja `touchDown` päättää alastulon. `moves` määrittelee temppujen kestot ja `moveStep` ajastaa rotaation, jonon ja hyväksytyt pisteet. Nämä ovat pelisääntöjä.
2. `poseFor(p,time,menu)` lukee tilan ja palauttaa piirtoasennon. Pidä tämä funktio puhtaana. Animaatiosta ei saa kirjoittaa fysiikkaan, ohjaimiin tai pisteisiin. `time` on piirtoaika, `p.time` laskun aika. Tauolla kuva pysähtyy.
3. `rider` sitoo mallin lumeen, siirtää pyörityskeskipistettä 0,613 m ylöspäin ja kiertää pojan sekä kelkan yhdessä. `snowRacer` piirtää rungon, jalakset, etusuksen ja ratin. `boy` rakentaa asennon lantiosta vartaloon, käsiin, päähän ja huiviin. Perusmuotoja ovat `box`, `tube`, `oval`, `tri` ja `quad`. Ulkoisia tiedostoja tai luurankomallia ei tarvita.
4. `spray` hoitaa lumen ja jäljet. `camera` säilyttää matalan takakulman, mukauttaa etäisyyttä ja siirtyy hieman sivuun hypyssä. Kamera seuraa kelkan sijaintia riippumatta tempun kierrosta.

Kenttä tai tila | Merkitys
---|---
`p.air === null` | Lumikontakti, ohjaus ja jalasten jäljet
`p.air.t / p.air.total` | Hypyn vaihe 0–1. `height` on pystyetäisyys lumeen, `landing` ennustettu kaltevuus
`p.move.id`, `p.move.t / p.move.duration` | up, down, left, right tai tap ja animaation vaihe. `p.move` on tyhjä liikkeiden välissä
`p.queue` | Seuraava pyydetty temppu. Näkyy mittarissa plusmerkkinä
`f.yaw, pitch, roll` | Suunta, kaltevuus ja sivukallistus
`f.spin, flip, open` | Kierteen ja voltin kulmat sekä kotkan avautuminen 0–1
`f.steer, speed, tuck, bob` | Peukalon vaikutus −1…1, suhteellinen vauhti, kyyristyminen ja vartalon jousto
`f.turnHead, flutter, kick` | Pään kääntö, huivin heilahdus ja vaimeneva alastulon isku
`p.last.grade`, `p.last.missed` | 0 kova, 1 hyvä, 2 puhdas. Keskeneräinen temppu pudottaa arvosanan nollaan

## Ehdotettu viimeistelyjärjestys

- Kytke käsineiden tartuntapisteet suoraan ratin paikallisiin pisteisiin. Pidä kyynärpäiden matka uskottavana myös suurimmassa kallistuksessa. Säilytä kotkan avautuminen ja paluu.
- Lisää pieni jousto polviin ja hartioihin ennen nokkaa. Erottele puhtaan ja kovan alastulon palautuminen. Nyt kesken jäänyt pyöritys oikenee heti kosketuksessa. Pehmennä tätä vain piirrossa ja säilytä osumahetken arvosana sekä vauhti.
- Viimeistele huivin taipuminen, suksien lumikontakti, pöly ja käsien liike käännöksessä. Tarkista ääriasennot myös hitaassa toistossa. Älä vaihda kuvakulmaa tai lisää automaattista hidastusta.
- Pidä ensimmäisessä versiossa sovitut liikkeet ja kestot ennallaan, ellei pelimekaniikkaan pyydetä muutosta. Käytä omia malleja. Sisarpeleihin ei tule riippuvuuksia.

Aja `sh kuura/testit/aja.sh` ja `WEBKIT=1 sh kuura/testit/aja.sh`. Tallenna halutessasi kuvat asettamalla `SHOTS` absoluuttiseen polkuun repon ulkopuolelle. Tarkista käsin ensimmäinen ja viimeinen hyppy, kesken jäävä temppu, kaksi temppua samassa hypyssä, näytön kääntö ja tauolta paluu. Päivitä tämän hakemiston TILA.md.
