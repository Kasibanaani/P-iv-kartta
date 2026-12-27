# Lautturi · kohtaamiskoe

Moottori ja testit ovat kansiossa `laituri11/botit/`. Se ei kirjoita tallennetta itse. Käyttöliittymä välittää kädessä näkyvän varusteen tilan, piirtää ilmeen, näyttää valinnat sekä vastauksen ja lukee muistikirjan.

```js
const people = LautturiBotit.create(S, areaId, S.priorDemo.people);
const walkers = people.list();                 // samat oliot säilyvät
people.step(0, {gear});                        // luonnin ja varustevaihdon jälkeen
people.step(dt, {gear});                       // sekunteina pelin ollessa käynnissä
const p = people.near();
if (p) {
  const options = people.choices();            // [{id, label}]
  // Valikon ollessa auki pidä pelikello pysähdyksissä.
  const response = people.act(options[0].id, p.id); // valitun rivin id
}
const entries = people.journal();              // uusimmat ensin
const snapshot = people.save();                // V1-pelin kokeilu.people
```

- `list()` ja `near()` palauttavat vanhat hahmokentät ja lisäksi `face` sekä `faceLabel`. Ilmeet ovat `neutral`, `fear`, `angry`, `happy`, `sad`. Näytä vaikutelma vain lähellä olevasta näkyvästä ihmisestä. Vaatteen väri on ulkoasua. Jätä vanha `line` pois piirrosta.
- `gear` voi olla `none`, `bat`, `sling` tai `knife`. Vaihtoehtoisesti käytä `setArmed(boolean)` ja `step(dt)`. Arvo `true` tarkoittaa kädessä näkyvää välinettä. Anna tila luonnin jälkeen, sen vaihtuessa ja ennen kohtaamisen käsittelyä. Reppuun pakattu väline ei näy. Pelin tauko pysäyttää simulaation.
- `choices()` palauttaa lähimmän tavoitettavan henkilön mahdolliset toiminnot `talk`, `space`, `help`, `leave`, `team`. Käytä palautettuja suomenkielisiä nimiä. `act(id)` käyttää lähintä tavoitettavaa henkilöä. `act(id, personId)` tarkistaa henkilön ja tilanteen uudelleen. Tyhjä merkkijono tarkoittaa, ettei valintaa voinut toteuttaa. Näytä muu vastaus käyttäjälle ja tallenna. Vanha `talk()` vastaa jututtamista.
- `journal()` antaa kopiot riveistä `{id, personId, name, kind, source, text, uncertain, certainty, time}`. `kind` on `seen`, `said` tai `uncertain`, lähde ja teksti suomeksi. `certainty` on `direct`, `reported` tai `uncertain`. `time` on kaupungin pelisekunteja. Uusin havainto on rivillä 0. Vertaa tunnuksia, jos haluat merkitä uuden kirjauksen. Näytä ristiriitaiset tiedot rinnakkain.
- `save()` palauttaa v2-olion vanhaan kaupungin kenttään. Vanha v1 luetaan henkilö kerrallaan. Säilytä muu pelitallenne entisellään. Testiin voi antaa neljännen argumentin `{seed: 123}`. Tallentunut siemen ohittaa kokeen syötteen.

## Kokeile

Avaa Helsinki, Tampere tai Jyväskylä. Kokeile näkyvää välinettä ja tyhjiä käsiä saman kulkijan lähellä. Juttele, anna tilaa astumalla vähän kauemmas tai auta pysymällä kolme pelisekuntia lähellä. Jos toinen ei mielellään jää ensin yhteiselle tauolle, kokeile uudelleen auttamisen jälkeen. Jätä rauhaan lopettaa tilanteen.

Kaupungissa on kolme tuttua kulkijaa. Kaksi voi saada eri taustan vasta kohtaamisen yhteydessä. Ilmoituksen lukenut näyttää paperin. Vanhan ajan kuullut haluaa vielä tarkistaa sen ja suostuu tauolle vastahakoisemmin. Kolmas jatkaa arkeaan. Roolin arvonta ei muuta jo nähtyä ulkoasua tai työtä.

Aja `node laituri11/botit/testi.cjs`. Siemenellä 0 ensimmäinen jututettu näyttää ilmoituksen ja toinen on kuullut vanhan ajan. Siemen 1 vaihtaa järjestyksen. Siemen 2 aloittaa tavallisella kohtaamisella. Testi käy jokaisessa kaupungissa kummatkin lähteet, JSON-viennin, palautuksen, toiminnan keskeytymisen, luottamuksen sekä esteen ja etäisyyden vaikutukset.

Koe rajoittuu aseman lähtöaukiolle ja kaupungin omaan pelikelloon. Muistikirjassa on rajattu määrä merkintöjä henkilöä kohti. Samasta vihjeestä ei synny kaksoiskappaletta. Kokeilu ei tee juonipäätöksiä.
