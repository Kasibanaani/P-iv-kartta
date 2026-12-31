// Kivinavetta, puinen heinäparvi ja harjan kaksi ilmanvaihtohormia.
function navetta(sheet,tuleva){
  const s=sheet(),kauas=sheet===plainSheet;
  const [leveys,syvyys,korkeus]=Maa.sizes['maatilat/navetta'];
  const w=leveys-.18,d=syvyys-.18,parvi=3.35,räystäs=5.35,harja=7.95;
  const hiili=0x373249,tuhka=0x66546a,tiili=0xa94b35;
  const rappaus=tuleva?tint(wall.white,tuhka,.38):wall.white;
  const lauta=tuleva?tint(tiili,hiili,.55):wall.base;
  const lista=tuleva?tint(wall.white,tuhka,.48):wall.white;
  const ovi=tuleva?hiili:tint(wall.red,wall.dark,.36);

  // Sokkelin yläpinta on 45 cm maan yllä. Ikkunat ja ovet jäävät sokkelin reunaan.
  s.box(at0,0,-.8,-.07,2*leveys,2.5,2*syvyys-.14,tuleva?tuhka:wall.stone2);
  s.box(at0,0,(parvi+.45)/2,0,2*w,parvi-.45,2*d,rappaus);
  s.box(at0,0,(parvi+räystäs)/2,0,2*w,räystäs-parvi,2*d,lauta);

  function pinta(f,x,y,z,a,b,c){
    const p=(u,v)=>pt(f,x+u*a/2,y+v*b/2,z);
    s.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,f.z);
  }
  function pariovi(f,x,y,a,b){
    pinta(f,x,y,.065,a+.32,b+.26,lista);
    pinta(f,x,y,.08,a,b,ovi);
    if(kauas)return;
    for(const e of [-1,1]){
      const u=x+e*a/4;
      s.box(f,u,y,.09,a/2-.06,b,.07,tuleva?tint(hiili,tuhka,.32):wall.red);
      for(const k of [-1,1])pinta(f,u+e*a*.12,y+k*b*.34,.14,a*.27,.10,wall.dark);
      const vinotuki=turn(shift(f,u,y,.15),0,0,e*atan2(.68*b,.42*a));
      s.box(vinotuki,0,0,0,hypot(.68*b,.42*a),.15,.05,tuleva?tuhka:ovi);
    }
  }
  for(const k of [0,1,2,3]){
    const f=face(k,w,d),r=k%2?d:w;
    const ikkunat=k%2?[-2.65,0,2.65]:k===0?[-7.65,-4.75,-1.85,1.05,7.65]:[-7.65,-4.6,-1.55,1.55,4.6,7.65];
    for(const x of ikkunat){
      if(tuleva)pinta(f,x,1.95,.07,1.53,1.16,hiili);
      else windowOn(s,f,x,1.95,1.42,1.02,k===0&&x===-7.65?2:0,wall.red);
    }
    if(k%2)pariovi(f,0,4.69,2.34,2.22);
    if(!k)pariovi(f,4.35,1.59,3.54,3.07);
    if(kauas)continue;
    s.box(f,0,parvi,.025,r*2,.16,.12,tuleva?hiili:wall.roof);
    s.box(f,r-.04,4.35,-.04,.28,2,.28,lista);
    for(let i=1;i<r*2/.69;i++){
      const x=-r+i*.69;
      if(x>r-.24||k%2&&abs(x)<1.4)continue;
      pinta(f,x,4.35,.02,.06,1.86,tuleva?hiili:ovi);
    }
    if(tuleva){
      // Lohkeillut kalkkirappaus paljastaa tiilen. Aukot ovat yhä ummessa.
      const reuna=[[-1,1.49],[-.83,.77],[-.52,1.02],[-.39,.6],[.26,.63],[.42,1.03],[.61,.82],[.8,1.29],[1,1.86]];
      const p=(x,y)=>pt(f,x*r,y,.025);
      for(let i=1;i<reuna.length;i++){
        const [u,a]=reuna[i-1],[v,b]=reuna[i];
        s.quad(p(u,.45),p(v,.45),p(v,b),p(u,a),tiili,f.z);
      }
      for(const x of ikkunat)pinta(f,x,1.31,.09,1.72,.13,tuhka);
    }
  }

  if(!tuleva)gable(s,w,d,räystäs,harja,wall.roof,.56);
  else{
    // Harja on painunut parven päälle keskeltä. Molemmat lappeet peittävät
    // rakennuksen myös kaukaa. Kattotuolien katkenneet päät jäävät näkyviin.
    const reuna=w+.56,profiili=[[-reuna,harja],[-3.4,harja],[-2,6.12],[1.8,5.58],[5.3,6.38],[6.4,harja],[reuna,harja]];
    for(const e of [-1,1]){
      s.tri([e*w,räystäs,-d],[e*w,räystäs,d],[e*w,harja,0],lauta,[e,0,0]);
      const z=e*(d+.56);
      s.quad([-reuna,4.84,z],[reuna,4.84,z],[reuna,5.04,z],[-reuna,5.04,z],hiili,[0,0,e]);
      for(let i=1;i<profiili.length;i++){
        const [x,a]=profiili[i-1],[u,b]=profiili[i],c=i===1||i===profiili.length-1?tuhka:hiili;
        const p=[x,5.04,z],q=[u,5.04,z],v=[u,b,0],t=[x,a,0];
        s.tri(p,q,v,c,unit(mul(cross(sub(q,p),sub(v,p)),e)));
        s.tri(p,v,t,c,unit(mul(cross(sub(v,p),sub(t,p)),e)));
      }
      for(const x of [-2.7,.4,4.5]){
        const p=[x,5.14,e*d],q=[x,x===.4?6.76:7.85,e*(x===.4?1.8:.35)],pituus=hypot(...sub(q,p));
        s.box(bone(p,q,X),0,pituus/2,0,.24,pituus,.24,tuhka);
      }
    }
  }
  for(const x of tuleva?[-5.45]:[-5.45,5.45]){
    s.box(at0,x,8.35,0,1.14,2.14,1.14,tuleva?hiili:wall.red);
    s.box(at0,x,korkeus-.15,0,1.64,.30,1.56,wall.roof);
    if(!kauas)for(const y of [8.78,9.06])s.box(at0,x,y,0,1.19,.16,1.19,wall.dark);
  }
  return [model(s,1)];
}
mallit.navetta={nyky:sheet=>navetta(sheet,false),tuleva:sheet=>navetta(sheet,true)};
