# Jyväskylä · Matkakeskus ja keskustan kadut

## Aineisto ja käyttöehdot

Karttatiedot © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). [Muokattu karttatietokanta](alue.json) on saatavilla [ODbL 1.0 -lisenssillä](https://opendatacommons.org/licenses/odbl/1-0/). [Lähdeote](https://api.openstreetmap.org/api/0.6/map?bbox=25.737,62.236,25.765,62.250) haettu 26.12.2026. Aineisto on muunnettu peliä varten. Lähdeote päivittyy, tämä karttaversio on kiinteä.

Pelin kartan alla näkyvät tekijät, lisenssi ja yhteys tähän lähdekuvaukseen. [OpenStreetMap Foundationin ohje peleille](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines#Computer_games_and_simulations).

## Kartan rajaus ja tulkinnat

- ETRS-TM35FIN, EPSG 3067. Luoteiskulman E = 434900 ja N = 6902050. Paikallinen x = E − 434900 ja z = 6902050 − N. X kasvaa itään, z etelään. Molemmat ovat välillä 0–600 m. Mittakaava on 1:1 tasolla. Maaston korkeuserot puuttuvat.
- Kartan `b`, `g`, `t` ja `x` sisältävät ulkokuoret, maapinnat, kalusteet ja suojatiet desimetreinä. 111 rakennusgeometriaa, 223 pintaa, 303 puuta tai kalustetta ja 37 suojatietä.
- Kadut ja jalankulkuväylät seuraavat lähteen linjoja. Leveydet on paikoin arvioitu kaistojen ja väyläluokan avulla. Alueet on leikattu rajaan, vierekkäisiä pintoja yhdistetty ja viivoja yleistetty. Pistemuotoisten suojateiden suunta on arvioitu lähikadun mukaan. Yksityisiksi merkityt väylät ja sisätilat rajattiin pois.
- Löydettäviä paikkoja ovat Matkakeskus, vanha asema, Kompassi, Kauppakatu, Messusilta ja Paviljonki. Tunnistettavia kohtia ovat Matkakeskuksen kaareva ulkoseinä, vanhan aseman porrastettu hahmo, Kompassin kiveys sekä Messusillan linja ja Lutakon puoleinen kaarre. Paviljongista ja kaupunginteatterista on mukana vain rajauksen sisälle jäävä osa. Aseman edusta, valot, istutukset, Kompassin pintakuvio ja ajoneuvot, esineet, julkisivujen yksityiskohdat ja kolme raiteita muistuttavaa kuvioraitaa ovat osin tai kokonaan pelin tulkintaa. Messusilta on tasossa piirretty käveltävä pinta. Päällekkäisiä korkeustasoja ei simuloida.
- Aineisto on tehty pelin ulkoympäristöön. Se ei sisällä tarinatapahtumia tai sisätiloja.

## Aloitus ja kulku

Aloitus Matkakeskuksen edustalla on (376, 319) m. Lähin rakennuksen ulkoseinä on noin 8 m ja lähin `t`-taulukon kalustepiste noin 6,4 m päässä. Muutamassa metrissä on myös irtotavaraa. Lähin vastustaja on koeversiossa noin 32 m päässä. Messusillalle pääsee aseman kaarevaa seinää seuraten etelään, Asemakadulle Hannikaisenkatua lounaaseen.

Paikallinen pelimoottorikoe 26.12.2026 yhteisellä pohjalla `7e8ebeb`. Kävely ja paluu onnistuivat kaikilla alla olevilla reiteillä. Testissä pelaajalla on vahinkosuoja, jotta reitin kuljettavuutta voidaan mitata taistelusta riippumatta. Kokeen voi toistaa yhteisen pelipohjan ja kaupunkipaketin liittämisen jälkeen komennolla `node laituri11/maailma/jyv/reitit.cjs`. Matkat ovat koereittejä yhteen suuntaan, eivät lyhimmän reitin lupauksia.

| Reitti | Päätepiste metreinä | Noin |
| --- | --- | ---: |
| Matkakeskus – vanha asema | 270 ja 426 | 183 m |
| Matkakeskus – Hannikaisenkatu – Asemakatu – Kompassi | 14,9 ja 209,5 | 502 m |
| Kompassi – Kauppakatu | 175,6 ja 42 | 232 m |
| Matkakeskus – Messusilta – Paviljongin edusta | 513 ja 496 | 276 m |
| Matkakeskus – Hannikaisenkadun eteläreuna | 79 ja 597,8 | 422 m |
| Matkakeskus – Hannikaisenkadun pohjoisreuna | 445,2 ja 2,4 | 343 m |
| Asemakadun risteys – Vapaudenkadun länsireuna | 2 ja 450,9 | 182 m |

## Jatkosuunnat

Katujen keskilinjojen leikkauksia alueen rajalla. Pelin viisi jatkopistettä ovat Hannikaisenkadun molemmat päät, Vapaudenkadun länsipää sekä Rantaväylän etelä- ja itäpään valitut ajoradat. Yhteydet alueen ulkopuolelle ovat tulevaa laajennusta varten.

| Reuna | Katu | x (m) | z (m) |
| --- | --- | ---: | ---: |
| Etelä | Hannikaisenkatu | 76,9 | 600 |
| Etelä | Rantaväylän ajoradat | 269,0 ja 292,2 | 600 |
| Itä | Rantaväylän ajoradat | 600 | 241,7 ja 262,5 |
| Itä | Piippukatu | 600 | 404,0 |
| Pohjoinen | Hannikaisenkatu | 446,0 | 0 |
| Länsi | Vapaudenkatu | 0 | 452,9 |
| Länsi | Asemakatu | 0 | 194,7 |
| Länsi | Kauppakatu | 0 | 224,6 |
