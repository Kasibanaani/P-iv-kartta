# Projektipöydän prosessikartat

Avaa päävalikosta **Prosessit** ja valitse **Uusi kartta**. Kartan voi aloittaa ilman projektia. Kartan **Asetuksista** voit vaihtaa nimen, liittää projektin tai poistaa linkityksen. Linkitetty kartta löytyy myös projektin tiedoista kohdasta **Prosessikanvaasit**, josta aukeaa edelleen myös projektin alkuperäinen kartta.

Avaa kortin tiedot sen otsikosta. Tiedoissa näkyvät tarkoitus, lähteet, avoimet kysymykset, päätöksen ehto ja mahdolliset ehdotukset. **Muokkaa korttia** avaa lomakkeen. Siirrä korttia sen vasemman yläkulman kahvasta. Kahvassa toimivat myös nuolinäppäimet. Nimeä nuoli avaamalla sen selite. Samojen korttien nuolet voivat kuvata eri asioita, kun ne osoittavat vastakkaisiin suuntiin. Pienellä näytöllä kartta aukeaa korttilistaksi, jossa näkyvät myös nimetyt yhteydet. Vaihda kartalle painamalla **Näytä kartta**.

## Luovutusdemo

Valitse paikallisessa työtilassa **Prosessit → Avaa luovutusdemo**. Kuvitteellisen vastaanottavan tiimin kortista näet, milloin vastuu siirtyy ja mitä kuittauskanavasta on vielä auki. Lataa [demoehdotustiedosto](testit/demo-luovutus.ehdotukset.json) ja valitse kartalla **Tuo ehdotustiedosto**. Avaa vastaanottavan tiimin kortin **Ehdotukset**-osio ja tarkista perustelu. Voit siirtää korttia jo ennen tiedoston tuomista.

Paikallisen kokeilun voi avata myös suoraan selaimessa käynnistämällä kansiossa `projektipoyta` komennon `python3 -m http.server 3000` ja avaamalla osoitteen `http://localhost:3000/?kokeilu=1&demo=luovutus`. Kokeilutilalla on oma selaintallenne. Ota varsinaisesta työtilasta JSON-varmuuskopio ennen tallennusmuotoa muuttavan version käyttöönottoa.

## Selaintallennus ja Holvi

- Työtilan v1-varmuuskopiossa on valinnainen `processes[]`. Jokaisella rivillä on pysyvä `id`, nimi `name`, valinnainen `projectId` (tyhjä merkkijono tarkoittaa, ettei projektia ole) ja `canvasPath`. Polku on `data/projektipoyta/prosessit/<id>.canvas`. Nimi ja projektilinkki voivat vaihtua saman tunnisteen ja polun säilyessä. Paikallinen varmuuskopio sisältää myös rivin `canvas`-sisällön ja tuodut `proposals[]`-ehdotukset.
- Holvissa rekisteri on `data/projektipoyta.json`-tiedostossa. Synkka lisää `data/projektipoyta/_hakemisto.md`-hakemistoon **Prosessit** ja kullekin kartalle Markdown-näkymän, jossa ovat molemmat tiedostopolut. Työtilan synkka tallentaa rekisterin. Kartan **Synkkaa Holviin** tallentaa karttatiedoston erillisellä kirjauksella GitHubin tiedostoversiota vasten. Kartan voi synkata myös tyhjänä. Holvi-varmuuskopio sisältää viitteet. Sisällön erilliset tiedostot saa kartan **Vie**-valikosta.
- Ennen versiota 1.13 tehdyt v1-varmuuskopiot avautuvat. Projektin vanha `canvas` tai `canvasPath` toimii edelleen, ja Holvin projektikartan oletuspolku on `data/projektipoyta/kanvaasit/<projektitunnus>.canvas`.
- Kartan paikallinen luonnos säilyy selaimessa. Jos sekä karttatiedoston tiedostoversio että paikallinen luonnos ovat muuttuneet, kartta näyttää ristiriidan ja säilyttää luonnoksen. Vie luonnos **Vie → JSON Canvas (.canvas)** ennen kuin valitset **Avaa Holvin versio**. Sovellus pyytää luonnoksen latausta myös tuon valinnan yhteydessä.

### Kortin tietojen muoto

`.canvas` sisältää JSON Canvas 1.0:n `nodes`- ja `edges`-taulukot. Tekstikortin ensimmäinen tekstirivi on otsikko muodossa `# Otsikko` ja sen jälkeen tulee lyhyt esikatselu. Viitekortilla on `file` ja mahdollinen `title`. Prosessit käyttävät kortin valinnaista, versioitua `projektipoyta`-lisäkenttää. Tavallinen JSON Canvas -lukija voi näyttää kortit, sijainnit ja nuolet ilman lisäkenttää. Säilytä kenttä muokattaessa. Ulkopuolisen editorin on säilytettävä tuntemattomat kentät, jotta lisätiedot palaavat Projektipöytään. Katso [JSON Canvas 1.0](https://jsoncanvas.org/spec/1.0/).

```json
{
  "version": 1,
  "purpose": "Miksi tämä vaihe on olemassa?",
  "sources": ["Lähteen nimi, Holvi-polku tai URL"],
  "questions": ["Mikä on vielä auki?"],
  "decision": "Millä ehdolla päätös astuu voimaan?"
}
```

Viitekortin lisäkentässä voi olla myös merkkijono `preview`. Säilytä karttaa muokatessa korttien ja nuolten tunnisteet, sijainnit, koot, selitteet sekä tuntemattomat kentät. Raahaaminen muuttaa kortin `x`- ja `y`-arvoja. **Vie → Prosessiteksti** on tiivis vaiheiden ja nuolten vienti. Käytä **JSON Canvas** -vientiä, kun tarvitset myös asettelun ja lisätiedot.

### Agentin ehdotus

1. Etsi kartan tunnus ja polut Holvin hakemistosta tai `processes[]`-rekisteristä. Avaa uusin karttatiedosto ja etsi kohdekortin `nodes[].id`.
2. Lue kartan `data/projektipoyta/prosessit/<id>.ehdotukset.json`. Ellei tiedostoa ole, luo se [esimerkin](testit/demo-luovutus.ehdotukset.json) rakenteella. Kopioi kartan tunnus kenttään `canvasId`. Lisää `proposals[]`-listaan uusi, yksilöllinen `id`, kohteen `nodeId`, `author`, ISO 8601 -aika `at`, ehdotus `body` ja perustelu `reason`.
3. Kirjoita vain ehdotustiedosto käyttäen viimeksi luettua tiedostoversiota. Jos versio ehti vaihtua, lue uusin ja lisää ehdotus säilyttäen aiemmat rivit. Käytä uudelle ehdotukselle uutta tunnusta. Päätöksen ehto säilyy korttitiedoissa. Ehdotus ei käynnistä tehtävää eikä muuta korttia.
4. Valitse Projektipöydän kartalla **Hae Holvista**. Ehdotus ilmestyy kortin tietoihin. Kartan asettelu ja ehdotukset käyttävät omia tiedostoversioitaan. Jo haetut ehdotukset säilyvät selaimessa, jos uusi haku epäonnistuu. Paikalliseen karttaan samanmuotoisen tiedoston voi tuoda kartan **Tuo ehdotustiedosto** -painikkeesta.

## Testien ajaminen

Aja repossa `sh projektipoyta/testit/aja.sh`. Prosessien selaintesti käyttää Playwrightia. Asenna se erilliseen hakemistoon komennolla `npm install --prefix /tmp/prosessit-testit playwright` ja selaimet komennolla `/tmp/prosessit-testit/node_modules/.bin/playwright install chromium webkit`. Aja `NODE_PATH=/tmp/prosessit-testit/node_modules node projektipoyta/testit/prosessit.cjs`. Voit rajata ajon antamalla argumentin `chromium` tai `webkit`. Aseta tarvittaessa `CHROMIUM_PATH` osoittamaan järjestelmän Chromiumiin.

Selaintesti estää ulkoiset pyynnöt. Testi vastaa Holvin GitHub-pyyntöihin paikallisessa kaksoisolennossa, mukaan lukien tiedostoversiot ja työtilan hakemistokirjoitus.
