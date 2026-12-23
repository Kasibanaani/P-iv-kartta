# Keissi · suunnitelma

Päivitetty 23.12.2026. Emil hyväksyi päivityskierroksen. Toteutus, käyttö ja testaus on kuvattu [tilatiedostossa](TILA.md).

## Keissi 8.4

1. Taulukot ovat oma ruututyyppinsä. Käytössä ovat välilehdet, jäädytys, täyttökahva, erilliset kokosäädöt, kaavat ja projektitiedoista päivittyvät rivit.
2. Työvaiheen voi kuitata käsin, kaavalla tai edellyttämällä molempia. Työvaihetaulukko näyttää ehdon, sen tuloksen ja valmistumisen rinnakkain.
3. Tarkista seuraavaksi oikealla puhelimella täyttö, näppäimistö ja vieritys. Mobiilin yhteinen alapalkki, päävalikko ja alikaavioiden navigaattori odottavat yhteistä suunnittelua.

## Keissi 8.3

1. Työtilan tallennus siirrettiin IndexedDB:hen. Kumoamishistoria jakaa muuttumattomien karttojen sisältöä. Suuren työtilan Holvi tallentaa muuttuneet osat ja vahvistaa muutoksen kerralla.
2. Työtilan hallinta näyttää tilankäytön ja laitekopioiden erot. Arkistointi, palautus, roskakorien siivous, paikalliset palautuspisteet ja varmuuskopion kolme tuontitapaa ovat käytössä.
3. Seuraava tarkistus on oikeiden laitteiden välinen siirtyminen ja suuren työtilan muistinkäyttö puhelimella. Kuittauskaavat toteutettiin versiossa 8.4.

## Keissi 8.2

1. Korjattiin tallennus, ristiriidat ja yhteyskatkot (1–3), kevennettiin Holvi-tiedostoa (H2) ja lisättiin laitekopioiden vertailu ja roskakori (U2). Korjattiin myös turhat avainkyselyt.
2. Korjattiin aikaehdotukset, esitykset, laskennan virheet, tekstimuokkaus ja viikkoajat (4–8). Vanhojen prosenttilaskujen muutos hyväksytään kartta kerrallaan esikatselusta.
3. Toteutettiin kasvavien ruutujen väistö järjestetyissä kehyksissä (9), reittien ja ruutujen uudelleenkäyttö (H1), ehdollinen haku varamenettelyllä (H3), P1–P7 ja kehysnuolet (U1).
4. Lisättiin viivojen kimput, koko yhteyden valinta, lähtö- ja tuloreuna sekä siirrettävä ohjauspiste.

Jatkoon jäivät puhelimen muistimittaus ennen kumoamisen mahdollista uudistamista (H4), uudet laskentafunktiot ja historian aikarajaus (6) sekä U3–U6.

## Alkuperäiset havainnot versiosta 8.1

Pohjana on Keissin 8.1 testaus laajalla harjoitusprojektilla. Projekti on Emilin kokeiltavana Holvissa.

## Alkuperäinen ehdotettu järjestys

1. **Paketti 1 · tiedot pysyvät tallessa:** kohdat 1–3 ja tiedoston tiivistys (H2).
2. **Paketti 2 · appi puhuu totta:** kohdat 4–6.
3. **Paketti 3 · puhelimella liikkuminen:** avautuminen luettavassa koossa ja kehyshyppy (P1, U1).
4. Sen jälkeen kohdat 7–9, muu nopeutus, hionta ja uudistukset Emilin valitsemassa järjestyksessä.

Uusia ominaisuuksia ei kannata lisätä ennen pakettia 1.

## Bugit

**1. Synkronointiristiriita monistaa koko työtilan** · vakava, toistettu
- Toisto: kaksi laitetta avaa saman työtilan, kumpikin muokkaa eri karttaa ja jälkimmäinen valitsee **Säilytä molemmat**. Kaikki kartat kopioituvat nimellä ”· laite”, myös muuttumattomat. 17 kartasta tuli 34 ja seuraavasta ristiriidasta 51. Sitten tuli ”Työtila on liian suuri” ja lähetys loppui.
- Lisäsyy: **Myöhemmin** jättää muistiin sen hetken Holvi-version. Jos Holvi muuttuu ennen valintaa, uusi ristiriita tulee heti perään. Oranssi nuolikehä ei kerro, että automaattinen lähetys odottaa valintaa.
- Koodi: `sync`, `review`, `mergeWorkspace`, `duplicates`.
- Ehdotus: vertaa kolmea versiota (viimeksi yhteinen, laite, Holvi). Eri kartat ja eri ruudut yhdistyvät itsestään. Kopio tehdään vain kartasta, jossa sama ruutu muuttui molemmissa. Hae Holvin tuorein versio ennen valinnan toteutusta. Yhteinen versio pitää tallentaa laitteelle, mikä vie selainmuistia.
- Valmis, kun: eri karttojen muokkaus kahdella laitteella ei luo yhtään kopiota ja saman ruudun ristiriita luo enintään yhden.

**2. Kaksi välilehteä kirjoittaa toistensa päälle** · vakava, toistettu
- Toisto: avaa Keissi kahteen välilehteen, muokkaa ensimmäisessä ja sitten toisessa. Toinen tallentaa vanhan tilansa selainmuistiin. Jos ensimmäinen ehti Holviin, seuraa ristiriita. Muuten muutos katoaa ilmoituksetta.
- Koodi: `persist`. Selaimen `storage`-tapahtumaa ei kuunnella.
- Ehdotus: vanhentunut välilehti lataa uuden tilan, kun sillä ei ole kesken olevaa muokkausta. Muuten se varoittaa eikä tallenna päälle. Tarkista tallenteen versio myös juuri ennen kirjoitusta, koska iPhone voi pysäyttää taustavälilehden.
- Valmis, kun: kumpikaan muokkaus ei katoa missään järjestyksessä.

**3. Yksi verkkokatkos pysäyttää automaattisen synkronoinnin** · vakava, toistettu
- Toisto: katkaise verkko, muokkaa, odota lähetystä ja palauta verkko. Uusi muokkaus tai appiin palaaminen ei käynnistä lähetystä. Vain nuolikehä tai uudelleenlataus auttaa.
- Koodi: `sync` ja `schedule` ohitetaan, kun `problem` on asetettu. `online`-tapahtuma päivittää vain kuvakkeen.
- Ehdotus: erota ohimenevä verkkovirhe pysyvästä (avain, oikeudet, koko). Verkkovirhe yrittää uudelleen harvenevin välein, verkon palatessa ja appiin palatessa.
- Samaan pakettiin: jos lähetys onnistui mutta vastaus katosi ja muokkaus jatkui, appi näkee oman tallennuksensa ristiriitana (toistettu). Tunnista oma edellinen lähetys sisällöstä.
- Valmis, kun: muutos päätyy Holviin itsestään katkoksen jälkeen, eikä oma tallennus aiheuta ristiriitaa.

**4. ”Etsi sopiva aika” ehdottaa aikoja, jotka se hylkää** · toistettu
- Toisto: edeltävä vaihe on kuitattu, mutta sen määräpäivä on ehdotetun ajan jälkeen. Napautus vastaa ”erääntyisi vasta seuraavan vaiheen varauksen jälkeen”.
- Koodi: `proposals` ei tarkista samaa kuin `scheduleIssue`.
- Ehdotus: kuitatun vaiheen määräpäivä ei enää estä varausta. Ehdotuslista käyttää samaa tarkistusta kuin varaus.
- Valmis, kun: jokaisen ehdotetun ajan voi varata.

**5. Esitys voi näyttää väärää tietoa** · toistettu
- Säädin muuttaa lukuja, mutta laskettu teksti jää ennalleen. Luku voi siis näyttää 50 euron ylitystä ja teksti 104 euron. Tekstit on lukittu tarkoituksella, jotta hyväksymätöntä sisältöä ei pääse yleisölle.
- Osiodian taulukko näyttää rivien nimien tilalla järjestysnumerot.
- Koodi: `updateNumbers`, `partResult`, `slideCard`.
- Ehdotus: dian tarkistus varoittaa, jos teksti riippuu dian säätimestä. Emil voi silloin hyväksyä kaikki vaihtoehdot tai jättää tekstin pois. Muuten teksti himmenee, kun säädintä on liikutettu. Rivien nimet mukaan esikatseluun ja hyväksyntään.
- Valmis, kun: dialla ei ole samaan aikaan ristiriitaista lukua ja tekstiä, ja taulukon nimet näkyvät.

**6. Laskennan ansat** · toistettu
- Arvo 20, yksikkö %, kertaa 500 € antaa 10 000 €. Suoraan kirjoitettu `20%` antaa 100 €. Muutos vaikuttaa vanhoihin kaavoihin, joten näytä muuttuvat tulokset ennen vaihtoa.
- Tekstiin liitetty luku ja päivä: ”244.76666666667 €”, ”2027-01-31”. Pitäisi olla ”244,77 €” ja ”31.1.2027”.
- `[Päivä]+7` ja päivien vähennys antavat #ARVO!. `PÄIVIÄ()` toimii.
- € × kpl antaa ”€·kpl”, eikä €/kpl × kpl supistu euroiksi.
- Oma arvo ”Tunnit” törmää sisäiseen nimeen ja antaa #MONTA!. Oman arvon pitäisi voittaa.
- Puuttuvat: itseisarvo, pyöristys ylöspäin, neliöjuuri ja jakojäännös. SUMMA ja KESKIARVO eivät rajaa historiaa päivillä.
- Tyhjän sarjan keskiarvo näkyy punaisena virheenä, vaikka tietoa ei vain ole vielä. Harmaa ”Ei vielä tietoa” riittäisi.
- Valmis, kun: jokaisella rivillä on oma testi ja vanhojen kaavojen tulokset on verrattu.

**7. Tekstinä muokkaaminen voi sotkea hiljaa** · toistettu
- `A["a"] --> B["b"]` samalla rivillä muuttuu yhdeksi sekavaksi ruuduksi ilman virhettä. Koodi: `parseText`, liian ahne ruutuhaku.
- Hylätään virheilmoituksella, vaikka ovat tavallisia: `flowchart LR`, `graph TD`, `A[Alku]`, `B{"Päätös"}`, `-.->`, `Alku -> Loppu`. Tekoälyn kirjoittamat kaaviot käyttävät näitä usein.
- Valmis, kun: rivi joko tulkitaan oikein tai hylätään, ja yleisimmät muodot toimivat.

**8. Mallipohjan viikkoaika vaihtaa viikonpäivää** · toistettu
- Lauantain toistuva slotti siirtyi maanantaille, kun uusi aloitus osui eri viikonpäivälle. Koodi: `useModel`.
- Ehdotus: viikoittainen slotti säilyttää viikonpäivänsä. Yksittäiset määräpäivät siirtyvät kuten nyt.

**9. Kasvava ruutu peittää naapurin** · toistettu, tunnettu rajoitus
- Pidempi teksti, kirjaus tai näkyviin tuleva osio kasvattaa ruutua alla olevan päälle. **Järjestä** korjaa.
- Ehdotus: työnnä saman kehyksen alempia lukitsemattomia ruutuja vain sen verran, ettei synny päällekkäisyyttä. Lukitut ja vapaasti sijoitetut pysyvät paikoillaan.

## Nopeus

Mitattu nelinkertaisesti hidastetulla työpöydän Chromiumilla. Luvut ovat suuntaa antavia, eivät iPhonen mittauksia.

- **H1 · Koko kartta piirretään joka muutoksesta.** Muutos vei 95–136 ms. 31 ruudun ja 40 nuolen kartassa mittausvaihe vei 60 ms, josta nuolten reititys (`avoidBoxes`) 53 ms. Säätimen veto 4 ms, irrotus noin 170 ms. Ehdotus: säilytä reitit, kun ruutujen mitat ja paikat eivät muutu, ja päivitä vain muuttuneet ruudut.
- **H2 · Noin 45 % tallenteesta on sisennystä.** 352 000 merkkiä, tiiviinä 190 000. Raja on 700 000. Koodi: `vPack`. Ehdotus: yksi ruutu tai muu alkio riviä kohden. Lähes yhtä pieni, ja GitHubin muutokset pysyvät luettavina. Tallennusmuoto ei muutu.
- **H3 · Koko tiedosto haetaan noin 45 sekunnin välein,** vaikka mikään ei muuttuisi. Ehdotus: ehdollinen haku (ETag ja 304). Selaimen ja GitHubin tuki pitää kokeilla ensin.
- **H4 · Jokainen kumoamisaskel kopioi koko työtilan,** enintään 50 kertaa. Mittauksessa 8–10 ms muutosta kohti. Ei kiire, mutta muisti voi tulla vastaan puhelimella.

## Hionta

- **P1** Pitkä projekti avautuu puhelimessa 14 %:n koossa, otsikot noin 2 px. Avaa siihen, mihin jäätiin, tai ensimmäiseen kehykseen. **Sovita** näyttää kokonaisuuden kuten nyt.
- **P2** Tehtävän nimi katkeaa puhelimessa ruudun muokkauksessa. Tekijä ja päivä omalle rivilleen.
- **P3** Säätimen nimi lyhenee, vaikka luku on lyhyt. Nuolen nimi jää ruutujen alle, kun väli on noin 70 px.
- **P4** Kehysdia näyttää vain pienet otsikot ja jättää paljon tyhjää. Skaalaa kaavio dian leveyteen.
- **P5** Dialistassa numero tulee kahdesti, kun kehyksen nimi alkaa numerolla (”2. 3 · Vertailu”).
- **P6** Ilmoitus peittää hetkeksi otsikon tai välilehdet.
- **P7** Valikossa on yli 20 riviä. Jako: tämä projekti, työkalut, asetukset.

## Uudistusideat

U1 ja U2 toteutettiin. Loput ovat ehdotuksia.

- **U1 · Kehyshyppy.** Siirry vaiheesta seuraavaan pyyhkäisyllä tai nuolella. Eniten hyötyä puhelimella. Pyyhkäisy ei saa sekoittua kartan siirtoon, joten nuolet ensin.
- **U2 · Kopioiden siivous.** Näytä ”· laite”-kartat alkuperäisen rinnalla eroineen. Valitse säilytettävä. Loput roskakoriin, ei automaattista poistoa: joskus vain kopio on jäljellä.
- **U3 · Tänään.** Päivän tehtävät, kirjattavat luvut ja avautuneet päätökset yhdessä. Voi olla valmis näkymä nykyisissä Näkymissä, ei uusi välilehti.
- **U4 · Viikkokooste.** Summa, keskiarvo ja kirjausten määrä valitulta ajalta ilman kaavaa.
- **U5 · Skenaariot rinnakkain.** Valitut tulokset vierekkäin nykyarvon kanssa.
- **U6 · Miksi tämä luku?** Napauta tulosta ja näet kaavan osat arvoineen sekä pääset lähteeseen.

## Mitä testattiin versiossa 8.1

- Toimivat: laskenta muilta osin, skenaariot, päätöksen lukitus, kirjaukset, näkymien luonti ja säätimet, mallipohjan kopiointi, varmuuskopio, JSON Canvas, SVG ja PNG, sivun uudelleenlataus. Viisi 130 toiminnon satunnaisajoa ei tuottanut virheellistä tallennetta, ja kumoa sekä tee uudelleen palauttivat tarkistetuissa kohdissa saman tilan.
- Ympäristö: työpöydän Chromium, pääosin 390 ja 1280 px, jäljitelty Holvi.
- **Ei tarkistettu:** fyysinen iPhone ja Safari, kaavatilan ja vaihejaon raahaaminen sormella, tehtävän kuittaus näkymästä sekä kalenteritiedoston vienti varauksen kanssa. Appin omaa testisarjaa ei ajettu.
