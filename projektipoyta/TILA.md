# Projektipöytä

**Versio 1.7** · **3.12.2026** · [Avaa Projektipöytä](https://kasibanaani.github.io/P-iv-kartta/projektipoyta/)

## Mitä tehtiin (1.7)

- **Kaksi erillistä työtilaa:** *Paikallinen* (vain tämä selain) ja *Holvi* (synkataan vault123:een). Yläpalkin pilleri näyttää tilan ja vaihtaa sen; vaihto lataa sivun uudelleen osoitteeseen `?tila=paikallinen` tai `?tila=holvi`. Ilman parametria avautuu viimeksi käytetty tila. Holvi-tilassa yläreunassa on sininen raita.
- **Tallennus erillään:** Paikallinen käyttää vanhoja avaimia (`projektipoyta.data.v1`, tiedosto `Projektipöytä.json`), joten vanha data on paikallisella puolella sellaisenaan, migraatiota ei ole. Holvi: `projektipoyta.holvi.data.v1`, tiedosto `Projektipöytä-Holvi.json`. Puolten välillä ei siirry mitään itsestään; siirto vain viennillä ja tuonnilla.
- **Pikavienti** yläpalkissa (latausnuoli): sama tiedostonimi joka kerta. Punainen piste, jos työtila on muuttunut viimeisen viennin jälkeen. Tuonti ennallaan Asetuksissa (Palauta JSON).
- **Holvisynkka** (Asetukset → Holvi ja yläpalkin synkkanappi): GitHub-avain tallennetaan tähän selaimeen (`projektipoyta.holvi.avain`); jos sitä ei ole, käytetään Kaikki-apin avainta (`kaikki:gh`), jos se on vault123:lle. Tiedosto `data/projektipoyta.json`. Synkka vertaa GitHubin versiota (sha) ja paikallista muutosta: vain toinen muuttunut → viedään tai haetaan; molemmat → valinta *Holvin versio* (tämän laitteen versio tallentuu `data/projektipoyta-ristiriita-VVVV-KK-PP-HHMM.json`) tai *Tämä laite* (Holvin edellinen jää GitHubin historiaan). Avattaessa haetaan Holvin uusin itsestään, jos tällä laitteella ei ole synkkaamattomia muutoksia. Päivän vaihtumisen tuottamat tehtäväkerrat eivät laske muutokseksi. Viallinen Holvin tiedosto ei muuta mitään.
- **Korjaus:** tallenne ei auennut käynnistyksessä, jos siinä oli kyselyvastauksia (`stampPattern` luettiin ennen alustusta). Appi näytti tyhjää ja varoitusta, mutta tallenne säilyi selaimessa, ellei sen päälle palautettu tai ladattu esimerkkiä.

## Mitä tehtiin (1.6)

- **Matriisikysymys** samalla moottorilla kuin Kyselyt-apissa: väittämät riveinä, yhteiset vaihtoehdot sarakkeina. Rakentajassa *Väittämät (rivit)*, *Vaihtoehdot (sarakkeet)*, *Pisteet kaavoihin* (ei / 0, 1, 2 … / 1, 2, 3 …) ja *Täyttäjälle* (taulukkona / väittämät erikseen). Täytössä vastattu rivi himmenee, seuraava saa raidan, ja uusi napautus valittuun ruutuun tyhjentää rivin. Jokainen väittämä arkistoituu omana vastauksenaan (`answers[]`: `group` = matriisin otsikko, `score` = pisteet), ja pisteytetyt väittämät näkyvät mittareissa. Tekstituonti: `=MATRIISI("a"; "b"; pisteet = 0)` ja väittämät alle viivalla alkaen.
- Kyselyt-apin lukituskoodi ei koske Projektipöytää: Projektipöydän täytössä ei ole lukitusta.

## Mitä tehtiin (1.5)

- **Kyselyt ja mittarit** (päävalikko): kyselyrakentaja, jossa on kysymystyypit, osiot ehtoineen ja kaavalla lasketut tulokset. Kaavat kirjoitetaan valikoista (viite, laskumerkki, funktio), kaavakieltä ei tarvitse osata. Moottori on sama kuin Kyselyt-apissa (KAAVA-jäsennin, `instructions`, `snapshot`, `groupsOf`). Testi varoittaa, jos kaavakieli eriytyy Kyselyt-apista.
- **Tuonti tekstinä**: Tuo-ikkunaan voi liittää Kyselyt-apin JSON-pohjan tai Sivujen Markdownin (`((Nimi: =VALINTA("a"; "b")))`), tai valita tiedoston. Kyselyn voi viedä JSONina, jonka Kyselyt-appi lukee.
- **Alitehtävät**: tehtäväpohjaan voi lisätä kuitattavia alitehtäviä ja kyselyitä (pakollinen tai vapaaehtoinen). Pakolliset estävät tehtävän kuittauksen. Kuittaukset tallentuvat tehtäväkertaan (`checks`).
- **Täyttö ja arkisto**: kyselyn voi täyttää rajattomasti. OK arkistoi vastaukset ja tulokset (`responses`). Aikaleima on rupeaman alkamisaika, ilman rupeamaa täyttöhetki. Tulokset näkyvät mittareissa projektin ja kyselyn mukaan: viiva, pylväät, pisteet + liukuva keskiarvo, jakauma, taulukko. Vastaus näyttää havaintorivin Kaikki/Sivut-muodossa `((1.12.2026 klo 09.00, Projekti: Tulos = 4))`; Vie havainnot lataa ne Markdownina.
- **Rupeama** korvaa nimen työskentelyistunto. Nimi on valinnainen; vanha oletusnimi muuttuu tyhjäksi luettaessa.
- **Kalenterilaatikko**: ei kahvaa eikä oletusnimeä, koko laatikko raahataan (hiiri heti, kosketus 0,28 s painalluksen jälkeen), roskakori vasemmassa alakulmassa. Kulmasta raahaus viereisille päiville tekee samanaikaiset erilliset rupeamat (`spread`).
- **Ketju** (valinnainen, oletuksena ei): rupeaman ikkunan Ketju-valinnalla rupeamat jakavat tehtävälistan. Kuittaus kirjataan sille rupeamalle ja päivälle, jolla se tehdään; muissa näkyy ”Tehty 1.12.”. Kun koko lista on tehty, ketjun rupeamat lukittuvat. Lukko koskee koko ketjua.
- Tallennusmuoto on yhä v1, lisäkentät: `surveys`, `responses`, `chartPrefs`, `templates[].subtasks`, `tasks[].checks`, `sessions[].chainId`, `sessions[].spread`. Vanhat varmuuskopiot luetaan.

## Testit

- 1.7: Node.js 130 tarkistusta (13 uutta: tila, avaimet, base64, muutoksen tunnistus päivän vaihtuessa, vientimerkki, ristiriitaikkuna). Chromium valetulla GitHubilla: tilan vaihto molempiin suuntiin, erillisyys, ensimmäinen synkka, haku, uudelleenlataus ilman turhaa muutosmerkkiä, ristiriita kumpaankin suuntaan, viallinen tiedosto, väärä avain. Leveydet 1440, 1280, 1024, 390 ja 320 px ilman vaakavieritystä.
- 1.6: Node.js 117 tarkistusta, Chromium 1440, 1280 ja 1024 px: matriisin täyttö.
- 1.5: Node.js 107 tarkistusta, Chromium: raahaus, ketju, kyselyn täyttö, tekstituonti, mittarisivu.

## Ei tarkistettu

- Oikea GitHub: synkka testattiin vain valetulla GitHub-rajapinnalla. Ensimmäinen oikea synkka luo `data/projektipoyta.json` vault123:een.
- Oikea iPad ja Safari: pikavienti jakovalikkoon, tilan vaihto kotinäytön kirjanmerkistä, raahaus sormella.
- Modern Web Guidance -haku: ei ajettu.

## Seuraava askel

- Emil: Holvi-tila → Asetukset → liitä avain → Synkkaa nyt. Kaksi kotinäytön kirjanmerkkiä: `…/projektipoyta/?tila=paikallinen` ja `…/projektipoyta/?tila=holvi`.

## Avoimet kysymykset

- Pitäisikö ketjun tehtävälistassa näkyä vain avoimet + tällä rupeamalla tehdyt (nyt näkyvät kaikki, tehdyt merkittyinä)?
- Kyselyt-apin erot (ks. SUUNNITELMA.md): yhteinen moottori, mutta täyttönäkymä ja vienti eroavat.

## Emilin kommentit

