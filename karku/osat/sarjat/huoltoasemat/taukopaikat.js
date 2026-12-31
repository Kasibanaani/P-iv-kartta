// Keltainen vaakalaudoitus, punainen harjakatto ja kuppikyltti.
rakennus('kahvila',({s,w,d,h,kauas,vanha,vaalea,tumma,kulunut,etu,sivu,taka,paa,
  katto,pinta,ikkunat,kiekko,ovi,lauta,verso})=>{
  const okra=kulunut(0xe8ae43),kattoVari=kulunut(wall.red);
  katto([[-d+.13,3.57],[0,5.74],[d,3.57]],okra,kattoVari,true);
  s.box(at0,-4.15,h-.83,-.96,1.11,1.66,1.07,kattoVari);
  if(!vanha)s.box(at0,-4.15,h-.11,-.96,1.42,.22,1.37,tumma);
  for(const f of [etu,taka,sivu,paa]){
    const l=f===etu||f===taka?w:d;
    if(!kauas)for(let i=0;i<9;i++)pinta(f,0,.53+i*.328,.052,2*l-.51,.036,kulunut(0xbf7933));
    for(const e of [-1,1])s.box(f,e*(l-.37),1.72,.04,.235,3.39,.15,vaalea);
  }
  ovi(0,kattoVari);
  for(const e of [-1,1]){
    ikkunat(etu,e*3.41,1.72,4.31,1.83,3);
    windowOn(s,taka,e*3.38,1.87,2.72,1.5,0,vaalea);
    const f=e===1?sivu:paa;
    ikkunat(f,0,1.72,6.31,1.83,4);
    kiekko(f,0,4.17,.073,.71,vaalea);
    kiekko(f,0,4.17,.085,.53,tumma);
    pinta(f,0,4.17,.1,.08,1.13,vaalea);
    pinta(f,0,4.17,.1,1.13,.08,vaalea);
  }
  const q=turn(basis([0,3.59,d-.218]),0,0,vanha?-.23:0);
  s.box(q,0,0,0,2.41,2.28,.31,tumma);
  pinta(q,0,0,.163,2.21,2.09,kattoVari);
  kiekko(q,-.61,-.17,.169,.35,vaalea);
  kiekko(q,-.61,-.17,.173,.202,kattoVari);
  s.quad(pt(q,-.43,-.61,.18),pt(q,.43,-.61,.18),pt(q,.69,.21,.18),pt(q,-.69,.21,.18),vaalea,q.z);
  pinta(q,0,-.73,.18,1.49,.12,vaalea);
  if(!kauas)for(const x of [-.28,.05,.38]){
    const t=turn(shift(q,x,.59,.18),0,0,-.23);
    pinta(t,0,0,0,.113,.41,vaalea);
  }
  if(vanha){
    lauta(etu,-3.02,1.5,4.2,-.23);
    lauta(etu,-3.79,1.91,3.68,.31);
  }else for(const e of [-1,1])s.box(etu,e*.82,1.59,.049,.15,3.13,.23,vaalea);
  verso(etu,4.96,.1,-1.52,3.12,.97);
  verso(etu,-4.91,3.37,1.21,-2.49,.89);
  verso(sivu,2.38,.1,-2.31,4.81,1.08);
});

// Pienen grillin raidallinen ikkunamarkiisi, umpinainen myyntiluukku.
rakennus('grilli',({s,w,d,h,kauas,vanha,vaalea,tumma,kulunut,etu,sivu,taka,paa,
  runko,pinta,ikkunat,ovi,lauta,verso})=>{
  const vihrea=kulunut(0x479989),oranssi=kulunut(0xdb592c),pulla=kulunut(0xffb748);
  runko(3.23,vihrea);
  s.box(at0,0,3.25,0,2*w,.39,2*d,tumma);
  for(const f of [sivu,paa,taka]){
    const l=f===taka?2*w:2*d;
    pinta(f,0,2.85,.051,l-.48,.18,vaalea);
    pinta(f,0,.39,.051,l-.48,.18,oranssi);
    windowOn(s,f,0,1.87,2.71,1.13,0,vaalea);
  }
  ovi(-2.24,oranssi);
  ikkunat(etu,.83,1.81,3.78,1.31,3);
  s.box(etu,.83,1.062,.086,4.24,.17,.31,tumma);
  for(let i=0;i<11;i++){
    const x=.83+(i-5)*.403,c=i%2?vaalea:oranssi;
    const a=pt(etu,x-.202,3.08,-.05),b=pt(etu,x+.202,3.08,-.05);
    const y=vanha&&i<4?2.39+i*.069:2.66;
    s.quad(a,b,pt(etu,x+.202,y,.239),pt(etu,x-.202,y,.239),c,unit([0,1,1]));
    if(!kauas){
      pinta(etu,x,y-.099,.241,.403,.2,c);
      if(!vanha)s.tri(pt(etu,x-.201,y-.19,.241),pt(etu,x+.201,y-.19,.241),pt(etu,x,y-.32,.241),c,etu.z);
    }
  }
  // Vaalea sämpylä ja tumma pihvi erottuvat myös pienessä mittakaavassa.
  const q=shift(etu,.82,h,-.31);
  s.box(q,0,-.62,0,2.9,1.24,.49,tumma);
  pinta(q,0,-.94,.26,2.32,.18,pulla);
  pinta(q,0,-.69,.26,2.44,.12,vihrea);
  s.quad(pt(q,-1.16,-.52,.26),pt(q,1.16,-.52,.26),pt(q,.77,-.14,.26),pt(q,-.77,-.14,.26),pulla,q.z);
  if(!kauas&&!vanha){
    for(let i=-2;i<=2;i++)pinta(q,i*.35,-.36+(i%2)*.075,.27,.12,.067,vaalea);
    for(const e of [-1,1])s.box(etu,3.09*e,1.61,.044,.21,3.08,.17,vaalea);
    for(const f of [sivu,paa])for(const e of [-1,1])s.box(f,e*1.79,1.78,.04,.35,1.69,.13,oranssi);
  }
  if(vanha)lauta(etu,1.11,1.6,3.78,.16);
  verso(etu,2.53,.11,-.96,2.55,.62);
  verso(sivu,1.44,3.05,-2.12,-2.69,.76);
});

// Kaksi erikorkuista pulpettikattoa ja niiden välissä yläikkunat.
// Taukotuvan kivipiippu katkaisee pitkän vihreän lautaseinän.
rakennus('taukotupa',({s,w,d,h,kauas,vanha,vaalea,tumma,kulunut,etu,sivu,taka,paa,
  katto,pinta,ikkunat,ovi,lauta,verso})=>{
  const kuusi=kulunut(0x395e53),lautaVari=kulunut(0x986845),pelti=kulunut(0x483e55);
  katto([[-w,3.26],[.93,5.54],[1.09,4.38],[w,3.26]],kuusi,pelti);
  const hormi=kulunut(0xa99583);
  s.box(etu,-4.39,h/2,-.94,1.62,h,2.23,hormi);
  if(!kauas)for(let i=0;i<14;i++){
    pinta(etu,-4.39,.26+i*.378,.18,1.61,.049,tumma);
    pinta(etu,-4.5+(i%2)*.5,.46+i*.378,.18,.045,.34,tumma);
  }
  for(const f of [etu,taka]){
    ikkunat(f,-1,3.97,2.98,.56,3);
    ikkunat(f,2.83,3.19,2.49,.5,3);
  }
  ikkunat(etu,-1.64,1.69,3.32,2.21,3);
  ovi(1.19,lautaVari);
  ikkunat(etu,4.42,1.51,3.89,1.94,3);
  for(const f of [sivu,paa,taka])for(const x of [-2.04,2.04])windowOn(s,f,x,1.7,2.96,1.55,0,vaalea);
  for(const x of [-6.77,-5.46,-3.37,.34,2.13,6.74])s.box(etu,x,1.52,.054,.22,3.02,.24,lautaVari);
  if(vanha){
    lauta(etu,4.29,1.82,4.12,.34);
    lauta(etu,4.56,1.31,3.93,-.23);
  }else if(!kauas){
    for(let i=0;i<5;i++)for(const f of [sivu,paa])s.box(f,i*1.81-3.62,1.49,.059,.17,2.98,.21,lautaVari);
  }
  verso(etu,-4.39,.1,-.36,5.27,.97);
  verso(etu,2.76,3.79,1.97,-2.67,.99);
  verso(sivu,-2.75,.1,1.03,2.84,.98);
});
