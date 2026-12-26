# Arkadiankatu ja Etu-Töölö

© [Helsingin kaupunki](https://kartta.hel.fi/avoindata/), kaupunkiympäristön toimiala, kaupunkimittauspalvelut ja yleisten alueiden rekisteri. Muokattu pelikäyttöön. [Creative Commons Nimeä 4.0 Kansainvälinen](https://creativecommons.org/licenses/by/4.0/deed.fi).

## Aineisto ja muunnos

[Helsingin avoin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities), tilanne haettaessa 26.12.2026 klo 14.47 UTC. Kyselyt tehtiin parametreilla `service=WFS`, `version=1.0.0`, `request=GetFeature`, `typeName=avoindata:<taso>`, `srsName=EPSG:3879`, `bbox=25495510,6672380,25496530,6673400,EPSG:3879` ja `outputFormat=application/json`. Haku kattoi myös naapurustoa saumojen vertailua varten. Pelipakettiin rajattiin vain alla kuvattu ruutu.

| Taso | Käyttö pelissä |
| --- | --- |
| `Rakennukset_alue` | Voimassa olevien rakennusten ulkokehät ja avoimet pihat, 131 rakennusosaa |
| `YLRE_Katu_ja_viherosat_kaikki_alue` | Kadut, jalkakäytävät, aukiot, portaat ja viheralueet, 829 pintaa sekä paikannimet |
| `Puurekisteri_piste` | 250 puuta |
| `YLRE_Katuosat_piste` | 306 kalustetta, kaivonkantta ja muuta pistekohdetta |
| `Liikennevaylat` | 168 suojatieviivaa sekä kävelyreittien ja katujen jatkokohtien tarkistus |
| `Opaskartta_nimisto` | [Opaskartan](https://kartta.hel.fi/avoindata/dokumentit/Helsingin_opaskartta_kuvaus.pdf) paikannimien tarkistus |

Tasomittakaava on 1:1. Projektion EPSG 3879 yhteisestä origosta lasketaan x = E − 25496520 ja z = 6673390 − N metreinä. X kasvaa itään, z etelään. Ruudun rajat ovat x −1000…−500 m ja z 0…500 m. Länsi- ja pohjoisreunan pisteet kuuluvat ruutuun. Itä- ja eteläreunan pisteet kuuluvat naapureille. Pinta- ja viivageometria ulottuu rajaan.

Muunnos käyttää pelin `kartta.py`-luokittelua. Koordinaatit pyöristettiin desimetreihin, moniosaiset kohteet eroteltiin ja peräkkäiset saman suoran pisteet yhdistettiin. Ulkokehät, piharenkaat, pinnat ja suojatiet leikattiin samaan ruutuun GDALilla. Pyöristyksessä syntyneet rengasvirheet korjattiin MakeValid-toiminnolla. Täsmälleen samat rivit säilytettiin vain kerran. Desimetri kuvaa tallennustarkkuutta. Lähtöaineiston mittatarkkuus vaihtelee.

## Paikat ja yhteydet

Arkadian oma vapaa aloituspiste on Arkadian kulmapuiston jalkakäytävällä (−693,9 m, 215,6 m). Helsingin yhteinen aloitus säilyy asemalla. Lutherinkadulla Temppeliaukion kirkon merkki on jalkakäytävällä pyöreän ulkokehän kaakkoispuolella. Sammonpuistikon puistokäytävät, Perhon kenttä ja Leppäsuonaukio täydentävät kävelykierroksen.

| Katu ja suunta | links.id | x (m) | z (m) |
| --- | --- | ---: | ---: |
| Arkadiankatu, yhteys Kamppiin | arkadiankatu | −500 | 248,2 |
| Arkadiankatu länteen | arkadiankatu-lansi | −1000 | 197,6 |
| Hietaniemenkatu länteen | hietaniemenkatu-lansi | −1000 | 334,6 |
| Runeberginkatu pohjoiseen | runeberginkatu-pohjoinen | −802,1 | 0 |
| Mechelininkatu etelään | mechelininkatu-etela | −882,7 | 500 |

Neljä jatkopistettä ovat maanpinnan jalankulkuväylien leikkauksia ulkoreunan kanssa. Pelialue päättyy näillä reunoilla. Julkisivut, korkeudet ja kalusteiden suunnat ovat tyyliteltyjä. Ajoneuvot ja irtoesineet ovat pelin omia fiktiivisiä malleja. Peli esittää ulkotilan yhdessä tasossa. Se ei kuvaa sisätiloja, maanalaisia yhteyksiä tai eri korkeuksilla risteävien väylien tasoeroja.

## Tarkistus

Aja repositorion juuresta `node laituri11/maailma/hki-arkadia/kulku.cjs`. Testi lukee oikeat kaupunkipaketit ja pelin oman moottorin. Pohjassa `b5b07e56` se liittää Arkadian vain testin muistiin. Jos Helsingin alueluettelo jo sisältää Arkadian, se käyttää pelin omaa liitosta.

Kampin rajalla täsmäävät 17 rakennusreunan ja 57 pintojen z-koordinaattia. Yksikään suojatieviiva ei ylitä saumaa. Testi ylittää rajan Kamppiin kytketyltä jalkakäytävältä Arkadiaan, palauttaa tallenteen, palaa takaisin ja palauttaa tallenteen uudelleen. Se tarkistaa myös kohdemerkin, aiemman löydön ja vastustajien tunnukset.

Viidellä edestakaisella kävelyllä testataan Arkadiankadun läpikulku, Lutherinkadun ja Sammonpuistikon yhteys Runeberginkadulle, Sammonpuistikon ja Perhon kentän yhteys Mechelininkadulle, Hietaniemenkatu sekä Perhon kentän ja Leppäsuonaukion yhteys kulmapuistoon. Vain näissä pitkissä kokeissa liikkuvat vastustajat poistetaan. Rakennusten ja kalusteiden törmäykset säilyvät. Kaikki viisi kohdetta ja kaikkien neljän jatkopisteen lähestymiset tarkistetaan. Pelin reunarajoitin pysäyttää pelaajan ennen tarkkaa ulkorajaa.
