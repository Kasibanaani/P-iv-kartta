'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const Auto=require(path.join(root,'auto/auto.js'));
const body=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {makeEngine,joinCity,TILES,densityFor}=new Function(body+';return {makeEngine,joinCity,TILES,densityFor}')();
const old=['tre','tre-ita','tre3-lansi'].map(key=>require(path.join(root,'maailma',key,'alue.json')));
const south=require('../tre7-etela/alue.json'),east=require('../tre7-ita/alue.json');
// Käytä ennen integraatiota samoja paketteja ja pelin kokoajaa muistissa.
const extra=[south,east];
for(const next of extra){
 const base=old[next===south?0:1];
 const via=base.links.filter(a=>next.links.some(b=>b.id===a.id)).map(p=>p.id);
 assert(via.length>=2);
 TILES[next.id]??={id:'tre',box:next.bounds,base:base.id,via};
}
const T=makeEngine(joinCity('tre',[...old,...extra]));
const s=T.create();
const last=makeEngine(joinCity('tre',old)).create();
const oldSave=last.dump();
assert(T.okSave(oldSave));
const saved=T.create(oldSave);
assert.deepEqual([saved.P.x,saved.P.z],old[0].spawn);
const ids=new Set(saved.dump().foeIds);
assert(oldSave.foeIds.every(k=>ids.has(k)));
assert(s.foes.length<=2000);
assert.deepEqual(T.city.bounds,[-600,0,1800,1200]);
assert(Buffer.byteLength(JSON.stringify(s.dump()))<150000);
for(const d of extra)assert(Buffer.byteLength(JSON.stringify(d))<524288);
const retki=require(path.join(root,'retki.js'));
const rooms=require(path.join(root,'maailma/tre3-lansi/sisat.json'));
assert.equal(retki.prepare(T,s.W,[rooms],null).rooms.length,30);
console.log(T.N,T.H,densityFor(T),s.foes.length,T.okSave(s.dump()));
for(const next of extra)for(const p of next.landmarks)assert(s.W.free(p.x,p.z,.5),p.name);
// Vertaa tarkkoja desimetrivälejä, myös pintalajien päällekkäisyyksiä.
function edges(tile,axis,border){
 const out=[];
 function ring(r,key){
  assert(r.length>=8&&r.length%2===0&&r.every(Number.isInteger));
  assert.deepEqual(r.slice(0,2),r.slice(-2));
  for(let i=axis;i+2<r.length;i+=2){
   if(r[i]===border*10&&r[i+2]===border*10){
    const a=r[i^1],b=r[(i+2)^1];
    out.push([key,Math.min(a,b),Math.max(a,b)]);
   }
  }
 }
 for(const shell of tile.b)for(const r of shell)ring(r,'b');
 for(const [mat,...rs] of tile.g)for(const r of rs)ring(r,mat);
 for(const rail of tile.rails)for(const q of rail)if(q[axis]===border)out.push(['rail',q[1-axis]]);
 for(const r of tile.x)for(let i=axis;i<r.length;i+=2)if(r[i]===border*10)out.push(['x',r[i^1]]);
 return out.sort();
}
for(const next of extra){
 const [l,t,r,b]=next.bounds;
 const base=old[next===south?0:1],axis=next===south?1:0;
 const border=next.bounds[axis];
 const join=edges(next,axis,border);
 const before=next===south?old:[old[1],south];
 assert.deepEqual(join,before.flatMap(t=>edges(t,axis,border)).sort());
 for(const prev of before)for(const p of prev.links){
  if((axis?p.z:p.x)!==border)continue;
  const other=next.links.find(k=>k.id===p.id);
  assert(other&&other.x===p.x&&other.z===p.z,p.id);
 }
 for(const [k,x,z] of next.t)assert(x>=l*10&&x<r*10&&z>=t*10&&z<b*10,k);
 for(const [k,x,z] of next.props)assert(x>=l&&x<r&&z>=t&&z<b,k);
 for(const {x,z,id} of next.links)assert(s.W.free(Math.max(l+3,Math.min(x,r-3)),Math.max(t+3,Math.min(z,b-3)),.5),id);
 assert(s.W.free(...next.spawn,.5));
 console.log(next.id,join.length,'reunaa ja kiskon päätä,',next.links.length,'liitosta');
}
function quiet(S){
 S.walkers=[];S.foes=[];S.robots=[];S.exploring=true;S.car=null;
 return S;
}
quiet(s);
function drive(points){
 // Auto on paikallaan alussa. Lähesty mutkaa jarruttamalla.
 const [[x,z],[u,v]]=points;
 Object.assign(s.P,{x,z});
 s.car=Auto.create(s,'tre',{v:1,city:'tre',x,z,a:x===236.1?0:Math.atan2(v-z,u-x),riding:true});
 assert(s.car.riding(),'Lähtö '+points[0]);
 for(const [tx,tz] of points.slice(1)){
  let d=Infinity,n=0;
  do{
   const dx=tx-s.P.x,dz=tz-s.P.z;
   const prev=d;
   d=Math.hypot(dx,dz);
   if(d<.6)break;
   if(d>prev-.00001)n++;else n=0;
   assert(n<180,'Auto pysähtyi '+[s.P.x,s.P.z]+' → '+[tx,tz]);
   const angle=Math.atan2(dz,dx)-s.P.a;
   const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
   const speed=Math.min(.50,Math.sqrt(Math.max(0,d-.4)*42)/28);
   s.car.step(1/60,Math.abs(delta)>.35?0:speed,delta*10);
  }while(true);
 }
 const save=JSON.parse(JSON.stringify(s.dump()));
 assert(T.okSave(save));
 const back=T.create(save);
 back.car=Auto.create(back,'tre',save.kokeilu.auto);
 assert(back.car.riding()&&back.P.x===save.x&&back.P.z===save.z);
 console.log('Auto',points[0],points.at(-1),'ja V1');
}
const routes=[
 [[31.7,590.4],[37.9,600],[42.2,606.6],[53.5,631.3],[77.1,710.8],[79,728.2],[105.8,840.2],[114.8,889.1],[121.7,937],[128,1000.2],[119.3,1028.7],[123.8,1180.7],[123.6,1196]],
 [[221.4,594.6],[221.5,600],[224,645.7],[221.6,670.8],[221.3,677.4],[368.2,693.4],[419.5,701.8],[431,702.7],[500.1,703.7],[522.1,701.7],[584.7,703.3],[596,702.8]],
 [[342.8,570.8],[334.6,600],[317.9,661.2],[315.5,678.3],[315,696],[317.4,732.1],[335,805],[347.7,840],[361.1,866.4],[372,884],[409,930.8],[431,952],[464.8,981.7],[481.1,992.7],[523.8,1015.3],[562.8,1031],[583,1036.3],[596,1037.5]],
 [[1183,188],[1200,182.2],[1719.6,4]],
 [[1194,347.4],[1200,349.9],[1266.9,376.8],[1277.9,379.5],[1513.7,470.4],[1796,582]]
];
function walk(route){
 const [x,z]=route[0];
 Object.assign(s.P,{x,z});
 for(const [tx,tz] of route.slice(1)){
  for(let i=0;;i++){
   const dx=tx-s.P.x,dz=tz-s.P.z,d=Math.hypot(dx,dz);
   if(d<.16)break;
   assert(i<6000,'Jalkaisin '+[s.P.x,s.P.z]+' → '+[tx,tz]);
   s.step(1/60,{lx:dx/d,ly:-dz/d});
  }
 }
 const p=T.city.landmarks.find(p=>Math.hypot(p.x-s.P.x,p.z-s.P.z)<.2);
 assert(p);s.pin=p.id;s.seen.add(p.id);
 const data=JSON.parse(JSON.stringify(s.dump()));
 assert(T.okSave(data));
 const restored=T.create(data);
 assert(restored.seen.has(p.id)&&restored.target()?.id===p.id&&restored.P.x===data.x&&restored.P.z===data.z);
 console.log('Kävely ja V1',p.name);
}
const hikes=[
 [[37,598],[53,631],[64,662],[109,666]],
 [[37,598],[53,631],[77,711],[101,818],[61,818]],
 [[221,596],[224,645],[221,677],[271,684],[275,719],[285,739]],
 [[341,579],[318,661],[315,686],[419,702],[478,703],[478,716]],
 [[1195,184],[1262,161],[1278,204],[1268,242]],
 [[1195,184],[1262,161],[1278,204],[1305,212],[1334,233],[1334,265]],
 [[1195,184],[1510,76],[1541,147],[1551,211],[1615,214]],
 [[1194,347],[1278,380],[1477,457],[1477,454]]
];
const toEast=[[237.8,263],[236,244],[236,237],[348,240.3]];
const toSquare=[...toEast,[421,241.8],[487,242.4],[600,245.3],[616.5,250.6],[623.4,251.1],[633,247.7],[698,248.3],[722,250.4],[773,248.4],[790,248.8],[795,250.6],[861,253.6],[908,251.7],[965,253],[1005,253]];
const prefix=[
 [[198,278],[185,278.7],[101.5,287.3],[77,290],[64,294.4],[57,294.4],[18.9,295.6],[24.3,343.3],[32.1,411.2],[42.3,506.9],[47.8,558.6],[54,586.4],[35.4,596.2]],
 [[198,278],[192.9,292.8],[198.4,348.2],[207.5,437.7],[213.2,488.4],[221.8,585.6]],
 [...toEast,[346.1,311.8],[343.1,485.2],[346.2,527.2],[346.3,542.9]],
 [...toSquare,[1073.6,239.9],[1140.7,203.4]],
 [...toSquare,[1005,270],[1040,270],[1066.2,268.7],[1077.2,273.6],[1090.7,288],[1102.8,304],[1129.6,323.6]]
];
function run(){
 for(const key of ['tre7-hki','tre7-jyv']){
  const gate=T.city.links.find(p=>p.id.endsWith('/'+key));
  const [x,z,a]=gate.entry;
  const margin=Math.hypot(x-gate.x,z-gate.z);
  assert(margin>=6&&margin<=25&&(x-gate.x)*Math.cos(a)+(z-gate.z)*Math.sin(a)>margin*.99);
  Object.assign(s.P,{x,z});
  s.car=Auto.create(s,'tre',{v:1,city:'tre',x,z,a,riding:true});
  assert(s.car.riding()&&s.car.toggle()&&!s.car.riding()&&s.car.toggle()&&s.car.riding(),key);
  assert(T.okSave(s.dump()));
  console.log('Saapuminen, poistuminen ja paluu',gate.id,gate.entry);
 }
 for(const [i,r] of routes.entries()){
  const route=[[236.1,290.8],...prefix[i],...r.slice(!i?1:0)];
  drive(route);
  drive(route.slice().reverse());
 }
 s.car=null;
 for(const [i,r] of hikes.entries())walk([old[0].spawn,...prefix[[0,0,1,2,3,3,3,4][i]],...r]);

 const crossings=[
  [[-392.8,597.8],[-403.5,600],[-409.2,601.1]],
  [[606.2,586.6],[606.1,600],[606.1,616]],
  [[855,587.7],[845.8,600],[840.3,607.4]],
  [[1188.5,642.2],[1200,646.2],[1206.9,648.6]],
  [[1189.8,701.6],[1200,702.6],[1213.2,703.8]],
  [[1195.3,1101.3],[1200,1101.7],[1208.9,1102.4]],
  [[1191,1154.5],[1200,1158.3],[1214,1164.3]]
 ];
 for(const road of crossings){
  drive(road);
  drive(road.slice().reverse());
 }

 s.car=null;
 const quay=[old[0].spawn,[198,278],[185,278.7],[101.5,287.3],[0,297.5],[-67.2,303.3],[-135,310.4],[-205.5,317.7],[-240,321],[-354,332.5],[-405,337.6],[-366,334],[-368,373],[-372,387],[-386,392],[-385,421],[-382.6,451.4],[-433.5,457.8],[-421.9,558.7],[-418,592],[-403.3,597.8]];
 const west=[
  [...quay,[-404,610],[-360,618],[-303,613],[-281,617],[-245,612.6]],
  [...quay,[-439,686],[-443,703],[-441,732],[-427,836],[-444,900]]
 ];
 for(const hike of west)walk(hike);

 assert(extra.flatMap(d=>d.landmarks.map(p=>d.id+'/'+p.id)).every(k=>s.seen.has(k)));
}
if(require.main===module)run();
module.exports={drive};
