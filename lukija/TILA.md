# Lukija

**Versio 1.1 · 20.12.2026** · [Avaa Lukija](https://kasibanaani.github.io/P-iv-kartta/lukija/)

Oma mobiililukija. Pruju säilyy erikseen. Avaa esimerkkikirjan kartta ja kokeile molempia reittejä. Kirja ja artikkeli ovat sama tiedostomuoto. Uuden sisällön ohje yksityisessä Holvissa on ohjeet/lukija.md.

- Kirjakuvake ja kirjan nimi avaavat kirjaston. Valitse kirja nähdäksesi vain sen sisällyksen. Luvun nimi ja sivunumero avaavat luettavan kirjan sisällyksen. Kaareva nuoli vie edelliseen lukukohtaan myös kirjasta toiseen saman istunnon aikana. Suorat nuolet ja vaakapyyhkäisy seuraavat kirjan järjestystä. Pyyhkäisy toimii myös harjoitusten vapailla alueilla. Painikkeet ja säätimet käsittelevät omat eleensä.
- Kaavioissa tuetaan rajattua Mermaid flowchart TD/TB -syntaksia, enintään kaksi rinnakkaista solmua. Sivut, lisätiedot, nostot, polut, valinnat, jakauma, keskiarvo, vuorot, jako ja monivalinta. Noston valinnainen pylvaat näyttää 1–8 vaakapylvästä. Yhteinen 0–100 % säädin voi muuttaa arvoja lineaarisesti kahden arvon välillä. Aiempi versio näyttää noston tekstin. Esimerkit ovat keksittyjä. Ei ulkoisia kirjastoja.
- Tallennus lukija.v1, avain lukija:gh. Oma avain asetusten kautta. Nuolikehä synkkaa heti. Keltainen, jos tänään ei ole synkattu tai viime synkasta on tunti. Avaimella automaattinen synkka oletuksena silloin, kun Lukija on näkyvissä ja synkka ajankohtainen. Valikosta Holvi ja avain voi kytkeä sen pois. Virheen jälkeen vähintään viiden minuutin tauko automaattihaussa. Punainen piste on virhe. Avain ja kokeiluarvot eivät siirry. Varmuuskopio sisältää omat kirjaukset, vastaukset ja kirjat ilman avainta.
- Holvin lukija/kirjat luetaan yhtenä tarkistettuna kokoelmana. Kirjaukset saavat yksilölliset JSON-tiedostot kommentit- ja muistiinpanot-kansioihin. Lukukohdat laitteittain. Synkka käyttää Git-tietokannan yhtä commitia ilman pakotusta. Ristiriidassa yritä uudelleen. Vanhat kirjaukset eivät poistu sisällön vaihtuessa. Avattu sivu ei tarkoita opittua.

## Tarkistukset

sh lukija/testit/aja.sh läpäisty. Mukana synkkaväli ja vuorokauden vaihto, pylväiden rajat, sisältö, koe, eleen suunta ja kahden laitteen jäljitelty GitHub-synkka ristiriitoineen. Eristetyssä DOM-testissä tarkistettu lisäksi kirjastotasot, paluu vierityskohtaan, kirjan vaihto, automaattinen synkka, asetukset ja painikkeen väri. Playwrightin paikallinen Chrome keskeytyi käynnistyksessä. Selaintesti lukija/testit/selain.html käyttää eristettyä selainmuistia ja estettyä verkkokutsua. Modern Web Guidance tarkistettu.

## Seuraava tarkistus

Testaa oikealla iPhonella yläreuna, näppäimistö, moniajo, vaakaeleet ja kotinäytön tila. Varmista käyttäjän omalla avaimella ensimmäinen synkka, paluu toisella laitteella ja käsin tehdyn sisältömuutoksen nouto. Ei kokeiltu käyttäjän avaimella.

## Emililtä
