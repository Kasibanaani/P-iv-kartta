# Tuhkajäbä: tila

**Vaihe:** pelattava näyte, viisi ohjaustapaa vertailtavana · **Versio:** 1.4 · **Päivitetty:** 26.12.2026
**Käyttölinkki:** https://kasibanaani.github.io/P-iv-kartta/tuhkajaba/

## Emilin toive (25.12.2026)

Pikselinen ja piirrosmainen, lähes suoraan ylhäältä kuvattu dystooppinen seikkailu. Vasen tatti liikuttaa, oikea ampuu taikaiskuja. Oma oikean käden nappi kääntää kameran pelaajan suuntaan S-käyränä, muuten kamera pysyy vakaana. Altavastaaja vastaan zombit ja omituiset olennot. Erittäin synkkä tunnelma ja sen mukainen jälki. Pieni avoin maailma tärkeimpien asioiden kokeiluun.

## Päätökset

- **Vahvasti animoidut kuolemat säilytetään** (Emil 25.12.2026): ne tuovat iskuihin tunnun. Raajojen irtoamista, lentoa ja jälkeä ei karsita, kun ohjausta tai tyyliä muutetaan.
- **Sileys, ei yksityiskohtaisuus** (Emil 25.12.2026): tavoite on vähemmän pikselirosoa. Realismia tai lisää näpertelyä ei haeta.
- **Vahva animaatio, tärähdys ja väriefekti pysyvät** (Emil 25.12.2026): ne tuovat voiman tunteen hahmoon, vihollisiin ja osumiin.

- **Grafiikka ja animaatiot on hyväksytty** (Emil 25.12.2026: "grafiikkahan on nyt aivan upeaa, ei unohdeta eikä hukata"). Palautuspiste: versio 1.2, commit `7f0fe1c`. Ulkoasua ei muuteta ohjaustyön sivussa.
- **Kamera seuraa kulkusuuntaa, ei katsetta** (Emil 25.12.2026). Se ei saa vellota eikä herättää halua tasapainottaa suuntaa. Käsikamera ja sen rinkula säilyvät vaihtoehtona.
- **Kamera ei käänny ennen kuin hahmo on kulkenut** (Emil 26.12.2026). Käännös on johdonmukainen ja suhteessa kuljettuun matkaan, paikallaan kääntyy vain hahmo. Emil vertaa viittä tapaa ja valitsee.

## Suunta (Emil 25.12.2026)

Jos idea saadaan tuntumaan toimivalta, pelistä tulee kunnon tarinapeli: matka keskeltä sairautta ja kuolemaa jonnekin hyvään. Matkan tekeminen ja matkalla kehittyminen ovat pointti, ammuskelua on vähemmän. Nimi Tuhkajäbä vaihtuu silloin johonkin ei-huumoriin. Nimeä, tarinaa tai vitsejä ei ole vielä muutettu.

## Valmiina

- Kaksi piirtotapaa samassa pelissä, vaihto tauolta (**Piirto: sileä / pikseli**), oletus sileä. Sileässä pyöreät muodot, paksu muste, porrastettu piirrosvalo, kiiltävä yhteen valuva veri ja sileä mittaristo.
- Jäbä ja raadot uusittu kumpaankin tyyliin: polvet ja kyynärpäät, maahan tarttuvat askeleet, vastaliike, kallistus kiihdyttäessä, rekyyli, katse kohti lähintä uhkaa, räpyttely, tupsu ja huivi omalla fysiikallaan. Ryömijä vetää itseään käsillä.
- Osuman väri-isku: välähdys, punainen ja värien repeämä sekä tärähdys. Sama kytkin (Tärähdys) sammuttaa molemmat.
- Tarkkuus laskee itse portaittain, jos laite ei jaksa. Jos lasku ei auta (virransäästön 30 kuvaa sekunnissa), se perutaan.

- Ampuminen: oikea tatti venytetään ja päästetään. Viiva maassa näyttää linjan ja katkeaa seinään. Napautus iskee lähimpään, veto takaisin keskelle peruu. Neljä latausta, painavammat iskut. Jäähyn aikana annettu isku jää hetkeksi jonoon.
- **Ohjaustavat** (yläreunan nappi avaa vertailuikkunan, oletus 1): *Käsin*, *1 Matka* (kiertyy kulun taakse), *2 Kaarre* (peukalo sivulla piirtää kaaren, veto alas peruuttaa), *3 Liuku* (sivuttain kuljettu pikseli on aina sama määrä asteita, veto alas jarruttaa ja peruuttaa), *4 Askel* (odottaa, sitten yksi käännös), *5 Keila* (vapaa keila, korjaa vain ylimenevän). Kaksi säätöä, Vauhti ja Herkkyys (1–5), muistetaan tapaa kohti (`set.kam`, `set.saa`).
- **Yhteinen laki:** kääntö lasketaan metreistä, ei ajasta (`autoTurn(ds)`), enintään `CAP` rad/m. Seinää vasten hinkkaaminen ei ole matkaa. Oletuksella enintään noin 94°/s.
- **Peukalo:** ohjausvektori kiertyy kameran mukana, joten paikallaan pysyvä peukalo vie suoraan. Keskipiste kulkee peukalon mukana. Pieni liike kääntää vain hahmoa.
- **Miksi 1.3 hylättiin:** sama 40 px sivuliuku käänsi lähdössä 90–102° ja vauhdissa noin 40°, ja napautus heitti kartan 180° paikallaan. Emil: "paikallaan auto jolla on todella vinha kääntösäde, matka-ajossa volvo".
- Taakse ammuttaessa kuva siirtyy taaksepäin tavoissa 1–5, kulma ei muutu.
- **Kameranappi:** napautus kääntää kameran katseen suuntaan, pito 0,45 s vaihtaa käsin / viimeisin automaatti. Matka jatkuu vaihdossa samaan suuntaan.
- **Käsin-tila:** vasen tatti kääntyy kameran mukana: painalluksen ajan peukalon suunta tarkoittaa samaa maailman suuntaa, oranssi merkki näyttää missä "ylös" on, ja irrotus nollaa.

- Avoin 128 x 128 ruudun kaupunki muurin sisällä: lähiö, market ja teollisuus, kaatopaikka ja myrkkysuo, hautausmaa ja kirkko.
- Tavoite: iske kolme roihua palamaan. Jokainen vahvistaa iskua (lävistys, kolme kaarta, kaksinkertainen voima), parantaa, tallentaa ja kutsuu lauman. Kolmas avaa hautausmaan portin, jonka takana on Kellonsoittaja. Voiton jälkeen vapaa jatko.
- Viholliset: Raato (neljä ulkoasua, yksi juoksee, kädet irtoavat), Ryömijä, Koipeliini, Tuijottaja (sylkee) ja Kellonsoittaja (rengas, jossa on aukot, rynnäkkö ja laumakutsu).
- Jälki: ruumiinosat, veri ja lammikot jäävät maahan istunnon ajaksi, veriset jalanjäljet. Punaiset tynnyrit räjähtävät ketjussa.
- Käsin-tilan kääntö `sCurve`, 0,42–0,82 s.
- Lataukset näkyvät oikean tatin kehällä ja vajaina jäbän jaloissa. Hernekeittotölkki antaa sydämen.
- Tietokoneella WASD (tavassa 3 A ja D kääntävät), hiirellä veto ja päästö tai nuolet, kamera Q tai välilyönti.
- Tallennus `tuhkajaba:v1`, vienti ja tuonti tauolta. Äänet syntetisoidaan, ei kuva- tai äänitiedostoja (paitsi `ikoni.png`).

## Rakenne

`index.html`: `engine` (sääntölogiikka ilman DOMia, `TJ`), `models` (`Toon`: pehmeät muodot etäisyyskentistä, jäbä, raadot ja esineet; `Mod`: vokselimallit ja kaupunki), `gfx` (`Paint`: sileän tyylin maa ja seinät, `Ink`: sen varjostimet, `Gfx`: WebGL 2 -piirtäjä), `ui` (`Rig`: luuranko ja liike, ohjaus, tapahtumat, äänet, valikot). Oma pikselifontti upotettuna.

## Testaus

- `sh tuhkajaba/testit/aja.sh`: 23 moottoritestiä (mm. laki: ei kääntöä ilman matkaa, sama ele kääntää saman verran, mutkarata viiveellä joka tavalla) ja selaintesti kooilla 390 x 844, 320 x 568 ja 844 x 390. Lisäksi botti pelasi pelin läpi kaikilla viidellä tavalla (0–1 kuolemaa). Mutkarata, suunnanvaihdot 150/250 ms viiveellä: tapa 1 3/8, tapa 2 2/6, tapa 3 2/2, tapa 4 2/2, tapa 5 0/0 (versio 1.3: 9/9–18).
- Modern Web Guidance: *form-factor-adaptation*, *efficient-background-processing*.

## Ei tarkistettu

- Oikea iPhone: ruudunpäivitys, lämpeneminen, äänet, kahden peukalon tuntuma ja kotinäyttötila. Hidas laite vähentää itse valojen varjoja.

## Avoimet kysymykset

- Jääkö sileä tyyli ainoaksi? Jos jää, pikselityylin voi poistaa ja peli kevenee.
- Tuntuuko venytys ja päästö oikealta, ja riittääkö neljä latausta? Mikä viidestä ohjaustavasta jää, ja millä säädöillä? Muut poistetaan valinnan jälkeen.
- Pitäisikö veren ja ruumiiden säilyä myös pelin sulkemisen yli?

## Seuraava askel

- Emil vertaa ohjaustapoja puhelimella ja kertoo numeron ja säädöt. Valittu tapa hiotaan ja muut poistetaan. Sen jälkeen tarinan runko: mistä lähdetään, mihin matkataan ja mitä matkalla oppii.

## Emilin kommentit
