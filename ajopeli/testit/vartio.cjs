'use strict';
/* Vartioi tuntumaa: pyörän pitää ajaa ja lentää täsmälleen kuten Karkussa, kun säädöt ovat oletuksissa ja vauhdin palautus on pois.
   Taulukko on Karkun testistä (karku/testit/vartio.cjs, commit d4c9bcf) sellaisenaan. Lisäksi 14 valmiiksi ohjattua ajoa verrataan
   Karkusta mitattuihin ratoihin desimaalilleen (radat.cjs, karku-radat.json).
   Jos tämä kaatuu, tuntuma on muuttunut. Älä korjaa lukua, vaan muutos. Lukuja muutetaan vain, kun Emil on pyytänyt uutta tuntumaa ja kokeillut sitä. */
const assert=require('node:assert/strict'),{Maa,Ajo,quiet,sarja}=require('./lataa.cjs'),radat=require('./radat.cjs');
const {abs,hypot,atan2,PI,max,min,round,sign,sqrt}=Math,{wrap,clamp}=Maa,h=Ajo.step,deg=180/PI;
const uusi=(saadot={palautus:1})=>Ajo.fresh({liidin:true,saadot});
// [luku, sallittu poikkeama]
const hyvaksytty={
  '0–50 km/h, s':[1.133,0.02],
  '0–100 km/h, s':[2.533,0.05],
  '0–150 km/h, s':[7.767,0.2],
  'huippu, km/h':[177.646,4],
  'jarrutus 80–0, s':[1.508,0.03],
  'kallistus 0,25 s, °':[10.443,0.2],
  'kallistus enintään, °':[26.197,0.5],
  'säde satasessa, m':[30.711,0.6],
  'sladi asfaltilla, °':[12.656,0.3],
  'jarrusladi asfaltilla, °':[7.943,0.2],
  'sladi pellolla, °':[19.166,0.4],
  'jarrusladi pellolla, °':[20.613,0.4],
  'lento 150 kallistus, °':[24.347,0.5],
  'lento 150 kaarto 2 s, °':[43.436,0.9],
  'lento 150 nokka, °':[28.742,0.6],
  'lento 275 kallistus, °':[20.556,0.4],
  'lento 275 kaarto 2 s, °':[30.295,0.6],
  'lento 275 nokka, °':[24.278,0.5],
  'lento 500 kallistus, °':[13.775,0.3],
  'lento 500 kaarto 2 s, °':[12.116,0.2],
  'lento 500 nokka, °':[16.427,0.3],
  'lento suoristuu, s':[1.15,0.02],
  'lennon huippu, km/h':[498.698,10]
};

function pilot(g,line,dir=1,vmax=30,o={}){
  const b=g.bike,k=Maa.nearest(line,b.x,b.z),at=i=>line[clamp(k+dir*i,0,line.length-1)],step=line.at(-1).s/(line.length-1);
  const far=max(6,round((10+b.v*1.5)/step)),half=o.half??3.6;let best=0,cost=1e9;
  const things=[];
  for(let i=0;i<=far;i++)for(const q of Maa.around(at(i).x,at(i).z))if(!things.includes(q)&&!q.rail)things.push(q);
  const now=(b.x-at(0).x)*at(0).dz*dir-(b.z-at(0).z)*at(0).dx*dir;
  for(let w=-half;w<=half+.01;w+=.45){
    let c=abs(w-now)*.22+abs(w-1.2)*.12;
    for(let i=1;i<=far;i++){
      const q=at(i),x=q.x+q.dz*dir*w,z=q.z-q.dx*dir*w,near=1.4-i/far;
      for(const t of things){const [d]=Maa.gap(t,x,z);if(d<1.3)c+=(1.3-d)*14*near}
    }
    if(c<cost){cost=c;best=w}
  }
  const p=at(max(2,round((3+b.v*.5)/step))),px=p.x+p.dz*dir*best,pz=p.z-p.dx*dir*best,e=wrap(atan2(px-b.x,pz-b.z)-b.yaw);
  let bend=0;for(let i=0;i<round(b.v*2/step)+4;i++)bend=max(bend,abs(at(i).bend));
  const v=min(vmax,sqrt((o.grip??13)/max(bend,.004)),cost>9?15:99);
  return {steer:clamp(e*2.6,-1,1),set:v,brake:b.v>v+2.5?.8:0,pull:0,x:0,y:0};
}
const run=(g,s,c=quiet,each)=>{for(let i=0;i<Math.round(s/h);i++){Ajo.advance(g,h,typeof c==='function'?c(g):c);if(each&&each(g)===false)break}return g};
function mittaa(){
  const m={},empty=()=>{Ajo.reset();return uusi()};
  const put=(g,road,s,v=0,e=0)=>{const q=Maa.lineY(Maa.roads[road].line,s),b=g.bike;b.x=q.x+q.dz*e;b.z=q.z-q.dx*e;b.y=Maa.ground(b.x,b.z);b.yaw=atan2(q.dx,q.dz);b.v=v;Object.assign(g.boy,{x:b.x,y:b.y,z:b.z,yaw:b.yaw,look:b.yaw});return g};
  // Kiihtyvyys ja huippu
  {const g=put(empty(),0,Maa.main[Maa.nearest(Maa.main,Maa.start.x,Maa.start.z)].s+4);let t=0;const at={};
    run(g,12,x=>({...pilot(x,Maa.main,1,60),set:Ajo.limits.road,brake:0}),x=>{t+=h;for(const k of [50,100,150])if(!at[k]&&x.bike.v*3.6>=k)at[k]=t;return !x.boy.fall});
    m['0–50 km/h, s']=at[50];m['0–100 km/h, s']=at[100];m['0–150 km/h, s']=at[150];m['huippu, km/h']=g.top*3.6}
  {const g=put(empty(),0,1390,22);let t=0;run(g,8,{...quiet,brake:1},x=>{t+=h;return x.bike.v>.4});m['jarrutus 80–0, s']=t}
  // Kallistus, kääntymisen säde ja sladi
  {const g=put(empty(),0,1392,20);run(g,.25,{...quiet,set:20,steer:1});m['kallistus 0,25 s, °']=abs(g.bike.lean)*deg;let peak=0;run(g,.85,{...quiet,set:20,steer:1},x=>{peak=max(peak,abs(x.bike.lean))});m['kallistus enintään, °']=peak*deg}
  {const g=put(empty(),0,1392,27.8);run(g,1,{...quiet,steer:1,set:27.8});m['säde satasessa, m']=g.bike.v/abs(g.bike.turn)}
  for(const [name,s,e] of [['asfaltilla',1392,0],['pellolla',300,14]]){
    let most=0,g=put(empty(),0,s,20,e);run(g,1.1,{...quiet,set:20,steer:e?-1:1},x=>{most=max(most,abs(x.bike.drift));return !x.boy.fall});m['sladi '+name+', °']=most*deg;
    most=0;g=put(empty(),0,s,20,e);run(g,1.1,{...quiet,brake:1,set:0},x=>{most=max(most,abs(x.bike.drift));return !x.boy.fall});m['jarrusladi '+name+', °']=most*deg}
  // Lennon käyrät: sama ote kolmessa vauhdissa
  {
    const sky=(up,v)=>{const g=empty(),b=g.bike;Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264),yaw:4.42,v,set:v});Object.assign(g.boy,{x:b.x,y:b.y,z:b.z,yaw:b.yaw});Ajo.glide(g);run(g,1.5,{...quiet,set:v});Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264)+up,v});return g};
    for(const kmh of [150,275,500]){const v=kmh/3.6,c={...quiet,set:v};
      let k=sky(60,v),from=k.bike.yaw;run(k,1,{...c,steer:.6});m['lento '+kmh+' kallistus, °']=k.bike.roll*deg;run(k,1,{...c,steer:.6});m['lento '+kmh+' kaarto 2 s, °']=abs(wrap(k.bike.yaw-from))*deg;
      k=sky(60,v);run(k,1,{...c,pull:.6});m['lento '+kmh+' nokka, °']=k.bike.pitch*deg}
    const k=sky(45,42);run(k,1.6,{...quiet,set:42,steer:1});let t=0;run(k,6,{...quiet,set:42},x=>{t+=h;return abs(x.bike.roll)*deg>5});m['lento suoristuu, s']=t;
    const q=sky(60,60);let top=0;run(q,9,x=>({...quiet,set:200,pull:max(-.4,min(.4,(70-(x.bike.y-Maa.ground(x.bike.x,x.bike.z,x.bike.y+1)))*.01-x.bike.pitch*.5))}),x=>{top=max(top,x.bike.v);return !x.boy.fall&&hypot(x.bike.x,x.bike.z)<2600});m['lennon huippu, km/h']=top*3.6}
  return m;
}
const vertaa=(m,name)=>{const bad=[];for(const [k,[v,e]] of Object.entries(hyvaksytty))if(k in m&&!(abs(m[k]-v)<=e))bad.push('    '+k+': '+(m[k]??NaN).toFixed(3)+', hyväksytty '+v+' ± '+e);return bad.length?name+'\n'+bad.join('\n'):''};

const {test,loppu}=sarja('vartio');
test('tuntuma ja lento ovat Karkun hyväksytyissä luvuissa',()=>{assert.equal(Object.keys(hyvaksytty).length,23);const r=vertaa(mittaa(),'tuntuma muuttui');assert.ok(!r,r)});
test('14 ajoa ja lentoa kulkee täsmälleen Karkun rataa',()=>{
  const vanhat=require('./karku-radat.json'),nyt=radat(Maa,Ajo,uusi);assert.deepEqual(Object.keys(nyt),Object.keys(vanhat));
  for(const k in vanhat){assert.equal(nyt[k].length,vanhat[k].length,k);vanhat[k].forEach((a,i)=>a.forEach((v,j)=>assert.ok(abs(v-nyt[k][i][j])<2e-5,k+' eroaa kohdassa '+i+'/'+j+': '+v+' → '+nyt[k][i][j])))}
});
test('oletuksilla vain sladin jälkeinen vauhti eroaa Karkusta',()=>{
  // Sama 14 ajon sarja vauhdin palautus päällä: ajot ilman sladia pysyvät samoina.
  const vanhat=require('./karku-radat.json'),nyt=radat(Maa,Ajo,()=>uusi({}));
  for(const k of ['tie suoraan','keula','pakki','lento kaarto','lento nousu'])vanhat[k].forEach((a,i)=>a.forEach((v,j)=>assert.ok(abs(v-nyt[k][i][j])<2e-5,k+' eroaa')));
});
loppu();
