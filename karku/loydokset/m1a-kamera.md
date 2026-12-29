# T1 · M1a:n kameraeste 29.12.2026

**Hylätty** commitilla `5053e2587e987fc732abda8f3c0e37b41833bff4`. Synteettisen sarjan sivuseinä peittää koko pelinäkymän kummassakin ajassa. Hahmo pysähtyy oikein. Korjaus ja uusi riippumaton hyväksyntäajo odottavat.

## Toisto

Aja T1-haaran juuresta. Tarvitaan paikallinen M1a-commit, Git, tar, Python 3 ja Node. Valinnainen kuvakoe tarvitsee lisäksi Playwrightin ja Chromiumin.

```sh
export M1A=5053e2587e987fc732abda8f3c0e37b41833bff4
node karku/testit/m1a-kamera.cjs
KUVAT="$(mktemp -d)" node karku/testit/m1a-kamera.cjs --selain
```

[Mittaus](../testit/m1a-kamera.cjs) kokoaa [koesarjan](../testit/m1a-protokolla.cjs) vain väliaikaiseen hakemistoon. Osoitteessa `?sarja=malli&malli=sivu` on kaksi 0,6 m paksua, 16 m pitkää ja 5 m korkeaa seinää. Hahmo lähtee niiden välistä kohdasta (0, 0). Vasemman seinän kokeessa katsesuunta on π/2 ja hahmo peruuttaa 150 ruutua, minkä jälkeen ohjaus on vapaa 30 ruutua. Pelikello käy 60 ruutua sekunnissa ja fysiikka 120 askelta sekunnissa. Sivuseinä on välillä x = −6,8…−6,2 m.

| Koe | Hahmon x lopussa | Kameran x lopussa | Kauimpana käynyt x | Kameran ylityksiä |
|---|---:|---:|---:|---:|
| Vasen, nyky ja tuleva | −5,900 | −7,200 | −7,417 | 124/180 kummassakin |
| Oikea, nyky ja tuleva | 5,900 | 7,200 | 7,417 | 124/180 kummassakin |

Node käytti koonnin maailmaa, fysiikkaa ja saman commitin `17-kamera.js`-tiedostoa ilman piirtäjää. Kaikki 12 yhdistelmää epäonnistuivat kahdella puolella, kahdessa ajassa ja etäisyyksillä 1, 3 ja 5. Seinän pään ohi kohdassa z = 12 m kamera pääsi vapaasti kaikissa yhdistelmissä.

Chromium 151.0.7922.34 avasi paikallisen koonnin polusta `/P-iv-kartta/karku/` yllä olevilla parametreilla. Pystyruutu 390 × 844, kamera 3, vasen seinä, Shift + S. Mittasin jokaisen ruudun kameran ja piirsin alku- ja loppukuvat. Ajanvaihto tapahtui samassa istunnossa. Molemmissa ajoissa saatiin samat luvut kuin Nodessa. Kuva peittyi yksiväriseen seinään, vain pelin käyttöliittymä näkyi. Molemmat komennot päättyivät odotetusti virheeseen `Kamera leikkaa sivuseinän`.

**Korjausehdotus M1:lle.** [Kamera](https://github.com/Kasibanaani/P-iv-kartta/blob/5053e2587e987fc732abda8f3c0e37b41833bff4/karku/osat/ydin/kuva/17-kamera.js#L77-L81) pitää etäisyyden vähintään 1,3 metrissä myös silloin, kun hahmon ja seinän väliin jää vain 0,3 m. Huomioi uuden sarjan seinän kohdalla myös kameran pehmennyksen aikainen ylitys. Tarkista koko matka hahmosta lopulliseen silmäpisteeseen ja säilytä vapaa näkymä aukosta. Hyväksyntä vaatii nolla ylitystä ja näkyvän pelinäkymän. Vanhan laakson kameraa ja testirajoja ei muuteta.

**Erillinen L1-havainto.** Neutraalilla kamerakoukulla 20 × 20 m koetilassa myös peruutus seinään z = −10,2…−9,8 m jätti hahmon kohtaan −9,5 ja kameran kohtaan −10,8. Tämä havainto on Node-kokeesta. L1:n kuorta tai sen omaa kameratoteutusta ei testattu.

## Ennen keskeytystä valmistuneet tarkistukset

- Koonnin SHA-256 on `79e903516e93797114a61bee66013a00c944391c6c391bfdab6a33c5fe1f7603`. Vertailu oli ehdokkaan edeltäjän HTML, joka vastasi [lähtöraportin](m1a-lahto.md) peliä tavulleen.
- Alkuperäisen `aja.sh`:n kaikki 11 osaa läpäisivät yksittäin peräkkäin. Ikkunat läpäisi ensimmäisellä yrityksellä. Aiemman 20 sekunnin aikakatkaisun syy jäi avoimeksi. Laskenta-askel 0,337 ms, kylä 2,3 ms ja 95. prosenttipiste 5,5 ms. Pako 4/4, muu 33/33, vartio, ajo, lento, jalan, tietokone, kamera ja ajat läpäisivät.
- `m1a-kyla.cjs` läpäisi laakson 69 ja lisäkylän 80 rakennuksen kokeet nykyajassa, tulevaisuudessa ja paluussa. Chromiumin `koekentta.cjs` ehti tarkistaa kartan ja kaikki 14 kuormariviä. Kutsut ja kolmiot täsmäsivät lähtöraportin jokaiseen riviin. Keskeytin sarjan ennen kuvavertailua.
- `node karku/testit/m1a-protokolla.cjs` läpäisi käännetyn luontijärjestyksen, umpinaisen, esteettömän ja käännetyn rakenteen, ajan mukana siirtyvän aukon, seinän korkeuden, kameran säteet, pyörän selkään nousun, kulmasta irtautumisen sekä molempiin suuntiin kävelyn, juoksun, viiston lähestymisen, pyörän, zombin ja liitimen kokeet.
- [Selainkokeen](../testit/m1a-selain.cjs) laaja ajo, tallennuseristys, mallien vapautus, kohtaus, suljettu piirto, molempien aikojen kuvavertailut, käynnistys ja WebKit odottavat korjattua commitia. Uusintakomennot ovat `SELAIN=chromium node karku/testit/m1a-selain.cjs` ja sama valinnalla `SELAIN=webkit`. Valinta `--l1` tarkistaa lisäksi neutraalin sisäkameran seinärajan. Oikeaa iPhonea ei testattu.
