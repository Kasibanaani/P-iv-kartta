# Lautturi · Hietaniemi ja läntisen Helsingin sisätilat

## Ulkomaailma

© [Helsingin kaupunki](https://kartta.hel.fi/avoindata/), kaupunkiympäristön toimiala, kaupunkimittauspalvelut ja yleisten alueiden rekisteri. Aineisto haettu 26.12.2026 ja muokattu peliin. [Creative Commons Nimeä 4.0 Kansainvälinen](https://creativecommons.org/licenses/by/4.0/deed.fi).

[Helsingin avoin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities) · WFS 1.0.0 · GetFeature · `typeName=avoindata:<taso>` · `srsName=EPSG:3879` · `outputFormat=application/json`. Länsiruudun hakuikkuna oli `25495010,6672880,25495530,6673400,EPSG:3879`. Kymmenen metrin ylimääräinen reunus leikattiin pois.

| Taso | Lähdekohteita | Käyttö |
| --- | ---: | --- |
| Rakennukset_alue | 32 | Voimassa olevien rakennusten ulkokehät ja piha-aukot |
| YLRE_Katu_ja_viherosat_kaikki_alue | 672 | Katu- ja puistopinnat, kentät, nimet ja jalankulkualueet |
| Puurekisteri_piste | 408 | Puut |
| YLRE_Katuosat_piste | 271 | Pelin tuntemat kalusteet, valaisimet, kannet ja merkit |
| Liikennevaylat | 189 | Suojatieviivat ja julkisten kulkuyhteyksien jatkuvuus |
| Opaskartta_nimisto | 82 | [Paikannimien](https://kartta.hel.fi/avoindata/dokumentit/Helsingin_opaskartta_kuvaus.pdf) tarkistus |

Yksi pelimetri vastaa yhtä tasokartan metriä. Yhteinen origo on E 25496520 ja N 6673390. Paikalliset koordinaatit ovat x = E − 25496520 ja z = 6673390 − N. Alueen x on −1500…−1000 m ja z 0…500 m. Pisteistä länsi- ja pohjoisreuna sisältyvät ruutuun. Etelä- ja itäreunan pisteet kuuluvat naapurille. Renkaat ja suojatieviivat ulottuvat rajaan.

Luokittelu ja desimetripyöristys noudattavat pelin `kartta.py`-muunninta. Peräkkäiset saman suoran pisteet yhdistettiin, virheelliset renkaat korjattiin GDALin MakeValid-toiminnolla ja muodot leikattiin ruutuun. Täsmälleen samat rivit säilytettiin vain kerran. Tulos on 27 rakennusosaa, 643 pintaa, 380 puuta, 95 muuta pistekohdetta ja 34 suojatieviivaa. Desimetri kertoo tallennustarkkuuden. Lähteiden sijaintitarkkuus ja kattavuus vaihtelevat. Rakennuskorkeudet, julkisivut, ajoneuvot ja irralliset esineet ovat tyyliteltyjä. Puistojen ja hautausmaan sisäosissa on katualuetta vähemmän yksityiskohtia. Peli ei kuvaa hautapaikkoja tai eri korkeuksilla kulkevia reittejä erillisinä tasoina.

Ruudun oma vapaa aloitus on Arkadiankadun jalkakäytävällä (−1107,5 m, 213,8 m). Helsingin yhteinen aloitus säilyy asemalla. Maamerkkejä ovat Väinämöisenpuistikko, Väinämöisen kenttä, Hietakannas ja Hietaniemen hautausmaan katunäkymä Hietaniemenkadulta.

| Yhteys | Tunnus | x (m) | z (m) |
| --- | --- | ---: | ---: |
| Arkadiankatu itään | arkadiankatu-lansi | −1000 | 197,6 |
| Hietaniemenkatu itään | hietaniemenkatu-lansi | −1000 | 334,6 |
| Hietaniemenkatu länteen | hietaniemi-lansi | −1500 | 51 |
| Väinämöisenkatu pohjoiseen | vainamoinen-pohjoinen | −1083,1 | 0 |

Kaikki neljä pistettä osuvat jalankulkualueelle. Arkadian vastinreunalla täsmäävät 13 rakennusreunan ja 35 pintojen koordinaattia. Suojatiet eivät ylitä saumaa. Länsi- ja pohjoisreunalla peli pysäyttää kulun ennen tarkkaa rajapistettä.

## 30 kuvitteellista sisätilaa

Pelin keksityistä ovista 15 sijaitsee [Kampissa](../hki-lansi/LAHTEET.md) ja 15 [Arkadiassa](../hki-arkadia/LAHTEET.md). Oven edusta valittiin olemassa olevan pelimaailman törmäysreunan ja julkisen jalankulkuverkon välistä. Tukena käytettiin saman kaupungin avointa Liikennevaylat-tasoa hakuikkunalla `25495510,6672880,25496530,6673400,EPSG:3879`. 1 447 lähderivistä tarkasteltiin 541 maanpinnan kävelyväylää. Ovipisteet kuvaavat siirtymää pelissä. Todellisia sisäänkäyntejä, sisätiloja tai kiinteistöjen käyttötarkoituksia ei haettu.

Jokainen tila on piirretty omaan paikalliseen metriavaruuteensa. Nimet, huonejaot, värit ja esineet ovat tätä peliä varten keksittyjä. Ovia ei sidota oikeiden liikkeiden nimiin. Ulkokorttelin muoto ei määritä huonejakoa. Savipajan työsaarekkeet, gallerian kuvaseinät, luistelusalin rata, viherhuoneen istutukset ja teatterin sivukäytävät tuottavat erilaiset kiertoreitit. Neljä lattiamateriaalia, 26 eri mittayhdistelmää, 168 seinäjaksoa ja 688 kaluste- ja somisteriviä. Sisällöt jättävät juonen, tehtävät ja löytöjen merkitykset avoimiksi.

## Kokeet

Aja `node laituri11/maailma/hki3-lansi/kulku.cjs` projektin juuresta. Halutessasi anna toisesta työkopiosta sen `laituri11`-hakemisto argumentiksi.

- Pohjassa `5655e0ed` testin muistissa olevaan alueluetteloon lisätään vain uuden ruudun määritys. Pelin oma moottori kokoaa Helsingin ja testaa molemmat saumat kumpaankin suuntaan. Se palauttaa tallenteet kummallakin puolella.
- Kolme edestakaista kävelyä käyvät kaikissa neljässä kohteessa ja lähestyvät kumpaakin ulkoreunaa. Pitkissä kokeissa liikkuvat vastustajat poistetaan. Törmäykset rakennuksiin ja kalusteisiin säilyvät.
- Narinkalta lasketaan yhtenäinen kävelyverkko. Ulkopelin tallenne palautetaan erikseen kaikilla 30 ovella.
- Erillinen sisätilakoe tarkistaa rajat, värikoodit, esteet, seinien 0,16 metrin paksuuden ja vapaan aloituspisteen. Se käy läpi 0,2 metrin kulkuverkon, tarkistaa yhteyden väljiin lattiapisteisiin ja kulkee kaukaiseen pisteeseen ja takaisin. Pelihahmon säde on 0,32 m. Paikallinen JSON-koe palauttaa tilatunnuksen, sisäpisteen ja ulko-oven. Varsinaisen sisänäkymän, ovitoiminnon ja sisätallenteen selainkoe kuuluu yhteiseen integraatioon.
