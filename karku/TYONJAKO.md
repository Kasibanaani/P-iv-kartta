# Karku · työnjako usealle istunnolle

Päivitetty 30.12.2026. Tekijä Claude, Emilin pyynnöstä. Lukijat: **Dot** (käynnistää, tarkistaa ja liittää muiden työn), **istunnot** (koodaavat) ja **Claude** (ydin, Emil käynnistää itse).

**Tavoite:** sama laakso kahdessa ajassa (nykyaika ja tulevaisuus) ja kahdella hahmolla, niin että tuntuma ja ilme pysyvät samoina tekijästä riippumatta. Ensin yksi paikka kuntoon, vasta sitten lisää paikkoja. Emil tekee luovat päätökset.

Tarina ja päätökset ovat yksityisessä repossa: `master-tiedot/karku/PAATOKSET.md`. **Juonta ei kirjoiteta tähän repoon**, koska tämä on julkinen.

## 1. Säännöt, jotka pitävät tämän turvallisena

1. **Yksi tiedosto, yksi omistaja.** Istunto muokkaa vain tehtävänsä tiedostoja (kohta 4). Jos jokin muu pitäisi muuttaa, istunto kirjoittaa siitä pyynnön raporttiinsa eikä muuta sitä itse.
2. **`karku/index.html` syntyy koneella.** Kukaan ei muokkaa sitä käsin eikä vie sitä omaan haaraansa. Vain liittäjä kokoaa sen.
3. **Oma haara `karku/<tunnus>`.** Istunto ei koskaan vie päähaaraan.
4. **Liitetään yksi haara kerrallaan** (kohta 6), testit ja kuvat joka kerta välissä.
5. **Nykyaika ei saa muuttua**, kun tulevaisuutta tehdään. Kuvat samoista paikoista todistavat sen.
6. **Keskeneräinen on piilossa.** Tulevaisuus ja toinen hahmo avautuvat vain osoitteella `?aika=tuleva&hahmo=toka`, kunnes Emil hyväksyy ne.
7. **Ulkonäköä ei päätetä Emilin puolesta.** Uusi ilme alkaa 2–3 kuvaehdotuksella. Emil valitsee, sitten rakennetaan.
   **Sama koskee paikkoja ja tarinaa:** yhtään uutta paikkaa ei rakenneta eikä nykyistä laaksoa muuteta, ennen kuin Emil on itse valinnut sen ja se lukee `PAATOKSET.md`:n kohdassa *Valitut paikat*. Yleinen rakennuslupa ei riitä.
8. Testiä ei poisteta eikä löysennetä, jotta se menisi läpi. Jos testi on väärässä, siitä kerrotaan raportissa.
9. `TILA.md`:tä, tämän tiedoston kohtaa *Tilanne* ja yksityistä `PAATOKSET.md`:tä kirjoittaa vain Dot. Osiota *Emilin kommentit* ei muuteta.

Reposta tulevat yleiset säännöt (`AGENTS.md`) ovat voimassa. Tämä tiedosto korvaa Karkun osalta vain kohdan "yksi rakentaja per appi": Karkussa on **yksi rakentaja per haara**.

## 2. Aallot

| Aalto | Yhtä aikaa | Alkaa, kun |
|---|---|---|
| **Ensin** | **Emil kertoo tarinan Dotille.** Dot kirjaa sen Emilin sanoilla `PAATOKSET.md`:hen ja kysyy, mikä jäi auki. S4 (testaus WebKitillä) ja T voivat kulkea samaan aikaan, koska ne eivät riipu tarinasta. | **Heti** |
| **0** | S1 tarinan aukot, S2 tulevaisuuden ilme, S3 toinen hahmo. Kukaan näistä ei koske pelin koodiin. Pohja P on jo valmis. | Emilin tarina on kirjattu `PAATOKSET.md`:hen. **Ei ennen sitä.** |
| **Portti 1** | Emil valitsee ilmeen, toisen hahmon ja avoimet päätökset 1 ja 2 (`PAATOKSET.md`). Päätös 3 on tehty. P on päähaarassa. | |
| **1** | R rauniot, L luonto ja tiet, V valo ja taivas, H toinen hahmo, T testaaja | Portti 1. Kukin haara voi alkaa heti, kun **sen oma** päätös ja P ovat valmiit. |
| **Portti 2** | Emil ajaa laakson läpi puhelimella molemmissa ajoissa ja molemmilla hahmoilla. Hän päättää, mitä uusia paikkoja tulee (päätös 7). | |
| **2** | Uudet paikat: yksi istunto per paikka. Lisäksi hahmon taidot ja tehtävät. | Portti 2, Emilin valitsema paikka ja rakennuslupa |

Enintään **neljä koodaavaa istuntoa** kerrallaan aallossa 1. Raja tulee liittämisestä ja Emilin päätöksistä, ei koneista. Aallossa 2 määrää saa kasvattaa, koska jokainen paikka on oma tiedostonsa ja oma alueensa kartalla.

## 3. Pohja P: valmis 29.12.2026 (Claude)

Peli on jaettu osiin, ja se näyttää ja tuntuu samalta kuin ennen. Lue [PERUSOHJE.md](PERUSOHJE.md): missä mikäkin on, miten aika ja hahmo tehdään ja mitä ei tehdä.

- [x] Lähteet ovat kansiossa `karku/osat/`, ja `python3 karku/kokoa.py [polku]` kokoaa niistä pelin. `aja.sh` kokoaa sen itse tilapäiseen tiedostoon, joten haarassa ei viedä `index.html`:ää. `kokoa.py --tarkista` kertoo liittäjälle, vastaako `index.html` osia.
- [x] **Aika on kytkin.** Mitä tulevaisuudelta puuttuu, tulee nykyajasta. Keskeneräinenkin tulevaisuus toimii aina.
- [x] **Erot paikassa** ovat luettelossa `osat/ajat/tuleva/erot.js` (nyt tyhjä): uusi rakennus, romu, tynnyri tai valo, tai poistettu alue. **Ei onnistu:** maaston, veden tai tien muuttaminen. Esimerkiksi silta, josta voi pudota, on pyyntö ytimelle.
- [x] **Hahmo on kortti:** mitat, värit, voimat, taidot ja iskut. Vaatteet ovat vieressä omassa tiedostossaan.
- [x] Esimerkit: raunioitunut `talo` ja toinen hahmo pelkkänä värivaihtona. Ne ovat **teknisiä malleja, eivät hyväksyttyä ilmettä**.
- [x] `PERUSOHJE.md`.
- [x] Vartio: `testit/vartio.cjs` (35 lukua) ja kameran viive `selain.cjs`:n osassa `kamera`. Molemmat ajat ja hahmot mitataan.
- [x] Metsäpolku 601 000 → 556 000 kolmiota ilman, että kuva muuttuu: puita piirrettiin turhaan ruudun reunan ulkopuolelle.
- [x] `tyokalut/kuvaa.cjs` osaa `--aika tuleva` ja `--hahmo toka`.

## 4. Tehtävät ja omat tiedostot

Istunto ei muuta muita tiedostoja.

| Tunnus | Tehtävä | Saa muuttaa |
|---|---|---|
| **S1** | Emilin tarinan aukot ja vaihtoehtoja niihin, avoimien päätösten seuraukset ja mitä paikkoja tarina tarvitsisi | `master-tiedot/karku/tarina-ehdotukset.md`, suoraan päähaaraan |
| **S2** | Kolme suuntaa tulevaisuuden ilmeelle | ei tiedostoja, kuvat Emilille Dotin kautta |
| **S3** | Kolme ehdotusta toisesta hahmosta: ulkonäkö, kulkuväline, taidot | samoin |
| **S4** | Nykyisen version testit WebKitillä (Safarin moottori), löydökset | `karku/loydokset/webkit.md` |
| **R** | Raunioitunut muoto: `talo kerros kauppa kirkko kioski lato siilo torni vaja`, sitten rakennelmat `asema silta tunneli vartio laituri` | `osat/ajat/tuleva/`: `talot.js`, `mitat.js`, `erot.js` |
| **L** | Puut, ruoho, pellot, tien pinta, tolpat ja lamput, romut (`auto bussi rekka`), pikkutavara (`tynnyri paali reunapaalu kaide ramppi`) | `osat/ajat/tuleva/luonto.js` |
| **V** | Kolme vuorokaudenaikaa, taivas, usva, koko kuvan sävy, taustaäänet | `osat/ajat/tuleva/`: `valo.js`, `aanet.js` |
| **H** | Toisen hahmon ulkonäkö ja mitat, sitten taidot | `osat/hahmot/toka/`: `ulkonako.js`, `kortti.js` |
| **T** | Uusia testejä, kuorma molemmissa ajoissa, WebKit | uudet tiedostot kansioon `testit/`, ei vanhojen testien eikä vartion lukujen muuttamista, `karku/loydokset/` |
| **C** | Ohjaus, kamera, liike, törmäykset, piirto, ajan vaihtuminen | `osat/ydin/`, `osat/ajat/nyky/`, `osat/hahmot/eka/`, `kokoa.py` (Claude) |
| **U1…** | Emilin valitsema uusi paikka molempiin aikoihin | `osat/paikat/<nimi>.js`, vain Dotin varaama alue. Kansiota ei vielä ole: ydin tekee sille paikan ennen aaltoa 2 |

**Muotovaatimukset, jotka unohtuvat helpoimmin**
- Raunio seisoo samassa paikassa ja mahtuu ehjän talon pohjaan (`sizes`), koska törmäyslaatikko on sama. Jos raunio on matalampi, kirjaa korkeus tiedostoon `mitat.js`: lentäjä ei saa törmätä näkymättömään kattoon.
- Raunio tulee talon **tilalle**. Kolmioita enintään yhtä monta kuin ehjässä. Kaukomalli syntyy samasta reseptistä: katso, että sekin näyttää rauniolta.
- Raja on 310 piirtokutsua ja 560 000 kolmiota tiellä, metsäpolulla 580 000. Nyt suurin on 290 kutsua, tiellä 532 000 ja metsäpolulla 556 000 kolmiota (29.12.2026).
- Tulevaisuus ei ole nykyaika tummempana: nykyaikakin on jo zombi-ilta. Eron pitää näkyä pienessä kuvassa.
- Piirrostyyli säilyy: selkeä siluetti, tumma ääriviiva, vähän värejä. Hahmo liikkuu asennosta asentoon.

## 5. Istunnon kulku

1. `git fetch origin main`, uusi haara `karku/<tunnus>` siitä.
2. Lue: tämä tiedosto, `PERUSOHJE.md`, `TILA.md` ja oman tehtävän osuus `MAAILMA.md`:stä. Katso kuvat kansiosta `mallit/`. Älä lue `index.html`:ää: se on koottu osista.
3. Tee pieni osa kerrallaan (yksi talotyyppi, yksi vuorokaudenaika). Kokoa peli tilapäiseen tiedostoon (`python3 karku/kokoa.py /tmp/peli.html`), kuvaa se (`--tiedosto /tmp/peli.html`) ja katso kuva itse ennen jatkoa.
4. Aja `sh karku/testit/aja.sh`. Lopussa lukee "Kaikki läpi".
5. Ennen luovutusta liitä tuore päähaara omaan haaraasi, aja testit uudelleen ja vie haara.
6. Raportoi Dotille tällä pohjalla:

```
Tehtävä ja haara:
Commit:
Muutetut tiedostot:
Testit: (viimeinen rivi sellaisenaan)
Kuorma: tie … / metsäpolku …
Kuvat: nykyaika ennen ja jälkeen, tulevaisuus samoista paikoista
Ei tarkistettu:
Pyynnöt ytimelle tai muille:
Kysymykset Emilille:
```

## 6. Dotin kulku

**Käynnistys.** Anna istunnolle kohdan 8 aloitusviesti. Kirjaa se kohtaan *Tilanne* ennen käynnistystä, jotta samaa tehtävää ei aloiteta kahdesti.

**Liittäminen, yksi haara kerrallaan**
1. `git diff --name-only origin/main...origin/karku/<tunnus>`: vain omia tiedostoja. Muuten palauta.
2. Liitä haara tuoreeseen päähaaraan, kokoa `index.html` (`python3 karku/kokoa.py`), aja `python3 karku/kokoa.py --tarkista` ja `sh karku/testit/aja.sh`.
3. Kuvaa `node tyokalut/kuvaa.cjs karku maisema --vertaa origin/main` ja `node tyokalut/kuvaa.cjs karku kuorma`, kuorma myös valinnalla `--aika tuleva`. Nykyajan kuvat ovat samat kuin ennen, kuorma rajoissa.
4. Vie päähaaraan, odota julkaisun valmistuminen ja päivitä *Tilanne* ja `TILA.md`.
5. Jos jokin ei mene läpi, haara palaa istunnolle. Liittäjä ei korjaa sitä lennossa.

S4:n ja T:n haaroissa on vain löydöksiä tai testejä. Niihin riittävät kohdat 1, 2 ja 4.

**Mitä Dot vie Emilille:** kuvaehdotukset ja valinnat, linkki puhelimella kokeiltavaan versioon ja yksi lyhyt kooste per portti. Ei teknisiä välivaiheita.

**Mitä Dot vie Claudelle Emilin kautta:** ytimen pyynnöt koottuna yhdeksi listaksi portin kohdalla, ei yksitellen. Clauden käyttöraja on pienin, joten se säästetään tuntumaan, kameraan ja ytimeen.

**Pysäytä ja kysy Emililtä**, jos jokin muuttaa ohjausta, kameraa tai liikettä, tallennusmuotoa (`karku:v1`), nykyajan ilmettä tai jo tehtyä päätöstä, tai jos kaksi haaraa tarvitsee samaa tiedostoa.

## 7. Tilanne (vain Dot kirjoittaa)

| Tunnus | Tila | Haara | Viimeisin commit | Odottaa |
|---|---|---|---|---|
| P | **valmis** (Claude, 29.12.2026) | suoraan päähaara | `35b1c41` | |
| Tarina | **Alustava runko kirjattu yksityiseen suunnitelmaan 29.12.** | ei haaraa | | Emilin tarkennukset |
| S1 | ehdotukset valmiit (29.12.) | yksityinen suunnitelma, ei koodia | | Emilin valinnat |
| S2 | Emil valinnut ilmeen (29.12.) | suunnittelu, ei koodia | | rajattu koekentän toteutuslupa annettu |
| S3 | tekstiehdotukset toimitettu (29.12.) | suunnittelu, ei koodia | | Emilin valinnat; olemassa oleva kuvitus säilyy |
| S4 | **valmis** – WebKit-pako ja lento testattu | `karku/t` | `e0a46898` | fyysinen iPhone |
| R | **julkaistu** – 14 rakennus- ja rakennelmamallia | `karku/r` | `37504661` | |
| R2 | **julkaistu 30.12.** – köynnökset raunioiden seinillä | `karku/r2` | `4d1763c7` → `b586989e`, [Pages 52758909292](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52758909292) | fyysinen iPhone |
| L | **julkaistu** – luontomallit | `karku/l` | `f756e330` | |
| L2 | **julkaistu 30.12.** – elävät metsät, sammal ja köynnökset | `karku/l2` | `af226ce8` → `2b65ad59`, [Pages 52745971355](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52745971355) | fyysinen iPhone |
| V | **julkaistu** – kolme vuorokaudenaikaa ja äänimaisema | `karku/v` | `075d66ec` | |
| H | odottaa | | | hahmon valinta (S3) |
| T | **julkaistu** – vertailutesti ja raportit | `karku/t` | `e0a46898` | |
| U1… | odottaa | | | portti 2 ja Emilin valitsema paikka (päätös 7) |

**29.12. klo 17.37:** Emil antoi rajatun luvan toteuttaa tulevaisuuden ilme olemassa olevassa laaksossa koekenttänä, ei lukita karttaa. R, L, V ja T rinnakkain; T hoitaa myös S4:n tarkistukset. Muut portin päätökset, H ja U1… odottavat. Nykyaika säilyy, uutta maantiedettä tai tarinapaikkoja ei rakenneta.

**29.12. klo 20.32:** T/V/R/L liitetty yksi kerrallaan, viimeinen pelin commit `f756e3309373f9a757416916b879eb0df63b2d45`. Kaikki neljä Pages-julkaisua onnistuneet. [Koekenttä tutulla hahmolla](https://kasibanaani.github.io/P-iv-kartta/karku/?aika=tuleva) toimii molemmissa selaimissa; nykyajan 20 kuvaparissa 0 pikselieroa. Testit läpi ilman rajojen heikennystä, tulevaisuus tiellä 290/505589 ja metsäpolulla 277/454547. Fyysistä iPhonea tai ääniä korvalla ei testattu. Koekenttä ei lukitse lopullisen pelin karttaa. H ja U1… odottavat Emilin päätöksiä/lupaa.


## 7b. Uusi ympäristö- ja moottoriaalto (29.12.2026 klo 22.30)

Emil hyväksyi tämän kierroksen. Tämä kohta syrjäyttää aiemman aaltoja, ydintiedostojen omistajuutta ja rinnakkaisten istuntojen määrää koskevan rajauksen **vain näissä tehtävissä**. Muut säännöt, erityisesti nykyisen pelin säilyttäminen, yhden tiedoston omistajuus, erilliset haarat ja testit, jäävät voimaan. Ei uusia lopullisia paikkoja ennen Emilin valintaa. Nykyinen kartta siirrettävissä; ei ennalta päätettyä maailmankokorajaa. Kokeiluilla on omat osoitteensa. M1c:n kahdeksan valintaa säilyvät Maailmakoe C:n rinnalla. Keskeneräiset työt pysyvät piilossa.

| Tunnus | Tehtävä | Haara | Omat tiedostot | Tila / odottaa |
|---|---|---|---|---|
| M1 | Yhteiset liitoskohdat (a), sitten suuri maailma (b) | `karku/m1a`, myöhemmin `karku/m1b` | `osat/ydin/`, `kokoa.py` | M1a julkaistu `1225f23d`; M1b `22dde72f` hyväksytty ja julkaistu `36f18a8f`, Pages 52662791980, puhelinkoe `?maailma=iso` |
| M1c | Koetien ajokameran tahdistus ja Koetilat päävalikkoon | `karku/m1c` | `osat/sivu.html`, `osat/ydin/ohjaus.js` | `9020dc15` julkaistu 30.12.2026 versiossa `6d3711b2`, [Pages 52720403565](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/52720403565). [Päävalikko](https://kasibanaani.github.io/P-iv-kartta/karku/) → Koetilat → Koetie. Odottaa iPhonen uusintakoetta. |
| M2 | Puoliavoin lato ja saman rakennuksen raunio | `karku/m2` | `osat/sarjat/malli/`, myöhemmin mitat PERUSOHJE.md:hen Dotin kautta | mallipari julkaistu `b42e1fb9`, Pages 52638739270; 24/24 läpikulut, 12/12 kamera, odottaa Emilin puhelinkoetta |
| P1 | Yksi kuvitettu kohtauskokeilu | `karku/p1` | `osat/kohtaukset/`, `kuvat/` (vain optimoitu kuva), alkuperäinen yksityiseen repoon | kohtaus `b92fb88` julkaistu `088d76c4`, Pages 52669761120; odottaa puhelinkoetta `?kohtaus=tupa` |
| L1 | Suuren laitoksen pohjapiirrosvaihtoehdot, sitten kuori | `karku/l1` | `osat/laitos/` | kuori `add201f2` julkaistu `cec21e43`, Pages 52666425473, odottaa puhelinkoetta `?paikka=laitos` |
| N1 | Toisen hahmon asun kolme kulumisastetta pelin mallissa | `karku/n1` | `osat/hahmot/toka/` | A valittu, kengät kuluneet; `b94be2d` julkaistu `0090b70a`, Pages 52674315385, kasvot tilapäiset, odottaa puhelinkoetta |
| K1 | Kolme karttaehdotusta | yksityinen repo, main | `master-tiedot/karku/kartta-ehdotukset.md` | maantieteellinen luonnos valittu; tarkat paikat ja välimatkat auki, ei koodia |
| T | Riippumaton testaus | `karku/t1` | uudet `testit/` ja `loydokset/` | lähtötestit valmiit `918f2917`; M1a-raportti liitetty `c5f96c61`; M1b hyväksytty `8196413f`, raportti julkaistu `2b1622b6`, Pages 52663783032 |

M1 on ainoa ydintiedostojen omistaja tässä aallossa, myös Clauden aiemmin omistaman ytimen osalta. M1a:n rajapinnat: automaattinen sarjojen mukaanotto, molempien aikojen mallit ja mitat, tarpeen mukaan valmistelu ja vapautus, seinäkohtaiset törmäykset, kohtausten avaaminen ja paluu, erillinen tila ja katseluosoite. Katselu-, kohtaus- ja laitoskokeet eivät muuta oletuspeliä tai `karku:v1`:tä. M1b aloitetaan vasta testatun a:n julkaisun jälkeen; siemenpohjaiset palat, tieverkko ja koetie, 10/100/250/500/1 000 km numeeriset vakauskokeet (1 000 km on tekninen testiraja, ei maailman koko); ei kartan kokopäätöstä.

**Sarjat 31.12.2026.** Emil hyväksyi kaikki kahdeksan ensimmäistä malliparia ja pyysi erivärisiä taloja. Kaikki kahdeksan sarjaa on julkaistu. [Avaa 63 malliparia kummassakin ajassa](TILA.md#sarjakatselut).

**Sarjat:** M1a julkaistu 30.12. klo 00.25; kaikki kahdeksan ensimmäistä malliparia valmistuivat klo 02.51 mennessä. M1a:n liittämisen jälkeen enintään noin kahdeksan yhtäaikaista sarjaistuntoa. Oma `karku/sarja-<nimi>` ja `osat/sarjat/<nimi>/`. Ensierä keskusta, teollisuus, maatilat, mökit, huoltoasemat, rautatie, järvenrannat, suo/erämaa. Kukin tekee ensin yhden mallin kummassakin ajassa, kuvavalinta ennen 6–10 mallin laajennusta. Puoliavoimet rakenteet vasta M2:n hyväksynnän jälkeen. Toisen erän aiheita ovat kerrostaloalue, satama, koulu/urheilu, sairaala/pelastusasema, tunturi ja vartioitu alue. Dot kokoaa kuvat ja hallitsee liittämisen.

| Sarja | Haara | Omat tiedostot | Tila |
|---|---|---|---|
| keskusta | `karku/sarja-keskusta` | `osat/sarjat/keskusta/` | 8 paria julkaistu, lähde `98b23730`, main `677be1df`, Pages 52984034661 |
| teollisuus | `karku/sarja-teollisuus` | `osat/sarjat/teollisuus/` | 8 paria julkaistu, lähde `6414da32`, main `310a4b97`, Pages 52988015294 |
| maatilat | `karku/sarja-maatilat` | `osat/sarjat/maatilat/` | 7 paria julkaistu, lähde `13dc7818`, main `67a3c5a1`, Pages 52954429559 |
| mokit | `karku/sarja-mokit` | `osat/sarjat/mokit/` | 8 paria julkaistu, lähde `1a1aa4cd`, main `7f0d9c66`, Pages 52979485214 |
| huoltoasemat | `karku/sarja-huoltoasemat` | `osat/sarjat/huoltoasemat/` | 8 paria julkaistu, lähde `89cc052d`, main `7f0ae305`, Pages 52974373941 |
| rautatie | `karku/sarja-rautatie` | `osat/sarjat/rautatie/` | 8 paria julkaistu, lähde `6fd90de7`, main `2abf8fe8`, Pages 52970079101 |
| jarvenrannat | `karku/sarja-jarvenrannat` | `osat/sarjat/jarvenrannat/` | 8 paria julkaistu, lähde `20e2023e`, main `1e8803de`, Pages 52948037033 |
| eramaa | `karku/sarja-eramaa` | `osat/sarjat/eramaa/` | 8 paria julkaistu, lähde `8f3cb325`, main `0e432aa8`, Pages 52942730928 |

Kuormarajat ja nykyisen pelin kuvavertailu samat kuin ennen. Uutta kuvaa saa ladata vain P1:n avautuvassa erillisessä näkymässä (WebP, tavoite alle 300 kt); ei uusia kirjastoja. Laitoksen sisäkameran poikkeus on mahdollinen vain siellä, ei ulkona. Tässä aallossa ei käsitellä juonta julkisessa repossa.

## 7c. Maailmakoe C · 31.12.2026

**Julkaistu** päähaarassa `136fa238da8b7384d485d46ae009beefe901fdc6` · [Pages 53034598633](https://github.com/Kasibanaani/P-iv-kartta/actions/runs/53034598633) · [Lähtöpaikat ja testitulokset](TILA.md#maailmakoe-c)

Emil hyväksyi alustavan ajettavan kokeen 31.12.2026. Kymmenen lähtöpaikkaa ja matkanvarret ovat käytössä molempina aikoina. Paikkojen lopulliset nimet, sijainnit ja mitat ovat avoinna. Pääpelin laakso ja erillinen Koetie säilyvät. Fyysinen iPhone-koe on vielä tekemättä.

| Osuus | Lähdehaara | Tarkistettu commit |
|---|---|---|
| M1d ja K1:n karttatiedot | `karku/m1d` | `0dff5d4b` |
| Matkanvarret | `karku/maailmakoe-matkanvarret` | `81313211` |
| C01 | `karku/maailmakoe-u01` | `0aafb29b` |
| C02 | `karku/maailmakoe-u02` | `252f82b6` |
| C03 | `karku/maailmakoe-u03` | `4c05cac6` |
| C04 | `karku/maailmakoe-u04` | `3c8ef3ad` |
| C05 | `karku/maailmakoe-u05` | `f25c1f1c` |
| C06 | `karku/maailmakoe-u06` | `36bfb929` |
| C07 | `karku/maailmakoe-u07` | `7fceab53` |
| C08 | `karku/maailmakoe-u08` | `1fa74eea` |
| C09 | `karku/maailmakoe-u09` | `76a1461e` |
| C10 | `karku/maailmakoe-u10` | `7f1fa616` |

## 8. Aloitusviestit

Jokaisen alkuun: *Repo `Kasibanaani/P-iv-kartta`. Lue `AGENTS.md` ja `karku/TYONJAKO.md` ja noudata niitä. Suomeksi. Älä lue tai päivitä Notionia.*

**S1 · tarinan aukot.** Tehtäväsi on S1. Lue Emilin tarina ja päätökset: `master-tiedot/karku/PAATOKSET.md`. Jos tarinaa ei ole siellä, lopeta ja kerro Dotille: tarinaa ei keksitä itse. Emilin sanomaa ei muuteta. Etsi tarinasta kohdat, jotka ovat auki tai ristiriidassa keskenään tai pelin kanssa. Anna jokaiseen kahdesta kolmeen selvästi erilaista vaihtoehtoa ja kerro, mitä kukin vaatii peliltä ja mitä paikkoja se tarvitsisi. Paikat ovat ehdotuksia. Älä valitse Emilin puolesta. Kirjoita ne tiedostoon `master-tiedot/karku/tarina-ehdotukset.md`. Ei koodia.

**S2 · tulevaisuuden ilme.** Tehtäväsi on S2. Lue ensin Emilin tarina ja päätökset: `master-tiedot/karku/PAATOKSET.md`. Jos tarinaa ei ole siellä, lopeta ja kerro Dotille. Ota pelistä kuvat komennolla `node tyokalut/kuvaa.cjs karku maisema` ja valitse kolme paikkaa. Tee kolme selvästi erilaista suuntaa tulevaisuudelle samoista paikoista samassa piirrostyylissä. Kerro jokaisesta tuho, kasvillisuus, valo ja viisi pääväriä. Näytä kuvat Emilille Dotin kautta, älä vie niitä repoon. Kun Emil on valinnut, anna valinta ja värit tekstinä Dotille kirjattavaksi. Ei koodia.

**S3 · toinen hahmo.** Tehtäväsi on S3. Lue ensin `master-tiedot/karku/PAATOKSET.md`: Emil on jo päättänyt hahmosta osan. Jos hänen tarinaansa ei ole siellä, lopeta ja kerro Dotille. Katso `karku/mallit/karku-juoksu.jpg` ja nykyinen hahmo pelistä. Tee kolme ehdotusta toisesta hahmosta: tunnistettava siluetti kaukaa, vaatteet, väri, kulkuväline, lyömäväline ja kaksi taitoa, joita ensimmäisellä ei ole. Sama ruumiinkieli ja piirrostyyli. Merkitse taidot, jotka vaativat uutta ohjausta. Emil valitsee. Anna valinta tekstinä Dotille kirjattavaksi. Ei koodia.

**S4 · WebKit.** Tehtäväsi on S4, rooli testaaja. Haara `karku/webkit`. Aja Karkun nykyiset selaintestit WebKitillä tilapäisessä kopiossa ja pelaa pako ja lento läpi koossa 390 × 844 ja 844 × 390. Kirjaa `karku/loydokset/webkit.md`:hen, mikä toimii, mikä ei ja miten sen saa toistettua. Jos WebKitissä ei ole WebGL 2:ta, sano se ja lopeta. Älä korjaa peliä.

**R, L, V · tulevaisuus.** Tehtäväsi on R (tai L tai V). Varmista, että pohja P on päähaarassa. Lue Emilin valitsema ilme `PAATOKSET.md`:stä. Katso mallina valmis raunioitunut `talo`. Tee ensin **yksi** kohde valmiiksi ja näytä se Dotille ennen kuin jatkat muihin.

**H · toinen hahmo.** Tehtäväsi on H. Varmista pohja P ja Emilin valinta. Tee ensin ulkonäkö ja mitat, näytä kuvat seisten, juosten, lyöden ja pyörällä. Taidot tehdään vasta erillisestä pyynnöstä.

**U1… · uusi paikka.** Tehtäväsi on U1 (tai seuraava numero). Lue paikka `PAATOKSET.md`:n kohdasta *Valitut paikat*. Jos sitä ei ole siellä, lopeta ja kerro Dotille: paikkaa ei keksitä itse. Näytä Emilille Dotin kautta ensin kohta kartalla ja yksi kuva, ja jatka vasta hänen vastauksensa jälkeen.

**T · testaaja.** Tehtäväsi on T. Tarkista jokaisen liitetyn haaran jälkeen kuorma ja samat paikat molemmissa ajoissa. Kirjaa löydökset, älä korjaa.
