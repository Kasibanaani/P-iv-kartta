# Pilviposti · tila

**Versio** 1.0.2 · **Päivitetty** 26.12.2026 · **Haara** studio/perhe · **Polku** pelistudio-perhe/
**Julkaisuosoite** https://kasibanaani.github.io/P-iv-kartta/pelistudio-perhe/

## Tarkoitus ja toteutussuunnitelma
Sumu-kettu käynnistää kuuden puutarhasaaren postin. Peli sopii myös noin 10-vuotiaalle. Kaikki tarinan vaiheet voi yrittää uudelleen menettämättä edistymistä. Sovellus ei lataa kirjastoja, kuvia tai ääniä. Ei kirjautumista eikä ostoksia oikealla rahalla.

1. Kopioi Tuhkajäbän 1.5:n (10c1df6577efa247dcd0c089bc3fff622ef8ac6c) liike, kamera, käsiohjaus, törmäykset, sileä piirtoputki, luuranko ja tähtäys. Tee oma maailma ja uudet hahmot.
2. Kuusi tarinalukua päättyy yhteiseen ensilentoon. Ensimmäinen pisara kastelee kukan. Sido paketti ja anna se Pajulle. Seuraa nuolta ja seuraavan tehtävän vihjettä.
3. Postikirja, omat postireitit ja puutarha jatkuvat voiton jälkeen. Asetuksista voi tallentaa kopion. Testaa sekä pelilogiikka että pelisivu ja vie vain omaan haaraan.

## Tarkistuspisteet
- Kartta ja säännöt, 90 kukkaa ja kuusi istutuspaikkaa, 30 postimerkkiä, 6 saarta sekä keskuslaituri.
- Tarina, 36 tehtävää sekä lähtö. Toimituksia, leijaratoja, sävelsarjoja, valojen saattamista ja ilmalaivan kuusi osaa. Väärä sävel käynnistää vain sarjan alusta. Leijaradan aika ei estä jatkoa. Hahmo ei kuole. Viimeisen lennon keskeytys näyttää päätöskirjeen. Sen voi lukea myöhemmin postikirjasta.
- Lisäposti, 48 vaihtuvaa tilausta kierroksessa, rataennätykset ja merkkijahdit. Pulmakirjassa 36 käännettävää putkirataa, jotka palkitsevat helmillä ja lisäsadolla. Kaupasta neljä eri parannusta. Laiturin puutarha antaa kolminkertaisen perussadon.
- Äänet syntyvät selaimessa. Ei musiikkia. Automaattikamerassa sivuliike kääntää, etelä pysyy. Käsikamera, vauhti ja herkkyys säilyvät. Vasen liikuttaa, oikea tähtää ja vapautus kastelee, keskeen veto peruu. Napautus osuu lähelle. WASD, hiiri tai nuolet, Q/välilyönti, E, M ja P/Esc.
- Tallennus vain avaimella `pilviposti:v1`. Sisällä peli (`app: pilviposti`, `ver: 1`) ja laiteasetukset. Vienti `pilviposti.json` tai teksti. Asetukset jäävät laitteelle. Sekä korvaus että nollaus vaativat vahvistuksen. Tarkistetaan myös osatehtävät, lajien määrät ja pulman palojen muoto. Ensimmäinen versio ilman pulmakenttiä avautuu tyhjällä pulmakirjalla.

## Rakenne
Koko sovellus on index.html. `engine` sisältää TJ-moottorin, kartan, automaatin neljä keilaa, tehtävät, putket ja tallennuksen. `models` mallintaa Sumun ja muut hahmot etäisyyskentistä. `gfx` sisältää Paintin, Inkin sekä WebGL 2 -piirron, varjot ja valot. `ui` sisältää askelluksen ja animaatiot (Rig), äänet, syötteet, postikirjan ja käyttöliittymän. Ei taistelua, vanhan pelin vihollismalleja, jälkiä eikä vaihtoehtoista pikselitilaa. Modern Web Guidance · form-factor-adaptation.

## Kylmäkäynnistys 1.0.2

- Versiossa 1.0.1 selaimen ensimmäinen ruutuleima saattoi olla vanhempi kuin alustuksessa luettu kellonaika. Negatiivinen aika-askel pimensi ympäristön ja saattoi laukaista tallennusvaroituksen.
- Aloitus ja jatkaminen käyttävät nyt ensimmäisellä ruudulla 16,7 millisekunnin aika-askelta. Sen jälkeen verrataan vain peräkkäisiä ruutuleimoja. Enimmäisaskel pysyi 50 millisekunnissa. Piirtäjä saa täyden kirkkauden heti. Modern Web Guidance · identify-heavy-scripts.
- `node pelistudio-perhe/testit/kaynnistys.cjs` sekä `SELAIN=webkit node pelistudio-perhe/testit/kaynnistys.cjs` mittasivat ensimmäisen ympäristökuvan pikselit ennen puskurinvaihtoa sekä otsikossa että pelissä. Chromium/SwiftShader ja WebKit läpäisivät normaalin käynnistyksen, 1,8 s lisäviiveen selaimen omalla kellolla sekä erikseen ensimmäisen aikaleiman siirrot −120 ja +120 sekunnilla. Samalla vanhalla leimalla vertailutesti havaitsi 1.0.1:n tumman kuvan. Koe tarkistaa näkyvyyden ensimmäisessä valmistuneessa kuvassa. Se ei aseta aikarajaa 3D-mallien luonnille.
- 16/16 moottoritestiä läpi. Moottorin sisältö on identtinen julkaisun be92470 kanssa. Kaikki 20 aiempaa QA-tallennusta palautuivat ja tallentuivat uudelleen. Tallennusmuoto säilyi.

## Korjauskierros 1.0.1

- Tuonti vertaa toimitettujen ja sidottujen pakettien tarvikkeita, laukkua ja istutuksia enimmäissatoon. Mahdottomat rata-ajat hylätään. Myös selaintallennus tarkistetaan ennen edellisen korvaamista. Avain ja tiedostoversio säilyivät. QA:n 20 aitoa 1.0-tallennusta kelpasivat.
- WebGL-katko vapauttaa syötteet, keskeyttää äänen sekä pysäyttää ajan ja piirron. Piirron palatessa sivu latautuu uudelleen. Kesken ensilennon tallennettu peli näyttää Jatka-napista loppukirjeen. Oletuksena on, että selaintallennus on käytettävissä.
- Uusi peukalo-ote alkaa omasta pisteestään myös peräkkäisissä vedoissa. Enter ja välilyönti aktivoivat kohdistetun napin. Modern Web Guidance · accessibility.
- Kellon numero on ylimpänä opasteessa. Seuraava numero korostuu keltaisella. Ruusurinteellä on oma soraväri. Sadonkorjuu antaa lisäkukan joka 5. tai 3. kastelulla. Kastesade kertoo antavansa yhden lisäkukan, myös ruukussa. Ensimmäinen rata kertoo aikarajattomuudesta ja lento näyttää oman otsikkonsa.

## Version 1.0.1 testaus
Aja repon juuressa `sh pelistudio-perhe/testit/aja.sh` (Node ja Playwright). `SELAIN=webkit` valitsee WebKitin, `CHROMIUM` voi osoittaa Chromium-suoritustiedostoon. Selaintesti käyttää paikallista kertakäyttöistä HTTP-palvelinta ja polkua /pelistudio-perhe/. `PILVI_URL` ohjaa testin omaan erilliseen testiympäristöön.
- 16 moottoritestiä läpi. 25 yhdistelmää alaspäin ja pysähdyksissä, sivukierto ja käsikamera. Botti kulki tavallisilla liike- ja laukaisusyötteillä ilman sijainnin tai resurssien ohituksia tarinan alusta loppuun ja jatkoi tallennuksesta ensimmäiseen lisätilaukseen. 48 tilausta ja 30 merkkiä tarkistettu erikseen valmistelluilla tilanteilla. Ratkaistu kaikki 36 putkirataa tallennuksen kautta.
- Lisäksi QA:n reittibotti pelasi uuden version automaattikameralla tarinan läpi. Omilla keräyksillä kaikki 48 tilausta ja 49. tilaus, 30 merkkiä sekä kuusi uusintarataa onnistuivat. Käytettiin QA:n reittiohjelmaa muistissa ilman tiedostojen kirjoitusta QA:n kansioon.
- Version 1.0 Chromiumin 320 × 568 kokeessa aloitus, kosketuskastelu, sitominen ja tauko toimivat. WebGL-virhekoodi 0. WebKitin aloitus ja pelikuva katsottu koossa 390 × 844.
- WebKitin HTTP-ajo läpi. Kohdistettu Enter ja välilyönti, puuttuva sato sidotussa paketissa, nopea uusi ote, aloitus, kosketus ja kaksoiskosketus, tähtäyksen peruutus ja päästö, ääni-, kamera- ja taukonapit, selaimen kohdistuksen menetys, postikirja, ensimmäinen pulma, tekstipalautus, virheellinen tuonti, vahvistettu nollaus, WASD, hiiri ja uudelleenavaus. Valikkojen tarkistus koossa 320 × 568, 390 × 664, 844 × 390, 390 × 844, 1280 × 720 ja 1440 × 900. Vanhojen pulmakenttien puuttuminen on katettu omalla testillä.
- Uusi `SELAIN=webkit node pelistudio-perhe/testit/keskeytys.cjs` pakotti WebGL-katkon liikkeessä, lisäradalla ja lennolla. Aika, paikka ja reitti säilyivät kaikkien kolmen uudelleenlatauksen yli. Ei WebGL-virheitä. Jatkaminen ja loppukirje onnistuivat.
- Erillinen `SELAIN=webkit node pelistudio-perhe/testit/loppu.cjs` tarkistaa kellonumeroiden kontrastin kolmesta WebKit-kuvasta ja toistaa loppukokeen. Tuo moottorissa pelatun lennon lähtötilanteen tiedostona, käynnistää lennon, keskeyttää sen kohdistuksen menetyksellä ja avaa loppukirjeen. Jatkaa lisätilaukseen, vie tiedoston ja tarkistaa nimen ja sisällön. WebKitissä läpi.

## Ei tarkistettu
Oikean iPhonen Safari, kotinäyttö, kahden peukalon fyysinen tuntuma, äänen kuuluminen, lämpö, piirtonopeus ja Tiedostot-sovelluksen siirto. Monen tunnin ihmispelitestausta ei tehty. Automaattipelaajan noin kahdeksan minuutin tehokierros ei mittaa ihmispelaajan kestoa. Versio 1.0.1 on julkaistu. Käynnistyskorjaus 1.0.2 on testattu erillisessä työhaarassa ennen integraatiota.

## Seuraava askel
QA varmistaa kuumakorjauksen ennen yhdistämistä ja tarkistaa kylmäkäynnistyksen uudelleen Pages-osoitteesta.

## Avoimet kysymykset
Kuinka nopeasti nuori pelaaja löytää postikirjan? Riittävätkö alkuopastus ja nuoli ensimmäiseen leijarataan asti?

## Emilin kommentit
