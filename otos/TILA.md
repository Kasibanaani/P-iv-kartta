# Otos 1.0 · 21.12.2026

[Avaa Otos](https://kasibanaani.github.io/P-iv-kartta/otos/)

Oma iPadilla ja tietokoneella käytettävä vektorianimaatiosovellus. Animappi jatkaa erillisenä. Käyttöliittymä noudattaa Keissin tummaa, vaaleaa ja laitekohtaista tilaa, projektivalintaa ja tilanteen mukaan avautuvia työkaluja. Ensimmäinen muutos tekee Iltakävely-harjoituksesta oman kopion. Projektit → Uusi projekti avaa tyhjän kuvan.

## Kokeile

- Paina kolmiota. Napauta aikaviivainta, valitse Kulkija kuvasta ja vedä. Siirry toiseen hetkeen ja vedä uudelleen. Timantti avaa asennon, aaltoviiva liikkeet. Kaksi nuolta kumoavat tai palauttavat. Nuolinäppäimet liikuttavat valittua tasoa, ilman valintaa aikaa.
- Plus lisää tason. Kynä piirtää tasolle, väripiste avaa paksuuden ja värit. Pyyhekumi poistaa oman vedon tai muodon. Tasot → kolme pistettä avaa järjestyksen, kiinnityksen, kääntöpisteen, suun, pehmennyksen ja syvyyskertoimen. Kiinnitys tulkitsee koordinaatit vanhemman suhteen. Sijainti voi muuttua.
- Timantista voi säätää koon, kierron, kallistuksen, taivutuksen ja peilauksen. Vaihda kerralla tekee töksähtävän asennonvaihdon. Kävely vaihtaa harjoitushahmon jalkoja, muiden tasojen kävely on pomppiva. Siirrä hahmoa avainkohdilla. Kameran siirto vaikuttaa eri syvyyksiin eri suhteessa.
- Aseta hahmolle suu ja tuo puhe. Tunnistus käyttää paikallista voimakkuutta, myös melu vaikuttaa. Rajaaminen ja puhujan valinta ääniraidan puhejaksoista. Puhujia tai sanoja ei tunnisteta. Mikrofoni avaa pidettävän puhenapin. Se merkitsee puheliikettä ja jättää äänityksen ennalleen.
- Ohjeet voivat olla päällekkäisiä. Tekoälylle joko pieni kopioitava tehtävä ja liikevastauksen tuonti tai Holvin koko projektitiedosto. Tekoäly tekee työn erillisessä keskustelussa. Ohjetekstin lisääminen yksin ei käynnistä mallia.
- Vie → projekti, teksti, PNG tai video. Videotallennus tapahtuu toiston tahdissa 1280 × 720, tavoite 30 kuvaa/s. Pidä välilehti aktiivisena. MP4- ja WebM-valinnat riippuvat selaimen MediaRecorder-tuesta.

## Tallennus ja rakenne

- Yksi index.html ilman ulkoisia riippuvuuksia. Kuvakirjasto ja oma piirtojälki ovat vektoreita, esikatselussa ja viennissä käytetään välimuistia. Välimuistin pehmennys käyttää vaihtoehtoisesti pienennettyä kuvaa. Taivutus siirtää vaakakaistaleita. Ei vapaata muokkausverkkoa, painevaihtelua tai 3D-kääntöä.
- Projektit ovat paikallisessa selainmuistissa avaimilla `otos.v1.<id>`. Nykyinen tunnus on `otos.v1`. Omat äänet ovat IndexedDB-tietokannan `otos.v1` audio-varastossa. Varmuuskopio ja Holvi sisältävät puheen ajoituksen. Säilytä alkuperäiset äänet erikseen ja liitä ne raidoille uudessa selaimessa.
- Holvin `data/otos/<id>.json` on versio 1. Ohje on yksityisen Holvin `ohjeet/otos.md`. Kirjoitus painikkeesta, viimeksi luetun tiedostoversion tarkistus, avain avoimen sivun muistissa. Säilytä alkuperäiset tunnukset. Vienti alle 950 000 tavua. Muotoa valvovat validate, pose, state, render ja analyse. Selaimen kiintiö ja laitteen muisti rajaavat suuria töitä.
- Aja `sh otos/testit/aja.sh` repon juuresta. Tarvitaan Pythonin Playwright ja Chromium. ffprobe tarkistaa videon raidat, kun se on saatavilla. Repon selainohjeesta käytettiin Modern Web Guidance -kohtaa drag.

## Tarkistus ja seuraava kokeilu

- Tietokoneen Chromium, leveydet 320, 390, 820, 1024, 1280 ja 1440 px. Piirto, kumous, avainkohdat, tason kiinnitys, puhenappi, testisignaalin tauot, jako, paikallinen uudelleenavaus, tehtävä ja liikevastaus. Holvin luku, vienti ja ristiriita simuloiduilla palvelinvastauksilla. PNG, JSON, MP4 ja WebM. Kosketus ja kynä simuloitiin.
- Ei tarkistettu oikealla iPadilla tai iPhonella. WebKit ei käynnistynyt testikoneen puuttuvien järjestelmäkirjastojen vuoksi. Kokeile seuraavaksi Pencilin tuntumaa, kämmenen osumia, pitkiä puheraitoja ja Safarin videolatausta todellisella laitteella. Holvi-avainta ja kahden laitteen yhteiskäyttöä ei testattu.
- Avoin kysymys on, riittääkö voimakkuuspohjainen ajoitus oikeille vuorosanoille.

## Emilin kommentit
