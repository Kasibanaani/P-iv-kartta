# Appi-appi · Havainne

[Verkkoversio](https://kasibanaani.github.io/P-iv-kartta/havainne/) · [Ohje ja julkaisukomennot](README.md)

## 31.12.2026 · Koko näytön muokkaus ja apuviivat

Puhelimessa on yksi liikuteltava valikkopainike. Sen paikka tallentuu paikallisesti erillään projektista. Muokkaus ja esikatselu täyttävät saman selainikkunan. Tietokoneella laitekehys, yläpalkki ja sivupaneelit säilyvät. Näytön kierto ei kirjoita uusia mittoja projektiin. Tallennusmuoto säilyi.

- `FloatingMenu.jsx` ohjaa valikkopainiketta ja `layout.js` sovitusta. `guides.js` laskee neljännekset, kohdistukset, mittavastaavuudet, tasavälit ja 1:1-lukituksen. `Guides.jsx` näyttää merkinnät vedon aikana.
- Selainohjeena Modern Web Guidance, drag. Testikomento ajaa myös `geometry.test.mjs`-tiedoston.

## Perustiedot

Muokkain toimii puhelimella ja tietokoneella. Aloitusprojektina on kuvitteellinen Polku. Projektivalikosta voi aloittaa tyhjästä. Alapalkin painikkeesta voi luoda ja avata sivun heti. Kaavakieli ja pilvisynkronointi eivät sisälly tähän versioon.

- Tämä sovellus on kansiossa `havainne/`. Saman kokoelman kansiot `appiappi/` ja `appien-suunnitteluappi/` ovat eri sovelluksia.
- Muokattavat lähteet ovat kansiossa `kehitys/src/`. Käyttöliittymä on tehty Reactilla. Vite ja `standalone.mjs` kokoavat yhden itsenäisen HTML-tiedoston. Säilytä myös mukana olevat lisenssit. Kopioi koottu tiedosto julkaisuun [ohjeen](README.md) mukaan.
- Projektit ovat paikallisesti IndexedDB-tietokannassa `appi-editor` (versio 1), kokoelmassa `editor`, avaimella `library`. Vientimuoto on `Appi-appi/1`. Esikatselusta siirrytään GitHub Pagesiin viemällä ja tuomalla JSON.
- Julkaistavan HTML-tiedoston Chromium-testit läpäisty tietokoneella leveyksillä 320, 390, 1280 ja 1440 px. Tarkistettu mm. valikon liikuttaminen ja sulkeminen, kääntö, paikan säilyminen, neljännekset, samankokoisuus, ympyrään kohdistus, linkitys, esikatselu, vierityssuunnan lukitus, SVG-tuonti sekä projektitiedoston vienti ja tuonti.
- Seuraava koe on valikkopainikkeen siirto, apuviivojen tuntuma sekä muokkauksen ja esikatselun vertailu oikealla iPhonella. Safarin näppäimistö, kosketustuntuma ja kotinäytöltä avaus ovat vielä tarkistamatta.

## Avoimet kysymykset

Ei julkaisuun liittyviä avoimia päätöksiä.
