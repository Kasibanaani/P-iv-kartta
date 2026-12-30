# T1 · M1b:n riippumaton koe

**Hyväksytty M1b:n osalta.** Viimeinen alkuperäisen kuormakokeen pari läpäisi kaikki rajat. Mainin askel oli 0,280 ms ja M1b:n 0,264 ms. Aiemmat ylitykset toistuivat molemmilla versioilla. Mittausten vaihtelu jää seurattavaksi, mutta tästä aineistosta ei löytynyt M1b:lle yksilöitävää suorituskykyestettä. Koetie, sivutie, paluut, molemmat ajat, vanhat näkymät ja tallennuseristys läpäisivät tarkistukset.

Tutkittu `karku/m1b` commitilla `22dde72f2a4df7fdd89d74976ae698fbf468456f`. Vertailu oli sen suora vanhempi ja kokeen alun main `43a882fc5c41323abf3d27065a6b2358274a2160`. Vanha peli oli valmiiksi koottu M1a. Uusi koottiin väliaikaiseen hakemistoon. Vertailtavien versioiden `peli.cjs`, `selain.cjs`, `koekentta.cjs` ja `lataa.cjs` vastasivat T1:n alkuperäisiä tiedostoja. Kokeen aikana main päivittyi committiin `c5f96c611d6aa7dc63e51be41a4556196e3cd064`. Karkun osalta siihen tuli vain M1a:n T1-testejä ja raportteja. Pelin koonti pysyi tavulleen samana.

| Koonti | SHA-256 |
|---|---|
| Main | `f5f19b3e0083ab0b7f828ca9dfb000e850e8eadd9080edacfe5a1f0e660f85de` |
| M1b | `7d7bc3572fb551d50719ad9feed8910e4ba9f9b2b5ac2734fcf26efa9ff1f826` |

## Alkuperäiset suorituskykyrajat

Jokainen mittaus oli erillinen prosessi. T1 ajoi yhden kokeen kerrallaan. Koneella oli muitakin istuntoja. Ensimmäisten kahdeksan ajon alkaessa yhden minuutin kuorma vaihteli 23,22–25,72 välillä. Alkuperäinen laskentakoe mittaa 960 askeleen seinäkelloajan keskiarvon lämmittämällä ensin kaksi pelisekuntia. Raja on alle 0,5 ms/askel.

| Pari | Järjestys | Main ms | M1b ms |
|---|---|---:|---:|
| 1 | main, M1b | 0,365 | 0,432 |
| 2 | M1b, main | 0,371 | 0,605 |
| 3 | main, M1b | 0,869 | 0,585 |
| 4 | M1b, main | 0,811 | 0,471 |

Main läpäisi 2/4 ja M1b 2/4. Neljän näytteen mediaanit olivat 0,591 ja 0,528 ms. Mediaaneilla ei korvattu yksittäisten testien rajoja. Parissa 2 vain ehdokas ylitti rajan, parissa 4 vain main.

Kylän alkuperäinen selainmittaus tehtiin järjestyksessä main, M1b, M1b, main. Kukin mittaus kattoi 60 ruutua 20 valmisteluruudun jälkeen. Jokainen selainajo läpäisi kaikki kuusi osuutta. Kylässä laskennan mediaanit olivat 2,9 / 3,3 / 4,9 / 3,2 ms ja 95. prosenttipisteet 7,9 / 9,8 / 24,3 / 26,2 ms. Aiemmin raportoitu yli 8 ms:n mediaani kylässä ei toistunut tässä sarjassa. Kussakin oli 217 piirtokutsua ja noin 398 000 kolmiota. Alkuperäiset rajat ovat alle 8 ms mediaanille, alle 310 kutsua ja alle 560 000 kolmiota. Pitkiä yksittäisiä viiveitä esiintyi silti.

[Erillisessä mittauksessa](../testit/m1b-kuorma.cjs) vertasin seinäkelloa ja pelisäikeen prosessoriaikaa samalla lähtöasetelmalla. Kukin prosessi ajoi viisi jaksoa. Lämpimien jaksojen mediaani laskettiin jaksoista 2–5. Ajoneuvon loppusijainti ja pelaajan terveys täsmäsivät versioiden välillä joka jaksossa.

| Versio järjestyksessä | Ensimmäinen jakso, seinäkello | Lämmin seinäkello | Lämmin säie |
|---|---:|---:|---:|
| Main | 0,296 | 0,172 | 0,163 |
| M1b | 0,311 | 0,254 | 0,238 |
| M1b | 0,251 | 0,242 | 0,230 |
| Main | 0,565 | 0,245 | 0,211 |

Yksikkö on ms/askel. Tässä otoksessa M1b:n lämpimän säieajan mediaanit olivat suuremmat. M1b:n ensimmäisen prosessin viides jakso poikkesi selvästi muista, 1,087 ms seinäkellolla ja 1,028 ms säieaikaa. Pelkkä vuoron odotus ei selitä kaikkia poikkeamia. Tämä lisämittaus ei määrää hyväksyntää.

Lopuksi ajoin muuttamattoman `sh karku/testit/aja.sh kuorma` ensin mainille ja sitten M1b:lle. Kone ei ollut tyhjä. Edeltävän minuutin kahdessatoista viiden sekunnin jaksossa suorittimien vapaa osuus oli 17,6–42,7 %. Käynnistysten yhden minuutin kuormaluvut olivat 16,51 ja 17,64.

| Versio | Askel ms | Kylä mediaani ms | Kylä 95 % ms | Suurin mediaani kuudesta osuudesta ms | Viimeinen rivi |
|---|---:|---:|---:|---:|---|
| Main | 0,280 | 2,5 | 3,9 | 3,3 | `Kaikki läpi` |
| M1b | 0,264 | 3,3 | 16,0 | 3,3 | `Kaikki läpi` |

Kumpikin versio alitti alkuperäisen laskentakokeen rajan kaikkiaan kolmesti viidestä. Kuormituksen vaihtelun vuoksi tätä ei voi tulkita näytöksi nopeutumisesta. Jos integraatiossa raja ylittyy, mittaa sama pari uudelleen ilman muita raskaita ajoja ja säilytä kummankin loki. Jos vain ehdokas ylittää rajan toistuvasti, rajaa tutkimus oletuspelin `Karku.advance`-silmukkaan ja mittaa yksittäisten pitkien jaksojen syy. Raja pysyy alle 0,5 ms:ssa.

## Koetien ja sivutien fyysinen ajo

[Ajokoe](../testit/m1b-matka.cjs) luki saman HTML:n maailman ja pelilogiikan osoitevalinnalla `?maailma=iso`. Testi antoi tavoitenopeuden ja ohjauskulman 120 kertaa pelisekunnissa. Paikkaa, vauhtia tai terveyttä ei korjattu ajon aikana. Testi tarkisti jokaisen askeleen etenemän, pysymisen tien leveydellä, kaatumiset ja maalipisteen. Kaikkia ruutuja ei piirretty.

| Reitti | Tien pituus m | Ajettu m | Maaliero m | Suurin sivupoikkeama m | Peliaika s |
|---|---:|---:|---:|---:|---:|
| Koetie | 49 638,46 | 49 775,65 | 0,312 | 0,209 | 2 263,68 |
| Sivutie | 3 838,90 | 3 842,17 | 0,427 | 0,210 | 321,00 |

Koetie alkoi pelin omasta lähdöstä solan edeltä, joten ajettu matka sisältää myös siirtymän koetien alkuun. Sivutien erillinen ajo alkoi risteyksestä koetien kohdalla 20 695,55 m. Liitos oli alle sentin päässä samasta pisteestä. Kaikilla kuudella viitalla oli oikeat kohdenimet ja törmäykset. Risteyksen kahden viitan nuolet osoittivat vastakkaisiin suuntiin. Kylään syntyi kaksi zombia ja ne poistuivat myöhemmin. Molempiin päätepisteisiin päästiin kaatumatta.

## Pitkät etäisyydet ja muisti

Pisteiden säteet olivat 10, 100, 250, 500, 700 ja 1 000 km origosta. Paikat valittiin suunnassa (0,6, 0,8). Etäisyyskokeet tehtiin siirtämällä näytepistettä. Fyysinen ajo on eritelty yllä. 1 000 km on tekninen testiraja.

- Kaksi kierrosta ja kolmas paluu 10 km:n pisteeseen. Aina 49 palaa valmistumisen jälkeen. Maailman 256 m:n palojen avaimista, paikoista, puista ja taloista laskettu tiiviste täsmäsi jokaisella paluulla. Puun tai kiven törmäyshaku, negatiivinen etäisyys keskipisteessä ja viisi senttiä reunan ulkopuolella tarkistettiin 195–196 kohteesta pistettä kohti.
- Node-keon koko roskankeruun jälkeen samassa 10 km:n pisteessä oli 27 490 408, 27 361 024 ja 27 377 208 tavua. Kahdella kierroksella ei näkynyt matkan mukana kasautuvaa kasvua. Tämä mittaa JavaScript-kekoa, ja erilliset selainmittaukset käsittelevät piirtäjän resursseja.


[Selainkoe](../testit/m1b-selain.cjs) avasi pelin juuripolulla `/P-iv-kartta/karku/?maailma=iso` ja lisäksi valinnalla `&aika=tuleva`. Käytössä olivat Linux, Playwrightin Chromium 151.0.7922.34 ja WebKit 26.5 sekä 667 × 320 kosketusnäkymä. Sivun sisältö tarjoiltiin paikallisesti samasta kootusta HTML:stä. Oikeaa iPhonea tai julkista sivua ei testattu.

- Molemmissa selaimissa ajettiin aluksi W-näppäimellä, avattiin tauko kosketuksella ja vaihdettiin lähikartasta koetien karttaan ja takaisin. Sijaintinuolen selite ja kartan vaihtuminen tarkistettiin. Lähikartan alkuperäinen kuva palautui. Tauon aikana kello pysyi paikallaan.
- Kokeessa vaihdettiin kameran etäisyyttä ja aloitettiin alusta. Tallennuksen `karku:v1` lähtöarvo säilyi tavulleen. Testitilassa ei havaittu yhtään paikallisen tallennustilan kirjoitusta, poistoa tai tyhjennystä. Valikkoon paluu poisti osoitevalinnan ja palautti tavallisen pelin.
- Jokaisessa näytepisteessä oli 49 palaa ja kameran origo siirtyi 256 metrin ruudukon mukaan. Kahdeksan metrin päässä kameran edessä oleva piste projisoitui keskelle. Viiden sentin siirto oikealle erottui jokaisella etäisyydellä.
- Nykyajassa palattiin kaikkiin kuuteen pisteeseen ja vielä toistamiseen 10 km:iin. Tulevaisuudessa käytiin kaikissa kuudessa ja palattiin 10 km:iin. Peliaika ja kameran suunta pidettiin samoina. Kaikissa 16 paluuvertailussa kameran luvut täsmäsivät ja pikseliero oli 0. Vertailu kattoi WebGL-piirtopinnan RGBA-arvot, ei käyttöliittymätekstiä.

Ruohoalueiden määrä saavutti ensimmäisellä kierroksella arvon 5 338 ja pysyi siinä toisella. Varalla oli enintään 192 maastolaattaa. Kaikissa näytteissä oli 12 tekstuuria ja 314 mallia. Kun aktiiviset ja varalla olevat maastolaatat vähennettiin, puskureita oli aina 735 nykyajassa ja 747 tulevaisuudessa. Maastolaatassa on 21 × 21 kärkeä, 12 tavua kärjessä.

| Selain | Nykyajan puskurit tavuina | Tulevaisuuden puskurit tavuina | Nykyajan 10 km:n kaksi paluuta |
|---|---:|---:|---:|
| Chromium | 14 992 436–15 500 644 | 13 091 452–13 599 660 | 15 432 100 molemmilla |
| WebKit | 14 984 524–15 492 732 | 13 083 540–13 591 748 | 15 424 188 molemmilla |

Ensimmäiseen 10 km:n käyntiin verrattuna ensimmäisellä paluulla oli 28 laattaa ja 148 176 tavua enemmän. Erotus vastaa tarkasti näiden laattojen tilaa. Seuraavalla paluulla määrä pysyi samana. Muilla viidellä etäisyydellä nykyajan kahden kierroksen puskuritavut olivat pareittain samat. Koe mittasi WebGL:n elossa oleville puskureille varattua kokoa. Selaimen kokonaismuistia, ajurin todellista muistinkäyttöä tai tuntien yhtäjaksoista selaimessa pelaamista ei mitattu.

Pieni havainto kartan luettavuudesta 667 × 320 -näkymässä. Mittakaavan teksti ”20 km” ja lähtöpaikan nimi ”Laakso” ovat erityisesti Chromiumissa lähes kiinni toisissaan. Molemmat ovat luettavissa. Pieneen karttaan kannattaa jättää hieman lisää tilaa mittakaavalle.

## Vanha peli

Alkuperäinen `koekentta.cjs` päättyi molemmissa selaimissa riviin `Koekenttä läpi`. Peruspeli, ajan vaihto ja paluu, valikko, kokeilu, tallennus ja jatko sillalta toimivat. Kuudessa nykyajan ennen–jälkeen-vertailussa selainta kohti muuttui 0 pikseliä. Lisäksi kummankin selaimen kuusi nykyajan ja kuusi tulevaisuuden PNG-kuvaa olivat tavulleen samat kuin T1:n aiemmassa M1a-ajossa. Vertailun pohjana ollut M1a-koonti tarkistettiin tavulleen samaksi kuin tämän kokeen main. Näin saatiin 24/24 täsmäävää kuvaparia. Uusien koetien näkymien ei oletettu vastaavan vanhaa peliä.

Kaikki seitsemän piirtonäytettä kummassakin ajassa ja selaimessa täsmäsivät aiempiin kutsu- ja kolmiomääriin. Kaukaisin kamera, 34 zombia. Enimmäisarvot eri sarakkeissa voivat olla eri ruuduista.

| Aika | Kutsut | Tie, kolmiot | Metsäpolku, kolmiot |
|---|---:|---:|---:|
| Nyky | 290 | 532 090 | 551 704 |
| Tuleva | 290 | 505 589 | 454 547 |
| Raja | 310 | 560 000 | 580 000 |

## Toisto

Aja T1-haaran juuresta. Gitissä tulee olla myös alla oleva M1b-commit ja sen vanhempi. Tähän kokeeseen käytettiin Node 24.24.0:aa. Lisämittaus tarvitsee `process.threadCpuUsage`-tuen. Selaimet ajetaan peräkkäin. Kerää myös mainin kuvat erikseen, jos aiempaa tarkistettua ajoa ei ole.

```sh
v=22dde72f2a4df7fdd89d74976ae698fbf468456f
d=$(mktemp -d)
git archive "$v" karku | tar -C "$d" -xf -
export VERTAA="$d/ennen.html" PELI="$d/nyt.html"
git show "$v^:karku/index.html" > "$VERTAA"
python3 "$d/karku/kokoa.py" "$PELI"
for s in ennen nyt nyt ennen ennen nyt nyt ennen; do
  OSA=kuorma PELI="$d/$s.html" node karku/testit/peli.cjs
done
for s in ennen nyt nyt ennen; do
  OSA=kuorma PELI="$d/$s.html" node karku/testit/selain.cjs
done
node --expose-gc karku/testit/m1b-matka.cjs
for b in chromium webkit; do
  for s in ennen nyt; do
    mkdir -p "$d/$b-$s"
    SELAIN=$b PELI="$d/$s.html" KUVAT="$d/$b-$s" node karku/testit/koekentta.cjs
  done
  for p in "$d/$b-nyt"/nyky-*.png "$d/$b-nyt"/tuleva-*.png; do
    cmp "$p" "$d/$b-ennen/${p##*/}" || exit 1
  done
  SELAIN=$b node karku/testit/m1b-selain.cjs
done
node karku/testit/m1b-kuorma.cjs
for s in ennen nyt; do
  PELI="$d/$s.html" sh karku/testit/aja.sh kuorma
done
```

Tämä koe koskee vain yllä mainittua M1b-versiota, vanhan pelin kuvia ja kuormaa sekä koetien toimintoja. M1a:n kaikkia erilliskokeita ei ajettu uudelleen. Lopullinen kartta, sen koko ja yhdistelmä muiden kehityshaarojen kanssa jäävät myöhemmiksi.
