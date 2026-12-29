# Karku

Vaihe: kokeilu · Versio: 5 (pehmeämpi liike, maailmanrakentajan ohje) · Päivitetty: 29.12.2026 · Käyttölinkki: https://kasibanaani.github.io/P-iv-kartta/karku/

Itse rakennetulla moottoripyörällä karkuun zombeja vuorten ympäröimässä laaksossa, ennen kuin yö tulee. Oma pelinsä: Lautturi on ennallaan. Paikat ovat keksittyjä.

**Maailman jatkaminen:** [MAAILMA.md](MAAILMA.md) (kylät, tiet, värit, mitat, kuorma) ja mallikuvat kansiossa [mallit](mallit). Kuvat omasta työstä: `node tyokalut/kuvaa.cjs karku maisema`.

## Valmiina

- **Pako:** kylän läpi, sillan yli ja vuoren serpentiiniä solaan. Heti sillan jälkeen tallentuu jatkopaikka, josta valikko tarjoaa *Jatka sillalta*. Pimeä tulee vajaassa neljässä minuutissa. Pelkkä pimeä ei päätä peliä, mutta silloin näkee vain ajovalon verran.
- **Vapaa ajo:** koko laakso ilman kiirettä. Ilta, yö ja aamu vuorottelevat. Zombeja Ei, Vähän, Sopivasti tai Paljon.
- **Laakso:** päätie, kylä, silta, peltotie, rantatie, metsäpolku, tunneli, serpentiini ja sola. Asfaltin ulkopuolella pääsee ajamaan, mutta hitaammin.
- **Pyörä:** lähitulevaisuuden dystopian oma rakennelma, ei krossi eikä harrikka. Matala runko, ylileveät nappularenkaat (takana 38 cm, halkaisija 66 cm), polttomoottorin rinnalla sähköveto: akkukanisteri ja oranssi kaapeli vasemmalla, kaksi lyhyttä putkea oikealla. Sataan 2,4 sekunnissa, huippu asfaltilla 180 km/h, polulla 140 ja pellolla 110.
- **Nopeuden säätö, oikea peukalo:** liuku asettaa nopeuden, ja se pysyy peukalon ollessa irti. Yksi liuku ylös vie enintään sataan, uusi liuku sadasta 180:een. Alas pääsee yhdellä liu'ulla mistä vain nollaan. Lukema näkyy peukalon vieressä säätäessä ja nopeusmittarin alla aina (→ 120). Se on nopeus, johon vauhti todella asettuu, eli maasto on huomioitu. Nopea veto alas jarruttaa (pito paikallaan peruuttaa) ja jättää nopeuden nollaan. Jarrusta ylös liu'uttamalla jatketaan sen hetken vauhdista. Sivulle katsoo. Kaatuminen, törmäys pysähdyksiin ja kyydistä nousu nollaavat nopeuden.
- **Vasen peukalo:** ohjaa, noin 40 % jyrkemmin kuin ensimmäisessä versiossa. Alas vetämällä keulii, ilmassa pyörä pyörähtää taaksepäin.
- **Jalan:** kävely, ja tikku reunaan asti on juoksu (noin 20 km/h). Maila on käytössä vain jalan, Lautturin eleillä: napautus Kaari, ylös Nousu, alas Lasku, sivulle Pyörre.
- **Osumat:** maila osuu vain, kun se koskettaa zombia (sama maila piirretään ja lasketaan, `batLine`). Mailan mitan päästä (noin 1,4–2 m) osuma on puhdas ja kova, iholta heikko, kauempaa huti. Vastaisku kesken zombin hyökkäyksen on puhdas läheltäkin. Hudin jälkeen on pidempi aukko. Zombi nostaa kädet ennen lyöntiä, joten taakse ehtii astua.
- **Osuman tuntu:** ruutu tärähtää. Puhdas osuma pysäyttää kuvan pieneksi hetkeksi ja hidastaa. Itseen osuessa reunat käyvät punaisina ja kamera töytäisee. Piirrostähti on poissa.
- **Veri ja hajoaminen:** veri roiskuu ja jää maahan, pää, kädet ja jalat irtoavat sekä mailasta että pyörällä ajettaessa. Tyngät vuotavat. Kunnon osuma irrottaa aina jotain, heikko vain kaataa. Keho kaatuu tai käy matalassa kaaressa (nousu alle 0,6 m), osat lentävät.
- **Juoksu:** kädet kulkevat asennosta asentoon vastakkaisen jalan tahdissa: nyrkki rinnan edessä, kyynärpää takana. Pito on lyhyempi ja siirtymä pehmeämpi kuin versiossa 4. Maila lepää olalla tai kulkee sivulla, ja zombin lähellä se on koholla.
- **Kehon lento lasketaan aina samalla askeleella** (`tumble`), myös hidastuksessa. Versiossa 3 vaihtuva askel heitti zombin jopa 55 metriin.
- **Liikkeen rytmi (Emil 29.12.2026, koskee kaikkia uusia animaatioita):** hahmo on pose to posea noin kahdella kolmanneksella. Iskun pyyhkäisy on terävä kuten ennen, ennakko ja palautus pehmeitä. Zombit valuvat ja laahaavat eivätkä ole pose to posea. Kädet nousevat silti selvästi ennen iskua, ja osuman hetki on ennallaan.
- **Maailma on taulukkoina:** uusi kylä on yksi rivi (`hamlets`), uusi tie yksi rivi (`roads`). Taulukko `hamlets` on nyt tyhjä: laakso on täsmälleen sama kuin versiossa 4.
- **Sladit:** pyörä kallistuu maltillisesti (noin puolet entisestä) ja perä luistaa kaarteessa, kiihdytyksessä ja jarrutuksessa. Asfaltilla vähän, pellolla ja polulla enemmän. Ajolinja pysyy silti ennustettavana.
- **Kaatuminen:** jäbä lentää, pyörä jää siihen ja läheinen lauma kääntyy katsomaan. Pyörän saa pystyyn ja selkään napista. Merkki näyttää, missä pyörä on.
- **Säädöt** kuten Kuurassa: ohjausherkkyys, kameran herkkyys, suunnan seuranta, kameran etäisyys. Tauolla kartta.
- **Ei tankkausta** (Emilin päätös 28.12.2026).

Tallennus: `karku:v1` = `{v, prefs, level, sound, best, saved}`.

## Koodin kartta (`index.html`)

`Maa` = maaston muoto, tiet, talot ja esteet. `Karku` = pelin säännöt, pyörä, zombit ja kaatuminen, ei DOMia. `laaksokuva` = piirto. `laaksoaanet` = äänet (tehdään koodissa, ei tiedostoja). Lopussa ohjaus ja näkymät; `karkuTila()` on testejä varten.

## Testaus

`sh karku/testit/aja.sh`, kesto alle puoli minuuttia. Chromium, ei oikea iPhone.

- `peli.cjs`: 27 logiikkatestiä. Ohjeen esimerkkikylä ja -tie syntyvät yhdestä rivistä eikä muu maailma siirry. Kolme koko pakoa automaattikuskilla, jatko sillalta, vauhdin asettuminen asetettuun, nopeuden pysyminen, 0–100 ja huippu, kääntösäde, jarru, hyppyri, maasto, kaatuminen ja nousu selkään, juoksu, mailan kosketus, etäisyys, suunta ja ajoitus, vastaisku, hudin aukko, zombin iskun väistö, kehon lentokorkeus hidastuksessa, kallistus ja sladit, auringonlasku.
- `selain.cjs`: kosketuseleet (kaksivaiheinen liuku, yhden liu'un hidastus, jarru, katse), ikkunat ja napit leveyksillä 320, 390, 667 ja 844 px sekä tietokone näppäimistöllä. Piirretty maila on samassa paikassa kuin laskettu, pysäytys ja hidastus, punaiset reunat, juoksun käsien tahti ja pito. Voitto, häviö, jatkopaikka ja säätöjen säilyminen.
- Kuorma: enintään 289 piirtokutsua ja 566 000 kolmiota ruutua kohti, laskenta noin 1,2 ms. Raskain hetki (kaukaisin kamera, 34 zombia) keveni noin viidenneksen: 641 000 → 515 000. Karsittu: varjot piirretään yksinkertaisemmasta hahmosta, kauempien zombien ja puiden muoto kevenee aiemmin, ja kaukaisten zombien asento lasketaan joka kolmannella ruudulla. Jos ruudut silti hidastuvat, tarkkuus laskee nopeammin kuin ennen.
- Modern Web Guidance: form-factor-adaptation, light-dismiss-a-dialog.

## Ei tarkistettu

- Oikea iPhone: versiossa 2 kaukaisin kamera pätki, kun ruudulla tapahtui paljon (Emil 28.12.2026). Version 3 kevennys on mitattu vain tietokoneella.
- Pehmennetyn liikkeen tuntu puhelimella. Mitattu: zombin käsi liikkui lyönnissä nopeimmillaan 40 m/s, nyt 15 m/s.
- Osumien vaikeus, hidastuksen pituus ja sladien määrä sormin. Juoksu liikkeessä: katsottu ruutu ruudulta, ei puhelimella.
- Äänet korvalla: testit katsovat vain, että ne käynnistyvät ilman virheitä.
- Vaikeus ihmisen ajamana. Automaattikuski ei hermostu.

## Seuraavaksi (rakennetaan vasta, kun Emil sanoo)

Emilin korjauslista 28.12.2026 on kokonaan tehty.

1. **Isompi maailma** (Emil 29.12.2026: ei vielä. Sama päivä: kiinnostaa noin 500 × 500 km, enimmäkseen asumatonta: rinteitä, metsiä, aukioita, järviä, siellä täällä kyliä, lento 50–100 metrissä. Odottaa rakennuslupaa). Tekoälyn ehdotus: moottori ilman kokorajaa, nykyinen laakso käsintehtynä keskellä, ensin noin 20 × 20 km kunnolla täytettynä. Vaiheet: a) palat ja oikea maa horisonttiin, b) maastotyypit, järvet ja metsät, c) lentäminen, d) tieverkko ja kylät. Mitattu testikoneella: 256 metrin pala (maasto ja puiden paikat) noin 5 ms, 200 km/h ja 3 km näkyvyys vaatii 5 palaa sekunnissa; usva peittää 3 km päässä 95 %. 250 km päässä keskeltä pinta hajosi ruuduiksi: piirron nollakohdan on seurattava pelaajaa. Suurin vaara on yksitoikkoisuus. Mitä se vaatii: MAAILMA.md, viimeinen kohta.

2. **Oikea maa horisonttiin asti** (Emil 29.12.2026: haluaa, jos mahdollista). Kokeiltu väliaikaisessa kopiossa: toimii. Maasto seuraa pelaajaa, maalattu vuorijono pois, usva ohuemmaksi korkealla. Puut ja muu sisältö ruudukon ulkopuolelle ovat eri työ (kohta 1).
3. **Lentäminen** (Emilin idea 29.12.2026). Ylhäältä kuvattuna laakso näyttää hyvältä ja on kevyempi kuin maan tasalta (138–194 kutsua). Vaatii ensin kohdan 2. Tekoälyn ehdotus: moottoroitu varjoliidin. Avoinna: millä lennetään, ja miten pako pysyy jännittävänä.
4. **Puiden liukuva tarkentuminen** (Emil 29.12.2026 kysyi, kannattaako). Kokeiltu väliaikaisessa kopiossa, toimii: tarkan puun kärjet lähtevät karkean puun pinnalta ja siirtyvät paikoilleen lähestyttäessä, ja ääriviiva paksunee samalla. Piirtokutsut ja kolmiot ennallaan, käynnistys testikoneella 0,6 s pidempi ilman optimointia. Nyt kaikki vaihtuu kerralla 25 metrissä (heikommalla tarkkuustasolla lähempänä). Odottaa rakennuslupaa.

## Avoimet kysymykset

- Riittääkö laakson koko, vai lisätäänkö toinen kylä?
- Emilin heitto: polkupyörää voisi joskus kokeilla. Ei rakennettu.

## Emilin kommentit
