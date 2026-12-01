# Projektipöydän suunnitelma

Katso julkaistun version toiminnot ja testit tiedostosta [TILA.md](TILA.md).

## Avoin idea: käyttäjien viestiketjut

Käyttäjällä olisi oma viestilaatikko sekä mahdollisuus aloittaa keskustelu yhden tai useamman työntekijän kanssa. Ketjun voisi linkittää projektiin, rupeamaan tai yksittäiseen tehtäväkertaan. Tehtäväkertaan linkitetty viesti näkyisi juuri kyseisen rupeaman tehtävässä. Saman tehtäväpohjan muut tehtäväkerrat säilyisivät itsenäisinä.

- Avausviesti ja vastaukset muodostaisivat saman ketjun. Vastata voisi suoraan tehtävän tai rupeaman yhteydessä sekä omasta viestilaatikosta. Ketjuun kutsuttu henkilö voisi vastata viestiin myös vieraan rupeaman yhteydessä.
- Viestikuvake näyttäisi lukemattomat viestit ja vastaukset. Rupeamaan liittyvä ilmoitus siirtäisi kalenterin oikeaan päivään ja aikaan sekä avaisi rupeaman ja kyseisen ketjun. Tehtäväkertaan liittyvä ilmoitus avaisi lisäksi oikean tehtävän. Ajastamaton rupeama avautuisi suoraan rupeaman ikkunaan.
- Viestilaatikko kokoaisi suorat viestit ja kohteisiin linkitetyt ketjut samaan paikkaan. Ketjuja voisi selata ja niihin voisi vastata sieltä.
- Avoimia päätöksiä ovat viestilaatikon paikka (oma paneeli tai päälle avautuva ikkuna), keskustelujen näkyvyys eri rooleille, ilmoitusten lukukuittaus sekä ketjun käyttäytyminen, kun kohde siirretään tai poistetaan.
- Käyttäjien väliseen toimintaan tarvitaan jaettu tallennus, tunnistettavat käyttäjät ja käyttöoikeudet. Nykyiset selaimeen tallentuvat paikalliset profiilit tarjoavat pohjan käyttöliittymän kokeilemiseen.

Tila 30.11.2026: kirjattu ideaksi. Toteutus avoin.

## Kyselyt ja mittarit – toteutettu 1.5 (1.12.2026)

Päätökset: kysely liitetään tehtäväpohjaan alitehtävänä (pakollinen tai vapaaehtoinen), vastaus arkistoituu OK:lla tuloksineen, aikaleima on rupeaman alku, kohde on projekti ja muuttujat ovat tulokset. Nimet: **Rupeama** (ent. työskentelyistunto), **Ketju** (rupeamat, jotka jakavat tehtävälistan).

Erot Kyselyt-appiin (moottori ja kaavakieli ovat samat):

- Projektipöydän täyttö näyttää kaikki osiot yhdessä ikkunassa; Kyselyt-apissa on vaiheittainen näkymä, teemat, PDF ja lukittu täyttö.
- Projektipöytä tallentaa kaikki tulokset mittareihin; Kyselyt-apin ”Sisällytä JSON-vientiin” (`include`) ei vaikuta.
- Projektipöytä ottaa kyselyn myös liitettynä tekstinä; Kyselyt-appi tuo tiedoston. Kyselyt-apin teemakentät säilyvät viennissä, mutta Projektipöytä ei käytä niitä.
- Tuloksella voi olla oma muuttujanimi (`variable`) havaintoriviä varten. Kyselyt-appi ohittaa kentän.
