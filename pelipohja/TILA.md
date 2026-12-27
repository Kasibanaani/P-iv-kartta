# Pelipohja

**Versio 1.0.0 · 27.12.2026** · [Avaa peli](https://kasibanaani.github.io/P-iv-kartta/pelipohja/) · [Moottorisopimus](MOOTTORI.md)

## Tila

Pelattava idealaboratorio. Valitse projekti ja paina **Pelaa**. Vasemmalla peukalolla liikut, napautuksella oikaiset kameran. A/M vaihtaa automaatti- ja käsikameran välillä. Kartta pysäyttää pelin. **Säädä** avaa hahmon, liikkeen, kameran, toimintojen ja ilmeen valinnat. Valikko sulkeutuu myös ympäriltä napauttamalla. Koti palauttaa projekteihin. Jatka säilyttää pelitilanteen samalla sivulla.

- **Koealue**. Napauta oikealta lyödäksesi eteen. Vedä suuntaan ja vapauta ampuaksesi valopulssin. Jos molemmat ovat pois, juokse renkaiden läpi.
- **Pihafutis**. Oikean puolen napautus syöttää parille, joka palauttaa pallon. Pyyhkäise kohti jompaakumpaa maalia ja vapauta. Lyhyt harjoitus ilman vastustajia.
- **Tietokone**. WASD liikuttaa, E napauttaa ja välilyönti toimii eteenpäin. Nuolinäppäin tai hiiren veto tähtää. Q suuntaa kameran, M avaa kartan ja Esc tauon.

## Projektit ja tallennus

**Uusi** luo oman projektin pohjan oletuksilla. Esikatselun **…** avaa nimeämisen, kopion, JSON-viennin ja peliohjeet. Tuonti tiedostona tai tekstinä. Identtinen tuonti valitsee vanhan projektin. Saman tunnuksen eri sisältö voidaan tuoda erillisenä kopiona.

Asetukset ja valittu projekti säilyvät laitteella avaimessa `pelipohja.v1`. Ota JSON-varmuuskopio ennen tallennusmuodon vaihtoa. Kokeiden sijoittelu ja tulokset alkavat alusta uudella sivulla. Palvelutyöntekijä välimuistittaa vain oman sovelluksen kuoren ensimmäisellä verkkokäynnillä.

**Holvi → Synkronoi** vertaa kaikkien projektien versiot ja siirtää muutokset molempiin suuntiin. Tee tämä ennen laitteen vaihtoa sekä avatessasi toisen laitteen. Käytä yksityiseen kohderepoon rajattua GitHub-avainta (Contents, luku ja kirjoitus). Avain säilyy vain avoimen sivun muistissa. Tiedostot ovat polussa `data/pelipohja/<id>.json`. Arkaluonteiset tiedot eivät kuulu pelikokeisiin.

## Varmennus

- `sh pelipohja/testit/aja.sh` meni läpi. Node-moottori, Chromium 158 ja WebKit 26.5 tietokoneella. Näyttökoot 320 × 568, 390 × 844, 568 × 320, 844 × 390, 932 × 430, 1280 × 720 ja 1440 × 900.
- Kokeissa toimivat liike, peukalon oikaisu, automaatti ja käsikamera, osumat, keräily, syöttö, palautus, veto, maali ja irrotetut pelit. Nopeudet 2 ja 7 m/s mitattiin pelissä noin 2,00 ja 6,99 m/s. Chromiumissa kaksi samanaikaista kosketusta. WebKitissä oikeat napautukset ja ohjelmalliset vetoeleet.
- Projektit, nimet, kopiot, tuonnit, vienti, erillisyys ja offline-uudelleenavaus. Yhteys katkaistiin Chromiumin verkkotilalla ja WebKitissä pysäyttämällä vastaus testipalvelimelta. Holvin rajapintavastineella kaksi laitetta, samanaikaiset muutokset, kadonnut kuittaus, virheelliset tiedostot sekä 403 ja 409.
- Selainohjeena Modern Web Guidance, form-factor-adaptation.

## Ei tarkistettu ja seuraava askel

Oikean iPhonen vieritystä, turvarajoja, kotinäytön asennusta, peukalotuntumaa ja suorituskykyä ei tarkistettu. Henkilökohtaisella avaimella tehtävä kahden fyysisen laitteen synkka jää laitekokeeseen. Kokeile ensin samaa sivuvetoa molemmissa peleissä ja säädä kameran herkkyys. Avoin kysymys on, sopiiko alkuperäinen käännösnopeus myös pallon kanssa.

## Emilin kommentit
