# Ajopeli (työnimi)

Vaihe: ensimmäinen pelattava versio · Versio: 1 · Päivitetty: 30.12.2026 · Käyttölinkki: https://kasibanaani.github.io/P-iv-kartta/ajopeli/

Kilpa-ajoa moottoripyörällä iltavalossa: maantietä ja hiekkatietä vuorilaakson läpi, vastassa kolme bottikuskia. Pohjana Karkun commit `d4c9bcf`. Ei väkivaltaa, ei esineitä, ei turboja. Nimiehdotus: **Sladi**, varalla *Solatie* (Emil ei ole vielä päättänyt).

## Valmiina

- **Kisa:** yksi reitti, 3,45 km, boteilta noin 1.47–2.00. Nopea suora, loivia mutkia, tiukkoja sladimutkia asfaltilla ja hiekalla, mäkiä ja hyppy. Oikaisut estää 33 tarkistuspistettä, joita ei näytetä.
- **Botit:** Valkoinen (varovainen, ei sladita), Sininen (tasainen) ja Punainen (nopein, tekee eniten virheitä). Sama fysiikka ja samat luvut kuin pelaajalla. Rauhallisin lähtee edestä, pelaaja viimeisenä.
- **Töniminen:** paino ja nopeusero ratkaisevat, kova kylkiosuma kaataa. Kaatumisesta takaisin kyytiin 2,9–3,7 s.
- **Paluu reitille:** vedestä, jumista ja kaukaa eksymisestä itsestään. Eksyneelle ilmestyy myös kuvanappi oikeaan reunaan.
- **Harjoittelu:** sama rata yksin, riippuliidin kuten Karkussa (150 km/h). Lentäen tultu maali ei saa aikaa.
- **Sladi:** perustuntuma Karkun. Uutta on vauhdin palautus mutkan jälkeen: enintään sladissa menetetty vauhti, ei koskaan yli asetetun nopeuden.
- **Säädöt:** Sladi (5 kohtaa), Ajaminen ja Lentäminen taulukkona 1–5. Vaikuttavat ja tallentuvat heti. *Kopioi säädöt* vie arvot tekstinä. *Palauta oletukset* muuttuu *Kumoa*-napiksi.

## Mistä mikäkin löytyy

- `python3 kokoa.py` kokoaa `index.html`:n kansiosta `osat/`. Muokkaa osia, ei koottua tiedostoa.
- `osat/ajoneuvot/pyora.js` kaikki ajoneuvon luvut (uusi ajoneuvo = uusi tiedosto), `osat/ydin/peli.js` ajo ja lento, `osat/ydin/kisa.js` reitin seuranta, botit, töniminen ja palautus, `osat/ydin/maa.js` maasto ja reitti, `osat/ydin/ohjaus.js` ohjaimet ja ikkunat, `osat/ydin/kuva/` piirto.
- Muisti: `ajopeli:v1` (`saadot`, `aani`, `paras`). Karkun muistiin ei kosketa.
- Testit: `sh testit/aja.sh` (noin minuutti), yksi osa: `sh testit/aja.sh sladi`. **`testit/vartio.cjs` ja `karku-radat.json` lukitsevat Karkun tuntuman: niiden lukuja ei muuteta ilman Emilin pyyntöä.**
- Piirto: neljä kuskia kolmella tarkkuudella, enintään noin 289 kutsua ja 509 000 kolmiota. Rajat 310 ja 560 000, niitä ei nosteta.

## Poikkeamat ja huomiot

- *Kameran herkkyys* vaikuttaa vain liitimellä sivulle katsomiseen, koska Karkun muu käyttö oli kävelyssä. Säilytetty pyynnöstä samalla nimellä.
- Tauolla on kolme nappia ja i-nappi yläreunassa kuten Karkussa. Säätörivi on 42 px korkea, jotta sladin viisi kohtaa näkyvät yhtä aikaa.
- Käytetyt ohjeet: appilinja, Modern Web Guidance `copy-button` (varakeino, jos leike on estetty).

## Ei tarkistettu

- Oikea iPhone: sujuvuus, lämpö, äänet, kosketuksen tuntu, Dynamic Island ja kopiointi Safarissa. Testit ajettiin tietokoneen Chromiumissa ilman näytönohjainta, joten ruutunopeutta ei ole mitattu.
- Bottien vaikeus ihmistä vastaan. Ajat on mitattu vain bottien kesken.
- Äänet on tarkistettu vain siten, ettei niistä tule virheitä. Kukaan ei ole kuunnellut niitä.

## Seuraava askel

Emil ajaa puhelimella ja kommentoi: sladi ja vauhdin palautus, bottien vaikeus, tönimisen voima, radan kohdat.

## Avoimet kysymykset

- Nimi?
- Onko bottien taso sopiva, vai tarvitaanko valinta?

## Emilin kommentit

