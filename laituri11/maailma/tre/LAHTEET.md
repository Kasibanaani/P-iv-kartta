# Tampereen asemanseutu

Pelin aluevalikossa **Tampere** avaa aseman edustan. Paikallinen aloituspiste on
x = 237,5 m ja z = 288,5 m. Maamerkkeinä ovat Tampereen rautatieasema,
Hämeenkatu, Posteljooninpuisto, Pakkahuoneenaukio, Torni-hotelli ja veturitallit
yhtenä kohteena sekä Tuomiokirkonkadun kävelykatu. Jokainen merkki on sijoitettu
kävellen saavutettavaan ulkopisteeseen.

## Kartta-aineistot

Karttatiedot © Tampereen kaupunki 2026.
[Creative Commons Nimeä 4.0 Kansainvälinen](https://creativecommons.org/licenses/by/4.0/).
Aineistoja on rajattu, muunnettu, yksinkertaistettu ja täydennetty peliä varten.

Lähteenä on [Tampereen kaupungin avoin WFS-palvelu](https://www.tampere.fi/kartta/paikkatietoaineistojen-latauspalvelut-ja-rajapinnat).
Käytössä on 26.12.2026 haettu tilanne. Palvelun vastausten ajat ovat UTC-aikoja.
Yksittäisten kohteiden päivityspäivät vaihtelevat.

- [Tampereen katuosa](https://data.tampere.fi/data/dataset/tampereen-katuosa),
  klo 13.18.49. Katujen ja kevyen liikenteen keskilinjat
  `locus:katuosa_RpaStreetPart_CenterLine_gsview` ja
  `locus:klv_osa_RpaStreetPart_CenterLine_gsview`.
- [Tampereen rakennukset](https://data.tampere.fi/data/dataset/tampereen-rakennukset),
  klo 13.18.55. Maanpäälliset ulkoreunat `julkinen:RAKENNUKSET_MAANP_ALUE_MVIEW`.
- [Tampereen puistot ja suojaviheralueet](https://data.tampere.fi/data/dataset/tampereen-asemakaavoitettujen-puistojen-ja-suojaviheralueiden-osat),
  klo 13.21.29. `locus:Asemakaavoitettu_vihera_RpaParkPart_Polygon_gsview`.
- [Tampereen bussipysäkit](https://data.tampere.fi/data/dataset/tampereen-bussipysakit),
  klo 13.19.03. Kaupungin nykyinen pysäkkitaso
  `joukkoliikenne:joli_bussi_ja_ratikkapysakit_gsview`.

## Mittakaava ja tulkinnat

[GetCapabilities](https://geodata.tampere.fi/geoserver/ows?service=WFS&version=1.0.0&request=GetCapabilities)
luettelee tasot. Haku käytti GeoJSON-muotoa ja EPSG 3878 -ikkunaa
`24487300,6820450,24488500,6821650`. Geometriat muunnettiin pyprojilla
ETRS-TM35FIN-järjestelmään (EPSG 3067, itä ensin). Pelialue on 600 × 600 m
välillä E 328000–328600 ja N 6822250–6822850. Yksi karttametri vastaa yhtä
peliyksikköä. x = E − 328000 ja z = 6822850 − N.

- Alueella oli 319 katuviivan osaa ja 760 kevyen liikenteen viivan osaa.
  Keskilinjoista muodostettiin pelin pinnat. Kadun leveys ja materiaali
  ovat tulkintoja. Päällekkäiset saman materiaalin pinnat yhdistettiin.
- Ulkoreunat ja pinnat rajattiin sekä pyöristettiin desimetreihin.
  Yksinkertaistustoleranssi oli enintään 0,19 m. Pyöristys kuvaa tallennustarkkuutta.
  Lähteen sijaintitarkkuus ja käsin tehdyt poikkeukset vaihtelevat.
  Itsenäisyydenkadun julkinen alikulku ja Tuomiokirkonkadun kävelyväylä
  pidettiin kuljettavina avaamalla kaksiulotteisen seinälinjan päällekkäisyydet.
- Paketti sisältää 130 rakennusmonikulmiota, 171 maanpintaa, 810 pistettä,
  43 tyyliteltyä suojatietä, 17 kiskoviivaa ja 35 erikseen sijoitettua esinettä.
  Julkisivut, korkeudet, aukioiden kiveys, raiteet, liikennevälineet, kasvillisuus
  ja kalusteet on sovitettu pelin kuvakieleen. Kiskot ovat lavastetta.
  Mallissa on vain ulkotiloja. Pelin aikana ei tarvita karttapalvelua.

## Jatkosuunnat

Pisteet ovat metrejä samasta origosta. Viereisen alueen kannattaa viitata
samaan tunnukseen. Pelaaja pysähtyy nykyisen koealueen reunaan.

| Tunnus | Katu | x | z |
| --- | --- | ---: | ---: |
| `tre/hameenkatu-lansi` | Hämeenkatu länteen | 0 | 297,5 |
| `tre/rautatie-pohjoinen` | Rautatienkatu pohjoiseen | 160,3 | 0 |
| `tre/itsenaisyys-ita` | Itsenäisyydenkatu itään | 600 | 245,3 |
| `tre/rautatie-etela` | Rautatienkatu etelään | 221,5 | 600 |
| `tre/ratapiha-etela` | Ratapihankatu etelään | 334,6 | 600 |
| `tre/hatanpaa-etela` | Hatanpään valtatie etelään | 37,9 | 600 |

## Tarkistus

26.12.2026 kaupunkipohjalla `7e8ebeb619222a985fc41718b6e71be2d443e4fe`.
Aja pelin ja Tampereen sisältävässä puussa `node laituri11/maailma/tre/reitit.cjs`.
Pelin omassa moottorissa käveltiin aseman edustalta kunkin kuuden jatkosuunnan
lähelle ja takaisin. Muut kierrokset kulkivat Posteljooninpuistoon, veturitalleille,
Tuomiokirkonkadulle, Rongankadun kautta Tammelaan sekä Pakkahuoneenaukiolle.
Yhteensä 11 meno-paluuta ja 8 034,62 m. Pelin törmäykset ja liike olivat käytössä.
Reittikoe poisti liikkuvat vastukset ja huoltokoneet kävelyn ajaksi.
Kaikki kuusi paikkamerkkiä ja kuusi reunapistettä saavutettiin alle kolmen metrin
päähän. Alkuperäisten katuviivojen tarkistuksessa löytyi 28 reunan ylitystä ja
keskilinjoilla ei ollut kiinteitä esteitä 0,35 metrin säteellä pelattavan rajan sisällä.
