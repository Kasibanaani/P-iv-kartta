# Projektipöydän suunnitelma

Katso julkaistun version toiminnot ja testit tiedostosta [TILA.md](TILA.md).

## Avoin idea: käyttäjien viestiketjut

Käyttäjällä olisi oma viestilaatikko sekä mahdollisuus aloittaa keskustelu yhden tai useamman työntekijän kanssa. Ketjun voisi linkittää projektiin, rupeamaan tai yksittäiseen tehtäväkertaan. Tehtäväkertaan linkitetty viesti näkyisi juuri kyseisen rupeaman tehtävässä. Saman tehtäväpohjan muut tehtäväkerrat säilyisivät itsenäisinä.

- Avausviesti ja vastaukset muodostaisivat saman ketjun. Vastata voisi suoraan tehtävän tai rupeaman yhteydessä sekä omasta viestilaatikosta. Ketjuun kutsuttu henkilö voisi vastata viestiin myös vieraan rupeaman yhteydessä.
- Viestikuvake näyttäisi lukemattomat viestit ja vastaukset. Rupeamaan liittyvä ilmoitus siirtäisi kalenterin oikeaan päivään ja aikaan sekä avaisi rupeaman ja kyseisen ketjun. Tehtäväkertaan liittyvä ilmoitus avaisi lisäksi oikean tehtävän. Ajastamaton rupeama avautuisi suoraan rupeaman ikkunaan.
- Viestilaatikko kokoaisi suorat viestit ja kohteisiin linkitetyt ketjut samaan paikkaan. Ketjuja voisi selata ja niihin voisi vastata sieltä.
- Avoimia päätöksiä ovat viestilaatikon paikka (oma paneeli tai päälle avautuva ikkuna), keskustelujen näkyvyys eri rooleille, ilmoitusten lukukuittaus sekä ketjun käyttäytyminen, kun kohde siirretään tai poistetaan.
- Käyttäjien väliseen toimintaan tarvitaan jaettu tallennus, tunnistettavat käyttäjät ja käyttöoikeudet. Nykyiset selaimeen tallentuvat paikalliset profiilit tarjoavat pohjan käyttöliittymän kokeilemiseen.

Tila 30.11.2026: kirjattu ideaksi. Toteutus avoin.

## Kyselyt ja mittarit – toteutettu 1.5 (1.12.2026)

Päätökset: kysely liitetään tehtäväpohjaan alitehtävänä (pakollinen tai vapaaehtoinen), vastaus arkistoituu OK:lla tuloksineen, aikaleima on rupeaman alku, kohde on projekti ja muuttujat ovat tulokset. Nimet: **Rupeama** (ent. työskentelyistunto), **Ketju** (rupeamat, jotka jakavat tehtävälistan).

Erot Kyselyt-appiin (moottori ja kaavakieli ovat samat):

- Projektipöydän täyttö näyttää kaikki osiot yhdessä ikkunassa; Kyselyt-apissa on vaiheittainen näkymä, teemat, PDF ja lukittu täyttö.
- Projektipöytä tallentaa kaikki tulokset mittareihin; Kyselyt-apin ”Sisällytä JSON-vientiin” (`include`) ei vaikuta.
- Projektipöytä ottaa kyselyn myös liitettynä tekstinä; Kyselyt-appi tuo tiedoston. Kyselyt-apin teemakentät säilyvät viennissä, mutta Projektipöytä ei käytä niitä.
- Tuloksella voi olla oma muuttujanimi (`variable`) havaintoriviä varten. Kyselyt-appi ohittaa kentän.

## Jatkokehitys: slotit, tehtävärekisteri ja tekoälyn palautesilmukka (3.12.2026)

**Tila 3.12.2026: slotit, mittarit ja tekoälyn viestit toteutettu versioon 1.8.** Rakennetaan Projektipöydän nykyisten projektien, tehtäväpohjien, rupeamien, kyselyiden ja Holvi-tilan päälle. Tavoite on, että Emil voi suunnitella ajankäyttönsä viikkokalenterissa ja palata valmiiksi valmisteltuun tekemiseen aloittamatta joka kerta tyhjästä. Google-kalenteria ei tarvita tähän eikä samaa tietoa viedä sinne oletuksena.

### 1. Rupeamasta slotiksi

- Käyttöliittymässä rupeama kehittyy **slotiksi**: nimetty aika ja käyttötarkoitus, esimerkiksi DKT-materiaalit, aktiivinen vapaa-aika tai palautuminen. Slotti voi olla myös tyhjä; lepoa varten varattu aika ei ole vajaa suunnitelma. Viikkokalenterissa slotit ovat huurteisen lasin oloisia, selvärajaisia ikkunoita, joiden nimi ja raahaus- sekä venytyskohdat erottuvat.
- Voit piirtää kertaluonteisen slotin kalenteriin, lisätä tai raahata vakioslotin pohjasta tai luoda oman pohjan. Pohjaan voi tallentaa tarkoituksen, oletuskeston, tehtävälistan tai säännöt, joiden perusteella sisältö valmistellaan. Slotilla voi olla useita yksittäisiä tehtäviä.
- Toistuvuuden asetus on kevyt perusnäkymässä, mutta tukee pitkääkin sarjaa. Viikkokalenterissa voit siirtää, venyttää tai jättää väliin vain yhden viikon slotin muuttamatta muita kertoja. Sarjan muokkauksessa erotetaan **vain tämä kerta** ja **sarjan muutos**. Poikkeusten pitää säilyä myös oletuksia vaihdettaessa; tarkempi sarjamuokkauksen käyttöliittymä ratkaistaan toteutuksessa.
- Tehtävät linkittyvät slotin pysyvään tunnisteeseen, eivät kellonaikaan. Siirto säilyttää tehtävät ja kuittaukset. Jos 45 minuutin slotti lyhenee 20 minuuttiin, appi näyttää ylityksen, mutta ei pudota mitään. Vain sovitulla ohjeella tekoäly ehdottaa tai tekee sisällön uudelleenmitoituksen. Siirretty avoin tehtävä palaa työlistalle tai toiseen hyväksyttyyn slottiin; sitä ei poisteta. Yhden kerran muutos ei muuta slotin pohjaa.

### 2. Yhteinen tehtäväkieli Holviin

- Pidetään yksi rakenteinen tehtävärekisteri Projektipöydän nykyisen mallin pohjalta. Tehtäväksi tarkoitettu asia tunnistetaan rekisteristä, ei vapaasta tekstistä päätellen. Holvin muistiinpanot voivat linkittää tehtävään tai tehtäväpohjaan pysyvällä tunnisteella; tehtävä puolestaan linkittää tarvittaviin muistiinpanoihin. Ei rinnakkaista käsin ylläpidettävää tehtävälistaa.
- **Tehtäväpohja** kuvaa vakiotehtävää: tarkoitus, oletuskesto ja -tärkeys, toistoväli tai kalenterisääntö, sopivat ja poissuljetut kontekstit, materiaalilinkit sekä mahdollinen mittari. Esimerkiksi palautumisslottiin ei valita rästitöitä, vaikka niillä olisi korkea tärkeys. **Tehtäväkerta** kuvaa yksittäistä tekoa: otsikko tai pohjaviite, tila, ajantasainen kesto ja tärkeys, mahdollinen määräaika, slottiviite ja toteuma. Myös kertatehtävä ilman pohjaa on mahdollinen. Emil ja luvan saanut agentti käyttävät samaa rekisteriä.
- Tehtävien valintaan avataan ensin vain tiivis näkymä avoimista tehtävistä ja niiden kestosta, tärkeydestä, erääntymisestä ja sopivuudesta slottiin. Linkitetty sisältö ja relevantit mittaustulokset avataan vasta tarvittaville ehdokkaille. Mahdollinen erillinen hakuindeksi on johdettu rekisteristä, ei toinen totuuden lähde.

### 3. Kuittaukset, rytmi ja tehtäväkohtaiset mittarit

- Jokainen tehtävä kuitataan erikseen slotista. Suunniteltu aika, toteutusaika ja kuittauksen tallennusaika pidetään erillään. Käyttäjä voi korjata toteutuspäivän jälkikäteen. Puuttuva kuittaus tarkoittaa, ettei toteumaa ole vahvistettu.
- Erota kiinteä kalenteritoisto (esim. perjantaisin) toteumaan ankkuroidusta rytmistä (esim. kolme päivää viime toteumasta). Jos maanantaille suunniteltu tehtävä tehtiin tiistaina, toteumaan perustuva ehdotus on perjantai; kiinteä sarja ei siirry. Sääntö voi tuottaa seuraavan ajankohdan ilman pitkää riviä ennakkovarauksia. Kertojen historialliset toteumat säilyvät.
- Hyödynnetään nykyisiä kyselyitä ja mittareita. Tehtäväpohjaan voi liittää mittarin, ja mittarivastaus kohdistetaan juuri kyseiseen tehtäväkertaan, ei pelkästään projektiin. Vapaaehtoinen mittari ei estä kuittausta. Pakollinen mittari: merkitse tehtävä tehdyksi, avaa ja täytä mittari, vahvista lopuksi. Jos vastaus puuttuu, näytä ”mittari kesken”; tehtävä ei vielä ole valmis. Tallennettu vastaus ja lopullinen kuittaus yhdistetään samaan tehtäväkertaan.
- Treeni on esimerkki, ei erillisen sovelluksen vaatimus. Kuittauksesta nähdään edellinen toteuma. Kyselystä saadaan vaikkapa sarjat, painot ja koettu kuormitus. Agentti voi käyttää viimeisimpiä toteumia ja vastauksia ehdottaakseen seuraavaan slottiin sopivaa sisältöä ja maltillista nousujohteisuutta. Puuttuva data ei tarkoita tekemättömyyttä eikä oikeuta automaattista kuorman nostoa.

### 4. Viesti agentille suoraan apista

- Slotin yhteyteen kevyt **Viestitä tekoälylle** -toiminto. Tallenna Emilin teksti sellaisenaan rakenteisena viestinä Holviin: tunniste, kirjoittaja, aikaleima, kohde (slotin kerta tai pohja; tarvittaessa tehtävä), soveltamisala **vain seuraavaan suunnitteluun** tai **jatkossa**, ja käsittelytila. Esim. ”Seuraavalla kerralla jotain rentoa, ei rästihommia.” Olennaiset viestit löytyvät kohdeviitteellä ilman päiväkirjan selaamista.
- Erota toteumahavainto, toiminnasta päätelty vihje ja käyttäjän nimenomainen ohje. Tehtävien siirtely ei yksin muuta vakiosääntöjä. Viesti huomioidaan seuraavassa ehdotuksessa; se ei itsessään valtuuta muuttamaan kalenteria heti. Näytä, kun kertaluonteinen viesti on käytetty, ja säilytä historia. Pysyvä ohje on käyttäjän nähtävissä ja muutettavissa.
- Oletuksena agentti ehdottaa sisältöä; suora lisääminen slotteihin tai niiden sisällön uudelleenjärjestely vaatii sovitun rajauksen. Agentti käyttää tarkoitusta, kestoa, tärkeyttä, kontekstia, käyttäjän viestejä ja toteumaa. Synkronoinnissa säilytetään versiotarkistus ja vältetään Emilin selaimessa olevien muutosten ylikirjoitus. Ei potilastietoja eikä tunnistettavia tapaustietoja. Automaatiota ei kytketä tämän suunnitelman perusteella päälle.

### Toteutusjärjestys ja hyväksyntäkokeet

1. Tuodaan slotti nykyisen rupeaman päälle: säilytä vanhat tunnisteet, varaukset, tehtävät, ketjut, kuittaukset ja kyselyvastaukset. Testaa kertaluonti, toistopohja, yhden viikon poikkeus, raahaus ja lyhentäminen hiirellä sekä kosketuksella.
2. Varmistetaan tehtäväpohjan ja toteuman ero, kaksi toistorytmiä sekä tehtäväkertaan linkittyvä pakollinen mittari. Testaa myöhäinen suoritus, jälkikäteen korjattu toteuma ja kesken jäänyt mittari.
3. Lisätään rajattu agentin lukureitti ja viestit. Testaa, että agentti löytää sopivan tehtävän avaamatta koko Holvia, jättää palautumisslotin rauhaan, huomioi kertaviestin vain kerran eikä muuta varauksia ehdotustilassa. Tarkka tallennusmuoto ja mahdollinen ajastus päätetään vasta toteutuksessa.


## Toteutuksen päätökset 1.8

- Samat ominaisuudet ovat Paikallisessa ja Holvi-tilassa. Holvi-tila kytkee lisäksi tiedostolähteet ja agenttiviestit Holvin työtilaan.
- Työtilan JSON säilyttää viittaukset. Synkka kirjoittaa siitä hakukelpoiset Markdown-muistiinpanot samassa Git-commitissa. Erillinen mittaritiedosto määrittää kysymykset ja tulokset. Tiedostosta luodun mittarin voi kopioida apissa omaksi muokattavaksi pohjakseen.
- Puhelimen pystykalenteri näyttää yhden päivän ja nopean reitin tehtäviin, viesteihin sekä uuden slotin lomakkeeseen. Työpöydällä viestipaneeli on viikkokalenterin vieressä. Inbox jää omaksi näkymäkseen, johon voi palata päävalikosta tai työlistasta.
- Selaimen viestiketju säilyttää Emilin vastauksen ja ehdotuksen hyväksynnän. Tekoäly lukee ketjua ulkopuolelta Holvin ohjeen `ohjeet/projektipoyta-holvi.md` mukaan. Ajastus, mallivalinta ja useiden tekijöiden erilliset viestilaatikot ovat edelleen avoimia.


## Puhelimen päiväkalenterin jatko

Kalenteripäivän vaihto ja päiväys ovat yhdessä yläreunan rivissä. Kalenterin alareunan toiminnot ovat ulottuvilla myös päivää vieritettäessä. Rajaus aukeaa pienenä valikkona oman painikkeensa yläpuolelle. Slotin oma ikkuna tarjoaa Viestitä ja Poista-toiminnot alareunassaan.

Seuraavana voi vertailla suoraa päivänvalintaa ja viikkonäkymään siirtymistä päivämäärän napautuksesta. Toistuvuutta tai slotin siirtämistä voi kokeilla samasta slotin alareunasta, jos näitä tarvitaan usein puhelimella. Pienessä leveydessä kahden suoran toiminnon rinnalle sopii yksi avautuva valikko. Tämä laajennus on vielä suunnitelma.
