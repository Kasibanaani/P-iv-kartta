// Liiketalo. Näyteikkunat katutasossa ja asuinkerros niiden päällä.
function kello(s,f,tumma,vaalea,lahella){
  const k=shift(f,0,4.98,0),n=lahella?24:12;
  if(lahella)s.tube(k.o,pt(k,0,0,.2),.78,tumma,.78,n);
  for(const [r,z,c] of [[.78,.2,tumma],[.64,.22,vaalea]]){
    const p=j=>pt(k,r*cos(j*TAU/n),r*sin(j*TAU/n),z);
    for(let i=0;i<n;i++)s.tri(pt(k,0,0,z),p(i),p(i+1),c,k.z);
  }
  for(let i=0;i<4;i++)s.box(turn(k,0,0,i*PI/2),0,.54,.25,.065,.13,.04,tumma);
  for(const [a,r] of [[.98,.34],[-1.04,.5]])s.box(turn(k,0,0,a),0,r/2,.29,.09,r,.06,tumma);
}

// Toisen pään pelti on revennyt. Välipohja sulkee koko talon.
function palanutKatto(s,w,d,y,harja,hiili){
  const pelti=tint(wall.roof,hiili,.55),reuna=.85,up=[0,.2,0];
  s.quad([-w,y+.01,-d],[w,y+.01,-d],[w,y+.01,d],[-w,y+.01,d],hiili,Y);
  for(const e of [-1,1]){
    const z=(d+.42)*e,r=(harja-y)/d,n=unit([0,1,e*r]);
    const a=[-w-.42,y-.42*r,z],b=[1.55,y-.42*r,z];
    const c=[reuna,harja,0],v=[-w-.42,harja,0];
    s.quad(add(a,up),add(b,up),add(c,up),add(v,up),pelti,n);
    s.quad(a,b,c,v,hiili,mul(n,-1));
    s.quad(a,b,add(b,up),add(a,up),hiili,[0,0,e]);
    s.quad(a,v,add(v,up),add(a,up),hiili,[-1,0,0]);
    s.quad(b,c,add(c,up),add(b,up),hiili,X);
    for(let i=1;i<5;i++){
      const p=mix(a,v,i/5),q=mix(b,c,i/5);
      s.box(basis(mix(p,q,.5),X,n,unit(cross(X,n))),0,.22,0,q[0]-p[0],.05,.10,hiili);
    }
    // Jäljellä olevat kattotuolit ja katkennut koski.
    for(const [x,h,t] of [[2.3,1.66,1],[4.28,1.28,1],[6.26,1.45,e>0?.36:.7]]){
      const alku=[x,y,e*d],loppu=mix(alku,[x,y+h,0],t),pituus=hypot(d,h)*t;
      s.box(bone(alku,loppu,X),0,pituus/2,0,.22,pituus,.25,hiili);
    }
  }
  s.box(turn(basis([2.62,harja-.17,0]),0,0,-.12),0,0,0,3.54,.21,.23,hiili);
  s.tri([-w,y,-d],[-w,y,d],[-w,harja,0],wall.base,[-1,0,0]);
  s.tri([reuna,y,-d],[reuna,y,d],[reuna,harja,0],hiili,X);
}

function liiketalo(sheet,tuhka){
  const s=sheet(),lahella=sheet!==plainSheet;
  const [leveys,syvyys,h]=Maa.sizes['keskusta/liiketalo'];
  const w=leveys-.14,d=syvyys-.16,y=6.5;
  const f=face(0,w,d),b=face(2,w,d);
  const hiili=0x373249,vaalea=tuhka?tint(wall.white,wall.stone2,.42):wall.white;
  const maali=tuhka?tint(0xd8b36a,hiili,.55):0xd8b36a;
  const karmi=tuhka?hiili:0x2f5a68,lasi=tuhka?tint(hiili,wall.dark,.6):wall.glass;
  s.box(at0,0,-.8,0,leveys*2,2.1,syvyys*2,wall.stone2);
  s.box(at0,0,1.75,0,w*2,3,d*2,vaalea);
  s.box(at0,0,(3.25+y)/2,0,w*2,y-3.25,d*2,maali);
  s.box(at0,0,3.32,0,2*w+.2,.19,2*d+.2,wall.stone);
  if(tuhka)palanutKatto(s,w,d,y,h-.2,hiili);
  else gable(s,w,d,y,h-.2,wall.roof,.42,.2);
  for(const k of [1,3]){
    const e=face(k,w,d);
    for(const x of [-2,2]){
      windowOn(s,e,x,4.98,1.44,1.46,0,vaalea);
      windowOn(s,e,x,1.95,1.44,1.1,0,karmi);
    }
    for(const x of [-d+.22,d-.22])s.box(e,x,y/2,.07,.12,y,.12,wall.stone2);
  }
  for(const x of [-5.24,-2.36,2.36,5.24]){
    const tila=tuhka?(x>4?2:0):(x===-2.36?1:0);
    windowOn(s,f,x,4.98,1.95,1.46,tila,vaalea);
    windowOn(s,b,x,4.98,1.95,1.46,0,vaalea);
    windowOn(s,b,x,1.96,1.65,1.27,0,karmi);
  }
  s.box(b,0,1.37,.06,1.4,2.3,.14,karmi);
  kello(s,f,karmi,vaalea,lahella);

  // Näyteikkunoiden yhtenäinen yläruutu ja erilliset pellitetyt ikkunalaudat.
  for(const x of [-3.88,3.88]){
    const p=(u,v,z=.095)=>pt(f,x+u,v,z);
    s.box(f,x,1.74,.03,5.36,2.54,.1,karmi);
    s.quad(p(-2.56,.6),p(2.56,.6),p(2.56,2.89),p(-2.56,2.89),lasi,f.z);
    if(!tuhka){
      const heijastus=tint(wall.glass,wall.metal,.48);
      s.quad(p(-2.56,2.38,.10),p(2.56,2.38,.10),p(2.56,2.89,.10),p(-2.56,2.89,.10),x>0?wall.lit:heijastus,f.z);
      s.quad(p(-2,.6,.10),p(-1.28,.6,.10),p(.05,2.38,.10),p(-.67,2.38,.10),heijastus,f.z);
    }
    s.box(f,x,2.38,.13,5.16,.09,.05,karmi);
    s.box(f,x,.49,.11,5.52,.13,.2,wall.stone2);
    for(const u of [-.86,.86])s.box(f,x+u,1.49,.13,.11,1.78,.05,karmi);
    if(tuhka&&x>0){
      for(const [v,a] of [[.97,.09],[1.68,-.18],[2.24,-.1]])
        s.box(turn(shift(f,x,v,.19),0,0,a),0,0,0,5.45,.29,.06,wall.board);
    }else{
      const markiisi=turn(shift(f,x,3.09,.45),0,-.47);
      s.box(markiisi,0,0,0,5.6,.12,1.1,karmi);
      s.box(markiisi,0,-.1,.54,5.6,.18,.09,karmi);
      s.box(markiisi,0,-.13,.6,5.6,.045,.02,vaalea);
    }
  }
  // Lasipariovi, potkupellit ja vetimet.
  s.box(f,0,1.6,.04,1.98,2.83,.12,karmi);
  for(const x of [-.44,.44]){
    s.box(f,x,1.49,.12,.76,1.72,.05,lasi);
    s.box(f,x,.44,.12,.76,.27,.05,wall.stone);
    s.box(f,x*.31,1.29,.17,.065,.55,.09,vaalea);
  }
  s.box(f,0,2.72,.12,1.72,.34,.05,tuhka?lasi:wall.lit);
  s.box(f,0,.13,.02,2.23,.26,.45,wall.stone);
  return [model(s,1)];
}
mallit.liiketalo={nyky:sheet=>liiketalo(sheet,false),tuleva:sheet=>liiketalo(sheet,true)};
