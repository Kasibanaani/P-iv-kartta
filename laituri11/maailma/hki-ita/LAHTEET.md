# Helsinki · Kluuvista Senaatintorille

Kaisaniemenkadulta voi jatkaa puiston kautta Tuomiokirkon portaille tai
kääntyä Yliopistonkadulle ja kävellä pylväikön vieritse torille.
Aleksanterinkatu vie ratikan ohi takaisin aseman kartalle.
Helsingin peli alkaa edelleen Rautatientorilta. Tämän ruudun oma vapaa
aloituspiste (830,4 m, 435,1 m) on Senaatintorilla, keskipylvään eteläpuolella.

## Aineistot ja käyttöoikeus

[Alueen karttatiedosto](alue.json) sisältää muokattua aineistoa.
© Helsingin kaupunki 2026, kaupunkimittauspalvelut, kaupunkiympäristön
toimiala ja yleisten alueiden rekisteri. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fi).
[Avoin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities)
ja [kaupungin aineistokuvaus](https://kartta.hel.fi/avoindata/dokumentit/HKI_wfs-avoin-data-kuvaus.pdf).
Haku 26.12.2026 palvelun silloisista aineistoista. Kohteiden mittaus- ja muutospäivät vaihtelevat.

| Avoin taso | Pelissä käytetty sisältö |
| --- | --- |
| `Rakennukset_alue` | Voimassa olevien rakennusten ulkokuoret ja avoimien aukkojen reunat |
| `YLRE_Katu_ja_viherosat_kaikki_alue` | Ajoradat, torit, jalkakäytävät, puisto ja materiaalit |
| `Liikennevaylat` | Katujen jatkopisteet, kulkusuunnat ja maanpinnan suojatiet |
| `Puurekisteri_piste`, `YLRE_Katuosat_piste` | Puut ja valikoidut katukalusteet |
| `Opaskartta_nimisto` | Julkisten paikannimien tarkistus yhdessä alue- ja katunimien kanssa |

WFS-haun parametrit olivat `version=1.0.0`, `request=GetFeature`,
`typeName=avoindata:<taso>`, `srsName=EPSG:3879`,
`bbox=25496520,6672890,25497520,6673890,EPSG:3879` ja
`outputFormat=application/json`. Laajemmasta tarkistusikkunasta jäi
pelipakettiin vain 500 × 500 metrin ruutu. Aineisto toimii ilman peliaikaista
karttahakua. Tämä ruutu ei sisällä OpenStreetMap- tai muuta ODbL-aineistoa.

## Mittakaava ja tulkinnat

ETRS-GK25FIN (EPSG 3879). Yksi peliyksikkö on yksi metri. Itään kasvava
x = E − 25 496 520 ja etelään kasvava z = 6 673 390 − N. Leikkausrajat
ovat x = 500…1 000 m ja z = 0…500 m. Pisteiden omistukseen kuuluvat
länsi- ja pohjoisreuna. Pintojen ja reittien geometria ulottuu rajalle asti.

- Muunnoksessa sijainnit pyöristettiin desimetreihin, peräkkäiset samat
  ja suoran välikärjet poistettiin, virheellisiä renkaita korjattiin ja
  geometria leikattiin rajalle. Osien `b`, `g`, `t` ja `x` yksikkö on 0,1 m.
  Muut sijainnit ovat metrejä. Tallennustarkkuus ei kuvaa lähteen mittausvirhettä.
- Paketissa on 140 rakennusosaa, 678 kaupungin pintaa, 410 kalustetta tai
  puuta ja 167 suojatieviivaa. Kahden rajalla jatkuvan puistokäytävän
  sävy noudattaa viereistä karttaa. Julkisivut, rakennuskorkeudet ja
  katukalusteiden mallit ovat pelin tulkintoja. Mukana on vain ulkoympäristö.
- Yhteensä 46 käsin sommiteltua pintaa piirtää portaita ja torin
  kivikehiä. Portaissa kuljetaan tasossa. Torin keskellä on kuvitteellinen
  pylväs ja neljä pollaria. Ruudulla on 45 erikseen sijoitettua esinettä, kuten pylväitä, ovia, matkalaukkuja ja ratikan vaunuja. Kiskot seuraavat
  katuja likimääräisesti. Kaisaniemenkadun kiskot yhdistyvät vanhoihin
  kiskoihin kohdissa z = 252,9 ja 258,5 m. Aleksanterinkadun kiskopiirros
  rajoittuu uuteen ruutuun. Pelin ajoneuvot ja hylätyt tavarat ovat fiktiota.
- Maamerkkien taustana ovat myös [Senaatintorin esittely](https://www.myhelsinki.fi/fi/places/senaatintori/)
  ja [yliopiston päärakennuksen kuvaus](https://avoin.helsinki.fi/oppimateriaalit/taidehistoria/virtuaali/yliopistorak.shtml).
  Näiltä sivuilta ei ole kopioitu kuvia.

## Kulkukohdat metreinä

| Maamerkin kävelypiste | x | z |
| --- | ---: | ---: |
| Senaatintori | 830,4 | 436,5 |
| Tuomiokirkon portaat | 827,5 | 378,0 |
| Yliopiston päärakennus | 754,0 | 434,0 |
| Kansalliskirjasto | 748,0 | 337,0 |
| Säätytalon puisto | 975,0 | 234,0 |
| Kaisaniemen mutka | 575,0 | 151,0 |
| Yliopistonkatu | 572,0 | 393,0 |

| Yhteys | Tunnus | x | z |
| --- | --- | ---: | ---: |
| Asemalle | `kaisaniemenkatu` | 500,0 | 263,9 |
| Asemalle | `aleksanterinkatu` | 500,0 | 496,1 |
| Pohjoinen | `kaisaniemenkatu-pohjoinen` | 654,9 | 0,0 |
| Pohjoinen | `unioninkatu-pohjoinen` | 731,9 | 0,0 |
| Itä | `hallituskatu-ita` | 1 000,0 | 371,3 |
| Itä | `aleksanterinkatu-ita` | 1 000,0 | 471,8 |

Pohjois- ja itäreunan neljä pistettä varaavat paikat jatkolle.
Pelaaja pysähtyy nykyiseen ulkorajaan. Aseman ja tämän ruudun väliset
13 rakennusleikkausta ja 19 pintajaksoa materiaaleineen kohtaavat
desimetrilleen. Yksi aseman puoleinen rakennuskärki sivuaa reunaa kohdassa
z = 169,0 m. Sillä ei ole leikkauspinta-alaa itäruudussa. Sauman poikki
ei kulje suojatieviivoja.

## Kokeet

Aja projektin juuresta `node laituri11/maailma/hki-ita/kulku.cjs`.
Vaihtoehtoisena argumenttina voi antaa yhdistetyn pelin `laituri11`-hakemiston.
Koe lukee itäruudun omasta kansiostaan ja muut alueet yhteisestä pelistä.
Pohjassa `b5b07e56` testikoodi lisää vain muistiin itäruudun
rekisteröinnin ja laajennetun kartan rajat. Valmiiksi rekisteröity alue
testataan suoraan. Pelimoottori, ohjaus ja yhteiset tiedostot säilyvät ennallaan.

Aseman, Kampin ja itäruudun oikeilla aineistoilla kummankin kadun ylitys
onnistui molempiin suuntiin. Pelaaja jatkoi kummaltakin puolelta
palautetusta tallenteesta. Kahden ruudun Helsinki-tallenteesta säilyivät
merkki, löydöt sekä 167 vastustajan tunnukset ja sijainnit.

Yhtenäinen noin 2,14 km:n koekierros alkoi Rautatientorilta, ylitti
Kaisaniemenkadun sauman ja jatkui Säätytalon puiston kautta portaille.
Kirjastolta matka jatkui yliopistolle, torille ja Yliopistonkadulle.
Paluu kulki Aleksanterinkadun saumasta Rautatientorille.
Ohjaussyötteitä annettiin 60 kertaa pelisekunnissa vahinkosuoja päällä.
Reitillä käytiin kaikissa seitsemässä kohteessa. Matka kuvaa tätä pelikierrosta.

Paikallisessa WebKit-kokeessa (390 × 844, ennen torin oman aloituksen viimeistelyä) peli avattiin alkuperäisen luvun
kautta. **Valitse alue** → **Helsinki**, liike, kartan Senaatintori-merkki,
merkityn paikan vienti, väärän tallennetyypin torjunta ja paluu alkuperäiseen
peliin toimivat erillisessä selainprofiilissa. Lopullinen aloitus tarkistettiin
320 × 620 WebKit-ikkunassa avaamalla sitä vastaava koetallenne. Keskipylväs
ja kivikehät näkyivät, Senaatintori kirjautui löydetyksi ja kohdemerkki
poistui. Aloituksen lähin vastustaja oli 20,4 m:n etäisyydellä.

Erillisessä neljän ruudun kokeessa käytettiin lisäksi Arkadiaa
`b1d7c2d5` ja taitopohjaa `f0f65d52`. Aluerekisteri ja rajat
(2 000 × 500 m) sovitettiin testin ajaksi muistissa. Molemmat
kadut, vanha tallenne ja sama seitsemän maamerkin reitti läpäisivät kokeen.
Julkaistun version ja fyysisen puhelimen testaus jää erikseen tehtäväksi.
