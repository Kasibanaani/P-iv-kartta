# Tuhkajäbä: tila

**Vaihe:** pelattava näyte, liukuohjaus ja lukittu seurantakamera kokeiltavana · **Versio:** 1.3 · **Päivitetty:** 25.12.2026
**Käyttölinkki:** https://kasibanaani.github.io/P-iv-kartta/tuhkajaba/

## Emilin toive (25.12.2026)

Pikselinen ja piirrosmainen, lähes suoraan ylhäältä kuvattu dystooppinen seikkailu. Vasen tatti liikuttaa, oikea ampuu taikaiskuja. Oma oikean käden nappi kääntää kameran pelaajan suuntaan S-käyränä, muuten kamera pysyy vakaana. Altavastaaja vastaan zombit ja omituiset olennot. Erittäin synkkä tunnelma ja sen mukainen jälki. Pieni avoin maailma tärkeimpien asioiden kokeiluun.

## Päätökset

- **Vahvasti animoidut kuolemat säilytetään** (Emil 25.12.2026): ne tuovat iskuihin tunnun. Raajojen irtoamista, lentoa ja jälkeä ei karsita, kun ohjausta tai tyyliä muutetaan.
- **Sileys, ei yksityiskohtaisuus** (Emil 25.12.2026): tavoite on vähemmän pikselirosoa. Realismia tai lisää näpertelyä ei haeta.
- **Vahva animaatio, tärähdys ja väriefekti pysyvät** (Emil 25.12.2026): ne tuovat voiman tunteen hahmoon, vihollisiin ja osumiin.

- **Grafiikka ja animaatiot on hyväksytty** (Emil 25.12.2026: "grafiikkahan on nyt aivan upeaa, ei unohdeta eikä hukata"). Palautuspiste: versio 1.2, commit `7f0fe1c`. Ulkoasua ei muuteta ohjaustyön sivussa.
- **Kamera seuraa kulkusuuntaa, ei katsetta** (Emil 25.12.2026). Se ei saa vellota eikä herättää halua tasapainottaa suuntaa. Käsikamera ja sen rinkula säilyvät vaihtoehtona.

## Suunta (Emil 25.12.2026)

Jos idea saadaan tuntumaan toimivalta, pelistä tulee kunnon tarinapeli: matka keskeltä sairautta ja kuolemaa jonnekin hyvään. Matkan tekeminen ja matkalla kehittyminen ovat pointti, ammuskelua on vähemmän. Nimi Tuhkajäbä vaihtuu silloin johonkin ei-huumoriin. Nimeä, tarinaa tai vitsejä ei ole vielä muutettu.

## Valmiina

- Kaksi piirtotapaa samassa pelissä, vaihto tauolta (**Piirto: sileä / pikseli**), oletus sileä. Sileässä pyöreät muodot, paksu muste, porrastettu piirrosvalo, kiiltävä yhteen valuva veri ja sileä mittaristo.
- Jäbä ja raadot uusittu kumpaankin tyyliin: polvet ja kyynärpäät, maahan tarttuvat askeleet, vastaliike, kallistus kiihdyttäessä, rekyyli, katse kohti lähintä uhkaa, räpyttely, tupsu ja huivi omalla fysiikallaan. Ryömijä vetää itseään käsillä.
- Osuman väri-isku: välähdys, punainen ja värien repeämä sekä tärähdys. Sama kytkin (Tärähdys) sammuttaa molemmat.
- Tarkkuus laskee itse portaittain, jos laite ei jaksa. Jos lasku ei auta (virransäästön 30 kuvaa sekunnissa), se perutaan.

- Ampuminen: oikea tatti venytetään ja päästetään. Viiva maassa näyttää linjan ja katkeaa seinään. Napautus iskee lähimpään, veto takaisin keskelle peruu. Neljä latausta, painavammat iskut. Jäähyn aikana annettu isku jää hetkeksi jonoon.
- **Seuraa-tila (oletus), liukuohjaus:** peukalon liike ohjaa, ei paikka. Kosketus ei tee mitään, liuku vie liu'un suuntaan, paikallaan pysyvä peukalo vie suoraan, liuku sivulle kääntää (hidas noin 1,0° ja nopea 1,8° pikseliä kohti). Veto alas jarruttaa (34 px) ja pidempi peruuttaa kameran kääntymättä. Lyhyt nosto (0,34 s) ei pysäytä. Tattia ei piirretä, peukalon edessä on haalea keila.
- **Seurantakamera:** ei odotusviivettä. Kriittisesti vaimennettu jousi (20), katto 3,8 rad/s, lähdön kiihtyvyys 24 rad/s², ei yliheilahdusta. Taakse ammuttaessa kuva siirtyy taaksepäin, kulma ei muutu.
- **Kameranappi:** pito 0,45 s vaihtaa tilan (sama tauolla), kuvake näyttää tilan ja yläreunassa käväisee teksti. Napautus: seuraa = täyskäännös 0,62 s, käsin = kamera katseen suuntaan. Tila voi vaihtua kesken kulun, matka jatkuu samaan suuntaan.
- **Käsin-tila:** vasen tatti kääntyy kameran mukana: painalluksen ajan peukalon suunta tarkoittaa samaa maailman suuntaa, oranssi merkki näyttää missä "ylös" on, ja irrotus nollaa.

- Avoin 128 x 128 ruudun kaupunki muurin sisällä: lähiö, market ja teollisuus, kaatopaikka ja myrkkysuo, hautausmaa ja kirkko.
- Tavoite: iske kolme roihua palamaan. Jokainen vahvistaa iskua (lävistys, kolme kaarta, kaksinkertainen voima), parantaa, tallentaa ja kutsuu lauman. Kolmas avaa hautausmaan portin, jonka takana on Kellonsoittaja. Voiton jälkeen vapaa jatko.
- Viholliset: Raato (neljä ulkoasua, yksi juoksee, kädet irtoavat), Ryömijä, Koipeliini, Tuijottaja (sylkee) ja Kellonsoittaja (rengas, jossa on aukot, rynnäkkö ja laumakutsu).
- Jälki: ruumiinosat, veri ja lammikot jäävät maahan istunnon ajaksi, veriset jalanjäljet. Punaiset tynnyrit räjähtävät ketjussa.
- Käsin-tilan kääntö `sCurve`, 0,42–0,82 s.
- Lataukset näkyvät oikean tatin kehällä ja vajaina jäbän jaloissa. Hernekeittotölkki antaa sydämen.
- Tietokoneella WASD (seuraa-tilassa A ja D kääntävät), hiirellä veto ja päästö tai nuolet, kamera Q tai välilyönti.
- Tallennus `tuhkajaba:v1`, vienti ja tuonti tauolta. Äänet syntetisoidaan, ei kuva- tai äänitiedostoja (paitsi `ikoni.png`).

## Rakenne

`index.html`: `engine` (sääntölogiikka ilman DOMia, `TJ`), `models` (`Toon`: pehmeät muodot etäisyyskentistä, jäbä, raadot ja esineet; `Mod`: vokselimallit ja kaupunki), `gfx` (`Paint`: sileän tyylin maa ja seinät, `Ink`: sen varjostimet, `Gfx`: WebGL 2 -piirtäjä), `ui` (`Rig`: luuranko ja liike, ohjaus, tapahtumat, äänet, valikot). Oma pikselifontti upotettuna.

## Testaus

- `sh tuhkajaba/testit/aja.sh`: 21 moottoritestiä (mm. liu'un tarkkuus, värinä, yliheilahdus ja mutkainen reitti 150–333 ms viiveellä) ja selaintesti kooilla 390 x 844, 320 x 568 ja 844 x 390. Lisäksi botti pelasi pelin läpi kummallakin ohjauksella. Mittaus: mitä jäykempi kamera, sitä vähemmän sahausta.
- Modern Web Guidance: *form-factor-adaptation*, *efficient-background-processing*.

## Ei tarkistettu

- Oikea iPhone: ruudunpäivitys, lämpeneminen, äänet, kahden peukalon tuntuma ja kotinäyttötila. Hidas laite vähentää itse valojen varjoja.

## Avoimet kysymykset

- Jääkö sileä tyyli ainoaksi? Jos jää, pikselityylin voi poistaa ja peli kevenee.
- Tuntuuko venytys ja päästö oikealta, ja riittääkö neljä latausta? Onko liu'un kääntöherkkyys sopiva? Huimaako pyörivä kuva? Häiritseekö lyhyt jälkikulku pysähtymistä?
- Pitäisikö veren ja ruumiiden säilyä myös pelin sulkemisen yli?

## Seuraava askel

- Emil kokeilee liukuohjausta ja seurantakameraa puhelimella. Jos tuntuma on oikea, seuraavaksi tarinan runko: mistä lähdetään, mihin matkataan ja mitä matkalla oppii.

## Emilin kommentit
