# Projektipöytä

**Versio 1.26** · **15.12.2026** · [Prosessien käyttö ja tallennus](PROSESSIT.md)

## Korttien pohjavärit (1.26)

Muokkaa-tilan **kortin ⋯ → Pohjaväri** antaa kuusi valmisväriä, oman värivalinnan ja oletuksen palautuksen. Sisältöpuolen teksti vaihtuu pohjan vaaleuden mukaan. Kartan JSON Canvas -kenttä `nodes[].color` kulkee paikallisessa varmuuskopiossa ja Holvi-synkassa. Myös Holvin agenttiohje kuvaa värikoodit. Vanhoja karttoja ei tarvitse muuntaa.

## Sidosten ilme ja eleet (1.25)

1. Piirrä Sidosten järvimaisema neljässä värissä. Jätä maisema näkyviin huurteisten pintojen alta ja säilytä valinta laitteella.
2. Anna kalenterille lisää tilaa. Puhelimessa vaihda päivää sivupyyhkäisyllä, säilytä pitkä painallus slotin luontiin. Tietokoneella korosta päivän saraketta ja tapahtumakortteja.
3. Avaa prosessikortti otsikosta, säilytä veto siirtoon. Lisää kahden sormen zoomaus ja pidä kohde sormien välissä. Käytä korteissa yhteistä sulkukahvaa ja ulkopuolelle napautusta.
4. Testaa kapeat ja leveät näytöt. Jätä Inboxin työnkulut ja tietomalli ennalleen.

## Kalenteritapahtuma on tehtäväkerta (1.24)

- **Slotti** on erillinen aikakehys. Lukittu slotti on tasareunainen, läpinäkyvä tausta, ei aktiivinen kortti. Sen otsikko ja pinta eivät avaa tietoja; pieni ⋯-painike avaa **Slotin tiedot / Poista lukitus** -valikon. Kosketusalue on 44 px kosketusnäytöllä. Slotti ei estä kalenterin vieritystä tai tapahtuman vetoa.
- **Kalenteritapahtuma** on tavallinen tehtäväkerta, jolle on asetettu aika. Kalenterin **Kalenteritapahtuma** (puhelimella **Tapahtuma**) luo kevyen tehtävän ilman projektia tai valitsee olemassa olevan tehtäväkerran. Kellotettu tehtävä näkyy peittävänä, reunustettuna omana korttina slotin päällä tai ulkopuolella. Vedä siirtokahvasta ja muuta loppua alakulmasta; avaa kortista tehtävän omat tiedot ja Kalenteriaika. Hyvin lyhyellä tapahtumalla on luettava vähimmäiskorkeus, todellinen aika näkyy kortissa.
- **Kytkentä slottiin.** Suora tapahtuman luonti tai veto lukitun slotin päälle ei liitä sitä slottiin. Aikatauluta → olemassa oleva slotti (lukitut ensin kanvaksessa) tai tehtävän liittäminen slotin tiedoissa tekee varsinaisen slottiviitteen. Veto avoimen slotin korttiin työlistalta säilyttää aiemman liittämistoiminnon. Jo slottiin sidottu kellotettu tehtävä pysyy sidottuna, kun sen aika mahtuu samaan slottiin; ulos siirtäminen tekee siitä itsenäisen tapahtuman. Vapaa kalenteripinta luo edelleen slotin hiirellä tai pitkällä painalluksella ja vedolla, ei tapahtumaa.
- **Alitehtävät ovat samoja tehtäviä.** Avaa esim. Sali, valitse *Alitehtävät → Valitse tehtävälistalta* ja liitä juuri haluttu Penkin tehtäväkerta; tai luo samassa kohdassa Mave ja Jalkaprässi tavallisiksi tehtäviksi. Ei kopiota eikä erillistä tehtävätyyppiä. Lapsella ei ole omaa kellonaikaa tai kalenterikorttia; se näkyy työlistalla ja Tehtävät/Inbox → **Kaikki** -listassa. Toisena päivänä Penkki voi olla itsenäinen tapahtuma. Irrotus säilyttää tunnisteen, kuittauksen ja muut kerrat. Kytkentä seuraa päätehtäväkertaa, kun sitä siirretään.
- **Kuittaus.** Kuittaa liitetyt tehtäväkerrat yksi kerrallaan ja päätehtävä erikseen niiden jälkeen. Valmista päätehtävää ei muuteta avaamatta sitä ensin. Aiemmat pohjan tekstiruksit ja kyselyt säilyvät erillisinä, samoin pakollisten kyselyiden kuittauspolku. Kytkentä vain valitulle kerralle, ei toistosarjalle. Ensimmäisessä toteutuksessa yksi taso (ei lapsen lapsia); ristiriitaiset suhteet, puuttuvat viitteet ja tehtävien aikavälirajat tarkistetaan.

## Auditoinnin jatko (1.23)

- **Paluu kanvakselle.** Kalenterista aukeaa viimeksi käytetty kanvas yhdellä painalluksella. Pikareitti käyttää kartan tunnistetta, on työtila- ja profiilikohtainen ja säilyttää erillisen aloitusvalinnan.
- **Kanvaksen tehtävärivi.** Aikatauluta näyttää saman tehtäväkerran nykyisen slotin ja sopivat olemassa olevat slotit. Lukitut ovat listassa ensin päivineen ja aikoineen. Uuden slotin luonti avataan erikseen. Kuittaus ja pakolliset kyselyt toimivat yhteisen tehtäväkerran kautta.
- **Kortit ja kartta.** Korttilistassa nimeämätön kortti tunnistuu ensimmäisestä sisältörivistä. Kortin suurennus aloittaa sisällöstä ja kaava-asetukset avataan tarvittaessa. Sovita on zoomin vieressä. Suurennus ja korttilistan käyttö säilyttävät kartan paikan.
- **Kalenteri ja valikot.** Slotin avauksessa voi muuttaa päivää, aikaa ja kestoa. Toistuvan slotin omat kentät koskevat yhtä kertaa. Koko sarja avautuu omasta painikkeestaan. Viestit, työtilan vienti, kaavalähteet, kyselypohjat ja demot löytyvät nimetyistä valikoista tai avattavista osioista. Tallennusongelma näkyy kanvaksen yläpalkin alla.
- Kyselyn **Tallenna vastaus** arkistoi vastauksen. Tehtävän **Kuittaa** merkitsee tehtävän tehdyksi. [1.22-käytettävyysauditointi](AUDITOINTI-2026-12-10.md)

## Auditoinnin korjaukset (1.20–1.22)

Työlista: [AUDITOINTI-2026-12-09.md](AUDITOINTI-2026-12-09.md).

- **K01 kaksi välilehteä.** Saman kartan muutokset eri välilehdissä yhdistetään kortin ja kentän tarkkuudella, paikallisessa työtilassa ja Holvin laiteluonnoksessa. Avoin kenttä näyttää toisen välilehden uudemman tekstin heti. Jos sama kenttä ehti muuttua kummassakin, toisen välilehden versio jää kopioksi kortin alle ja ilmoitus kertoo sen.
- **T01 toistosarja.** Sarjaa tai slottia ei voi lyhentää niin, että ajoitettu tehtävä jää ulos: ilmoitus nimeää tehtävän ja vähimmäiskeston. Selaimeen ei kirjoiteta työtilaa, joka ei aukeaisi, vaan palataan viimeksi tallennettuun.
- **T02 palautus.** Vanhan version tallentama liian lyhyt slotti korjataan avattaessa pidentämällä slottia; alkuperäinen tallenne jää avaimeen `….ennen-korjausta`. Jos tallenne ei aukea, Tallenna JSON vie alkuperäisen muuttamattomana tiedostoon `…-pelastus.json` eikä tyhjää työtilaa.
- **H01 varmuuskopio.** Holvi-tilan varmuuskopio sisältää karttojen sisällön (`canvas`), ei pelkkiä polkuja. Sisältö otetaan laiteluonnoksesta tai haetaan Holvista; jos haku epäonnistuu, vientiä ei tehdä ja ilmoitus nimeää kartat. Palautus vie kartat laiteluonnoksiksi kuten ennenkin.
- **K02 Sovita** laskee mittakaavan korteista eikä origosta, ja sovitus saa loitontaa alle 15 %:n, jotta kaukana toisistaan olevat kortit näkyvät. Käsin loitonnus pysähtyy edelleen 15 %:iin (tai sovitukseen).
- **K03 puhelimen Lisää kortti** korttilistassa avaa uuden kortin isona ja kirjoitus alkaa sen Sisältöön.
- **K06 kortin koko:** Sijainti ja koko -lomakkeen pienin koko on sama kuin vedossa (136 × 90). Vanha pienempi kortti säilyttää kokonsa, jos sitä ei muuteta.
- **K08:** suurennuksen ”Irrota kortti” on nyt ”Poista kortti”. Kehyksessä olevalla kortilla on lisäksi ”Irrota kehyksestä”, joka säilyttää kortin ja nuolet.
- **K09:** nuolen kohdevalikossa ei ole lähtökorttia; yhden kortin kartalla kerrotaan, että nuoli tarvitsee toisen kortin.
- **K04:** kyselykortin lähettämätön luonnos säilyy rajauskohtaisesti. Historiarajauksen tai tehtävän alikyselyn vaihto aloittaa oman luonnoksen, ja paluu palauttaa alkuperäisen. Mitään ei arkistoida vahingossa uuteen kontekstiin.
- **K05:** kyselyn poistovahvistus listaa kartat, joiden kyselykortit käyttävät kyselyä (korttimäärineen), ja kertoo, että niiden kortit ja kaavat lakkaavat toimimasta. Holvin kartat, joita tämä selain ei ole avannut, nimetään tarkistamattomiksi. Vastausten säilyminen Arkistossa ja Mittareissa kerrotaan erikseen. Käytössä olevan kyselyn painike on ”Poista silti”.
- **K10:** puuttuva kyselylähde kulkee kaavaytimen läpi omana virheenään, ja kortti nimeää puuttuvan kyselyn. ”Tarkista kaavan kirjoitusasu” jää vain kirjoitusvirheille. Kaikin kaavaydintä tai Kyselyjen moottoria ei muutettu.
- **K07:** linkki karttaan, jota työtilassa ei ole, avaa Prosessit-luettelon ja ilmoituksen työtilan nimen kanssa; osoitteesta poistuu kartan tunnus. Holvissa päätös tehdään vasta ensimmäisen synkan jälkeen, ja yhteysvirhe kerrotaan erikseen. Poistettu aloituskanvas ei ilmoita.
- **Avoin kanvas ja Holvi (Emil 9.12.2026: ”päivitä itsestään, jos ei muokkausta”).** Avoin kartta tarkistaa Holvin 30 s välein ja appiin palatessa. Ilman kesken olevaa muokkausta se päivittyy hiljaa näkymä ja auki oleva kortti säilyttäen. Muokkauksen aikana tulee ilmoitus, ja muokkauksen päätyttyä Holvin versio yhdistetään laitteen muutoksiin ennen tallennusta. Sama yhdistäminen korvaa aiemman SHA-ristiriidan, kun yhteinen versio tunnetaan; muuten ristiriitanäkymä toimii kuten ennen.

## Holvi-haku ja pinnit

- Muistiinpanojen alussa näkyvät Pinnatut ja Holvi-haku. Hae otsikolla, kuvauksella, tagilla tai polulla. Osuma ja pinni avaavat koko muistiinpanon. Nasta kiinnittää yleiseen listaan. Avatussa muistiinpanossa Pinnin kohde voi olla myös projekti.
- Emil ja agentti käyttävät yhtä Holvin pinnauslistaa. Poisto koskee yhtä pinniä. Vajaa hakemisto tarjoaa erillisen nimi- ja polkuhaun. Holvin käyttö- ja agenttiohje on `ohjeet/projektipoyta-holvi.md`.

## Prosessikanvakset

- **Prosessit.** Yhteinen koko näytön kanvas itsenäisille ja vanhoille projektikartoille. Kartan voi nimetä ja liittää projektiin ja tehtävään. Samasta kohteesta aukeaa useita karttoja omilla tunnisteillaan.
- **Kortit ja tallennus.** Kanvaksen sekä korttien otsikot mahtuvat yhdelle riville. Kortin otsikossa on suora Tyyppi-valikko ja kortin ⋯:ssa rinnakkaiset käyttötilat. Tekstikenttä täyttää kortin, nuolen lähdössä on piste ja koonmuutos on merkitty pyöristetyllä kulmaviivalla. Sisältö ja Tarkoitus vaihtuvat kortissa sekä suurennuksessa. `@` ehdottaa pysyvää korttiviitettä. Holvi-symbolista avautuvat erilliset synkka ja haku, aika sekä ristiriidan palautuskeinot.
- **Kehykset ja tyypit.** Vedä kortti kehyksen tai sopivan tekstikortin päälle, odota korostusta ja vapauta. Tekstistä voi tulla kehyksen johdanto samalla tunnisteella. Kaavallinen tai lukittu kohde pysyy suojattuna. Blokkeja voi järjestää vetämällä sijoitusmerkkiin, nuolinäppäimillä tai valikosta. Kehyksen poisto palauttaa lapset kanvakselle. Yhden tason sisäkkäisyys tallentuu JSON Canvasiin.
- **Mittaridemo.** Kysely tallentaa nykyiseen vastaushistoriaan. Kytketyt kaavat, kaaviot, taulukko ja tavoitesäädin päivittyvät kartalla. Holvi-arvoja voi lukea valituista muistiinpanoista ja Sivujen vakiotiedostosta.
- **Kanvas etusivuna.** Aloitusnäkymän voi valita selaimelle ja profiilille. Kanvaksen pysyvä osoite toimii myös nimen vaihtuessa. Kanvaksen tehtävät ja projektikortit avaavat tavalliset näkymät. Tehtäväkortin kuittaus ja edistyminen käyttävät työtilan tehtäväkertoja.
- **Kaavat ja kyselyt.** Kanvas käyttää Kaikin kaavaytimestä koottua moduulia sekä rajattuja Holvi- ja työtilalähteitä. Tekstissä `3 + 7` antaa 10. Luvut-kortista voi valita pysyvän summaviitteen. Sama kysely ja vastausarkisto toimivat tavallisessa lomakkeessa ja kanvaksella. Vastaus voi kuulua yksittäiselle kanvakselle. Vanha yleishistoria säilyy.

## Käytössä

- **Lukittu slotti kalenteripohjana.** Katso 1.24:n tapahtuma- ja slottierottelu yllä. Kellottomat, slottiin liitetyt tehtävät näkyvät edelleen mahdollisuuksien mukaan slotin listassa ja aina slotin tiedoissa. Tehtäväkerran Slotti-osiosta voi asettaa tai tyhjentää suhteelliset kellonajat.

- **Puhelimen päiväkalenteri.** Yläpalkki käyttää näytön turva-aluetta ja yhtenäistä taustaa. Päivämäärä näkyy kalenterin yläpalkissa ja Kanvas (tai Prosessit), Tehtävät, Rajaa, Tapahtuma ja Slotti ovat alareunassa. Viestit löytyvät päävalikosta. Suodattimet avautuvat napin yläpuolelle.
- Kosketuksella tyhjään kalenteriin luodaan slotti pitämällä sormea noin kolmannessekunnin paikallaan. Vedä alas määrittääksesi keston ja nosta sormi tallentaaksesi. Sivuttaissiirto peruu luonnin. Tavallinen napautus ja kalenterin vieritys säilyttävät tyhjän ajan. Suuren slotin poistopainikkeen kosketusalue on 44 × 44 px. Pienen tai päällekkäisen slotin poistaminen löytyy slotin ikkunan alareunasta.

- **Automaattinen Holvi-synkka.** Valmis muutos käynnistää synkan lyhyen koontiviiveen jälkeen. Tekstimuutos odottaa muokkausikkunasta poistumista. Viestin Lähetä tai Vastaa käynnistää heti koko työtilan synkan. Näkyvissä oleva appi tarkistaa Holvin haaran version noin 30 sekunnin välein ja hakee sisällön version muuttuessa. Piilotetun sivun tarkistukset pysähtyvät. Paluu appiin ja verkkoyhteyden palautuminen käynnistävät tarkistuksen.
- Synkka ei piirrä näkymää uudelleen pelkästä versiotarkistuksesta. Laitteella odottavat muutokset säilyvät verkon katketessa. Eri tietueiden rinnakkaiset muutokset yhdistetään. Saman tietueen ristiriita jätetään käyttäjän ratkaistavaksi Synkkaa nyt -toiminnossa.

- **Automaattitallennus.** Yksittäisen slotin, slottipohjan ja olemassa olevan toistosarjan muokkaus tallentuu selaimeen ilman tallennuspainiketta. Nimi ja kuvaus tallentuvat kirjoitettaessa, päivämäärät ja luvut kentän muokkauksen valmistuessa. Ikkunan voi sulkea ulkopuolelta napauttamalla. Holviin muutokset siirtyvät synkassa.

- Kalenterissa **slotit** ovat aikakehyksiä ja **tapahtumat** aikaan asetettuja tehtäväkertoja. Tietokoneella ja iPadilla aukeaa viikkonäkymä, puhelimen pystyasennossa päivä. Tyhjään kalenteriin voi luoda slotin hiirellä raahaamalla tai pitämällä sormea hetken pohjassa ja venyttämällä aikaa. Avoimen slotin napautus avaa sen asetukset; lukitun slotin tiedot avataan ⋯-valikosta.
- Slotilla voi olla oma nimi ja kuvaus tai **slottipohja**, jonka tarkoitusta ja oletuskestoa muokataan työlistan Slotit-välilehdessä. Pohjan voi raahata kalenteriin. Toisto voi olla päivittäin, viikoittain tai kuukausittain valittavalla välillä ja loppupäivällä. Tallennettu kerta voidaan siirtää, venyttää tai jättää väliin. Sarjan muutos säilyttää aiemmat ajat sekä yksittäisten kertojen poikkeukset. Jos avoimien tehtävien arvioitu kesto ylittää slotin pituuden, slotti näyttää huomion.
- Työpöydän vasen alapaneeli näyttää **Viestit tekoälylle**. Inbox löytyy päävalikosta ja työlistan painikkeesta. Slotista voi lähettää kertaluonteisen tai pysyvän ohjeen. Holviin kirjoitettu agenttivastaus näkyy synkassa. Olemassa olevaa tehtäväkertaa voi ehdottaa slottiin ja käyttäjä voi hyväksyä tai hylätä ehdotuksen. Agentti avaa työtilan ulkopuolelta Holvi-yhteydellä.
- Tehtäväpohjan kuvaus, sopivat tilanteet, poissuljetut tilanteet ja materiaalilinkit ovat muokattavissa. Päävalikon pluspainikkeesta saa luotua yksittäisen tehtävän suoraan Inboxiin. Tehtäväkerran toteutuspäivää voi korjata myös kuittauksen jälkeen. Varaustoiston voi ankkuroida toteutuspäivään.
- Kyselyrakentaja ja aiemmat kyselyt toimivat. Holvi-tila lukee lisäksi mittaripohjat kansiosta `data/projektipoyta/mittarit/` JSONina tai Sivut-solujen Markdownina. Pakollisen mittarin voi avata kuittauksesta ja tehtävän valmistumisen vahvistaa tallennetun mittarin jälkeen. **Kyselyt ja mittarit → Mittarit** näyttää tulokset ajassa ja suodattaa projektin, mittarin ja tehtäväpohjan mukaan.
- Työtilat käyttävät omia selaintallenteitaan. Holvi synkkaa `data/projektipoyta.json`:iin ja päivittää projektien, tehtävien, slottien ja mittarien Markdown-näkymät samassa Git-commitissa. Havainnot ovat kuukausittain kansiossa `sivudata/`. Holvin käyttöohje on `ohjeet/projektipoyta-holvi.md` vault123-repossa. Ristiriitakopio säilyy `data/projektipoyta-ristiriita-*.json`:ssa, kun käyttäjä ottaa käyttöön Holvin version.

## Tallennus ja yhteensopivuus

- V1-työtilan `processes[]` sisältää itsenäisten karttojen tunnukset ja polut sekä paikalliset kartat ja tuodut ehdotukset. Holvissa kartat ja ehdotukset ovat erillisissä tiedostoissa. Kortin kentät käyttävät versioitua JSON Canvas -lisäkenttää. Vanhojen projektikarttojen polut toimivat edelleen.

- Tehtäväkerran valinnaiset `slotStart` ja `slotEnd` ovat minuutteja slotin alusta. Ne kulkevat mukana, kun koko slottia siirretään. Slottia voi lyhentää, kun kaikki kellonajat mahtuvat uuteen kestoon. Inboxiin palautus poistaa kellonajat.

- Tehtäväkerran valinnaiset `calendarDay`, `calendarStart` ja `calendarEnd` kuvaavat slotitonta kalenteriaikaa (päivä ja minuutit vuorokauden alusta; loppu voi puuttua). `parentTaskId` viittaa saman `tasks[]`-rekisterin päätehtäväkertaan. Lapsen oma `sessionId` on tyhjä eikä sillä ole omaa kellonaikaa. Slotiton, slottiin liitetty ja lapsena oleva sijoitus eivät voi olla yhtä aikaa voimassa. Päätehtävän siirto säilyttää lapsen viitteen; sen kalenteripäivä seuraa päätehtävää, myös aikavälisääntöjen tarkistuksissa. Kuittaus, kyselyvastaukset ja ID pysyvät omalla tehtäväkerralla. Holvin JSON ja tehtävien Markdown-projektiot vievät samat kentät; erillistä tapahtumarekisteriä ei ole. Vanhat tallenteet toimivat ilman uusia kenttiä. Ota JSON-varmuuskopio ennen päivitystä ja sulje vanhat 1.23-välilehdet: vanha käyttöliittymä ei tulkitse uusia sijoituskenttiä.
- Varmuuskopio on yhä v1. Aiemmat projektit, tehtäväpohjat, säännöt, kuittaukset, slotit, ketjut ja kyselyvastaukset luetaan. Kyselyvastauksen valinnainen `processId` erottaa kanvaksen vastaukset. Vanhat vastaukset ovat edelleen yleishistoriassa. Vanha nimi `Työskentelyistunto` muuttuu nimettömäksi slotiksi vanhaa tallennetta avattaessa.
- Lisäkentät ovat `slotTemplates`, `slotSeries`, `messages`, `sessions[].slotTemplateId`, `description`, `seriesId`, `seriesDay` ja `slotOverrides`. Tehtäväpohjalla on `contexts`, `avoidContexts` ja `materials`, tehtävällä `workFinishedOn`, säännöllä `cadenceAnchor`, kyselyllä `vaultSource` sekä vastauksella valinnainen `templateId`. `sessions` säilyttää vanhan nimen tiedostossa tunnusten yhteensopivuuden vuoksi.

## Testit

- 1.26 · 237 perustarkistusta sekä prosessit.cjs ja huurre.cjs Chromium 156:lla. Värit testattu 320, 390, 1280 ja 1440 px, myös tummalla ja vaalealla teemalla. Holvin testirajapinnassa oman värin tallennus, säilyminen tekstimuokkauksessa ja Holvissa vaihdetun värin näyttäminen. Modern Web Guidance · color.

- 1.25 · 235 perustarkistusta. Chromium 156 läpäisi kalenteritapahtumat ja prosessit sekä uuden huurre.cjs-testin (320, 390, 1280 ja 1440 px). Testissä tarkistetaan taustan ja tuntikoon muistaminen, otsikosta avaus ja sulkeminen sekä puhelimessa päivän pyyhkäisy ja nipistys.


- 1.24 · 235 Node.js-tarkistusta. Uusi `kalenteritapahtumat.cjs` Chromium 151:llä ja WebKit 26.5:llä (320, 390, 820, 1280 ja 1440 px; normaalin Pages-osoitteen eristetty synteettinen työtila). Päivä- ja viikkokalenteri, lukitun taustan läpipainallus ja vieritys, ⋯-valikko hiirellä/näppäimistöllä/kosketuksella, tapahtuman luonti, veto ja venytys (Chromiumin kosketussimulaatio, WebKitissä kosketusnapautukset ja aikakentät), slotin vanha linkki, Salin ja Penkin erilliset toistokerrat, irrotus ja kuittaukset, uudelleenlataus. Molemmissa selaimissa Holvin testirajapinnan tuonti ja synkka. Aiemmat `prosessit.cjs` ja `jatko.cjs` Chromiumilla ja WebKitillä sekä `auditointi.cjs` (14 kulkua) Chromiumilla vihreinä. Modern Web Guidance luettu valikoista ja raahauksesta.

- 1.23 · 220 Node.js-tarkistusta, aiemman auditoinnin 14 regressiopolkua Chromiumilla sekä `prosessit.cjs` ja `jatko.cjs` Chromiumilla ja WebKitillä. Hyväksyntäkokeet käyttävät Pagesin normaalia osoitetta eristetyllä testiaineistolla. Puhelinkoot 320 ja 390 px, kosketusnäkymä 820 px sekä tietokonekoot 1280 ja 1440 px. Chromiumilla testattu myös pitkä painallus, veto, sivuttaisperuutus ja vieritys. Holvin muistiinpanot tarkistettu Chromiumilla testirajapintaa vasten. Modern Web Guidance luettu kosketuskohteista, näkymäkoista ja lomakkeista.

- 1.22: 220 Node.js-tarkistusta, `prosessit.cjs` ja `auditointi.cjs` (14 kulkua) Chromiumilla. WebKit-ajo ja `holvi-muistiinpanot.py` (Pythonin Playwright puuttui) jäivät tekemättä. Modern Web Guidance luettu lomakkeiden rajoitteista.
- 1.21: 220 Node.js-tarkistusta, `prosessit.cjs` ja `auditointi.cjs` Chromiumilla (K02 kolmella sijoittelulla, K03 320 ja 390 px kosketuksella). WebKit-ajo jäi tekemättä.
- 1.20: 220 Node.js-tarkistusta, `testit/prosessit.cjs` Chromiumilla ja uusi `testit/auditointi.cjs` (auditoinnin korjaukset, synteettinen data). WebKit ei ollut tässä ympäristössä asennettuna, joten WebKit-ajo jäi tekemättä.

- 1.19: 220 Node.js-tarkistusta. Selainajo tarkistaa haun, muistiinpanon lataamisen vasta avattaessa, näkyvyyden, agentin pinnin synkassa, rinnakkaisen tallennuksen sekä projektipinnin poiston synteettisellä Holvilla. Chromium 320, 390, 1280 ja 1440 px. WebKit 320, 390 ja 1440 px. Modern Web Guidance luettu haun saavutettavuudesta.

- 1.18: 220 Node.js-tarkistusta sekä Chromium- ja WebKit-ajot. Tyhjän ja täytetyn kortin ulkoasua verrattiin tummassa työtilassa. Selaintesteissä tarkistettiin 136 px:n kortti, suora tyyppivalikko ja sen suoja, tilavalitsin, liitäntäpiste, koonmuutos, turvallinen upotus, sijoitusmerkki, kehyslukitus ja tallennus. Modern Web Guidance luettu kosketuskohteista ja raahattavasta järjestyksestä.

- 1.17: 218 Node.js-tarkistusta sekä Chromium- ja WebKit-ajot. Keinotekoinen Kuormituspisteet-paneeli kattaa erilliset nimetyt säätimet, reaktiivisen kaavan, raahauksen ja valikosta sijoittamisen, asettelun kavennuksessa, tyypinvaihdon suojan, kehyslukituksen sekä irrotuksen ja poiston. Holvin testirajapinta kattaa synkka- ja hakusuunnan, virheet sekä ristiriidan ja luonnoksen viennin. Modern Web Guidance luettu valikoista ja ulkoklikkauksella suljettavasta dialogista.

- 1.16: 211 Node.js-tarkistusta, joista yhdeksän vertaa tulosta suoraan Kaikin moottoriin. Kaikin seitsemän kaava-, muuttuja- ja havaintotestitiedostoa ajettiin. Selaintestit kattavat tehtäväkerran yhteisen tilan, summan 24, prosessien kyselyeristyksen, kaavion päivityksen ja aloitusvalinnan. Modern Web Guidance luettu korttien toteutuksesta.

- 1.15: 198 Node.js-tarkistusta ja selainajot Chromium 156:lla sekä WebKit 27.2:lla. Keinotekoinen Suunta–Tarve-kartta kattoi ehdotuksen näppäimistöllä ja hiirellä, nimen vaihdon, viitteiden suunnat, ruudun ulkopuolelle siirtymisen, Sisällön ja Tarkoituksen muokkauksen, vanhojen kysymysten yhdistämisen sekä lukitukset. JSON Canvas tarkistettiin Holvin testirajapinnassa. Vanha prosessinuoli, kaavatulos ja muut metatiedot säilyivät. Modern Web Guidance luettu näppäimistökäytöstä ja tekstikentän ehdotuksista.

- 1.14: 194 Node.js-tarkistusta. Chromium 156 ja WebKit 27.2 testasivat 1280 ja 1440 px näkymät, projektin ja tehtävän useat kartat, nimeämisen, linkin irrottamisen, vanhan kartan, klikkausmuokkauksen, suurennuksen, läpiklikkauksen eston, zoomauksen, panoroinnin, siirron, venytyksen, apuviivat, nimettömät nuolet, viitteet ja kortin tilat. Kysely, vastaushistoria, kaavat ja esityskortit testattiin keinotekoisella datalla. Holvin testirajapinnassa tarkistettiin muistiinpanohaku, vakiot, havaintohistoria, automaattisynkka, verkkovirhe ja ristiriita. Leveydet 320, 390 ja 820 px tarkistettiin molemmissa selaimissa, kosketusraahaus Chromiumilla. Modern Web Guidance luettu dialogeista ja osoittimen kaappauksesta.

- 1.13-kokeilu: 185 Node.js-tarkistusta. Chromium 156 ja WebKit 27.2 ajoivat paikallisen demon, kortin siirron ja tietojen avauksen, itsenäisen kartan, projektin linkityksen ja vanhan kartan. Holvin kaksoisolennossa ajettiin työtilan synkka, luonnoksen siirto ja rinnakkainen agenttiehdotus, kartan uudelleenavaus, SHA-ristiriita ja vanha muistiinpanoviite. 320, 390 ja 820 px tarkistettiin molemmissa selaimissa, kosketusraahaus Chromiumissa ja napautukset myös WebKitissä. Modern Web Guidance luettu dialogeista ja raahauksesta.

- 1.12: 177 Node.js-tarkistusta. Chromium ja WebKit 26.5 leveyksillä 320, 390, 820, 1280 ja 1440 px. Tarkistettu lukitus ja avaus, kolmen ajan esitystavat, tehtävän raahaus ja keston veto, kellonaikojen muokkaus ja säilyminen sivun latauksessa. Chromiumilla kosketussimulaatio 320, 390 ja 820 px. Modern Web Guidance luettu raahauksesta.

- 1.11: Node.js 169 tarkistusta. Chromiumissa ja WebKitissä Holvin testirajapinnalla tarkistettiin tekstin tuonti, korttien siirto ja venytys, nuolen veto ja muokkaus, yhden muistiinpanon avaus, kartan uudelleenavaus ja rinnakkaisen muokkauksen suojaus. Paikallinen kanvas ja näppäimistökäyttö tarkistettiin 320, 390, 820, 1280 ja 1440 px leveydellä. Kortin siirto iPadin kosketussimulaatiossa tarkistettiin Chromiumilla. Modern Web Guidance luettu raahauksesta ja dialogeista.

- 1.10: Node.js 154 tarkistusta. Chromiumin puhelinkosketussimulaatio 320, 390 ja 430 px sekä hiiri 820, 1280 ja 1440 px. Testattu napautus, pitkä painallus, keston veto, sivuttaisperuutus, vieritys, poisto, suodatinvalikko ja simuloitu näytön turva-alue. WebKit 26.5: samat leveydet, napautukset ja hiirellä suoritetut eleet puhelinkoossa. Modern Web Guidance luettu kosketuskohteista ja asettelusta.

- 1.9: Node.js 150 tarkistusta. Chromium ja valettu GitHub. Testattu slotin luonti ja venytys, tekstimuutoksen synkka ikkunasta poistuttaessa, viestin välitön synkka, paluu näkyviin, verkkokatkosta toipuminen ja samanaikaiset muutokset. Modern Web Guidance luettu näkyvyydestä ja taustatyön tauottamisesta.

- 1.8.1: Node.js 145 tarkistusta sekä Chromium hiirellä ja puhelimen kosketussimulaatiolla. Testattu kenttien automaattinen tallentuminen, virheellisen keston korjaus, yhden kerran ja sarjan muokkaus ja ikkunan ulkopuolelta sulkeminen. Modern Web Guidance luettu lomakevalidoinnista ja dialogeista.
- 1.8: Node.js 142 tarkistusta. Mukana vanha tallennus, sarjan poikkeus, kuukausirytmi, Holvi-mittarin tuonti ja ehdotuksen hyväksyntä.
- Chromium 1440, 1280, 1024, 820, 390 ja 320 px. Testattu hiirellä ja kosketussimulaatiolla, mukaan lukien puhelimen normaali vieritys.
- Chromium ja valettu GitHub. Testattu ulkoinen mittaritiedosto, pakollinen kuittaus, kuvaajat, Holvi-merkinnän päivittyminen, kaksisuuntainen viestiketju ja kirjoituksen turvallinen uusinta haaran vaihtuessa.
- Modern Web Guidance haettu ja luettu raahauksesta ja responsiivisuudesta.

## Löydökset

- **9.12.2026 · Astra-auditointi (1.19):** [Löydökset ja rakentajan työlista](AUDITOINTI-2026-12-09.md). Kymmenen kanvaasin bugikorttia sekä Holvi-viennin ja kalenterin löydökset. Kanvaasi on kehityksen ykkönen, kalenteri toinen. 1.20 korjasi K01, T01, T02 ja H01, 1.21 K02, K03, K06, K08 ja K09, 1.22 K04, K05, K07 ja K10 sekä Holvi-synkan avoimen rajauksen. Kaikki auditoinnin kortit on käsitelty; käytettävyys- ja rajaussuunnitelma jäi auditoinnissa kesken.

## Ei tarkistettu

- 1.26 · Oikea iPhone/iPad, Safari, WebKit ja käyttäjän Holvi.

- 1.25 · Oikea iPhone, Safari, WebKit ja oikea Holvi. Modern Web Guidance -paketin ajo estyi automaattisessa tarkistuksessa.


- 1.24 · Fyysiset iPhone/iPad ja oikea iOS Safari, kaksi fyysistä laitetta ja käyttäjän todellinen Holvi. Selainkokeet eivät käytä Emilin oikeita tapahtumia.

- 1.23 · Fyysinen iPhone ja iPad, iOS Safarin näppäimistö sekä synkka käyttäjän Holviin ja kahden fyysisen laitteen välillä.
- 1.20: WebKit-ajo, fyysiset laitteet sekä kahden välilehden yhdistäminen oikealla Holvi-synkalla (testattu paikallisessa työtilassa ja Holvin varmuuskopiossa testirajapinnalla).
- 1.19: fyysiset iPhone ja iPad sekä pinnaaminen käyttäjän oikeassa Holvissa.

- Oikea iPhone/iPad ja Safari, käyttäjän Holvi sekä uuden kyselyvastauksen synkka kahden oikean laitteen välillä. Holvi-testeissä käytetään keinotekoista dataa ja testirajapintaa. Taulukkosolut, upotukset ja kirjoittavat kaavasäätimet jäävät Kaikkiin.

## Seuraava askel

- 1.26 · Tarkista iPhonella oman sävyn valinta ja saman värin näkyminen toisella laitteella synkan jälkeen.

- 1.25 · Kokeile iPhonella pitkän painalluksen ja päivän pyyhkäisyn eroa sekä kahden sormen zoomausta isolla kartalla. Rajaa → Tuntirivit säätää kalenterin tiheyttä. Asetukset → Taustakuva vaihtaa maiseman värityksen. Molemmat muistetaan selaimessa.


- 1.24: Ota varmuuskopio, sulje vanhat välilehdet ja kokeile tavallisessa appissa iPhonella/iPadilla tapahtumaa lukitun slotin päällä sekä saman toistuvan tehtävän eri kertojen liittämistä ja kuittaamista. Uuden kertatehtävän toisto käyttää jatkossakin nykyistä tehtäväpohja-/toistomallia; ei automaattista lapsisuhteen kopiointia sarjalle.

- Kokeile oikealla iPadilla ja iPhonella: kaksi välilehteä samassa kartassa, kartan muokkaus toisella laitteella kun kartta on auki toisessa, puhelimen Lisää kortti ja Holvi-varmuuskopion palautus.
- Käyttökokeilu iPhonella ja iPadilla. Projektipöydän asetuksista saa JSON-varmuuskopion ja Holvi-kartasta erillisen JSON Canvas -kopion.
- Luovutusdemon ensikokeilu iPadilla. Ota varsinaisesta työtilasta JSON-varmuuskopio ennen Holvi-kokeilua omalla tilillä.

## Avoimet kysymykset

- 1.26 · Pohjaväreistä ei jäänyt avoimia päätöksiä.

- 1.25 · Tuntuuko tiivis tuntirivi lyhyillä tapahtumilla riittävän väljältä?


- Mahdollinen agenttien ajastus ja mallien valinta.
- Ketjun avoimien ja aiemmin tehtyjen tehtävien näyttötapa.

## Emilin kommentit
