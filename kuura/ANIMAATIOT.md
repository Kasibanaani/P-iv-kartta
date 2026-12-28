# Kuuravaaran animaatiot · jatkotyö Claudelle

[Kuura](https://kasibanaani.github.io/P-iv-kartta/kuura/) → **Kuuravaara** → **Rattikelkka**, **Lumilauta** tai **Minisukset**. Emilin toiveena on hieman ”mässyä” liikkeeseen. Säilytä matala takakamera, valoisa talvimaailma ja uskottavat ihmisproportiot. Kiinnitä huomio painon siirtymiseen ennen irtoamista sekä siihen, miltä tuntuu saada tasapaino takaisin yhdellä kantilla.

## Piirron ja pelin raja

Kaikki funktiot löytyvät nimellä tiedostosta `kuura/index.html`. Mallin mittayksikkö on metri, aika sekunteja ja kulmat radiaaneja. +X on oikealle, +Y ylös, +Z kohti laaksoa. `p.s` on Z. Positiivinen pitch nostaa keulaa, yaw kääntää oikealle, roll nostaa oikeaa reunaa.

1. `#rinne` ratkaisee fysiikan 120 kertaa sekunnissa. `Rinne.advance` saa normalisoidut akselit `steer, pitch, yaw, roll`. `Rinne.tap` käynnistää ponnistuksen tai kotkan. Syötteen tulkinta on osiossa `#talvipelit`. `phaseChange` ottaa peukaloiden sijainneista uuden nollakohdan pinnan vaihtuessa. Lumella alkanut kameraveto saa jatkua lennon yli.
2. `#kuva` lukee tilan puhtaalla funktiolla `poseFor(p,time,menu)`. Sen palautusarvo on alla `f`. `time` ohjaa piirtoa ja valikon esikatselua, `p.time` laskua. Käytä laskun tapahtumiin sen omaa kelloa. Tauolla kuva pysähtyy. Pidä pisteet, syöte ja kontaktit fysiikan omistuksessa.
3. `rider` asettaa juuren kosketuspintaan. `turn` kiertää kannan järjestyksessä yaw, pitch, roll. `shift` siirtää pyörityskeskuksen ylös 0,606 m kelkalla ja 0,818 m seisten. `orient` kiertää mallin paikallisella kvaterniolla `f.rotation` tämän pisteen ympäri. Hahmo ja väline jakavat saman kannan. Vältä toista temppukiertoa nivelissä tai kamerassa.
4. `kitModel(b,f)` valitsee mallin `f.id`:n perusteella. `sled` käyttää `snowRacer`-runkoa, `board` yhtä ja `skis` kahta lyhyttä `deck`-pintaa. `boy` rakentaa lantion, selän, käsivarret, jalat ja kypärän. Kelkkailija istuu, lautailija seisoo sivuttain ja minisuksilla kädet ovat vapaana. Mallit ovat Kuuran omia. Lautturista tarkasteltiin vain ihmisen mittasuhteita ja nivelten rakennetta.

## Lumelta ilmaan

Kenttä | Merkitys piirrolle
---|---
`p.track, p.yaw, p.bank, p.roll` | Kulkusuunta, välineen suunta, lumen sivukaltevuus ja rungon kallistus. Kaarre jatkuu irrotetun peukalon jälkeen.
`p.slip, p.lean, p.skid` | Suunnallinen luisto ja pehmennetty ohjaus −1…1 sekä pitkän poikittaisen luiston kuormitusaika. Luisto voi jatkua ohjausta pidempään.
`f.weight, load, speed, steer` | Sisäkaarteen paino, nokan kuormitus, suhteellinen nopeus ja ohjaus.
`p.pop.start, f.charge` | Ponnistus alkaa oikeasta napautuksesta. Painu 0,14 s aikana. Tasaisella irtoaminen alkaa 0,21 s kohdalla. Kumpareella ajoitusikkuna on enintään 0,23 s, paras kohta noin 0,095 s ennen irtoamista. Laukaisu voi tulla ennen täyttä kyykkyä.
`p.air` | Lennolla `t / total` on vaihe, `height` ja `peak` korkeus lumesta ja huippu metreinä. `bonus` on ponnistuksen lisänopeus, `timed` hyvä ajoitus. `landing, bank` antavat ennustetun alastulopinnan.
`f.lift, tuck, bob, turnHead, flutter, kick` | Irtoamisen 0,37 s pulssi, kyykky 0…1, vartalon jousto metreinä, pään kääntö, huivi ja vaimeneva osuma.
`p.open.t, f.open` | Kotka avautuu ja sulkeutuu 0,56 s aikana. Voi limittyä jatkuvaan pyörintään.

## Jatkuva pyörintä

`rotateAir` integroi `p.air.omega`-vektorin [pitch, yaw, roll] radiaaneina sekunnissa. Täysi veto tuottaa yhdelle tai usealle akselille yhteensä 2π rad/s. Ohjaus vaikuttaa paikallisiin akseleihin. `p.rotation` on [x, y, z, w] suhteessa lentoradan mukana liikkuvaan kantaan. Kertolaskun kiertovektori on [−pitch, yaw, roll] × dt. Vapautuksen jälkeen täydessä pyörinnässä kulmanopeus vaimenee kertoimella exp(−1,35 × dt). Alle 3,3 rad/s nopeudella vaimennus kasvaa pehmeästi hienosäätöä varten. `landingError` vertaa tätä asentoa sekä ennustettua lentoradan kallistusta ja suuntaa alastulopintaan.

`p.air.brake[i]` on tyhjä tai akselin vastavedon tila. `dir` on vastavedon etumerkki, `torque` kulmanopeuden muutos rad/s² ja `hold` jäljellä oleva pitoaika sekunteina. Täysi lyhyt vastaveto pysäyttää kierron noin 0,125 sekunnissa. Jos pelaaja pitää vastavetoa yllä, suunnanvaihto alkaa vielä noin 0,125 s kuluttua. Yhden akselin pysäytys jättää muut akselit pyörimään. Käytä asennon ja painonsiirron lähteenä todellisia `omega`-arvoja myös jarruttaessa. Pysähtyminen voi osua mihin tahansa asentoon.

`p.air.arc` seuraa saman kierroksen akseleita pisteytystä varten. `turnKey` nimeää liikkeen ja `award` lisää merkinnän `p.air.log`-listaan. Kokonainen kierros ei vaihda mallin asentoa eikä katkaise pyöritystä. Käytä `omega`-vektoria hartioiden ja käsien ennakointiin ja `rotation`-kenttää malliin. Jos myöhemmin lisätään pyyhkäisy- tai napautussarjoja, erota eleen tunnistus, ajastettu eleasento ja valmis pistekirjaus kotkan tapaan. Nykyisillä volteilla ei ole valmista kestoa tai temppujonoa.

## Osuma, horjahdus ja kaatuminen

- `touchDown` säilyttää osuman asennon. `p.last` antaa ajan, huipun, lennon keston, virheen asteina (`degrees`), suunnallisen kallistuksen (`skew`), vauhdit ennen ja jälkeen sekä `grade`-arvon 0 kova, 1 hyvä tai 2 puhdas. `p.settle.rotation` palauttaa jäljelle jääneen kierron 0,36 sekunnissa. Sivukallistus palautuu erikseen.
- `p.balance` kantaa horjahduksen syyn `landing`, `ridge` tai `grip`, ajan `t`, kulman `angle` ja nopeuden `rate`. `side` osoittaa lumen puolelle (−1 vasen, +1 oikea). Oikea liike korjaa. Vastaliike kasvattaa horjahdusta. `f.balance` ja `f.reach` sopivat hartioiden ja käsien vastapainoon. Juurta nostetaan reunan ympäri jo `rider`-funktiossa. Pelastetussa alastulossa `p.last.saved` ja `savedAt` merkitsevät korjauksen.
- `p.crash` on hylätty lasku, myös silloin kun `p.air` on tyhjä. `why, side, start, from, v` kertovat syyn, suunnan, alkukierron, kallistuksen ja lähtövauhdin. `tumble` kiertää juurta ja vaimentaa etenemisen. `f.crash` on kulunut aika 0…1,12 s. Tulokset avautuvat lopussa. Pidä pää ja kädet suojassa, ei väkivaltaisia efektejä.
- `jousto` antaa `compression`-huipun 0,065 s kohdalla. `shake` metreinä ja `swing` radiaaneina vaimenevat 0,32 s kuluessa. Pystytärähdys alkaa yli 1,4 m pudotuksissa. `spray` synnyttää urat ja lumipöllähdyksen kerran osumaa kohden. `snowDust` piirtää hiukkaset, enintään 0,34 s linssiroiskeen ja yli 28 m/s nopeudella reunaviivat. Vähennetty liike ohittaa kameraliikkeen tehosteet, roiskeen ja vauhtiviivat.
- `camera(p,menu,dt,look)` seuraa kulkusuuntaa. Säilytä kentät `prefs.camera, follow, distance, steer`, kuvasuhteen mittaus ja kameran tila puhelimen käännössä.

## Viimeistelyn tarkistus

Kokeile kaikilla välineillä ensimmäistä 58 m hyppyä ja ajoitettua ponnistusta 56 metrissä. Pidä viistovolttia noin sekunti ja pysäytä molemmat akselit lyhyellä vastavedolla. Vertaa vapautusta ja vastaliikettä 0,30 s kierteestä. Testaa lisäksi puolikas kierros ja vastakierto, kaksi täyttä kierrosta sekä myöhäinen irrotus. Vertaa alastulossa saman kallistuksen korjausta ja kaatumista. Tarkista jalasten tai kantin tukipiste, polvien jousto, käsineiden osuminen rattiin ja huivin viive. Säilytä luettava siluetti pystyssä ja vaakasuunnassa myös kameran molemmilla äärietäisyyksillä.

Aja `sh kuura/testit/aja.sh` ja `WEBKIT=1 sh kuura/testit/aja.sh`. Kuvia varten aseta `SHOTS` absoluuttiseen polkuun repon ulkopuolella. [Testit ja ohjaus](README.md) · [Tila](TILA.md).
