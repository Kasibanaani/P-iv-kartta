# Kaiku

**Versio 0.1** · **30.11.2026** · [Avaa Kaiku](https://kasibanaani.github.io/P-iv-kartta/kaiku/)

- Lukutilassa näkyy yksi ajatus kerrallaan. Viisi arviointikysymystä, rajattu kierros, kyllä/ei/ohita, peruminen ja kirjanmerkki. Kirjastossa on haku ja suodatus kysymyksen, vastauksen tai kirjanmerkin mukaan.
- Kaiku lukee Holvin v1-erät. Sovellus tallentaa kierroksen ja odottavat tapahtumat IndexedDB:hen, jatkaa kesken jäänyttä kierrosta ja lähettää tapahtumat erissä samaan Markdown-tiedostoon SHA-tarkistuksella. GitHub-token syötetään Holvi-ikkunaan ja säilyy avoimen sivun muistissa.
- Selaintestit testipalvelimella korvaavat GitHub API:n. Suunnitelman esimerkit ja neljä Holvin oikeaa korttierää (yhteensä 200 korttia) läpäisivät lukijan validoinnin. Oikealla iPhonella käyttö ja ensimmäinen käyttäjän tokenilla tehty vastaussynkka odottavat kokeilua.
- Seuraava askel on ensimmäinen käyttökierros omalla tokenilla. Peili ja tekoälyn automaattinen analyysi kuuluvat myöhempään vaiheeseen.
- Tarkka tiedostomuoto ja suunnitelma löytyvät yksityisestä Holvista: `projektit/kaiku-tiedostomuoto-v1.md` ja `projektit/merkityksellisyyden-suosittelualgoritmi.md`.

`sh kaiku/testit/aja.sh` ajaa Node- ja Playwright-testit. Inline-skriptin muutoksen jälkeen päivitä HTML:n CSP-tiiviste skriptin täsmällisestä sisällöstä rivinvaihtoineen. Käyttöliittymässä käytettiin Modern Web Guidancen dialogi-, asettelu- ja saavutettavuusohjeita.
