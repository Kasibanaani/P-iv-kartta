# Tampere · Tammela, Sorsapuisto ja Sammonaukio

Valitse **Tampere**. Yhdistetyssä pelikartassa matka alkaa yhä aseman
edustalta. Kulje Itsenäisyydenkatua itään ja jatka Tammelan puistokadun
risteyksestä pohjoiseen stadionille, itään Sammonaukiolle tai etelään
Yliopistonkadulle ja Tampere-talolle. Viisi uutta ulkokohdetta ovat
Tammelan stadion, Sammonaukio, Ilvespuisto, Sorsapuisto ja Tampere-talo.
Itäpaketin oma vapaa koepiste (710 m, 343 m) on Sorsapuiston pohjoislaidalla.

## Avoimet kartta-aineistot

Karttatiedot © Tampereen kaupunki 2026.
[Creative Commons Nimeä 4.0 Kansainvälinen](https://creativecommons.org/licenses/by/4.0/).
Aineistot on rajattu, muunnettu, yleistetty ja täydennetty peliin.
Kaikki karttalähteet ovat saman lisenssin alaisia.

[Tampereen kaupungin rajapinnat](https://www.tampere.fi/kartta/paikkatietoaineistojen-latauspalvelut-ja-rajapinnat)
ja [WFS-tasot](https://geodata.tampere.fi/geoserver/ows?service=WFS&version=1.0.0&request=GetCapabilities).
Alla ovat palvelun vastausajat 26.12.2026 UTC. Kohteiden omat
päivityspäivät vaihtelevat.

- [Tampereen katuosa](https://data.tampere.fi/data/dataset/tampereen-katuosa),
  14.47.14. Tasot `locus:katuosa_RpaStreetPart_CenterLine_gsview`
  ja `locus:klv_osa_RpaStreetPart_CenterLine_gsview`.
- [Puistot ja suojaviheralueet](https://data.tampere.fi/data/dataset/tampereen-asemakaavoitettujen-puistojen-ja-suojaviheralueiden-osat),
  14.47.17. Taso `locus:Asemakaavoitettu_vihera_RpaParkPart_Polygon_gsview`.
- [Tampereen rakennukset](https://data.tampere.fi/data/dataset/tampereen-rakennukset),
  14.47.18. Maanpäälliset ulkoreunat `julkinen:RAKENNUKSET_MAANP_ALUE_MVIEW`.
- [Tampereen bussipysäkit](https://data.tampere.fi/data/dataset/tampereen-bussipysakit),
  14.47.23. Taso `joukkoliikenne:joli_bussi_ja_ratikkapysakit_gsview`.

Haku tehtiin WFS 1.0.0 GetFeature -pyynnöillä GeoJSON-muodossa.
Sekä tuloksen että hakuikkunan `327250,6821500,329350,6823600` järjestelmä
on ETRS-TM35FIN (EPSG 3067), itä ensin. Peliin leikattu alue on
E 328600–329200 ja N 6822250–6822850. Pelissä x = E − 328000 ja
z = 6822850 − N. Yksi tasometri on yksi peliyksikkö.

## Kartasta peliksi

- Ruudun kohdalla oli 359 katuviivan osaa (noin 5,58 km) ja 976 kävelyn
  ja pyöräilyn viivan osaa (noin 14,93 km). Mukana on rinnakkaisia linjoja.
  Keskilinjoista muodostettiin 6,6–8 m ajoratoja sekä 2,4–3 m väyliä.
  Päällekkäiset saman lajin kaistat yhdistettiin. Leveydet, materiaalit,
  risteysalueiden kiveykset ja 58 suojatietä ovat tulkintoja.
- Leikatut ulkokehät, aukot ja pinnat yksinkertaistettiin enintään 0,18 m
  toleranssilla ja pyöristettiin desimetreihin. Tallennustarkkuus ei kuvaa
  mittausvirhettä. Tammelankadun ja Vellamonkadun väliselle kävelyväylälle
  jätettiin tilaa kohdassa, jossa ulkoreuna peittäisi kulun tasomallissa.
  Asemanpuoleiset pintojen reunat sovitettiin vanhaan tiedostoon.
- Puistonurmien rajaama Sorsalampi on tulkittu kuljettavaksi jääksi.
  Rantaviiva on johdettu viheralueiden välistä. Stadionin kenttäviivat,
  Tampere-talon pylväsrivi, sisäänkäyntien ilme, korkeudet, ratikkaraiteet,
  pysäkkimerkit, kasvillisuus, autot ja kalusteet ovat pelilavastusta.
  Ratikan kaksi linjaa haarautuvat Sammonaukiolla. Mallissa on vain
  ulkotiloja. Peli ei kysy karttatietoja ulkoiselta palvelulta.
- Paketti sisältää 94 rakennusmonikulmiota, 171 maanpintaa, 866 pistettä,
  58 suojatietä, 4 kiskoreittiä ja 51 käsin sommiteltua esinettä.
  Tiedoston koko on 107 087 tavua.

## Liitokset

| Tunnus | Yhteys | x (m) | z (m) |
| --- | --- | ---: | ---: |
| `itsenaisyys-ita` | Yhteinen raja aseman kanssa | 600 | 245,3 |
| `teiskontie-ita` | Teiskontie | 1200 | 182,2 |
| `sammonkatu-ita` | Sammonkatu | 1200 | 349,9 |
| `kaleva-pohjoinen` | Kalevan puistotie | 1010,1 | 0 |
| `yliopisto-etela` | Yliopistonkatu | 606,1 | 600 |
| `viinikka-etela` | Viinikankatu | 845,8 | 600 |

## Reittikoe 26.12.2026

Aja `node laituri11/maailma/tre-ita/kulku.cjs`. Koe käyttää pelin omaa
liikettä ja törmäyksiä. Liikkuvat vastukset ja huoltokoneet on poistettu
kävelyn ajaksi. Versioissa `b5b07e56` ja `f0f65d52` testi kokoaa molemmat
oikeat paketit muistiin. Kun kaupungin aluevalikoimassa on `tre-ita`,
se käyttää suoraan pelin `joinCity`-kokoajaa.

- Asemalta Itsenäisyydenkatua pitkin yhdeksän meno-paluuta, yhteensä
  17 070,36 m. Kaikki viisi maamerkkiä ja kuusi liitosta alle 3 m etäisyydelle.
  Itäpaketin koepisteen kautta kuljettiin Sorsapuiston reitillä.
- Viiden rakennuksen ja 16 pintajakson reunat sekä molemmat kiskoparit
  täsmäsivät. Rajalla ei katkea suojateitä. Kuuden katuylityksen vapaa tila
  tarkistettiin 5 m matkalla molemmin puolin, kymmenen kävely- ja
  pyöräylityksen 1,5 m matkalla. Tarkistussäde oli 0,43 m.
- Testi avaa vanhan aseman V1-tallenteen ja tarkistaa paikkamerkin,
  löydetyn kohteen ja vastustajien tunnukset. Lisäksi se tallentaa ja
  lataa kävelyn aikana saumalla, määränpäässä ja aseman edustalla.
- Erillisessä koekopiossa `b5b07e56` aluevalikoimaan lisättiin vain
  itäpaketti ja sen edellyttämät rajat. Pelin `testit/alueet.cjs` tarkisti
  Tampereen valinnan, liikkeen, kartan, koetallenteen ja tarinan erillisen
  tallenteen WebKitillä (320 × 568) ja Chromiumilla (390 × 844).
  Nämä ovat selainemulaatioita. Julkaistun version tarkistus kuuluu
  yhteiseen integraatioon.
