# Ajopeli (työnimi)

Vaihe: kolme rataa ja kolme kulkuneuvoa · Versio: 2 · Päivitetty: 30.12.2026 · Käyttölinkki: https://kasibanaani.github.io/P-iv-kartta/ajopeli/

Kilpa-ajoa kolmella radalla: punainen aavikkokanjoni, luminen tunturi ja syksyinen laakso. Alla moottoripyörä, karting-auto tai sähköskuutti, vastassa kolme bottikuskia samalla kulkuneuvolla. Pohjana Karkun commit `d4c9bcf`. Ei väkivaltaa, ei esineitä, ei turboja. Nimiehdotus: **Sladi**, varalla *Solatie* (Emil ei ole vielä päättänyt).

## Valmiina

- **Kanjoni ja Tunturi:** rinkiratoja, 3 kierrosta (1,63 ja 1,68 km). Yksi tie ilman risteyksiä, joten väärään suuntaan ei voi kääntyä. Tieltä pääsee pois, mutta hiekka ja hanki hidastavat niin, että suora linja portista porttiin häviää aina tielle (testattu). Kanjonissa seinät rajaavat myös maastossa. Näkymättömät tarkistuspisteet noin 105 m välein.
- **Laakso:** ensimmäisen version reitti lähdöstä maaliin, 3,45 km, ennallaan.
- **Kulkuneuvot:** moottoripyörä 180 km/h (luvut koskemattomat), karting-auto 150 km/h (jättirenkaat, vakaa, ei keulintaa), sähköskuutti 110 km/h (ketterä, kevyt töniä). Sladi toimii kaikilla samoilla säännöillä. Kisan kesto noin 1.50–3.30 radasta ja kulkuneuvosta riippuen.
- **Valinta:** rata ja kulkuneuvo alkunäkymässä, tausta näyttää valitun. Radan vaihto kestää testikoneella 1–2 s. Paras aika on jokaiselle parille oma. Vanha paras aika näkyy laakson ja moottoripyörän aikana.
- **Botit:** Valkoinen (varovainen, ei sladita), Sininen (tasainen) ja Punainen (nopein, tekee eniten virheitä). Sama fysiikka ja samat luvut kuin pelaajalla. Rauhallisin lähtee edestä, pelaaja viimeisenä.
- **Töniminen:** paino ja nopeusero ratkaisevat, kova kylkiosuma kaataa. Kaatumisesta takaisin kyytiin 2,9–3,7 s.
- **Paluu reitille:** vedestä, jumista ja kaukaa eksymisestä itsestään. Eksyneelle ilmestyy myös kuvanappi oikeaan reunaan.
- **Harjoittelu:** sama rata yksin. Rinkiradalla kierrokset jatkuvat, ja viivalla näkyy hetken kierroksen aika. Riippuliidin vain moottoripyörällä, kuten Karkussa (150 km/h). Lentäen tultu maali ei saa aikaa.
- **Sladi:** perustuntuma Karkun. Uutta on vauhdin palautus mutkan jälkeen: enintään sladissa menetetty vauhti, ei koskaan yli asetetun nopeuden.
- **Säädöt:** Sladi (5 kohtaa), Ajaminen ja Lentäminen taulukkona 1–5. Vaikuttavat ja tallentuvat heti. *Kopioi säädöt* vie arvot tekstinä. *Palauta oletukset* muuttuu *Kumoa*-napiksi.

## Mistä mikäkin löytyy

- `python3 kokoa.py` kokoaa `index.html`:n kansiosta `osat/`. Muokkaa osia, ei koottua tiedostoa.
- `osat/ajoneuvot/<nimi>.js` kulkuneuvon luvut ja `osat/ajoneuvot/mallit/<nimi>.js` ulkonäkö ja kuskin asento, `osat/ydin/peli.js` ajo ja lento, `osat/ydin/kisa.js` reitin seuranta, botit, töniminen ja palautus, `osat/maailmat/<rata>.js` radan muoto ja maasto (rinkiradat tekee `osat/ydin/lenkki.js`), `osat/maisema/radat/<rata>.js` värit, valo ja esineet, `osat/ydin/ohjaus.js` ohjaimet ja ikkunat, `osat/ydin/kuva/` piirto.
- Muisti: `ajopeli:v1` (`saadot`, `aani`, `rata`, `kone`, `paras` muodossa `rata/kone`; vanha pelkkä luku luetaan). Karkun muistiin ei kosketa.
- Testit: `sh testit/aja.sh` (noin minuutti), yksi osa: `sh testit/aja.sh sladi`. Ratojen ja kulkuneuvojen testit: `kanjoni`, `tunturi`, `laakso`, `koneet`, `valinta`, `kierros`. **`testit/vartio.cjs` ja `karku-radat.json` lukitsevat Karkun tuntuman: niiden lukuja ei muuteta ilman Emilin pyyntöä.**
- Piirto: neljä kuskia kolmella tarkkuudella, enintään noin 289 kutsua ja 509 000 kolmiota (Laakso; Kanjoni ja Tunturi noin 245 ja 370 000). Rajat 310 ja 560 000, niitä ei nosteta.

## Poikkeamat ja huomiot

- *Kameran herkkyys* vaikuttaa vain liitimellä sivulle katsomiseen, koska Karkun muu käyttö oli kävelyssä. Säilytetty pyynnöstä samalla nimellä.
- Tauolla on kolme nappia ja i-nappi yläreunassa kuten Karkussa. Säätörivi on 42 px korkea, jotta sladin viisi kohtaa näkyvät yhtä aikaa.
- Alkunäkymässä on kaksi valintariviä Kisan ja Harjoittelun yläpuolella. Valittu on käänteisväri.
- Käytetyt ohjeet: appilinja, Modern Web Guidance `copy-button` (varakeino, jos leike on estetty).

## Ei tarkistettu

- Oikea iPhone: sujuvuus, lämpö, äänet, kosketuksen tuntu, Dynamic Island ja kopiointi Safarissa. Testit ajettiin tietokoneen Chromiumissa ilman näytönohjainta, joten ruutunopeutta ei ole mitattu.
- Radan vaihto iPhonella: kesto ja muisti. Koneella edellinen rata vapautuu kokonaan.
- Kartingin ja skuutin tuntuma: luvut ovat tekoälyn arvio, kukaan ei ole ajanut niitä peukaloilla.
- Bottien vaikeus ihmistä vastaan. Ajat on mitattu vain bottien kesken.
- Äänet on tarkistettu vain siten, ettei niistä tule virheitä. Kukaan ei ole kuunnellut niitä.

## Seuraava askel

Emil ajaa puhelimella ja kommentoi: ratojen selkeys, kartingin ja skuutin tuntuma, bottien vaikeus, tönimisen voima.

## Avoimet kysymykset

- Nimi?
- Jääkö laakso mukaan, kun se on ainoa reitti lähdöstä maaliin?
- Onko bottien taso sopiva, vai tarvitaanko valinta?

## Emilin kommentit

- 30.12.2026: Sladi on hyvä. Radat selkeiksi niin, ettei eksy eikä voi oikoa, vaikkei tieltä poistumista estetä. Kulkuneuvoiksi ainakin karting-auto massiivisilla renkailla ja sähköskuutti. Omat ympäristöt, ei samaa laaksoa.

