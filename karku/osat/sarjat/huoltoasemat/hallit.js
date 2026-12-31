// Rapatun aseman kellotorni, vaakaraidat ja kulman ympäri jatkuvat lasit.
rakennus('funkis',({s,w,d,h,kauas,vanha,vaalea,tumma,kulunut,etu,sivu,taka,paa,
  runko,pinta,kiekko,ikkunat,ovi,nosto,lauta,verso})=>{
  const meri=kulunut(0x167984),rappaus=kulunut(0xf8eed5);
  runko(3.64,rappaus);
  s.box(at0,0,3.81,0,2*w-.04,.47,2*d-.04,meri);
  const x=1.54;
  s.box(at0,x,h/2,1.62,3.13,h,3.28,rappaus);
  const torni=shift(etu,x,0,-.19);
  for(const y of [3.48,3.8]){
    pinta(etu,0,y,.24,2*w-.03,.14,y<3.6?meri:vaalea);
    for(const f of [sivu,paa])pinta(f,0,y,.24,2*d-.02,.14,y<3.6?meri:vaalea);
  }
  // Torni ulottuu räystään läpi. Kellotaulusta jää jäljelle haljennut taulu.
  for(const f of [torni,face(1,3.105,0)]){
    const a=f===torni?0:-1.62;
    kiekko(f,a,5.52,.02,1.14,meri,16);
    kiekko(f,a,5.52,.04,.91,vaalea,16);
    if(!kauas){
      for(let i=0;i<12;i++){
        const q=turn(shift(f,a,5.52,.06),0,0,i*PI/6);
        pinta(q,0,.74,0,.065,.18,tumma);
      }
      for(const r of [vanha?-2.73:-.91,.48]){
        const q=turn(shift(f,a,5.52,.07),0,0,r);
        pinta(q,0,.28,0,.099,.65,tumma);
      }
    }
    if(vanha&&!kauas)s.tri(pt(f,a-.41,6.37,.08),pt(f,a-.05,6.42,.08),pt(f,a+.1,5.57,.08),tumma,f.z);
  }
  if(!vanha)for(const y of [6.97,7.24])s.box(at0,x,y,1.62,3.53,.16,3.63,meri);
  nosto(-3.17,4.12,3.16,meri);
  ovi(.13,meri);
  ikkunat(etu,3.21,1.72,4.04,1.81,3);
  ikkunat(sivu,-1.14,1.72,3.98,1.81,3);
  if(vanha)lauta(etu,3.64,1.46,3.49,.32);
  else for(const x of [-1.33,.95,5.4])s.box(etu,x,1.67,.06,.15,3.3,.17,meri);
  for(const f of [taka,paa])windowOn(s,f,0,2.19,3.4,.9,0,vaalea);
  verso(etu,-4.59,.1,1.2,2.97);
  verso(etu,4.34,3.56,-1.97,-2.5,.94);
  verso(sivu,1.46,.1,.73,3.58);
});

// Kaksi korjauspaikkaa, tiilipilarit, porrastettu pääty ja kattolyhty.
rakennus('korjaamo',({s,w,d,h,kauas,vanha,vaalea,tumma,kulunut,etu,sivu,taka,paa,
  runko,pinta,ikkunat,ovi,nosto,verso})=>{
  const tiili=kulunut(0xb35339),oviVari=kulunut(0x4d7581),sauma=kulunut(0xe0905f);
  runko(4.61,tiili);
  s.box(at0,0,4.69,0,2*w,.33,2*d,wall.roof);
  s.box(at0,1.9,5.08,d-.56,10.98,1.04,.96,tiili);
  if(!vanha){
    s.box(at0,1.9,5.49,-.55,9.48,1.62,3.22,oviVari);
    s.box(at0,1.9,6.19,-.55,9.83,.22,3.54,tumma);
    if(!kauas)for(const e of [-1,1])for(let i=0;i<6;i++)
      windowOn(s,face(e===1?0:2,0,1.065-.55*e),e*(i*1.53-1.93),5.55,1.22,.63,1,vaalea);
  }
  for(const [x,l] of [[-1,4.44],[4.83,4.44]])nosto(x,l,4.11,oviVari,4);
  ovi(-4.62,oviVari);
  ikkunat(etu,-6.38,2,1.54,1.52,2);
  for(const x of [-3.56,1.9,7.43]){
    s.box(etu,x,2.38,.072,.46,4.65,.31,tiili);
    if(!kauas)for(let i=0;i<10;i++)pinta(etu,x,.41+i*.45,.233,.46,.055,sauma);
  }
  pinta(etu,1.9,5.42,.207,10.98,.15,vaalea);
  if(!kauas){
    for(const e of [-1,1])for(let i=0;i<3;i++){
      const x=1.9+e*(.48+i*.59);
      pinta(etu,x,5.1,.209,.39,.37,tumma);
      pinta(etu,x,5.02,.22,.38,.06,sauma);
    }
    for(const f of [sivu,paa,taka])for(let i=0;i<10;i++){
      const x=(i%4-1.63)*1.67+(i%2)*.44;
      pinta(f,x,.51+floor(i/4)*.39,.021,.94,.27,i%3?0x934135:sauma);
    }
  }
  for(const f of [sivu,paa,taka])for(const x of [-2.4,2.4])windowOn(s,f,x,3.28,3.68,1.08,0,vaalea);
  verso(etu,1.94,.1,.43,4.64,.96);
  verso(etu,6.6,4.57,-1.54,-2.82);
  verso(sivu,-3.6,.1,1.44,3.88,1.02);
});

// Matala kaari, galvanoitu peltivaippa ja kolme pisaraa.
rakennus('pesuhalli',({s,w,d,h,kauas,vanha,vaalea,tumma,kulunut,etu,sivu,taka,paa,
  katto,pinta,kiekko,ikkunat,nosto,verso})=>{
  const sinkki=kulunut(0xa0b3c3),sini=kulunut(0x325282),vesi=kulunut(0x43c8ce);
  katto([[-w,4.48],[-3.85,5.21],[-2.34,5.91],[0,h],[2.34,5.91],[3.85,5.21],[w,4.48]],sini,sini);
  for(const f of [sivu,paa]){
    pinta(f,0,1.02,.051,2*d-.49,1.91,sini);
    pinta(f,0,2.1,.027,2*d-.49,.19,vesi);
    ikkunat(f,0,3.11,10.82,1.01,6);
    if(!kauas&&!vanha)for(let x=-5.7;x<6;x+=1.14)s.box(f,x,1.41,.04,.1,2.21,.12,vaalea);
  }
  nosto(0,5.13,4.15,sini,4);
  for(const e of [-1,1]){
    pinta(etu,e*3.46,2.21,.053,1.57,4.29,sini);
    if(!kauas)for(let i=0;i<4;i++){
      const q=turn(shift(etu,e*3.46,.8+i*.84,.064),0,0,.42*e);
      pinta(q,0,0,0,1.31,.32,i%2?vaalea:vesi);
    }
  }
  for(const x of [-1.16,0,1.16]){
    const y=x?4.86:5.04,r=x?.29:.41,c=x?vaalea:vesi;
    kiekko(etu,x,y,.04,r,c);
    s.tri(pt(etu,x-r*.88,y+r*.44,.04),pt(etu,x+r*.88,y+r*.44,.04),pt(etu,x,y+2.37*r,.04),c,etu.z);
  }
  ikkunat(taka,0,3.23,6.8,.94,4);
  if(vanha&&!kauas){
    for(let i=0;i<3;i++)pinta(turn(shift(etu,.73,1.57-.38*i,.14),0,0,-.16),0,0,0,3.38,.31,tumma);
  }
  verso(etu,2.67,.1,-1.38,3.38,1.02);
  verso(etu,-3.36,4.45,.97,-3.31,.83);
  verso(paa,2.32,.1,2.48,4.19,1.07);
});

// Punamultainen rengasliike. Hallin harja taittuu matalaksi sivulappeeksi.
rakennus('rengasliike',({s,w,d,h,kauas,vanha,vaalea,tumma,kulunut,etu,sivu,taka,paa,
  katto,pinta,kiekko,ikkunat,ovi,lauta,verso})=>{
  const multa=kulunut(0xa4392c),lankku=kulunut(0x743136);
  katto([[-w,4.32],[-2.36,h],[2.16,4.32],[w,3.29]],multa,wall.roof);
  for(const x of [-3.67,-1.05]){
    pinta(etu,x,1.99,.075,2.56,3.81,lankku);
    for(const e of [-1,1])pinta(etu,x+1.23*e,1.99,.09,.12,3.81,vaalea);
    if(!kauas){
      for(let i=-2;i<=2;i++)pinta(etu,x+i*.44,1.99,.09,.055,3.75,tumma);
      for(const e of [-1,1]){
        const q=turn(shift(etu,x,1.97,.11),0,0,e*.964);
        pinta(q,0,0,0,4.08,.17,vaalea);
      }
    }
  }
  s.box(etu,-2.36,3.97,.08,5.76,.18,.22,tumma);
  ovi(1.43,lankku);ikkunat(etu,4.48,1.65,3.38,1.73,3);
  const y=5.04;
  kiekko(etu,-2.36,y,.115,1.02,tumma,16);
  kiekko(etu,-2.36,y,.13,.62,vaalea,16);
  if(!kauas){
    for(let i=0;i<6;i++){
      const t=turn(shift(etu,-2.36,y,.153),0,0,i*PI/3);
      kiekko(t,0,.389,0,.139,tumma,7);
    }
    kiekko(etu,-2.36,y,.154,.17,tumma);
    if(!vanha)for(let i=0;i<20;i++){
      const q=turn(shift(etu,-2.36,y,.117),0,0,i*PI/10);
      s.box(q,0,.93,0,.154,.16,.11,wall.roof);
    }
    for(const f of [sivu,paa])for(let i=-7;i<=7;i++)pinta(f,i*.58,1.52,.039,.055,2.9,lankku);
  }
  for(const f of [sivu,paa,taka])for(const x of [-2.35,2.35])windowOn(s,f,x,1.87,2.38,1.22,0,vaalea);
  if(vanha){
    lauta(etu,4.66,1.81,3.98,-.22);
    lauta(etu,4.79,1.09,3.22,.24);
  }
  verso(etu,-5.42,.11,.66,4.26,.85);
  verso(etu,2.53,3.83,2.06,-2.83,1.06);
  verso(sivu,-1.81,.1,-1.7,2.94,.74);
});
