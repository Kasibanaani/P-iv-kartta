# Tahti

[Avaa Tahti](https://kasibanaani.github.io/P-iv-kartta/tahti/)

## Tilanne 28.12.2026

Kolmas kokeiluversio. [Avaa tietokoneen tavoitetaulukko](https://kasibanaani.github.io/P-iv-kartta/tahti/?nakyma=taulukko). Ulkoasu, juoksijakuva, alavalikko ja 90 päivän kuvitteellinen demo säilyvät. Oma seuranta alkaa ilman esimerkkikirjauksia.

- Tietokoneella vähintään 960 px leveässä ikkunassa Tavoitteet → Muokkaa taulukkona avaa koko ruudun editorin. Sama näkymä löytyy asetuksista. Pisteytys, Kirjaus ja Näkyvyys vaihtavat sarakkeita. Rivin tarkat asetukset, kaavat ja käyrät näkyvät vieressä. Kapeammalla näytöllä säilyvät kortit.
- Tab vaihtaa solua, Enter siirtyy alas, Ctrl + Enter lisää rivin ja Ctrl + Z kumoaa. Rivivalinnalla voi asettaa usean tavoitteen määrät, jaksot tai näkyvyyden kerralla. Taulukkolaskennasta voi liittää nimen, tavoitteen ja päivät sarkaimin eroteltuna olemassa oleville riveille. Kopio saa oman kirjaushistorian. Paino-sarake koskee ylätason painotetun laskun lähteitä. Liitä ottaa uuden lähteen mukaan.
- Tallenna muutokset hyväksyy luonnoksen. Muokkaustilasta avattu taulukko siirtää muutokset ensin asetuksiin, jotka hyväksytään Valmis-painikkeella. Synkronointi odottaa muokkauksen ajan. Tallennusmuoto ja aiemmat kirjaukset säilyvät.
- Tavoitteet-välilehdellä napautus avaa kehityksen ja alakortit samaan listaan. Kynä avaa kortin muokkauksen, myös päivän mittareille. Uuden kortin voi kirjata itse tai laskea lähteistä. Ensimmäinen tallennus korttimuokkaimesta tai taulukosta muuntaa vanhojen ryhmien painot nimetyiksi laskennan lähteiksi. Sen jälkeen siirto tai uuden alakortin lisääminen ei muuta pisteitä. Uuden lähteen voi ottaa mukaan ylemmän kortin kynästä. Vanha ryhmämuokkain on käytettävissä asetuksissa vain ennen muunnosta.
- Valitse kortista kirjaamistapa, päivän havaintojen käsittely, kuittaus ja ajanotto. Näytettävän arvon lisäksi voi seurata pisteitä. Tavoitteen summa, keskiarvo tai painotetut keskiarvot ja oma pistekäyrä ovat samassa kortissa. Laskentaan voi poimia arvoja, pisteitä, aikomuksia, kestoja ja toisia laskuja. Asetuksissa voi edelleen järjestää etusivun ja renkaat.
- Alapalkin plussasta avautuvat Aamu, Päivä, Salitreeni, Ilta ja Kaikki. Näkymien sisältö ja järjestys ovat muokattavissa, omia saa lisätä. Etusivun ehdotus ja osioiden näkyvyys määritetään erikseen. Päivän ominaisuuksissa voi asettaa viikonpäivät, vuoroviikot ja omat poikkeukset. Näkymiä saa avata myös ehdotusaikojen ulkopuolella.
- Aion ei kuittaa toteumaa. Samalle päivälle kirjattu tieto näkyy kaikissa näkymissä. Liukusäädin tallentuu irrotettaessa. Usean havainnon mittarilla voi kirjata tai korjata yksittäisen havainnon. Päiväkirjassa on aikajana. Ajastin säilyy uudelleen lataamisen yli. Ajat kohdistuvat aloituspäivälle.
- Holvin tiedostoversio on 2. Tahti lukee myös version 1 ja vanhat paikalliset tiedot. Lataa uusi versio kaikilla laitteilla ennen synkronointia.
- Yläpalkin nuolikehä avaa Holvi-yhteyden tai tarkistaa tilanteen heti. Vain oman seurannan tiedot siirtyvät yksityiseen Holviin tiedostoon `data/tahti.json`. Muutokset lähetetään noin 3,5 sekunnin tauon jälkeen, jos automaattinen synkronointi on valittu. Avoin sivu tarkistaa Holvin noin 45 sekunnin välein. Eri kirjaukset yhdistetään yhteisen lähtötilanteen avulla. Päällekkäiset muutokset edellyttävät valintaa. Tavoitepuu ja asetukset vertaillaan yhtenä kokonaisuutena.
- Avain on Tahdin oma. Säilyttäminen selaimessa on valinnaista. Saman alkuperän sivut jakavat selaimen tallennustilan. Henkilökohtaiset tiedot ovat Holvissa ja sen Git-historiassa selväkielisinä. Suositus on rajata avain vain Holviin. Varmuuskopio ja tuonti toimivat JSON-tiedostona tai tekstinä. Ota kopio ennen siirtoa tai tallennusmuodon vaihtoa.

## Kehitys

Julkaistava `index.html` sisältää kuvan, tyylit ja koodin. Kirjastoja ei haeta verkosta käytön aikana. Lisenssit ovat tiedostossa `LISENSSIT.txt`. Tee muutokset kansiossa `kehitys/src`. Käytä Node 24:ää ja lukittuja riippuvuuksia. Aja kansiossa `tahti/kehitys` ensin `npm ci`, sitten `npm run julkaisu`. Komento rakentaa ja kopioi yhden HTML-tiedoston ylemmälle tasolle. Repon juuresta `sh tahti/testit/aja.sh` testaa sen. Selaintestit käyttävät Pythonin Playwrightia ja Chromiumia, jonka polun voi antaa muuttujassa `CHROMIUM`.

- `tree.ts`, `distribution.ts`, `curve.ts` ja `windows.ts` laskevat tavoitteet. `meters.ts` ja `formula.ts` käsittelevät omat mittarit ja kaavat.
- `goal-workspace.tsx`, `goal-table.ts` ja `goal-grid.css` sisältävät taulukon. Kortti ja taulukko jakavat kirjaamistavan ja laskennan muokkauksen.
- `library.tsx`, `metric-edit.tsx`, `goal-controls.tsx` ja `next.css` sisältävät korttinäkymän. `creator.tsx` ja `ring-ui.tsx` hoitavat yleiset asetukset.
- `views.ts`, `view-editor.tsx` ja `daily.tsx` hoitavat kirjausnäkymät ja säännöt. `controls.tsx`, `entries.ts` ja `move-log.ts` käsittelevät kirjaukset, havainnot ja ajastimet.
- `storage.ts`, `vault.ts` ja `vault-ui.tsx` käsittelevät paikallisen tallennuksen, tuonnin ja synkronoinnin. Selaimen aiemmat avaimet ja tilat säilyvät.

## Tarkistukset ja jatko

40 laskenta- ja tallennustestiä läpäisty. Chromiumissa testattiin 320, 390, 1280 ja 1440 px, myös kortit, kirjaus, näkymät, ajastin ja synkronointi jäljitellyllä GitHubilla. Taulukkoa testattiin myös 960, 1024 ja 1215 px leveydessä. Edellisen version 90 esimerkkipäivää säilyivät, kun Salitreenin laskutavaksi vaihdettiin oma kaava. Uusi taulukkotesti kattaa näppäimistön, monirivisen liittämisen, yhteismuokkauksen, painot, kirjaamistavat, näkyvyyden, kopioinnin, kumoamisen, tallennuksen ja perumisen. Modern Web Guidance -työkalun ajo estyi ympäristön hyväksyntätarkistuksessa.

Oikeaa Holvia, fyysistä iPhonea, Safarin kotinäyttöä tai kosketustuntumaa ei testattu. Valmiiden hyvinvointimittarien kirjaamistapavalikoima on suppeampi niiden yhteisten tietokenttien vuoksi. Kokeile seuraavaksi omalla tietokoneella usean tavoitteen asettamista kerralla. Tarvitaanko näkyvien sarakkeiden oma valinta tai usean uuden rivin luonti suoraan liitettäessä?

## Emilin kommentit
