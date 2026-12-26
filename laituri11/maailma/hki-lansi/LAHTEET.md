# Kamppi ja länteen johtavat kadut

## Aineisto

Karttapohja © [Helsingin kaupunki](https://kartta.hel.fi/avoindata/), kaupunkiympäristön toimiala, kaupunkimittauspalvelut ja yleisten alueiden rekisteri. Haettu 26.12.2026. [Creative Commons Nimeä 4.0 Kansainvälinen](https://creativecommons.org/licenses/by/4.0/deed.fi).

[Helsingin avoin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities) · `avoindata` · WFS 1.0.0 · `GetFeature` · `EPSG:3879` · `bbox=25496020,6672890,25496520,6673390,EPSG:3879` · `outputFormat=application/json`.

| Karttataso | Lähdekohteita | Käyttö |
| --- | ---: | --- |
| `Rakennukset_alue` | 79 | Voimassa olevat ulkorajat ja avoimet pihat |
| `YLRE_Katu_ja_viherosat_kaikki_alue` | 1 591 | Ajoradat, jalkakäytävät, aukiot, viheralueet ja portaat |
| `Puurekisteri_piste` | 202 | Puut |
| `YLRE_Katuosat_piste` | 1 031 | Valaisimet, istuimet, pysäkkikatokset ja muut katukalusteet |
| `Liikennevaylat` | 763 | Suojateiden viivat ja kulkureittien tarkistus |
| `Opaskartta_nimisto` | 158 | Paikannimien tarkistus |

## Muunnos

Pelin yhteinen Helsingin origo on E 25496520, N 6673390. X kasvaa itään ja z etelään. Kampin alue ulottuu x −500…0 m ja z 0…500 m. Yksi metri maastossa on yksi metri pelissä. Alueen sisällä ei ole omaa siirtoa. Tasan kohdassa x = 0 olevat pisteet kuuluvat aseman puolelle.

Muunnos noudattaa `kartta.py`-tiedoston luokittelua. Koordinaatit on pyöristetty desimetreihin ja peräkkäiset samansuuntaiset suorat yhdistetty. Kaksiosaisen rakennuskohteen osat on erotettu. Rakennukset, alueet ja suojatieviivat on leikattu samaan rajaan kuin asemalla. Renkaat sulkeutuvat rajalla vain rakennuksen sisällä. Pyöristyksessä syntyneet renkaiden leikkaukset on korjattu GDALin MakeValid-toiminnolla. Pisteet on rajattu alueeseen ja samassa desimetripaikassa olevat samanlajiset kaksoiskappaleet poistettu.

Tuloksena on 81 rakennusosaa, 1 587 pintaa, 1 027 pistekohdetta ja 132 suojatieviivaa. Peli ei tarvitse karttapalvelua ajon aikana. Julkisivut, korkeudet, kalusteiden suunnat ja pylväsrivin mitat ovat tulkintoja. Ajoneuvot ja irtoesineet ovat fiktiivisiä. Aineisto ei mallinna sisätiloja, maanalaisia yhteyksiä eikä eri korkeuksilla risteäviä väyliä erillisinä kulkutasoina.

## Maamerkit ja aloitus

- Narinkka, x −136,5 m ja z 411,3 m, on Kampin avoin aloituskohta. Yhteinen Helsinki alkaa aseman puolelta.
- [Lasipalatsi](https://amosrex.fi/en/visit-us/) näkyy Simonaukion pohjoispuolella ja ulottuu sauman molemmille puolille. Narinkalta länteen kulkeva Salomonkatu vie [Tennispalatsin](https://www.hamhelsinki.fi/kavijalle/saapuminen/) suuntaan.
- [Kiasma](https://kiasma.fi/en/about-kiasma/contact-information/) ja Mannerheiminaukio sijaitsevat Lasipalatsista pohjoiseen. Kansalaistori on alueen koillisosassa.
- [Eduskuntatalon](https://eduskunta.fi/fi/vieraile-ja-osallistu/eduskuntatalo) julkisivun 14 pylvästä on tehty pelin valmiilla pylväsmallilla.
- Läntinen jatko on Arkadiankadun eteläinen jalkakäytävä, x −500 m ja z 248,2 m. Jatko on merkitty kartalle. Pelialue päättyy kaupungin nykyiseen reunaan.

## Kulkukokeet

Aja yhteisessä pelipohjassa `node laituri11/maailma/hki-lansi/kulku.cjs`. Erillisessä työhaarassa anna argumentiksi yhteisen pelin `laituri11`-hakemisto, jossa on myös `maailma/hki-asema/alue.json`. Testi käyttää Kampin karttaa omasta kansiostaan ja lukee yhteisen pelimoottorin muuttamatta sitä.

Mitatut saumat x = 0 ovat Kansalaistori (`sauma1`, z 51,4 m) ja Simonaukio (`sauma2`, z 401,9 m). Kummallakin testataan suora ylitys molempiin suuntiin, tallennus ja palautus. Mannerheiminaukiolla z 235,8 m kulku onnistuu kaartamalla pollareiden välistä.

Muut reitit kuljetaan ohjaussyötteillä 60 askelta sekunnissa, 0,32 m:n törmäyssäteellä. Kulkukoe jättää vastustajat ja robotit pois, jotta sama reitti on toistettavissa. Taulukossa on edestakainen matka pelissä.

| Lähtö ja reitti | Päätepiste metreinä (x / z) | Edestakaisin |
| --- | --- | ---: |
| Narinkka → Simonaukio → sauman yli | 30 / 382 | 357 m |
| Narinkka → Salomonkatu länteen | −379 / 478 | 604 m |
| Narinkka → Arkadiankatu länteen | −497 / 248 | 991 m |
| Narinkka → Mannerheiminaukio → sauman yli | 8,9 / 268,5 | 723 m |
| Kansalaistori, lähtö idästä → länteen z 32 m → itään z 51,4 m | 27,5 / 47,4 | 420 m |
| Arkadiankatu → Eduskuntatalo | −192 / 87,5 | 416 m |

Kokeessa käytettiin pohjaa `7e8ebeb` ja aseman haaraa `86de9f4`. Rakennusten ja suojateiden leikkauspisteet x = 0 täsmäsivät desimetrin tarkkuudella. Molemmat saumat ja kaikki kuusi reittiä toimivat kumpaankin suuntaan. Hahmo pääsi metrin päähän jokaisesta kuudesta maamerkistä.
