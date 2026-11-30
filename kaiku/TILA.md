# Kaiku

**Versio 0.2.1** · **30.11.2026** · [Avaa Kaiku](https://kasibanaani.github.io/P-iv-kartta/kaiku/)

- Uudet kierrokset käyttävät oletuksena sekoitettua järjestystä. Sekoitus arpoo kierroksen kaikista rajaukseen sopivista korteista eri erissä. Eräjärjestys on yhä valittavissa ja keskeneräinen kierros jatkuu tallennetussa järjestyksessä.
- Jokaisella kortilla on sama kysymys: ”Haluaisinko nähdä jatkossa enemmän tämänsuuntaista sisältöä?” Ei, Neutraali ja Kyllä ovat samassa rivissä ja toimivat myös nuolinäppäimillä. Kirjasto suodattaa kortin viimeisimmän perumattoman vastauksen mukaan.
- Kaikki-apin sininen aksentti ja huurteiset pinnat sekä Sivujen Avenir Next järjestelmäfonttivaralla. Vaalea ja tumma ilme seuraavat laitteen asetusta.
- Kaiku lukee Holvin v1-korttierät ja kirjaa v2-vastaukset samaan erään. Vastausarvot ovat `kylla`, `ei` ja `neutraali`. Vanhat paikalliset kierrokset, odottavat tapahtumat ja varmuuskopiot voi avata. Muunnos ja tulkinta on kuvattu Holvissa: `projektit/kaiku-tiedostomuoto-v1.md` ja `projektit/merkityksellisyyden-suosittelualgoritmi.md`.
- Nykyisen oletusjärjestyksen selain- ja synkkatestit läpäistiin Chromiumilla viidellä leveydellä. Kortinlukija ja uuden kierroksen sekoitus tarkistettiin kahdeksan 50 kortin erän aineistolla. iPhonen ja käyttäjän oman Holvi-yhteyden synkkaa ei testattu.
- Edellisessä versiossa Chromium ja WebKit läpäisivät testit leveyksillä 320, 390, 820, 1280 ja 1440 px. Testeissä käytettiin paikallista GitHub-rajapinnan vastinetta ja tarkistettiin vanhan kierroksen palautus verkkokatkosta, uudessa muodossa tehty synkronointi, peruminen ja kirjaston suodatus. Oikealla iPhonella sekä nykyversion synkka käyttäjän tokenilla ovat vielä kokeilematta.
- Seuraava askel on uuden kierroksen kokeilu puhelimella. Mukautuva korttituotanto ja Peili ovat myöhempää kehitystä.

`sh kaiku/testit/aja.sh` ajaa Node- ja Playwright-testit. Päivitä HTML:n CSP-tiivisteet inline-skriptien muuttuessa. Järjestyksen valinnassa käytetään natiivia valikkoa (Modern Web Guidance, lomakkeet).
