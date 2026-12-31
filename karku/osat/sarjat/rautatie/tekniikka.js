
// Tiilinen vesitorni. Kahdeksankulmainen säiliö levenee jalan yläpuolella.
ratapiha('vesitorni',({s,w,h,kauko,vanha,hiili,lista,maali,ikkuna,ovi,kasvu})=>{
  const tiili=maali(0xad5040),kupari=maali(0x4c8077),t=Math.tan(TAU/16);
  for(let i=0;i<8;i++){
    const f=turn(at0,i*TAU/8),seina=shift(f,0,0,2.45);
    const reuna=(e,y,r)=>pt(f,e*t*r,y,r);
    function vyohyke(y1,y2,r1,r2,c){
      s.quad(reuna(-1,y1,r1),reuna(1,y1,r1),reuna(1,y2,r2),reuna(-1,y2,r2),c,unit(vec(f,0,r1-r2,y2-y1)));
    }
    vyohyke(-2,.68,2.51,2.51,wall.stone2);
    vyohyke(.68,7.6,2.45,2.45,tiili);
    vyohyke(7.6,8.45,2.45,3.25,wall.roof);
    vyohyke(8.45,8.77,3.33,3.33,lista);
    vyohyke(8.77,11.68,3.25,3.25,kupari);
    if(i===0)ovi(seina,0,wall.roof);
    if(i%2===0)ikkuna(seina,0,5.2,.69,2.04,vanha);
    if(!kauko){
      s.box(seina,.91,4.14,0,.22,6.96,.21,maali(0x8f453a));
      for(let j=-1;j<=1;j++)s.box(f,j*.84,10.2,3.28,.08,2.85,.08,wall.roof);
    }
    if(vanha){
      const y=i===1||i===6?11.72:h;
      vyohyke(11.68,y,w,w,hiili);
      s.tri(reuna(-1,y,w),reuna(1,y,w),[0,10.86,0],hiili,Y);
      if(i%3===1)kasvu(seina,0,0,1.72,i===1?7.58:3.26);
      if(i%2===0)kasvu(shift(f,0,0,3.25),0,11.69,2.21,-2.41);
    }else{
      vyohyke(11.68,12,w,w,wall.roof);
      s.tri(reuna(-1,12,w),reuna(1,12,w),[0,h,0],wall.tar,unit(vec(f,0,w,h-12)));
      ikkuna(shift(f,0,0,3.25),0,10.8,1.34,.57);
    }
  }
});

// Sähkökeskus. Vaalea kalkkihiekkatiili, ritiläovet ja posliinieristimet.
ratapiha('sahkokeskus',({s,w,d,h,vanha,kauko,hiili,lista,maali,runko,levy,kasvu})=>{
  const u=w-.44,v=d-.42;
  runko(u,v,4.12,maali(0xe7e3d1),.51);
  s.box(at0,0,4.12,0,2*w,.36,2*d,wall.roof);
  for(let k=0;k<4;k++){
    const f=face(k,u,v);
    if(k===0){
      for(const x of [-.77,.77]){
        levy(f,x,1.63,1.53,2.89,hiili);
        levy(f,x,1.62,1.39,2.76,maali(0x47748b),.07);
        if(!kauko)for(const y of [.65,2.24]){
          levy(f,x,y,1.03,.54,hiili,.09);
          for(const j of [-1,0,1])levy(f,x,y+j*.15,1.03,.068,wall.metal,.11);
        }
      }
    }else{
      for(const x of [-.83,.83]){
        levy(f,x,3.19,1.29,.7,hiili);
        if(!kauko)for(let j=-2;j<=2;j++)levy(f,x,3.19+j*.12,1.21,.06,wall.metal,.07);
      }
    }
    if(!kauko)for(const [x,y] of [[1.64,2.33],[1.91,2.57],[-1.75,1.15],[-1.52,1.39]])
      levy(f,x,y,.52,.21,vanha?wall.stone:0xc8bba4,.022);
    kasvu(f,k%2?-.64:1.57,0,k%2?2.34:2.43,3.97);
  }
  if(!vanha){
    s.box(at0,0,4.39,0,4.24,.22,1.03,wall.stone);
    for(const x of [-1.5,0,1.5]){
      s.tube([x,4.49,0],[x,h,0],.12,hiili,.12,6);
      for(const y of [4.62,4.81,5])s.tube([x,y,0],[x,y+.12,0],.3,0x567669,.18,6);
    }
  }
});

// Ratapaja. Pohjoisvalon ikkunarivit kahdessa sahakaton portaassa.
ratapiha('ratapaja',({s,w,d,h,kauko,vanha,hiili,lista,maali,runko,levy,kasvu,taimi})=>{
  const u=w-.4,v=d-.41,pelti=maali(0x9199a1),portti=maali(0xd79642);
  runko(u,v,4.85,pelti,.59);
  taimi(-5.54,5.04,-.45,2);
  for(const x of [-w,0]){
    const y=vanha&&x<0?5.34:h,a=x+.31,b=x+w-.21;
    for(const e of [-1,1]){
      const f=face(e>0?0:2,u,v);
      s.tri([a,4.85,e*v],[b,4.85,e*v],[b,y-.11,e*v],pelti,f.z);
      const p=e*(x+w/2);
      levy(f,p,2.14,4.58,4.28,hiili);
      levy(f,p,2.08,4.16,4.12,vanha&&x<0?wall.roof:portti,.07);
      for(const i of [-1,0,1])levy(f,p+1.26*i,3.33,1.15,.69,vanha?hiili:wall.glass,.09);
      if(!kauko&&!vanha){
        for(let j=1;j<8;j++)levy(f,p,j*.37,4.16,.05,wall.roof,.1);
        for(const a of [-1,1])s.box(f,p+2.36*a,2.14,.12,.2,4.28,.25,lista);
      }
      if(x<0)kasvu(f,p+2.31,0,3.32,4.72);
      const z=e*d;
      s.quad([x,4.71,z],[x+w,y-.16,z],[x+w,y,z],[x,4.87,z],wall.dark,f.z);
    }
    s.quad([x,4.87,-d],[x,4.87,d],[x+w,y,d],[x+w,y,-d],wall.tar);
    s.quad([b,4.85,-v],[b,y,-v],[b,y,v],[b,4.85,v],wall.glass,X);
    if(!kauko)for(let z=-v;z<v;z+=1.24)s.box(at0,b,(4.85+y)/2-.06,z,.16,y-4.97,.1,lista);
  }
  for(const k of [1,3]){
    const f=face(k,u,v);
    for(const x of [-3,-1,1,3]){
      levy(f,x,3.11,1.85,1.74,vanha?hiili:wall.glass);
      if(!vanha)levy(f,x,3.11,.09,1.74,lista,.07);
    }
    kasvu(f,2.73,0,3.27,4.77);
  }
});

// Vaakamiehen koppi. Ulkoneva tarkkailuikkuna, pulpettikatto ja vaa'an osoitintaulu.
ratapiha('vaakakoppi',({s,w,d,h,vanha,kauko,hiili,lista,maali,runko,levy,ikkuna,lape,kasvu})=>{
  const u=w-.41,v=d-.89,puu=maali(0xb8c587),f=face(0,u,v+.45);
  runko(u,v,2.74,puu,.36);
  s.box(at0,.48,1.27,v+.17,2.27,2.96,.56,puu);
  ikkuna(f,.48,1.93,1.94,1.24,vanha);
  s.box(f,.48,1.17,.04,2.36,.16,.23,lista);
  const etu=face(0,u,v);
  levy(etu,-1.23,1.26,1.04,2.36,wall.roof);
  ikkuna(etu,-1.23,1.91,.66,.81,vanha);
  const taka=face(2,u,v);
  ikkuna(taka,0,1.79,1.96,1.25,vanha);
  const katto=z=>2.82+(h-2.82)*(z+d)/(2*d);
  for(const k of [1,3]){
    const b=face(k,u,v);
    ikkuna(b,0,1.86,1.36,1.21,vanha);
    kasvu(b,-.32,0,1.19,2.67);
    s.quad([b.o[0],2.74,-v],[b.o[0],2.74,v],[b.o[0],katto(v),v],[b.o[0],katto(-v),-v],puu,b.z);
  }
  levy(etu,0,(katto(v)+2.74)/2,2*u,katto(v)-2.74,puu,0);
  levy(taka,0,(katto(-v)+2.74)/2,2*u,katto(-v)-2.74,puu,0);
  lape(-w,w,d,-d,h,2.82,vanha?wall.roof:0x516b68);
  if(!kauko){
    const q=shift(f,.48,.62,.05);
    for(let i=0;i<14;i++){
      const p=j=>pt(q,.43*cos(j*TAU/14),.43*sin(j*TAU/14),.03);
      s.tri(pt(q,0,0,.03),p(i),p(i+1),lista,f.z);
    }
    levy(turn(q,0,0,vanha?1.84:-.7),0,.15,.06,.44,hiili,.05);
  }
  kasvu(f,1.03,0,1.06,2.66);
});
