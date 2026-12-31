# Appi-appi · Havainne

[Verkkoversio](https://kasibanaani.github.io/P-iv-kartta/havainne/) · [Ohje ja julkaisukomennot](README.md)

## 31.12.2026 · Ensimmäinen julkaisu

Muokkain toimii puhelimella ja tietokoneella. Aloitusprojektina on kuvitteellinen Polku. Projektivalikosta voi aloittaa tyhjästä. Alapalkin painikkeesta voi luoda ja avata sivun heti. Kaavakieli ja pilvisynkronointi eivät sisälly tähän versioon.

- Tämä sovellus on kansiossa `havainne/`. Saman kokoelman kansiot `appiappi/` ja `appien-suunnitteluappi/` ovat eri sovelluksia.
- Muokattavat lähteet ovat kansiossa `kehitys/src/`. Käyttöliittymä on tehty Reactilla. Vite ja `standalone.mjs` kokoavat yhden itsenäisen HTML-tiedoston. Säilytä myös mukana olevat lisenssit. Kopioi koottu tiedosto julkaisuun [ohjeen](README.md) mukaan.
- Projektit ovat paikallisesti IndexedDB-tietokannassa `appi-editor` (versio 1), kokoelmassa `editor`, avaimella `library`. Vientimuoto on `Appi-appi/1`. Esikatselusta siirrytään GitHub Pagesiin viemällä ja tuomalla JSON.
- Puhelimen kosketusalueita säädettiin siten, että tekstilaatikon keskeltä saa kiinni myös pienessä koossa. Selainohjeena Modern Web Guidance, form-factor-adaptation.
- Julkaistavan HTML-tiedoston Chromium-testit läpäisty tietokoneella leveyksillä 320, 390, 1280 ja 1440 px. Tarkistettu mm. tekstin muokkaus ja siirto, koon muuttaminen, linkitys, esikatselu, vierityssuunnan lukitus, SVG-tuonti ja projektitiedoston vienti ja tuonti.
- Seuraava koe on tekstin siirto, koon muuttaminen ja painikkeen linkittäminen oikealla iPhonella. Safarin näppäimistö, kosketustuntuma ja kotinäytöltä avaus ovat vielä tarkistamatta.

## Avoimet kysymykset

Ei julkaisuun liittyviä avoimia päätöksiä.
