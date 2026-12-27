# Lautturi · Tampereen sisätilat 12

Tässä paketissa on 36 uutta katuovea ja 73 pelattavaksi tarkoitettua tasoa.
Kahdessatoista monikerroksisessa talossa on yhteensä 49 tasoa, joista 37
on katutason yläpuolella. Lisäksi mukana on 24 pienempää yhden tason paikkaa.
Kerros ei tarkoita yhtä huonetta. Huoneille on määritelty yhteensä 283 erillistä
paikkaa. Käytäviä ja porrastasanteita ei ole laskettu niihin.

## Kokeile näitä reittejä

Valitse **Valitse alue → Tampere** yhteisessä versiossa, johon sisätilapaketti
on liitetty. Kadun puolella **Kartta → Ovet ja kulku** auttaa löytämään paikan.

- Elokuvatalo Kajastuksessa lippuaulasta pääsee toiseen kerrokseen katsomon
  keskikäytävälle, kolmanteen leikkaamoihin ja neljänteen elokuva-arkistoon.
- Kidekirjastossa alakerran lainaussaarekkeen voi kiertää molemmilta puolilta.
  Ylempänä lasten tilat, karttakokoelma, äänikirjat ja lukusopet vaihtavat
  kerroksen ilmettä ja kulkureittejä.
- Konepaja Viilassa suuri kokoonpanohalli vaihtuu ylempänä puutöihin,
  pienempiin mallihuoneisiin ja toimistoihin. Asuintalo Saran kerroksissa
  on erilaisia koteja, yhteistupa ja ullakkokerho.
- Pienemmistä ovista löytyy esimerkiksi kellosepän liike, pimiö,
  kirjansitomo, savityöhuone, kasettikauppa ja harmonikkahuone.
  Niihin ei ole sidottu palkintoja, tehtäviä, henkilöitä eikä juonta.

## Liittäminen

Lähtöversio on `c4029633`. Sen `index.html` tuntee vanhat tilat. Tämä
toimitus lisää vain Tampereen aineiston, valmistelun ja kokeen. Julkaisu,
porrasvalikko, siirtymä sekä saman WebGL-kameran, valon ja hahmon käyttö
kuuluvat pelin yhteiseen toteutukseen.

1. Nouda [sisat.json](./sisat.json) vain kaupungille `tre`. Tunnus on
   `tre-sisat12`. Säilytä lisäksi `tre3-lansi` muuttumattomana. Uusi tiedosto
   on sisätilapaketti, joten se ei tarvitse `alue.json`-tiedostoa eikä omaa
   karttaruutua. Lähtöversion `excursions()` olettaa `TILES[key].id`-viitteen.
   Käytä sille erillistä kaupunkitietoa. Pelkkä lisäys `INDOORS`-listaan
   ei riitä.
2. `retki.js` lukee kaikki tasot `roomsOf`-funktiolla. Säilytä täysi
   tunnushakemisto latausta, paikkaviitteitä ja portaita varten. Rajaa
   ulko-ovien haku, karttapisteet, lukumäärä ja kohdelista ehtoihin
   `level == null || level === 0`. Muilla tasoilla sama `door` on vain
   ulkoankkuri. Vanhat 30 ovea ja uudet 36 muodostavat 66 katukohdetta.
   Älä laske ylempien tasojen `found`-merkintöjä uusiksi katuoviksi.
3. `level` on kokonaisluku nollasta alkaen. Katutaso on 0 ja sen
   `levelLabel` alkaa merkinnällä `1. krs`. `floor` on edelleen materiaali.
   Yksi `stairs: [x,z]` tarkoittaa porrastasanteen keskipistettä
   paikallisina metreinä. Yksitasoisilta kohteilta kenttä puuttuu.
   Kerrosvalinnassa näytä vain saman `buildingId`:n muut tasot
   numerojärjestyksessä. E tai toimintopainike, lyhyt siirtymä ja saapuminen
   kohteen omalle tasanteelle. Peruuttaminen ei liikuta pelaajaa.
   Portaan ja `entry`-pisteen väli on 4,3 m. Hissiä ei käytetä.
4. Käytä `entry`-pistettä kadulle paluuseen vain katutasolla. Ylempänä
   se on vapaa paikallinen varapiste. Säilytä ulkona oleva hahmo ja kulkuväline
   entisellä paikallaan. Palauta V1-tallenteen `retki.inside` täydellä
   tasotunnuksella ja arvoilla `x,z,a`. Nykyisen version
   `nearby()`, `insideMap()` ja piirron ulosnuoli tarvitsevat katutasoehdon.
5. Pidä vain kulloisenkin kerroksen renderöinti, törmäykset ja valot
   aktiivisina. Muut tasot ovat pelkkää dataa. Yhdellä tasolla on enintään
   158 piirrettävää esineriviä. Lämmin, viileä ja neutraali valo on merkitty
   lampun väriin. Ikkunat sijoittuvat ulkoseinille. Portaiden matot ovat
   ylitettävää pintaa. Yksi pelimetri on yksi metri myös sisällä.
   Edellisen version 2D-piirto käyttää kiinteää valon sävyä.
6. Lähtöversion `testit/retki.cjs` olettaa 30 katuovea pakettia kohti ja
   uloskäynnin jokaiselta tasolta. Erota yhteisessä testissä kerrokset ja
   katuovet. Säilytä V1-avain ja tarkista vanhat ovet molempien kanssa.

## Tarinastudion pysyvät paikat

Tasoavaimen muoto on `paketti/id`. Esimerkiksi `tre-sisat12/kajastus-1`
on elokuvatalon toinen kerros, rakennustunnus on `tre12-kajastus`.
Tason `zones` sisältää huoneet. Jokaisella on paikallinen `id`, nimi,
`box: [vasen,ylä,oikea,ala]` ja esteetön piste `at: [x,z]`. Esimerkiksi
katsomo on tämän tason `n1`. Säilytä sekä tasoavain että huonetunnus ja
muistiinpanon omat paikalliset metrit. Käytävällä tasoavain ja metrit riittävät.
Origo on pohjan vasen yläkulma, x kasvaa oikealle ja z alas.
Näyttönimi, listaindeksi tai ulko-ovi yksin ei yksilöi tilaa.

Uudet rakennukset saavat uudet avaimet. Älä kierrätä vanhoja tunnuksia.
Älä siirrä tai peilaa julkaistua huonetta. `kulku.cjs` lukitsee tämän
kierroksen sijainnit ja tunnukset järjestyksestä riippumatta. Kun laajennat
aineistoa, vertaa vanhat paikat ensin ja lisää uudet lukitukseen erikseen.

## Tarkistukset

Aja tässä kansiossa Node.js:llä `node rakenna.cjs --check` ja
`node kulku.cjs`. Jos muokkaat lähteitä, `node rakenna.cjs` kirjoittaa
paketin uudelleen. [talot.cjs](./talot.cjs) sisältää erilliset talot,
ovet, kerrokset ja huonevalinnat. [kalusteet.cjs](./kalusteet.cjs) määrittää
tilakohtaiset esineryhmät. [rakenna.cjs](./rakenna.cjs) sijoittaa seinät,
aukot ja kalusteet. Peli ei suorita näitä rakennusskriptejä.

Koe lukee viisi kaupunginosaa, vanhan sisäpaketin, molemmat reittiaineistot
sekä pelin omat `makeEngine`, `prepare`, `state` ja `free`-toiminnot.
Aseman ja ovien välinen yhteys etsitään metrin ruudukolla. Sisätila tarkistetaan
25 cm ruudukolla ja reitit kuljetaan hahmon askelilla. Mitataan kalusteiden
ja seinien keskinäiset osumat, sisääntulo, tasanteet, huonekohtainen käynti,
tallennus ja paluu. Koe simuloi kerrosvalinnan kutsumalla `enter`-metodia
kohteen tasanteella. Se ei testaa arkkitehdin lopullista käyttöliittymää.

## Aineisto ja käyttöoikeudet

Sisätilat, sisustukset ja pelilliset ovipisteet ovat fiktiota. Kapasiteettia,
turvajärjestelyjä, todellisia sisäänkäyntejä tai oikeita pohjapiirroksia ei ole
käytetty. Ovipisteet valittiin olemassa olevan pelin ulkokuorten ja
kuljettavien pintojen mukaan. Ei uutta ulkokarttaa. Nykyinen kaupunki säilyy
2 400 × 1 200 metrin laajuisena, EPSG 3067, origo (328000, 6822850).
Ovi käyttää kaupungin paikallisia metrejä. Alkuperäinen aineisto on rajattu
ja muokattu peliin.

Karttatiedot © Tampereen kaupunki 2026 ·
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ·
[Tampereen kaupungin rajapinnat](https://www.tampere.fi/kartta/paikkatietoaineistojen-latauspalvelut-ja-rajapinnat).
Vanhojen pakettien tarkat haut ja muunnokset löytyvät lähteistä
[asema](../tre/LAHTEET.md), [Tammela](../tre-ita/LAHTEET.md),
[keskusta](../tre3-lansi/LAHTEET.md), [etelä](../tre7-etela/LAHTEET.md) ja
[itä](../tre7-ita/LAHTEET.md). Ulkopuolisia kuvia, ääniä tai pelikirjastoja
ei lisätty.
