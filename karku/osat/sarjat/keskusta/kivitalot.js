// Kolmikerroksinen rapattu kulmatalo. Porrashuoneen lasitiilet ja
// nurkan yli jatkuva vaakasuora ikkunanauha.
rakenna('kulmatalo',({s,w,d,h,etu,taka,sivut,julkisivut,vanha,lahikuva,maali,
  lista,runko,ruutu,ovi,nayte,laudat,kasvu})=>{
  const y=9.16,kehys=maali(0x276570),lasitiili=maali(0x70b1b2);
  runko(y,0xfff3d4);
  s.box(at0,0,9.19,0,2*w+.28,.2,2*d+.28,kehys);
  s.box(at0,0,9.29,0,2*w,.1,2*d,wall.roof);
  // Porrashuone nousee kattolinjan yläpuolelle.
  s.box(etu,4.32,(h-.02)/2,-1.56,2.48,h-.02,3.36,lista);
  s.box(etu,4.32,h-.135,-1.53,2.76,.27,3.6,kehys);
  ruutu(etu,4.32,5.97,1.68,5.95,lasitiili,.14);
  if(lahikuva){
    for(let i=1;i<4;i++)s.box(etu,3.48+.42*i,5.97,.166,.05,5.95,.032,lista);
    for(let i=0;i<15;i++)s.box(etu,4.32,3+i*.42,.166,1.68,.05,.032,lista);
  }
  for(const f of [...julkisivut,...sivut]){
    const a=f===etu?-w:-d+.82,b=f===etu?2.52:f===sivut[1]?d:d-.82;
    const n=f===etu?6:5;
    for(const k of [4.68,7.51]){
      nayte(f,(a+b)/2,k,b-a,1.36,kehys,n);
      for(let i=0;i<n;i++)if((i+(k>5?1:0))%3===0){
        const l=(b-a)/n;
        ruutu(f,a+(i+.5)*l,k,l-.08,1.36,vanha?wall.tar:wall.metal,.099);
      }
      if(f===etu)windowOn(s,f,6.51,k,.91,1.4,0,kehys);
    }
  }
  for(const x of [-5.32,.38])nayte(etu,x,1.76,4.05,2.23,kehys,3);
  nayte(etu,6.47,1.76,1.31,2.23,kehys,1);
  ovi(etu,-2.47,0x346576);
  ovi(shift(etu,4.32,0,.12),0,0x346576,1.8,true);
  ovi(taka,0,0x346576);
  for(const f of sivut)nayte(f,2,1.83,4.7,2.06,kehys,3);
  if(vanha){
    for(let i=0;i<7;i++){
      const l=1.8-i*.22;
      ruutu(etu,-w+l/2,5.59+i*.165,l,.155,i%2?wall.wood:wall.roof2,.025);
    }
    laudat(etu,.38,1.82,4.35,-.18);
    laudat(etu,.38,1.19,4.35,-.13);
  }
  kasvu(etu,-5.94,.07,2.44,6.52,1.26);
  kasvu(etu,-5.13,.14,3.85,2.68,1.12);
  kasvu(etu,1.43,9.09,.87,-4.46,.81);
  kasvu(etu,1.04,9.09,-2.33,-1.71,.91);
  kasvu(sivut[1],3.6,.08,-2.26,5.37,1.08);
});

// Korkeat holvi-ikkunat, tiilipilasterit ja loiva, patinoitunut aumakatto.
rakenna('tiilikonttori',({s,w,d,h,etu,taka,sivut,julkisivut,vanha,lahikuva,
  maali,lista,lasi,runko,ruutu,ovi,kasvu})=>{
  const y=5.26,tiili=0xb9593e,koriste=maali(0xd0895f),pelti=maali(0x426965);
  runko(y,tiili);
  s.box(at0,0,.62,0,2*w+.1,.56,2*d+.1,wall.stone);
  auma(s,w+.31,d+.31,y,h,2.42,pelti);
  function holvi(f,x,oviAlla=false){
    const k=3.34,r=.88,rikki=vanha&&x<0;
    const p=(i,l,z)=>pt(f,x+l*cos(PI*i/10),k+l*sin(PI*i/10),z);
    const lasiVari=vanha?lasi:x===0?wall.lit:wall.glass;
    ruutu(f,x,2.22,1.76,2.26,lasiVari);
    for(let i=0;i<10;i++){
      s.tri(pt(f,x,k,.085),p(i,r,.085),p(i+1,r,.085),lasiVari,f.z);
      if(!rikki||i<4||i>7)s.quad(p(i,r,.1),p(i+1,r,.1),p(i+1,1.12,.1),p(i,1.12,.1),
        i===4||i===5?lista:i%2?koriste:maali(0xc9774b),f.z);
    }
    s.box(f,x,k,.11,1.82,.1,.08,lista);
    if(!rikki)for(const i of [-1,0,1])
      s.box(turn(shift(f,x,k,.116),0,0,i*.82),0,.44,0,.066,.88,.04,lista);
    if(oviAlla)ovi(f,x,wall.wood,1.76,true);
    else{
      for(const u of [-.31,.31])s.box(f,x+u,2.22,.116,.075,2.25,.044,lista);
      s.box(f,x,1.06,.09,2.15,.18,.22,lista);
    }
  }
  for(const f of [...julkisivut,...sivut]){
    const pitka=julkisivut.includes(f),l=pitka?w:d;
    for(const x of pitka?[-4.94,-2.47,0,2.47,4.94]:[-2.86,0,2.86])holvi(f,x,pitka&&x===0);
    for(const e of [-1,1]){
      s.box(f,e*(l-.21),2.89,.045,.47,4.23,.14,koriste);
      if(lahikuva)for(let i=0;i<7;i++)
        s.box(f,e*(l-.23),1.2+.54*i,.097,.54,.15,.08,maali(tiili));
    }
    s.box(f,0,4.89,.06,2*l,.17,.2,koriste);
  }
  kasvu(etu,-3.65,.1,.26,4.96,.83);
  kasvu(etu,-3.66,.03,2.04,2.94,.86);
  kasvu(etu,5.41,4.92,-1.19,-2.81,.75);
  kasvu(etu,5.37,4.92,.55,-1.43,.56);
  kasvu(sivut[1],-1.84,.05,2.36,4.81,1.13);
});
