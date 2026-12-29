# Talvipelit · Kuura

[Valitse laji](https://kasibanaani.github.io/P-iv-kartta/kuura/) · [Kuuran tila](TILA.md) · [Lumisodan tila](../lumisota/TILA.md) · [Lätkän tila](../talvilatka/TILA.md)

## Jatka tästä, Claude

Aloita repon [ohjeista](../AGENTS.md). Hae tuore `main`, valitse yksi laji ja lue sen `TILA.md`. Avaa peli valikosta ja katso liike ennen muutosta. Ensiversion pelituntuma on vertailukohta. Tee uusi haara tuoreesta päähaarasta, esimerkiksi `peli/lumisota-liike`. Taulukko kertoo ensiversioiden ja jatkotöiden työnjaon. Jatka aina tuoreesta päähaarasta.

| Vastuu | Työhaara | Tiedostot |
| --- | --- | --- |
| Rattikelkan rakentaja | `peli/kuura-v1` | [Rinne ja ensimmäinen valikko](index.html) |
| Rattikelkan rakentaja | `peli/kuura-rinnekuva` | [Avoin rinne, sivukatselu ja kameran jousto](ANIMAATIOT.md) |
| Kuuravaaran rakentaja | `peli/kuura-kilparadat` | [Kilpailu ja viisi rataa](MAAILMA.md#kilparadat), [palautukset ja vastustajat](ANIMAATIOT.md#kilpailun-animaatiot) |
| Lumisodan rakentaja | `peli/lumisota-v1` | [Lumisota](../lumisota/index.html) |
| Lumisodan rakentaja | `peli/lumisota-ilme` | [Kivitori, Vapaa, asut ja kamera](../lumisota/TILA.md) |
| Jääkiekon rakentaja | `peli/talvilatka-v1` | [Lätkä](../talvilatka/index.html) |
| Pääarkkitehti | `peli/talvipelit-integraatio` | Valikon lajilinkit, paluu, tämä suunnitelma ja [yhteistesti](testit/valikko.py) |
| Pääarkkitehti | `peli/kuura-standalone` | [Manifesti](manifest.webmanifest), `#lajireitit`, paluu ja kuvaruudun turvarajat |

Yksi rakentaja kerrallaan muokkaa samaa lajia. Kuuran valikko ja rinne ovat samassa tiedostossa. Sovi niiden muutosten järjestys. Pääarkkitehti tarkistaa kunkin lajihaaran tiedostot ja testitulokset, yhdistää haarat yksi kerrallaan ja kokeilee koko reitin tuoreella päähaaralla. Julkaisu on GitHub Pagesissa.

## Animaatiot

Vaihda ensin yksi ele. Lajin oma simulaatio päättää sijainnin, suunnan, peliajan ja tapahtumat. Piirto lukee tilan jokaista kuvaa varten. Käytä pelin aikaa, jotta liike pysähtyy tauolla. Pidä osumat, pisteet, tekoäly, kamera ja tallennukset ennallaan. Tarkista sama ele ennen muutosta ja sen jälkeen sekä normaalinopeudella että hitaalla laitteella.

| Laji | Piirron rajapinta | Ensimmäinen viimeistely ja tarkistus |
| --- | --- | --- |
| [Rattikelkka](ANIMAATIOT.md) | `stance`, `figures`, `aimPose` ja `skeleton` tekevät asennon laskun tilasta. `figure` ja `drawKit` piirtävät pojan ja välineen, `spray` lumen. | Tarkista sama temppu kaikilla välineillä, alastulo, kaatuminen ja vähennetty liike. Älä muuta `Rinne.advance`-askelta. |
| [Lumisota](../lumisota/TILA.md#animaatiot-ja-jatkotyö) | `#animation` → `pose(p,t)` → `person`. Askel, valmistelu, saatto ja osumareaktio luetaan pelaajasta. `kits` sisältää asut ja `#world-models` Kivitorin ympäristön. | Tarkista käden ja tukijalan ajoitus molemmissa pelitiloissa myös vasten juoksusuuntaa. Pallon lähtö ja lentorata pysyvät `Snow`-simulaatiossa. |
| [Lätkä](../talvilatka/TILA.md#animaatiot-claudelle) | `#animation` → `pose(p,g,portrait)` → `skater`. Asento sisältää luisteluvaiheen, suunnan ja lavan sijainnin. Värit ovat `kits`-taulukossa. | Potku ja liuku erilleen, mailaan saatto. Tarkista lavan ja kiekon kohtaaminen kummassakin asennossa. Säilytä `Hockey.step` ja tekoälyn ajoitus. |

### Aika ja suunnat

Käytä animaation kestoon sekunteja ja kulmiin radiaaneja. Piirtonopeus vaihtelee. Älä laske liikkeen kestoa kuvien tai fysiikka-askelten lukumäärästä. Pidä muunnokset lajin omassa piirtäjässä.

- **Rattikelkka** etenee alamäkeen +Z-suuntaan. +X on oikealle ja +Y ylöspäin. Fysiikkamoottori laskee 120 askelta sekunnissa (120 Hz). Laskuaika on `p.time`, piirron aika `time`. Tempun etenemä on `p.open.t / p.open.len` tempun aikana.
- **Lumisodassa** kulma 0 osoittaa −Z-suuntaan. Positiivinen kulma kääntyy kohti +X-suuntaa. +Y on ylöspäin. Simulaatio etenee 60 Hz:n taajuudella. Pelissä käytetään `g.t`-aikaa, alkukuvassa `worldTime`-aikaa. `g.free` erottaa vapaan liikkumisen 60 sekunnin ottelusta. Kummassakin tilassa kello käynnistyy ensimmäisellä syötteellä.
- **Lätkässä** Halla hyökkää +X-suuntaan. Simulaatio etenee 120 Hz:n taajuudella ja `g.t` mittaa peliaikaa. Vaakakuvassa hyökkäys näkyy oikealle ja pystykuvassa ylös. Käytä valmiiksi käännettyä suuntaa ja lavan paikkaa, jotta et kierrä niitä toiseen kertaan.

Käytä omia muotoja ja paikallisia resursseja. Säilytä syvänsininen käyttöliittymä, vaalea lumi, selvä korostusväri, ymmärrettävät siluetit ja lajin oma ilme. Ei musiikkia. Kirjaa muuttuneet piirtofunktiot, käytetyt kentät, vaihdettavat resurssit, ajetut testit ja avoimet kohdat lajin omaan tilatiedostoon.

## Pieni yhteinen rajapinta

- [Kuuran](https://kasibanaani.github.io/P-iv-kartta/kuura/) `#menu` käynnistää [Rattikelkan](https://kasibanaani.github.io/P-iv-kartta/kuura/#rattikelkka) samalla sivulla. [Lumisota](https://kasibanaani.github.io/P-iv-kartta/kuura/#lumisota) ja [Lätkä](https://kasibanaani.github.io/P-iv-kartta/kuura/#talvilatka) vaihtavat vain osoitteen loppuosaa. [Manifestin](manifest.webmanifest) sovellusalue, tunniste ja aloitusosoite rajoittuvat kansioon `kuura/`. Älä laajenna aluetta koko repon juureen.
- `#lajireitit` avaa valitun pelin koko ruudun kokoiseen saman alkuperän kehykseen. Kuuran valikko piiloutuu ja rinteen piirto pysähtyy. Käytössä ovat samat tiedostot kuin suorissa osoitteissa [lumisota/](https://kasibanaani.github.io/P-iv-kartta/lumisota/) ja [talvilatka/](https://kasibanaani.github.io/P-iv-kartta/talvilatka/). Kehys saa näytön turvarajat muuttujissa `--kuura-top`, `--kuura-right`, `--kuura-bottom` ja `--kuura-left`. Itsenäisessä pelissä käytetään laitteen omia `env(safe-area-inset-*)`-arvoja.
- Säilytä lajin jokainen paluulinkki muodossa `<a href="../kuura/">`. Kuura kytkee ne ennen pelin näyttämistä niin, että yhdellä napautuksella kehys poistuu ja sama valikko näkyy. Suoraan avattu `#lumisota` tai `#talvilatka` palaa Kuuraan myös ilman aiempaa valikkokäyntiä. Kelkka käyttää `home()`-toimintoa.
- Vasen puoli ohjaa liikettä, oikea tekee lajikohtaisen toiminnon. Tietokoneella ohje vaihtuu näppäimistölle. Jätä kosketuskohteelle vähintään 44 × 44 CSS-pikseliä, huomioi näytön reunat ja vapauta syötteet tauolla sekä keskeytyksissä.
- Jokaisella lajilla on oma simulaatio. Älä siirrä tilaa URL-parametreissa tai jaetussa muuttujassa. Kelkka tallentaa ennätyksen avaimella `kuura:rattikelkka:ennatys:1` ja säädöt avaimella `kuura:rattikelkka:saadot:1`. Kilpailun ajat ovat omissa avaimissaan `kuura:kilpailu:aika:1:<rata>:<väline>`. Lumisodan avain on `lumisota:ohjaus:1`. Lätkä ei tarvitse pysyvää tallennusta. Älä tyhjennä koko sivuston selainmuistia. Muut saman sivuston sovellukset käyttävät sitä myös.

## Käynnistys ja tarkistus

Käynnistä repon juuresta `python3 -m http.server 8000 --bind 127.0.0.1` ja avaa [paikallinen valikko](http://127.0.0.1:8000/kuura/). Peli ei tarvitse koontivaihetta. Testit tarvitsevat omat työkalunsa.

Aja lajin omat testit ja niiden jälkeen yhteinen reitti. Reittitesti tarvitsee Pythonin ja Playwrightin. Asenna tarvittaessa erilliseen testiympäristöön `python3 -m pip install playwright` ja `python3 -m playwright install chromium webkit`. Valmiin Chromiumin polun voi antaa muuttujissa `CHROMIUM_BIN` ja `CHROMIUM`. Lajikohtaiset testit käyttävät myös Node.js:ää sekä sen Playwright-pakettia.

```sh
sh kuura/testit/aja.sh
sh lumisota/testit/aja.sh
sh talvilatka/testit/aja.sh --from-menu
python3 kuura/testit/valikko.py
python3 kuura/testit/valikko.py --webkit
```

Julkaisun jälkeen aja reittitesti uudelleen valinnalla `--live` kummallakin selaimella. Se käyttää oikeaa Pages-osoitetta ja puhdasta selainprofiilia. Testi kääntää kelkkaa oikealle, heittää lumipallon ja syöttää kiekon. Se tarkistaa jokaisen toiminnon pelitilasta, matkan tai kellon etenemisen, suoran paluun, kaikkien kolmen valinnan pysymisen käytössä ja toisen sovelluksen tallennusavaimen säilymisen. Koot ovat 320 × 568, 390 × 844, 568 × 320, 844 × 390, 1280 × 720 ja 1440 × 900. Testi vaihtaa myös näytön suuntaa kesken pelin, tarkistaa Lumisodan paluun 320 × 480 -ruudulla ja kokeilee valikkoa ilman rinteen WebGL-piirtoa.

Testi lukee manifestin, tarkistaa sovellusalueen ja kuvakkeet sekä käy läpi vanhat suorat osoitteet, pelin aloitusnäkymän, tauolta paluun ja selaushistorian. Se seuraa pääikkunan osoitetta ja tarkistaa, että alkuperäinen sivu, ennätys, kelkan säädöt ja kaikki kolme valintaa säilyvät. 390 × 844 -testi vaihtaa Lumisodan kameran käsikäyttöön, käy Lätkässä ja avaa Kuuran uudelleen samassa testiprofiilissa. Se tarkistaa ennätyksen ja säädöt näkyvistä kentistä sekä heittää vielä pallon Vapaa-tilassa. Chromiumissa mukana ovat myös selaimen omat manifesti- ja asennettavuustarkistukset.

Tarkista oikealla iPhonella avaamalla Kuura nykyisestä Koti-valikon kuvakkeesta. Käy jokaisessa lajissa, pelaa, käännä puhelin ja palaa nuolesta. Koko kierroksen pitäisi pysyä samassa sovellusikkunassa ilman erillistä selainpalkkia. Tavallisessa Safari-välilehdessä selaimen omat palkit voivat näkyä. [WebKit kuvaa kotinäytön sovelluksen erillisen tallennustilan](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/). Tarkista ennätys ja säädöt aina samasta kuvakkeesta ennen ja jälkeen päivityksen. Varmista myös peukaloiden ulottuvuus, samanaikaiset kosketukset, reunukset, kääntö kesken pelin ja sovellukseen palaaminen. Selainemulointi ei mittaa laitteen ruudunpäivitystä tai lämpenemistä.

## Kun mukaan tulee uusi laji

1. Varaa tekijä, kansio ja oma haara. Tee kansioon itsenäinen `index.html`, `TILA.md` ja `testit/aja.sh`. Sisällytä suora paluu Kuuraan.
2. Kuvaa tilat, syötteet, piirron aloituskohta ja vaihdettavat resurssit. Lisää pelituntuman testit lajin omaan kansioon.
3. Lisää Kuuran valikkoon `#lajitunnus`, `#lajireitit`-osion `routes`-taulukkoon vastaava valinta ja yhteistestiin uusi reitti. Tarkista kapean ja matalan ruudun asettelu. Muiden lajien pelilogiikkaan ei tarvitse koskea.
4. Päivitä tämä kartta ja Kuuran tilatiedosto. Tarkista julkaistu valikko, uuden lajin suora osoite, toiminta ja paluu.
