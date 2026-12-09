# Ruutuorganisaatio: kanvas kuin organisaatio

**Tila 9.12.2026: suunnitelma, ei toteutettu.** Odottaa Emilin päätöksiä (lopussa). Suunnitelman olemassaolo ei ole lupa rakentaa kaikkia vaiheita.

## Idea lyhyesti

Prosessikanvaksen ruudut ovat itsenäisiä yksiköitä kuin organisaation osastot. Jokaisella ruudulla on oma tarkoitus ja omat tekoälyohjeet. Kun tekoäly hoitaa ruutua, se optimoi **vain sitä ruutua** sen omien vaatimusten mukaan. Muut ruudut ovat kontekstia viittaussuhteiden kautta, eivät tehtävä. Eri suuntiin pitkälle optimoitujen osien jännitteet tuodaan näkyviin **johtoruuduissa** (solmukohdat), joissa punnitaan kompromisseja. Päätöksen tekee Emil.

Tavoite: riittävän miellyttävä nykyhetki, riittävän toimiva arki ja riittävän selkeä suunta.

## Mitä on jo olemassa (Projektipöytä 1.19)

- **Kartta** on JSON Canvas -tiedosto Holvissa: `data/projektipoyta/prosessit/<id>.canvas`. Kortin Projektipöytä-tiedot ovat kentässä `nodes[].projektipoyta`.
- **Kortilla on kaksi puolta:** Sisältö ja **Tarkoitus** (`purpose`). Lisäksi on *Päätöksen ehto* (`decision`), käyttötila (muokkaa/käytä/vain katso) ja tyyppi: teksti, Tehtävät, Projekti, Luvut, Kysely, Aikasarja, Arvo (säädin), Kehys, taulukko, edistymispalkki.
- **Viittaukset:** nimetyt nuolet (`edges`), tekstiviitteet `@{kortti:id}`, kaavaviitteet `[[id]].arvo` (Kaikin kaavamoottori) ja Holvi-viitteet (muistiinpano, henkilö, agentti, projekti, tehtävä).
- **Kehys** sisältää blokkeja (yksi taso). Kysely-kortti tallentaa vastaushistorian kanvakselle.
- **Tekoäly toimii apin ulkopuolelta.** Appi ei kutsu kielimallia. Agentti lukee `.canvas`-tiedoston Holvista ja kirjoittaa joko suoraan kortin tekstiin (kartalla *Organisaatio ja johtaminen* on jo ”Tekoälyn täydennys” kortin Tarkoituksen pohjalta) tai ehdotustiedostoon `<id>.ehdotukset.json`. Ehdotukset näkyvät kortin tiedoissa vain luettavina: hyväksyntää tai hylkäystä ei ole.
- **Viestit tekoälylle** on olemassa slottien suunnitteluun (`messages[]`), mutta viestiä ei voi kohdistaa kanvaksen ruutuun.

Puuttuu siis: ruudun oma tekoälyohje, ruudun rooli, sääntö siitä mitä kontekstia ruutu saa lukea, tieto siitä mihin tietoon tekoälyn tuotos perustui (ja vanhentuiko se), ehdotusten hyväksyntä sekä tapa pyytää yhden ruudun päivitystä.

## Ruutuskeema

Lisätään kortille valinnainen lohko `projektipoyta.ruutu` (vanhat kortit toimivat ennallaan, vieraat kentät säilyvät):

```json
"ruutu": {
  "rooli": "arvo | alue | selvitys | asiantuntija | kysely | journal | mittari | johto | toimi",
  "ohje": "Miten tekoäly hoitaa tätä ruutua: optimointitavoite, rajat, sävy.",
  "tuotos": "Mitä ruutuun tulee ja missä muodossa, esim. 3–5 kohtaa, kukin yksi lause ja esimerkki.",
  "tapa": "ehdota | kirjoita | ei",
  "konteksti": { "syvyys": 1, "mukaan": ["kortti-id"], "pois": ["kortti-id"] },
  "ajo": { "at": "2026-12-09T08:00:00Z", "by": "Claude", "lahteet": [{ "id": "kortti-id", "tiiviste": "a1b2c3" }] }
}
```

- **Tarkoitus** (olemassa) = miksi ruutu on olemassa, ihmiselle ja tekoälylle. **Ohje** = miten tekoäly työskentelee ruudussa. **Tuotos** = lopputuloksen muoto. Nämä pidetään erillään, jotta Tarkoitus pysyy Emilin kielellä.
- **Tapa:** `ehdota` (oletus) tekee ehdotuksen, jonka Emil hyväksyy tai hylkää. `kirjoita` saa päivittää ruudun tekoälyosion suoraan. `ei` = tekoäly ei koske ruutuun, vain lukee sitä kontekstina.
- **Konteksti oletuksena:** saapuvat nuolet, ruudun omat tekstiviitteet ja kaavaviitteet, yksi askel. Holvi-muistiinpanot avataan vain, jos ne on lisätty ruudun viitteiksi. `mukaan` ja `pois` tarkentavat. Näin ruutu ei lue koko kanvasta eikä koko Holvia.
- **Ajo** kirjaa, milloin ja mihin tietoon tuotos perustui (lähdekorttien sisällön tiiviste). Kun lähde muuttuu, appi näyttää ruudussa merkin *lähteet muuttuneet*. Tästä syntyy organisaation ”syke”: näkee, mikä osasto toimii vanhentuneella tiedolla.
- **Emilin teksti on Emilin.** Tekoäly kirjoittaa vain omaan osioonsa ruudussa (otsikolla merkitty lohko) tai ehdotukseen. Se ei koskaan muokkaa toista ruutua.

## Ruututyypit (pohjat)

Pohja täyttää ohjeen ja tuotoksen valmiiksi muokattavana luonnoksena. Sisältö on aina tyhjä: mitään ei täytetä Emilin puolesta.

| Rooli | Kuka täyttää | Tekoälyn tehtävä ruudussa | Tyypilliset viittaukset |
|---|---|---|---|
| **Arvo** | Emil | Ei keksi arvoja. Peilaa: tarkentavat kysymykset, ristiriidat journalin ja mittarien kanssa, kuinka monta kertaa arvo näkyi. | ← journal, mittarit; → alueet, johto |
| **Elämänalue** (työ, palautuminen, suhteet…) | Emil ja tekoäly | Kuvaa, miten arvot näkyvät ja missä eivät, mikä riittää tällä alueella. Optimoi aluetta, ei koko elämää. | ← arvot, journal, mittarit, selvitykset; → johto, toimet |
| **Selvitys / ideointi** | Tekoäly | Hakee tietoa tai ideoi rajatusta kysymyksestä, lähteet ja varmuus näkyvissä. Jättää arvioitavaksi. | ← kysymyksen esittävä ruutu; → se, joka arvioi |
| **Asiantuntija** | Tekoäly | Vastaa nimetyn alan asiantuntijan näkökulmasta (esim. unitutkija, liikuntavalmentaja). Kertoo epävarmuuden ja yhden kysymyksen Emilille. | ← alue, mittarit; → johto |
| **Kysely** | Emil | Ei täytä. Voi ehdottaa kysymyksiä. (Olemassa oleva Kysely-tyyppi.) | → mittarit, alueet |
| **Journal** | Emil | Kehys, jonka blokit ovat päiviä. Tekoäly ei muokkaa. Lukee ja tuottaa havaintoja muihin ruutuihin vain niiden omassa ajossa. | → arvot, alueet |
| **Mittari** | Data | Tulkitsee suunnan lyhyesti: muutos, toistot, puuttuva data ei ole nolla. (Luvut, Aikasarja, Arvo.) | ← kysely; → alueet, johto |
| **Johto** (kontrollipaneeli) | Tekoäly + Emil | Kokoaa saapuvien ruutujen suositukset, näyttää jännitteet ja 2–3 kompromissia, jokaiselle hinta kullekin alueelle. Ei päätä: päätös *Päätöksen ehto* -kenttään Emilin sanoin. | ← useat alueet, asiantuntijat, mittarit; → toimet |
| **Toimi** | Tekoäly ehdottaa, Emil hyväksyy | Ehdottaa konkreettisia tehtäviä Projektipöydän tehtävärekisteriin. Ei luo tehtävää ilman hyväksyntää. (Olemassa oleva Tehtävät-tyyppi.) | ← johto, alue |

**Nuolten merkitys:** nuoli ruudusta A ruutuun B tarkoittaa ”B käyttää A:ta kontekstina”. Nimetty nuoli voi kertoa mitä (esim. ”arvot”, ”uni-data”). Johtoruutu on solmu, johon tulee nuolia eri suuntiin optimoiduista ruuduista.

## Miten yhden ruudun tekoälyajo toimii

1. **Pyyntö.** Emil napauttaa ruudun ⋯ → *Pyydä tekoälyä*, kirjoittaa halutessaan lisätoiveen. Appi kirjaa viestin `messages[]`:iin kohteella `{processId, nodeId}` ja synkkaa Holviin. (Vaihtoehtoisesti Emil sanoo Claudelle: ”päivitä ruutu Uni kartalla The Quest”.)
2. **Kontekstin kokoaminen** (agentti, Holvin ohjeen mukaan): lue kartta, ruudun Tarkoitus, Ohje, Tuotos ja nykyinen Sisältö. Kokoa konteksti sääntöjen mukaan (oletus: yksi askel). Laske lähteiden tiivisteet.
3. **Työ:** optimoi vain tätä ruutua. Selvitys- ja asiantuntijaruuduissa verkkohaku lähteineen.
4. **Tuotos:** tapa `ehdota` → ehdotus `<id>.ehdotukset.json`:iin (`nodeId`, `body`, `reason`, `basedOn`). Tapa `kirjoita` → ruudun tekoälyosio päivittyy. Kumpikin kirjaa `ruutu.ajo`:n. Viesti merkitään käsitellyksi.
5. **Hyväksyntä apissa:** ehdotuksella napit *Ota käyttöön* (korvaa tai lisää ruudun tekoälyosioon) ja *Hylkää*. Historia säilyy.

**Kuka ajaa?** Ensin Claude-keskustelu tai Claude Code -ajo, joka käsittelee jonon pyynnöstä (ei avainta selaimeen, toimii jo nyt Holvin kautta). Myöhemmin ajastettu ajo (esim. kerran päivässä) tai suora API-kutsu apista Emilin omalla avaimella. Suora kutsu on nopein, mutta avain on selaimessa, maksaa per ajo ja verkkohaku vaatii erillisen työkalun.

## Vaiheistus

1. **Ruudun ohje ja ehdotusten hyväksyntä** (ensimmäinen pieni toimiva askel). Kortin tiedoissa Rooli, Ohje, Tuotos ja Tapa. Ehdotuksille Ota käyttöön ja Hylkää. Holvin ohjeeseen (`ohjeet/projektipoyta-holvi.md`) agentin menettely yhden ruudun päivitykselle. Testit. Tämän jälkeen Emil voi jo pyytää Claudelta ruudun päivitystä.
2. **Pyyntö apista ja vanhentumismerkki.** ⋯ → Pyydä tekoälyä, viesti kohdistettuna ruutuun, *lähteet muuttuneet* -merkki.
3. **Ruutupohjat ja journal.** Yhdeksän roolin valmiit ohjeluonnokset. Journal-kehys, johon lisätään päiväblokki napilla.
4. **Johtoruutu.** Jännitenäkymä: saapuvat suositukset rinnakkain, kompromissit ja niiden hinnat, Emilin päätös.
5. **Automaatio.** Ajastettu jonon käsittely tai suora API-kutsu, vasta kun käsiajo on todettu hyödylliseksi.

## Linjakkuus ja rajat

- Ei uutta korttityyppiä: rooli on kortin ominaisuus, ja kysely, mittari, kehys ja tehtävät käyttävät olemassa olevia tyyppejä. Peruskäyttö ei monimutkaistu: rooli- ja ohjekentät ovat kortin tiedoissa, eivät kortin pinnalla.
- Tallennus: uusi valinnainen kenttä, vanha muoto luetaan ennallaan. Varmuuskopio ennen käyttöönottoa.
- Henkilökohtainen sisältö on vain Holvissa. Tähän julkiseen repoon tulevat vain yleiset pohjat ja koodi.
- Ei potilastietoja ruutuihin tai tekoälyn konteksteihin.

## Avoimet kysymykset Emilille

1. **Journal:** kirjoitetaanko päivät kanvaksen journal-kehykseen vai näyttääkö kehys Holvin olemassa olevat päivämuistiinpanot (`paivat/`)? Ehdotus: Holvin päivät, ettei synny kahta päiväkirjaa.
2. **Tekoälyn kirjoitusoikeus:** aina ehdotuksena vai saako selvitys- ja asiantuntijaruutu kirjoittaa suoraan omaan osioonsa? Ehdotus: oletus ehdotus, ruutukohtaisesti `kirjoita`.
3. **Kartta:** uusi kartta *The Quest* vai jatketaanko *Organisaatio ja johtaminen* -karttaa? Ehdotus: uusi.
4. **Ajo:** riittääkö aluksi, että pyydät päivitystä Claudelta, vai halutaanko pian ajastus tai suora API?
