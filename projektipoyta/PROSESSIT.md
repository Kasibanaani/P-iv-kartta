# Projektipöydän prosessikanvakset

Avaa **Päävalikko → Prosessit → Uusi kartta**. Anna nimi ja valitse halutessasi olemassa oleva projekti, tehtävä tai molemmat. Samalla projektilla tai tehtävällä voi olla useita eri karttoja. Ne näkyvät kohteen **Prosessikanvaasit**-kohdassa. **Asetukset** vaihtaa kartan nimen ja linkitykset. Linkin irrottaminen jättää kartan Prosessit-listaan. Nimi näkyy myös Holvin hakemistossa. Kartan osoite ja tiedostopolku käyttävät pysyvää tunnistetta.

1. Avaa kartta ja napsauta tekstikortin tekstiä. **Sisältö** on oletuspuoli ja **Tarkoitus** on taustapuoli, johon voi kirjoittaa myös ohjaavat kysymykset. Molemmat puolet tallentuvat kirjoitettaessa. Puolenvaihto tai napsautus muualle päättää muokkauksen. Samat puolet toimivat myös suurennetussa kortissa. Sulje suurennus taustaa napsauttamalla, Escillä tai **Sulje**-painikkeella.
2. Vedä otsikkopalkista kortin siirtämiseksi ja oikeasta alakulmasta kortin leveyden ja korkeuden muuttamiseksi. Kohdistusapuviivat näkyvät lähellä toisten korttien reunoja ja keskikohtia. Kohdista näppäimistöllä vastaava kahva ja käytä nuolia. Vedä tyhjää pintaa panoroidaksesi. Zoomaa **+**- ja **−**-painikkeilla tai Ctrl/⌘ ja rulla. **Sovita** näyttää kortit yhdessä ja **Näytä korttilista** sopii kapealle näytölle.
3. Vedä oikean reunan nuolipainikkeesta toiseen korttiin. Nuolen voi jättää nimettömäksi tai avata sen tiedot nimen muuttamiseksi. Samojen korttien välillä voi olla nuolet molempiin suuntiin. Viiva kuvaa kontekstisuhdetta. Kytkettyjen korttien nimet ja suunnat löytyvät suurennuksesta.
4. Lisää kortin **Viitteet**-kohdasta Holvi-muistiinpano, henkilö, AI-agentti, projekti tai tehtävä. Agentit löytyvät työtilan tekijöistä ja agenttiviestien kirjoittajista. Viitteet käyttävät työtilan tunnisteita tai muistiinpanon tiedostopolkua. Viite itsessään on luettava osoitin ja kohteen käyttöoikeudet määräytyvät alkuperäisessä työtilassa.
5. **Lisää kortti** tarjoaa kyselyn, liukusäätimen, lukukentän, valinnan, arvon, edistymispalkin, pylväskaavion, aikasarjan ja taulukon. **Muokkaa** avaa asetukset, **Käytä** lukitsee rakenteen ja asettelun, ja **Vain katso** lukitsee myös säätimet ja kyselyn lähetyksen. Säätimen **Kirjaa kortin arvo** tallentaa arvon kyseisen kortin omaan kenttään. Kaavat lukevat sen viitteellä `[[kortin-tunnus]].arvo`.

## Tekstiviitteet

Kirjoita Sisältöön tai Tarkoitukseen esimerkiksi `@Tar` ja valitse *Tarve* napsauttamalla tai nuolilla ja Enterillä. Samannimiset ehdotukset erottaa korttitunnuksesta. Napsauta valmista viitettä siirtyäksesi nykyisellä nimellä näkyvään korttiin. Otsikkopalkin **Viitteet** korostaa suorat kytkökset katkoviivalla ja listaa lähtevät sekä saapuvat tekstiviitteet. Listalta voi siirtyä ruudun ulkopuoliseen korttiin. Korostus poistuu sulkemalla listan tai painamalla Esciä.

### Holvin rakenteinen aineisto

Tekstiviite tallentuu `nodes[].text`-kentän sisältöosaan tai `nodes[].projektipoyta.purpose`-kenttään muodossa `@{kortti:tarve-1}`. Avaa kartan `.canvas`-tiedosto ja lue tekstiviitteen tunnus `kortti:`-osan ja sulkevan aaltosulkeen välistä. Pura mahdolliset prosenttikoodaukset (`decodeURIComponent`) ja etsi saman tiedoston `nodes[]`-taulukosta täsmälleen vastaava `id`. Nimeä konteksti kohdekortin nykyisestä otsikosta, esimerkiksi tekstikortin ensimmäiseltä `# Otsikko` -riviltä. Jos tunnus puuttuu taulukosta, kyse on puuttuvasta viitteestä. Saapuvat viitteet löytyvät etsimällä sama tunnus muiden korttien tekstistä ja tarkoituksesta. Prosessinuolet, kaavat ja Holvi-viitteet käyttävät omia merkintöjään.

Vanhassa tiedostossa `projektipoyta.questions[]` voi vielä sisältää ohjaavia kysymyksiä. Appi näyttää tarkoituksen ja listan kysymykset samassa kentässä. Ensimmäinen tekstimuokkaus tallentaa yhdistellyn kentän `purpose`-kenttään ja poistaa siirretyt rivit vanhasta listasta. Pelkkä kartan avaaminen jättää tiedoston koskemattomaksi.

## Mittaridemo ja kokeilu

Avaa paikallisessa kokeilussa **Prosessit → Avaa mittaridemo**. Täytä *Valmiit* ja *Tarkistetut* ja paina **Lähetä vastaus**. *Viimeisin yhteistulos*, *Luovutusten kehitys* ja *Osuus tavoitteesta* päivittyvät samasta arkistoidusta vastauksesta. Lähetä toinen vastaus ja muuta liukusäätimen tavoitetta. Voit suurentaa kyselykortin kesken täyttämisen. Keskeneräinen vastaus pysyy auki olevan kartan luonnoksena. Varsinainen vastaus tallentuu vasta lähetyspainikkeella.

**Avaa luovutusdemo** tekee kuvitteellisen kahden tiimin kartan, jossa voi kokeilla vastakkaisia yhteyksiä ja korttien tarkoituksia. Kokeile halutessasi myös [demoehdotustiedostoa](testit/demo-luovutus.ehdotukset.json) kartan **Tuo ehdotustiedosto** -painikkeella.

Paikallisessa selaimessa voit käynnistää repossa `python3 -m http.server 3000` ja avata `http://localhost:3000/projektipoyta/?kokeilu=1&demo=mittari`. Kokeilutilalla on oma selaintallenne. Ota varsinaisesta työtilasta JSON-varmuuskopio ennen tallennusmuotoa muuttavan version käyttöönottoa.

## Kaavat, lähteet ja vastaushistoria

- Tekstikorttiin käy `=1 + 2`, tekstin sekaan `{=1 + 2}` ja Sivujen muoto `((Tulos: =1 + 2))`. Kortilla on myös valinnainen **Kaava**-kenttä. Ensimmäinen kaava antaa kortin `.arvo`-tuloksen.
- Projektipöydän kaavajäsennin tukee tavallista laskentaa ja ehtoja, desimaalipilkkua ja puolipistettä argumenttierottimena. Valitse **Lisää korttiviite** tai kirjoita esimerkiksi `=JOSPUUTTUU([[kortti-id]].arvo; 0)`. Kyselykortilla käytä pysyvää kenttätunnusta, esimerkiksi `=[[kyselykortti-id]].pisteet`. Tätä viitettä voi käyttää ilman prosessiviivaa. Puuttuva arvo näkyy viivana. Puuttuva kortti, virheellinen kaava, moniselitteinen viite ja sykli näkyvät tuloksen kohdalla.
- Holvi-tilassa `VAKIO("Kohde"; "muuttuja")` lukee `data/sivut-vakiot.json`-arvot. `SARJA("Kohde"; "muuttuja")`, `HAVAINNOT` ja `HAVAINTO` lukevat kartan viittaamista Holvi-muistiinpanoista ja Projektipöydän vastaushistoriasta. Valitse tarpeelliset muistiinpanot korttiviitteiksi. Kohteiden ja muuttujien aliakset luetaan `data/havaintomaaritykset.json`-tiedostosta. Tuetut havaintolohkot sisältävät ISO- tai suomalaisen päivän, kellonajan, viikkoleiman, päivättömän arvon, puolipiste- tai pilkkukentät ja vanhan pystyviivan. Perinteiset `!!nimi: arvo!!` -merkinnät toimivat myös. Kattavuus on rajattu tähän osajoukkoon. Esimerkiksi Sivujen ryhmät, taulukkolaskennan solut ja yleinen muistiinpanon upotus jäävät Sivuihin.
- `=SUMMA(SARJA("Asema"; "pisteet"))` laskee sarjan, `=HAVAINTO("Asema"; "pisteet"; "7 päivää"; keskiarvo)` rajaa ajan. `=[[muistiinpanot/asema.md]].pisteet` käyttää kartan valitun muistiinpanon uusinta osumaa.
- Esityskortille voi valita useita lähteitä. Anna yksi kaava kullakin rivillä. Kyselykorttiviite tuo kuvaajaan tai taulukkoon kentän koko aikahistorian. Normaalissa kaavassa sama viite antaa uusimman vastauksen arvon.
- **Kysely** valitsee olemassa olevan kyselyn. Yleinen vastaus kirjataan kartan projektin mittarihistoriaan tai kohtaan *Ilman projektia*. Tehtävään linkitetyllä kartalla voit valita olemassa olevan alikyselyn vastauksen kohteeksi. Arkisto on Projektipöydän `responses[]`. Kyselyjen ehdot, pakollisuus ja tuloskaavat lasketaan samalla moottorilla kuin muualla Projektipöydässä.

## Tallennus ja rakenteinen aineisto

Työtilan v1-varmuuskopiossa `processes[]` sisältää kartan `id`, `name`, valinnaiset `projectId` ja `taskId` sekä `canvasPath`. Paikallisessa versiossa `canvas` sisältää kartan. Holvissa rekisteri on `data/projektipoyta.json`, tiedosto `data/projektipoyta/prosessit/<id>.canvas` ja nimeä käyttävä hakemistomerkintä `data/projektipoyta/_hakemisto.md`. Projektin alkuperäinen `canvas` tai `canvasPath` sekä Holvin oletuspolku `data/projektipoyta/kanvaasit/<projektitunnus>.canvas` toimivat edelleen. Alkuperäisen kartan vaihtoehtoinen nimi on `projects[].canvasName`.

JSON Canvasin `nodes[].id` ja `edges[].fromNode` / `toNode` muodostavat pysyvät yhteydet. Tekstikortin `text` sisältää otsikon muodossa `# Otsikko` ja näkyvän tekstin. Valinnainen `projektipoyta`-kenttä sisältää `version: 1`, `purpose`, `decision` ja `refs[]`-viitteet muodossa `{type, id}`. Tyypit ovat `note`, `person`, `agent`, `project` ja `task`. Käyttötila on `mode: "edit" | "use" | "read"`. Kyselykortti käyttää `kind: "survey"`, `surveyId` ja mahdollisesti `taskSurvey`. Esityskortti lukee `dataSources[]`, tekstikortti lukee `formula`-kentän, ja säädin tallentaa `value`-kenttään. Säilytä tunnisteet ja vieraat kentät tiedostoa muokatessa.

Paikallinen luonnos tallentuu kirjoitettaessa. Holvi-synkka käynnistyy, kun muokkaus päättyy. **Synkkaa Holviin** yrittää epäonnistuneen synkan uudelleen. Tiedostoversioristiriidassa kartta säilyttää luonnoksen ja tarjoaa sen viennin sekä Holvin version avaamisen. **Vie → JSON Canvas** säilyttää rakenteen ja asettelun. **Prosessiteksti** on vaiheiden ja nuolten tiivistelmä. Agentin ehdotukset ovat edelleen omassa `<id>.ehdotukset.json`-tiedostossa. [Esimerkkitiedosto](testit/demo-luovutus.ehdotukset.json)

## Testien ajaminen

Aja repossa `sh projektipoyta/testit/aja.sh`. Asenna Playwright erilliseen hakemistoon komennolla `npm install --prefix /tmp/prosessit-testit playwright` ja selaimet komennolla `/tmp/prosessit-testit/node_modules/.bin/playwright install chromium webkit`. Aja `NODE_PATH=/tmp/prosessit-testit/node_modules node projektipoyta/testit/prosessit.cjs`. Argumentti `chromium` tai `webkit` rajaa ajon. `CHROMIUM_PATH` voi osoittaa järjestelmän Chromiumiin.

Selaintesti käyttää keinotekoisia karttoja ja vastaushistoriaa. Holvin pyynnöt ohjataan testirajapintaan. [Suunta–Tarve-kartta](testit/suunta-tarve.canvas) kattaa samannimisten korttien ehdotukset, uudelleennimeämisen, saapuvat ja lähtevät tekstiviitteet sekä vanhojen kysymysten siirtymisen tarkoitukseen. Testi lukee kohteen myös suoraan tallennetusta JSON Canvasista ja tarkistaa nuolen, kaavan, lukituksen sekä muut metatiedot.
