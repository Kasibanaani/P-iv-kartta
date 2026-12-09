# Projektipöydän auditointi · 9.12.2026

> GPT-6.2 Astran katkaistun auditointikierroksen muistio rakentajalle. Prioriteetit: prosessikanvaasi ensin, kalenteri toisena. Tässä kirjataan löydökset ja ehdotukset; korjauksia ei tehty.

**Projektipöydän tärkein työ on kuvata prosessi ja jatkaa sitä myöhemmin samalta kanvakselta. Kalenteri antaa prosessin tehtäville paikan päivässä.** Näiden välinen silta toimii jo. Kokeessa lukitun slotin tehtävälle tallennetut kellonajat 9.20–9.37 säilyivät latauksessa. Kun kuittasin saman tehtävän prosessikortilta, kuittaus säilyi ja kanvaksen edistyminen nousi 100 prosenttiin.

**Mistä aloittaisin**

1. **Suojaa kanvaksen muokkaukset kahdessa välilehdessä.** A:ssa kirjoitettu teksti katosi, kun B:ssä vaihdoin *eri kortin* otsikkoa. Kumpikin muutos näytti ensin onnistuneen. K01.
2. **Estä kelvottoman työtilan tallennus ja turvaa palautus.** Yksi liian lyhyeksi asetettu toistosarjan ensimmäinen slotti sai myös kaikki kanvakset katoamaan näkymästä seuraavassa latauksessa. Alkuperäinen tallenne oli yhä selaimessa. Virhenäkymästä viety JSON sisälsi nolla karttaa. T01–T02.
3. **Kerro tarkasti, mitä varmuuskopio sisältää.** Holvi-tilan ”Kaikki Projektipöydän tiedot yhdessä tiedostossa” tuotti kokeessa kartan polun. Ainoan kortin teksti jäi erilliseen karttatiedostoon. H01.
4. **Tee kartan avaamisesta ja kirjoittamisesta yksi suora polku.** Uusi kortti ilmestyi puhelimen pitkässä listassa ruudun alapuolelle. Tietokoneella Sovita saattoi jättää *kaikki* kortit ruudun ulkopuolelle. K02–K03.
5. **Suojaa vastaus ja sen lähde.** Saman kyselykortin historiarajauksen vaihtaminen ja palauttaminen hävitti syötetyn luvun. Pohjan poistovahvistus lupasi mittarien säilyvän, vaikka kolmen kanvaksen käyttämä kysely lakkasi toimimasta. Arkistoidut neljä vastausta säilyivät. K04–K05.

Ensimmäinen korjauserä on K01, T01, T02 ja H01. Se turvaa jo tehtyä työtä. Sen jälkeen käyttäisin ensimmäisen käytettävyyskierroksen kanvaksen löytämiseen, uuden kortin muokkaukseen ja sovitukseen. Kalenterin seuraava kierros alkaa lukitun slotin tehtävästä.

## Tarkastettu aineisto

Tarkastin erikseen GitHubin oletushaaran kärjen `a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce` ja käytössä olevan Pages-osoitteen. Projektipöydän tilatiedoston versio on 1.19. Julkaistut `index.html` ja `kaava-ydin.js` vastasivat commitia tavu tavulta. SHA-256 oli vastaavasti `64e8996d8d00796231d01632bad47065df930f11390b762f043b57a804c1e7c1` ja `0d18aa41d01d4b6ca4736e9615a9413c066903f63ae789525490d9a0ed2dd83c`. Myös vertailuappien HTML-sisääntulot ja Kyselyjen varsinainen `appi.html` vastasivat samaa repoversiota. Vertailu koskee toimitettuja tiedostoja. [Julkaistu Projektipöytä](https://kasibanaani.github.io/P-iv-kartta/projektipoyta/) · [Tarkastettu commit](https://github.com/Kasibanaani/P-iv-kartta/commit/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce) · [TILA](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/TILA.md) · [PROSESSIT](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/PROSESSIT.md)

Vertailussa käytettiin lisäksi yksityisen Holvin teknistä suunnitelmaa ja tietosopimuksia. Yksityistä sovellusdataa ei käytetty kokeissa. Projektisuunnitelma viittaa julkiseen jatkosuunnitelmaan. Sen 1.11-kuvaus mainitsee useamman kartan jatkoideana. Versiossa 1.19 saman projektin ja tehtävän useat kartat ovat jo käytössä. Tuotepäätelmät perustuvat tämän version toimintaan. [Julkinen suunnitelma](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/SUUNNITELMA.md#L73) · [Kartan käyttö ja tallennus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/PROSESSIT.md#L1)

## Mikä työ kuuluu mihinkin

| Työ | Missä sen voi tehdä nykyään | Rajausehdotus |
|---|---|---|
| Vaiheiden, päätösten ja suhteiden hahmottelu | Projektipöydän kanvas tallentaa kortit, nuolet, kehykset, tarkoitukset ja pysyvät viitteet. Tavallinen nuoli kuvaa prosessin kulkua. Tehtäväriippuvuus on erillinen asia. | Pidä kanvas ensisijaisena. Säilytä tekstisisältö, näppäimistöohjaus, Kumoa, viitteet ja avoin JSON Canvas -muoto. |
| Tehtävän varaaminen, tekeminen ja mittaaminen | Projektipöydän tehtäväkerta yhdistää Inboxin, slotin, kanvaksen kuittauksen ja mahdollisen pakollisen kyselyn. Lukitus kiinnittää slotin pohjaksi, ja tehtäviä voi yhä ajoittaa sen sisällä. | Pidä kalenteri toisena päänäkymänä. Säilytä myös tyhjä, tarkoituksella varattu slotti. |
| Holvin yleinen muistiinpano, haku ja päiväkohtainen tieto | Kaikissa on oma Muistio, muokkaus, haku, Kotisivu ja kalenteri. Projektipöydässä on Holvi-haku, yleiset ja projektipinnit sekä alkuperäisen muistiinpanon luku. Projektipöydän slotit ja tehtäväkerrat kuuluvat sen työtilaan. | Projektipöydässä avaa tai liitä lähde siihen kohtaan, jossa sitä tarvitaan. Yleisen muistiinpanotyön kehitys kuuluu Kaikkiin. Kalenterien samankaltainen ulkoasu ei osoita, että merkintä siirtyisi niiden välillä. |
| Laajat laskentasivut, arvotaulukot ja havainnot | Sivut ylläpitää laskennallisia sivuja, vakioita ja tietokantanäkymiä. Projektipöydän kaavaydin tulee Kaikista ja lukee mm. Sivujen vakioita. Sen lähteitä ovat karttaan valittu aineisto ja rajattu vastaushistoria. | Pidä korttien välinen laskenta, tulos ja pieni kuvaaja kanvaksella. Ohjaa yleinen arvotaulukon ja laajan sivun rakentaminen Sivuihin. Säilytä vanhojen kaavojen nimet, arvot ja lähderajaukset. |
| Kyselypohjan rakentaminen ja tehtäväkohtainen vastaus | Kyselyt 1.2 tarjoaa paikallisen pohjakirjaston, osiot, ehdot, matriisit, lukitun täytön ja yhden vastauksen JSON-/PDF-viennin. Projektipöydässä on oma rakentaja, pohjien tuonti, täyttö, tehtäväkuittaus ja prosessiin rajattu vastausarkisto. Yhteinen pohjamuoto mahdollistaa siirron. Kyselyjen oma pohjakirjasto tallentuu selaimeen. | Suosi laajan pohjan rakentamista Kyselyissä. Pidä Projektipöydässä valinta, täyttö, tulos ja käyttöhistoria. Ennen rakentajan jäädytystä varmista oikealla muotokierroksella osiot, matriisit, pakollisuus, tuloskaavat ja kenttätunnukset. |

Työtilan ensisijainen Holvi-tietue on `data/projektipoyta.json`. Itsenäisen prosessin tietue osoittaa omaan `.canvas`-tiedostoon, ja vanhalla projektikanvaksella on oma polkusopimuksensa. Korttiviite, prosessinuoli ja laskentaviite ovat eri suhteita. Kyselyvastauksen `processId`, tehtäväkerta, pohja ja slotti määräävät, missä sama vastaus saa näkyä. Kuukausittaiset Markdown-havainnot ovat johdettu näkymä. Sama vastaus pitää laskea vain kerran. Siirto toiseen käyttöliittymään edellyttää näiden suhteiden säilymistä. [Tietomuodot](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/PROSESSIT.md#L42) · [Kaikki](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/kaikki/TILA.md#L3) · [Sivut](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/sivut/TILA.md#L8) · [Kyselyt](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/kyselyt/TILA.md#L5) · [Pohjan luku Kyselyissä](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/kyselyt/appi.html#L707)

## Todennetut bugikortit Solille

**Kriittinen** tarkoittaa, että tallennettua työtä voi kadota tai koko työtila voi lakata avautumasta. **Korkea** koskee menetettävää syötettä, palautettavuutta tai olennaisen työkalun rikkoutumista. **Keskitaso** haittaa tavallista työpolkua ja **matala** aiheuttaa rajattua harhaanjohtamista tai ylimääräisen virheaskeleen. Kokeiden tiedot ovat kuvitteellisia. Riviviitteet osoittavat tarkastettuun commitiin.

### K01 · Kriittinen · Toisen välilehden korttimuokkaus häviää

**Toisto.** Avaa saman selaimen paikallisessa työtilassa sama kahden kortin kartta A- ja B-välilehteen. Kirjoita A:ssa kortin 1 sisältöön uusi teksti ja poistu kentästä. Vaihda B:ssä kortin 2 otsikko. Avaa kartta uudelleen. **Odotus:** molemmat muutokset säilyvät tai sovellus pyytää ratkaisemaan ristiriidan. **Havainto:** B:n otsikko säilyi, kortin 1 teksti palautui alkuperäiseksi, eikä virheilmoitusta tullut. Chromium, julkaistu versio.

**Syy ja hyväksyntä.** Tallennustapahtuma vaihtaa työtilan ja sen vertailuversion, mutta auki jäänyt prosessinäkymä sisältää edelleen vanhan kartan. Seuraava muutos tallentaa koko vanhan kartan. Testaa eri kortit, sama kortti, avoin tekstikenttä ja uudelleenlataus. Eri korttien muutokset säilyvät. Samassa kentässä kumpikin versio on saatavilla ennen ratkaisua. [Välilehtitapahtuma](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L6820) · [Kartan kirjoitus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L8213) · [Työtilan tallennus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L2359)

### K02 · Korkea · Sovita voi näyttää tyhjän kanvaksen

**Toisto.** Tietokoneella aseta kahden vierekkäisen kortin X-arvoiksi 12 000 ja 12 320 kohdassa *Avaa isona → Sijainti ja koko*. Valitse *Kanvaksen toiminnot → Sovita*. **Odotus:** molemmat kortit näkyvät. **Havainto:** 1280 px:n ikkunassa zoomi oli 15 % ja korttien vasemmat reunat olivat x=1812 ja x=1860. Koko näkyvä kartta jäi tyhjäksi.

**Syy ja hyväksyntä.** Rajaus ottaa nollapisteen aina mukaan, ja sovituksen pienin mittakaava on 15 %. Laske rajat näkyvistä juurikorteista ja käsittele myös aidosti laaja kartta. Testaa pieni ryhmä kaukana origosta kaikissa neljänneksissä, kaksi kaukana toisistaan olevaa korttia ja tyhjä kartta. Sovituksen jälkeen jokainen juurikortti on näkyvällä alueella. [Rajat](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L8279) · [Sovitus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L9132)

### K03 · Keskitaso · Puhelimen Lisää kortti jättää uuden kortin ruudun ulkopuolelle

**Toisto.** Avaa 390 × 800 px:n pystyruudulla pitkä kartta oletuksena avautuvaan korttilistaan. Napauta listan alusta *Lisää kortti*. **Odotus:** kirjoittaminen voi alkaa tai uusi rivi tulee näkyviin ja saa kohdistuksen. **Havainto:** 29 kortin listassa uusi rivi alkoi y=1478. Kohdistus jäi Lisää kortti -painikkeeseen. Uudestaan napauttaminen luo toisen kortin.

**Syy ja hyväksyntä.** Lisäys yrittää kohdistaa piilotetun karttapinnan tekstikentän. Tee lisäys näkyvään esitykseen. 320 ja 390 px:n listassa yksi napautus vie uuden kortin sisältöön. Näppäimistöllä ensimmäiset kirjoitetut merkit päätyvät samaan korttiin. [Listan oletus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L8157) · [Listan rakenne](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L8920) · [Lisäys](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L9293)

### K04 · Korkea · Kyselyn historiarajauksen vaihto hävittää keskeneräisen syötteen

**Toisto.** Avaa muokattava kyselykortti, jonka vastaushistoria on rajattu kanvakseen. Kirjoita numerokenttään 37 lähettämättä vastausta. Avaa kortti isona, vaihda rajaukseksi projektin yleinen historia ja vaihda takaisin. **Odotus:** alkuperäinen luonnos palautuu tai käyttäjä voi perua rajauksen vaihdon. **Havainto:** 37 näkyi suurennuksessa ennen vaihtoa. Paluun jälkeen kenttä oli tyhjä. Testi tehtiin samalla auki olevalla kartalla.

**Syy ja hyväksyntä.** Luonnoksen avain sisältää rajauksen mutta kortille säilytetään vain yksi luonnos. Pohjan vaihtamisella on jo suoja, rajauksen vaihtamisella ei. Tee regressiot erikseen historiarajaukselle, pohjalle ja tehtävän alikyselylle. Vastaus säilyy alkuperäisessä kontekstissa, eikä sitä arkistoida vahingossa uuteen. [Luonnoksen avain](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L7916) · [Vaihdon käsittely](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L8039)

### K05 · Korkea · Pohjan poisto rikkoo kanvasten kyselyt ja tulokset kertomatta vaikutuksesta

**Toisto.** Käytä paikallista kyselypohjaa usealla kartalla sekä kyselyyn perustuvaa kuvaajaa tai keskiarvoa. Mene *Kyselyt ja mittarit → pohja → Poista*. Lue vahvistus ja vahvista. **Odotus:** vaikutus käytössä oleviin kortteihin selviää ennen poistoa ja mittarien säilyttämiselle on toimiva reitti. **Havainto:** ilmoitus oli ”Arkistoidut vastaukset (4) ja mittarit säilyvät.” Neljä arkistoriviä säilyi. Kyselykortti ilmoitti puuttuvasta lähteestä ja aiemmin toimiva keskiarvo vaihtui virheeksi.

**Syy ja hyväksyntä.** Käyttöpaikkojen haku tuntee tehtäväpohjat. Kanvaksen laskenta hakee edelleen poistettua kyselymääritystä. Tarjoa käytössä olevalle pohjalle arkistointi tai riippuvuudet huomioiva poisto. Varmista myös sellaisten Holvi-karttojen tilanne, joita selain ei ole ladannut. Vanhat vastaukset, kaavatulokset ja vaaditun alikyselyn merkitys säilyvät sovitusti. [Käyttöpaikat](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L3364) · [Vahvistus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L4462) · [Poisto](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L6063) · [Historialähde](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L7473)

### K06 · Keskitaso · Kortin kokolomake sallii lähes näkymättömän kortin

**Toisto.** Avaa tekstikortin *Sijainti ja koko*, anna leveydeksi ja korkeudeksi 1, paina *Aseta* ja sulje suurennus. **Odotus:** kirjoitettu koko tuottaa käyttökelpoisen kortin tai lomake kertoo rajan. **Havainto:** koko 1 × 1 tallentui ja säilyi latauksessa. Testin mittakaavassa kortti vei ruudulta alle 2 × 2 px. Korttilista tarjoaa kiertotien.

**Syy ja hyväksyntä.** Lomake ja tiedostolukija hyväksyvät positiivisen koon, vaikka hiiri ja näppäimistö rajaavat muokkauksen vähintään 136 × 90:een. Yhtenäistä uusien käyttöliittymämuutosten rajat ja pidä vanhat pienet JSON Canvas -kortit avattavina. Testaa syöttö, veto, nuolinäppäin ja tuonti erikseen. [Lomake](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L8860) · [Soveltaminen](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L9428) · [Vetokahva](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L9566) · [Näppäimistö](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L9613)

### K07 · Keskitaso · Puuttuvaan karttaan johtava linkki avaa kalenterin ilman selitystä

**Toisto.** Avaa tyhjässä kokeilutyötilassa sovelluksen osoite parametreilla `?kokeilu=1&kanvas=olematon`. Sama käyttäjätilanne syntyy avattaessa paikallisen kartan linkki toisella laitteella. **Odotus:** linkin kohde ja nykyinen työtila selviävät, ja käyttäjä pääsee karttaluetteloon tai vaihtamaan työtilaa. **Havainto:** viikkokalenteri avautui, kartan tunnus jäi osoitteeseen, ilmoitusta ei ollut.

**Syy ja hyväksyntä.** Reitin ratkaisu palauttaa epätoden tuloksen. Käynnistys käsittelee erikseen demot, mutta ei puuttuvaa kohdetta. Holvissa odota ensin keskeneräinen haku ja erottele yhteysvirhe sekä aidosti puuttuva tunnus. Pysyvä linkki toimii edelleen nimen vaihtuessa. [Reititys](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L8130) · [Käynnistys](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L10173)

### K08 · Keskitaso · ”Irrota kortti” käynnistää koko kortin poiston

**Toisto.** Avaa muokattava kortti isona ja paina *Irrota kortti*. **Odotus:** irrotus kertoo, mistä suhteesta kortti irtoaa. Kehyksen oikea irrotus säilyttää kortin. **Havainto:** painike avasi *Poista kortti* -vahvistuksen. Sen hyväksyminen poisti solmun kartalta. Ensimmäinen painallus ei vielä poistanut mitään.

**Syy ja hyväksyntä.** Suurennuksen painike kutsuu poistovalikkoa. Kehysvalikossa on erillinen toimiva *Irrota kehyksestä*. Käytä poistolle samaa nimeä joka paikassa. Testaa kehyksestä irrotuksen jälkeen sama tunnus ja suhteet sekä vahvistetun poiston jälkeen oikea poisto ja Kumoa. [Suurennus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L8874) · [Irrotus ja poisto](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L9053)

### K09 · Matala · Nuolen kohdevalikossa voi valita kohteen, jota ei voi käyttää

**Toisto.** Avaa kortin valikosta *Luo nuoli*, valitse sama kortti kohteeksi ja paina *Lisää nuoli*. **Odotus:** kohteeksi tarjotaan sallitut kortit tai esto selviää valittaessa. **Havainto:** oma kortti oli valittavissa ja vasta lähetys ilmoitti ”Valitse nuolelle toinen kortti.” Yhden kortin kartalla valikko voi siten tarjota pelkästään epäkelvon kohteen.

**Syy ja hyväksyntä.** Valikko rakennetaan kaikista solmuista, mutta lisäys estää viitteen itseensä. Suodata lähtökortti ja kerro yhden kortin kartalla, että toinen kortti tarvitaan. Vastakkaissuuntaiset nuolet eri korttien välillä sekä aiemmin tuodut kartat säilyvät. [Valikko](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L8899) · [Tarkistus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L9212)

### K10 · Matala · Lähdevirhe ohjaa korjaamaan ehjää kaavaa

**Toisto.** Avaa ennen K05:n poistoa toimiva kortti, jonka kaava laskee kyselyn historian keskiarvon. Poista pohja synteettisessä työtilassa ja avaa kartta uudelleen. **Odotus:** tulos nimeää puuttuvan kyselylähteen. **Havainto:** kyselykortti tunnisti puuttuvan lähteen, mutta keskiarvokortti näytti ennallaan olevalle kaavalle ”Tarkista kaavan kirjoitusasu.”

**Syy ja hyväksyntä.** Kyselyhistorian luku tuottaa lähdevirheen, jonka kutsuva laskentareitti esittää yleisenä kaavavirheenä. Testaa samalla kaavalla olemassa oleva, tyhjä ja puuttuva lähde sekä erikseen virheellinen syntaksi. Kullakin on oma soveltuva palaute. [Kyselyhistorian luku](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L7473) · [Laskenta](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L7541) · [Virhetekstit](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L1844)

## Holvi ja kalenteri: Astran loppukoosteesta täydennetyt bugikortit

### H01 · Korkea · Työtilan varmuuskopio ei sisällä Holvi-kanvaasin sisältöä

**Toisto.** Luo synteettisessä Holvi-työtilassa kartta ja kirjoita yhteen korttiin tunnistettava testiteksti. Vie työtila valinnalla *Kaikki Projektipöydän tiedot yhdessä tiedostossa* ja tarkista tiedoston sisältö. **Havainto:** viennissä näkyi kartan polku, mutta kortin teksti jäi erilliseen `.canvas`-tiedostoon. **Odotus:** täysi varmuuskopio sisältää myös kanvaasit tai vienti kertoo rajauksen selvästi ennen latausta ja ohjaa tarvittavan karttakopion ottamiseen.

**Hyväksyntä.** Ota vienti työtilasta, jossa on sekä paikallinen että Holvissa erillinen kartta. Vahvista palauttamalla, että ilmoitettu sisältö todella palautuu; kartoista tarvitaan sisältö ja suhteet, ei vain polkuja. Säilytä myös vanhan JSON-viennin luettavuus. [Varmuuskopion muodostus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L5171)

### T01 · Kriittinen · Liian lyhyeksi asetettu toistosarja estää työtilan avaamisen

**Toisto.** Luo synteettinen klo 9–10 slotti, jossa on ajastettu tehtävä klo 9.45–9.55. Muuta slotti toistuvaksi ja anna sarjan kestoksi 30 minuuttia. Lataa sovellus uudelleen. **Havainto:** muutos hyväksyttiin, mutta työtila kanvaaseineen jäi avautumatta. **Odotus ja hyväksyntä:** tarkista olemassa olevien tehtävien mahtuminen ennen kirjoitusta. Näytä ristiriita ja anna korjata kestoa tai tehtävän ajoitusta menettämättä sisältöä. Hyväksytty sarja ja olemassa oleva työtila avautuvat myös uudelleenlatauksen jälkeen. [Sarjan luonti](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L4256) · [Työtilan avaus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L10154)

### T02 · Kriittinen palautusriski · Virhetilan vienti jättää tallessa olevan työn pois

**Toisto.** Aja T01 synteettisessä työtilassa, jossa on kolme kanvaasia, ja vie varmuuskopio virhetilasta. **Havainto:** alkuperäisessä selaintallenteessa oli kolme karttaa, viedyssä JSON:ssa nolla. Testi ei osoittanut alkuperäisten karttojen poistuneen. **Odotus ja hyväksyntä:** palautusreitti vie alkuperäisen aineiston muuttamatta sitä, tai selkeästi ilmoittaa, mitä voidaan pelastaa. Testaa erikseen, ettei tyhjäksi alustettu näkymä päädy täydeltä varmuuskopiolta näyttävään tiedostoon. [Työtilan avaus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L10154) · [Varmuuskopion muodostus](https://github.com/Kasibanaani/P-iv-kartta/blob/a78538f9b49c6a7e0f7b0cf2e9b1c905bd0f56ce/projektipoyta/index.html#L5171)

## Holvi-synkan avoin rajaus

Synteettisessä kokeessa toisella laitteella muuttunut kanvaasi päivittyi käsinhaulla, mutta avoin kanvaasi ei ilmoittanut uudesta versiosta 51,5 sekunnin seurannassa. Kyse on rajatusta havainnosta, ei todiste siitä, ettei automaattihaku toimisi missään tilanteessa. Päätä, kuuluuko avoimen kanvaasin näyttää etämuutoksesta ilmoitus vai odottaa käsinhakua, ja kerro toimintatapa käyttäjälle. Mahdollinen automaattihaku ei saa kirjoittaa paikallisen luonnoksen päälle.

## AI-slop: lupaukset ja nimet, jotka johtavat harhaan

- **”Kaikki Projektipöydän tiedot yhdessä tiedostossa.”** Holvi-kanvaasista mukana oli polku, ei sisältö (H01). Todenna kattavuus palauttamalla varmuuskopio.
- **”Arkistoidut vastaukset (4) ja mittarit säilyvät.”** Vastausrivit säilyivät, mutta käytössä ollut keskiarvo lakkasi toimimasta (K05). Kerro erikseen, säilyykö raaka data ja toimiiko sitä käyttävä mittari.
- **”Irrota kortti.”** Toiminto avaa poistovahvistuksen, vaikka kehyksestä irrottaminen on myös erillinen, kortin säilyttävä toiminto (K08). Nimeä toiminto seurauksen mukaan.
- **”Tarkista kaavan kirjoitusasu.”** Oikea ongelma oli puuttuva lähde, ei kirjoitusasu (K10). Kerro, mikä lähde puuttuu ja miten sen voi korvata.

Luokittelu koskee havaittua käytöstä, ei arvausta siitä, kuka kirjoitti tekstin tai koodin.

## Kattavuus ja jatko

Astran auditoinnissa läpäistiin 220 logiikkatarkistusta. Lisäksi tehtiin julkaistulla versiolla selainhavaintoja sekä synteettisellä Holvi-aineistolla rajattuja kokeita. Vihreä logiikkasarja ei kata kaikkia selaimen tallennus-, palautus- ja käyttökokemuksen tilanteita. Julkaisua verrattiin yllä nimettyyn commitiin, joten tarkista uusin versio ennen korjaamista.

Käytettävyys- ja rajaussuunnitelma jäi kesken. Yllä ovat kaikki tässä kierroksessa raportoidut ehdotukset; irrottaminen muihin appeihin ei ole toteutuspäätös. Ei fyysisten laitteiden testejä, ei oikean Holvi-aineiston synkkatestiä eikä koodi- tai datamuutoksia. Käytä mahdollisissa regressiotesteissä synteettisiä karttoja, tehtäviä ja Holvia.
