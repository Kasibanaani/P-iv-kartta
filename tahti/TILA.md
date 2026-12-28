# Tahti

[Avaa Tahti](https://kasibanaani.github.io/P-iv-kartta/tahti/)

## Tilanne 28.12.2026

Toinen kokeiluversio. Ulkoasu, juoksijakuva, alavalikko ja 90 päivän kuvitteellinen demo säilyvät. Oma seuranta alkaa ilman esimerkkikirjauksia.

- Tavoitteet-välilehdellä napautus avaa kehityksen ja alakortit samaan listaan. Kynä avaa kortin muokkauksen, myös päivän mittareille. Uuden kortin voi kirjata itse tai laskea lähteistä. Ensimmäinen uuden korttimuokkaimen tallennus muuntaa vanhojen ryhmien painot nimetyiksi laskennan lähteiksi. Sen jälkeen siirto tai uuden alakortin lisääminen ei muuta pisteitä. Uuden lähteen voi ottaa mukaan ylemmän kortin kynästä. Vanha ryhmämuokkain on käytettävissä asetuksissa vain ennen muunnosta.
- Valitse kortista kirjaamistapa, päivän havaintojen käsittely, kuittaus ja ajanotto. Näytettävän arvon lisäksi voi seurata pisteitä. Tavoitteen summa, keskiarvo tai painotetut keskiarvot ja oma pistekäyrä ovat samassa kortissa. Laskentaan voi poimia arvoja, pisteitä, aikomuksia, kestoja ja toisia laskuja. Asetuksissa voi edelleen järjestää etusivun ja renkaat.
- Alapalkin plussasta avautuvat Aamu, Päivä, Salitreeni, Ilta ja Kaikki. Näkymien sisältö ja järjestys ovat muokattavissa, omia saa lisätä. Etusivun ehdotus ja osioiden näkyvyys määritetään erikseen. Päivän ominaisuuksissa voi asettaa viikonpäivät, vuoroviikot ja omat poikkeukset. Näkymiä saa avata myös ehdotusaikojen ulkopuolella.
- Aion ei kuittaa toteumaa. Samalle päivälle kirjattu tieto näkyy kaikissa näkymissä. Liukusäädin tallentuu irrotettaessa. Usean havainnon mittarilla voi kirjata tai korjata yksittäisen havainnon. Päiväkirjassa on aikajana. Ajastin säilyy uudelleen lataamisen yli. Ajat kohdistuvat aloituspäivälle.
- Holvin uusi tiedostoversio on 2. Tahti lukee myös version 1 ja vanhat paikalliset tiedot. Ota JSON-kopio ennen päivitystä ja lataa uusi versio kaikilla laitteilla ennen synkronointia.
- Yläpalkin nuolikehä avaa Holvi-yhteyden tai tarkistaa tilanteen heti. Vain oman seurannan tiedot siirtyvät yksityiseen Holviin tiedostoon `data/tahti.json`. Muutokset lähetetään noin 3,5 sekunnin tauon jälkeen, jos automaattinen synkronointi on valittu. Avoin sivu tarkistaa Holvin noin 45 sekunnin välein. Eri kirjaukset yhdistetään yhteisen lähtötilanteen avulla. Päällekkäiset muutokset edellyttävät valintaa. Tavoitepuu ja asetukset vertaillaan yhtenä kokonaisuutena.
- Avain on Tahdin oma. Säilyttäminen selaimessa on valinnaista. Saman alkuperän sivut jakavat selaimen tallennustilan. Henkilökohtaiset tiedot ovat Holvissa ja sen Git-historiassa selväkielisinä. Suositus on rajata avain vain Holviin. Varmuuskopio ja tuonti toimivat JSON-tiedostona tai tekstinä. Ota kopio ennen siirtoa tai tallennusmuodon vaihtoa.

## Kehitys

Julkaistava `index.html` sisältää kuvan, tyylit ja koodin. Kirjastoja ei haeta verkosta käytön aikana. Lisenssit ovat tiedostossa `LISENSSIT.txt`. Tee muutokset kansiossa `kehitys/src`. Käytä Node 24:ää ja lukittuja riippuvuuksia. Aja kansiossa `tahti/kehitys` ensin `npm ci`, sitten `npm run julkaisu`. Komento rakentaa ja kopioi yhden HTML-tiedoston ylemmälle tasolle. Repon juuresta `sh tahti/testit/aja.sh` testaa sen. Selaintestit käyttävät Pythonin Playwrightia ja Chromiumia, jonka polun voi antaa muuttujassa `CHROMIUM`.

- `tree.ts`, `distribution.ts`, `curve.ts` ja `windows.ts` laskevat tavoitteet. `meters.ts` ja `formula.ts` käsittelevät omat mittarit ja kaavat.
- `library.tsx`, `metric-edit.tsx`, `goal-controls.tsx` ja `next.css` sisältävät korttinäkymän. `creator.tsx` ja `ring-ui.tsx` hoitavat yleiset asetukset.
- `views.ts`, `view-editor.tsx` ja `daily.tsx` hoitavat kirjausnäkymät ja säännöt. `controls.tsx`, `entries.ts` ja `move-log.ts` käsittelevät kirjaukset, havainnot ja ajastimet.
- `storage.ts`, `vault.ts` ja `vault-ui.tsx` käsittelevät paikallisen tallennuksen, tuonnin ja synkronoinnin. Selaimen aiemmat avaimet ja tilat säilyvät.

## Tarkistukset ja jatko

34 laskenta- ja tallennustestiä läpäisty. Tietokoneella Chromiumissa testattiin 320, 390, 1280 ja 1440 px, myös kortin kynä, painot, rengas, kirjausnäkymän rakentaminen, aikomus, jaettu uniarvo, ajastimen säilyminen ja synkronointi kahden testiprofiilin välillä jäljitellyllä GitHubilla. Edellisen julkaisun paikalliset testitiedot säilyivät päivityksessä. Kosketuspainallus, monivalinta, keskiarvon päivitys ja siirto Holvin tiedostomuotoon tarkistettiin testitiedoilla. Modern Web Guidance -työkalun ajo estyi ympäristön hyväksyntätarkistuksessa.

Oikeaa Holvia, fyysistä iPhonea, Safarin kotinäyttöä tai kosketustuntumaa ei testattu. Tarkista seuraavaksi toisella laitteella synkattu kirjaus ja käyttö salilla. Kokeilussa kannattaa arvioida etenkin korttien pituutta, laskutavan selkeyttä ja Ilta-näkymän automatiikkaa. Valmiiden hyvinvointimittarien kirjaustapavalikoima on suppeampi niiden yhteisten tietokenttien vuoksi.

## Emilin kommentit
