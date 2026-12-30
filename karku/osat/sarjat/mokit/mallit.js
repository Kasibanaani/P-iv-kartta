// Sama umpinainen hirsimökki molemmissa ajoissa. Harja kulkee pitkän seinän suuntaan.
function mokki(aika,tee){
  const [leveys,syvyys,korkeus]=Maa.sarjat['mokit/kesamokki'][aika].mitat;
  const s=tee(),kauko=tee===plainSheet,tuhka=aika==='tuleva';
  const w=leveys-.17,d=syvyys-.17,y=2.84,harja=4.02;
  const hiili=0x373249,noki=0x66546a,lista=tuhka?tint(wall.white,noki,.43):wall.white;
  const vihrea=tuhka?hiili:0x2f6a66,katto=tuhka?hiili:wall.roof;

  const hirsi=tuhka?tint(noki,wall.red,.38):wall.base;
  s.box(at0,0,-.8,0,2*w,2.24,2*d,tuhka?noki:wall.stone);
  s.box(at0,0,(y+.32)/2,0,2*w,y-.32,2*d,hirsi);
  gable(s,w,d,y,harja,katto,.48,.18);

  if(tuhka){
    // Myös päätykolmiot ovat nokeentuneet.
    for(const k of [1,3]){
      const f=face(k,w,d);
      s.tri(pt(f,-d,y,.01),pt(f,d,y,.01),pt(f,0,harja,.01),hirsi,f.z);
    }
    // Ikkunan yllä saumapelti on taittunut irti. Alla säilyy umpinainen katto.
    const reuna=(x,z)=>[x,harja+.26-z*(harja-y)/d,z];
    const a=reuna(-3.35,1.22),b=reuna(-1.26,1.22),c=reuna(-1.26,2.85);
    const kulma=[-3.32,3.54,3.03],ruoste=tint(noki,wall.red,.55);
    s.tri(a,c,b,noki);
    s.tri(a,kulma,c,ruoste);
    if(!kauko)for(const p of [a,c]){
      const palkki=bone(kulma,p,Y),l=hypot(...sub(p,kulma));
      s.box(palkki,0,l/2,0,.065,l,.065,hiili);
    }
  }

  // Tulevaisuudessa hattu on karissut. Pieni piippu säilyy siluetissa myös kaukaa.
  const piippu=basis([-1.69,0,-.38]),tiili=tuhka?0xa94b35:wall.red;
  if(kauko){
    for(const a of [0,PI/2]){
      const f=turn(piippu,a);
      s.quad(pt(f,-.34,3.5,0),pt(f,.34,3.5,0),pt(f,.34,korkeus,0),pt(f,-.34,korkeus,0),tiili,f.z);
    }
  }else{
    const h=korkeus-(tuhka?.23:.17);
    s.box(piippu,0,(h+3.4)/2,0,.68,h-3.4,.68,tiili);
    if(tuhka)s.box(piippu,-.12,h+.115,-.09,.44,.23,.5,tiili);
    else s.box(piippu,0,h+.085,0,.86,.17,.86,wall.stone2);
  }

  const etu=face(0,w,d);
  for(const k of [0,1,2,3]){
    const f=face(k,w,d),r=k%2?d:w;
    if(!kauko){
      // Vaakahirsien saumat ja vuorotellen pitkiksi jätetyt salvokset.
      for(let i=0;i<8;i++){
        const a=.32+i*.315;
        if(i)s.quad(pt(f,-r,a,.008),pt(f,r,a,.008),pt(f,r,a+.036,.008),pt(f,-r,a+.036,.008),
          tuhka?hiili:wall.shade,f.z);
        if((i+k)%2)for(const e of [-1,1])
          s.box(f,e*(r-.10),a+.157,.07,.23,.29,.20,tuhka?hiili:wall.wood);
      }
    }
    if(k)windowOn(s,f,0,1.63,k===2?1.54:1.04,1.05,0,lista);
  }
  windowOn(s,etu,-1.04,1.60,1.88,1.24,tuhka?2:1,lista);
  // Pieni lasiruutu ovessa ja vihreät luukut tuvan ikkunan molemmin puolin.
  const ovi=1.65;
  s.box(etu,ovi,1.38,.025,1.26,2.22,.12,lista);
  if(kauko){
    const p=(u,v)=>pt(etu,ovi+u,v,.1);
    s.quad(p(-.51,.3),p(.51,.3),p(.51,2.36),p(-.51,2.36),vihrea,etu.z);
  }else{
    s.box(etu,ovi,1.33,.092,1.02,2.06,.06,vihrea);
    s.box(etu,ovi,1.84,.13,.67,.56,.035,lista);
    s.box(etu,ovi,1.84,.15,.55,.44,.03,tuhka?hiili:wall.glass);
    s.box(etu,ovi-.31,1.22,.14,.23,.06,.06,wall.metal);
    s.box(etu,ovi,.20,.075,1.43,.25,.19,wall.stone2);
    for(const e of [-1,1]){
      const vino=tuhka&&e<0;
      const f=turn(shift(etu,-1.04+e*1.35,vino?1.21:1.60,.07),0,0,vino?-.32:0);
      s.box(f,0,0,0,.48,1.46,.11,vihrea);
      for(const q of [-.47,.47])s.box(f,0,q,.065,.51,.10,.045,tuhka?noki:wall.board);
    }
  }
  return [model(s,1)];
}
mallit.kesamokki={nyky:tee=>mokki('nyky',tee),tuleva:tee=>mokki('tuleva',tee)};
