// Pääty kadulle päin. Tuulilaudat jatkuvat seinän ulkopuolelle.
function paaty(s,f,w,y,h,d,vari,katto,lista,uloke=.34){
  const jyrkkyys=(h-y-.18)/w;
  const p=(x,z)=>pt(f,x,h-.18-Math.abs(x)*jyrkkyys,z);
  s.tri(p(-w,0),p(w,0),p(0,0),vari,f.z);
  const ylos=[0,.18,0];
  for(const e of [-1,1]){
    const x=e*(w+uloke),a=p(x,uloke),b=p(0,uloke),c=p(0,-d),v=p(x,-d);
    const n=unit(vec(f,e*jyrkkyys,1,0));
    s.quad(add(a,ylos),add(b,ylos),add(c,ylos),add(v,ylos),katto,n);
    s.quad(a,b,c,v,wall.dark,mul(n,-1));
    s.quad(a,v,add(v,ylos),add(a,ylos),wall.dark,mul(f.x,e));
    s.quad(a,b,add(b,ylos),add(a,ylos),lista,f.z);
    if(d>2*w)s.quad(c,v,add(v,ylos),add(c,ylos),lista,mul(f.z,-1));
  }
}

rakenna('puoti',({s,w,d,h,etu,taka,sivut,julkisivut,vanha,lahikuva,maali,lista,lasi,
  runko,ovi,nayte,laudat,kasvu})=>{
  const y=4,puna=maali(0xb33f31),kulta=0xe6ac44;
  runko(y,0xb33f31);
  paaty(s,etu,w,y,h,2*d+.34,puna,maali(0x455466),lista);
  s.tri(pt(taka,-w,y,0),pt(taka,w,y,0),pt(taka,0,h-.18,0),puna,taka.z);
  for(const f of [...sivut,...julkisivut]){
    const paassa=julkisivut.includes(f),l=paassa?w:d;
    for(const e of [-1,1])s.box(f,e*(l-.1),y/2+.18,.03,.25,y-.36,.12,lista);
    if(lahikuva)for(let i=-l+.49;i<l-.35;i+=.5){
      const k=y+(paassa?(h-y-.18)*(1-Math.abs(i)/l):0);
      s.box(f,i,(k+.37)/2,0,.046,k-.37,.048,tint(puna,wall.dark,.34));
    }
    s.box(f,0,3.51,.04,2*l,.19,.16,lista);
  }
  // Pyöreä ullakonikkuna.
  for(const f of julkisivut){
    const p=(a,r,z)=>pt(f,r*cos(a),4.88+r*sin(a),z);
    for(const [r,z,c] of [[.73,.045,lista],[.55,.064,lasi]]){
      for(let i=0;i<16;i++)s.tri(p(0,0,z),p(i*PI/8,r,z),p((i+1)*PI/8,r,z),c,f.z);
    }
    s.box(f,0,4.88,.091,.08,1.13,.046,lista);
    s.box(f,0,4.88,.091,1.13,.08,.046,lista);
  }
  for(const x of [-2.34,2.34]){
    nayte(etu,x,1.91,2.13,1.99,lista,2,x>0);
    s.box(etu,x,2.44,.11,2.17,.11,.055,lista);
    windowOn(s,taka,x,2,1.42,1.68,0,lista);
  }
  for(const f of sivut)for(const x of [-3.18,0,3.18])windowOn(s,f,x,2,1.42,1.68,vanha&&x===0?2:0,lista);
  ovi(etu,0,kulta);
  ovi(taka,0,wall.wood);
  if(vanha){
    laudat(etu,-2.34,1.79,2.6,.37);
    laudat(etu,-2.34,2.24,2.6,-.22);
  }
  kasvu(etu,-3.2,.05,1.46,3.8,.77);
  kasvu(etu,-2.96,.16,2.63,1.56,.81);
  kasvu(etu,2.82,3.46,-.12,-1.66,.55);
  kasvu(sivut[1],3.92,.05,-1.75,3.12,.88);
});

// Vaakavuorattu pitkä puutalo, jossa kaksi satulakattoista kattolyhtyä.
rakenna('puutalo',({s,w,d,h,etu,taka,sivut,julkisivut,vanha,lahikuva,maali,lista,
  runko,ovi,kasvu})=>{
  const y=3.93,sini=0x77a6ba,katto=maali(0x894c42);
  runko(y,sini);
  gable(s,w,d,y,h-.2,katto,.4);
  for(const f of [...julkisivut,...sivut]){
    const pitka=julkisivut.includes(f),l=pitka?w:d;
    if(lahikuva)for(let i=.66;i<y;i+=.33){
      s.box(f,0,i,0,2*l,.035,.03,tint(maali(sini),wall.dark,.3));
    }
    for(const x of pitka?[-l+.12,-3.94,3.94,l-.12]:[-l+.12,l-.12])
      s.box(f,x,2,.025,.24,3.65,.114,lista);
    for(const x of pitka?[-6.14,-2.53,2.53,6.14]:[-2.13,2.13]){
      windowOn(s,f,x,2.05,1.48,1.91,vanha?(x>5?2:0):(f===etu&&x<0?1:0),lista);
      s.box(f,x,3.15,.09,2,.16,.28,lista);
      s.box(f,x,1.02,.08,1.89,.13,.22,lista);
    }
    if(pitka)ovi(f,0,0x4b6373,1.72,true);
    else windowOn(s,f,0,4.92,1.19,1.39,0,lista);
  }
  for(const x of [-4.36,4.36]){
    const f=shift(etu,x,0,-.56);
    if(vanha&&x>0){
      const a=turn(shift(f,0,4.36,0),0,-Math.atan((h-.2-y)/d));
      s.box(a,0,0,-1.05,2.74,.2,2.12,wall.tar);
      for(const u of [-1.12,.14,.99])s.box(a,u,.13,-.92,.17,.16,2.16,wall.wood);
    }else{
      s.box(f,0,4.77,-1.29,2.58,1.52,2.58,maali(sini));
      paaty(s,f,1.29,5.53,6.35,2.96,maali(sini),katto,lista,.18);
      windowOn(s,f,0,4.99,1.47,.94,0,lista);
    }
  }
  s.box(etu,0,2.87,.16,2.42,.2,.49,lista);
  s.tri(pt(etu,-1.2,2.97,.16),pt(etu,1.2,2.97,.16),pt(etu,0,3.5,.16),lista,etu.z);
  kasvu(etu,-6.89,.05,.91,3.52,.94);
  kasvu(etu,-7.25,.04,3.85,1.83,.99);
  kasvu(etu,2.36,.06,-1.55,2.27,.68);
  kasvu(sivut[1],2.7,.05,-1.27,3.79,.82);
});
