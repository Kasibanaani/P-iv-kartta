# Projektipöytä

**Versio 1.6** · **2.12.2026** · [Avaa Projektipöytä](https://kasibanaani.github.io/P-iv-kartta/projektipoyta/)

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

- 1.6: Node.js 117 tarkistusta (10 uutta matriisille). Chromium 1440, 1280 ja 1024 px: matriisin täyttö, uudelleennapautus tyhjentää, vastattu/seuraava rivi, tulos lasketaan pisteistä, erillinen näyttö.
- Node.js: 107 tarkistusta (`sh projektipoyta/testit/aja.sh`), uusia 28: kaavat, Markdown- ja JSON-tuonti, alitehtävien esto, arkistointi ja aikaleima, havaintorivi, mittarit ja kaaviot, ketju ja lukitus, monipäiväraahaus, vanhan varmuuskopion luku.
- Chromium (tietokoneselain) 1440, 1280 ja 1024 px: laatikon raahaus hiirellä, kulmaraahaus kolmelle päivälle, ketjun valinta, kyselyn täyttö ja OK, tekstituonti, alitehtävän lisäys, mittarisivu. Kosketusraahaus kokeiltu vain synteettisillä kosketustapahtumilla.

## Ei tarkistettu

- Oikea iPad ja Safari: pitkän painalluksen raahaus, vierityksen esto raahauksen aikana ja kulmaraahaus sormella.
- Modern Web Guidance -haku estyi tässä ympäristössä, joten sitä ei käytetty.

## Seuraava askel

- Emil kokeilee iPadilla: rupeaman siirto, kulmaraahaus päiville, ketju ja kyselyn täyttö tehtävästä.

## Avoimet kysymykset

- Pitäisikö ketjun tehtävälistassa näkyä vain avoimet + tällä rupeamalla tehdyt (nyt näkyvät kaikki, tehdyt merkittyinä)?
- Kyselyt-apin erot (ks. SUUNNITELMA.md): yhteinen moottori, mutta täyttönäkymä ja vienti eroavat.

## Emilin kommentit

