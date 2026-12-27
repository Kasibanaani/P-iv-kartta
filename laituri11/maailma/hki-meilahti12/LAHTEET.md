# Helsinki · Meilahti ja kerrokset

Paketti täydentää Lautturin Helsingin ulkokarttaa Meilahden suuntaan ja lisää 37 kuvitteellista rakennusta, 108 tutkittavaa kerrosta ja 631 nimettyä huonetilaa. Huoneluvussa ovat mukana vain omalla tunnuksella ja saavutettavalla pisteellä varustetut tilat. Käytäviä ja tasanteita ei ole laskettu mukaan. Vanhojen 60 sisätilan tiedostot säilyvät ennallaan.

## Mitä pelaaja löytää

| Pelipaikka | Kerroksia | Huoneita | Esimerkkejä |
| --- | ---: | ---: | --- |
| Kalliorinteen sairaala | 6 | 57 | Vastaanotto, poliklinikka, kaksi osastoa, kuntoutus ja henkilöstötilat |
| Aallonsillan sairaala | 5 | 46 | Aulapalvelut, päiväkeskus, osasto, toimintaterapia ja koulutus |
| Vanhan Helsingin 35 lisärakennusta | 97 | 528 | Asuntoja, majatalo, työpajoja, kirjasto, galleria, musiikkitalo, elokuvatalo, pesula, kahviloita ja palveluja |

Molemmissa sairaaloissa kulkee pitkä pääkäytävä. Siihen liittyy vastaanotto- ja potilashuoneita, odotusalueita ja henkilökunnan tiloja. Käytävillä on syvennyksiä ja kierrettäviä saarekkeita. Asunnoissa makuuhuoneeseen pääsee paikoin toisen huoneen kautta. Kaupoissa ja näyttelysaleissa on tavallista leveämpiä aukkoja ja kiertoreittejä.

**Kaikki sisätilat, kerrosluvut, kalusteet, ulko-ovien pelipisteet ja nimet ovat kuvitteellisia.** Rakennusten ulkohahmot perustuvat julkiseen karttaan. Sisätilojen tekemiseen ei käytetty rakennusten pohjakuvia, sisäänkäyntitietoja tai turvallisuusjärjestelyjä. Tilat eivät sisällä tehtäviä, henkilöitä tai juoniratkaisuja.

## Kartta ja lisenssi

© [Helsingin kaupunki](https://kartta.hel.fi/avoindata/), kaupunkiympäristön toimiala, kaupunkimittauspalvelut ja yleisten alueiden rekisteri. [Creative Commons Nimeä 4.0](https://creativecommons.org/licenses/by/4.0/deed.fi). Aineisto haettu Suomen aikaa 27.12.2026. Aineistoa on muokattu. Nimeäminen koskee myös ajokokeen keskilinjan pisteitä.

[Helsingin avoin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities) · [Esimerkkihaku rakennusten ulkokuorille](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&version=1.0.0&request=GetFeature&typeName=avoindata:Rakennukset_alue&srsName=EPSG:3879&bbox=25493110,6673860,25495780,6676600,EPSG:3879&outputFormat=application/json).

- Rakennukset_alue, voimassa olevat ulkokuoret. Sairaalan päärakennuksen massa vastaa kohdetta 739619 ja Siltasairaalan massa kohdetta 875359. Nimistöä verrattiin Opaskartta_nimisto-tasoon. Kohteiden muoto ja keskinäinen sijainti säilyvät. Korkeudet ja seinien ulkoasu kuuluvat pelin tyyliteltyyn piirtoon.
- YLRE_Katu_ja_viherosat_kaikki_alue, Liikennevaylat, Puurekisteri_piste ja YLRE_Katuosat_piste antavat pinnat, keskilinjat, maanpinnan suojatiet, puut ja katukalusteet.
- Maavesi_merialue ja Maavesi_muut_vesialueet antavat noin 760 070 m² vettä. Peli käyttää samoja vesirenkaita piirtoon ja törmäyksiin. Ranta seuraa kartan kaaria, niemiä ja lahtia.

EPSG:3879, x = E − 25496520 ja z = 6673390 − N. Julkinen ulkoalue on 1 500 × 2 000 m eli 3 km², x −2500…−1000 ja z −2500…−500. Kaistojen leikkaus on 500 m välein. Pelin kartta.py-muuntimen materiaalit ja kalusteluokat säilyvät. Geometrioista on poistettu toistot ja suoran välipisteet. Rikkoutuneet renkaat korjattiin, sisäkehät säilytettiin ja yhteiset rajapisteet lisättiin tarvittaessa kummallekin puolelle. b, g, t, x ja water ovat desimetrejä. Pistekohteet käyttävät puoliavointa rajausta, länsi ja pohjoinen mukana. Muiden kenttien yksikkö on metri.

### Ladattava muokattu tietokanta etelästä pohjoiseen

| Kaista | z (m) | Tavua |
| --- | --- | ---: |
| [Sibeliuksenpuisto](../hki-meilahti12-sibelius/alue.json) | −1000…−500 | 487 918 |
| [Humallahti](../hki-meilahti12-humallahti/alue.json) | −1500…−1000 | 520 288 |
| [Meilahti](alue.json) | −2000…−1500 | 271 883 |
| [Paciuksenkatu](../hki-meilahti12-pacius/alue.json) | −2500…−2000 | 361 058 |

Nykyiselle kartalle liitytään kohdassa z −500. Mechelininkadun ajoratojen x-arvot ovat −1128,7 ja −1109,7, Merikannontien −1320,8. Vanhaan hki7-lansi-ruutuun ei lisätty pisteitä, joten ensimmäisen kaistan via on tyhjä lista. Katupinnat ja rantaviiva kohtaavat samalla rajalla. Seuraavilla kaistoilla via tarkistaa yhteiset pisteet. Länsireunalla Paciuksenkatu päättyy Turunväylän suuntaan (−2500 m, −2351,5 m). Matka Espooseen ei avaudu. Muita kaupunginosia tai maanteitä ei lisätä.

## Sisäaineiston pysyvät viitteet

[sisat.json](sisat.json) on schema 1 -paketti. Kirjoita käsin suunniteltu tilajako ja kalustus uudelleen vain tarvittaessa komennolla `python3 rakenna.py --kirjoita`. Ilman valitsinta ohjelma vertaa rakennettua tietoa julkaistuun aineistoon. Ei verkkohakuja eikä uusia pakettiriippuvuuksia.

- Rakennustunnus on paketin sisällä pysyvä buildingId. Kerroksen paikallinen id on esimerkiksi `torni-k2` ja Retken tunnus `hki-meilahti12/torni-k2`. Kenttä level on kokonaisluku, 0 tarkoittaa katutasoa. Kenttä levelLabel näyttää kerroksen pelaajalle yhdestä alkaen. Kenttä floor on aina materiaali wood, tile, carpet tai concrete.
- Kenttä door on sama pelillinen katupiste kaikilla rakennuksen tasoilla. Ulkona vain level 0 muodostaa oven. Vanhoilla kerroksettomilla tiloilla puuttuva level tarkoittaa tavallista ovea. Ylemmät tasot kuuluvat V1-haun ja kerrosvalinnan piiriin. Ne eivät saa omaa ulkokartan merkkiä tai suoraa paluuta kadulle.
- Kenttä stairs on yksi paikallinen [x,z]-pari. Kaikissa saman rakennuksen kerroksissa tasanne on samassa paikassa. Valitse E:llä tai toimintopainikkeella kerros, tee lyhyt siirtymä ja siirrä hahmo kohteen stairs-pisteeseen. Sama katsesuunta säilyy. Katutasolle palatessa saapumispaikka on edelleen stairs. Ulos mennään katutason entry-pisteestä. Hissiä ei ole.
- Kenttä spaces sisältää taulukon [paikallinen tunnus, kuvausteksti, x, z] kullekin huoneelle. Tarinastudion viite muodostetaan paketti-, kerros- ja huonetunnuksesta, esimerkiksi `hki-meilahti12/torni-k2/a1`. Säilytä lisäksi paikallinen piste metreinä. Älä käytä järjestysnumeroa taulukossa tai muuttuvaa nimeä tunnisteena. Testi lukitsee 108 alkuperäisen tason koon, tunnisteet, ovet, sisääntulot, tasanteet ja huonepisteet. Lisää tulevat kerrokset loppuun uusilla tunnuksilla.
- Kaikki seinät ja kalusteet käyttävät Retken mittoja. Seinä on 0,16 m ja pelaajan säde 0,32 m. Kaksikymmentä esinetyyppiä, neljä lattiamateriaalia, ikkunat ja lamput antavat piirrolle mitta- ja värivihjeet. Vain aktiivisen kerroksen näkymä tarvitsee luoda. Hylkää edellisen kerroksen piirtoresurssit kerrosta vaihdettaessa.

## Kytkentä ja suorituskyky

Pohja `c4029633e9c553a3c08999692e989eaa55cea2a0`. Haara toimittaa kaupungin datan, omat työkalut ja kokeet. Yhteinen moottori ja valikot kuuluvat arkkitehdille.

1. Lisää [alueet.json](alueet.json) TILES-rekisteriin ja neljä avainta tiedostojärjestyksessä OPEN_AREAS-listan loppuun. INDOORS tarvitsee vain avaimen `hki-meilahti12`. Nykyinen loader osaa lukea kaikki tietueet, mutta käsittelee jokaisen kerroksen ovena. Suodata katuovet, sijaintimerkit ja katuvalikko katutasoon. Säilytä kaikkien tunnusten haku tallennetta varten. Rajoita vanhan sisäkartan Palaa kadulle -toiminto katutasolle.
2. Pelaajan käytettävissä on kahden suorakaiteen yhdiste. Alkuperäinen on [−1500,−500,1500,500], lisäys [−2500,−2500,−1000,−500]. Tyhjät kulmat tulee sulkea liikkeeltä, autoilta ja sijoittelulta. Rajalaatikon täysi koko on 4000 × 3000. Koko kartan tekstuuria käytettäessä 0,5 pikseliä metrille tuottaa 2000 × 1500 pikseliä ja mahtuu 2048-rajaan. Vanha densityFor palauttaisi 4096-laitteella nollan. Tarkista samalla kadut7.cjs:n oletus yhden suorakaiteen pinta-alasta. Kaistojen kokonaisala on 6 km² vanha kartta mukaan luettuna.
3. Säilytä `hki7-lansi/hki7-tre` rajasuodattimessa sekä aiemmat neljä pitkän matkan linkkiä. Hae Helsingin vanhan portin openPoint alkuperäisillä rajoilla. Näin pelin lähtö säilyy pisteessä [−427,−496.5] ja tulo pisteessä [−440.4,−485,1.3102].
4. Alkuperäinen 40 m:n vastustajaruudukko ylittää uusien osien kanssa V1:n 2 000 tunnuksen rajan. Kokeessa vain neljässä uudessa osassa on 64 m:n jako. Alkuperäisten alueiden jako, siemenet ja järjestys säilyvät. V1 hyväksyy 1 550 tunnusta ja kaikki 1 148 vanhaa tunnusta säilyvät. Vanhojen osien tallennusrajaa ei muuteta.
5. [Koepohja](koepohja.cjs) toteuttaa nämä yhteensopivuuskokeet paikallisesti muistissa. Sitä ei ladata peliin. Varsinaisen WebGL-sisäpiirron, yhteisen kameran ja porrassiirtymän hyväksyntä tehdään yhdistetyllä pääarkkitehdin versiolla.

## Toistettavat kokeet

Aja tästä kansiosta. Testit eivät lähetä tietoja palveluun.

- `python3 rakenna.py` vertaa paikallista sisältöä valmiiseen pakkaukseen.
- `node tilat.cjs` avaa tilat Retken lukijalla. Se tarkistaa ovien ja käytävien välit, törmäykset, kalusteet, seinät ja paikkatunnisteet. Se hakee 25 cm:n verkosta reitit, kulkee ne Retken omalla liikefunktiolla molempiin suuntiin ja palauttaa tilan tallenteesta.
- `node kulku.cjs` kokoaa alkuperäisen Helsingin ja laajennuksen, tarkistaa rajapisteet ja kokeilee yhdeksän saumaa jalan edestakaisin. Pääkadun ajokoe käyttää Helsingin Liikennevaylat-keskilinjaa ja pelin autoa noin 2 657 m kumpaankin suuntaan. Rajan lähellä käytetään auton korille tilaa jättäviä päätepisteitä. Liikkuvat vastustajat ovat poissa reittikokeesta. Kävelyverkossa tarkistetaan yhteys aloituksesta jokaiseen uuteen oveen ja maamerkkiin. Lisäksi tarkistetaan 60 vanhaa ja 37 uutta ovea, 244 suunnattua kerrosparia, keskeneräinen matka ja V1.
- `node selain.cjs` tarvitsee Playwrightin ja WebKitin. Eristetty testiprofiili avaa pelin aloituksesta **Valitse alue → Helsinki**, aloittaa koetallenteella sairaalan luota ja käyttää oikeaa sisääntulopainiketta. Kokeen paikallinen porrasvalikko avataan kosketuksella ja palatessa E-näppäimellä. Käytävä kävellään pelin liikefunktiolla ilman reaaliaikaista odotusta. Koe tarkistaa kuudennen kerroksen, paluun katutasolle ja ulos, koealueen tallenteen ja tarinan avaimen säilymisen koskemattomana. Näyttökoot 320 × 568 ja 844 × 390. Testi käyttää pohjan omaa 2D-sisäpiirtoa. Se ei todenna uuden yhteisen WebGL-piirron ulkoasua, varsinaista porrasaikahyppyä, Tarinastudion käyttöliittymää, fyysistä puhelinta tai Pages-julkaisua.
