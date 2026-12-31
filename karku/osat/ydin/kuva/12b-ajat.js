  /* ---- Ajat ----
     Jokaisella ajalla on kolme osaa: talot, luonto ja valo (osat/ajat/<aika>/). Mitä ajalta puuttuu, lainataan nykyajasta.
     Paikat, tiet ja törmäykset ovat maailmassa (maa.js) ja kaikille samat. */
  const Ajat={nyky:{},tuleva:{}};
  // Oma satunnaisjono: sama siemen antaa aina saman kasvin, eikä uusi malli muuta muita.
  function arpa(siemen,f){const kept=seed;seed=siemen;try{return f()}finally{seed=kept}}
  /*AJAT*/
  // Satunnaisuus jatkuu tästä samana riippumatta siitä, montako kasvia ajat tekevät.
  seed=3816872917;
  const plainObject=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const lainaa=(a,b)=>{if(!b)return a;const o={...a};for(const k in b)o[k]=plainObject(b[k])&&plainObject(a[k])?lainaa(a[k],b[k]):b[k];return o};
  // Kaikki, mikä ajan vaihtuessa vaihtuu ruudulla. Kootaan ensimmäisellä käytöllä ja jää muistiin.
  function dressAge(nimi){
    const own=Ajat[nimi]||{},T=lainaa(Ajat.nyky.talot,own.talot),L=lainaa(Ajat.nyky.luonto,own.luonto),V=lainaa(Ajat.nyky.valo,own.valo),three=[0,1,2];
    if(Maa.koe){
      const sisalla=!!Maa.koe.laitos,ohj=ohjelmat(V,L,T),hours=V.hetket;
      const a={nimi,...ohj,hours,haze:V.usva,groves:new Map(),tracts:new Map(),
        houses:sisalla?{}:{talo:kerran(T.talo,sheet)},housesFar:sisalla?{}:{talo:kerran(T.talo,plainSheet)},
        ground:sisalla?kerran(sisavalo):kerran(groundOf,Maa.trees,Maa.blocks,Maa.poles,Maa.props,L.varjo),
        skies:sisalla?[]:kerran(skiesOf,ohj.panorama,hours),roofs:sisalla?[]:kerran(roofsOf,ohj.dome,hours)};
      a.statics=staticsOf(a);return a;
    }
    const far=(k,v)=>kerran(farTree,L.kaukopuu,k,v),plant=(f,k)=>three.map(v=>{const m=kerran(f,v);return m.length>3?m:[...m,far(k,v)]});
    const flora=[plant(L.kuusi,0),plant(L.koivu,1),plant(L.kelo,2),plant(L.kivi,3)],tufts=three.map(v=>kerran(L.heina,v));
    const houses={},housesFar={};for(const k in Maa.sizes)if(T[k])houses[k]=kerran(T[k],sheet);for(const k in houses)housesFar[k]=kerran(T[k],plainSheet);
    const cars={auto:[0,1].map(i=>kerran(L.auto,i)),bussi:[kerran(L.bussi)],rekka:[kerran(L.rekka)]},lampPost=[0,1].map(on=>kerran(L.lamppu,on));
    const things={};for(const k of ['pylvas','tynnyri','paali','reunapaalu','kaide','ramppi'])things[k]=kerran(L[k]);
    // Laakson tunnelin sortuma ja muut kiinteät maamerkit eivät kuulu C-kokeeseen.
    if(!iso?.c)for(const k of ['asema','silta','tunneli','vartio','laituri'])things[k]=kerran(T[k]);
    const programs=ohjelmat(V,L,T),hours=V.hetket,woods=kerran(woodsOf,Maa.trees,L.kaukopuu,L.kaukometsa);
    const a={nimi,...programs,hours,haze:V.usva,flora,tufts,houses,housesFar,cars,lampPost,things,groves:woods.groves,tracts:woods.tracts,wires:kerran(wiresOf,Maa.poles,L.johto),post:things.reunapaalu,meadow:new Map(),
      skies:kerran(skiesOf,programs.panorama,hours),roofs:kerran(roofsOf,programs.dome,hours),
      ground:kerran(groundOf,Maa.trees,Maa.blocks,Maa.poles,Maa.props,L.varjo,Maa.korkeudet)};
    a.statics=staticsOf(a);return a;
  }
  const farTree=(paint,k,v)=>{const s=sheet();paint(s,k,v);return model(s)};
  // Käytössä olevan ajan osat. Piirto lukee ne suoraan näistä nimistä.
  let asu=null,hours,haze,flora,tufts,houses,housesFar,cars,lampPost,things,groves,tracts,wires,post,meadow,skies,roofs,ground,statics,
    landProgram,roadProgram,waterProgram,solid,inkProgram,shadow,blot,panorama,dome,sky,streak,trackProgram,smear,roiske,beam;
  const asut={};
  function pue(nimi){
    asu=asut[nimi]||(asut[nimi]=dressAge(nimi));
    ({hours,haze,flora,tufts,houses,housesFar,cars,lampPost,things,groves,tracts,wires,post,meadow,skies,roofs,ground,statics,
      landProgram,roadProgram,waterProgram,solid,inkProgram,shadow,blot,panorama,dome,sky,streak,trackProgram,smear,roiske,beam}=asu);
  }
  // Toisen ajan voi koota etukäteen, jotta vaihto ei pysäytä kuvaa.
  function valmistele(nimi){if(asut[nimi])return;const kept=Maa.aika;Maa.vaihda(nimi);try{asut[nimi]=dressAge(nimi)}finally{Maa.vaihda(kept)}}
