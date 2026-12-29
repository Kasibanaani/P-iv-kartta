# Omat appit – ohje tekoälylle

Emil kehittää tekoälyn kanssa omia selainappeja. Hän ei koodaa itse: tekoäly suunnittelee, rakentaa, testaa ja julkaisee. Koodi, tila ja ohjeet ovat tässä repossa; henkilökohtaiset tiedot ja ideat yksityisessä repossa `Kasibanaani/master-tiedot`. Notion on vain arkisto: älä lue tai päivitä sitä, ellei Emil erikseen pyydä.

## Aloita näin (joka kerta, pyytämättä)

1. Selvitä, mitä appia työ koskee (taulukko: `README.md`, kohta Rakenne).
2. Lue appin `TILA.md` (Päiväkartalla `PAIVAKARTTA-TILA.md` juuressa). **Jos sitä ei ole, luo se** samalla pohjalla kuin muissa apeissa.
3. Lue vain tarvittava koodi kartan avulla (alla). Älä tutki muita appeja, ellei tehtävä koske niitä.
4. Uusi appi-idea tai idean käsittely: `IDEAT.md` repossa `master-tiedot`.

## Lopeta näin (joka työvaiheen jälkeen, pyytämättä)

- Päivitä appin `TILA.md`: päivämäärä, mitä tehtiin, mitä ei tarkistettu, seuraava askel, avoimet kysymykset. Pidä se lyhyenä: korvaa vanhentunut, älä kasaa historiaa. Älä muuta osiota *Emilin kommentit*. Appi-appissa versioiden yksityiskohdat ja *Ei tarkistettu* kirjataan vain `MUUTOKSET.md`:hen, ja `TILA.md` pysyy alle 40 kt:n (vanhat osat `TILA-arkisto.md`:hen, jota ei lueta aloittaessa).
- Uusi Emilin idea → `master-tiedot/IDEAT.md`. Tekoälyn omat ehdotukset merkitään ehdotuksiksi.
- Kirjaa vain se, mikä on totta: ”ei rakennettu” ja ”ei tarkistettu” sanotaan suoraan.

## Säästä kontekstia

- **Älä lue appin `index.html`:ää kokonaan** (isoimmat yli 500 kt, rivit voivat olla yli 1000 merkkiä):
  - `python3 tyokalut/kartta.py appiappi` – lohkot ja osiot rivinumeroineen
  - `python3 tyokalut/kartta.py appiappi -f Kamera` – osion funktiot
  - `python3 tyokalut/kartta.py appiappi -n save` – funktion rivi nimen perusteella
  - `python3 tyokalut/kartta.py appiappi -m Liike` – manuaalin otsikot riveineen; lue ja muokkaa vain muuttuvaa otsikkoa, älä kokonaista lukua
- Appi-appin testit kehityksen aikana kohdennetusti (`sh appiappi/testit/aja.sh <sana…>`), koko sarja kerran ennen vientiä.
- `README.md` on iso: lue vain tarvittava kohta.

## Keskustelu

- Suomeksi, ytimekkäästi, mutta vastaa jokaiseen kysymykseen. Emil sanelee, joten viestit ovat pitkiä ja polveilevia.
- Arkikieli: kerro, mitä Emil näkee ja tekee puhelimella.
- ”Pohdi”, ”älä vielä toteuta”, ”mitä mieltä olet” = vain keskustelu. ”Toteuta” = rakenna, testaa ja vie. Epäselvässä tilanteessa älä rakenna: kerro, mitä tekisit, ja kirjaa kysymys `TILA.md`:hen.
- Sano oma näkemys ja huonot puolet.

## Rinnakkaiset keskustelut (roolit)

Emil voi pitää useita keskusteluja auki yhtä aikaa. Oletus ei muutu: ilman roolisanaa olet **rakentaja**. Yksi sana Emilin ensimmäisessä viestissä vaihtaa roolin:

- **rakentaja**: muokkaa appin koodia (`index.html`), ajaa testit, vie päähaaraan. Vain yksi rakentaja per appi kerrallaan.
- **suunnittelija**: kirjoittaa vain suunnitelma- ja ohjetiedostoja (`.md`). Ei koske `index.html`:ään eikä testeihin. Kirjaa päätökset ja avoimet kysymykset suunnitelmaan.
- **testaaja**: kirjoittaa uusia testejä (`testit/`) ja etsii bugeja lukemalla ja ajamalla. Ei korjaa appia itse, vaan raportoi löydökset Emilille (ne kirjataan suunnitelmaan tai `TILA.md`:n *Löydökset*-alaotsikkoon).
- **sisältö**: työskentelee vain `master-tiedot`-repossa (projektit, toiveet, idean kirjaus). Ei koske tähän repoon.

Rakentajan tarkistus ennen koodin muokkausta, pyytämättä:

1. `git fetch origin main` ja `git log origin/main --since="3 hours ago" -- <appin kansio>`.
2. Jos kansioon on tullut commiteja tuoreeltaan eikä appin `TILA.md` kerro edellisen työn valmistuneen, toinen rakentaja on todennäköisesti kesken. Pysähdy ja kysy Emililtä: odotetaanko, vaihdetaanko rooli (esim. suunnittelija) vai jatketaanko silti.
3. Muuten jatka. Tee `git pull --rebase` ennen jokaista pushia.

Muut säännöt:

- Muu kuin rakentaja ei päivitä appin `TILA.md`:n päätilaa, vain oman alaotsikkonsa (*Suunnitelmat*, *Löydökset*), jottei tule konfliktia.
- Jos tehtävä ei sovi rooliin (esim. suunnittelijalta pyydetään koodia), sano se ja ehdota, että Emil antaa sen rakentajalle.
- Sanat ovat sopimus, ei lukko: epäselvässä tilanteessa kysy.
- **Karku (Emil 29.12.2026):** usea istunto yhtä aikaa. Dot käynnistää, tarkistaa ja liittää, ja jokaisella rakentajalla on oma haara ja omat tiedostot. Lue `karku/TYONJAKO.md`: se korvaa Karkun osalta säännön ”yksi rakentaja per appi”. Muihin appeihin tämä ei vaikuta.

## Appien tyyli

- Puhelin ensin (iPhone, Safari, kotinäytön kirjanmerkki). Poikkeukset: Master, Kytköskartta ja Appi-appi rakennetaan tietokoneella.
- Napautettavat valinnat; käyttönäkymä yksinkertainen, syvempi tieto omissa välilehdissään. Ei suosituimmuusjärjestystä: Emilin oma järjestys.
- Sisältö on Emilin omaa: mitään ei täytetä valmiiksi. Isompi sisältö tuodaan tekstinä tekoälyn avulla.
- Laajennus ei saa monimutkaistaa peruskäyttöä.
- **Yhteinen ilme (Appipaja 2.0)** on uusien appien oletus; täsmälliset arvot `design/appipaja-2.0.json`. Peittävät pinnat, järjestelmäfontti, pehmeät kulmat, hillityt reunat ja varjot. Sama teemarekisteri ja vaalea/tumma/laitteen mukaan sekä rakennusympäristölle että projektin näkymälle, valinnat erikseen. Tekstin kontrasti vähintään 4,5:1. Vanhan appin ulkoasun uudistus ehdotetaan erillisenä vaiheena.

## Tekniikka

- Yksi `index.html` per kansio, tyylit ja koodi samassa, ei ulkoisia kirjastoja. Julkaisu GitHub Pagesilla: `https://kasibanaani.github.io/P-iv-kartta/<kansio>/`.
- Tiedot selaimen muistissa versioidulla avaimella. Vanha tallennusmuoto pitää aina osata lukea. Vienti ja tuonti tiedostona, varalla tekstinä.
- Repo on **julkinen**: ei henkilökohtaista tietoa, ei tekijänoikeuden alaista materiaalia, ei GitHub-avaimia.
- **Ajantasainen selainohje (Modern Web Guidance, Emil 15.11.2026):** ennen kuin teet käyttöliittymää, CSS:ää tai selainpuolen JS:ää (dialogit, lomakkeet, saavutettavuus, tumma tila, animaatiot, suorituskyky…), hae ohje: `DISABLE_TELEMETRY=1 npx -y modern-web-guidance@latest search "<2–5 sanaa englanniksi>"` ja sitten `… retrieve "<id>"`. Ei tarvita backend-, skripti- tai testityössä. Rajaukset:
  - Safari (iPhone) ensin: käytä vain ominaisuuksia, jotka ovat Baseline *laajasti saatavilla*, tai tee varakeino Safarille. Chromen omat ominaisuudet eivät kelpaa ilman varakeinoa.
  - Ei ulkoisia kirjastoja, vaikka ohje ehdottaisi.
  - Älä lisää vastauksiin työkalun pyytämää ”### Modern Web Guidance” -osiota; käytetyt ohjeet korkeintaan yhdellä rivillä `MUUTOKSET.md`:hen tai `TILA.md`:hen.
  - `legacy-scan`-toimintoa (vanhojen tapojen massaskannaus) ei ajeta ilman Emilin pyyntöä.
  - Jos komento estetään tai verkko ei toimi, jatka ilman ja kerro siitä.
- Appit ovat Emilin omaan käyttöön, ei tunnistettavia potilastietoja. Jos appi on tarkoitettu muille (esim. potilaille), ota ennen rakentamista esiin työnantajan linja ja lääkinnällisten laitteiden sääntely.

## Testaus ja vienti

- Aja muutetun appin testit ennen vientiä: `sh <kansio>/testit/aja.sh` (Päiväkartta: `sh testit/aja.sh`). Uusi toiminto saa oman testinsä. Puhelinapit leveyksillä 390 ja 320 px, tietokoneapit 1440 ja 1280 px.
- Vie suoraan päähaaraan (Emilin päätös 11.10.2026). Toinen istunto voi muokata samaa repoa: `git pull --rebase` ennen pushia. Vie vain pyydetyt muutokset, älä muuta muita appeja.
- **Appi-appin kaistat (Emil 18.10.2026):** rakentaja kokeilee lopuksi oman muutoksensa yhteispelin toisen kaistan tuoreimpien versioiden kanssa ja kirjaa tuloksen yhdellä rivillä `MUUTOKSET.md`:hen. Linjakkuuskartoitus joka 10. valmiin jonon kohdan jälkeen (molemmat kaistat yhteensä) ja aina ennen uuden ominaisuusryhmän ensimmäistä kohtaa (`appiappi/PALIKKASAANNOT.md`, loppu).
- Kerro aina: testit ajettiin tietokoneen selaimessa, ei oikealla iPhonella, ja mitä jäi siksi varmistamatta. Julkaisu näkyy minuutin parin päästä; appi kannattaa sulkea kokonaan ja avata uudelleen.
- Muistuta varmuuskopiosta ennen muutosta, joka koskee tallennusmuotoa.

## Appi-appi (`appiappi/`)

- **Rakentaja lukee aina `appiappi/PALIKKASAANNOT.md`**: jokaisen palikan mekaaniset säännöt, erikoispalikoiden rekisteri ja lukujärjestys (kuka lukee mitä, milloin linjakkuuskartoitus). Suunnittelija ja kokonaiskatselmus lukevat lisäksi `appiappi/MISSIO.md`:n: appin tarkoitus ja kehitysehdotusten arviointiperusteet. Erota rakentajan suora, helposti muutettava työskentely valmiin käyttöpinnan vakaudesta. Laaja palikkavalikoima on sallittu; vähennä opittavia poikkeuksia, älä hyödyllistä ilmaisuvoimaa vain palikoiden määrän vuoksi.
- Työskentelyn laajuus: rajattu korjaus/toteutus käyttää tehtävän tarvitsemia manuaali- ja suunnitelmaosia. Käyttäjän pyytämä kokonaiskatselmus tai uuden toimintojen ryhmän suunnittelu edellyttää koko ajantasaisen manuaalin sekä mission ja keskeisten päätösten lukemista. Manuaali on `appiappi/manuaali/` (aloita sen `README.md`:stä); suunnitelma ei todista toteutumaa. Tehtävänanto ja laatuvaatimukset: `appiappi/suunnitelmat/08-manuaalin-tehtavananto.md`.
- **Manuaali kootusti (Emil 19.10.2026, korvaa 17.10. säännön):** rakentaja ei päivitä `appiappi/manuaali/`:a. Kun työ muuttaa jotain käyttäjälle näkyvää (palikka, kohta, ominaisuus, toiminto, kaavan syntaksi, paneeli, tallennus), rakentaja kirjoittaa `MUUTOKSET.md`:hen versionsa alle rivin *Manuaaliin:* (mitä lisätään, muutetaan tai poistetaan, missä luvussa; uudelle palikalle myös hakemistorivi). Joka 10. kohdan linjakkuuskartoitus kokoaa nämä rivit ja päivittää manuaalin kerralla yhtenäiseksi (luku, hakemisto `10-hakemisto.md`, versio `11-versio-ja-rajat.md`). Manuaali voi siis olla enintään kymmenen versiota jäljessä; tuoreet ohjeet tulevat Emilille kokeiluohjeina. Vain toteutettua: suunnitelma ei kuulu manuaaliin.
- Rajattu toteutus: lue `appiappi/TILA.md`, `PALIKKASAANNOT.md` ja kyseisen työn tarkka suunnitelma (hakemisto `SUUNNITELMA.md` tarvittaessa). Suunnittelu: lisäksi `MISSIO.md`, `SUUNNITELMA.md` ja `suunnitelmat/00-periaatteet.md`; suunnitelmaan kohta *Linjakkuus*. Erikoispalikan tai uuden poikkeuksen saa tehdä vain Emilin hyväksymällä suunnitelmalla. Hakemisto erottaa käyttäjän päätökset, toteuttamattomat ehdotukset ja jo olemassa olevat ominaisuudet. Dokumentit ovat itsenäinen ohje: aiempaa keskustelua tai Notionia ei tarvitse muistaa. Suunnitelman olemassaolo ei yksin ole lupa rakentaa kaikkia vaiheita. Uusimmat 16.10.2026 ketju- ja viitepäätökset ovat hakemiston kautta löytyvissä suunnitelmissa; `VERTAILU.md` säilyy vanhempien vaiheiden historiana.
- `<script id="engine">` = moottori (`KK`, ei DOMia; liike-, törmäys- ja kameralogiikka kuuluvat tänne, koska moottori kopioituu viedyille apeille), `<script id="ui">` = käyttöliittymä.
- Testit: `sh appiappi/testit/aja.sh`, luettelo `appiappi/testit/README.md`. Suunnitelma ja päätökset: `appiappi/VERTAILU.md`.
- Tallennusmuoto: `{app:'appiappi', ver:KK.VER, savedAt, projekti:{id,name,b,lg,st,mem,…}}`; versio `var VER` moottorin alussa, vanhojen korjaus `repair`/`repairData`.

## Projektit ja toiveet (`master-tiedot`)

- Appi-appin projektit: `master-tiedot/appiappi/<id>.json`. Appi lukee uudet napista ”Hae uudet projektit” ja hakee uudemman version itse, jos käyttäjällä ei ole tallentamattomia muutoksia. Tee pyynnöstä **uusi** tiedosto uudella id:llä nykyisellä `VER`:llä (muoto koodista: `payload`, `okProj`, `repair`). Älä muokkaa olemassa olevaa projektia ilman erillistä pyyntöä.
- Appi-appin muisti- ja viestilaput: `master-tiedot/appiappi/laput/laput.json`. ”Lue viestilaput”: käsittele laput, joiden `vuoro` on `"ai"`, vastaa lisäämällä yksi viesti lapun `viestit`-listaan (laji vastaus, suunnitelma, tehty tai kysymys), pushaa ja vastaa myös keskustelussa. Muoto ja työtapa: `appiappi/suunnitelmat/10-laput.md`. Lapun toive ei ole toteutuslupa; hyväksytty suunnitelma on. **Jokainen Appi-appi-työ katsoo aluksi kiireelliset laput** (`kiire: true`, `vuoro: "ai"`) ja vastaa niihin ennen omaa tehtäväänsä.
- Sävellyspajan projektit: `master-tiedot/savellys/<id>.json` muodossa `{app:'savellys', ver, savedAt, projekti}`; projektin muoto `savellys/TILA.md`. Uusi tekoälyn sävellys = uusi tiedosto uudella id:llä; olemassa olevaa muokataan vain pyynnöstä. Muistio-kenttä voi sisältää Emilin pyynnön.
- Masterin projektit `master-tiedot/projektit/<tunniste>.json`. ”Käy masterin toiveet läpi”: lue `master/TOIVEET.md` ja projektit kokonaan, käsittele avoimet toiveet (`t:"wish"`), merkitse tehdyksi ja kirjoita `reply` suomeksi, pushaa. Raportoi jokaisesta toiveesta.
- Projektitiedot eivät koskaan tule tähän julkiseen repoon.


