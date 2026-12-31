// Kolmen liikkeen betonitalo. Värillinen otsalauta ja oma ovi kullekin.
rakenna('liikerivi',({s,w,d,h,etu,taka,sivut,vanha,lahikuva,maali,lista,runko,
  ruutu,ovi,nayte,laudat,kasvu})=>{
  const y=4.03,leveys=2*w/3,harmaa=maali(0x676577);
  runko(y,0xaaa7a1);
  s.box(at0,0,y-.06,0,2*w+.14,.13,2*d+.14,wall.tar);
  for(const [i,c] of [[-1,0x307f82],[0,0xd69c37],[1,0xb45037]]){
    const x=leveys*i,vari=maali(c);
    nayte(etu,x-.81,1.7,4.12,2.29,harmaa,3,i===0);
    ovi(etu,x+2.21,c);
    if(vanha&&i<0){
      ruutu(etu,x,3.48,5.88,.83,wall.dark);
      for(const u of [-2.65,-1.4,.33,2.34])s.box(etu,x+u,3.46,.14,.16,.97,.24,wall.roof2);
      s.box(turn(shift(etu,x,3.28,.29),0,0,-.11),0,0,0,5.92,.35,.14,vari);
      laudat(etu,x-.81,1.47,4.32,.24);
    }else{
      s.box(etu,x,3.48,.14,leveys-.12,.97,.41,vari);
      ruutu(etu,x,3.48,leveys-.12,.97,vari,.352);
      s.box(etu,x,3.8,.37,leveys-.34,.12,.06,lista);
    }
    for(const f of [etu,taka])s.box(f,x-leveys/2+.09,1.97,.055,.18,3.93,.19,lista);
    if(i===0)ovi(taka,x,0x747985);
    else nayte(taka,x,2.73,3.32,.74,harmaa,3);
  }
  for(const f of sivut){
    s.box(f,0,3.54,.033,2*d,.88,.14,harmaa);
    if(lahikuva)for(const x of [-2.8,0,2.8])s.box(f,x,1.67,.005,.058,2.98,.04,wall.stone2);
    nayte(f,0,2.47,4.53,.81,harmaa,3);
  }
  // Matala konehuone katon takalaidalla.
  s.box(at0,2.7,h-.6,-1.71,4.5,1.2,2.56,harmaa);
  kasvu(etu,-8.52,.1,1.42,3.62,.92);
  kasvu(etu,-7.74,.06,3.66,1.63,1.09);
  kasvu(etu,.66,.03,-1.71,2.77,.69);
  kasvu(etu,7.38,3.77,-.71,-2.15,.81);
  kasvu(sivut[1],2.35,.03,-2.55,3.82,1);
});

// Vihreä puukioski. Umpinainen myyntiluukku ja kahden kerroksen peltikate.
rakenna('kioski',({s,w,d,h,etu,taka,sivut,julkisivut,vanha,lahikuva,maali,lista,
  runko,ovi,nayte,kasvu})=>{
  const vihrea=0x3c8267,tumma=maali(0x305354);
  runko(2.97,vihrea);
  for(const f of [...sivut,...julkisivut]){
    const l=sivut.includes(f)?d:w;
    for(const x of [-l+.1,l-.1])s.box(f,x,1.63,.048,.23,2.65,.15,lista);
    if(f===taka){ovi(taka,0,0x305354);continue}
    if(lahikuva)for(let x=-l+.44;x<l-.3;x+=.33)s.box(f,x,.77,.02,.083,.83,.049,tumma);
    if(vanha&&f===etu){
      s.box(f,0,1.93,.072,3.94,1.51,.16,lista);
      const luukku=turn(shift(f,0,1.88,.171),0,0,-.048);
      s.box(luukku,0,0,0,3.78,1.3,.09,wall.stone2);
      for(let i=-3;i<=3;i++)s.box(luukku,0,i*.18,.05,3.8,.055,.044,wall.metal);
    }else nayte(f,0,1.96,2*l-1,1.33,lista,3,f===etu);
    s.box(f,0,1.22,.19,2*l-.67,.145,.56,tumma);
  }
  s.box(at0,0,2.92,0,2*w+.67,.31,2*d+.67,lista);
  auma(s,w+.46,d+.46,3.18,3.99,0,tumma);
  if(!vanha){
    s.box(at0,0,3.97,0,1.44,.53,1.24,lista);
    for(const f of [0,1,2,3])s.box(face(f,.72,.62),0,4.06,.008,.94,.16,.06,tumma);
    auma(s,1.04,.94,4.3,h,0,tumma);
  }else s.box(at0,0,h-.18,0,1.44,.36,1.24,wall.roof2);
  const ulkopinta=shift(etu,0,0,.09);
  kasvu(ulkopinta,-1.62,.09,.58,2.71,.61);
  kasvu(etu,-1.46,.19,1.88,.81,.69);
  kasvu(ulkopinta,1.68,2.88,-.64,-1.37,.41);
  kasvu(sivut[1],1.25,.04,-1.26,2.65,.63);
});

// Pienen taajaman elokuvateatteri. Porrastettu pääty, kolme ovea ja
// tekstittömät, kahdesta väripinnasta kootut julisteet lasin takana.
rakenna('elokuvateatteri',({s,w,d,h,etu,taka,sivut,vanha,maali,lista,runko,
  ruutu,ovi,nayte,laudat,kasvu})=>{
  const roosa=0xcd7969,kulta=maali(0xeab04a),tumma=maali(0x773941);
  runko(6.43,roosa);
  s.box(at0,0,6.39,0,2*w+.23,.24,2*d+.23,wall.roof);
  for(const [l,y] of [[8.15,7.11],[5.06,h]]){
    s.box(etu,0,(6.3+y)/2,-.49,l,y-6.3,1.17,maali(roosa));
    s.box(etu,0,y-.1,-.49,l+.2,.2,1.37,lista);
  }
  for(const e of [-1,1]){
    for(const i of [0,1])s.box(etu,e*(3.89-.4*i),3.58,.11,.28,6.57,.19,lista);
    for(const y of [4.49,4.92,5.35])s.box(etu,e*2.74,y,.11,2.44,.19,.16,kulta);
    const x=e*4.53;
    s.box(etu,x,1.85,.05,1.36,2.09,.12,tumma);
    ruutu(etu,x,1.85,1.11,1.82,vanha?wall.stone2:kulta,.126);
    if(!vanha){
      const p=(u,y)=>pt(etu,x+u,y,.14);
      s.tri(p(-.55,1),p(.55,1),p(e*.17,2.34),tumma,etu.z);
    }
  }
  for(const i of [-2,-1,0,1,2]){
    const y=h-.28-Math.abs(i)*.55-(vanha&&i<0?1.32:0);
    s.box(etu,.63*i,(y+3.38)/2,.13,.39,y-3.38,.28,i===0?kulta:lista);
  }
  for(const x of [-1.84,0,1.84])ovi(etu,x,0x773941,1.42);
  s.box(etu,0,3.32,.26,6.58,.86,.76,tumma);
  ruutu(etu,0,3.32,6.37,.49,vanha?wall.stone:lista,.65);
  for(const y of [3,3.64])s.box(etu,0,y,.67,6.7,.085,.089,kulta);
  for(const f of sivut){
    for(const x of [-4.3,0,4.3])s.box(f,x,3.33,.047,.48,6.03,.14,tumma);
    for(const x of [-2.18,2.18])nayte(f,x,4.93,2.61,1.35,lista,3);
  }
  ovi(taka,0,0x773941,1.84,true);
  if(vanha){
    laudat(etu,1.84,1.94,1.91,-.43);
    laudat(etu,1.84,1.26,1.88,.09);
  }
  kasvu(etu,-3.47,.07,1.12,5.57,1.02);
  kasvu(etu,-3.3,.06,-1.06,2.67,.74);
  kasvu(etu,3.82,.05,-.87,2.76,.91);
  kasvu(shift(etu,0,0,.12),1.79,h-.45,-.82,-2.33,.47);
  kasvu(sivut[1],4.89,.06,-2.85,5.71,1.16);
});
