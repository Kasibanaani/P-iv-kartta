# Karku

Vaihe: kokeilu · Versio: 2 (uusi pyörä ja nopeuden säätö) · Päivitetty: 28.12.2026 · Käyttölinkki: https://kasibanaani.github.io/P-iv-kartta/karku/

Itse rakennetulla moottoripyörällä karkuun zombeja vuorten ympäröimässä laaksossa, ennen kuin yö tulee. Oma pelinsä: Lautturi on ennallaan. Paikat ovat keksittyjä.

## Valmiina

- **Pako:** kylän läpi, sillan yli ja vuoren serpentiiniä solaan. Heti sillan jälkeen tallentuu jatkopaikka, josta valikko tarjoaa *Jatka sillalta*. Pimeä tulee vajaassa neljässä minuutissa. Pelkkä pimeä ei päätä peliä, mutta silloin näkee vain ajovalon verran.
- **Vapaa ajo:** koko laakso ilman kiirettä. Ilta, yö ja aamu vuorottelevat. Zombeja Ei, Vähän, Sopivasti tai Paljon.
- **Laakso:** päätie, kylä, silta, peltotie, rantatie, metsäpolku, tunneli, serpentiini ja sola. Asfaltin ulkopuolella pääsee ajamaan, mutta hitaammin.
- **Pyörä:** lähitulevaisuuden dystopian oma rakennelma, ei krossi eikä harrikka. Matala runko, ylileveät nappularenkaat (takana 38 cm, halkaisija 66 cm), polttomoottorin rinnalla sähköveto: akkukanisteri ja oranssi kaapeli vasemmalla, kaksi lyhyttä putkea oikealla. Sataan 2,4 sekunnissa, huippu asfaltilla 180 km/h, polulla 140 ja pellolla 110.
- **Nopeuden säätö, oikea peukalo:** liuku asettaa nopeuden, ja se pysyy peukalon ollessa irti. Yksi liuku ylös vie enintään sataan, uusi liuku sadasta 180:een. Alas pääsee yhdellä liu'ulla mistä vain nollaan. Lukema näkyy peukalon vieressä säätäessä ja nopeusmittarin alla aina (→ 120). Se on nopeus, johon vauhti todella asettuu, eli maasto on huomioitu. Nopea veto alas jarruttaa (pito paikallaan peruuttaa) ja jättää nopeuden nollaan. Jarrusta ylös liu'uttamalla jatketaan sen hetken vauhdista. Sivulle katsoo. Kaatuminen, törmäys pysähdyksiin ja kyydistä nousu nollaavat nopeuden.
- **Vasen peukalo:** ohjaa, noin 40 % jyrkemmin kuin ensimmäisessä versiossa. Alas vetämällä keulii, ilmassa pyörä pyörähtää taaksepäin.
- **Jalan:** kävely, ja tikku reunaan asti on juoksu (noin 20 km/h). Maila on käytössä vain jalan, Lautturin eleillä: napautus Kaari, ylös Nousu, alas Lasku, sivulle Pyörre.
- **Kaatuminen:** jäbä lentää, pyörä jää siihen ja läheinen lauma kääntyy katsomaan. Pyörän saa pystyyn ja selkään napista. Merkki näyttää, missä pyörä on.
- **Säädöt** kuten Kuurassa: ohjausherkkyys, kameran herkkyys, suunnan seuranta, kameran etäisyys. Tauolla kartta.
- **Ei tankkausta** (Emilin päätös 28.12.2026).

Tallennus: `karku:v1` = `{v, prefs, level, sound, best, saved}`.

## Koodin kartta (`index.html`)

`Maa` = maaston muoto, tiet, talot ja esteet. `Karku` = pelin säännöt, pyörä, zombit ja kaatuminen, ei DOMia. `laaksokuva` = piirto. `laaksoaanet` = äänet (tehdään koodissa, ei tiedostoja). Lopussa ohjaus ja näkymät; `karkuTila()` on testejä varten.

## Testaus

`sh karku/testit/aja.sh`, kesto alle puoli minuuttia. Chromium, ei oikea iPhone.

- `peli.cjs`: 21 logiikkatestiä. Kolme koko pakoa automaattikuskilla, jatko sillalta, vauhdin asettuminen asetettuun, nopeuden pysyminen, 0–100 ja huippu, kääntösäde, jarru, hyppyri, maasto, kaatuminen ja nousu selkään, juoksu, mailan liikkeet, auringonlasku.
- `selain.cjs`: kosketuseleet (kaksivaiheinen liuku, yhden liu'un hidastus, jarru, katse), ikkunat ja napit leveyksillä 320, 390, 667 ja 844 px sekä tietokone näppäimistöllä. Voitto, häviö, jatkopaikka ja säätöjen säilyminen.
- Kuorma: 203–262 piirtokutsua ja 470 000–560 000 kolmiota ruutua kohti, laskenta noin 1 ms. Sama taso kuin ensimmäisessä versiossa, vajaat kaksi kertaa Kuuran verran.
- Modern Web Guidance: form-factor-adaptation, light-dismiss-a-dialog.

## Ei tarkistettu

- Oikea iPhone: Emil ajoi ensimmäisen version (28.12.2026), ei pätkinyt. Version 2 liu'un pituus, jarrun herkkyys ja 180 km/h:n sulavuus puhelimella ovat kokeilematta.
- Äänet korvalla: testit katsovat vain, että ne käynnistyvät ilman virheitä.
- Vaikeus ihmisen ajamana. Automaattikuski ei hermostu.

## Seuraavaksi: korjauslista (Emil 28.12.2026)

Rakennetaan vasta, kun Emil sanoo. Järjestys on tekoälyn ehdotus.

1. **Osuma oikeasti osuu.** Vain aito osuma lasketaan: maila kohtaa zombin sillä hetkellä ja siinä kohdassa, missä animaatiokin näyttää sen osuvan. Ei saa olla superhelppoa, hutikin on mahdollinen. Nyt osuma tulee etäisyydestä ja kulmasta (`strikeStep` osiossa `Karku`), ja jäbä liukuu itse kohti.
2. **Osuma tuntuu.** Ruutu tärähtää, ja hyvä osuma terävöityy ja hidastaa hetken. Mallit: Lautturi ja Tuhkajäbä.
3. **Itseen osuma.** Ruudun reunat käyvät punaisina ja ruutu tärähtää. Nyt reuna on vain himmeä. Malli: Tuhkajäbä.
4. **Pois piirrostähti** ("pow", kuin vanhassa Batmanissa) iskun kohdalta.
5. **Zombien hajoaminen kuten Lautturissa.** Veri roiskuu, raajat ja kappaleet irtoavat. Samat animaatiot. Malli: `laituri11/index.html`, `blood` ja `gib`.
6. **Juoksu.** Kädet liikkuvat oudosti juostessa. Kädet, hartiat ja mailan kanto uusiksi (`footPose` osiossa `laaksokuva`).

## Avoimet kysymykset

- Riittääkö laakson koko, vai lisätäänkö toinen kylä?
- Emilin heitto: polkupyörää voisi joskus kokeilla. Ei rakennettu.

## Emilin kommentit
