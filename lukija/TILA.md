# Lukija

**Versio 1.0 · 20.12.2026** · [Avaa Lukija](https://kasibanaani.github.io/P-iv-kartta/lukija/)

Oma mobiililukija. Pruju säilyy erikseen. Avaa esimerkkikirjan kartta ja kokeile molempia reittejä. Kirja ja artikkeli ovat sama tiedostomuoto. Uuden sisällön ohje yksityisessä Holvissa on ohjeet/lukija.md.

- Alapalkki avaa vasemmalta kirjaston. Sivunumero avaa sisällyksen. Nuolet ja sivuttaispyyhkäisy vaihtavat sivua teoksen sisällä. Valikot sulkeutuvat ulkoa. Yläreunassa turva-alue ja lisätila. Pystyselaus on oma vieritysalueensa. Vuorovaikutteisten osien päältä ei vaihdeta sivua pyyhkäisemällä.
- Kaavioissa tuetaan rajattua Mermaid flowchart TD/TB -syntaksia, enintään kaksi rinnakkaista solmua. Sivut, lisätiedot, nostot, polut, valinnat, jakauma, keskiarvo, vuorot, jako ja monivalinta. Esimerkit ovat keksittyjä. Ei ulkoisia kirjastoja.
- Tallennus lukija.v1, avain lukija:gh. Oma avain asetusten kautta. Ainoastaan nuolikehä käynnistää synkan. Keltainen kun tänään ei ole synkattu tai muutos odottaa. Punainen piste on virhe. Avain ja kokeiluarvot eivät siirry. Varmuuskopio sisältää omat kirjaukset, vastaukset ja kirjat ilman avainta.
- Holvin lukija/kirjat luetaan yhtenä tarkistettuna kokoelmana. Kirjaukset saavat yksilölliset JSON-tiedostot kommentit- ja muistiinpanot-kansioihin. Lukukohdat laitteittain. Synkka käyttää Git-tietokannan yhtä commitia ilman pakotusta. Ristiriidassa yritä uudelleen. Vanhat kirjaukset eivät poistu sisällön vaihtuessa. Avattu sivu ei tarkoita opittua.

## Tarkistukset

sh lukija/testit/aja.sh läpäisty. Sisältö, moni- ja yksivalinta, eleen suunta, virheelliset linkit, kielletty kaaviosyntaksi ja kahden laitteen jäljitelty GitHub-synkka ristiriitoineen. Selaintesti lukija/testit/selain.html käyttää eristettyä selainmuistia ja estettyä verkkokutsua. Valinnainen --selain tarvitsee Playwrightin ja Chromiumin. Paikallinen Chrome estyi. Modern Web Guidance -haku ei käynnistynyt, npx puuttui.

## Seuraava tarkistus

Testaa oikealla iPhonella yläreuna, näppäimistö, moniajo, vaakaeleet ja kotinäytön tila. Varmista käyttäjän omalla avaimella ensimmäinen synkka, paluu toisella laitteella ja käsin tehdyn sisältömuutoksen nouto. Ei kokeiltu käyttäjän avaimella.

## Emililtä
