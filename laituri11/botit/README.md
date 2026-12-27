# Lautturi · kohtaamiskoe

Moottori ja testit ovat kansiossa `laituri11/botit/`. Se ei kirjoita tallennetta itse. Käyttöliittymä välittää kädessä näkyvän varusteen tilan, piirtää ilmeen, näyttää valinnat sekä vastauksen ja lukee muistikirjan.

```js
const people = LautturiBotit.create(S, areaId, S.priorDemo.people);
const walkers = people.list();                 // samat oliot säilyvät
people.setArmed(visibleWeapon);                // boolean myös heti vaihdon jälkeen
people.step(dt);                               // sekunteina pelin ollessa käynnissä
const p = people.near();
if (p) {
  const options = people.choices();            // [{id, label}]
  // Valikon ollessa auki pidä pelikello pysähdyksissä.
  const response = people.act(options[0].id, p.id); // valitun rivin id
}
const entries = people.journal();              // uusimmat ensin
const snapshot = people.save();                // V1-pelin kokeilu.people
```

- `list()` ja `near()` palauttavat vanhat hahmokentät ja lisäksi `face` sekä `faceLabel`. Ilmeet ovat `neutral`, `afraid`, `angry`, `happy`, `sad`. Näytä vaikutelma vain lähellä olevasta näkyvästä ihmisestä. Vaatteen väri on ulkoasua. Jätä vanha `line` pois piirrosta.
- `setArmed(true)` tarkoittaa kädessä näkyvää välinettä. Anna tila luonnin jälkeen, sen vaihtuessa ja ennen kohtaamisen käsittelyä. Reppuun pakattu väline ei näy. Pelin tauko pysäyttää simulaation.
- `choices()` palauttaa lähimmän tavoitettavan henkilön mahdolliset toiminnot `talk`, `space`, `help`, `leave`, `team`. Käytä palautettuja suomenkielisiä nimiä. `act(id, personId)` tarkistaa henkilön ja tilanteen uudelleen. Tyhjä merkkijono tarkoittaa, ettei valintaa voinut toteuttaa. Näytä muu vastaus käyttäjälle ja tallenna. Vanha `talk()` vastaa jututtamista.
- `journal()` antaa kopiot riveistä `{id, personId, name, kind, source, text, uncertain, time}`. `kind` on `seen`, `said` tai `uncertain`, lähde ja teksti suomeksi. `time` on kaupungin pelisekunteja. Uusin havainto on rivillä 0. Vertaa tunnuksia, jos haluat merkitä uuden kirjauksen. Näytä ristiriitaiset tiedot rinnakkain.
- `save()` palauttaa v2-olion vanhaan kaupungin kenttään. Vanha v1 luetaan henkilö kerrallaan. Säilytä muu pelitallenne entisellään. Testiin voi antaa neljännen argumentin `{seed: 123}`. Tallentunut siemen ohittaa kokeen syötteen.
