# Talvipelit · Lätkä

Päivitetty 28.12.2026. Ensimmäinen pelattava versio on tehty omalle haaralle `peli/talvilatka-v1`. Lätkä avataan Kuuran yhteisestä valikosta.

[Oma sivu](index.html) · [Kuuran yhteinen suunnitelma](../kuura/SUUNNITELMA.md) · [Palaa valikkoon](../kuura/)

## Kokeile

Paina **Aloita ottelu**. Pelaat turkoosilla Hallalla oranssia Hehkua vastaan. Kummallakin on kolme kenttäpelaajaa ja maalivahti. Oma pelaaja näkyy renkaasta ja kolmiosta. Hyökkäät pystyssä ylös ja vaakakuvassa oikealle. Peliaika on 90 sekuntia. Maalitauko pysäyttää kellon ja maalin päästänyt joukkue aloittaa keskeltä. Tasapeli on mahdollinen. Lopusta pääsee yhdellä painalluksella uusintaan.

| Tilanne | Puhelin | Tietokone |
| --- | --- | --- |
| Luistele | Vedä vasemmalla. Irtipäästö jatkaa liukua, vastaliike jarruttaa. | WASD tai nuolet |
| Syötä | Napauta oikealla. Liikesuunta ja vapaa syöttölinja vaikuttavat kohteeseen. | E |
| Lauo | Pyyhkäise oikealla. Sivupoikkeama hyökkäyssuunnasta valitsee kulman. Suora veto tähtää avustetusti. | Välilyönti |
| Vaihda puolustajaa | Napauta oikealla ilman kiekkoa. | E |
| Riistä | Luistele kiekolle tai pyyhkäise oikealla ylettyäksesi kauemmas. | Välilyönti |
| Tauko ja jatko | Oikea yläkulma, sitten Jatka ottelua | Esc |
| Takaisin Kuuraan | Vasen yläkulma | Sama linkki |

Kiekollinen oma pelaaja siirtyy aina ohjaukseen. Syötössä ohjaus vaihtuu jo irrotuksessa, jotta voit luistella kiekkoa vastaan. Oikean peukalon voi vetää takaisin aloituskohtaan perumiseksi. Napautuksia ei tarvitse kohdistaa painikkeisiin kentällä.

## Rajapinta ja tiedostokartta

Kaikki ajettava koodi on tiedostossa `index.html`. Kuura avaa pelin reitillä `#talvilatka` omassa ikkunassaan. Turvarajat tulevat Kuuralta tai suoraan laitteelta. Lätkän paluulinkit osoittavat `../kuura/`, joten myös vanha suora osoite toimii. Aloitusvalikko on `#menu`, aloitus, jatko ja uusinta käyttävät painiketta `#action`. Pelissä näkyvät `#hud`, `#pause` ja paluulinkki `#exit`. Sivu ei käytä kirjastoa, selaintallennusta, ääniä tai muiden lajien koodia.

- `#ui` käsittelee tilat `menu`, `play`, `pause` ja `over`. `vector()` muuntaa vasemman peukalon tai näppäimet kenttävektoriksi `{x,z}`. Lautturin tapaan liikkeen keskipiste kulkee mukana, säde on 44 CSS-pikseliä ja liikkeellelähtöön tarvitaan hiukan pysähtymistä suurempi ele. Oikean eleen raja on 19 pikseliä. Peruutus, osoitinkaappauksen menetys, tauko ja asennon vaihto vapauttavat syötteet. Selaimesta poistuminen keskeyttää ottelun.
- `#engine` omistaa pelin. `Hockey.create(random)` luo tilan `g`. `Hockey.action(g,'tap'|'shot',{x,z,aim})` käsittelee napautuksen tai vedon. `aim` on sivuttaisohjaus välillä −1…1. `Hockey.step(g,input)` etenee 1/120 s kerrallaan. `g.phase` on `play`, `goal` tai `over`. `g.t` on animaatioihin sopiva peliaika sekunteina ja `g.time` jäljellä oleva otteluaika. `g.score` on järjestyksessä Halla, Hehku.
- Kentän keskipiste on (0, 0), yksikkö on metri ja Halla hyökkää kohti kasvavaa x:ää. `g.players` sisältää kuusi luistelijaa ja `g.keepers` kaksi maalivahtia. `g.selected` on ohjatun luistelijan indeksi, `g.owner` ja `g.target` ovat pelaajaviitteitä tai `null`. `g.puck.flight` saa arvon `pass`, `shot`, `save`, `block`, `bank` tai tyhjä. Kiekon paikan, kimpoamisen, riiston ja maaliviivan ratkaisee simulaatio.
- `#camera` hoitaa kuvakulman, seurannan ja piirtojärjestyksen. `View.draw(g,dt,menu)` ennakoi kiekon suuntaa ja piirtää hahmot syvyysjärjestyksessä. `project` kuvaa kentän vaakakuvassa muotoon `(x,0.74z)`, pystyssä muotoon `(z,−0.74x)`. Kello ja painikkeet ovat erillisessä käyttöliittymässä.

## Animaatiot Claudelle

Aloita lohkosta `<script id="animation">`. Se lukee tilaa kerran kuvaa kohti. Piirrä pelin ajasta, jotta tauko pysäyttää myös liikkeen. Anna simulaation määrätä kiekon ja hahmojen paikat, törmäysrajat ja osumahetket.

1. `Animation.pose(p,g,portrait)` palauttaa uuden asentokuvauksen `r`. `state` on `idle`, `skate`, `turn`, `glide`, `pass`, `shot`, `poke`, `guard`, `save` tai `cheer`. `team` on 0 tai 1. `goalie`, `owner` ja `active` ovat totuusarvoja. Kenttäpelaajalla on lisäksi `id` ja `number`.
2. `dx,dy` ovat pelaajan suunta katselusuunnassa ennen syvyyden litistystä. `speed` on m/s, `lean` kaarrekallistus välillä −1…1, `phase` luistelun vaihe radiaaneina, `t` peliaika. `amount` laskee yhdestä nollaan syötössä ja vedossa 0,30 s, riistossa 0,25 s ja torjunnassa 0,31 s. Maalituuletuksessa arvo sykkii välillä 0…1. Kiekko on jo irronnut vedon alussa.
3. `Animation.skater(ctx,r)` saa Canvas 2D -kontekstin luistinten välissä. Piirtoyksikkö on metri. Apufunktio `at(eteen,sivulle,korkeus)` sijoittaa nivelet. Kiekollisella `r.blade` on kiekon tarkka paikka suhteessa jalkoihin jo kuvatasoon muunnettuna. Pidä lapa siinä. `Animation.shadow(ctx,r)` piirtää varjon erikseen ja `Animation.puck(ctx,k)` kiekon sen omassa origossa. Piirtäjä huolehtii tallennuksesta ja palautuksesta.
4. Vaihdettavia resursseja ovat saman lohkon `kits` ja hahmojen, mailan, kiekon sekä varjon muodot. `#arena` ja `Arena.make` piirtävät jään, katsomon ja puut kerran näytön koon vaihtuessa. Maaliverkot ja lyhyet luistinjäljet ovat kameran `net`- ja `tracks`-funktioissa. Kaikki kuvitus on omaa. Pelissä ei ole ulkoisia kuvatiedostoja.
5. Seuraava ehdotettu työ on selkeyttää potkua, liukua ja vedon saattoa yksi kerrallaan. Tarkista erityisesti kauemmas luisteleva kiekollinen pystykuvassa, torjunnan mailapuoli, molemmat joukkueet, tauko ja uusinta.

## Tarkistus ja rajat

- Repon juuressa `sh talvilatka/testit/aja.sh` ajaa Node-testit ja paikallisen selaintestin. Käytä tarvittaessa `CHROMIUM_BIN`-muuttujaa. `sh talvilatka/testit/aja.sh --webkit` käyttää WebKitiä. Selaintesti tarvitsee Pythonin ja Playwrightin. Yhdistämisen jälkeen lisää `--from-menu` ja julkaistuun versioon lisäksi `--base https://kasibanaani.github.io/P-iv-kartta/`.
- `peli.cjs` tarkistaa liu’un, kaarteen, jarrutuksen, laidat, syötön, vedon, vaihdon, riiston, torjunnan, maalit molempiin päihin, maalin takaseinän ja kuusi ottelua. `selain.py` tarkistaa käyttöliittymän, kahden kosketuksen yhteispelin, peruutuksen, käännön, näppäimet, tauon, maalitauon, kellon ja uusinnan ohjatuin kuvaruuduin.
- Tarkistettu paikallisesti tietokoneen Chromiumilla ja WebKitillä koossa 320 × 568, 390 × 844, 568 × 320, 844 × 390, 1280 × 720 ja 1440 × 900. Myös Kuuran paikallisesta valikosta lätkään ja takaisin. Chromiumin monikosketus on selaimen kosketusemulointia, WebKitissä kaksi osoitinta simuloidaan tapahtumina. Selainohjeena Modern Web Guidance, `drag` ja `form-factor-adaptation`.
- Ei tarkistettu oikealla iPhonella tai kotinäytön kirjanmerkistä. Fyysinen peukalotuntuma, loven reunat ja pitkäkestoinen suorituskyky ovat vielä avoinna. V1 on yksittäinen ottelu ilman paitsioita, jäähyjä, jatkoaikaa, uratilaa tai verkkopeliä.
- [Yhteistesti](../kuura/testit/valikko.py) tarkistaa syötön, ohjauksen vaihdon ja paluun valikkoon. Kokeile seuraavaksi ottelua oikealla puhelimella. Avoin kysymys on, tuntuuko vastustajan riisto sopivalta oikealla puhelimella.

## Emilin kommentit
