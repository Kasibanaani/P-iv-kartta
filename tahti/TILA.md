# Tahti

[Avaa Tahti](https://kasibanaani.github.io/P-iv-kartta/tahti/)

## Tilanne 28.12.2026

[Avaa tietokoneen tavoitetaulukko](https://kasibanaani.github.io/P-iv-kartta/tahti/?nakyma=taulukko). Oma seuranta alkaa ilman esimerkkikirjauksia. Esimerkkitilassa on 90 kuvitteellista päivää.

- Tietokoneella vähintään 960 px leveässä ikkunassa Tavoitteet → Muokkaa taulukkona avaa rinnakkaiset taulukot. Jakajan asento muistetaan selaimessa. Vasemman listan tunnisteet ja järjestys ovat riippumattomia laskuista. Oikean yläkulman tunnistekuvakkeesta voi luoda ja yhdistää tunnisteita. Puhelimen kortit ja aiemmat kirjausnäkymät käyttävät edelleen vanhaa ryhmittelyä.
- Valitse laskettu kortti tai Uusi lasku. P tai Poimi lähteitä lukitsee kortin oikealle. Klikkaa vasemmalta tietoa tai vedä se oikealle. Voit vaihtaa suodatusta ja poimia samalta kortilta useita tietoja. P tai Esc lopettaa poiminnan. Kehäviittaukset estetään. Tavallinen teksti kirjoitetaan tekstikenttään myös P-näppäimellä.
- Jokaisella lähteellä on oma liukuva jakso ja laskutapa. Rivin nimestä avautuvat jaksopainikkeet, siirto ja asteikko. Pisteet sisältävät lähteen oman pistekäyrän. Paino kuuluu yksittäiseen laskuun. Vedä prosenttia tai kaksoisnapsauta ja kirjoita. Laskentatavan alla on esikatselu valituilla asetuksilla. Aiemman historian pisteet säilyvät päiväkohtaisten sääntöjen mukaan.
- Tab vaihtaa solua, Enter siirtyy alas, Ctrl + Enter lisää rivin ja Ctrl + Z kumoaa. Rivivalinnalla voi muuttaa useita rivejä kerralla. Taulukkolaskennasta voi liittää nimen, tavoitteen ja päivät sarkaimin eroteltuna olemassa oleville riveille. Kopio saa oman kirjaushistorian.
- Tallenna muutokset hyväksyy luonnoksen. Muokkaustilasta avattu taulukko siirtää muutokset ensin asetuksiin, jotka hyväksytään Valmis-painikkeella. Synkronointi odottaa muokkauksen ajan. Päivitä kaikki laitteet ennen uusien laskutapojen käyttöä.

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
- `goal-workspace.tsx`, `goal-table.ts` ja `goal-grid.css` sisältävät taulukon. `composition.ts`, `source-table.tsx` ja `composition.css` hoitavat poiminnan, tunnisteet, laskun lähteet ja esikatselun. `meters.ts` ja `windows.ts` laskevat lähteiden arvot.
- `library.tsx`, `metric-edit.tsx`, `goal-controls.tsx` ja `next.css` sisältävät korttinäkymän. `creator.tsx` ja `ring-ui.tsx` hoitavat yleiset asetukset.
- `views.ts`, `view-editor.tsx` ja `daily.tsx` hoitavat kirjausnäkymät ja säännöt. `controls.tsx`, `entries.ts` ja `move-log.ts` käsittelevät kirjaukset, havainnot ja ajastimet.
- `storage.ts`, `vault.ts` ja `vault-ui.tsx` käsittelevät paikallisen tallennuksen, tuonnin ja synkronoinnin. Selaimen aiemmat avaimet ja tilat säilyvät.

## Tarkistukset ja jatko

46 laskenta- ja tallennustestiä läpäisty. Chromiumissa tarkistettiin 320, 390, 1280 ja 1440 px, myös kortit, kirjaus, näkymät, ajastin ja synkronointi jäljitellyllä GitHubilla. Taulukkoa kokeiltiin myös 960 ja 1024 px leveydessä. Selaintesteissä tarkistettiin P, raahaus, lukitus, saman lähteen eri jaksot ja painokäyrän säilyminen, tunniste, palstaleveyden säilyminen, kaava, tallennus ja peruminen. Edellisen version 90 esimerkkipäivää, muokattu tavoite ja painot säilyivät. Modern Web Guidance -työkalun ajo estyi ympäristön hyväksyntätarkistuksessa.

Oikeaa Holvia, fyysistä iPhonea, Safarin kotinäyttöä tai kosketustuntumaa ei testattu. Kokeile seuraavaksi omalla tietokoneella lähteiden poimintaa ja painojen vetoa. Näkyykö tärkein tieto riittävän selvästi pitkillä lähdenimillä ja monen rivin laskuissa?

## Emilin kommentit
