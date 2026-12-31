
  /* ---- Maisema: talot, luonto ja valo (osat/maisema/). Paikat, tiet ja törmäykset ovat maailmassa (maa.js). ---- */
  const Maisema={maailmat:{},tavarat:{}};
  // Oma satunnaisjono: sama siemen antaa aina saman kasvin, eikä uusi malli muuta muita.
  function arpa(siemen,f){const kept=seed;seed=siemen;try{return f()}finally{seed=kept}}
  /*MAISEMA*/
  // Radan oma maisema (osat/maisema/<rata>.js) korvaa osan yhteisestä.
  const LUONTO0=Maisema.luonto;{const oma=Maisema.maailmat[Maa.id]?.()||{};for(const k in oma)Maisema[k]={...Maisema[k],...oma[k]}}
  // Satunnaisuus jatkuu tästä samana riippumatta siitä, montako kasvia tehtiin.
  seed=3816872917;
  const {talot:T,luonto:LUONTO,valo:VALO}=Maisema,hours=VALO.hetket.slice(0,1),haze=VALO.usva,viisto=[0,1,2];
  const farTree=(paint,k,v)=>{const s=sheet();paint(s,k,v);return model(s)};
  const plant=(f,k)=>viisto.map(v=>{const m=f(v);return m.length>3?m:[...m,farTree(LUONTO.kaukopuu,k,v)]});
  const flora=[plant(LUONTO.kuusi,0),plant(LUONTO.koivu,1),plant(LUONTO.kelo,2),plant(LUONTO.kivi,3)],tufts=viisto.map(v=>LUONTO.heina(v));
  const houses={},housesFar={};for(const k in Maa.sizes)if(T[k]){houses[k]=T[k](sheet);housesFar[k]=T[k](plainSheet)}
  const things={lamppu:LUONTO.lamppu(0)};
  for(const k of ['pylvas','paali','reunapaalu','kaide','nuoliO','nuoliV','puomi','puominuoli'])things[k]=LUONTO[k]();
  for(const k of Maa.rata?['maali']:['asema','silta','tunneli','maali','laituri'])things[k]=T[k]();
  // Radan omat tavarat: nimi on sama kuin maailman tavaralistassa (props, k).
  for(const k in Maisema.tavarat)things[k]=Maisema.tavarat[k]();
  const {landProgram,roadProgram,waterProgram,solid,inkProgram,shadow,blot,panorama,dome,sky,streak,trackProgram}=ohjelmat(VALO,LUONTO,T);
