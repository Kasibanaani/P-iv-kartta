  // Yksi umpinainen törmäyskappale. Piipun hattu on tulevaisuudessa poissa.
  sarja.kamppa={
    nyky:{mitat:[3.25,2.7,5.22]},
    tuleva:{mitat:[3.25,2.7,4.59]}
  };


  // Suljetut pohjat metreinä. Kolmas mitta on korkein näkyvä kohta,
  // myös kaukomallissa. Rakennusten keskipisteet eivät vaihdu ajan mukana.
  function umpinainen(w,d,h){
    return {mitat:[w,d,h]};
  }
  function pari(w,d,h,t=h){
    return {nyky:umpinainen(w,d,h),tuleva:umpinainen(w,d,t)};
  }
  sarja.metsanvartija=pari(5.4,3.3,6.42,5.98);
  sarja.suolato=pari(2.4,2.8,4.46,4.18);

  // Kahdeksankulmio on neljän päällekkäisen suorakaiteen yhdiste.
  // Viistot kulmat seuraavat seiniä, eikä keskelle jää vapaata tilaa.
  function kota(h){
    const r=2.8;
    return {mitat:[r,r,h],seinat:[0,1,2,3].map(i=>[0,0,2*r*Math.tan(Math.PI/8),2*r,h,i*Math.PI/4])};
  }
  sarja.kota={nyky:kota(5.3),tuleva:kota(4.82)};
  sarja.kaymala=pari(1.1,1.14,3.46,3.24);
  sarja.pumppaamo=pari(2.95,2.1,4.05,3.74);
  sarja.konehalli=pari(4.2,5.2,5.15);
  sarja.halkopino=pari(2.65,.8,2.16,1.84);
