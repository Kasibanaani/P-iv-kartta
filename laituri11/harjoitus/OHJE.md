# Harjoittele · Linko ja puukko

Valitse **Harjoittele**, sitten **Heittolinko** tai **Puukko** ja **Kehity alusta** tai haluamasi taso. Voit edelleen valita mailan ja kokeilla pyörää. Harjoituksessa on vain kuvitteellisia maalitauluja. Valinta, esineet ja osumat kuuluvat harjoituskierrokseen.

## Pelisäännöt

- Oikea puoli on näkymätön tatti. Vedä suuntaan, johon haluat heittää, ja pidä.
  Hahmo kääntyy, lataa heiton ja kaista maassa näyttää radan. Irrotus heittää.
  Paluu aloituskohtaan peruu. Suunta on vedon suunta ruudulla, ei kävelysuunta.
- Napautus tai E on puukolla lähiliike (1,55 m) ja lingolla lyhyempi pikakivi (5 m)
  katseen suuntaan `P.ta`. R heittää täyden heiton katseen suuntaan ja nuolinäppäimet
  ruudun suuntiin. Vedetyn kiven kantama on 7,5 m ja puukon 6 m.
- Linko pyörii pään päällä tähtäyksen ajan ja kiihtyy. Kivi irtoaa kehältä siinä kohdassa,
  jossa sen kulkusuunta osoittaa maaliin. Kiven perässä on lyhyt vaalea ilmavana ja muutama muru.
- Taulu välähtää osumasta. Linko saa ensin aikaan pienen heilahduksen.
  Tasoilla 0, 2, 5, 11 ja 22 taulun pyöriminen pysähtyy vastaavasti 0, 0,22,
  0,45, 0,74 ja 1,08 pelisekunniksi. Keltainen rengas näyttää jäljellä olevan ajan.
  Taso määräytyy ennen osumaa. Kehitys koskee vain käynnissä olevaa harjoitusta.
- Heitetty puukko pyörii ilmassa ja saapuu aina kärki edellä. Taulu horjahtaa, kaatuu ja nousee.
  Punainen maali ja huutomerkki hiipuvat. Puukko pysyy taulussa sen liikkuessa.
  Ohi mennyt puukko jää maahan tai esteen eteen.
- Puukko tulee mukaan itsestään, kun pelaaja kävelee 1,15 m:n päähän ja näköyhteys on vapaa.
  Aikaisintaan 0,55 s heiton osumasta. Nappia ei ole.
  Jos kiinnitetty maali poistuu harjoituksesta, esine menetetään loppukierrokseksi.
- Tauko säilyttää olion. Uusi harjoitus aloittaa oman kierroksen puhtaalta pöydältä.
  Harjoituksen lopetus vapauttaa olion. Harjoituksella ei ole tallennusavainta.

## Liitäntä

Lataa `harjoitus/valineet.js` tavallisena skriptinä ennen käytön aloittamista.
Luo uusi `S = TJ.practice(rank)` ja sitten
`const v = LautturiValineet.create(kind, S)`, jossa `kind` on `'linko'` tai
`'puukko'`. Nodessa käytetään `require('./valineet.js').create(kind, S)`.
Tavalliselle mailaharjoitukselle ja harjoituksen ulkopuolelle ei luoda oliota.

   Kutsu ennen olion luontia `LautturiValineet.place(S)`: se siirtää taulut heittoetäisyydelle
   avoimeen paikkaan.

1. `throwInput` (index.html) muuttaa oikean peukalon vedon maailman suunnaksi.
   Kesken vedon se antaa kulman `aim`, irrotettaessa `shot`-syötteen
   `{move:'throw', a}` tai napautuksesta `{move:'left'}`. `{move:'spin'}` ilman
   kulmaa heittää suuntaan `P.ta`. Peruuntunut veto ei anna syötettä.
2. Anna moottorille liike ilman mailan syötettä. `I.face` kääntää hahmon
   tähtäykseen, kun jalat kulkevat muualle. Syötä `shot` välineelle kerran
   ensimmäisellä osa-askeleella ja `aim` jokaisella.

   ```js
   const {shot} = I, aim = throwInput.aim(st.R);
   I.shot = null; I.ready = false; I.face = S.gear.face();
   for (let i = 0; i < n; i++) {
     S.step(dt / n, I);
     if (!S.trip?.cycling()) S.gear.step(dt / n, {shot: i === 0 ? shot : null, aim});
   }
   ```

3. `Rig.dude` lukee asennon `figure()`stä ja piirtää kädet, kehon, puukon ja lingon narun.
   `Rig.range(S.gear.scene(), t)` piirtää taulut sekä irrallisen kiven ja puukon.
   `draw(c, pos, T)` piirtää `hudDraw`ssa vain tähtäyskaistan, ilmavanat ja osumatehosteet.
   `gearEvents()` lukee tapahtumat kerran ruudussa ja tekee äänet, sirut ja tärähdykset.
   Säilytä maaleille `S.foes` ja niiden yksilölliset `f.id`-arvot.
   Näytä `v.status()`, `S.drill.contacts` ja halutessasi `S.drill.result`.
   Pelin harjoitusaskel häivyttää `f.flash`-välähdyksen.
4. Pyörällä pidä olio tallessa, ohita välineen askel ja piirto, tyhjennä syöte
   ja anna pyörän omien ohjeiden näkyä. Jatka jalan. Tauon aikana älä askella.

## Julkinen tila

- `v.item()` palauttaa tilannekuvan. Sama `id` pysyy koko kierroksen.
  Puukon `state` on `held`, `flight`, `attached`, `ground` tai `lost`.
  Kiinnitetyn esineen `targetId` voi olla myös 0. Sen `x,z,y` tulevat joka
  lukukerralla maalin omasta pisteestä. Linko pysyy mukana, sen kivi on tilapäinen.
- `v.targetState(f.id)` palauttaa tilannekuvan tai `null`, jos maalia ei ole.
  `phase` on `idle`, `flinch`, `stopped`, `stagger`, `fall`, `down` tai `rise`.
  `progress` on vaiheen osuus 0–1, `remaining` jäljellä olevat sekunnit,
  `stopped` pysäytys, `drop` kaatumisen osuus ja `tilt` kallistus.
  `slot` sisältää liikkuvan esinepisteen `x,z,y`.
- `v.face()` on tähtäyksen tai heiton suunta, muuten `null`.
- `v.figure()` on hahmon asento: vartalon kierto ja kallistus, kädet ja terä hahmon
  omassa suunnassa (vasemmalle, ylös, eteen) sekä lingon kehän kulma ja säde.
- `v.scene()` sisältää taulut ja lentävän tai pudonneen esineen paikan ja suunnan.
- `v.drainEvents()` lukee ja tyhjentää enintään 64 viimeisimmän paikallisen
  tapahtuman jonon. Lue kerran askeleiden jälkeen, jos tarvitset tapahtumia.
  Jokaisessa on `type`, `time`, `itemId` ja `targetId` tai `null`.
  Tyypit ovat `start`, `whirl` (lingon kierros), `launch`, `contact`, `miss`, `attached`, `shout`,
  `dropped`, `pickup`, `lost` ja `level`. Osuma kertoo myös liikkeen,
  taitotason indeksin ja pysäytysajan kentissä `move`, `rank` ja `stop`.
  `shout` jää paikalliseksi tapahtumaksi.

## Tarkistus repon juuresta

```sh
node laituri11/harjoitus/testi.cjs
CHROMIUM=/usr/bin/chromium node laituri11/harjoitus/selain.cjs
WEBKIT=1 node laituri11/harjoitus/selain.cjs
```

Selainkoe tarvitsee Playwrightin ja vastaavan selaimen. `SHOTS` antaa valinnaisen
kuvatiedostojen polun alun. Koe käyttää pelin omaa Harjoittele-valikkoa,
ensin oikeaa ruutukelloa ja sitten hallittuja animaatioruutuja. Koe käyttää pelin omaa välinevalintaa ja tarkistaa myös pyöräilyn. Asetuksella `SMOKE=1` käytetään yhtä puhelinkokoa.
Oikean puhelimen kosketustuntuma ja kuvataajuus jäävät laitekokeeseen.
