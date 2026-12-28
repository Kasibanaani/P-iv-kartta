# Rattikelkan animaatiot · jatkotyö Claudelle

## Ensimmäinen tarkistus

Avaa [Kuura](https://kasibanaani.github.io/P-iv-kartta/kuura/) vaakasuunnassa. Katso aloituskuvasta huivi, kädet ja jalakset. Paina Rattikelkka. Anna ensimmäisen hyppyrin tulla suoraan ja kokeile kotkaa, takavolttia ja kierrettä eri laskuilla. Laske myös yksi hyppy ilman temppua. Aloita liian myöhäinen voltti oranssin palkin aikana. Vauhdin ja animaation pitäisi kertoa yhdessä, miksi lasku jatkuu hitaampana.

## Liikkeen tuntu

Emilin toiveena on hieman ”mässyä” liikkeeseen. Katso, miten paino siirtyy lantion kautta kaarteeseen, vartalo painuu nokalla ja ojentuu irtoamisessa ja miten kova sekä puhdas alastulo eroavat. Säilytä valoisa, hillitty talvivalo, kouluikäisen mittasuhteet ja matala, yhtenäinen takakamera. Tarkista temput myös etäisyysasetuksilla 1 ja 5. Keskilinjalla ensimmäinen hyppy tulee 58 metrissä, vasemmalla 83 metrissä ja oikealla 65 metrissä.

## Mistä asento tulee

Kaikki on tiedostossa `kuura/index.html`. Hae funktiot nimellä. Mallin mittayksikkö on metri, aika on sekunteja ja kulmat radiaaneja. Koordinaatistossa +x on oikea, +y ylös ja +z alamäkeen. Malli piirretään jalasten keskikohdan kautta. `shift` siirtää ja `turn` kiertää paikallisen kannan. Positiivinen pitch nostaa keulaa.

1. `Rinne.advance` ratkaisee kontaktin 120 askeleella sekunnissa. `fly` ennustaa ilmalennon ja `touchDown` päättää alastulon. `moves` määrittelee temppujen kestot ja `moveStep` ajastaa rotaation, jonon ja hyväksytyt pisteet. Nämä ovat pelisääntöjä.
2. `poseFor(p,time,menu)` lukee tilan ja palauttaa piirtoasennon. Pidä tämä funktio puhtaana. Animaatiosta ei saa kirjoittaa fysiikkaan, ohjaimiin tai pisteisiin. `time` on piirtoaika, `p.time` laskun aika. Tauolla kuva pysähtyy.
3. `rider` sitoo mallin lumeen, siirtää pyörityskeskipistettä 0,613 m ylöspäin ja kiertää pojan sekä kelkan yhdessä. `snowRacer` piirtää rungon, jalakset, etusuksen ja ratin. `boy` rakentaa asennon lantiosta vartaloon, käsiin, päähän ja huiviin. Perusmuotoja ovat `box`, `tube`, `oval`, `tri` ja `quad`. Ulkoisia tiedostoja tai luurankomallia ei tarvita.
4. `jousto(p,reduced)` lukee laskun kelloa ja huippukorkeutta. `lift` kestää 0,37 s irtoamisesta, `compression` huipentuu 65 ms kosketuksesta. `shake` on kameran pystysiirtymä metreinä. `swing` on vastakkaiseen suuntaan palautuva kulma radiaaneina. Molemmat vaimenevat 320 millisekunnissa. Korkeampi lento ja kovempi osuma voimistavat iskua. Alle 1,4 metrin hypyt eivät täräytä kameraa. Vähennetty liike ohittaa kallistuksen ja kameran joustot ja jättää asennon luettavaksi.
5. `spray` laskee urat, ulkokaarteen lumipölyn ja osumapöllähdyksen. `snowDust` piirtää jäähileet ja hienon lumen yhdellä WebGL-pistepiirrolla. `camera(p,menu,dt,look)` pitää kelkan kuvassa riippumatta tempun kierrosta. Sivukatselu tulee syötteestä `look`. `prefs.camera` säätää sivukatselun herkkyyttä ja kameran nopeutta, `prefs.follow` kulkusuunnan seuraamista ja `prefs.distance` etäisyyttä. Vältä kiinteää kuvasuhdetta. Kamera säilyttää tilansa näytön käännössä ja johtaa molemmat projektiokertoimet samasta mittauksesta. `prefs.steer` vaikuttaa peukalon liikerataan.

Kenttä tai tila | Merkitys
---|---
`p.air === null` | Lumikontakti, ohjaus ja jalasten jäljet
`p.air.t / p.air.total` | Hypyn vaihe 0–1. `height` on pystyetäisyys lumeen, `landing` ennustettu kaltevuus
`p.move.id`, `p.move.t / p.move.duration` | up, down, left, right tai tap ja animaation vaihe. `p.move` on tyhjä liikkeiden välissä
`p.queue` | Seuraava pyydetty temppu. Näkyy mittarissa plusmerkkinä
`p.track`, `p.yaw` | Kulkusuunta ja kelkan rungon suunta. Luisussa jalakset kääntyvät liikerataa enemmän
`p.slip`, `p.lean` | Luiston voimakkuus 0–1 ja pehmennetty ohjaus −1…1. Lumen suihku ja jäljet käyttävät rungon suuntaa
`p.bank`, `p.roll` | Lumen poikittainen kulma kulkusuuntaan nähden ja rungon kallistus. Lumikurussa seinämä vaihtaa etumerkkiä
`p.last.skew` | Osuman suunnallinen asentovirhe −1…1. Suunta ja voimakkuus ohjaavat kameran sivuheilahdusta
`f.yaw, pitch, roll` | Suunta, kaltevuus ja sivukallistus
`f.spin, flip, open` | Kierteen ja voltin kulmat sekä kotkan avautuminen 0–1
`f.steer, speed, tuck, bob` | Peukalon vaikutus −1…1, suhteellinen vauhti, kyyristyminen ja vartalon jousto
`f.weight, load` | Paino sisäkaarteen puolelle ja kuormitus ylöspäin viettävällä nokalla
`f.lift, compression` | Vartalon irtoaminen ja vaimeneva painuminen kosketuksessa
`p.air.peak`, `p.last.peak` | Korkein pystyetäisyys lumeen metreinä lennolla ja viimeksi päättyneessä hypyssä
`f.turnHead, flutter, kick` | Pään kääntö, huivin heilahdus ja vaimeneva alastulon isku
`p.last.grade`, `p.last.missed` | 0 kova, 1 hyvä, 2 puhdas. Keskeneräinen temppu pudottaa arvosanan nollaan

## Ehdotettu viimeistelyjärjestys

- Aja Shift + oikea ja sen jälkeen uusi lasku täydellä vasemmalla. Kokeile viirien välistä Lumikurua noin 180 m lähdöstä länteen. Pidä katse kulkusuunnassa, vaikka kelkka kääntyy poikittain. Lisää mahdollinen luiston painonsiirto vain `poseFor`- ja `boy`-piirtoon. Vertaile seurannan asetuksia 1 ja 5. Älä muuta alamäen suuntaa tai kameran korkeutta animaatiosta.
- Kytke käsineiden tartuntapisteet suoraan ratin paikallisiin pisteisiin. Pidä kyynärpäiden matka uskottavana myös suurimmassa kallistuksessa. Säilytä kotkan avautuminen ja paluu.
- Vaiheista nykyistä kuormitusta polviin, hartioihin ja kyynärpäihin. Testaa palautumisen pieni viive puhtaassa ja kovassa alastulossa. Nyt kesken jäänyt pyöritys oikenee heti kosketuksessa. Pehmennä tätä vain piirrossa ja säilytä osumahetken arvosana sekä vauhti.
- Viimeistele huivin taipuminen, suksien lumikontakti ja käsien liike käännöksessä. Pidä lumipöly jalasten alapuolella kuvassa, jotta alastulo näkyy myös pystyssä. Tarkista ääriasennot myös hitaassa toistossa. Älä vaihda kuvakulmaa tai lisää automaattista hidastusta.
- Pidä ensimmäisessä versiossa sovitut liikkeet ja kestot ennallaan, ellei pelimekaniikkaan pyydetä muutosta. Käytä omia malleja. Sisarpeleihin ei tule riippuvuuksia.

Aja `sh kuura/testit/aja.sh` ja `WEBKIT=1 sh kuura/testit/aja.sh`. Tallenna halutessasi kuvat asettamalla `SHOTS` absoluuttiseen polkuun repon ulkopuolelle. Tarkista käsin ensimmäinen ja viimeinen hyppy, kesken jäävä temppu, kaksi temppua samassa hypyssä, näytön kääntö ja tauolta paluu. Päivitä tämän hakemiston TILA.md.
