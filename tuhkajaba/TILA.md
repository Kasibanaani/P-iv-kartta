# Tuhkajäbä: tila

**Vaihe:** pelattava näyte, sileä piirrostyyli ja uusi liike kokeiltavana · **Versio:** 1.2 · **Päivitetty:** 25.12.2026
**Käyttölinkki:** https://kasibanaani.github.io/P-iv-kartta/tuhkajaba/

## Emilin toive (25.12.2026)

Pikselinen ja piirrosmainen, lähes suoraan ylhäältä kuvattu dystooppinen seikkailu. Vasen tatti liikuttaa, oikea ampuu taikaiskuja. Oma oikean käden nappi kääntää kameran pelaajan suuntaan S-käyränä, muuten kamera pysyy vakaana. Altavastaaja vastaan zombit ja omituiset olennot. Erittäin synkkä tunnelma ja sen mukainen jälki. Pieni avoin maailma tärkeimpien asioiden kokeiluun.

## Päätökset

- **Vahvasti animoidut kuolemat säilytetään** (Emil 25.12.2026): ne tuovat iskuihin tunnun. Raajojen irtoamista, lentoa ja jälkeä ei karsita, kun ohjausta tai tyyliä muutetaan.
- **Sileys, ei yksityiskohtaisuus** (Emil 25.12.2026): tavoite on vähemmän pikselirosoa. Realismia tai lisää näpertelyä ei haeta.
- **Vahva animaatio, tärähdys ja väriefekti pysyvät** (Emil 25.12.2026): ne tuovat voiman tunteen hahmoon, vihollisiin ja osumiin.

## Suunta (Emil 25.12.2026)

Jos idea saadaan tuntumaan toimivalta, pelistä tulee kunnon tarinapeli: matka keskeltä sairautta ja kuolemaa jonnekin hyvään. Matkan tekeminen ja matkalla kehittyminen ovat pointti, ammuskelua on vähemmän. Nimi Tuhkajäbä vaihtuu silloin johonkin ei-huumoriin. Nimeä, tarinaa tai vitsejä ei ole vielä muutettu.

## Valmiina

- Kaksi piirtotapaa samassa pelissä, vaihto tauolta (**Piirto: sileä / pikseli**), oletus sileä. Sileässä pyöreät muodot, paksu muste, porrastettu piirrosvalo, kiiltävä yhteen valuva veri ja sileä mittaristo.
- Jäbä ja raadot uusittu kumpaankin tyyliin: polvet ja kyynärpäät, maahan tarttuvat askeleet, vastaliike, kallistus kiihdyttäessä, rekyyli, katse kohti lähintä uhkaa, räpyttely, tupsu ja huivi omalla fysiikallaan. Ryömijä vetää itseään käsillä.
- Osuman väri-isku: välähdys, punainen ja värien repeämä sekä tärähdys. Sama kytkin (Tärähdys) sammuttaa molemmat.
- Tarkkuus laskee itse portaittain, jos laite ei jaksa. Jos lasku ei auta (virransäästön 30 kuvaa sekunnissa), se perutaan.

- Ampuminen: oikea tatti venytetään ja päästetään. Viiva maassa näyttää linjan ja katkeaa seinään. Napautus iskee lähimpään, veto takaisin keskelle peruu. Neljä latausta, painavammat iskut. Jäähyn aikana annettu isku jää hetkeksi jonoon.
- Vasen tatti kääntyy kameran mukana: painalluksen ajan peukalon suunta tarkoittaa samaa maailman suuntaa, oranssi merkki näyttää missä "ylös" on, ja irrotus nollaa.
- Automaattikamera valinnaisena (tauko, oletus käsin): seuraa vain kävelyä, odottaa hetken, ei käänny tähdätessä, heti iskun jälkeen eikä peräännyttäessä vihollisen edestä. Käsinappi toimii aina.

- Avoin 128 x 128 ruudun kaupunki muurin sisällä: lähiö, market ja teollisuus, kaatopaikka ja myrkkysuo, hautausmaa ja kirkko.
- Tavoite: iske kolme roihua palamaan. Jokainen vahvistaa iskua (lävistys, kolme kaarta, kaksinkertainen voima), parantaa, tallentaa ja kutsuu lauman. Kolmas avaa hautausmaan portin, jonka takana on Kellonsoittaja. Voiton jälkeen vapaa jatko.
- Viholliset: Raato (neljä ulkoasua, yksi juoksee, kädet irtoavat), Ryömijä, Koipeliini, Tuijottaja (sylkee) ja Kellonsoittaja (rengas, jossa on aukot, rynnäkkö ja laumakutsu).
- Jälki: ruumiinosat, veri ja lammikot jäävät maahan istunnon ajaksi, veriset jalanjäljet. Punaiset tynnyrit räjähtävät ketjussa.
- Kamera: kääntö vain napista, `sCurve`, 0,42–0,82 s.
- Lataukset näkyvät oikean tatin kehällä ja vajaina jäbän jaloissa. Hernekeittotölkki antaa sydämen.
- Tietokoneella WASD, hiirellä veto ja päästö tai nuolet, kamera Q tai välilyönti.
- Tallennus `tuhkajaba:v1`, vienti ja tuonti tauolta. Äänet syntetisoidaan, ei kuva- tai äänitiedostoja (paitsi `ikoni.png`).

## Rakenne

`index.html`: `engine` (sääntölogiikka ilman DOMia, `TJ`), `models` (`Toon`: pehmeät muodot etäisyyskentistä, jäbä, raadot ja esineet; `Mod`: vokselimallit ja kaupunki), `gfx` (`Paint`: sileän tyylin maa ja seinät, `Ink`: sen varjostimet, `Gfx`: WebGL 2 -piirtäjä), `ui` (`Rig`: luuranko ja liike, ohjaus, tapahtumat, äänet, valikot). Oma pikselifontti upotettuna.

## Testaus

- `sh tuhkajaba/testit/aja.sh`: 15 moottoritestiä ja selaintesti kooilla 390 x 844, 320 x 568 ja 844 x 390. Lisäksi botti pelasi pelin läpi kuusi kertaa (0–1 kuolemaa).
- Modern Web Guidance: *form-factor-adaptation*, *efficient-background-processing*.

## Ei tarkistettu

- Oikea iPhone: ruudunpäivitys, lämpeneminen, äänet, kahden peukalon tuntuma ja kotinäyttötila. Hidas laite vähentää itse valojen varjoja.

## Avoimet kysymykset

- Jääkö sileä tyyli ainoaksi? Jos jää, pikselityylin voi poistaa ja peli kevenee.
- Tuntuuko venytys ja päästö oikealta, ja riittääkö neljä latausta? Jääkö automaattikamera, ja pitäisikö sen olla oletus?
- Pitäisikö veren ja ruumiiden säilyä myös pelin sulkemisen yli?

## Seuraava askel

- Emil kokeilee sileää tyyliä ja liikettä puhelimella. Jos tuntuma on oikea, seuraavaksi tarinan runko: mistä lähdetään, mihin matkataan ja mitä matkalla oppii.

## Emilin kommentit
