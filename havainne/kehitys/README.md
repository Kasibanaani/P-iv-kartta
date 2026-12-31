# Appi-appi

Suomenkielinen sovellusten ulkoasun ja siirtymien muokkain. React ja Vite. Käynnistä paikallisesti komennolla `npm ci` ja sitten `npm run dev`. Tuotantoversio syntyy komennolla `npm run build`.

## Ensimmäinen kokeilu

1. Avaa vasemman yläkulman Polku-valikko ja valitse **Uusi tyhjä projekti**.
2. Lisää alapalkki työkaluriviltä tai plusvalikosta. Paina Haku-painiketta ja valitse **Luo ja avaa uusi sivu**. Nimeä sivu sen asetuksissa.
3. Lisää tekstejä, painikkeita ja kuvia. Raahaa elementtiä keskeltä ja muuta kokoa kahvoista. Magneetti kytkee kohdistuksen päälle. Alt ohittaa kohdistuksen vedon aikana.
4. Muokkaa valittua kohdetta puhelimen **Tyyli**-painikkeella tai tietokoneen oikeassa paneelissa. Täyttö-kohdan sivellin avaa pintatyylit, palettikuvake väripaletit. Elementin otsikon plus lisää lapsielementin.
5. Kokeile sivuja toistopainikkeella. Neliö tai Esc lopettaa kokeilun. Toiminnot simuloivat sivunvaihtoja, paluuta ja värin vaihtoa.
6. Avaa valikosta **Vie projekti**. JSON-tiedosto sisältää myös kuvat. Siirrä tiedosto toiseen selaimeen valitsemalla siellä **Tuo projekti**. Projektit säilyvät muuten vain nykyisen selaimen IndexedDB-tietokannassa. Ota tärkeistä töistä kopiot ennen selaintietojen tyhjentämistä.

## Sivut ja tasot

- Puhelimessa tasokuvake avaa sivut ja tasot. Paina sivun nimeä työtilan päällä muuttaaksesi sen taustaa ja vierityssuuntia. Käsityökalulla voit vierittää siirtämättä sisältöä.
- Alapalkki on oletuksena kiinteä ja näkyy kaikilla sivuilla. Valitse se tasoista lisätäksesi valikkopainikkeen. Taso-kohdassa voi muuttaa yhteisyyttä, kiinnitystä, järjestystä ja ylätasoa. Vieritysnopeus 0,5 tuottaa parallaksin pitkällä sivulla.
- Laitteen valinta skaalaa projektin koordinaatteja suhteellisesti. Mallit ovat visuaalisia arvioita. Projektissa ei ole laitekohtaisia rinnakkaisversioita.
- Näppäinohjeet ovat projektivalikossa. V valitsee, H vierittää, A lisää, S avaa tyylit, L avaa toiminnan ja P esikatselee.

## Testaus

Käynnistä paikallinen palvelin porttiin 5173 ja suorita `npm test` toisessa päätteessä. Testit käyttävät Chromiumia polusta /usr/bin/chromium. Aseta URL-ympäristömuuttuja käyttääksesi muuta testiosoitetta.

## Yhden tiedoston versio

Rakennus tuottaa myös tiedoston `dist/Appi-appi.html`. Sen voi laittaa sellaisenaan staattiselle palvelimelle. Esimerkkikuva, fontti ja ohjelmakoodi ovat mukana. Selainten tuki paikallisille HTML-tiedostoille vaihtelee etenkin puhelimissa. HTML-tiedosto sisältää muokkaimen, omat projektit viedään erikseen JSON-muodossa.

Napauta tekstiä suoraan pikamuokkausta varten. Tallenna muutos Valmis-painikkeella. Puhelimen keskimmäinen pluspainike avaa koko elementtikirjaston, jossa on myös kelluva alapalkki.
