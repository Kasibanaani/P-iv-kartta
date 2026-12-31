# Karku

Vaihe: kokeilu · Versio: 8 (tasainen lento-ohjaus ja lentokamera, omat säädöt). Pohja kahdelle ajalle ja kahdelle hahmolle valmis, Tuhkatuuli-koekenttä julkaistu; oletusnäkymä ja nykyajan tuntuma ennallaan · Päivitetty: 31.12.2026 · Käyttölinkki: https://kasibanaani.github.io/P-iv-kartta/karku/

Itse rakennetulla moottoripyörällä karkuun zombeja vuorten ympäröimässä laaksossa, ennen kuin yö tulee. Oma pelinsä: Lautturi on ennallaan. Paikat ovat keksittyjä.

**Jatkaja lukee ensin:** [PERUSOHJE.md](PERUSOHJE.md) (missä mikäkin on, ilme, liike, tuntuma, mitä ei tehdä) ja [TYONJAKO.md](TYONJAKO.md).

**Maailman jatkaminen:** [MAAILMA.md](MAAILMA.md) (kylät, tiet, värit, mitat, kuorma) ja mallikuvat kansiossa [mallit](mallit). Kuvat omasta työstä: `node tyokalut/kuvaa.cjs karku maisema`.

## Maailmakoe C

[Aja nykyajassa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c) · [Aja Tuhkatuulessa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&aika=tuleva)

Valitse päävalikosta **Koetilat → Maailmakoe C · lähtöpaikka** ja napauta haluamaasi aikakautta. Suorat aloituslinkit vievät Tähkäriviin. Avaa tauolla **Lähialue** nähdäksesi lähikadut ja liittymät tai **Yleiskuva** nähdäksesi koko tieverkon. Matkalista näyttää lyhimmän matkan tietä pitkin. **Valikko** palauttaa pääpeliin. Koe ei muuta tallennusta.

| Lähtöpaikka | Nykyaika | Tuhkatuuli |
|---|---|---|
| C01 Tähkärivi | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=tahkarivi) | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=tahkarivi&aika=tuleva) |
| C02 Mutkaposti | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=mutkaposti) | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=mutkaposti&aika=tuleva) |
| C03 Mittarinne | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=mittarinne) | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=mittarinne&aika=tuleva) |
| C04 Turvelaituri | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=turvelaituri) | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=turvelaituri&aika=tuleva) |
| C05 Laitos | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=laboratorio) | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=laboratorio&aika=tuleva) |
| C06 Viuluketo | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=viuluketo) | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=viuluketo&aika=tuleva) |
| C07 Kelloharju | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=kelloharju) | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=kelloharju&aika=tuleva) |
| C08 Ruuhinotko | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=ruuhinotko) | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=ruuhinotko&aika=tuleva) |
| C09 Savikello | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=savikello) | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=savikello&aika=tuleva) |
| C10 Riekkoaita | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=riekkoaita) | [Avaa](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=c&kohde=riekkoaita&aika=tuleva) |

Kymmenen lähtöpaikkaa, 16 yhdystietä, 95 paikallistietä, 83 maisemajaksoa ja 62 tienvarsikohdetta. Kokeen pääreitti on 884,953 km ja yhdystiet yhteensä 1 122,608 km. Paikat, nimet ja matkat ovat alustavia. Laakso ja Koetie säilyivät ennallaan.

WebKit ja Chromium avasivat kaikki 20 paikkalinkkiä. Tallennus pysyi ennallaan, ja kahdeksan aiemman valinnan kuvat vastasivat lähtöversiota pikselilleen molemmissa selaimissa. Molemmissa ajoissa tarkistettiin 12 283 paikallistien kohtaa ja ajettiin 56,011 km:n otos. Kaikki 36 paluuvertailua 10–1 000 km:n etäisyyksillä täsmäsivät. Eri mittauksissa suurimmat lukemat olivat 217 piirtokutsua ja 349 566 kolmiota.

Alkuperäiset 12 testiosiota läpäisivät sovitut rajat. Ensimmäisessä kuormakokeessa laskenta-askel vei 0,509 ms ja ylitti 0,500 ms:n rajan. Erillisajossa lähtöversio käytti 0,456 ms ja uusi koonti 0,455 ms.

Fyysisellä iPhonella on vielä tarkistettava käynnistys, kartan käyttö, opasteiden luettavuus, liittymien sujuvuus ja pitkän ajon muistinkäyttö. Koko tieverkkoa ei ajettu läpi.

Peliversio `136fa238da8b7384d485d46ae009beefe901fdc6` · [Pages 53034598633](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/53034598633) · [Paikkatiedostojen ohje](osat/ydin/PAIKAT.md)

## Sarjakatselut

Valitse aikakausi haluamasi sarjan riviltä. Katselu alkaa ensimmäisen mallin edestä. Rakennusrivin lopussa on tuttu vertailutalo. Katselu ei muuta pelitallennusta. Sarjakatselut avautuvat tämän taulukon linkeistä.

| Sarja | Mallipareja | Nykyaika | Tuhkatuuli | Julkaisu |
|---|---:|---|---|---|
| Erämaa | 8 | [Avaa nykyajassa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=eramaa) | [Avaa Tuhkatuulessa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=eramaa&aika=tuleva) | [0e432aa8](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52942730928) |
| Järvenrannat | 8 | [Avaa nykyajassa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=jarvenrannat) | [Avaa Tuhkatuulessa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=jarvenrannat&aika=tuleva) | [1e8803de](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52948037033) |
| Maatilat | 7 | [Avaa nykyajassa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=maatilat) | [Avaa Tuhkatuulessa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=maatilat&aika=tuleva) | [67a3c5a1](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52954429559) |
| Rautatie | 8 | [Avaa nykyajassa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=rautatie) | [Avaa Tuhkatuulessa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=rautatie&aika=tuleva) | [2abf8fe8](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52970079101) |
| Huoltoasemat | 8 | [Avaa nykyajassa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=huoltoasemat) | [Avaa Tuhkatuulessa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=huoltoasemat&aika=tuleva) | [7f0ae305](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52974373941) |
| Mökit | 8 | [Avaa nykyajassa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=mokit) | [Avaa Tuhkatuulessa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=mokit&aika=tuleva) | [7f0d9c66](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52979485214) |
| Keskusta | 8 | [Avaa nykyajassa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=keskusta) | [Avaa Tuhkatuulessa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=keskusta&aika=tuleva) | [677be1df](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52984034661) |
| Teollisuus | 8 | [Avaa nykyajassa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=teollisuus) | [Avaa Tuhkatuulessa](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=teollisuus&aika=tuleva) | [310a4b97](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52988015294) |

Emil hyväksyi kahdeksan ensimmäistä malliparia 31.12.2026 ja toivoi erivärisiä taloja. Kahdeksassa sarjassa on yhteensä 63 malliparia. Maailmakoe C käyttää myös sarjojen malleja. Laakson paikat pysyivät ennallaan.

Kaikki 12 vakiotestiosiota läpäisivät alkuperäiset rajat. Ensimmäisissä viidessä sarjassa osa kokeista tarvitsi erillisajon. Mökit, Keskusta ja Teollisuus läpäisivät kaikki osiot heti. Näissä kolmessa rinnakkainen maisemakuvaus ylitti 30 sekuntia. Peräkkäin kuvattu kahdeksan maiseman kooste säilyi tavulleen samana, ja WebKitin kuudessa kuvaparissa sarjaa kohti oli 0 pikselieroa.

Mökit, Keskusta ja Teollisuus toimivat nykyajassa ja Tuhkatuulessa sekä WebKitissä että Chromiumissa neljässä ruutukoossa. Sarjaa kohti tarkistettiin 32 lähi- ja kaukomallia ja 384 peruutusta. Kamera pysyi vähintään 12 cm:n päässä seinästä. Kaikki 16 katselulinkkiä avasivat oikean sarjan kummassakin selaimessa. Katselu ei kirjoittanut tallennukseen eikä ladannut tupakuvaa. Lopullisella koonnilla myös WebKitin pako ja lento onnistuivat molemmissa ruutusuunnissa.

Käynnistysajat vaihtelivat jaetulla testikoneella. Keskustan lisäyksessä ensimmäisen ruudun mediaani nousi WebKitissä 8,34 sekunnista 9,46 sekuntiin ja laski Chromiumissa 6,41 sekunnista 5,62 sekuntiin. Kummassakin selaimessa mitattiin kahdeksan paria vuorotellen. Teollisuuden lisäyksen jälkeen neljän parin mediaanit olivat WebKitissä 8,29 s ja Chromiumissa 4,23 s.

Chromiumissa ja WebKitissä mallit syntyivät vasta tarvittaessa ja vapautuivat etäännyttäessä sekä pysty- että vaakaruudulla. Mallien koodi ja mitat tulevat sivun mukana. Pääpelin alussa käytössä oli 0 sarjamallia. WebKitin koekenttätestin suurimmat lukemat olivat tiellä 293 piirtokutsua ja 533 747 kolmiota, metsäpolulla 280 ja 554 880. Kaikki kahdeksan pelijulkaisua läpäisivät Pagesin kolme vaihetta.

Fyysinen iPhone on vielä kokeilematta. Tarkista sillä erityisesti käynnistymisnopeus, liikkuminen, värit ja vaihtuminen kaukomalliin. Sarjojen lisääminen Koetilat-valikkoon edellyttää erillistä muutosta tiedostoon `osat/ydin/ohjaus.js`.

## Tuhkatuuli · julkaistu koekenttä 29.12.2026

[Kokeile Tuhkatuulta tutulla hahmolla](https://kasibanaani.github.io/P-iv-kartta/karku/?aika=tuleva) tai valitse päävalikosta **Koetilat → Tuhkatuuli**. Metsä elää molemmissa ajoissa. Kuparisen taivaan alla kasvavat samat puut ja heinät kuin nykyajassa. Sammal täyttää asfaltin halkeamia. Köynnökset kiertyvät pylväisiin ja romuihin sekä nousevat joidenkin raunioiden seinille. Yhdeksän rakennustyypin ja viiden rakennelman rauniot, sänkipellot, ilta, hämärä, yö ja tuulen äänet säilyvät. Kartta ja rakennusten paikat ovat samat. [Toisen hahmon kokeilussa](https://kasibanaani.github.io/P-iv-kartta/karku/?aika=tuleva&hahmo=toka) kasvot ovat vielä tilapäiset. Kokeilut eivät muuta tavallisen pelin tallennusta. [Työnjako](TYONJAKO.md).

T/V/R/L liitetty yksi kerrallaan, julkaistu pelin commit `f756e3309373f9a757416916b879eb0df63b2d45`, Pages [52584888885](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52584888885) onnistui. Muuttamaton pohja ja kaikki integraatiot läpäisivät vanhan testisarjan peräkkäisillä ajoilla. Kuormarajoja ei muutettu. Uusi [koekenttatesti](testit/koekentta.cjs) ja [lähtöraportti](loydokset/koekentta.md), [WebKit](loydokset/webkit.md). Nykyajan 20 kuvaparissa 0 pikselieroa. Tulevaisuus: tie 290 kutsua/505 589 kolmiota, metsäpolku 277/454 547; rajat 310/560 000 ja 310/580 000. Chromium ja WebKit: pako, lento, molemmat näyttösuunnat, kokeiluosoitteet ja tallenteen säilyminen. Julkinen Chromium-testi tarvitsi eristetyn varmennepoikkeuksen; WebKit ja HTTPS-tavuvertailu onnistuivat ilman. Oikeaa iPhonea tai ääniä korvalla ei testattu.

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
- **Riippuliidin (Emil 29.12.2026, kokeilu, vain vapaassa ajossa):** nappi oikeassa alakulmassa avaa pyörän yläpuolelle riippuliitimen, ja perässä palaa pakoputken kokoinen rakettimoottori. Pyörä nousee heti, vauhti vähintään 150. Tarinaan tai pakoon liidin ei vielä kuulu.
  - Oikea peukalo ennallaan, asteikko 100–500 km/h: ensimmäinen liuku enintään 250:een, uusi 500:aan, nopea alas palauttaa sataan. Katto noin 100 metriä maasta, pehmeä.
  - Vasen peukalo: alas = keula ylös, ylös = keula alas, sivulle = kaarto. **Yksi jatkuva käyrä, ei portaita (Emil 29.12.2026):** peukalon matka antaa asennon, johon pyörä asettuu, renkaan reunassa noin 60° sivulle ja noin 50° ylös. Reunan yli paluuvoima hellittää vähitellen, kunnes tulee kierre tai silmukka. Kädet irti lento palaa vaakaan.
  - **Herkkyys vähenee vauhdin mukaan portaattomasti (Emil 29.12.2026):** 100–150 km/h täysi, 500:ssa suunta kääntyy alle puolet siitä. Silmukka kestää satasessa 3,7 s ja 500:ssa 5,1 s. 500:n silmukka on noin 250 metriä korkea, joten katto antaa periksi sen ajaksi.
  - **Lentokamera:** yksi pehmeä käyrä, kuvan kallistus = pyörän kallistus − osuus · sin(kallistus). Kaarrossa 30° kuva noin 14°, 60° noin 33°, selällään sama kuin pyörällä. Sama sääntö nousulle, silmukalle ja kierteelle. Viive on kaksi peräkkäistä tasausta, aina sama nopeus. Kohta `flyCamera`. **Älä palauta kynnyksiä:** versiossa 7 kamera odotti 50 asteeseen ja lähti sitten kiinni, ja se tuntui Emilistä ennakoimattomalta ja yhtäkkiseltä. Kuvan kiertonopeus oli silmukassa 310 °/s, nyt 180, ja nykäys 1 700 °/s², nyt 210.
  - **Omat säädöt lentämiselle (Emil 29.12.2026):** *Ohjausherkkyys* (peukalon matka ja se, kuinka nopeasti asento vaihtuu), *Kameran nopeus* ja *Kameran kallistus*. Maan säädöt eivät vaikuta lentoon, paitsi kameran etäisyys.
  - Laskeutuminen: enintään noin 9 m/s pystyvauhtia satasessa, vähemmän kovemmassa vauhdissa, yli 300 km/h ei onnistu. Liian jyrkkä, vino, liian kova tai järveen = kaatuminen. Matalaa tien pengertä ei lasketa rinteeksi. Satasessa kädet irti pyörä vajoaa itsestään loivasti maahan. Liidin taittuu aina kosketuksessa. Nappi sulkee sen myös ilmassa, ja uudestaan saa auki.
  - Varjo kulkee maassa edellä ja liukuu pyörän alle, kun maa lähestyy. Puihin, taloihin, tolppiin ja sähköjohtoihin osuu.
- **Maa jatkuu oikeana horisonttiin** joka suuntaan (12–20 km, loppu häviää usvaan), maalattu vuorijono on poistettu. Laakson ulkopuolella on vain paljasta maastoa: ei puita, teitä eikä kyliä. Pään päällä on oma pilvitaivas.
- **Tarkkuus elää etäisyyden ja korkeuden mukaan:** puut muuttavat muotoaan ja ääriviivaansa liukuen (täysin tarkka noin 10 metrissä), ruoho häviää alta noustessa ja palaa laskeutuessa, puut ja zombit kevenevät ylhäältä katsottuna, ja usva ohenee korkealla. Vuorten taakse piiloon jääviä maastolaattoja ei piirretä.
- **Säädöt** kuten Kuurassa: ohjausherkkyys, kameran herkkyys, suunnan seuranta, kameran etäisyys. Lentämiselle omat kolme. Tauolla kartta.
- **Ei tankkausta** (Emilin päätös 28.12.2026).
- **Koetilat.** Peli avautuu edelleen nykyiseen laaksoon tutulla hahmolla. Koetiloissa ovat kahdeksan aiempaa valintaa sekä Maailmakoe C:n lähtöpaikka ja kaksi aikakautta. Myös suorat osoitteet toimivat. Kokeilut eivät muuta pääpelin tallennusta. Naishahmolla on haalistunut takki ja kuluneet kengät. Kasvot ovat vielä tilapäiset.

Tallennus: `karku:v1` = `{v, prefs, level, sound, best, saved}`.

## Koodin kartta

`index.html` kootaan kansiosta `osat/` ohjelmalla `kokoa.py`. **Muokkaa osia, älä koottua tiedostoa.** `osat/ydin/` = maailma, säännöt, piirto, äänet, ohjaus. `osat/ajat/` = ajan ulkonäkö. `osat/hahmot/` = hahmokortit ja vaatteet.

`Maa` = maaston muoto, tiet, talot ja esteet. `Karku` = pelin säännöt, pyörä, zombit ja kaatuminen, ei DOMia. `laaksokuva` = piirto. `laaksoaanet` = äänet (tehdään koodissa, ei tiedostoja). Lopussa ohjaus ja näkymät; `karkuTila()` on testejä varten.

## Testaus

`sh karku/testit/aja.sh`, kesto alle minuutti. Kokoaa pelin osista tilapäiseen tiedostoon. Yksi osa: `sh karku/testit/aja.sh vartio`. Chromium, ei oikea iPhone.

- `peli.cjs`: 38 logiikkatestiä. Liidin: herkkyys eri vauhdeissa, ohjauksessa ei ole portaita eikä nykäyksiä, oma ohjausherkkyys, katto joustaa silmukassa, aukeaa vain vapaassa ajossa, 100–500 km/h, katto, nousu, lasku ja paluu vaakaan, silmukka, kierre, loiva ja rysähtävä lasku, törmäykset, sulkeminen ilmassa, lento laakson ulkopuolella. Ohjeen esimerkkikylä ja -tie syntyvät yhdestä rivistä eikä muu maailma siirry. Kolme koko pakoa automaattikuskilla, jatko sillalta, vauhdin asettuminen asetettuun, nopeuden pysyminen, 0–100 ja huippu, kääntösäde, jarru, hyppyri, maasto, kaatuminen ja nousu selkään, juoksu, mailan kosketus, etäisyys, suunta ja ajoitus, vastaisku, hudin aukko, zombin iskun väistö, kehon lentokorkeus hidastuksessa, kallistus ja sladit, auringonlasku.
- `vartio.cjs`: 35 lukua Emilin hyväksymästä tuntumasta (kiihtyvyys, huippu, kallistus, sladit, kävely, juoksu, mailan rytmi, lento) molemmissa ajoissa. Lisäksi: samat paikat molemmissa ajoissa, erot vain omassa ajassaan, ajan vaihto kesken pelin, hahmokortit. `selain.cjs`, osa `kamera`: kameran viive ajossa ja lennossa. Osa `ajat`: osoitteen kytkin, tallennus koskematon, kuorma tulevaisuudessa.
- `selain.cjs`, osa `lento`: nappi, liuku napin päältä (säätää kaasua eikä avaa liidintä), peukalot, kuvan kiertonopeus ja nykäys ruutu ruudulta (sulavuus), kuvan kallistus suhteessa pyörään, kameran 360° ja laskeutuminen vaaka- ja pystyruudulla.
- `selain.cjs`: kosketuseleet (kaksivaiheinen liuku, yhden liu'un hidastus, jarru, katse), ikkunat ja napit leveyksillä 320, 390, 667 ja 844 px sekä tietokone näppäimistöllä. Piirretty maila on samassa paikassa kuin laskettu, pysäytys ja hidastus, punaiset reunat, juoksun käsien tahti ja pito. Voitto, häviö, jatkopaikka ja säätöjen säilyminen.
- Kuorma raskaimmassa testikohdassa 286 piirtokutsua ja 510 000 kolmiota, eli sama kuin versiossa 5, vaikka maa jatkuu horisonttiin. Metsäpolulla 556 000 (ennen pohjaa 601 000, raja nyt 580 000). Ilmassa vähemmän: 220 kutsua ja 403 000 kolmiota 95 metrissä 500 km/h. Käynnistys testikoneella 1,8 s (versio 5: 1,5 s).
- Modern Web Guidance: form-factor-adaptation, light-dismiss-a-dialog.

## Ei tarkistettu

- **Pohjan jako osiin:** verrattu vanhaan versioon tietokoneella. Mallit, varjostimet, säännöt, kameran viive ja 35 tuntuman lukua ovat samat. 21 kuvassa eroaa enintään neljä pikseliä kuvaa kohti, puiden reunoissa. Puhelimella ei kokeiltu. Ajan vaihtoa kesken pelin ei ole mitattu puhelimella: ensimmäinen vaihto kokoaa mallit ja voi pysäyttää kuvan hetkeksi (`view.valmistele` tekee sen etukäteen).
- Oikea iPhone: versiossa 2 kaukaisin kamera pätki, kun ruudulla tapahtui paljon (Emil 28.12.2026). Version 3 kevennys on mitattu vain tietokoneella.
- **Lentäminen puhelimella:** tasaisen ohjauksen ja kameran tuntu eri vauhdeissa, omien säätöjen sopivat arvot, kameran pyörähdykset (voiko pahoin), laskeutumisen vaikeus ja se, osuuko oikea peukalo vahingossa liidinnappiin. Rakettimoottorin ja kankaan äänet korvalla.
- Puiden liukuva tarkentuminen liikkeessä: katsottu pysäytyskuvista, ei puhelimella.
- Pehmennetyn liikkeen tuntu puhelimella. Mitattu: zombin käsi liikkui lyönnissä nopeimmillaan 40 m/s, nyt 15 m/s.
- Osumien vaikeus, hidastuksen pituus ja sladien määrä sormin. Juoksu liikkeessä: katsottu ruutu ruudulta, ei puhelimella.
- Äänet korvalla: testit katsovat vain, että ne käynnistyvät ilman virheitä.
- Vaikeus ihmisen ajamana. Automaattikuski ei hermostu.

## Seuraavaksi (rakennetaan vasta, kun Emil sanoo)

Emilin korjauslista 28.12.2026 on kokonaan tehty.

1. **Kaksi aikaa ja kaksi hahmoa laaksoon usean istunnon voimin.** Suunnitelma, työnjako ja istuntojen aloitusviestit: [TYONJAKO.md](TYONJAKO.md). Pohja P on valmis. Emilin alustava tarinarunko on kirjattu yksityiseen `PAATOKSET.md`:hen 29.12. S1–S3:n suunnittelukierros valmis ja toimitettu Emilille 29.12. Emil valitsi ilmeen 29.12. klo 17.08, hyväksyi rajatun koekentän rakentamisen klo 17.37. R, L, V ja T valmistuivat Max Fast -asetuksin; koekenttä julkaistu ja testattu, ks. yllä. Lopullinen kartta, hahmon ominaisuudet ja avoimet päätökset odottavat. Ei uusia rakennettavia paikkoja.

2. **Isompi maailma** (Emil 29.12.2026: ei vielä. Sama päivä: kiinnostaa noin 500 × 500 km, enimmäkseen asumatonta: rinteitä, metsiä, aukioita, järviä, siellä täällä kyliä, lento 50–100 metrissä. Odottaa rakennuslupaa). Tekoälyn ehdotus: moottori ilman kokorajaa, nykyinen laakso käsintehtynä keskellä, ensin noin 20 × 20 km kunnolla täytettynä. Vaiheet: a) palat (oikea maa horisonttiin on tehty versiossa 6), b) maastotyypit, järvet ja metsät, c) tieverkko ja kylät. Mitattu testikoneella: 256 metrin pala (maasto ja puiden paikat) noin 5 ms, 200 km/h ja 3 km näkyvyys vaatii 5 palaa sekunnissa; usva peittää 3 km päässä 95 %. 250 km päässä keskeltä pinta hajosi ruuduiksi: piirron nollakohdan on seurattava pelaajaa. Suurin vaara on yksitoikkoisuus. Mitä se vaatii: MAAILMA.md, viimeinen kohta.

3. **Lento osaksi peliä.** Nyt liidin on vain vapaan ajon kokeilu. Avoinna: mistä sen saa, mitä se maksaa ja miten pako pysyy jännittävänä.

## Avoimet kysymykset

- Riittääkö laakson koko, vai lisätäänkö toinen kylä?
- Emilin heitto: polkupyörää voisi joskus kokeilla. Ei rakennettu.

## Emilin kommentit

## Ympäristöaallon työtila · 29.12.2026 klo 22.30

Seitsemän istuntoa käynnissä; työjako [TYONJAKO.md](TYONJAKO.md#7b-uusi-ympäristö--ja-moottoriaalto-29122026-klo-2230). M1a yhteinen ydin ja liitoskohdat (Ultra), M2 puoliavoin mallipari, P1 kuvituskokeilu, L1 laitoksen piirrosehdotukset, N1 asun kulumisvaihtoehdot, K1 karttaehdotukset, T testit. **Kartalla ei ole päätettyä kokorajaa.** Aiempia 20 × 20 ja 500 × 500 km esimerkkejä ei pidetä päätöksinä. M1b ja sarjatyöt vasta a:n testatusta liitoksesta; erillinen noin 50 km koetie, ei lopullinen reitti. Tämä on työn aloitus, ei uusi pelijulkaisu.


### 30.12.2026 klo 00.25 – M1a julkaistu, seuraava aalto käynnissä

M1a `f59366c4` hyväksyttiin riippumattomasti (80 kuvaparia identtisiä, 12/12 seinäkamerakoetta), liitettiin mainiin `1225f23d787dc679be762b4f0895097eebfc5eb7` ja [Pages 52626968923](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52626968923) onnistui. Integraatiossa 11/11 vanhaa testiosaa erillisajoissa, 40/40 identtistä kuvaparia, kuormarajat ja tallennuseristys läpi. Fyysistä iPhonea ei testattu.

M1b (Ultra Fast), L1:n kuori (Max Fast) ja kahdeksan ensimmäisen sarjan malliparit (Extra High Fast) aloitettiin. Ei vielä lopullista karttaa tai uusia tarinapaikkoja. L1:n paikallinen sisäkamera korjataan kuoren yhteydessä. M2, P1, N1 ja T1 ovat valmiina omissa haaroissaan, seuraavat erilliset liitokset odottavat.


### 30.12.2026 klo 01.42 – M2 julkaistu, M1b ja L1 valmiit haaroissa

- T1 main `c5f96c61`, Pages 52634376982 ja M2 main `b42e1fb9a42062dce356259f32bddb74322fa770`, [Pages 52638739270](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52638739270) onnistuneet. T1/M2 11/11 vanhaa testiä ja uudet T-testit, 12/12 seinäkamerakoetta, 24/24 läpikulut, 40+6 identtistä laaksokuvaa. Molemmat ajat ja ruutusuunnat, tallennuseristys läpi. [Lato](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=malli) ja [raunio](https://kasibanaani.github.io/P-iv-kartta/karku/?sarja=malli&aika=tuleva) odottavat Emilin oikean puhelimen kokeilua ennen puoliavoimia sarjoja.
- M1b `22dde72f` hyväksytty riippumattomasti, T-raportti `8196413f`: koetie 49,64 km, sivutie 3,84 km, vakaus 10–1 000 km, vanhat 24 kuvaparia identtisiä, max 290 kutsua ja kuormarajat läpi. Ei vielä julkaistu.
- L1 `add201f2`: 30 huoneen kuori, 24 840 kamerakulmaa sekä 256 peruutuskoetta ilman osumia, 11/11 vanhaa testiä, odottaa julkaisua. Ei vielä kalusteita tai muita sisältöjä.
- Erämaa `622e1a00` ja rautatie `ca0c112` malliparit valmiit haaroissa, kuusi muuta käynnissä. Ensin yhteinen kuvavalinta, ei laajennusta.
- P1 ja N1 odottavat liitosta. Yöksi ei uusia raskaita integraatioita; 5 % vanhaa käyttövaraa jäljellä klo 01.40.


### 30.12.2026 klo 02.51 – ensimmäinen sarjaerä valmis

Kaikkien kahdeksan sarjan ensimmäinen tavallinen mallipari (nykyaika ja Tuhkatuuli) on valmis omassa haarassaan: keskusta `571bf673`, teollisuus `19d2c3d5`, maatilat `d01b4c74`, mökit `8135587`, huoltoasemat `3507ebe8`, rautatie `ca0c112`, järvenrannat `63cbcfe9`, erämaa `622e1a00`. Jokainen läpäisi 11 alkuperäistä testiosiota, vertailukuvat, kuormarajat ja tallennuseristyksen. Ei uusia laaksosijoituksia eikä puoliavoimia rakenteita. Odottaa Emilin kuvavalintaa ja sen jälkeistä liitosta. Kaikki tämän aallon rakennusistunnot päättivät vuoronsa turvalliseen kohtaan. M1b, L1, P1 ja N1 odottavat erillistä integraatiota; M2 julkaistu puhelinkokeeseen.

### 30.12.2026 klo 04.34 – M1b julkaistu

M1b `36f18a8f89a5c782668ff542078ba9f6a7e632d2` ja T:n raportti `2b1622b6c656462020d69b126340e4e2cc44fc6f`, Pages 52662791980 ja 52663783032: build, deploy ja report-build-status onnistuneet. [49,64 km koetie](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=iso) ja 3,84 km sivuhaara, vakaus 10–1 000 km, vanhan pelin 64 kuvaparia identtisiä, M2 24/24 läpikulkua ja 12/12 kamera, 0 seinäylitystä, kuormarajat läpi. Julkinen reitti toimi molemmissa selaimissa ja ruutusuunnissa, 0 tallennuskirjoitusta; fyysistä iPhonea ei testattu. Koetie ei lukitse lopullista karttaa. L1, P1 ja N1 odottavat erillisiä liitoksia ja käyttäjän kokeita.

### 30.12.2026 klo 04.56 – L1 julkaistu

L1 Kahdeksikko-kuori julkaistu main `cec21e435511369455db070fa764453e07c66188`, [Pages 52666425473](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52666425473), kaikki kolme jobia onnistuneet. [Laitos](https://kasibanaani.github.io/P-iv-kartta/karku/?paikka=laitos): 30/30 huonetta, molemmat lenkit, 24 840 kamerakulmaa ja 256 peruutusta ilman osumia, enintään 84 kutsua ja 143 754 kolmiota. Vanha peli, M1b ja M2: 78 identtistä kuvaparia, alkuperäinen testisarja läpi, molemmat selaimet/ruutusuunnat, 0 tallennuskirjoitusta. Odottaa Emilin fyysisen iPhonen koetta, mittasuhteita ja kameratuntumaa ennen sisustusta. Ei tarinaa tai sijoitusta maailmaan. P1 ja N1 odottavat liitosta.

### 30.12.2026 klo 05.20 – P1 julkaistu

P1 `088d76c42e775a891b11459027f5ee87ac86dffc`, [Pages 52669761120](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52669761120), kaikki kolme jobia onnistuneet. [Tupakoe](https://kasibanaani.github.io/P-iv-kartta/karku/?kohtaus=tupa): kävele talolle ja avaa ovi. Kuva (257 062 tavua) latautuu vasta ovesta, 2/2 löydöt toimivat, paluu samaan sijaintiin, suuntaan ja peliaikaan, 0 tallennuskirjoitusta. Vanha peli ja M1b, M2, L1 ennallaan, 98 kuvaparia identtisiä, testit ja kuormarajat läpi, Chromium/WebKit molemmat ruutusuunnat. Latausvirhe ja Esc-sulkeminen testattu. Odottaa Emilin fyysisen iPhonen koetta ennen uusia kohtauksia. N1 odottaa liitosta.

### 30.12.2026 klo 05.55 – N1 julkaistu, sovitut integraatiot valmiit

N1 `0090b70a46df1ce255e97d588e63d72c83ac973e`, [Pages 52674315385](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52674315385), kaikki kolme jobia onnistuneet. [Toisen hahmon asu](https://kasibanaani.github.io/P-iv-kartta/karku/?aika=tuleva&hahmo=toka), Vapaa ajo → Pois kyydistä. A–Haalistunut ja kuluneet kengät; housut, mittasuhteet ja tilapäiset kasvot säilyneet. 114 identtistä vertailukuvaa, M1b, M2, L1 ja P1 ennallaan, alkuperäinen testisarja läpi, kuormarajat läpi, molemmat selaimet/ruutusuunnat, 0 tallennuskirjoitusta. Fyysistä iPhonea ei testattu. Kaikki tämän aallon hyväksytyt erillisliitokset julkaistu. Kahdeksan ensimmäistä sarjamalliparia odottaa kuvavalintaa omissa haaroissaan. Uudet sisustukset, sarjat ja kohtaukset vasta sovittujen käyttäjäkokeiden ja päätösten jälkeen. Kaikki työvuorot päättyneet turvallisesti.

### 30.12.2026 – M1c julkaistu

[Päävalikko](https://kasibanaani.github.io/P-iv-kartta/karku/) → Koetilat → [Koetie](https://kasibanaani.github.io/P-iv-kartta/karku/?maailma=iso). Peliversio `6d3711b23c250949835e15c3cce91767622ed6aa`, [Pages 52720403565](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52720403565). Kaikki kolme julkaisuvaihetta onnistuivat.

Koetiellä fysiikka päivittää pyörän sijainnin 120 kertaa sekunnissa. Kun ruudun kesto vaihteli, kamera tulkitsi askelmäärän vaihtelun kiihdytykseksi ja jarrutukseksi. Ajokamera käyttää nyt pyörän liikkeeseen kulunutta fysiikka-aikaa. Kun nopeus oli 180 km/h ja ruututahti vaihteli, pään suurin siirtymä ruutujen välillä pieneni 8,66 pikselistä 0,67 pikseliin. Ajourat säilyivät kaikissa 32 vertailussa. Laaksosta poistumisen pieni hyppy ja tarkoitetut tärähdykset säilyivät.

Alkuperäiset 11 testiä, koekenttä ja kuormarajat läpäistiin. Laakson 52 kuvaparissa ei ollut pikselieroja. Chromiumissa ja WebKitissä kaikki kahdeksan valintaa ja suorat osoitteet toimivat pysty- ja vaakasuunnassa. Kokeilut eivät kirjoittaneet tallennukseen. Tupakuva latautui vasta ovea avattaessa. Julkisesta päävalikosta pääsi Koetielle ja takaisin. Fyysisellä iPhonella on vielä tarkistettava valikon käytettävyys ja ajon tasaisuus molemmissa ruutusuunnissa.

### 30.12.2026 – L2 julkaistu

Tuhkatuulen elävät metsät julkaistiin versiossa `2b65ad59f4cc1c844ed4335ce42088d966caabeb` haarasta `karku/l2` (`af226ce8`). [Pages 52745971355](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52745971355) onnistui kaikissa kolmessa vaiheessa. Metsäpolulla ja kaukorinteellä näkyvät puut, vihreä maa ja varjot. Kylässä pylvään kasvusto jättää oven ja kulkureitin näkyviin.

Viimeisessä koko sarjan ajossa 10/11 osiota läpäisi testit. Kuormakoe ylitti aikarajat, mutta läpäisi kaksi erillisajoa. Viimeisessä erillisajossa laskenta vei 0,434 ms askelta kohti ja suurin mitattu ruutuajan mediaani oli 6,7 ms. Myös muuttamaton lähtöversio ylitti välillä laskentarajan. Uusinnassa sivun lataus ja eleet toimivat. Testirajoja ei muutettu.

Chromiumin ja WebKitin koekentällä nykyajan 12 kuvaparissa oli 0 pikselieroa. Maisematyökalulla erikseen kuvatut nykyajan kahdeksan näkymän koosteet olivat tavulleen samat. Tuhkatuulessa mitattiin enintään 290 piirtokutsua, tiellä noin 526 000 ja metsäpolulla noin 557 000 kolmiota. Koetien kamera ja ajolinja täsmäsivät 3 008 ruudussa.

Kaikki kahdeksan valintaa ja suorat linkit toimivat pysty- ja vaakaruudulla. Julkisesta valikosta pääsi ajamaan Tuhkatuuleen ja takaisin pääpeliin. Chromiumin vaakakoe uusittiin kuvakaappauksen aikakatkaisun vuoksi. Kokeilut eivät kirjoittaneet tallennukseen. Tupakuva latautui vasta ovea avattaessa. Fyysisen iPhonen koe on vielä tekemättä.

### 30.12.2026 – R2 julkaistu

[Tuhkatuulessa](https://kasibanaani.github.io/P-iv-kartta/karku/?aika=tuleva) köynnöksiä kasvaa nyt myös talojen, kerrostalojen, kauppojen ja latojen seinillä. Versioon `b586989ee3f72827acff0439c1e0c7c2eda756e4` liitettiin `karku/r2` (`4d1763c7`). [Pages 52758909292](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52758909292) onnistui kaikissa kolmessa vaiheessa. Julkinen koonti vastasi testattua tavulleen.

Tarkistetuista 26 lähi- ja kaukomallista 14 sai köynnöksiä. Kasvusto jäi seinien rajojen sisälle ja ovien kohdat vapaiksi. Kaikkien 69 rakennuksen törmäysrajat, 915 mittausta ovien lähellä ja 366 kameran asentoa täsmäsivät lähtöversioon. L2:n metsäpolun ja kaukorinteen kuvat säilyivät pikselilleen. Koetien kamera ja ajolinja täsmäsivät 3 008 ruudussa.

Chromiumissa ja WebKitissä nykyajan 12 kuvaparissa oli 0 pikselieroa. Kaikki kahdeksan valintaa ja suorat osoitteet toimivat pysty- ja vaakaruudulla. Kokeilut eivät kirjoittaneet tallennukseen. Tupakuva latautui vasta ovea avattaessa. Koekentällä tie vaati enintään 290 piirtokutsua ja 523 327 kolmiota, metsäpolku 277 kutsua ja 544 460 kolmiota.

Alkuperäisessä sarjassa läpäistiin 9/11 osiota. Ikkuna- ja kuormakokeet ylittivät aikarajat ja läpäisivät erillisajot samoilla rajoilla. Myös muuttamattoman L2:n sivun lataus ylitti 20 sekuntia. R2:n ensimmäisessä erillisajossa laskenta vei 0,595 ms askelta kohti. Viimeisessä se vei 0,333 ms ja suurin ruutuajan mediaani oli 5,3 ms. Maisematyökalun rinnakkaiskuvaus aikakatkaistiin. Peräkkäin kuvatut kahdeksan maiseman koosteet olivat tavulleen samat. Fyysisellä iPhonella on vielä tarkistettava ajon sujuvuus ja julkisivujen erottuminen.
