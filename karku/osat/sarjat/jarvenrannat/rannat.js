// Yksi puskuri mallia ja tarkkuutta kohti. Kumpikin aika käyttää samaa
// runkoa. Listat, helat ja kasvusto syntyvät vasta lähietäisyydellä.
const noki=0x373249,tuhka=0x66546a,kupari=0x427674,sammal=0x557042;
function rakenna(id,tee){
  function malli(levy,aika){
    const [hw,hd,h]=Maa.sarjat['jarvenrannat/'+id][aika].mitat;
    const s=levy(),w=hw-.205,d=hd-.205,vanha=aika==='tuleva',lahi=levy!==plainSheet;
    const f=[0,1,2,3].map(k=>face(k,w,d));
    const sade=(c,t=.5)=>vanha?tint(c,tuhka,t):c;
    function seina(y,c,ala=.25){
      s.box(at0,0,(ala-1.6)/2,0,2*w,ala+1.6,2*d,wall.stone2);
      s.box(at0,0,(y+ala)/2,0,2*w,y-ala,2*d,c);
    }
    function ovi(b,x,c,r=1.06,lista=sade(wall.white),ala=.22){
      const y=ala+1.01;
      pala(s,b,x,y,r,2.02,.086,c);
      if(!lahi)return;
      s.box(b,x,y,.022,r+.21,2.21,.105,lista);
      s.box(b,x+r*.34,y,.124,.08,.31,.065,noki);
      s.box(b,x,ala/2,.084,r+.3,ala,.23,wall.stone);
    }
    tee({s,lahi,w,d,h,f,vanha,sade,seina,ovi});
    return [model(s,1)];
  }
  mallit[id]={nyky:levy=>malli(levy,'nyky'),tuleva:levy=>malli(levy,'tuleva')};
}

function pala(s,b,x,y,w,h,z,c){
  const p=(u,v)=>pt(b,x+u*w/2,y+v*h/2,z);
  s.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,b.z);
}

// Neli- tai aumakatto. Kapea yläpinta jää lyhdyn alle tai suljetaan pellillä.
function lape(s,b,w,d,y,r,t,h,c,reuna){
  const kulmat=(x,a,z)=>[[-x,z],[x,z],[x,-z],[-x,-z]].map(([u,v])=>pt(b,u,a,v));
  const ala=kulmat(w,y-.15,d),rae=kulmat(w,y,d),yla=kulmat(r,h,t);
  for(let k=0;k<4;k++){
    const j=(k+1)%4;
    s.quad(ala[k],ala[j],rae[j],rae[k],reuna);
    s.quad(rae[k],rae[j],yla[j],yla[k],c);
  }
  s.quad(...yla,c);s.quad(...ala,wall.dark,mul(b.y,-1));
}

// Poikittainen harja, tarvittaessa sivuun painunut. Vierekkäiset
// pukukopit jakavat jiirin, joten suljetaan vain uloimmat räystäät.
function paatykatto(s,x,w,d,y,h,siirto,ylitys,otsa,paksuus,lauta,pelti,lista,reuna){
  const harja=x+siirto,r=w+ylitys,t=d+otsa,up=p=>add(p,[0,paksuus,0]);
  for(const e of [-1,1]){
    s.tri([x-w,y,e*d],[x+w,y,e*d],[harja,h-paksuus,e*d],lauta,[0,0,e]);
    const j=(h-paksuus-y)/(w-e*siirto);
    const a=[x+e*r,y-j*ylitys,t],b=[a[0],a[1],-t],c=[harja,h-paksuus,-t],u=[harja,h-paksuus,t];
    const n=unit([e*j,1,0]);
    s.quad(up(a),up(b),up(c),up(u),pelti,n);
    s.quad(a,b,c,u,wall.dark,mul(n,-1));
    if(reuna===undefined||e===reuna)s.quad(a,b,up(b),up(a),reuna===undefined?wall.dark:lista,[e,0,0]);
    for(const [v,p] of [[a,u],[b,c]])s.quad(v,p,up(p),up(v),lista,[0,0,sign(v[2])]);
  }
}

// Villiviinin sormet seuraavat seinää. Kuusi teräväkärkistä lehteä
// peittää aina yhden varren. Sijainti on sama jokaisella latauksella.
function viini(s,b,x,h,suunta=1){
  for(let j=0;j<3;j++){
    const paikka=t=>pt(b,x+suunta*((j-1)*.39*t+.14*sin(t*7+j)),t*h*(1-j*.21),.165+j*.011);
    for(let i=0;i<6;i++){
      const juuri=paikka(i/6),p=paikka((i+1)/6),e=i%2?-1:1,r=.32-i*.025;
      s.quad(juuri,add(juuri,mul(b.x,.04)),add(p,mul(b.x,.04)),p,0x40533d,b.z);
      for(const a of [-1,1]){
        const v=add(p,vec(b,r*e*.52,r*(.19+a*.63),.006));
        s.tri(p,v,add(p,vec(b,r*e,r*.44,0)),a>0?0x8da449:sammal,b.z);
      }
    }
  }
}

// Keltainen lautaverhoilu ja valkoiset nurkat. Katon pieni valolyhty
// on painunut auman sisään ja pelastusrengas kadonnut.
rakenna('uimahuone',({s,w,d,h,lahi,f,vanha,sade,seina,ovi})=>{
  const lista=sade(wall.white,.36),pelti=sade(kupari,.72);
  seina(3.08,sade(0xe3ae43,.48));
  lape(s,at0,w+.29,d+.29,3.18,.92,.8,4.19,pelti,lista);
  if(!vanha){
    s.box(at0,0,4.52,0,1.76,.7,1.5,lista);
    for(let k=0;k<4;k++)windowOn(s,face(k,.88,.75),0,4.51,k%2?1.02:1.32,.36,0,lista);
    lape(s,at0,1.08,.95,4.94,.21,.15,h,pelti,lista);
  }else lape(s,at0,1.04,.91,4.23,.73,.52,h,noki,tuhka);
  ovi(f[0],0,pelti);
  for(let k=0;k<4;k++){
    const b=f[k],r=k%2?d:w;
    for(const a of [-1,1]){
      windowOn(s,b,a*(k%2?1:1.41),2.25,k%2?1.57:1.11,.69,vanha&&k===1&&a<0?2:0,lista);
      if(lahi)s.box(b,a*(r-.07),1.63,.02,.18,2.86,.1,lista);
    }
    if(lahi){
      s.box(b,0,1.71,.04,2*r,.12,.09,lista);
      for(let i=-5;i<=5;i++)s.box(b,i*r/6,.96,.02,.045,1.38,.057,sade(0xc78632));
    }
  }
  if(!lahi)return;
  for(let i=-1;i<=1;i++)pala(s,f[0],i*.24,1.84,.175,.51,.105,wall.glass);
  if(vanha){
    viini(s,f[0],-1.77,2.82);
    viini(s,f[1],.78,2.25,-1);
  }else{
    const p=i=>pt(f[0],1.42+.42*cos(i*TAU/16),1+.42*sin(i*TAU/16),.105);
    for(let i=0;i<16;i++)s.tube(p(i),p(i+1),.095,i%4<2?0xd5432c:lista,.095,6);
  }
});

// Harja ulottuu päätyovelta takaseinälle. Vanha kattopuu on kiertynyt sivuun.
rakenna('verkkoaitta',({s,lahi,w,d,h,f,vanha,sade,seina})=>{
  const lauta=sade(wall.red,.62),lista=sade(wall.board),pelti=sade(wall.roof);
  seina(3.14,lauta,.38);
  paatykatto(s,0,w,d,3.14,h,vanha?-.58:0,.34,.39,.17,lauta,pelti,lista);
  const b=f[0];
  pala(s,b,0,1.54,2.34,2.38,.08,wall.dark);
  pala(s,b,0,3.86,.82,.74,.05,noki);
  for(const k of [1,3])for(const x of [-1.7,1.7])windowOn(s,f[k],x,2.29,1.03,.48,vanha?2:0,lista);
  if(!lahi)return;
  for(let k=0;k<4;k++){
    const r=k%2?d:w;
    for(let i=1;i<r*4;i++)s.box(f[k],i*.5-r,1.61,.015,.048,2.45,.055,sade(0x952f26));
  }
  for(const e of [-1,1]){
    s.box(b,.57*e,1.55,.094,1.08,2.22,.05,sade(wall.wood,.72));
    s.box(turn(shift(b,.57*e,1.55,.134),0,0,e*1.07),0,0,0,2.04,.15,.06,lista);
    for(const y of [.59,2.52])s.box(b,.57*e,y,.133,1.08,.15,.07,lista);
  }
  s.box(b,0,1.57,.13,.065,2.31,.062,noki);
  for(const y of [3.63,3.87,4.11])s.box(b,0,y,.08,.91,.093,.086,lista);
  // Pyydyksen kohoja kuivumassa seinän koukuissa.
  const p=i=>pt(f[1],(i-4)*.53,1.14+.082*(i-4)**2,.114);
  for(let i=0;i<8;i++){
    s.tube(p(i),p(i+1),.031,wall.dark);
    if(!vanha||i<3)s.tube(add(p(i),[0,-.13,0]),add(p(i),[0,.13,0]),.086,i%2?lista:0xe87534);
  }
  if(vanha){viini(s,b,1.41,3.07,-1);viini(s,f[1],1.22,2.58)}
});

// Vaalea rapattu rantakahvila. Markiisi peittää vain tarjoiluikkunan yläreunan.
rakenna('rantakahvila',({s,w,d,h,lahi,f,vanha,sade,seina,ovi})=>{
  const rappaus=sade(wall.white,.34),raita=sade(0xcc4334,.58),kehys=sade(kupari);
  seina(3.49,rappaus);
  s.box(at0,0,3.61,0,2*w+.47,.32,2*d+.47,kehys);
  s.box(at0,0,h-.15,0,2*w-.39,.3,2*d-.39,sade(wall.metal));
  const b=f[0];
  ovi(b,-3.18,kehys,1.21,kehys);
  windowOn(s,b,-3.18,1.64,.68,.74,0,kehys);
  for(const x of [-.92,1.02,2.96])windowOn(s,b,x,1.92,1.87,1.54,vanha&&x<0?2:0,kehys);
  for(const e of [-1,1])windowOn(s,f[1],1.12*e,1.92,2.07,1.54,vanha?2:0,kehys);
  for(const x of [-2,2])windowOn(s,f[2],x,2.1,2.5,.8,0,kehys);
  if(!lahi)return;
  for(let k=0;k<4;k++){
    const r=k%2?d:w;
    for(const y of [.5,3.19])pala(s,f[k],0,y,r*2,.17,.016,kehys);
  }
  s.box(b,1.02,1.03,.092,6.16,.125,.218,kehys);
  const a=turn(shift(b,1.02,3.06,.04),0,.55);
  for(let i=-6;i<=6;i++){
    if(vanha&&(i===0||i===-1||i>3))continue;
    const t=vanha&&i<0?.22:.64,c=i%2?rappaus:raita;
    s.box(a,i*.48,0,t/2,.48,.082,t,c);
    s.box(a,i*.48,-.088,t,.48,.19,.073,c);
  }
  if(vanha){
    for(const [x,y,n] of [[-3.77,.74,3],[-3.9,.94,2],[-4.09,1.14,1],[3.44,.7,4],[3.77,.9,3]])
      for(let i=0;i<n;i++)pala(s,b,x+.35*i-.175*(n-1),y,.318,.173,.023,0xa94b35);
    viini(s,b,3.59,3.46,-1);viini(s,b,-1.86,2.84);viini(s,f[1],1.76,3.06,-1);
  }
});

// Tiilinen pumppuhuone. Toinen pää on ilmanvaihtotorni.
rakenna('pumppaamo',({s,w,d,h,lahi,f,vanha,sade,seina,ovi})=>{
  const tiili=sade(0xb25639,.37),teras=sade(0x56738c,.66),kivi=sade(wall.metal);
  seina(3.31,tiili,.46);
  s.box(at0,0,3.4,0,2*w+.34,.31,2*d+.34,wall.tar);
  const x=w-1.19;
  s.box(at0,x,(h+2.96)/2,0,2.38,h-3.46,d*2,tiili);
  s.box(at0,x,h-.16,0,2.74,.32,d*2+.38,noki);
  for(const k of [0,2]){
    const u=k?-x:x;
    windowOn(s,f[k],-u,2.51,2.26,.61,0,kivi);
    pala(s,f[k],u,h-1.23,1.59,1.17,.02,noki);
    if(lahi)for(let j=0;j<5;j++)s.box(f[k],u,h-.81-j*.218,.059,1.64,.105,.129,vanha?wall.wood:kivi);
  }
  // Kolme korkeaa ikkunaa päädyssä ja leveä teräsovi edessä.
  ovi(f[0],x,teras,1.67,kivi,.4);
  for(const u of [-1.36,0,1.36])windowOn(s,f[1],u,3.2,.84,2.48,vanha&&u===0?2:0,kivi);
  if(!lahi)return;
  s.box(f[0],x,1.41,.112,.068,2.02,.055,noki);
  for(let k=0;k<4;k++){
    const b=f[k],r=k%2?d:w;
    for(let j=0;j<6;j++){
      const u=(j%2?.48:-.45)*r;
      pala(s,b,u,.77+j*.43,.49,.166,.014,j%3?0x944430:wall.wood);
    }
  }
  const putki=vanha?0x974f34:teras;
  for(const u of [-2.53,-.61]){
    const p=y=>pt(f[0],u,y,.094);
    s.tube(p(-.09),p(1.45),.103,putki);
    s.tube(p(1.45),pt(f[0],u,1.45,-.13),.103,putki);
    for(const y of [.44,1.31])s.tube(p(y),p(y+.084),.11,kivi);
  }
  if(vanha){viini(s,f[0],.41,4.46);viini(s,f[1],-1.72,3.25,-1)}
});

// Kolme suljettua uimakoppia. Kunkin ovessa oma tuuletussäleikkö.
rakenna('pukukopit',({s,w,d,h,lahi,f,vanha,sade,seina,ovi})=>{
  const lista=sade(wall.white,.36),lauta=sade(0x76a9a4,.57),r=w/3;
  seina(2.65,lauta);
  for(const k of [-1,0,1]){
    const x=2*k*r,top=vanha&&k===1?h-.53:h;
    paatykatto(s,x,r,d,2.65,top,0,0,.24,.14,lauta,sade(0x3f6074),lista,k);
    const b=f[0];
    ovi(b,x,sade([0xf1bc50,0xe5794a,0x407b96][k+1],.64),1.21,lista);
    if(!lahi)continue;
    for(const e of [-1,1])s.box(b,x+e*(r-.055),1.46,.03,.11,2.4,.087,lista);
    for(let j=-1;j<=1;j++)pala(s,b,x,1.91+.103*j,.77,.052,.1,wall.dark);
    if(top===h)for(let j=0;j<3;j++)pala(s,b,x,2.56+.116*j,.93-.22*j,.072,.041,lista);
    if(vanha&&k===0)for(const a of [-1,1])s.box(turn(shift(b,x,1.25,.121),0,0,a*.82),0,0,0,2,.19,.07,wall.wood);
  }
  if(lahi&&vanha){viini(s,f[0],-1.47,2.93);viini(s,f[0],2.62,2.05,-1);viini(s,f[3],0,2.18)}
});

// Kumollaan oleva limisaumavene. Poikkileikkaukset kapenevat kohti
// keulaa ja päättyvät peräpeiliin. Yhtenäinen köli pysyy myös kaukana.
rakenna('soutuvene',({s,lahi,h,vanha,sade})=>{
  const kylki=sade(0x508695,.68),reuna=sade(wall.white),puu=sade(wall.board);
  const kaaret=[[-2.406,.47,.16],[-1.7,.75,.04],[-.62,.87,0],[.58,.84,0],[1.48,.64,.04],[2.19,.26,.13],[2.406,0,.17]];
  for(const e of [-1,1]){
    const piste=(i,k)=>{
      const [x,r,v]=kaaret[i];
      const pohja=v-.06,korkeus=h-.074-v-pohja;
      return [x,pohja+korkeus*[0,.25,.54,.83,1][k],e*r*[1,1,.87,.61,0][k]];
    };
    for(let i=1;i<kaaret.length;i++){
      for(let k=0;k<4;k++){
        const a=piste(i-1,k),b=piste(i,k),c=piste(i,k+1),u=piste(i-1,k+1);
        const n=mul(unit(cross(sub(b,a),sub(u,a))),e);
        const vari=[reuna,kylki,kylki,puu][k];
        if(i===kaaret.length-1&&k===3)s.tri(a,b,u,vari,n);
        else s.quad(a,b,c,u,vari,n);
        if(lahi&&k===2)s.tube(a,b,.023,wall.dark);
        if(!vanha&&lahi&&k===3)s.tube(a,b,.031,reuna);
      }
      const a=piste(i-1,4),b=piste(i,4),q=(v,t)=>add(v,[0,t*.074,e*.044]);
      s.quad(q(a,0),q(b,0),q(b,1),q(a,1),wall.wood,[0,0,e]);
      if(e>0)s.quad(q(a,1),q(b,1),add(b,[0,.074,-.044]),add(a,[0,.074,-.044]),puu,Y);
    }
    for(let j=0;j<4;j++)s.tri([-2.406,.1,0],piste(0,j),piste(0,j+1),puu,[-1,0,0]);
  }
  if(!lahi)return;
  if(!vanha){
    // Toinen airo lepää pohjan päällä.
    const a=turn(basis([-.35,.842,.36]),0,0,-.016);
    s.box(a,.28,0,0,2.11,.085,.085,wall.board);
    s.box(a,-1.05,0,0,.65,.082,.24,wall.wood);
    s.box(a,-1.29,0,0,.092,.093,.244,wall.white);
  }else{
    // Kyljen kohdalta nousevia järviruokoja.
    for(const e of [-1,1])for(let i=0;i<13;i++){
      const x=1.04+i*.09,z=e*(.767+.07*cos(i)),a=[x,0,z],b=[x+.17*sin(i),.44+.28*cos(i*4),z];
      s.tri(a,add(a,[.082,.17,0]),b,i%2?sammal:0x97a449,[0,0,e]);
      if(i%3===0)s.tube(b,add(b,[0,.093,0]),.029,wall.wood);
    }
  }
});

// Sisäveden sektoriloisto. Punainen vyö ja lasihuone näkyvät kauas.
// Tulevassa valolaite on pimeä ja kuparikaton huippu taittunut.
rakenna('sektoriloisto',({s,lahi,w,d,h,f,vanha,sade,ovi})=>{
  const valkea=sade(wall.white,.4),vyo=sade(wall.red,.54),pelti=sade(kupari);
  s.box(at0,0,-.52,0,2.48,2.05,2.48,wall.stone);
  s.box(at0,0,1.62,0,2*w,2.24,2*d,valkea);
  s.box(at0,0,3.32,0,2*w,1.16,2*d,vyo);
  s.box(at0,0,4.23,0,2*w,.66,2*d,valkea);
  s.box(at0,0,4.69,0,2.56,.3,2.56,noki);
  ovi(f[0],0,pelti,.86,noki,.5);
  const n=lahi?12:8;
  const p=(i,y,r)=>[r*sin(i*TAU/n),y,r*cos(i*TAU/n)];
  for(let i=0;i<n;i++){
    const a=p(i,4.84,.94),b=p(i+1,4.84,.94),c=p(i+1,5.83,.94),u=p(i,5.83,.94);
    s.quad(a,b,c,u,!vanha&&cos((i+.5)*TAU/n)>.42?wall.lit:wall.glass);
    if(lahi)s.tube(a,u,.049,noki);
    s.tri(p(i,5.89,1.16),p(i+1,5.89,1.16),[0,h,0],pelti);
  }
  s.tube([0,5.76,0],[0,5.89,0],1.16,noki,1.16,n);
  if(!lahi)return;
  for(const b of f){
    windowOn(s,b,0,3.32,.31,.55,0,noki);
    s.box(b,0,4.44,.04,2*w,.11,.112,wall.stone2);
  }
  if(vanha){
    viini(s,f[0],-.5,3.91);viini(s,f[1],.25,4.48,-1);
    for(const y of [5.09,5.48])s.box(turn(basis([0,y,.94]),0,0,.22),0,0,0,1.27,.148,.087,wall.wood);
  }
});
