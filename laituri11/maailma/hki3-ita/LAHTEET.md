# Lautturi · Kruununhaka ja Pohjoissatama

Aseman ja Kluuvin puolella on 30 kuvitteellista sisätilaa. Uudella
ulkoruudulla Hallituskatu ja Aleksanterinkatu jatkuvat kohti satamaa.
Pohjoisrannalta voi poiketa Halkolaiturin poikittaiselle kannelle ja
kiertää takaisin Ritaritalon puistikon kautta. Helsingin yhteinen
lähtöpaikka säilyy Rautatientorilla.

## Sisätilat

[Huoneistot](sisat.json) on sommiteltu tätä peliä varten. Aukot,
väliseinät, kalusteet ja ulko-ovien pelipisteet ovat keksittyjä.
Rakennusten sisäaineistoa, sisäänkäyntitietoja tai tosimaailman
pohjapiirroksia ei käytetty. Pieni tila voi olla yhden tiskin
kiertävä kioski, toinen kahden salin galleria tai koneiden reunustama
pelihalli. Nimet ovat pelin työnimiä. Tilat eivät aseta tehtäviä,
palkintoja tai tarinan tapahtumia.

- Aseman ruudussa on 11 ja itäruudussa 19 ovea. Paikat valittiin
  pelin omien ulkokuorten, ulkopintojen ja vapaan kävelytilan perusteella.
  Jokainen on eri ulkokuoren vierellä. Ovipisteiden vähimmäisväli on 62,7 m.
- Kaikki 30 pohjaa on sommiteltu erikseen. Niissä on yhteensä 77
  väliseinää ja 760 kalustetta tai pintayksityiskohtaa. Lattiat ovat
  puuta, laattaa, betonia tai kokolattiamattoa. Väritys, kalusteryhmät,
  näkymä ovimatolta ja reitti perälle vaihtelevat.
- Ulko-ovi on yhteisen kaupunkikartan metreissä. Sisämitat ovat
  omassa paikallisessa koordinaatistossaan. Huoneen ylävasen kulma
  on (0, 0). Pelaajan säde on 0,32 m ja väliseinän paksuus 0,16 m.
  Paluupiste ja kalusteet ovat pysyviä. Huoneen tunnus on
  `hki3-ita/<id>`, esimerkiksi `hki3-ita/kuva`.

| Tutkittava ympäristö | Esimerkkejä |
| --- | --- |
| Kaupat ja kahvilat | Neulanpään levyt, Kimppukioski, Teehuone Kaste |
| Vapaa-aika | Kuvateatteri Laine, Keilakellari Kaarto, Kahden valon galleria |
| Työpajat | Värilasin verstas, Savipaja Kuppi, Kulissimaalaamo |
| Palvelut ja varastot | Tähtipesula, Kenkähuolto Porras, Mattovarasto |
| Asuminen | Lukunurkan yksiö, Lasikuistin kaksio, Iltalan yhteiskeittiö |

## Julkisen ulkokartan lähteet

[Ulkokartta](alue.json) sisältää muokattua avointa aineistoa.
© Helsingin kaupunki 2026, kaupunkimittauspalvelut, kaupunkiympäristön
toimiala ja yleisten alueiden rekisteri. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fi).
[Kaupungin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities)
ja [aineistokuvaus](https://kartta.hel.fi/avoindata/dokumentit/HKI_wfs-avoin-data-kuvaus.pdf).
Aineisto haettu 26.12.2026. Mittausten ja muutosten ajankohdat vaihtelevat.
Peli käyttää paikallisia tiedostoja. Paketissa ei ole ODbL-aineistoa.

| Avoin taso | Käyttö |
| --- | --- |
| `Rakennukset_alue` | Voimassa olevien rakennusten ulkokuoret |
| `YLRE_Katu_ja_viherosat_kaikki_alue` | Kadut, jalkakäytävät, torit, viheralueet ja materiaalit |
| `Puurekisteri_piste`, `YLRE_Katuosat_piste` | Puut ja valikoidut katukalusteet |
| `Liikennevaylat` | Maanpinnan suojatieviivat ja katujen leikkauspisteet |
| `Maavesi_merialue`, `Opaskartta_alue` | Rantaviiva ja sillan erottaminen merestä |
| `Opaskartta_nimisto` | Julkiset paikannimet yhdessä rekisterin aluenimien kanssa |

Haun asetukset olivat `version=1.0.0`, `request=GetFeature`,
`typeName=avoindata:<taso>`, `srsName=EPSG:3879`,
`bbox=25497516,6672886,25498024,6673394,EPSG:3879` ja
`outputFormat=application/json`. Tarkistusikkunassa oli neljän metrin
reunavara. `Maavesi_muut_vesialueet` palautti nolla kohdetta.

## Mitat ja sovitukset

ETRS-GK25FIN (EPSG 3879), x = E − 25 496 520 ja z = 6 673 390 − N.
Itä on oikealla ja etelä alhaalla. Rajaus on x = 1 000…1 500 m ja
z = 0…500 m. Yksi tasokartan peliyksikkö on yksi metri. Koodauksessa
`b`, `g`, `t` ja `x` ovat kokonaisia desimetrejä. Muut sijainnit ovat
metrejä. Desimetri on tallennustarkkuus. Lähteen sijaintitarkkuus vaihtelee.

Pisteistä mukaan otettiin länsi- ja pohjoisreuna. Pinnat, rakennuskehät ja
viivat leikattiin rajalle, peräkkäiset toistot ja suorat välikärjet
poistettiin ja virheelliset renkaat korjattiin. Pintojen yhteinen kärki
kohdassa x = 1 000 m sovitettiin 0,1 m vanhan kartan arvoon z = 260,2 m.
Kaikki 15 rakennusleikkausta ja 31 pintajaksoa vastaavat naapuria.
Reunaa ei ylitä yhtään suojatieviivaa. Kiskot liittyvät vanhoihin
kohtiin z = 470,08 ja 473,52 m ja seuraavat katuja likimääräisesti.

Ruudussa on 107 rakennusosaa ja 119 suojatieviivaa. Rakennuskorkeudet,
kiskojen kaarteet, laiturin laudoitus, lisävalot, ajoneuvot ja irtotavara
ovat pelin tulkintoja. Merta on noin 9,15 hehtaaria. Se kuvataan
tummana pintana (materiaali 0). Rantaviivan pelikaide on koottu
`railEnd`- ja `post`-malleista. Merialueen poijut ovat pelin 40 metrin
solujen sijoituspisteissä, jotta hahmot ja huoltokoneet eivät aloita
vedestä. Kaide rajaa kävelyä. Peli ei simuloi uimista tai vedenpintaa.
Moottorin satunnaista pintaroskaa voi silti näkyä merellä.

| Kohde | x (m) | z (m) |
| --- | ---: | ---: |
| Ruudun oma aloitus Meritullintorin reunalla | 1176 | 395 |
| Meritullintori | 1176 | 392 |
| Ritaritalon puistikko | 1054 | 438 |
| Halkolaituri | 1352,5 | 250 |
| Pohjoisranta | 1320 | 127 |
| Kirkkokatu | 1177 | 266 |
| `hallituskatu-ita` | 1000 | 371,3 |
| `aleksanterinkatu-ita` | 1000 | 471,8 |
| `mariankatu-pohjoinen` | 1058,6 | 0 |
| `pohjoisranta-pohjoinen` | 1336,9 | 0 |
| `mariankatu-etela` | 1086 | 500 |
| `kanavaranta-ita` | 1443,8 | 500 |

Neljä viimeistä pistettä ovat seuraavien ruutujen jatkosuuntia.
Nykyinen ulkoraja pysäyttää pelaajan.

## Kokeiden toistaminen

Aja juuresta `node laituri11/maailma/hki3-ita/kulku.cjs`.
Lisäargumentiksi voi antaa yhteisen pelin `laituri11`-hakemiston.
Koe lukee idän uudet tiedostot omasta kansiostaan. Muut Helsingin
ruudut ja moottori tulevat valitusta pelistä. Pohjassa `5655e0ed`
koe rekisteröi viidennen ruudun muistissa ja kokeilee sisätilat
erillisellä törmäys- ja paluutestillä. Jos mukana on `retki.js`,
sama koe kulkee lisäksi pelin oikeilla sisäohjauksilla ja tallenteilla.

- Hallituskadun ja Aleksanterinkadun läpi pääsi molempiin suuntiin
  palautetuilla tallenteilla. Neljän ruudun tallenteen merkki, löydöt ja
  kaikki 345 aiempaa vastustajatunnusta sijainteineen säilyivät.
- Ohjattu 1 226 m:n kierros kulki Hallituskadulta Kirkkokadulle,
  Pohjoisrantaan ja Halkolaiturille. Paluu kulki Meritullintorin ja
  Ritaritalon puistikon kautta Aleksanterinkadulle. Ulkokokeessa
  käytettiin vahinkosuojaa ja 60 ohjausaskelta pelisekunnissa.
- Rantakaiteesta tarkistettiin 14 508 kohtaa. Aloituksessa yksikään
  vastustaja tai huoltokone ei ollut vesipinnan sisällä.
- Jokaiselle 30 ovelle löytyi kulku molemmilta aseman liittymiltä.
  Oven edustan ulkotallenne palautui samaan pisteeseen. Huoneissa
  haettiin reitti ovimatolta perälle 0,25 m:n ruudukossa, tallennettiin
  ja palattiin takaisin. Sisäkierrosten yhteenlaskettu matka oli 1 266 m.

### Yhdistäminen

Uuden ruudun pitää tulla alueluettelossa vasta oman naapurinsa
`hki-ita` jälkeen, jotta `joinCity` löytää molemmat yhteydet ja aiempien
alueiden järjestys säilyy. Pohjan `b5304854` alustavassa rekisterissä
tämä järjestys oli toisin päin. Yhteiskokeessa uudet ruudut järjestettiin
muistissa vanhojen jälkeen. Tällöin myös `retki.js` läpäisi kaikissa
30 huoneessa sisäänmenon, liikkumisen, huonetallenteen, löydön säilymisen
ja kadulle palaamisen. Testitiedosto ei ohita virheellistä rekisterijärjestystä.

Ulkokartan paikallinen WebKit-koe (320 × 620) avasi testitallenteen
Halkolaiturille, kirjasi käynnin ja poisti kohdemerkin. Yhteisen
version julkaisu- ja laitekokeet kuuluvat integraatioon.
