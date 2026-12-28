# Karku

Vaihe: kokeilu · Versio: ensimmäinen (1) · Päivitetty: 28.12.2026 · Käyttölinkki: https://kasibanaani.github.io/P-iv-kartta/karku/

Krossipyörällä karkuun zombeja vuorten ympäröimässä laaksossa, ennen kuin yö tulee. Oma pelinsä: Lautturi on ennallaan. Paikat ovat keksittyjä.

## Valmiina

- **Pako:** kylän läpi, sillan yli ja vuoren serpentiiniä solaan. Heti sillan jälkeen tallentuu jatkopaikka, josta valikko tarjoaa *Jatka sillalta*. Pimeä tulee vajaassa neljässä minuutissa. Pelkkä pimeä ei päätä peliä, mutta silloin näkee vain ajovalon verran.
- **Vapaa ajo:** koko laakso ilman kiirettä. Ilta, yö ja aamu vuorottelevat. Zombeja Ei, Vähän, Sopivasti tai Paljon.
- **Laakso:** päätie, kylä, silta, peltotie, rantatie, metsäpolku, tunneli, serpentiini ja sola. Asfaltin ulkopuolella pääsee ajamaan, mutta hitaammin. Huippu asfaltilla noin 140 km/h.
- **Oikea peukalo ajaessa:** pohjassa kaasu, liuku ylös ja alas säätää nopeutta, nopea veto alas jarruttaa (pito paikallaan peruuttaa), sivulle katsoo. Irrotus päästää pyörän rullaamaan pysähdyksiin.
- **Vasen peukalo:** ohjaa. Alas vetämällä keulii, ilmassa pyörä pyörähtää taaksepäin.
- **Jalan:** kävely, ja tikku reunaan asti on juoksu (noin 20 km/h). Maila on käytössä vain jalan, Lautturin eleillä: napautus Kaari, ylös Nousu, alas Lasku, sivulle Pyörre.
- **Kaatuminen:** jäbä lentää, pyörä jää siihen ja läheinen lauma kääntyy katsomaan. Pyörän saa pystyyn ja selkään napista. Merkki näyttää, missä pyörä on.
- **Säädöt** kuten Kuurassa: ohjausherkkyys, kameran herkkyys, suunnan seuranta, kameran etäisyys. Tauolla kartta.
- **Ei tankkausta** (Emilin päätös 28.12.2026).

Tallennus: `karku:v1` = `{v, prefs, level, sound, best, saved}`.

## Koodin kartta (`index.html`)

`Maa` = maaston muoto, tiet, talot ja esteet. `Karku` = pelin säännöt, pyörä, zombit ja kaatuminen, ei DOMia. `laaksokuva` = piirto. `laaksoaanet` = äänet (tehdään koodissa, ei tiedostoja). Lopussa ohjaus ja näkymät; `karkuTila()` on testejä varten.

## Testaus

`sh karku/testit/aja.sh`, kesto alle puoli minuuttia. Chromium, ei oikea iPhone.

- `peli.cjs`: 19 logiikkatestiä. Kolme koko pakoa automaattikuskilla (137–159 s, 1–3 kaatumista, päivästä kuluu noin puolet), jatko sillalta, kaasu, rullaus, jarru, hyppyri, maasto, kaatuminen ja nousu selkään, juoksu, mailan liikkeet, auringonlasku.
- `selain.cjs`: kosketuseleet, ikkunat ja napit leveyksillä 320, 390, 667 ja 844 px sekä tietokone näppäimistöllä. Voitto, häviö, jatkopaikka ja säätöjen säilyminen.
- Kuorma: 225–264 piirtokutsua ja 450 000–540 000 kolmiota ruutua kohti, laskenta noin 1 ms. Samalla mittarilla Kuura on 153–162 ja noin 285 000, joten Karku on selvästi raskaampi piirtää.
- Modern Web Guidance: form-factor-adaptation, light-dismiss-a-dialog.

## Ei tarkistettu

- Oikea iPhone ja Safari: ruudunpäivitys, lämpeneminen, latausaika (testikoneella noin kaksi kertaa Kuuran aika), peukaloiden tuntuma.
- Äänet korvalla: testit katsovat vain, että ne käynnistyvät ilman virheitä.
- Vaikeus ihmisen ajamana. Automaattikuski ei hermostu.

## Seuraavaksi

Emil kokeilee puhelimella: tuntuma, sulavuus, pimeän tulo ja zombien määrä. Jos kuva tökkii, kevennetään ensin talojen ja puiden ääriviivoja.

## Avoimet kysymykset

- Riittääkö laakson koko, vai lisätäänkö toinen kylä?
- Emilin heitto: polkupyörää voisi joskus kokeilla. Ei rakennettu.

## Emilin kommentit
