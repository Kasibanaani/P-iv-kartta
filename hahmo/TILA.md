# Hahmo 1.0.1 · 20.12.2026

[Avaa Hahmo](https://kasibanaani.github.io/P-iv-kartta/hahmo/)

Korjattu 20.12.2026. Asetusikkunan pointerdown-käsittelijä palautti false sisäpuolen painalluksista ja perui selaimen oman kohdistuksen. Kuuntelija sallii nyt tavallisen napautuksen. Tyhjä GitHub-avainkenttä saa kohdistuksen heti, jos avainta ei ole tallennettu. Tallennusmuoto ja avaimen käsittely pysyvät ennallaan.

Oma selainappi, yksi index.html. Lukijan sävyt, järjestelmäfontti, kelluva alapalkki, tumma ja vaalea teema. Avaustilan harjoituskartasta syntyy oma kopio vasta muokatessa. Karttavalikosta voi aloittaa tyhjän kartan.

## Käyttö

- Napauta ruutua. Reunaplussa jatkaa tai vedetään kohteeseen. Toisella napautuksella muokataan tekstiä. Nuoleen saa nimen ja perustelut. Ruutuun tai nuoleen voi liittää alikartan. Käsin siirtäminen lukitsee sijainnit, Järjestä palauttaa automaattisen asettelun. Sovita, nipistys, rulla, kumoa ja tee uudelleen. Esityksessä muokkauspainikkeet väistyvät.
- Valikossa on ohje, uuden nimen antaminen, rajattu Mermaid-tekstimuokkaus ja nuolirivit, SVG, PNG, yhden kartan .canvas ja koko aineiston JSON-varmuuskopio sekä tuonti tekstinä tai tiedostosta. Ota varmuuskopio ennen tallennusmuodon vaihtamista.
- Paikallinen hahmo.v1, teema ja synkronointivalinta erikseen. Nuolikehä avaa Holvi-asetukset. Oma rajattu avain tallentuu laitteelle erillään varmuuskopiosta. Tiedosto data/hahmo.json yksityisessä Holvissa, versio 1. Lue Holvin ohjeet ennen aineistomuutoksia. Ei henkilötietoja julkiseen repoon.
- Automaattinen tarkistus etualalla 45 s välein, muokkauksen lähetys tauon jälkeen, myös käsin. Ulkoinen versio hyväksytään esikatselusta. Jos laitteella on keskeneräistä työtä, paikalliset kartat säilytetään erillisinä kopioina. Kirjoitus lukuversion SHA:lla. Ei jatkuvaa ruudunjakoa. Synkka rajattu alle 950 kt:n aineistoon.

## Tarkistettu

- 1.0.1. Vika toistui sekä Chromiumissa että WebKitissä. Selainkoe siirtää kohdistuksen pois avainkentästä, napauttaa sitä uudelleen ja kirjoittaa testiavaimen näppäimistöllä. Aiempi fill-kutsu ohitti kohdistusvirheen. Modern Web Guidance – dialog.

- sh hahmo/testit/aja.sh Python Playwrightilla. Chromium ja WebKit 26.5, 320, 390, 820, 1280 ja 1440 px. Käytössä erikseen asennettu Chromium (CHROMIUM-ympäristömuuttuja). Testit käyttävät selaimeen rajattua GitHub-jäljitelmää. Tallennus ja paluu, muokkaus ja sävyt, alikartta, kartan vaihto, raahaus, nuoli, tekstimuoto, kumous, vienti, tuonti, esitys ja synkan molempien versioiden säilytys. Modern Web Guidance – drag ja dialog.
- Oikea iPhone ja iPad, Safarin näppäimistö, monisormieleet ja lataukset sekä henkilökohtaisella avaimella tehtävä synkka jäävät laitekokeeseen. Seuraavaksi arvioi vapaasti aseteltujen suurten kaavioiden nuolireitit. Nykyiset reitit eivät väistä kaikkia päällekkäisyyksiä. Mermaid-tuki koskee ohjeen osajoukkoa. Interaktiivinen laskenta, aikajana ja PowerPoint-vienti eivät kuulu tähän versioon.
