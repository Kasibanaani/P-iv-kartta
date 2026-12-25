# Tuhkajäbä: tila

**Vaihe:** ensimmäinen pelattava näyte · **Versio:** 1.0 · **Päivitetty:** 25.12.2026
**Käyttölinkki:** https://kasibanaani.github.io/P-iv-kartta/tuhkajaba/

## Emilin toive (25.12.2026)

Pikselinen ja piirrosmainen, lähes suoraan ylhäältä kuvattu dystooppinen seikkailu. Vasen tatti liikuttaa, oikea ampuu taikaiskuja. Oma oikean käden nappi kääntää kameran pelaajan suuntaan S-käyränä, muuten kamera pysyy vakaana. Altavastaaja vastaan zombit ja omituiset olennot. Erittäin synkkä tunnelma ja sen mukainen jälki. Pieni avoin maailma tärkeimpien asioiden kokeiluun.

## Valmiina

- Avoin 128 x 128 ruudun kaupunki muurin sisällä: lähiö, market ja teollisuus, kaatopaikka ja myrkkysuo, hautausmaa ja kirkko.
- Tavoite: iske kolme roihua palamaan. Jokainen vahvistaa iskua (lävistys, kolme kaarta, kaksinkertainen voima), parantaa, tallentaa ja kutsuu lauman. Kolmas avaa hautausmaan portin, jonka takana on Kellonsoittaja. Voiton jälkeen vapaa jatko.
- Viholliset: Raato (neljä ulkoasua, yksi juoksee, kädet irtoavat), Ryömijä, Koipeliini, Tuijottaja (sylkee) ja Kellonsoittaja (rengas, jossa on aukot, rynnäkkö ja laumakutsu).
- Jälki: ruumiinosat, veri ja lammikot jäävät maahan istunnon ajaksi, veriset jalanjäljet. Punaiset tynnyrit räjähtävät ketjussa.
- Kamera: kääntö vain napista, `sCurve`, 0,42–0,82 s. Jos vasen tatti on pohjassa käännön aikana, kävelysuunta säilyy, kunnes peukalo liikkuu tai irtoaa.
- Voima (sinertävä kehä oikean tatin ympärillä) kuluu iskuista ja palautuu. Hernekeittotölkki antaa sydämen.
- Tietokoneella WASD, hiiri tai nuolet, kamera Q tai välilyönti.
- Tallennus `tuhkajaba:v1`, vienti ja tuonti tauolta. Äänet syntetisoidaan, ei kuva- tai äänitiedostoja (paitsi `ikoni.png`).

## Rakenne

`index.html`: `engine` (sääntölogiikka ilman DOMia, `TJ`), `models` (vokselimallit, seinä- ja maapinnat), `gfx` (WebGL 2, matala tarkkuus, ääriviivat, valot, varjot, verikerros), `ui` (ohjaus, tapahtumat, äänet, valikot). Oma pikselifontti upotettuna.

## Testaus

- `sh tuhkajaba/testit/aja.sh`: 12 moottoritestiä ja selaintesti kooilla 390 x 844, 320 x 568 ja 844 x 390. Lisäksi botti pelasi pelin läpi viisi kertaa (0–2 kuolemaa).
- Modern Web Guidance: *form-factor-adaptation*, *efficient-background-processing*.

## Ei tarkistettu

- Oikea iPhone: ruudunpäivitys, lämpeneminen, äänet, kahden peukalon tuntuma ja kotinäyttötila. Hidas laite vähentää itse valojen varjoja.

## Avoimet kysymykset

- Onko kameran käännön nopeus ja napin paikka hyvä peukalolle? Onko vaikeus sopiva?
- Pitäisikö veren ja ruumiiden säilyä myös pelin sulkemisen yli?

## Seuraava askel

- Emil kokeilee puhelimella. Säädöt sen mukaan ennen uutta sisältöä.

## Emilin kommentit
