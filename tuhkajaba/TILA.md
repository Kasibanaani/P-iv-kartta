# Tuhkajäbä: tila

**Vaihe:** pelattava näyte, ohjaus valittu ja hiottavana · **Versio:** 1.5 · **Päivitetty:** 26.12.2026
**Käyttölinkki:** https://kasibanaani.github.io/P-iv-kartta/tuhkajaba/

## Emilin toive (25.12.2026)

Pikselinen ja piirrosmainen, lähes suoraan ylhäältä kuvattu dystooppinen seikkailu. Vasen tatti liikuttaa, oikea ampuu taikaiskuja. Oma oikean käden nappi kääntää kameran pelaajan suuntaan S-käyränä, muuten kamera pysyy vakaana. Altavastaaja vastaan zombit ja omituiset olennot. Erittäin synkkä tunnelma ja sen mukainen jälki. Pieni avoin maailma tärkeimpien asioiden kokeiluun.

## Päätökset

- **Vahvasti animoidut kuolemat säilytetään** (Emil 25.12.2026): ne tuovat iskuihin tunnun. Raajojen irtoamista, lentoa ja jälkeä ei karsita, kun ohjausta tai tyyliä muutetaan.
- **Sileys, ei yksityiskohtaisuus** (Emil 25.12.2026): tavoite on vähemmän pikselirosoa. Realismia tai lisää näpertelyä ei haeta.
- **Vahva animaatio, tärähdys ja väriefekti pysyvät** (Emil 25.12.2026): ne tuovat voiman tunteen hahmoon, vihollisiin ja osumiin.

- **Grafiikka ja animaatiot on hyväksytty** (Emil 25.12.2026: "grafiikkahan on nyt aivan upeaa, ei unohdeta eikä hukata"). Palautuspiste: versio 1.2, commit `7f0fe1c`. Ulkoasua ei muuteta ohjaustyön sivussa.
- **Kamera seuraa kulkusuuntaa, ei katsetta** (Emil 25.12.2026). Se ei saa vellota eikä herättää halua tasapainottaa suuntaa. Käsikamera ja sen rinkula säilyvät vaihtoehtona.
- **Kamera ei käänny ennen kuin hahmo on kulkenut** (Emil 26.12.2026). Käännös on johdonmukainen ja suhteessa kuljettuun matkaan, paikallaan kääntyy vain hahmo.
- **Automaatti on 1.4:n Keila neljänä suuntana** (Emil 26.12.2026): ylös ja alas kulkiessa kamera pysyy, voimakkaasti sivulle se kääntyy jyrkästi, koska sivuilla näkyy vähiten. Alas pitää voida kulkea ja ampua rauhassa. Vauhti ja Herkkyys jäävät pysyvästi pelaajan makuasiaksi.
- **Kamera kääntyy menosuuntaan täpäytyksellä, ei irrotuksesta** (Emil 26.12.2026). Vasemman peukalon täpäytys ja kameranappi tekevät saman.
- **Vasemman peukalon kohdalle ei piirretä mitään automaatissa** (Emil 26.12.2026: keila oli häiritsevä).

## Suunta (Emil 25.12.2026)

Jos idea saadaan tuntumaan toimivalta, pelistä tulee kunnon tarinapeli: matka keskeltä sairautta ja kuolemaa jonnekin hyvään. Matkan tekeminen ja matkalla kehittyminen ovat pointti, ammuskelua on vähemmän. Nimi Tuhkajäbä vaihtuu silloin johonkin ei-huumoriin. Nimeä, tarinaa tai vitsejä ei ole vielä muutettu.

## Valmiina

- Kaksi piirtotapaa samassa pelissä, vaihto tauolta (**Piirto: sileä / pikseli**), oletus sileä. Sileässä pyöreät muodot, paksu muste, porrastettu piirrosvalo, kiiltävä yhteen valuva veri ja sileä mittaristo.
- Jäbä ja raadot uusittu kumpaankin tyyliin: polvet ja kyynärpäät, maahan tarttuvat askeleet, vastaliike, kallistus kiihdyttäessä, rekyyli, katse kohti lähintä uhkaa, räpyttely, tupsu ja huivi omalla fysiikallaan. Ryömijä vetää itseään käsillä.
- Osuman väri-isku: välähdys, punainen ja värien repeämä sekä tärähdys. Sama kytkin (Tärähdys) sammuttaa molemmat.
- Tarkkuus laskee itse portaittain, jos laite ei jaksa. Jos lasku ei auta (virransäästön 30 kuvaa sekunnissa), se perutaan.

- Ampuminen: oikea tatti venytetään ja päästetään. Viiva maassa näyttää linjan ja katkeaa seinään. Napautus iskee lähimpään, veto takaisin keskelle peruu. Neljä latausta, painavammat iskut. Jäähyn aikana annettu isku jää hetkeksi jonoon.
- **Kamera:** *Käsin* tai *Automaatti* (tauko, tai kameranapin pito 0,45 s). Säädöt Vauhti ja Herkkyys 1–5 (`set.kam`, `set.saa`). Vertailun muut tavat (Matka, Kaarre, Liuku, Askel) ovat commitissa `206e72c`.
- **Neljä keilaa** (`autoTurn`): pohjoiskeilan puolikas 70–10° Herkkyyden mukaan (oletus 36°), eteläkeilan 60–40° (oletus 45°, poistuminen vaatii 10° lisää). Niiden välissä kamera kiertyy, kunnes kulkusuunta on pohjoiskeilan reunalla. Eteläreunalla kierto alkaa loivasti. Pohjoinen ja sivut ovat mitatusti samat kuin 1.4:n Keilassa.
- **Laki:** kääntö lasketaan metreistä, ei ajasta, enintään `CAP` rad/m. Seinää vasten hinkkaaminen ei ole matkaa. Pysähdys nollaa kiertovauhdin. Oletuksella enintään noin 94°/s.
- **Peukalo:** ohjausvektori kiertyy kameran mukana, joten paikallaan pysyvä peukalo vie suoraan. Keskipiste kulkee peukalon mukana. Pieni liike kääntää vain hahmoa, jyrkkä suunnanvaihto tehdään kannoilla. Täpäytys: alle 0,24 s ja alle 8 px.
- **Miksi 1.3 hylättiin:** sama 40 px sivuliuku käänsi lähdössä 90–102° ja vauhdissa noin 40°, ja napautus heitti kartan 180° paikallaan. Emil: "paikallaan auto jolla on todella vinha kääntösäde, matka-ajossa volvo".
- Alas kuljettaessa tai ammuttaessa kuva liukuu alas, kulma ei muutu.
- **Kameranappi:** automaatissa täpäytys kääntää menosuuntaan (paikallaan katseen suuntaan), käsin-tilassa katseen suuntaan. Matka jatkuu samaan suuntaan.
- **Käsin-tila:** vasen tatti kääntyy kameran mukana: painalluksen ajan peukalon suunta tarkoittaa samaa maailman suuntaa, oranssi merkki näyttää missä "ylös" on, ja irrotus nollaa.

- Avoin 128 x 128 ruudun kaupunki muurin sisällä: lähiö, market ja teollisuus, kaatopaikka ja myrkkysuo, hautausmaa ja kirkko.
- Tavoite: iske kolme roihua palamaan. Jokainen vahvistaa iskua (lävistys, kolme kaarta, kaksinkertainen voima), parantaa, tallentaa ja kutsuu lauman. Kolmas avaa hautausmaan portin, jonka takana on Kellonsoittaja. Voiton jälkeen vapaa jatko.
- Viholliset: Raato (neljä ulkoasua, yksi juoksee, kädet irtoavat), Ryömijä, Koipeliini, Tuijottaja (sylkee) ja Kellonsoittaja (rengas, jossa on aukot, rynnäkkö ja laumakutsu).
- Jälki: ruumiinosat, veri ja lammikot jäävät maahan istunnon ajaksi, veriset jalanjäljet. Punaiset tynnyrit räjähtävät ketjussa.
- Käsin-tilan kääntö `sCurve`, 0,42–0,82 s.
- Lataukset näkyvät oikean tatin kehällä ja vajaina jäbän jaloissa. Hernekeittotölkki antaa sydämen.
- Tietokoneella WASD (suunnat kuvan mukaan), hiirellä veto ja päästö tai nuolet, kamera Q tai välilyönti.
- Tallennus `tuhkajaba:v1`, vienti ja tuonti tauolta. Äänet syntetisoidaan, ei kuva- tai äänitiedostoja (paitsi `ikoni.png`).

## Rakenne

`index.html`: `engine` (sääntölogiikka ilman DOMia, `TJ`), `models` (`Toon`: pehmeät muodot etäisyyskentistä, jäbä, raadot ja esineet; `Mod`: vokselimallit ja kaupunki), `gfx` (`Paint`: sileän tyylin maa ja seinät, `Ink`: sen varjostimet, `Gfx`: WebGL 2 -piirtäjä), `ui` (`Rig`: luuranko ja liike, ohjaus, tapahtumat, äänet, valikot). Oma pikselifontti upotettuna.

## Testaus

- `sh tuhkajaba/testit/aja.sh`: 25 moottoritestiä (mm. laki: ei kääntöä ilman matkaa, etelä pysyy kaikilla 25 säädöllä, irrotus ei käännä, mutkarata viiveellä) ja selaintesti kooilla 390 x 844, 390 x 664, 320 x 568 ja 844 x 390. Lisäksi botti pelasi pelin läpi automaatilla (0–1 kuolemaa). Mutkarata 150 ja 250 ms viiveellä: kartta kääntyi 235–239°, ei yhtään suunnanvaihtoa.
- Modern Web Guidance: *form-factor-adaptation*, *efficient-background-processing*.

## Ei tarkistettu

- Oikea iPhone: ruudunpäivitys, lämpeneminen, äänet, kahden peukalon tuntuma ja kotinäyttötila. Hidas laite vähentää itse valojen varjoja.

## Avoimet kysymykset

- Jääkö sileä tyyli ainoaksi? Jos jää, pikselityylin voi poistaa ja peli kevenee.
- Tuntuuko venytys ja päästö oikealta, ja riittääkö neljä latausta? Ovatko Vauhdin ja Herkkyyden oletukset (3 ja 3) oikeat uudelle pelaajalle?
- Pitäisikö veren ja ruumiiden säilyä myös pelin sulkemisen yli?

## Seuraava askel

- Emil kokeilee alaspäin kulkua ja täpäytystä puhelimella. Jos ohjaus on valmis, seuraavaksi tarinan runko: mistä lähdetään, mihin matkataan ja mitä matkalla oppii.

## Emilin kommentit
