# Laituri 11

Päivitetty 26.12.2026 · Kaupunkikokeet 1 · [Peli](https://kasibanaani.github.io/P-iv-kartta/laituri11/)

Oma peli ja osoite. Tuhkajäbän ja Vajoaman WebGL 2 -piirto, hahmojen liike, valaistus, äänet ja kosketusohjaus on sovitettu uuteen maailmaan. Aiemmat pelit säilyvät. Työnimi, Eeli, lokakuu 2044 ja perhetarina ovat tämän toteutuksen ehdotuksia.

## Valitse alue

Aloituksessa ja tauolla on **Valitse alue**. Alkuperäinen peli jatkuu samasta
tallenteesta kuin ennen. Kaupunkikokeessa on heti maila, huoltokoneita,
vastustajia ja etsittäviä paikkoja. Avaa kartta, valitse numeroitu paikka
ja seuraa nuolta. Etäisyys on linnuntietä. Paikat merkitään käydyiksi
lähellä kohdetta. Pääjuoni ei etene kokeilualueella.

- [Helsinki](https://kasibanaani.github.io/P-iv-kartta/laituri11/?alue=hki) · 1 000 × 500 m, 13 paikkaa. Asema ja Kamppi ovat samaa aluetta. Kokeile Kansalaistoria ja Simonaukiota.
- [Tampere](https://kasibanaani.github.io/P-iv-kartta/laituri11/?alue=tre) · 600 × 600 m, 6 paikkaa. Aloitus aseman edustalla.
- [Jyväskylä](https://kasibanaani.github.io/P-iv-kartta/laituri11/?alue=jyv) · 600 × 600 m, 6 paikkaa. Aloitus Matkakeskuksella.

Tallennukset ovat selain- ja aluekohtaisia. Tiedostot ja teksti siirtyvät
vain saman alueen peliin. Ennen laitteen vaihtoa vie tärkeät tallenteet.
[Aluerajat, karttatieto ja laajennussuunnat](maailma/README.md).
Helsingin ja Tampereen lähteinä ovat kaupunkien muokatut avoimet
aineistot (CC BY 4.0). Jyväskylän tiedot © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
[muokattu karttatietokanta](maailma/jyv/alue.json) ODbL 1.0.
Kartta on vaakasuunnassa metrinen. Maaston korkeudet ja päällekkäiset
kulkutasot puuttuvat. Osa katujen leveyksistä sekä ympäristön ulkoasu
ovat tulkintoja. Kaupunkien välistä maantietä ei vielä ole.

## Alkuperäinen peli

- 18-vuotias Eeli on entinen karaten harrastaja. Hän aloittaa tyhjin käsin Aleksis Kiven patsaan eteläpuolelta. Seuraa kultaista merkkiä penkille, tutki Kaivokadun ratikkaa ja soita aseman pääovilta. Luvun kaksi vastausvaihtoehtoa jäävät talteen. Alueella voi liikkua vapaasti alusta lähtien. Kolme sivulöytöä ja seitsemän ensiapupakkausta.
- Vasen peukalo liikuttaa. Oikea suuntaa mailan vedolla, vapautus lyö, paluu keskelle peruu. Napautus tähtää lähimmän suuntaan. Oletuskamera kääntyy nuolipainikkeella. Pitkä painallus vaihtaa automaattiin. Taukovalikosta kuvakulma 62–90°, suurennus, äänet ja osumatärinä.
- Liike ja mailan kaari tarkistetaan metreissä. Vanha kalpea zombi hajoaa ensimmäisestä osumasta. Tuore punatakkinen kaatuu kokonaisena kolmannesta. Jäljet jäävät peliin. Palautuksessa vanhan ruumiin osien tarkat asennot ja roiskeet piirretään yksinkertaistettuina. Ensimmäiset 12 osumaa vähentävät epäröintiä ja nopeuttavat palautusta. Ei taikoja.
- 15 päämäärätöntä huoltorobottia. Lakaisukone pyörittää harjaksiaan paikallaan, kuljetusrobotti avaa tyhjän laatikkonsa. Ensimmäinen näkyy torin aloituspaikan oikealla puolella. Koneet väistelevät ja peruuttelevat itsenäisesti. Ei hyökkäyksiä, osumia, automaattitähtäystä, törmäysesteitä eikä tehtäviä. Pelin latauksessa koneet aloittavat omista lähtöpaikoistaan. Tallennusmuoto ja zombien järjestys säilyvät.
- Tallennus laitteen selaimessa avaimella `laituri11:v1`. Vienti ja tuonti JSON-tiedostolla tai tekstillä. Kaatuminen palauttaa torille, ratikalle tai asemalle. Luvun jälkeen tutkiminen jatkuu, seuraavaa lukua ei ole vielä rakennettu.

## Alkuperäisen luvun kartta

Pohja © [Helsingin kaupunki](https://kartta.hel.fi/), kaupunkimittauspalvelut, kaupunkiympäristön toimiala ja yleisten alueiden rekisteri, haettu 26.12.2026. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Avoin WFS](https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&request=GetCapabilities) ja Helsingin kantakartta.

- `kartta.py` hakee tasot Rakennukset_alue, YLRE_Katu_ja_viherosat_kaikki_alue, Puurekisteri_piste, YLRE_Katuosat_piste ja Liikennevaylat. Tuloksena on `index.html`-tiedoston HELSINKI-vakion JSON. Ei verkkohakuja pelissä.
- ETRS-GK25FIN (EPSG 3879). Alue 500 × 500 m. Paikallinen x = E − 25496520 ja z = 6673390 − N. Yksi yksikkö on yksi metri. Viivat pyöristetään desimetreihin, pintoja luokitellaan ja suoria osuuksia yhdistetään. 81 rakennusgeometriaa sisäpihoineen ja 1 033 pintaa. Seinien törmäykset seuraavat pohjapiirroksia.
- Patsaalla ja useilla kalusteilla on kaupungin pisteaineiston sijainti. Julkisivut, madalletut korkeudet, kalusteiden suunnat ja yksityiskohdat ovat tulkintoja. Kiskot ja sisäänkäyntien yksityiskohdat on sovitettu karttaan käsin, ajoneuvot, romut ja tapahtumat ovat fiktiota. Ei sisätiloja, metroverkkoa eikä korkeuseroja. Karttaa päivitettäessä tarkista tehtävien ja tallennettujen hahmojen paikat uudelleen.

## Rakenne ja tarkistus

`index.html` sisältää pelin moottorin (engine), mallit, WebGL 2 -piirron
ja käyttöliittymän. `makeEngine` käyttää joko tarinaa tai `joinCity`-funktion
kokoamaa aluetta. Valittu kaupunki ladataan kerralla. Vain lähin rakennuskanta
lähetetään piirtoon. Pelin osoite ja kotinäytön kuvake säilyvät.
Kohdevalikko käyttää selaimen omaa `dialog`-elementtiä.

## Testit ja jatko

- Aja juuresta `sh laituri11/testit/aja.sh` (Node.js, Playwright ja Chromium). WebKit-kokeet, puhelinkoot ja julkaistun osoitteen tarkistus kuvataan [alueohjeessa](maailma/README.md).
- 26.12.2026 · Kaikki 25 paikkaa saavutettavissa. Molemmat Helsingin saumat kumpaankin suuntaan ja palautus. Neljä aseman kävelyosuutta sekä Kampin kuusi, Tampereen 11 ja Jyväskylän seitsemän meno-paluuta. Kulkukokeissa liike ja törmäykset erotetaan taistelusta, osumat testataan omassa kokeessaan.
- Yhdistetty peli WebKitillä 820 × 1180. Alueiden valinta, liike, kartta, oma tallenne, tarinan eristys, paluu tarinaan ja WebGL-kuva toimivat kaikissa kaupungeissa. Chromiumilla tarkistettu Helsingissä myös hiiri ja näppäimistö 1440 × 900. Kaupunkien omat puhelinkokeet tehtiin 320 × 568 ja 390 × 844 -koossa tietokoneen selaimissa.
- Tarinaluvun V1-tallenteiden vertailu aiempaan versioon, 600 ohjausaskelta ja viisi palautusta, myös kumpikin loppu. Chromium 390 × 844, kahden peukalon syötteet, lyönti, kääntö, kartta, kamera-asetus, tiedoston vienti ja palautus. Ohjelmistopiirrossa lyhyt koeaika ylittyi, pidempi koe valmistui.
- Oikealla iPhonella ja iPadilla ovat varmistamatta Safari, kotinäyttö, ruudunpäivitys, peukalotuntuma ja äänet. Laitetärinä toimii vain sitä tukevissa selaimissa.
- Seuraavaksi vertaa kulun tuntumaa kohdelaitteella, arvioi ulosmenot ja tarkista muistinkäyttö ennen uusien alueiden avaamista. Tarinan jatko on avoin.

## Emilin kommentit
