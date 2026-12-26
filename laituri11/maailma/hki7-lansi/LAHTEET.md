# Etu-Töölö ja Töölönlahden länsireuna

[Lataa muokattu karttatietokanta](alue.json) · [Ajo- ja kulkukoe](kulku.cjs)

© [Helsingin kaupunki](https://kartta.hel.fi/avoindata/), kaupunkiympäristön toimiala, kaupunkimittauspalvelut ja yleisten alueiden rekisteri. Aineistot haettu 27.12.2026 Suomen aikaa. [Creative Commons Nimeä 4.0](https://creativecommons.org/licenses/by/4.0/deed.fi). Aineistoja on yhdistetty, leikattu, muunnettu ja yksinkertaistettu peliin. Sama lähde ja lisenssi koskevat testin ajoratojen pisteitä.

## Lähteet ja mittakaava

[Helsingin avoin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities) · [Esimerkkihaku katuverkosta](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&version=1.0.0&request=GetFeature&typeName=avoindata:Liikennevaylat&srsName=EPSG:3879&bbox=25495010,6673380,25496530,6673900,EPSG:3879&outputFormat=application/json). Sama hakuikkuna muissa tasoissa, reunavara 10 m.

| Taso nimiavaruudessa `avoindata` | Käyttö |
| --- | --- |
| Liikennevaylat | Ajoratojen ja kävelyväylien keskilinjat, rajan leikkaukset sekä maanpinnan suojatiet |
| YLRE_Katu_ja_viherosat_kaikki_alue | Katu- ja viherpinnat, paikannimet ja maamerkkien kulkukelpoiset kohdat |
| Rakennukset_alue | Voimassa olevien rakennusten ulkokuoret |
| Puurekisteri_piste ja YLRE_Katuosat_piste | Puut ja kadunkalusteet |
| Maavesi_merialue ja Maavesi_muut_vesialueet | Rannat ja vesiesteet |

EPSG:3879, x = E − 25496520 ja z = 6673390 − N metreinä. Alue on 1 500 × 500 m, x −1500…0 ja z −500…0. Pistemäiset kohteet kuuluvat länsi- ja pohjoisreunalla tähän alueeseen. Peli lukee b-, g-, t-, x- ja water-kentät kokonaisina desimetreinä. Muut sijainnit ovat metreinä. Kymmenesosaan pyöristys kuvaa tallennustarkkuutta.

Pinnat ja kuoret leikattiin kolmena 500 m kaistana vanhojen ruutujen mukaan. Materiaalit ja kalusteluokat seuraavat pelin kartta.py-muunninta. Renkaiden aukot säilytettiin, rikkoutuneet geometriat korjattiin ja päällekkäiset tietueet poistettiin. Pintojen lähes suorilta osuuksilta karsittiin välipisteitä 1 cm:n paikallisella toleranssilla. Rajapisteet säilytettiin. Paketissa on 291 rakennusosaa, 1 999 pintaa, 1 391 pistettä, 351 suojatieviivaa ja viisi vesipolygonia. Koko on 519 677 tavua.

Oma aloitus on Mika Waltarin puiston aukiolla (−823,5 m, −306,2 m). Muita maamerkkejä ovat Hesperianesplanadi, Toivo Kuulan puisto, Leikkipuisto Taivallahti, Apollonpuistikko, Töölönlahdenpuisto, Hakasalmenpuisto, Museonpuisto ja Kansalaistori. Merkit on valittu nimettyjen aukioiden ja polkujen sisältä. Kaupungin aloitus säilyy asemalla.

## Rajat ja tulo

| Tunnus | x (m) | z (m) | Yhteys |
| --- | ---: | ---: | --- |
| vainamoinen-pohjoinen | −1083,1 | 0 | Väinämöisenkatu, hki3-lansi |
| runeberginkatu-pohjoinen | −802,1 | 0 | Runeberginkatu, hki-arkadia |
| mannerheimintie-pohjoinen | −179,1 | 0 | Mannerheimintie, lähtevä ajorata |
| mannerheimintie-etela | −192,4 | 0 | Mannerheimintie, saapuva ajorata |
| hki7-yhteys-1 | 0 | −130,3 | Töölönlahdenkatu, ajorata |
| hki7-yhteys-2 | 0 | −124,7 | Töölönlahdenkatu, jalkakäytävä |
| hki7-yhteys-3 | 0 | −137,4 | Töölönlahdenkatu, kävely- ja pyörätie |
| hki7-tre | −427 | −500 | Mannerheimintie pohjoiseen |

Mannerheimintien eteläliitokset mitattiin hki-lansi-ruudun rajalta. Vanhassa aineistossa näillä ei ole nimettyjä vastinpareja. Pohjoisportti on EPSG:3879-pisteessä (25496093, 6673890). Vastakkainen ajorata leikkaa reunan kohdassa (−444,4 m, −500 m). Paluupaikka `[-440.4,-485,1.3102]` on 15 m sisällä, nokka kohti keskustaa. Kulma on radiaaneja +x-suunnasta kohti +z-suuntaa. Reittitekijän Digiroad-mittauksen ero kaupungin lähtevään keskilinjaan on x-suunnassa +1,03 m ja tulokaistaan −0,13 m. Yhteys käyttää samaa porttitunnusta. Tähän pakettiin ei lisätty yhdysviivoja tai maantieosuuksia.

## Tarkistus

Aja projektin juuresta `node laituri11/maailma/hki7-lansi/kulku.cjs`. Itäruudun voi antaa viimeisenä argumenttina polkuna sen alue.json-tiedostoon. Kun itäruutu on rinnalla, testi ottaa sen automaattisesti mukaan. Ilman sitä itäsauma jää testaamatta.

Kokeet tehtiin pohjalla `b522eced02d820da64c83c06f423c802b9197e25` ja itäruudulla `f1f3f11978f6f12d92f36068af66e516203b3f6e`. Rekisteröinti ja vanhan sisäiseksi jäävän hki-asema/toolonlahdenkatu-linkin säilytys tehtiin vain testiprosessissa.

- Etelän kaikkien kolmen ruudun ja idän rakennus-, pinta-, vesi- ja suojatierajojen koordinaattijoukot täsmäsivät. Idässä on 84 yhteistä pintapistettä. Seitsemän nimettyä sisäliitosta ylitettiin jalan molempiin suuntiin ja tila palautettiin jokaisen ylityksen jälkeen.
- Aloituksesta löytyi kävely-yhteys kahden metrin päähän kaikista yhdeksästä maamerkistä, kahdeksasta liittymästä ja tulopaikasta. Koe käyttää metrin verkkoa, väliaskeleita ja pelin kiinteitä esteitä.
- Mechelininkadun molemmat ajoradat (514 m kumpikin), Runeberginkadun molemmat ajoradat (505 m kumpikin) ja Mannerheimintien ajoradat (560 ja 558 m) ajettiin kumpaankin suuntaan pelin autolla. Kokeet alkavat 5 m vanhalla puolella ja päättyvät 6 m ennen ulkoreunaa auton korin vuoksi. Mechelininkadun kahden lyhyen osan korkeustasoa ei ollut määritelty. Tulkitsin ne yhtenäisen kadunpinnan mukaan. Töölönlahdenkatu ylitettiin myös autolla kumpaankin suuntaan. Pitkissä ajokokeissa liikkuvat vastustajat olivat poissa.
- Tulopaikalla auton kori mahtui, autosta pääsi pois ja takaisin, V1 palautui ja ajo vanhaan katuverkkoon onnistui (551 m). Aiemmat 615 vastustajatunnusta, 60 ovea, karttamerkki, auton paikka ja keskeneräisen matkan etenemä säilyivät.
- Paikallinen WebKit-kosketuskoe 320 × 568 avasi valikosta Helsingin, vanhan Tampere-yhteyden ja paluun Helsinkiin. Mika Waltarin puiston merkki tallentui koealueen omaan V1-avaimeen. Tarinan avain pysyi tyhjänä. Tämä koe tehtiin ennen yhden päällekkäisen pinnan poistoa. Peli itsekin poistaa täsmälleen samat tietueet yhdistämisessä.

Kaupunkien yhteinen julkaisu, uuden portin aikahyppy ja fyysisen puhelimen koe kuuluvat integraatioon.
