# Helsinki · Rautatientori ja päärautatieasema

## Aineisto

© Helsingin kaupunki, kaupunkimittauspalvelut, kaupunkiympäristön toimiala ja yleisten alueiden rekisteri. [Kaupungin avoin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities), [aineistokuvaus](https://kartta.hel.fi/avoindata/dokumentit/HKI_wfs-avoin-data-kuvaus.pdf) ja [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fi). Aineisto haettu ja tarkistettu 26.12.2026.

Pohjana on Laituri 11:n `HELSINKI` versiosta `88fba722`. Tarkistin sen hakemalla uudelleen `kartta.py`-muuntimen viisi tasoa. Rakennusten ulkogeometria tulee tasolta `Rakennukset_alue`, kadut ja aukiot tasolta `YLRE_Katu_ja_viherosat_kaikki_alue`, puut ja kalusteet tasoilta `Puurekisteri_piste` ja `YLRE_Katuosat_piste`. Suojatiet ja erillisessä reittikokeessa käytetyt väyläviivat ovat tasolta `Liikennevaylat`. Kaikki 81 rakennusgeometriaa, 1 033 pintaa, 858 pistettä ja 134 suojatietä vastasivat alkuperäistä ennen rajausta. Rakennusten palautusjärjestys vaihteli.

## Mittakaava ja sauma

ETRS-GK25FIN (EPSG 3879). Alue on 500 × 500 m. Yksi peliyksikkö on metri. Paikallinen x = E − 25 496 520 ja z = 6 673 390 − N. X kasvaa itään ja z etelään. Muuntimessa pinnat on luokiteltu, viivoja yksinkertaistettu ja sijainnit pyöristetty desimetreihin. Taulukoissa `b`, `g`, `t` ja `x` yksi kokonaislukuaskel on 0,1 m. Rakennusten korkeudet, julkisivut ja kalusteiden suunnat ovat tulkintoja. Pelin hylätyt kulkuneuvot ja irtotavarat ovat fiktiota.

Molemmat Helsingin alueet on rajattu samoin. Lännen rakennusosien ja suojatien rajapisteet täsmäävät desimetrin tarkkuudella. Rajaus sulkee renkaat kohdassa x = 0 vain rakennuksen sisällä. Rakennuksista ja pinnoista jätettiin pois ruudun ulkopuoliset osat. GEOS-kirjastolla korjattiin pyöristyksen aiheuttamat reunojen leikkaukset sekä eroteltiin erilliset pintaosat. Tuloksena on 77 rakennusosaa ja 1 345 pintaosaa. Kaikki 134 suojatietä säilyivät, kolmesta lyhennettiin ruudun ulkopuolelle jatkunut osa. Pisteiden rajaus on 0 ≤ x < 500 m ja 0 ≤ z < 500 m. Mukana on 839 pistettä. Puu kohdassa x = 0 m ja z = 246,3 m kuuluu asemalle. Kaivokadun kaksi kiskolinjaa on sovitettu käsin alkuperäiseen peliin ja katkaistu idässä ruudun rajaan. Pääovet, lyhdynkantajat ja ratikka tulevat yhteisestä pelimoottorista.

WFS-haun asetukset ovat `version=1.0.0`, `request=GetFeature`, `typeName=avoindata:<taso>`, `srsName=EPSG:3879`, `bbox=25496520,6672890,25497020,6673390,EPSG:3879` ja `outputFormat=application/json`. Paketin käyttö ei edellytä peliaikaista karttahakua.

## Aloitus ja maamerkit

Alla olevat paikat on annettu **metreinä**. Aloitus on nykyisen pelin vapaa kohta Rautatientorilla Aleksis Kiven patsaan eteläpuolella. Aseman edustalla on neljä lyhdynkantajaa. Ratikka seisoo Kaivokadulla Ateneumin puolella. Kansallisteatteri rajaa toria pohjoisessa.

| Kohde | x | z |
| --- | ---: | ---: |
| Aloitus | 367,35 | 205,60 |
| Rautatientori | 368,0 | 254,0 |
| Aleksis Kiven patsas | 366,8 | 188,3 |
| Patsaan kävelypiste | 367,0 | 191,0 |
| Penkin vierusta | 364,3 | 201,85 |
| Ratikka | 373,0 | 318,7 |
| Päärautatieaseman pääovien edusta | 232,7 | 295,0 |
| Kansallisteatterin edusta | 365,0 | 157,4 |
| Ateneumin edusta | 374,1 | 344,2 |
| Elielinaukio | 130,0 | 230,0 |

## Reittikokeet

Aloitus, penkki, ratikka, aseman edusta, kolme sivukohdetta ja seitsemän ensiapupaikkaa olivat vapaita alkuperäisen pelin törmäyskokeessa. Paikallinen koe käytti karttavakion paikalla rajattua geometriaa. Moottorin testeissä pelaaja pääsi penkiltä Kaivokadulle ja aseman oville, ja molempien valintojen tallennus toimi.

Yhteiskokeessa käytettiin pohjaa `7e8ebeb`, asemaa `86de9f4` ja Kamppia `ebb7531`. Kaikki seitsemän maamerkin kävelypistettä olivat vapaita 0,43 m:n säteellä. Kansalaistorin `sauma1` (0 m, 51,4 m) ja Simonaukion `sauma2` (0 m, 401,9 m) ylitettiin molempiin suuntiin 68 ohjausaskeleella. Palautettu tallenne säilytti sijainnin. Rakennus- ja pintarenkaiden kelvollisuus sekä lännen rajapisteet tarkistettiin erikseen.

Suojatulla pelihahmolla tehty reittikoe kulki torilta Ateneumin ja ratikan kautta pääoville (330 m), Elielinaukion yli Kansalaistorin sauman länsipuolelle (407 m), takaisin itään ja Simonaukiolle (529 m) sekä lopulta aseman ja teatterin kautta torille (547 m). Matkat ovat tämän pelissä kuljetun kokeen reittipituuksia. Ohjaussyötteitä annettiin 60 kertaa sekunnissa.

Kokeen voi toistaa yhdistetyssä versiossa komennolla `node laituri11/maailma/hki-asema/kulku.cjs`. Erillisessä haarassa anna lisäargumenttina yhdistetyn pelin `laituri11`-hakemiston polku. Koe lukee aseman omasta kansiostaan ja lännen aineiston yhteisen pelin kansiosta. Myös lännen `node laituri11/maailma/hki-lansi/kulku.cjs` läpäisi kuusi edestakaista reittiä.

Lännen x = 0 m saumaa lähestyvät esimerkiksi Eero Erkon katu (z = 58,6 m), Mannerheimintie (279,7 ja 281,8 sekä 318,9 m) ja Simonkatu (435,4 m). Makasiinipuiston suunnasta lähestyvät jalankulkuyhteydet kohdissa 12,3, 32,0 ja 51,4 m. Nämä ovat karttaviivojen leikkauspisteitä. Katuverkkoa testattiin maanpinnassa ilman tunneleita tai sisätiloja.
