# Karkun kokeilujen rajapinnat

Kokoa osoitteeseen `python3 karku/kokoa.py /tmp/koe/index.html` (luo hakemisto ensin).
Kokeilut alkavat suoraan pelistä. Tauolla voi säätää kameraa tai aloittaa alusta.
Kokeilut lukevat pelaajan asetukset, mutta eivät kirjoita tallennukseen.

## Rakennussarja

Uusi kansio `osat/sarjat/malli/` tarvitsee vain omat tiedostonsa. Tunnus on
`malli/lato`. Käytä kummassakin osassa nimiä muotoa `[a-z][a-z0-9-]*`.
Kansion muut JS-tiedostot kootaan aakkosjärjestyksessä samaan, muista sarjoista
eristettyyn lohkoon. Pidä reseptit funktioissa, jotta niitä ei ajeta alussa.

`mitat.js` sisältää maailman tarvitsemat mitat metreinä. Origo on keskellä
maassa. +z on etuseinä. Mitat ovat puolileveys, puolisyvyys ja korkeus.
Seinä on [paikallinen x, z, koko leveys, koko syvyys, korkeus, kierto radiaaneina].
Viimeisen arvon oletus on 0. Seinä alkaa maasta. Ilman seinäluetteloa koko pohja
on umpinainen. Tyhjä luettelo tarkoittaa esteetöntä pohjaa.

```js
sarja.lato={
  nyky:{mitat:[6,9,5],seinat:[[-5.8,0,.4,18,5],[5.8,0,.4,18,5],[0,-8.8,12,.4,5]]},
  tuleva:{mitat:[6,9,3],seinat:[[-5.8,0,.4,18,3]]}
};
```

`mallit.js` käyttää samoja apufunktioita kuin nykyiset talot. Käytä saatua
sheet-funktiota myös kaukomallia varten. Palauta vähintään yksi muunnelma.
Esimerkin seinät voi piirtää suoraan mitoista.

```js
function seinat(aika){
  return sheet=>{
    const s=sheet();
    for(const [x,z,w,d,h,a=0] of Maa.sarjat['malli/lato'][aika].seinat)
      s.box(turn(basis([x,0,z]),a),0,h/2,0,w,h,d,wall.red);
    return [model(s,1)];
  };
}
mallit.lato={nyky:seinat('nyky'),tuleva:seinat('tuleva')};
```

- `?sarja=malli` avaa sarjan ja saman ajan vertailutalon vierekkäin tasaiselle
  alustalle. Ensimmäinen malli on kohdassa (0,0), pelaaja katsoo etuseinää.
- `&malli=lato` valitsee yhden mallin. `&aika=tuleva` vaihtaa ajan, `&ajo=1`
  aloittaa pyörällä, `&zombit=1` lisää kokeiluun zombeja.
- `Maa.sizes['malli/lato']` antaa aktiiviset mitat. `Maa.builds` kertoo sijainnit,
  `Maa.blocks` seinät ja `karkuTila().view.counts()` aktiiviset sarjamallit.

## Kohtaus

`osat/kohtaukset/*.js` kootaan ohjauksen sisään. `?kohtaus=tupa` aloittaa jalan
tutun talon edestä. Oven lähellä voi napauttaa nappia. Ydin pysäyttää pelin
ja antaa kohtaukselle koko ruudun peittävän divin. Lataa mahdollinen kuva
`kuvat/tupa.webp` vasta avattaessa. Pidä testissä kuvat-kansio koonnin vieressä.

```js
Kohtaukset.tupa={
  teksti:'Avaa ovi',
  avaa({juuri,palaa,aika,hahmo}){
    const b=document.createElement('button');
    b.textContent='Takaisin';
    b.onclick=palaa;
    juuri.append(b);
    return ()=>{ /* vapauta omat ajastimet ja kuuntelijat */ };
  }
};
```

Paluu napista tai Esc-näppäimestä poistaa juuren ja palauttaa ohjauksen samaan
kohtaan. Siivousfunktio on vapaaehtoinen.

## Erillinen tila

Osoite `?paikka=laitos`. Kokoa `osat/laitos/*.js` seuraavassa muodossa.
Alku on [x,z,suunta radiaaneina], lattia [x,z,leveys,syvyys,väri] pinnalla y=0,
katolla lisäksi alapinnan y ennen väriä. Seinä on kuten sarjassa ja lopussa
väri. Valo on [x,y,z,säde]. Kaikki leveydet ja syvyydet ovat kokonaisia metrejä.

```js
Laitos.pohja=()=>({
  alku:[0,0,0],
  lattiat:[[0,0,20,20,0x8a8390]],
  seinat:[[0,10,20,.4,6,0,0x716a7c]],
  katot:[[0,0,20,20,6,0x54465a]],
  valot:[[0,5,0,12]]
});
```

Kokeile ensin nykyistä kameraa. Vain `osat/laitos/kamera.js` voi tarvittaessa
asettaa `Laitos.kamera=({back,pitch,prefs,g,dt})=>({back,pitch})`. Annetut arvot
sisältävät pelaajan omat säädöt. Palautetut tavoitearvot käyvät läpi kameran
tavallisen pehmennyksen. Koukku toimii vain laitoksessa.
