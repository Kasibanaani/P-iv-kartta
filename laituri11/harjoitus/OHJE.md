# Harjoittele · Linko ja puukko

Valitse **Harjoittele**, sitten **Heittolinko** tai **Puukko** ja **Kehity alusta** tai haluamasi taso. Voit edelleen valita mailan ja kokeilla pyörää. Harjoituksessa on vain kuvitteellisia kohdekiekkoja. Valinta, esineet ja osumat kuuluvat harjoituskierrokseen.

## Pelisäännöt

- Napauta oikealla tai paina E. Linko lähettää kiven, puukko tekee lähiliikkeen.
  Nopea sivupyyhkäisy tai R valitsee lingon pidemmän kiertoliikkeen tai puukon heiton.
  Liikkeen suunta on pelaajan senhetkinen `P.ta`. Vedon puoli vaikuttaa tehosteen suuntaan.
- Kiekko välähtää osumasta. Linko saa ensin aikaan pienen heilahduksen.
  Tasoilla 0, 2, 5, 11 ja 22 kiekon pyöriminen pysähtyy vastaavasti 0, 0,22,
  0,45, 0,74 ja 1,08 pelisekunniksi. Turkoosi rengas näyttää jäljellä olevan ajan.
  Taso määräytyy ennen osumaa. Kehitys koskee vain käynnissä olevaa harjoitusta.
- Puukon osuessa kiekko horjahtaa. Heitosta se myös kaatuu ja nousee.
  Punainen vana ja huutomerkki hiipuvat. Esine säilyy kiekossa sen liikkuessa
  ja noustessa. Ohi mennyt esine jää maahan. Kävele lähelle ja napauta,
  kun näet tekstin **Nouda napauttamalla**. Nouto kuluttaa oman syötteensä.
  Jos kiinnitetty maali poistuu harjoituksesta, esine menetetään loppukierrokseksi.
- Tauko säilyttää olion. Uusi harjoitus aloittaa oman kierroksen puhtaalta pöydältä.
  Harjoituksen lopetus vapauttaa olion. Harjoituksella ei ole tallennusavainta.

## Liitäntä

Lataa `harjoitus/valineet.js` tavallisena skriptinä ennen käytön aloittamista.
Luo uusi `S = TJ.practice(rank)` ja sitten
`const v = LautturiValineet.create(kind, S)`, jossa `kind` on `'linko'` tai
`'puukko'`. Nodessa käytetään `require('./valineet.js').create(kind, S)`.
Tavalliselle mailaharjoitukselle ja harjoituksen ulkopuolelle ei luoda oliota.

1. Käytä pelin nykyistä eleentunnistusta. Salli välineellä
   `TJ.batGesture(..., true)` heti ensimmäisellä tasolla, jotta molemmat
   sivuvedot tuottavat `{move:'spin', spinDir:±1}`. Vapauta myös R:n
   tasoraja vain välineellä. Muut hyväksytyt `shot`-syötteet ovat ensisijaisia.
   Peruuntunut veto ei anna syötettä. Estä mailan jatkuva `I.fire`-toisto.
2. Ota `shot` ja `ready` talteen ennen moottorin askelta. Anna moottorille
   liike ilman mailan syötettä. Syötä ele välineelle kerran ensimmäisellä
   osaaskeleella, kun moottori on jo päivittänyt katsesuunnan. Olio ei lue
   näppäimistöä, lisää kuuntelijoita eikä tyhjennä syötettä itse.

   ```js
   const {shot, ready} = I;
   I.shot = null;
   I.ready = false;
   for (let i = 0; i < n; i++) {
     S.step(dt / n, I);
     if (!S.trip?.cycling()) v.step(dt / n, {shot: i === 0 ? shot : null, ready});
   }
   ```

3. Jätä WebGL-maila ja tavallisten harjoitusvastusten mallit piirtämättä
   välineharjoituksessa. Säilytä maaleille `S.foes` ja niiden yksilölliset
   `f.id`-arvot. Kutsu `v.draw(c, pos, T)` kerran `hudDraw`-funktion sisällä
   ennen kameranappia. `pos(x,z,y=0)` palauttaa parin `[x,y]`. Kiekot,
   väline ja tehosteet piirtyvät HUD-tasolle. Hahmon luuranko pysyy pelin omana.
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
- `v.drainEvents()` lukee ja tyhjentää enintään 64 viimeisimmän paikallisen
  tapahtuman jonon. Lue kerran askeleiden jälkeen, jos tarvitset tapahtumia.
  Jokaisessa on `type`, `time`, `itemId` ja `targetId` tai `null`.
  Tyypit ovat `start`, `launch`, `contact`, `miss`, `attached`, `shout`,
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
