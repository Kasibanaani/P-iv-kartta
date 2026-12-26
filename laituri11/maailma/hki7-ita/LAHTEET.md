# Helsinki · Kaisaniemi, Siltavuorensalmi ja Hakaniemen sillat

© Helsingin kaupunki 2026, kaupunkimittauspalvelut, kaupunkiympäristön toimiala ja yleisten alueiden rekisteri. Muokattu. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fi).

[Avoin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities) · [Aineistokuvaus](https://kartta.hel.fi/avoindata/dokumentit/HKI_wfs-avoin-data-kuvaus.pdf).
[Lataa muokattu karttatietokanta](./alue.json) · Lautturi, Helsinki itä. Rakennettu 27.12.2026. Kaikki pelin tarvitsemat karttatiedot ovat paketissa.

Haku 27.12.2026 Suomen aikaa. WFS 1.0.0 GetFeature, avoindata, GeoJSON, BBOX 25496520,6673386,25498024,6673894 (EPSG 3879).
### Käytetyt tasot

- YLRE_Katu_ja_viherosat_kaikki_alue ja Liikennevaylat. Pintojen rajat, yleispiirteiset pintamateriaalit, ajoratojen liittymät ja suojatiet.
- Rakennukset_alue. Voimassa olevien rakennusten ulkokuoret.
- Puurekisteri_piste ja YLRE_Katuosat_piste. Puut ja osa katukalusteista. Mallit ja törmäyssäteet tulevat pelistä.
- Maavesi_merialue ja Maavesi_muut_vesialueet. Vesirajasta poistettiin sillankannet katualueiden perusteella 30 cm:n pelivaralla.
- Opaskartta_nimisto. Nimistön tarkistus. Opaskartta_alue oli vertailussa. Vesien esteisiin ei leikattu opaskartan irrallisia siltamerkintöjä.

## Sovitus

Pelikartalla x = E − 25496520 ja z = 6673390 − N. Metrit ovat karttametrejä. Rajaus [0, −500, 1500, 0]. Pisteiden länsi- ja pohjoisreuna sisältyvät. Kuoret, pinnat ja suojatiet on leikattu rajalle. Rengasvirheet on korjattu GDALilla. Geometriat on pyöristetty desimetreiksi. Reunaa koskemattomia katupintoja on yksinkertaistettu 15 cm ja vesiä 18 cm. Länsireunalla 18 puistopinnan materiaalit noudattavat lännen kartta.py-luokitusta. Kahdesta pintatietueesta poistettiin toistuvat kopiot. Eteläreunalla puistomateriaaleja ja leikkauskohtia on sovitettu vanhoihin ruutuihin. Maamerkkien havaintopisteet, aloitus ja raitiokiskojen piirtoviivat on aseteltu käsin. Liittymien paikat perustuvat katuverkon leikkauksiin. Sillat ovat pelissä yhdessä tasossa. Peli ei kuvaa ajosuuntia tai ajolupia.

Piirrettyjä raitiokiskoja jatkettiin edellisistä päätepisteistä (659,9 ja 665 m). Aseman kahdeksan tyyliteltyä raidetta jatkuvat pelin vanhasta piirroksesta. Pitkittäinen pelipuomi jakaa ratapihan, jotta sen yli ei synny uutta katuyhteyttä. Raiteet ja puomi ovat pelin grafiikkaa. Mukana ei ole todellisten ratajärjestelyjen tai sisätilojen tietoja.

## Mitat ja liitokset

750 000 m², 223 rakennusosaa, 1 891 pintaa, 1 290 puu- ja kalustepistettä, 162 suojatieviivaa ja 11 vesipolygonia. Vesien renkaat ovat rakennusten tapaan desimetrejä. Maamerkit ovat Makasiinipuisto, Kaisaniemenpuisto, Kaisaniemen kenttä, Pitkäsilta, Hakaniemensilta ja Liisanpuistikko. Paikallinen aloitus on Kaisaniemenpuistossa (368, −88). Kaupungin varsinainen aloitus säilyy ennallaan.

| Tunnus | x (m) | z (m) | Yhteys |
| --- | ---: | ---: | --- |
| toolonlahdenkatu | 68,6 | 0 | asema |
| kaisaniemenkatu-pohjoinen | 654,9 | 0 | Kaisaniemenkatu |
| unioninkatu-pohjoinen | 731,9 | 0 | Unioninkatu |
| mariankatu-pohjoinen | 1058,6 | 0 | Mariankatu |
| pohjoisranta-pohjoinen | 1336,9 | 0 | Pohjoisranta |
| hki7-yhteys-1 | 0 | −130,3 | Töölönlahdenkatu, ajorata |
| hki7-yhteys-2 | 0 | −124,7 | jalkakäytävä |
| hki7-yhteys-3 | 0 | −137,4 | kävely ja pyöräily |
| siltasaarenkatu-pohjoinen | 712,7 | −500 | jatkokohta |
| hakaniemensilta-pohjoinen | 1141,9 | −500 | jatkokohta |
| tervasaarenkannas-ita | 1500 | −73,9 | jatkokohta |

Alueella ei ole omaa maantieporttia. Vanha hki-asema/toolonlahdenkatu on säilytettävä myös sisäisenä liittymänä. Rekisteröi alue vanhojen kolmen etelänaapurin jälkeen.

## Kulkukoe

Aja `node laituri11/maailma/hki7-ita/kulku.cjs` pelirepon juuressa. Jos länsipaketti on toisessa työkopiossa, anna sen alue.json polkuna ensimmäisessä argumentissa. Ilman länsipakettia testi ilmoittaa länsiylitysten jäämisestä väliin. Testi käyttää pelin omaa moottoria, kiinteitä esteitä ja auton ohjausta. Ennen yhteistä integraatiota se lisää ruudut ja säilyttää vanhan reittiviitteen muistissa.

Viisi eteläsaumaa ajettiin molempiin suuntiin. Pitkänsillan koe ulottuu Kaisaniemenkadun pohjoiseen johtavalta ajoradalta (x = 676,8 kohdassa z = 0) Siltasaarenkadulle, noin 518 m. Nimetty vastakkaisen ajoradan sauma x = 654,9 testattiin erikseen. Pohjoisrannasta Hakaniemensillan kautta ajettiin noin 611 m. Ajolinjat kiertävät valaisimia ja päättyvät ennen kartan reunaa. Paluu samaa linjaa tarkistaa pelin kuljettavuuden. Ajosuunnat eivät ole liikenneohjeita.

Töölönlahdenkatua ajettiin aseman puolelta länsirajan yli noin 205 m ja takaisin. Lisäksi tarkistettiin pelaajan vapaa tila kunkin länsiyhteyden molemmin puolin. Ensimmäisessä kokeessa länsipuoli tuli saman WFS:n 25 metrin levyisestä koekaistasta. Tarkistukset kattavat myös vesiesteet, maamerkit, vanhan V1-tallenteen tunnukset, 60 ovea ja autoon tallennetun tilanteen palautuksen Hakaniemensillalla.

Yhteiskokeessa lännen versio 05d9698e ja itä jakoivat 84 pintapistettä. Testi vertaa myös kaikkien 79 reunavälin materiaalit.
