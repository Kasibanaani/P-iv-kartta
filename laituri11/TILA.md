# Laituri 11

Päivitetty 26.12.2026 · Ensimmäinen pelattava luku · [Peli](https://kasibanaani.github.io/P-iv-kartta/laituri11/)

Oma peli ja osoite. Tuhkajäbän ja Vajoaman WebGL 2 -piirto, hahmojen liike, valaistus, äänet ja kosketusohjaus on sovitettu uuteen maailmaan. Aiemmat pelit säilyvät. Työnimi, Eeli, lokakuu 2044 ja perhetarina ovat tämän toteutuksen ehdotuksia.

## Maailman kokeilu · työhaara

- `l11/pohja` lisää aloitukseen ja taukoon **Valitse alue** -valikon sekä kaupungin oman tallennuksen, maamerkit ja suunnan. Alkuperäinen tarina, tiedostomuoto ja selainavain säilyvät. Aineistojen yhdistäminen ja julkaisu odottavat erillisiä karttapaketteja ja testejä.
- [Aluerajat, mittayksiköt ja tallenteet](maailma/README.md). Moottori ja WebGL 2 käyttävät suorakulmaista aluetta ja paikallista metriavaruutta. Koordinaatiston länsireuna voi olla negatiivinen. Käyttöliittymässä on natiivi aluevalintaikkuna.
- Pienillä koeaineistoilla tarkistettu kaikki kaupungit, aluejärjestys, pysyvät tunnisteet, molemmat saumat edestakaisin ja tallenteiden eristys. Alkuperäisen luvun moottoritestit läpi. Selainkokeet kesken. Modern Web Guidance · dialog.

## Pelaaminen

- 18-vuotias Eeli on entinen karaten harrastaja. Hän aloittaa tyhjin käsin Aleksis Kiven patsaan eteläpuolelta. Seuraa kultaista merkkiä penkille, tutki Kaivokadun ratikkaa ja soita aseman pääovilta. Luvun kaksi vastausvaihtoehtoa jäävät talteen. Alueella voi liikkua vapaasti alusta lähtien. Kolme sivulöytöä ja seitsemän ensiapupakkausta.
- Vasen peukalo liikuttaa. Oikea suuntaa mailan vedolla, vapautus lyö, paluu keskelle peruu. Napautus tähtää lähimmän suuntaan. Oletuskamera kääntyy nuolipainikkeella. Pitkä painallus vaihtaa automaattiin. Taukovalikosta kuvakulma 62–90°, suurennus, äänet ja osumatärinä.
- Liike ja mailan kaari tarkistetaan metreissä. Vanha kalpea zombi hajoaa ensimmäisestä osumasta. Tuore punatakkinen kaatuu kokonaisena kolmannesta. Jäljet jäävät peliin. Palautuksessa vanhan ruumiin osien tarkat asennot ja roiskeet piirretään yksinkertaistettuina. Ensimmäiset 12 osumaa vähentävät epäröintiä ja nopeuttavat palautusta. Ei taikoja.
- 15 päämäärätöntä huoltorobottia. Lakaisukone pyörittää harjaksiaan paikallaan, kuljetusrobotti avaa tyhjän laatikkonsa. Ensimmäinen näkyy torin aloituspaikan oikealla puolella. Koneet väistelevät ja peruuttelevat itsenäisesti. Ei hyökkäyksiä, osumia, automaattitähtäystä, törmäysesteitä eikä tehtäviä. Pelin latauksessa koneet aloittavat omista lähtöpaikoistaan. Tallennusmuoto ja zombien järjestys säilyvät.
- Tallennus laitteen selaimessa avaimella `laituri11:v1`. Vienti ja tuonti JSON-tiedostolla tai tekstillä. Kaatuminen palauttaa torille, ratikalle tai asemalle. Luvun jälkeen tutkiminen jatkuu, seuraavaa lukua ei ole vielä rakennettu.

## Kartta

Pohja © [Helsingin kaupunki](https://kartta.hel.fi/), kaupunkimittauspalvelut, kaupunkiympäristön toimiala ja yleisten alueiden rekisteri, haettu 26.12.2026. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Avoin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities) ja Helsingin kantakartta.

- `kartta.py` hakee tasot Rakennukset_alue, YLRE_Katu_ja_viherosat_kaikki_alue, Puurekisteri_piste, YLRE_Katuosat_piste ja Liikennevaylat. Tuloksena on `index.html`-tiedoston HELSINKI-vakion JSON. Ei verkkohakuja pelissä.
- ETRS-GK25FIN (EPSG 3879). Alue 500 × 500 m. Paikallinen x = E − 25496520 ja z = 6673390 − N. Yksi yksikkö on yksi metri. Viivat pyöristetään desimetreihin, pintoja luokitellaan ja suoria osuuksia yhdistetään. 81 rakennusgeometriaa sisäpihoineen ja 1 033 pintaa. Seinien törmäykset seuraavat pohjapiirroksia.
- Patsaalla ja useilla kalusteilla on kaupungin pisteaineiston sijainti. Julkisivut, madalletut korkeudet, kalusteiden suunnat ja yksityiskohdat ovat tulkintoja. Kiskot ja sisäänkäyntien yksityiskohdat on sovitettu karttaan käsin, ajoneuvot, romut ja tapahtumat ovat fiktiota. Ei sisätiloja, metroverkkoa eikä korkeuseroja. Karttaa päivitettäessä tarkista tehtävien ja tallennettujen hahmojen paikat uudelleen.

## Rakenne ja tarkistus

`index.html` sisältää tyylit, aloituksen ja kosketuspainikkeet. Skripteistä engine (108) sisältää kartan, maailman, tekoälyn ja pelitilat. Piirto on osioissa Toon (653), Mod (844) ja gfx (878). Osio ui (1187) sisältää luurangot, äänet, osumatehosteet, ohjauksen, tarinan, kartan, asetukset ja ruutukellon. Robottien liike on funktiossa machineStep ja piirto funktiossa drawMachines. Kotinäytön tiedostot ovat `ikoni.png` ja `manifest.webmanifest`.

Modern Web Guidance -paketin ajo estyi automaattisessa tarkistuksessa. Puhelinkoon ja liikkeen ohjeet luettiin paketin staattisista tiedostoista.

## Testit ja jatko

- Aja pääkansiosta `sh laituri11/testit/aja.sh` (Node.js, Playwright ja Chromium). Testi käyttää pelin omaa simulaatiota. Reittikokeessa Eeliä suojataan vahingoilta, taistelut testataan erikseen. Selainkokeessa pysäytetään ruutukello, ohjataan sitä askelittain ja asetellaan kaksi vihollista osumia varten.
- 26.12.2026 testisarja läpi. Huoltokoneiden liike 90 sekunnin simulaatiossa sekä iskujen ja napautustähtäyksen rajaus zombeihin. Reitit, valinnat, lyöntisuunnat, osumavaikutukset, kuolema ja palautus. Chromium 390 × 844 sekä 320 × 568, kosketukset, kartta, näkymä ja tallennus. Tiedostovienti ja -tuonti testattu leveämmällä.
- Oikealla iPhonella ovat varmistamatta Safari, kotinäyttö, ruudunpäivitys, peukalotuntuma ja äänet. Laitetärinä toimii vain sitä tukevissa selaimissa.
- Seuraavaksi testataan lyönnin ajoitus ja vastusten erottuminen puhelimella. Avoinna ovat työotsikon, päähenkilön ja ensimmäisen tarinahaaran jatko sekä laajennussuunta.

## Emilin kommentit
