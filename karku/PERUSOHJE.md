# Karku · perusohje

Lue tämä ennen kuin teet Karkuun mitään näkyvää. Tavoite: kuka tahansa voi jatkaa, eikä pelistä huomaa, että tekijä vaihtui. Maailman mitat ja värit: [MAAILMA.md](MAAILMA.md). Kuka tekee mitä: [TYONJAKO.md](TYONJAKO.md).

## Missä mikäkin on

`index.html` kootaan koneella kansion `osat/` tiedostoista. **Sitä ei muokata käsin.**

| Kansio | Mitä | Kenen |
|---|---|---|
| `osat/ajat/nyky/` | nykyajan `talot.js`, `luonto.js`, `valo.js`, `aanet.js` | ydin, malliksi muille |
| `osat/ajat/tuleva/` | samat tiedostot tulevaisuudelle, lisäksi `erot.js` ja `mitat.js` | R, L ja V |
| `osat/hahmot/eka/`, `toka/` | `kortti.js` (mitat, värit, voimat, taidot, iskut) ja `ulkonako.js` (vaatteet, pää, maila) | ydin ja H |
| `osat/ydin/` | maailma, säännöt, kamera, piirto, äänet, ohjaus | ydin |

```sh
python3 karku/kokoa.py /tmp/peli.html                                       # peli osista tilapäiseen tiedostoon
node tyokalut/kuvaa.cjs karku maisema talo:talo --aika tuleva --tiedosto /tmp/peli.html
node tyokalut/kuvaa.cjs karku juoksu --hahmo toka --tiedosto /tmp/peli.html
sh karku/testit/aja.sh                                                      # kaikki testit, kokoaa pelin itse
```

Selaimessa keskeneräinen avautuu osoitteen perään kirjoitetulla lisällä `?aika=tuleva&hahmo=toka`. Kokeilu ei muuta tallennettuja aikoja eikä säätöjä.

## Ilme

- **Piirretty, ei valokuva eikä palikkapeli.** Selkeä siluetti, tumma ääriviiva lähellä, vähän värejä, kolme sävyä joka pinnalla: valo, puolivalo ja varjo. Varjo on sinivioletti, ei musta.
- Muodot ovat hieman liioiteltuja: paksut listat, reilut räystäät, isot renkaat, iso maila.
- Kaunis ja lämmin maisema, josta ihmiset ovat lähteneet. Uhka tulee hiljaisuudesta, savusta ja hämärästä.
- Yksi hallittu epätäydellisyys kohdetta kohti. Jos kaikki on rikki, mikään ei näytä rikkinäiseltä.
- Väri valitaan illan valoon. Peli sävyttää hämärän ja yön itse.
- Kaukaa pitää tunnistaa muodosta, ei yksityiskohdista. Katso kuvaa peukalonkynnen kokoisena.

## Liike

- **Pelaajan hahmo kulkee asennosta asentoon** noin kahdella kolmanneksella: selvät avainasennot, pehmeä väli. Iskun pyyhkäisy on terävä, ennakko ja palautus pehmeitä.
- **Voimakas kehonkieli.** Paino siirtyy, kädet kulkevat vastakkaisen jalan tahdissa.
- **Zombit valuvat ja laahaavat**, eivät kulje asennosta asentoon. Kädet nousevat selvästi ennen iskua, jotta ehtii väistää.
- Kehot kaatuvat tai käyvät matalassa kaaressa. Osat lentävät, keho ei nouse taivaalle.

## Tuntuma

Emil on kokeillut ja hyväksynyt nämä. `testit/vartio.cjs` ja `selain.cjs` (osa `kamera`) mittaavat ne joka kerta.

- Sataan 2,5 sekunnissa, huippu 180. Asetettu nopeus pysyy, kun peukalo on irti.
- Pyörä kallistuu maltillisesti, perä luistaa vähän asfaltilla ja enemmän pellolla.
- Maila osuu vain, kun se koskettaa.
- Kamera ja lento kulkevat **yhtä tasaista käyrää**. Ei portaita, ei odotusta ja sitten nykäystä.
- **Jos vartio kaatuu, korjaa muutos, älä lukua.** Lukuja muutetaan vain, kun Emil on pyytänyt uutta tuntumaa ja kokeillut sitä.

## Aika

Paikat, tiet, korkeudet, vesi ja törmäykset ovat kaikille ajoille samat. Vain ulkoasu vaihtuu.

- **Kirjoita vain se, mikä on toisin.** Puuttuva tulee nykyajasta. Tyhjä tulevaisuus on siis nykyaika.
- Nimet ja muoto ovat samat kuin tiedostossa `ajat/nyky/`. Sisäkkäiset asetukset yhdistyvät nimi kerrallaan: `varit:{tie:{viivat:.2}}` muuttaa vain ajoratamaalauksen. Luettelot `[…]` ja mallit korvautuvat kokonaan.
- Malli on `sheet=>[muunnelma, …]`. Valmis esimerkki: `talo` tiedostossa `ajat/tuleva/talot.js`. Se on tekninen esimerkki, ei hyväksytty ilme.
- Käytä mallissa saamaasi `sheet`-arkkia, niin kaukomalli syntyy samasta reseptistä.
- Pohja pysyy samana. Jos raunio on matalampi kuin ehjä talo, kirjaa korkeus tiedostoon `mitat.js`, muuten lentäjä törmää näkymättömään kattoon.
- Satunnaisuus: `arpa(oma siemen,()=>…)`. Pelkkä `random()` siirtäisi kaikkea, mikä arvotaan sen jälkeen.
- **Uusi tai poistettu esine** kirjataan tiedostoon `erot.js`, joka kertoo muodot. Kaiteita, siltaa, tunnelia ja solaa ei voi poistaa.
- **Mitä kytkin ei osaa:** muuttaa maaston muotoa, vettä tai tien linjaa, eikä katkaista siltaa niin, että siitä putoaa. Sellainen on pyyntö ytimelle.

## Hahmo

- `kortti.js` perii ensimmäisen hahmon: kirjoita vain erot. Pelkkä `varit` antaa jo uuden asun, katso `hahmot/toka/`.
- Oma muoto tehdään tiedostoon `hahmot/toka/ulkonako.js`: `Ulkonako.toka=cloth=>({…})` samoilla osilla kuin `eka`. Tee **kaikki** osat.
- `koko` muuttaa koko hahmon ja mailan ulottuvuuden. `mitat` muuttaa luut: silloin myös vaatteet on tehtävä uusiin mittoihin, muuten nivelet aukeavat.
- `voimat`, `liike`, `taidot` ja `iskut` ovat pelin sääntöjä. Niitä muutetaan vasta, kun Emil on hyväksynyt hahmon taidot.
- Uusi kulkuväline, lyömäväline, jota pidetään toisin, tai uusi ohjaus on pyyntö ytimelle.

## Mitä ei tehdä

- Ei muuteta nykyaikaa, kun tehdään tulevaisuutta. Kuvat samoista paikoista todistavat sen.
- Ei ylitetä kuormaa: 310 piirtokutsua ja 560 000 kolmiota tiellä, metsäpolulla 580 000. Jokainen erilainen malli ruudulla on yksi tai kaksi kutsua lisää.
- Ei ladata mitään: ei kuvia, fontteja eikä kirjastoja. Ei emojeja, oikeita merkkejä, paikkoja eikä ihmisiä.
- Ei alastomuutta eikä vihjailevaa hahmoa.
- Ei kirjoiteta juonta tähän repoon, koska se on julkinen.
- Ei tankkausta (Emilin päätös).
- Ei päätetä ulkonäköä Emilin puolesta.
