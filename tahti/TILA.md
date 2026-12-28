# Tahti

[Avaa Tahti](https://kasibanaani.github.io/P-iv-kartta/tahti/)

## Tilanne 28.12.2026

Ensimmäinen GitHub-julkaisu. Tahti avautuu 90 päivän kuvitteellisella esimerkillä. Oma seuranta alkaa ilman kirjauksia. Puhelimen ja tietokoneen käyttöliittymät ovat samassa tiedostossa. Juoksijakuva, järjestelmäfontti, viivakuvakkeet, tummat pinnat ja alareunan palkki kuuluvat nykyiseen ilmeeseen.

- Asetuksista avautuvassa muokkaustilassa voi lisätä osa-alueita, avata sisäkkäisiä kortteja, valita 239 symbolista ja määrittää, mitä näytetään aamulla, päivän aikana ja kotisivulla. Valmis ottaa muutokset käyttöön. Peruuta antaa mahdollisuuden hylätä ne.
- Ryhmän painot jaetaan sen pisteytettyjen lasten kesken. Lukitut osuudet säilyvät muiden osuuksien muuttuessa. Määrä, jakso, laskutapa, piirretty pistekäyrä ja paino vaikuttavat päiväpisteisiin. Tavoitteiden muutokset tulevat voimaan samana päivänä. Aikaisempien päivien laskusäännöt säilyvät ja jälkikirjaus korjaa historian.
- Keskiarvolle voi valita 1–365 päivän jakson tai painottaa 1, 2, 3, 7, 30, 90 ja 365 päivän keskiarvoja. Tyhjiä havaintoja ei lueta nolliksi. Painotus ja kaava voivat viitata muihin kortteihin. Kotisivulle voi valita myös rengasrivejä, 1–3 rinnakkain.
- Yläpalkin nuolikehä avaa Holvi-yhteyden tai tarkistaa tilanteen heti. Vain oman seurannan tiedot siirtyvät yksityiseen Holviin tiedostoon `data/tahti.json`. Muutokset lähetetään noin 3,5 sekunnin tauon jälkeen, jos automaattinen synkronointi on valittu. Avoin sivu tarkistaa Holvin noin 45 sekunnin välein. Eri kirjaukset yhdistetään yhteisen lähtötilanteen avulla. Päällekkäiset muutokset edellyttävät valintaa. Tavoitepuu ja asetukset vertaillaan yhtenä kokonaisuutena.
- Avain on Tahdin oma. Säilyttäminen selaimessa on valinnaista. Saman alkuperän sivut jakavat selaimen tallennustilan. Henkilökohtaiset tiedot ovat Holvissa ja sen Git-historiassa selväkielisinä. Suositus on rajata avain vain Holviin. Varmuuskopio ja tuonti toimivat JSON-tiedostona tai tekstinä. Ota kopio ennen siirtoa tai tallennusmuodon vaihtoa.

## Kehitys

Julkaistava `index.html` sisältää kuvan, tyylit ja koodin. Kirjastoja ei haeta verkosta käytön aikana. Lisenssit ovat tiedostossa `LISENSSIT.txt`. Tee muutokset kansiossa `kehitys/src`. Käytä Node 24:ää ja lukittuja riippuvuuksia. Aja kansiossa `tahti/kehitys` ensin `npm ci`, sitten `npm run julkaisu`. Komento rakentaa ja kopioi yhden HTML-tiedoston ylemmälle tasolle. Repon juuresta `sh tahti/testit/aja.sh` testaa sen. Selaintestit käyttävät Pythonin Playwrightia ja Chromiumia, jonka polun voi antaa muuttujassa `CHROMIUM`.

- `tree.ts`, `distribution.ts`, `curve.ts` ja `windows.ts` laskevat tavoitteet. `meters.ts` ja `formula.ts` käsittelevät omat mittarit ja kaavat.
- `creator.tsx`, `goal-controls.tsx`, `ring-ui.tsx` ja `branches.css` sisältävät korttien ja painojen käyttöliittymän. Käyttötila on omana näkymänään.
- `storage.ts`, `vault.ts` ja `vault-ui.tsx` käsittelevät paikallisen tallennuksen, tuonnin ja synkronoinnin. Selaimen aiemmat avaimet ja tilat säilyvät.

## Tarkistukset ja jatko

Laskennan ja tallennuksen 26 testiä läpäisty. Tietokoneella Chromiumissa testattiin kortit, käyrät, järjestys, symbolit, tallennus, peruutus ja kahden profiilin synkronointi jäljitellyllä GitHubilla leveyksillä 320, 390, 1280 ja 1440 px. Selainohjetyökalun ajo estyi ympäristön hyväksyntätarkistuksessa.

Oikeaa Holvia, fyysistä iPhonea, Safarin kotinäyttöä ja laitteen kosketustuntumaa ei testattu. Seuraava tarkistus on uuden kirjauksen siirtyminen kahden oikean laitteen välillä. Avoinna ovat myöhemmät toiveet kuvan tyylistä ja sinivihreän sävystä. Nykyinen ilme säilytettiin.

## Emilin kommentit
