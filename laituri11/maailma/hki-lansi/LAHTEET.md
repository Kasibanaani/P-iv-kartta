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

Muunnos noudattaa `kartta.py`-tiedoston luokittelua. Koordinaatit on pyöristetty desimetreihin, suorat osuudet yhdistetty ja moniosainen rakennus jaettu osiin. Alueet ja suojatieviivat on leikattu ruutuun, renkaat suljettu ja pyöristyksessä syntyneet leikkaukset korjattu. Samanlajinen piste samassa desimetripaikassa on mukana vain kerran. Tuloksena on 81 rakennusosaa, 1 587 pintaa, 1 027 pistekohdetta ja 132 suojatieviivaa. Peli ei tarvitse karttapalvelua ajon aikana.

Pelissä näkyvät rakennusten muodot ja katujen pinnat. Julkisivut, korkeudet ja kalusteiden suunnat ovat tyyliteltyjä. Aineisto ei mallinna sisätiloja, maanalaisia yhteyksiä eikä eri korkeuksilla risteäviä väyliä erillisinä kulkutasoina.

## Maamerkit ja aloitus

- Narinkka, x −136,5 m ja z 411,3 m, on avoin kohta kokeilun aloitukselle. Pelihahmon törmäyssäde on 0,32 m. Alueen esteitä ei osunut 8 m:n säteelle tehdyssä ympyränäytteistyksessä.
- [Kiasma](https://kiasma.fi/en/about-kiasma/contact-information/) ja Mannerheiminaukio ovat pohjoisessa. Aukiolla testattu kohta on x −34,3 m ja z 221,1 m.
- [Lasipalatsi](https://amosrex.fi/en/visit-us/) jää Simonaukion pohjoispuolelle ja ulottuu sauman molemmille puolille. Narinkalta länteen kulkeva Salomonkatu vie [Tennispalatsin](https://www.hamhelsinki.fi/kavijalle/saapuminen/) suuntaan.
- Arkadiankatu johtaa länsireunalle. Sen pohjoispuolella erottuvat puistot ja Eduskuntatalon kaareva länsiosa.

## Kulkukokeet

Ensimmäinen koe käytti alkuperäisen pelin `bc5ef96d` liike- ja törmäyslaskentaa erillisessä Node-testissä. Kaksi ruutua sijoitettiin yhteiseen testialueeseen siirtämällä koko aineistoa 500 m itään. Idässä oli rajattu kopio alkuperäisestä kartasta. Tarinaesineet, vastustajat ja robotit jätettiin kokeesta pois. Hahmo kulki ohjaussyötteillä 60 askelta sekunnissa, 0,32 m:n törmäyssäteellä. Matkat on mitattu kuljetusta edestakaisesta reitistä. Ne kuvaavat peliä.

| Lähtö ja reitti | Päätepiste metreinä (x, z) | Edestakaisin |
| --- | --- | ---: |
| Narinkka → Simonaukio → sauman yli, z 401,9 m | 30, 382 | 357 m |
| Narinkka → Salomonkatu länteen | −379, 478 | 604 m |
| Narinkka → Arkadiankatu länteen | −485, 242 | 961 m |
| Narinkka → Mannerheiminaukio → sauman yli, z 235,8 m | 8,9, 268,5 | 723 m |
| Kansalaistori, lähtö idästä (21,1 ja 26,3 m) → länteen z 32 m → itään z 51,4 m | 27,5, 47,4 | 420 m |

Kaikki viisi reittiä onnistuivat kumpaankin suuntaan. Tarkistuksessa jokainen rakennus- ja pintarengas oli suljettu ja geometrialtaan kelvollinen. Rakennusten ja suojatieviivojen leikkauskohdat x = 0 täsmäsivät rajattuun itäiseen koekopioon. Saumalla oleva puu kohdassa z 246,3 m on jätetty asemalle.
