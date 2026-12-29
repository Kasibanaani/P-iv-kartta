# T1 · M1a:n lähtötilanne ja testisuunnitelma 29.12.2026

**Tämä on lähtökoe.** M1a:n rajapinta, koesarjat ja niiden toteutukset odottavat erillistä tarkistusta. Pelitiedostoihin, aiempiin testeihin ja rajoihin ei ole tehty muutoksia.

Testattu main `4110cb3f1aaa617dafa5d91de437cf8d7889b06b`. Päivityksissä `9b81c63` ja `b80854b` muuttuivat vain Karkun tilateksti ja työnjako. Kaikissa `python3 karku/kokoa.py --tarkista` ilmoitti `index.html vastaa osia`. Osista koottu peli ja [julkaistu peli](https://kasibanaani.github.io/P-iv-kartta/karku/) olivat samat 381 962 tavua. SHA-256 on `2a616d0632685c1f12442316bfb2d7acaa27e16c87554ad1239a5516e7918bda`.

## Käyttölinkki ja tallennus

Tietokoneella Linuxin Playwright 1.62.1, Chromium 151.0.7922.34 ja WebKit 26.5, WebGL 2. Avasin verkosta tavallisen osoitteen ja [tulevaisuuden ensimmäisellä hahmolla](https://kasibanaani.github.io/P-iv-kartta/karku/?aika=tuleva) molemmissa selaimissa, 390 × 844 ja pikselisuhde 2. Kaikki neljä vastausta tulivat tilalla 200 ja vastasivat koontia tavulleen.

Kummassakin selaimessa käytin eristettyä profiilia, jossa oli `karku:v1`-testitallenne ja jatkopaikka sillalla. Molemmat osoitteet näyttivät jatkonapin. Napautin uuden Paon käyntiin. Tavoitteena oli Silta. Tavallinen peli poisti vanhan jatkopaikan, kokeilu säilytti koko tallenteen tavulleen. Palautin lähtötallenteen osoitteiden välissä. Ensimmäinen WebKit-kokeeni luki tavoitteen liian varhain, ennen pelikellon etenemistä. Uusin mittauksen toisella peliruudulla. Chromiumin ensimmäinen avaus antoi `ERR_CERT_AUTHORITY_INVALID`. Käytin vain eristettyyn testiprofiiliin rajattua varmennepoikkeusta ja sallin siinä pyynnöt kahteen yllä mainittuun osoitteeseen. WebKit ei tarvinnut poikkeusta.

## Tuntuma, kylä ja vanhat seinät

- `sh karku/testit/aja.sh pako muu vartio` päättyi riviin `Kaikki läpi`. Pako 4/4, muu logiikka 33/33. Se kattaa myös esimerkkikylän ja -tien. Tuntuman 35 lukua, ajanvaihto ja hahmokortit läpäisivät vartion. Kameran viive ja ajat läpäisivät omat uusintansa.
- [Uusi kylätesti](../testit/m1a-kyla.cjs) päättyi riviin `Laakson törmäykset läpi`. Laaksossa oli 69 umpinaista taloa, esimerkkikylän lisäämisen jälkeen 80. Kummassakin kokoonpanossa käytiin järjestyksessä nyky, tuleva ja paluu nykyyn. Per kierros vertailtiin 552 ja 640 seinäpistettä sekä 828 ja 960 kameran sädettä. Jokaiselta sivulta tarkistettiin etäisyys ja normaali 20 cm seinän sisä- ja ulkopuolella, törmäyshaun osuma seinän sisäpuolella sekä kameran säde 1,5 m:n korkeudella ja katon molemmin puolin. Talot ja puusto täsmäsivät kumpikin omaan vertailumaailmaansa.
- Kylä luotiin vain testin muistissa. Tällä ei vielä kokeiltu uusien sarjojen seinäaukkoja.

## Piirtokuorma

`koekentta.cjs` antoi samat 14 tulosta Chromiumissa ja WebKitissä. 844 × 390, pikselisuhde 2, kaukaisin kamera, 34 zombia. Sarakkeet kertovat piirtokutsujen ja kolmioiden erilliset enimmäismäärät 20 ruudusta. Vertailu käyttää oletushahmoa nykyajassa ja teknistä toista hahmoa tulevaisuudessa. Rajoina ovat 310 kutsua, 560 000 kolmiota tiellä ja 580 000 metsäpolulla.

| Piste | Nyky, kutsut | Nyky, kolmiot | Tuleva, kutsut | Tuleva, kolmiot |
|---|---:|---:|---:|---:|
| Solatie 560 | 282 | 492 475 | 282 | 440 717 |
| Solatie 760 | 289 | 500 614 | 289 | 415 548 |
| Kylä 975 | 290 | 532 090 | 290 | 505 589 |
| Serpentiini 1 500 | 263 | 485 352 | 263 | 439 202 |
| Peltotie 330 | 241 | 411 187 | 241 | 380 848 |
| Metsäpolku 250 | 277 | 551 704 | 277 | 454 547 |
| Rantatie 380 | 263 | 459 682 | 263 | 391 969 |

## Kuvat ja käynnistys

- Kummankin selaimen `koekentta.cjs` ja `--kierros` päättyivät riviin `Koekenttä läpi`. Nykyajan kuudessa kuvaparissa selainta kohti oli 0 muuttunutta pikseliä. Paikka ja kamera säilyivät. Näkymät olivat pelto, kylä, sillan tulotie, metsäpolku, kylän hämärä ja yö. Myös kokeilu, asetukset, ennätykset, jatkopaikka ja paluu tavalliseen osoitteeseen läpäisivät kokeen.
- Automaattikuski ajoi oletuspelin Paon loppuun kummassakin selaimessa koossa 390 × 844 ja 844 × 390. Silta 61,5 s ja maali 131,0 s. Uudelleenlatauksen jälkeen Vapaassa ajossa liidin aukesi, näytekorkeus oli 6,7 m ja lasku onnistui 6,2 s kohdalla. Pelikelloa tahdistettiin, eikä väliruutuja piirretty koko matkalta.
- Uusi testi WebKitissä valinnalla `--otos` päättyi riviin `Kahden kuvan otos läpi`. Kyläkadun ja talon neljässä kuvaparissa oli 0 muuttunutta pikseliä. Kummassakin ajassa käytettiin ensimmäistä hahmoa. Uuden testin ensimmäisessä luonnoksessa valitsin talon, jonka kuvauspaikka osui naapurin seinään. Korjasin testin käyttämään kuvaustyökalun taloa. WebKit pyysi lisäksi kotinäytön manifestia. Tarjoan sen ja sovelluskuvakkeet paikallisesti. Varsinaisen 20 kuvaparin vertailun aikaa kohti teen M1a-ehdokkaalla. Kuvissa ei ole vielä yhtään M1a-muutosta.
- Tarkistin julkaistujen pelien neljä aloituskuvaa sekä kuvakokeen otoksia. Paon tavoite ja tie näkyvät. Kylän talot pysyvät samoilla paikoilla, tulevaisuudessa katot ovat auki. Vertailukuvia ei viedä repoon.

Kolme uutta selainprofiilia kutakin sarjaa kohti, koonti paikallisesti, 844 × 390 ja pikselisuhde 2. Ajat ovat millisekunteja. Luvut ovat navigaation alusta laskettuja, niitä ei lasketa yhteen.

| Selain ja aika | Valmistelun mediaani | Ensimmäisen ruudun kolme lukua | Ruudun mediaani |
|---|---:|---|---:|
| Chromium nyky | 11 468 | 42 382, 45 146, 32 984 | 42 382 |
| Chromium tuleva | 8 503 | 33 852, 26 427, 34 895 | 33 852 |
| WebKit nyky | 17 196 | 20 310, 18 148, 21 639 | 20 310 |
| WebKit tuleva | 12 684 | 15 676, 10 463, 16 023 | 15 676 |

**Tulkintaraja.** Koneella oli samaan aikaan muita raskaita ajoja. Ohjelmistopiirto ja ruudun pikselin luku odottavat piirtojonon valmistumista. Nämä ajat kertovat testikoneen kuormitetusta lähtötilasta. Niistä ei voi päätellä puhelimen käynnistysaikaa eikä hyväksyä M1a:n käynnistysnopeutta. Vertaa versioita uudestaan samassa rauhallisessa ajossa.

## Havainnot lähtöajossa

Rinnakkainen `sh karku/testit/aja.sh` päättyi riviin `VIRHEITÄ`. Chromiumin ajo, lento, tietokone ja selainpuolen kuorma läpäisivät. Jalan, ikkunat, kamera ja ajat ylittivät 20 s odotuksen. Laskenta-askel oli 0,770 ms, raja alle 0,5 ms. Uusinnassa laskenta-askel oli 1,199 ms, ja selaimen kuormakoe ylitti avaamisen 20 s rajan. Ikkunat pysähtyi myös neljällä erillisellä yrityksellä `selain.cjs`-tiedoston rivin 161 uudelleenlataukseen. Jalan antoi rivillä 121 ensin vasemmalle pyörteelle ja seuraavalla yrityksellä ensimmäiselle napautukselle `null`. Eleen kestoa ei mitattu. Pelissä napautuksen pitää kestää alle 270 ms. Rinnakkainen kuorma voi vaikuttaa tuloksiin, mutta syytä ei ole osoitettu. Nämä havainnot edeltävät M1a:ta. Seuraavassa erillisajossa jalan päättyi riviin `Kaikki läpi`. Laskenta-askeleen erilliset tulokset olivat 1,005 ja 0,534 ms. Viimeksi mainitulla kerralla selaimen kuormakoe läpäisi.

Kun ensimmäiset selainajot olivat päättyneet, `sh karku/testit/aja.sh kuorma` antoi `Kaikki läpi`. Askel oli 0,473 ms. Kylän mediaani oli 4,0 ms ja 95. prosenttipiste 152,9 ms. Testi tarkistaa mediaanin, ja pitkät yksittäiset viiveet jäivät havaintona voimaan.

**Avoin lähtölöydös.** Ikkunakoe pysähtyi myös ilman muita T1-ajoja sekä erikseen neljälle suorittimelle rajattuna. Toisto repon juuresta `DEBUG=pw:api sh karku/testit/aja.sh ikkunat`. Ajoituslokissa ensimmäinen koko oli 844 × 390. Avaus kesti 14,864 s. Valikko, ohje, asetukset, Pako ja tauko toimivat uudelleenlataukseen asti. Latauspyynnöstä navigointimerkintään kului 13,851 s. Testi ei saanut `load`-tapahtumaa 20 000 ms määräajassa ([selain.cjs, rivi 161](../testit/selain.cjs#L161)). Tämän kokeen asetustarkistus uudelleenlatauksen jälkeen, myöhemmät näyttökoot ja rikkinäisten tallenteiden tarkistukset jäivät kesken. Erillinen koekentän tallennustesti meni läpi. Koko vanhaa sarjaa ei voi merkitä läpäistyksi.

**Pyyntö M1:lle.** Toista ikkunakoe rauhallisella koneella lähtöversiolla ja ehdokkaalla. Jos ilmiö säilyy, erittele vanhan WebGL-kontekstin purku, uuden dokumentin aloitus sekä mallien ja varjostimien valmistelu. Tarkista erityisesti, ettei uudella sivulla käynnistetä käyttämättömiä sarjoja. Säilytä vanha raja. Aikakatkaisun syy on vielä avoin.

## Toistaminen

Aja repon juuresta. Tarvitaan Git, Python 3, Node, Playwright ja sen Chromium ja WebKit. `VERTAA` voi olla myös vanhan pelin HTML-tiedoston polku. Käytä tutkittavan haaran osista tilapäisesti koottua peliä. Aja ajanotto ilman muita kuormakokeita.

```sh
export VERTAA=4110cb3f1aaa617dafa5d91de437cf8d7889b06b
sh karku/testit/aja.sh
node karku/testit/m1a-kyla.cjs
for SELAIN in chromium webkit
do
  export SELAIN
  node karku/testit/koekentta.cjs
  node karku/testit/koekentta.cjs --kierros
  node karku/testit/m1a-laakso.cjs
  node karku/testit/m1a-laakso.cjs --kaynnistys
done
```

Jos T1:n testit ja M1a ovat eri työkopioissa, aseta uusille testeille `PELI` osoittamaan M1a:n tilapäistä koontia. [Uusi kuvavertailu](../testit/m1a-laakso.cjs) käyttää paikallista kopiota samalla URL-polulla, napauttaa Vapaa ajo -nappia ja vertaa kahta versiota saman selaimen sisällä. Täysi ajo kuvaa ensimmäisellä hahmolla kahdeksan maisemaa, kolme muuta valoasetusta ja yhdeksän rakennusta kummassakin ajassa. `--otos` rajaa alustavan kokeen katuun ja taloon. `--kaynnistys` mittaa navigaation alusta piirron valmisteluun ja ensimmäisen WebGL-ruudun pikselin lukemiseen asti. Sama HTML mitataan kolme kertaa aikaa kohti. Eri versioita ajetaan vuorotellen kolme kertaa kumpaakin. Mittaus ei sisällä selaimen käynnistystä eikä verkkolatausta.

## M1a:n tarkistus liitäntäohjeen ja koottavan version saavuttua

Merkitään tuloksiin tutkittu commit ja tuore vertailuversio. Testidata syntyy vain tilapäiseen kopioon. Pelkkä sopimuksen tai katselukuvan tarkastus ei riitä.

1. **Koonti ja oletus.** Kokoa ensin tyhjä sarjakansio, sitten kaksi toisistaan riippumatonta koesarjaa muuttamatta muita lähteitä. Toista käännetyllä luontijärjestyksellä. Tarkista tiedostojen vakaa järjestys, kummankin ajan mitat, korkeus ja malli, lähikuva ja kaukokuva sekä katseluosoitteen rinnakkaiset mallit. Kokeile tuntematonta sarjaa ja puuttuvaa mallia. Tarkista, ettei katselu muuta laaksoa, siemenlukujonoa, valikkoa tai tallennusta.
2. **Nykyinen peli.** Aja samat testit saman selaimen samalla versiolla ennen ja jälkeen. Vaadi nollaa muuttunutta pikseliä kummassakin ajassa, samoja kameratietoja sekä muuttumatonta karttaa. Tarkista vartio, kamera, kylä, pako, lento, jatko sillalta, asetukset ja vanha `karku:v1`. Tarkkaile myös kirjoitusyrityksiä kokeiluosoitteissa. Käy läpi koot 320 × 568, 390 × 844 ja 844 × 390. Erottele Chromiumin elekoe ja WebKitin napautukset.
3. **Seinät.** Tee käännettykin koerakennus. Jätä eri kohtiin aukot eri ajoissa ja muuta yhden seinän korkeutta. Kokeile keskeltä, reunoista, kulmasta, vinosti ja molemmilta puolilta kävellen, juosten ja pyörällä. Aja myös zombi kohti seinää ja aukkoa. Kiinteä osa pysäyttää, aukosta kulkee kumpaankin suuntaan ja nurkasta pääsee pois. Tarkista kameran säde ja lentäjä seinän ala- ja yläpuolella. Vaihda aika edestakaisin ja varmista, ettei edellinen seinä jää törmäyshakuun. Toista M2:n sisällöllä, kun se on saatavilla.
4. **Muisti ja kuorma.** Laske erikseen kummankin ajan lähi- ja kaukomallien reseptikutsut sekä WebGL-puskurien, tekstuurien ja kärkipistetaulukoiden luonnit ja poistot. Käynnistyksessä käyttämättömän sarjan valmisteluja tulee olla nolla. Lähesty kahta saman tyypin rakennusta, poistu vain toisesta ja lopuksi molemmista. Tarkista yhteiskäyttö, vapautuminen sovitun viiveen jälkeen ja sama kuva uudella käynnillä. Toista vähintään kymmenen kertaa, myös ajanvaihdossa. Vertaa jäljellä olevia resursseja, elävien mallien lukua ja puskuritavuja kunkin kierroksen lopussa. Vakaa piirtokutsujen määrä yksin ei osoita vapautumista. Mittaa ensimmäinen ruutu vuorotellen vertailu- ja koeversiolla samalla koneella ilman muita raskaita testejä. Tutki jokainen toistuva hidastuminen. Mittaa myös kuorma kaukaisimmalla kameralla 34 zombin kanssa.
5. **Erillinen tila.** Avaa vain koereittiä pitkin. Varmista oma lattia, seinät, katto, valo ja törmäykset. Merkitse ulkona piirrettävät mallit ja tarkkaile ulkomaailman piirtopolkuja. Maaston, taivaan, veden, metsän, rakennusten ja ulkovarjojen kutsuja ei saa tulla sisällä edes suljetun seinän takana. Kokeile oven reunaa, kulmaa ja kameran ääriasentoja. Varmista ulkona sama kamera ja kuva paluun jälkeen. Kuoren oma koe jatkuu L1:n valmistuttua.
6. **P1.** Kokeile liian kaukaa, pyörän selästä ja jalan sovitusta pisteestä. Kirjaa sijainti, suunta, peliaika, ohjaus ja tallenne. Napauta auki, varmista että liike ja taustapeli pysähtyvät, sulje ja tarkista täsmällinen paluu, vapautuneet ohjaimet sekä uusi avaus. Seuraa verkkopyyntöjä alusta asti. Varsinaisella kohtauksella tarkista lisäksi WebP vasta avattaessa, kokotavoite alle 300 kt, kuvan virhetilanteesta palaaminen, napautuskohdat vähintään 44 × 44 ja molemmat näytön suunnat.
7. **Rajaus.** M1b saa erillisen raportin. Silloin tarkistetaan vasta 10, 100, 250, 500 ja 1 000 km:n vakaus, pitkä ajo, palojen muisti ja toistettavuus, kartta, tiet ja viitat. Puhelimen nopeus, lämpeneminen, ääni korvalla ja todellinen sormituntuma edellyttävät laitekoetta.
