# Pruju

**Versio 0.2** · **9.12.2026** · [Avaa Pruju](https://kasibanaani.github.io/P-iv-kartta/pruju/)

Pruju tekee puhelimesta omien ohjekirjojen lukulaitteen. Ohjekirjat ja sivut ovat Holvissa (vault123) tavallisina Markdown-tiedostoina, joten tekoäly voi kirjoittaa niitä suoraan. Puhelin ensin, toimii myös tietokoneella.

## 0.2 (9.12.2026, Emilin palaute puhelimelta)

- Yläreuna: kotinäytöltä avattuna 30 px lisätilaa Dynamic Islandin sumennuksen alle (sama ratkaisu kuin Juuressa ja Kaikissa), tilarivi `default` eikä läpikuultava.
- Alapalkki kompaktiksi: napit 36 px, alapalkki noin 45 px + pieni kotiviivan väli (aiemmin 56 px + koko turva-alue). Poikkeama appilinjan 44 px:stä Emilin pyynnöstä.
- Ei tarkistettu iPhonella: poistuuko alareunan ylimääräinen kaistale (johtui todennäköisesti läpikuultavasta tilarivistä kotinäytön apissa).

## Mitä on rakennettu (0.1)

- **Kirjahylly → Sisällys → Sivu.** Hyllyssä ohjekirjat omissa väreissään. Sisällys on sivujen oma järjestys ja samalla tietokanta: aihesanoilla suodatus, tila *Jokin* tai *Kaikki*. Edellinen/seuraava kulkee suodatetussa järjestyksessä, linkit vievät minne tahansa ohjekirjassa suodatuksesta välittämättä.
- **Lukutila ja muokkaustila** yhdellä napilla alapalkissa (kynä / ruksi). Kaikki ohjaimet alapalkissa: Sisällys, edellinen, seuraava, takaisin, muokkaa, valikko. Lukutilassa sivu vierii vain sisällön loppuun; muokkaustilassa alla on tyhjää kanvasta, jonka napautus aloittaa uuden tekstin.
- **Elementit:** teksti, lasihuurteinen laatikko, lasihuurteinen nappi ja synkronoitu upotus. Mikä tahansa elementti voi olla linkki toiselle sivulle (⋯-valikko), ja minkä tahansa sanan voi linkittää: kursori sanaan → näppäimistön yläpuolella *Linkitä: sana* → sivulista (tai uusi sivu sanan nimellä). Linkki näkyy värinä.
- **Asettelu:** elementit allekkain; kahvasta raahaamalla toisen viereen (vasen tai oikea reuna) tai omalle rivilleen. Rinnakkaiset jakavat leveyden tasan; alakulman väkäsestä leveys ja korkeus, tasajako napsahtaa kohdalleen. ⋯-valikossa *Tasaa koko*.
- **Upotus:** Lisää → Upotus → sivu → kappale. Teksti muuttuu molemmilla sivuilla, kun sitä muokkaa kummassa tahansa.
- **Ulkoasu ohjekirjakohtaisesti:** pohja (Hiillos, Musta, Yö, Paperi), 8 palettia × 4 yhteensopivaa aksenttia (linkit ja napit, laatikot, aihesanat, korostus), tekstikoko 14–19.
- **Ei tallennusnappeja:** kaikki tallentuu heti laitteelle ja lähtee Holviin muutaman sekunnin päästä. Kumoa muokkaustilassa. Ikkunat sulkeutuvat ulkopuolisesta napautuksesta.
- **Holvi-synkka:** avain Valikko → Holvi (tai Kaikki-appin avain käy sellaisenaan). Synkka avattaessa, minuutin välein ja muutosten jälkeen. Ristiriita: Holvin versio jää, laitteen versio tallentuu viereen `-ristiriita-`-nimellä. Poisto siirtää tiedoston `arkisto/`-kansioon. *Etsi koko Holvista* löytää muualla olevat tiedostot, joissa on `pruju:`-alkutieto, ja sen jälkeen uudet löytyvät synkan yhteydessä.
- Vienti ja tuonti tiedostona (`Pruju.json`) Valikossa.

## Tiedostomuoto

Kuvattu tekoälylle Holvissa: `ohjeet/pruju.md`. Lyhyesti: ohjekirja = kansio `pruju/<tunnus>/` + `_kirja.md` (nimi, ulkoasu, `jarjestys`); sivu = oma tiedosto, alkutiedoissa `pruju: <tunnus>` ja `aihesanat: […]`; elementit `::: laatikko {…}` … `:::`; linkit `[[tiedostonimi|teksti]]`.

## Ei tarkistettu

- Testit ajettiin tietokoneen Chromiumissa (390 ja 320 px, kosketus päällä) GitHub-rajapinnan vastineella. **Ei oikealla iPhonella eikä oikeaa Holvia vasten.**
- iPhonella varmistamatta: raahaus sormella (kahva ja väkänen), näppäimistön yläpuolinen työkalurivi, sanan linkitys Safarin kursorilla, lasin blur-tehon suorituskyky pitkällä sivulla.
- *Etsi koko Holvista* lukee ensimmäisellä kerralla noin 1 300 tiedostoa (GitHubin pyyntöraja 5 000/h): kestää ehkä minuutin.

## Tiedossa olevat rajat

- Muokkaustilassa väliotsikko näkyy muodossa `## Otsikko` ja luettelo `- kohta` (H- ja luettelonapit lisäävät ne). Lukutilassa ne ovat valmiita.
- Pruju-sivut näkyvät myös Kaikki-appissa, jossa `:::`-rivit näkyvät sellaisinaan.
- Ohjekirjojen järjestystä hyllyssä ei voi vielä muuttaa (luontijärjestys).

## Seuraava askel

Emil kokeilee puhelimella: uusi ohjekirja, pari sivua, linkki, nappi, rinnakkaiset napit, upotus ja synkka toiselle laitteelle.

## Avoimet kysymykset

- Piilotetaanko Pruju-sivut Kaikki-appista (kansio `pruju/` pois Kaikin muistiinpanoista)?
- Tarvitaanko koko appin tekstikoko ohjekirjakohtaisen lisäksi?

## Testit

`sh pruju/testit/aja.sh`. Modern Web Guidance: light-dismiss (Safari ei tue `closedby`-attribuuttia, joten ulkopuolinen napautus on oma kuuntelija).

## Emilin kommentit

