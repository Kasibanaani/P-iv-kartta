
// Tavaramakasiini. Korkea lastauskynnys ja kiskolla liikkuvat pariovet.
ratapiha('makasiini',({s,w,d,h,kauko,vanha,hiili,lista,maali,runko,levy,ikkuna,lape,kasvu,taimi})=>{
  const u=w-.42,v=d-.89,puna=maali(wall.red),ovi=maali(0x713846);
  runko(u,v,4.8,puna,1.09);
  taimi(-4.65,4.98,1.42,1.38);
  for(const e of [-1,1]){
    const f=face(e===1?0:2,u,v);
    s.box(f,0,.84,.36,2*u+.2,.4,.99,wall.stone);
    s.box(f,0,4.31,.09,2*u,.13,.22,hiili);
    for(const x of [-4,4]){
      const rikki=vanha&&x*e<0;
      levy(f,x,2.62,4.18,3.24,rikki?hiili:lista);
      for(const a of [-1,1]){
        const q=shift(f,x+a,2.58,.04);
        levy(q,0,0,1.88,3.02,rikki&&a<0?hiili:ovi);
        if(!rikki||a>0){
          levy(turn(q,0,0,a*.55),0,0,.15,3.38,lista,.07);
          if(kauko)continue;
          for(const y of [-1.35,1.35])levy(q,0,y,1.89,.16,lista,.09);
          s.box(q,-a*.74,0,.11,.08,.35,.08,hiili);
        }
      }
    }
    for(const x of [-7.2,0,7.2])ikkuna(f,x,3.59,1.43,.68,vanha&&x<=0);
    if(!vanha)for(const x of [-u+.1,-1.6,1.6,u-.1])levy(f,x,2.7,.19,3.36,lista,.12);
    kasvu(f,6.52,.98,3.2,3.65);
    if(!kauko)kasvu(f,-1,.98,1.45,2.22);

    // Vasen pää on painunut kasaan harjaan asti.
    const paaty=face(e===1?1:3,u,v),harja=vanha&&e<0?5.12:h;
    s.tri(pt(paaty,-v,4.8,0),pt(paaty,v,4.8,0),pt(paaty,0,harja-.12,0),puna,paaty.z);
    for(const x of [-1.35,1.35])ikkuna(paaty,x,3.47,1.72,.96,vanha);
    kasvu(paaty,-2.02,0,2.4,4.32);
    if(vanha)lape(-w,-2,e*d,0,4.67,5.12,hiili);
    lape(vanha?-2:-w,w,e*d,0,4.67,h,vanha?wall.roof:wall.tar);
    if(vanha)s.tri([-2,4.67,e*d],[-2,5.12,0],[-2,h,0],wall.dark,[-1,0,0]);
  }
});

// Asetinlaitekoju. Lasitettu yläkerta ulottuu rapatun porrashuoneen yli.
ratapiha('asetinlaite',({s,w,d,h,kauko,vanha,hiili,lista,maali,runko,levy,ovi,ikkuna,kasvu})=>{
  const u=w-.45,v=d-.45,vihrea=maali(0x416f66);
  runko(u-.46,v-.46,4.06,maali(0xe5dab9));
  s.box(at0,0,5.49,0,2*u,3,2*v,vihrea);
  s.box(at0,0,4.08,0,2*u+.24,.32,2*v+.24,lista);
  for(let k=0;k<4;k++){
    const f=face(k,u,v),ala=face(k,u-.46,v-.46),r=k%2?v:u,n=k%2?4:6;
    for(let i=0;i<n;i++)ikkuna(f,(i-(n-1)/2)*1.16,5.99,1.01,1.45,vanha&&(i+k)%3!==0);
    if(k===0)ovi(ala,1.5,vihrea);
    else ikkuna(ala,1.05,2.54,.86,1.1,vanha);
    ikkuna(ala,-1,2.54,.86,1.1,vanha);
    levy(f,0,5.1,2*r,.14,lista);
    kasvu(ala,-1.39,0,2.25,4.05);
    kasvu(f,-r+.98,4.16,1.83,k%2?1.93:2.74);
  }
  if(vanha){
    s.box(at0,0,h-.17,0,2*w,.34,2*d,hiili);
    if(!kauko)for(const x of [-2.55,.14,2.32])kasvu(face(0,w,d-.32),x,h-.1,2.4,-1.24);
  }else{
    s.box(at0,0,6.91,0,2*w,.3,2*d,wall.dark);
    for(const e of [-1,1]){
      const a=[-w,6.94,e*d],b=[w,6.94,e*d],p=[1.54,h,0],q=[-1.54,h,0];
      s.quad(a,b,p,q,wall.roof,unit([0,d,e*(h-6.94)]));
      s.tri([e*w,6.94,-d],[e*w,6.94,d],[e*1.54,h,0],wall.roof,unit([e*(h-6.94),w-1.54,0]));
    }
  }
});

// Vahdin siniharmaa puutupa. Umpikuisti ja tiilipiippu eri puolilla harjaa.
ratapiha('vahtitupa',({s,w,d,h,vanha,kauko,lista,maali,runko,levy,ovi,ikkuna,lape,kasvu})=>{
  const u=w-.48,v=d-1.52,sini=maali(0x6392a5),tiili=maali(0xb45640);
  runko(u,v,3.67,sini);
  for(const e of [-1,1]){
    const f=face(e>0?0:2,u,v),paaty=face(e>0?1:3,u,v);
    for(const x of [-2.89,2.89])ikkuna(f,x,1.96,1.34,1.58,vanha&&x>0);
    for(const x of [-1.13,1.13])ikkuna(paaty,x,1.96,1.15,1.58,vanha);
    s.tri(pt(paaty,-v,3.67,0),pt(paaty,v,3.67,0),pt(paaty,0,5.6,0),sini,paaty.z);
    ikkuna(paaty,0,4.35,.85,.87,vanha);
    for(const x of [-u+.1,u-.1]){
      s.box(f,x,2,.04,.3,3.27,.14,lista);
    }
    lape(-w,w,e*3.09,0,3.47,5.7,tiili);
    kasvu(f,3.3,0,2.48,3.56);
    kasvu(paaty,-1.25,0,2.33,4.47);
    if(!kauko)for(const x of [-2.89,2.89])levy(f,x,2.92,1.94,.16,lista,.12);
  }
  if(!vanha){
    s.box(at0,-1.86,5.55,-.57,1.02,1.83,1.04,wall.red);
    s.box(at0,-1.86,h-.15,-.57,1.21,.3,1.23,wall.roof);
  }
  const f=face(0,1.4,d-.44);
  s.box(at0,0,-.75,d-1.05,2.94,2.44,1.33,wall.stone2);
  s.box(at0,0,1.84,d-1.1,2.8,2.76,1.32,sini);
  ovi(f,0,maali(0x934038));
  for(const x of [-1.08,1.08])ikkuna(f,x,1.88,.36,1.11,vanha);
  lape(-1.69,1.69,d,2.46,3.08,3.68,vanha?wall.roof:tiili);
  kasvu(f,-1,0,1.16,2.86);
});
