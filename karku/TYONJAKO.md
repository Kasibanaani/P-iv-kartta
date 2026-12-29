# Karku · työnjako usealle istunnolle

Päivitetty 29.12.2026. Tekijä Claude, Emilin pyynnöstä. Lukijat: **Dot** (käynnistää, tarkistaa ja liittää muiden työn), **istunnot** (koodaavat) ja **Claude** (ydin, Emil käynnistää itse).

**Tavoite:** sama laakso kahdessa ajassa (nykyaika ja tulevaisuus) ja kahdella hahmolla, niin että tuntuma ja ilme pysyvät samoina tekijästä riippumatta. Ensin yksi paikka kuntoon, vasta sitten lisää paikkoja. Emil tekee luovat päätökset.

Tarina ja päätökset ovat yksityisessä repossa: `master-tiedot/karku/PAATOKSET.md`. **Juonta ei kirjoiteta tähän repoon**, koska tämä on julkinen.

## 1. Säännöt, jotka pitävät tämän turvallisena

1. **Yksi tiedosto, yksi omistaja.** Istunto muokkaa vain tehtävänsä tiedostoja (kohta 4). Jos jokin muu pitäisi muuttaa, istunto kirjoittaa siitä pyynnön raporttiinsa eikä muuta sitä itse.
2. **`karku/index.html` syntyy koneella.** Pohjan jälkeen kukaan ei muokkaa sitä käsin eikä vie sitä omaan haaraansa. Vain liittäjä kokoaa sen.
3. **Oma haara `karku/<tunnus>`.** Istunto ei koskaan vie päähaaraan.
4. **Liitetään yksi haara kerrallaan** (kohta 6), testit ja kuvat joka kerta välissä.
5. **Nykyaika ei saa muuttua**, kun tulevaisuutta tehdään. Kuvat samoista paikoista todistavat sen.
6. **Keskeneräinen on piilossa.** Tulevaisuus ja toinen hahmo avautuvat vain osoitteella `?aika=tuleva&hahmo=toka`, kunnes Emil hyväksyy ne.
7. **Ulkonäköä ei päätetä Emilin puolesta.** Uusi ilme alkaa 2–3 kuvaehdotuksella. Emil valitsee, sitten rakennetaan.
8. Testiä ei poisteta eikä löysennetä, jotta se menisi läpi. Jos testi on väärässä, siitä kerrotaan raportissa.
9. `TILA.md`:tä, tämän tiedoston kohtaa *Tilanne* ja yksityistä `PAATOKSET.md`:tä kirjoittaa pohjan jälkeen vain Dot. Osiota *Emilin kommentit* ei muuteta.

Reposta tulevat yleiset säännöt (`AGENTS.md`) ovat voimassa. Tämä tiedosto korvaa Karkun osalta vain kohdan "yksi rakentaja per appi": Karkussa on **yksi rakentaja per haara**.

## 2. Aallot

| Aalto | Yhtä aikaa | Alkaa, kun |
|---|---|---|
| **0** | S1 tarina, S2 tulevaisuuden ilme, S3 toinen hahmo, S4 testaus WebKitillä. Samaan aikaan Claude tekee pohjan P. | **Heti.** Kukaan näistä ei koske pelin koodiin, paitsi P. |
| **Portti 1** | Emil valitsee ilmeen, toisen hahmon ja päätökset 1–3 (`PAATOKSET.md`). P on päähaarassa. | |
| **1** | R rauniot, L luonto ja tiet, V valo ja taivas, H toinen hahmo, T testaaja | Portti 1. Kukin haara voi alkaa heti, kun **sen oma** päätös ja P ovat valmiit. |
| **Portti 2** | Emil ajaa laakson läpi puhelimella molemmissa ajoissa ja molemmilla hahmoilla. | |
| **2** | Uudet paikat: yksi istunto per paikka. Lisäksi hahmon taidot ja tehtävät. | Portti 2 ja Emilin rakennuslupa |

Enintään **neljä koodaavaa istuntoa** kerrallaan aallossa 1. Raja tulee liittämisestä ja Emilin päätöksistä, ei koneista. Aallossa 2 määrää saa kasvattaa, koska jokainen paikka on oma tiedostonsa ja oma alueensa kartalla.

## 3. Pohja P (Claude)

Pohja jakaa pelin osiin. Peli näyttää ja tuntuu sen jälkeen täsmälleen samalta. Se on valmis, kun kaikki nämä pitävät:

- [ ] Lähteet ovat kansiossa `karku/osat/` ja `python3 karku/kokoa.py [polku]` kokoaa niistä `index.html`:n. `aja.sh` kokoaa ensin tilapäisen pelin osista, joten testit toimivat haarassa ilman `index.html`:n vientiä. `kokoa.py --tarkista` kertoo liittäjälle, vastaako `index.html` osia.
- [ ] **Aika on kytkin.** Paikat, tiet, korkeudet ja törmäykset ovat yhteiset. Vain ulkoasu vaihtuu. Jos ajalta puuttuu jokin malli, käytetään nykyajan mallia, joten keskeneräinenkin tulevaisuus toimii aina.
- [ ] **Erot paikassa** (esim. sortunut silta) ovat omassa listassaan `erot`, eivät kopiossa maailmasta.
- [ ] **Hahmo on kortti:** mitat, värit, vaatteet, voimat ja taidot.
- [ ] Yksi malli kummastakin: raunioitunut `talo` ja toinen hahmo pelkkänä värivaihtona. Näistä näkee, miten jatketaan.
- [ ] `karku/PERUSOHJE.md`: ilme, liike, tuntuma ja mitä ei tehdä.
- [ ] `testit/vartio.cjs` vartioi tuntumaa lukuina: kiihtyvyys, huippu 180, kallistus, sladi, mailan rytmi, kävely ja juoksu, kameran viive, lennon käyrät. Kummallekin ajalle samat paikat ja sama kuormaraja.
- [ ] Metsäpolku kevennetty alle 580 000 kolmion, jotta aalto 1 ei ala rajan yli.
- [ ] `tyokalut/kuvaa.cjs` osaa `--aika tuleva` ja `--hahmo toka`.

**Pohjan aikana:** Claude vie pohjan itse päähaaraan ja merkitsee sen valmiiksi kohtaan *Tilanne*. Siihen asti Dot liittää Karkuun vain S4:n löydökset, eikä kukaan muu muuta kansiota `karku/`.

**Varasuunnitelma:** jos Clauden käyttöraja loppuu ennen pohjaa, Dot kysyy Emililtä ja antaa pohjan **yhdelle** istunnolle. `karku/index.html` sisältää koko koodin luettavana, ja `python3 tyokalut/kartta.py karku/index.html` näyttää osiot. Kahta pohjantekijää ei ole koskaan yhtä aikaa.

## 4. Tehtävät ja omat tiedostot

Polut syntyvät pohjassa. Istunto ei muuta muita tiedostoja.

| Tunnus | Tehtävä | Saa muuttaa |
|---|---|---|
| **S1** | Tarinan 2–3 vaihtoehtoa, päätösten 1–3 seuraukset | `master-tiedot/karku/tarina-ehdotukset.md`, suoraan päähaaraan |
| **S2** | Kolme suuntaa tulevaisuuden ilmeelle | ei tiedostoja, kuvat Emilille Dotin kautta |
| **S3** | Kolme ehdotusta toisesta hahmosta: ulkonäkö, kulkuväline, taidot | samoin |
| **S4** | Nykyisen version testit WebKitillä (Safarin moottori), löydökset | `karku/loydokset/webkit.md` |
| **R** | Raunioitunut muoto: `talo kerros kauppa kirkko kioski lato siilo torni vaja` | `osat/ajat/tuleva/talot.js` |
| **L** | Puut, ruoho, pellot, tien pinta, tolpat, romut (`auto bussi rekka`), pikkutavara | `osat/ajat/tuleva/luonto.js` |
| **V** | Kolme vuorokaudenaikaa, taivas, usva, valot, taustaäänet | `osat/ajat/tuleva/valo.js` |
| **H** | Toisen hahmon ulkonäkö ja mitat, sitten taidot | `osat/hahmot/toka.js` |
| **T** | Uusia testejä, kuorma molemmissa ajoissa, WebKit | `testit/`, ei vanhojen testien muuttamista, `karku/loydokset/` |
| **C** | Ohjaus, kamera, liike, törmäykset, piirto, ajan vaihtuminen | `osat/ydin/` (Claude) |
| **U1…** | Uusi paikka molempiin aikoihin | `osat/paikat/<nimi>.js`, vain Dotin varaama alue |

**Muotovaatimukset, jotka unohtuvat helpoimmin**
- Raunio seisoo samassa paikassa ja mahtuu ehjän talon pohjaan (`sizes`), koska törmäyslaatikko on sama. Jos raunio on selvästi matalampi, kerro korkeus raportissa: lentäjä ei saa törmätä näkymättömään kattoon.
- Raunio tulee talon **tilalle**. Kolmioita enintään yhtä monta kuin ehjässä. Tee myös kaukomalli.
- Raja on 310 piirtokutsua ja 560 000 kolmiota tiellä, metsäpolulla 600 000. Metsäpolku on nyt 601 000 eli niukasti yli (mitattu 29.12.2026), ja pohja P keventää sen.
- Tulevaisuus ei ole nykyaika tummempana: nykyaikakin on jo zombi-ilta. Eron pitää näkyä pienessä kuvassa.
- Piirrostyyli säilyy: selkeä siluetti, tumma ääriviiva, vähän värejä. Hahmo liikkuu asennosta asentoon.

## 5. Istunnon kulku

1. `git fetch origin main`, uusi haara `karku/<tunnus>` siitä.
2. Lue: tämä tiedosto, `PERUSOHJE.md` (pohjan jälkeen), `TILA.md` ja oman tehtävän osuus `MAAILMA.md`:stä. Katso kuvat kansiosta `mallit/`. Älä lue `index.html`:ää kokonaan.
3. Tee pieni osa kerrallaan (yksi talotyyppi, yksi vuorokaudenaika). Kokoa peli tilapäiseen tiedostoon, kuvaa ja katso kuva itse ennen jatkoa.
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
2. Liitä haara tuoreeseen päähaaraan, kokoa `index.html`, aja `python3 karku/kokoa.py --tarkista` ja `sh karku/testit/aja.sh`.
3. Kuvaa `node tyokalut/kuvaa.cjs karku maisema --vertaa origin/main` ja `node tyokalut/kuvaa.cjs karku kuorma`. Nykyajan kuvat ovat samat kuin ennen, kuorma rajoissa.
4. Vie päähaaraan, odota julkaisun valmistuminen ja päivitä *Tilanne* ja `TILA.md`.
5. Jos jokin ei mene läpi, haara palaa istunnolle. Liittäjä ei korjaa sitä lennossa.

S4:n ja T:n haaroissa on vain löydöksiä tai testejä. Niihin riittävät kohdat 1, 2 ja 4.

**Mitä Dot vie Emilille:** kuvaehdotukset ja valinnat, linkki puhelimella kokeiltavaan versioon ja yksi lyhyt kooste per portti. Ei teknisiä välivaiheita.

**Mitä Dot vie Claudelle Emilin kautta:** ytimen pyynnöt koottuna yhdeksi listaksi portin kohdalla, ei yksitellen. Clauden käyttöraja on pienin, joten se säästetään tuntumaan, kameraan ja ytimeen.

**Pysäytä ja kysy Emililtä**, jos jokin muuttaa ohjausta, kameraa tai liikettä, tallennusmuotoa (`karku:v1`), nykyajan ilmettä tai jo tehtyä päätöstä, tai jos kaksi haaraa tarvitsee samaa tiedostoa.

## 7. Tilanne (vain Dot kirjoittaa)

| Tunnus | Tila | Haara | Viimeisin commit | Odottaa |
|---|---|---|---|---|
| P | työn alla (Claude, 29.12.2026). Lähteet jaettu tiedostoihin `karku/osat/`, aika ja hahmo vielä kesken | suoraan päähaara | | |
| S1 | voi aloittaa | ei haaraa | | |
| S2 | voi aloittaa | ei haaraa | | |
| S3 | voi aloittaa | ei haaraa | | |
| S4 | voi aloittaa | `karku/webkit` | | |
| R, L, V | odottaa | | | P ja ilmeen valinta |
| H | odottaa | | | P ja hahmon valinta |
| T | odottaa | | | P |

## 8. Aloitusviestit

Jokaisen alkuun: *Repo `Kasibanaani/P-iv-kartta`. Lue `AGENTS.md` ja `karku/TYONJAKO.md` ja noudata niitä. Suomeksi. Älä lue tai päivitä Notionia.*

**S1 · tarina.** Tehtäväsi on S1. Lue `master-tiedot/karku/PAATOKSET.md`. Kirjoita kahdesta kolmeen selvästi erilaista tarinan runkoa, kukin enintään puoli sivua: mikä tulevaisuuden aiheutti, miten ajat liittyvät toisiinsa ja mitä pelaaja tekee kummassakin. Kerro jokaisesta, mitä se vaatii peliltä. Älä valitse Emilin puolesta. Kirjoita ne tiedostoon `master-tiedot/karku/tarina-ehdotukset.md`. Ei koodia.

**S2 · tulevaisuuden ilme.** Tehtäväsi on S2. Ota pelistä kuvat komennolla `node tyokalut/kuvaa.cjs karku maisema` ja valitse kolme paikkaa. Tee kolme selvästi erilaista suuntaa tulevaisuudelle samoista paikoista samassa piirrostyylissä. Kerro jokaisesta tuho, kasvillisuus, valo ja viisi pääväriä. Näytä kuvat Emilille Dotin kautta, älä vie niitä repoon. Kun Emil on valinnut, anna valinta ja värit tekstinä Dotille kirjattavaksi. Ei koodia.

**S3 · toinen hahmo.** Tehtäväsi on S3. Katso `karku/mallit/karku-juoksu.jpg` ja nykyinen hahmo pelistä. Tee kolme ehdotusta toisesta hahmosta: tunnistettava siluetti kaukaa, vaatteet, väri, kulkuväline, lyömäväline ja kaksi taitoa, joita ensimmäisellä ei ole. Sama ruumiinkieli ja piirrostyyli. Merkitse taidot, jotka vaativat uutta ohjausta. Emil valitsee. Anna valinta tekstinä Dotille kirjattavaksi. Ei koodia.

**S4 · WebKit.** Tehtäväsi on S4, rooli testaaja. Haara `karku/webkit`. Aja Karkun nykyiset selaintestit WebKitillä tilapäisessä kopiossa ja pelaa pako ja lento läpi koossa 390 × 844 ja 844 × 390. Kirjaa `karku/loydokset/webkit.md`:hen, mikä toimii, mikä ei ja miten sen saa toistettua. Jos WebKitissä ei ole WebGL 2:ta, sano se ja lopeta. Älä korjaa peliä.

**R, L, V · tulevaisuus.** Tehtäväsi on R (tai L tai V). Varmista, että pohja P on päähaarassa. Lue Emilin valitsema ilme `PAATOKSET.md`:stä. Katso mallina valmis raunioitunut `talo`. Tee ensin **yksi** kohde valmiiksi ja näytä se Dotille ennen kuin jatkat muihin.

**H · toinen hahmo.** Tehtäväsi on H. Varmista pohja P ja Emilin valinta. Tee ensin ulkonäkö ja mitat, näytä kuvat seisten, juosten, lyöden ja pyörällä. Taidot tehdään vasta erillisestä pyynnöstä.

**T · testaaja.** Tehtäväsi on T. Tarkista jokaisen liitetyn haaran jälkeen kuorma ja samat paikat molemmissa ajoissa. Kirjaa löydökset, älä korjaa.
