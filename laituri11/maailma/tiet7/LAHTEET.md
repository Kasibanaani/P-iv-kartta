# Lautturi · neljä kaupungin ulkopuolista tieosuutta

[Lataa koko liittymätietokanta](liittymat.json) · © Väylävirasto,
Digiroad · haettu 27.12.2026 Suomen aikaa · muokattu ·
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Näytä kartan lähteissä tekijä, muokkaukset, lisenssi ja latauslinkki.

## Mittaus

[Väyläviraston avoin WFS](https://avoindata.suomi.fi/data/fi/apiset/vaylaviraston-avoin-wfs-rajapinta)
· [rajapinnan kuvaus](https://avoinapi.vaylapilvi.fi/vaylatiedot/ows?service=WFS&version=2.0.0&request=GetCapabilities)
· [Digiroad ja aineiston ylläpito](https://www.fintraffic.fi/fi/digitaalisetpalvelut-4).

Käytin WFS 2.0.0 GetFeature -kyselyä, tasoa
`digiroad:dr_tielinkki_toim_lk`, GeoJSON-muotoa ja EPSG 3067 -koordinaatteja.
Rajasin haun kaupunkien ympäristöön ja suodatin
`toiminn_lk <= 5 AND hallinn_lk IN (1,2) AND link_tila = 3`.
Vastausten aikaleimat olivat 26.12.2026 klo 22.20.46–22.20.55 UTC.
Hakuhetki ei kerro yksittäisen viivan mittauspäivää. Vanhan rajapinnan
ajantasaisuutta ei ole varmistettu.

Valitsin lähtöporttia lähimmän saman tien ajoradan ja leikkasin sen
kaupungin ulkorajaan. Seurasin samannimisiä, päistään toisiinsa liittyviä
tielinkkejä ulospäin. Risteyksessä valitsin suuntaa parhaiten jatkavan
linkin. Helsingissä muunsin leikkauksen ajaksi viivan GK25-järjestelmään
(EPSG 3879) ja pisteen takaisin TM35FIN-järjestelmään. Muualla käytin
suoraan TM35FIN-koordinaatteja.

| Portti | Väylä | E · m | N · m | Ero x · m | Pituus · m | Pisteitä |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| hki7-tre | Mannerheimintie | 385152,165 | 6673018,878 | +1,03 | 430,184 | 17 |
| tre7-hki | Hatanpään valtatie | 328127,955 | 6821650 | +4,35 | 599,805 | 29 |
| tre7-jyv | Teiskontie | 329721,957 | 6822850 | −9,34 | 599,820 | 29 |
| jyv7-tre | Rantaväylä | 434382,139 | 6900850 | −0,36 | 599,856 | 26 |

E ja N ovat ensimmäinen piste (ETRS-TM35FIN). Ero x on Digiroadin
leikkaus miinus kaupungin lähtöportti paikallista rajaa pitkin, itään
positiivinen. Teiskontie leikkaa pohjoisrajan vinosti, joten ero rajalla
on suurempi kuin viivojen kohtisuora väli. Kaupungin portti ja ajosuunta
säilyvät kaupunkipaketissa. Tunnus yhdistää erilliset aineistot.

Leikkasin Helsingissä 430,15 m ja muilla väylillä 599,85 m. Yleistin
viivat 0,25 m toleranssilla ja jaoin pitkät suorat enintään 32 m osiin.
Pyöristin rajapisteet millimetriin ja muut pisteet desimetriin. Nämä
ovat tallennustarkkuuksia. Taulukon pituus on tallennetun viivan
vaakasuorien pistevälien summa. Suurin mitattu poikkeama alkuperäisestä
leikatusta viivasta oli alle 0,27 m. Kaikki rajapisteen jälkeiset pisteet
ovat kaupunkialueen ulkopuolella.

## Pelin tulkinta

Sama viiva toimii menossa ja paluussa. Eri ajoradat, esimerkiksi
Mannerheimintien ja Rantaväylän tulokaistat, erotellaan kaupungissa.
Kulkutavat ja molempiin suuntiin pelaaminen kuuluvat pelimaailmaan.
Viivoja ei ole tarkistettu navigointiin tai eri liikennemuodoille.
Kaupunkien välinen keskiosa jää aikahypyn kohdalla pois.

Tämä tietokanta sisältää yksinomaan Digiroad-geometriaa.
[Koko pitkien reittien ODbL-tietokanta](../tiet3/reitit.json) ja
[sen lähteet](../tiet3/LAHTEET.md) ovat erillisiä. Myös kaupunkipaketit
toimitetaan omine lähteineen ja lisensseineen.
