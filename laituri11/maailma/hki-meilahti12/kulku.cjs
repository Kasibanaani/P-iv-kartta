// node laituri11/maailma/hki-meilahti12/kulku.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const app=f=>path.join(root,f);
const load=id=>require(app('maailma/'+id+'/alue.json'));
const registry=require('./alueet.json'),ids=Object.keys(registry);
const test=require('./koepohja.cjs');
const source=test.index(fs.readFileSync(app('index.html'),'utf8'));
const code=source.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {CITIES,TILES,joinCity,makeEngine,densityFor}=new Function(code+';return {CITIES,TILES,joinCity,makeEngine,densityFor}')();
const Retki=Function('module',test.routes(fs.readFileSync(app('retki.js'),'utf8'))+';return module.exports')({exports:{}});
const Bike=require(app('pyora/pyora.js')),Auto=require(app('auto/auto.js'));
const oldKeys=CITIES.hki.parts.filter(id=>!ids.includes(id)),old=oldKeys.map(load);
const before=joinCity('hki',old),legacy=makeEngine(before);
const prev=['hki3-ita','hki3-lansi'].map(k=>require(app('maailma/'+k+'/sisat.json')));
const roads=require(app('maailma/tiet3/reitit.json')),gates=require(app('maailma/tiet7/liittymat.json'));
function prepare(t,w,packs){return Retki.prepare(t,w,packs,roads,CITIES,gates)}
// Paikallinen sovitus. Muutokset jäävät testiprosessiin.
Object.assign(TILES,registry);
const parts=ids.map(load),city=joinCity('hki',[...old,...parts]);
for(const l of before.links)if(!city.links.some(o=>o.id===l.id))city.links.push(l);
const engine=makeEngine(city),state=engine.create(),w=state.W;
state.explore();
const {hypot,round,floor}=Math;
const playable=(x,z)=>x>=-1500&&x<1500&&z>=-500&&z<500||x>=-2500&&x< -1000&&z>=-2500&&z< -500;

const pack=require('./sisat.json');
const original=legacy.create();
original.explore();
const d0=prepare(legacy,original.W,prev),data=prepare(engine,w,[...prev,pack]);
const clone=obj=>JSON.parse(JSON.stringify(obj));
assert.deepEqual(data.routes.map(r=>[r.id,r.x,r.z]),d0.routes.map(r=>[r.id,r.x,r.z]));
assert(data.routes.some(r=>r.id==='hki7-tre'));
assert.deepEqual(city.spawn,before.spawn);
assert.deepEqual(city.bounds,[-2500,-2500,1500,500]);
for(const max of [2048,4096]){
 const m=densityFor(engine,max);
 assert(m>0&&m*engine.N<=max&&m*engine.H<=max&&m*m*engine.N*engine.H<=4500000);
}
for(const p of [[-1900,43],[206,-527],[-805,-1516],[-1699,-937]])assert(!w.free(...p,.32),'Reuna tai meri '+p);
const size=spec=>spec.parts.reduce((sum,p)=>{const [a,b,c,d]=p.bounds;return sum+(c-a)*(d-b)},0);
assert.equal(size(city)-size(before),3000000);
function edges(p,k,z,minX){
 const ys=new Set();
 for(const row of p[k]||[])for(const ring of k==='x'?[row]:k==='g'?row.slice(1):row){
  for(let i=0;i<ring.length;i+=2){
   const a=ring[i],b=ring[i+1];
   if(b===z*10&&a>=minX*10&&a<=-10000)ys.add(a);
  }
 }
 return ys;
}
for(const [i,p] of parts.entries()){
 const old=i?parts[i-1]:load('hki7-lansi');
 assert(fs.statSync(app('maailma/'+p.id+'/alue.json')).size<=524288);
 assert(w.free(...p.spawn,.5));
 for(const k of ['b','g','water','x'])assert.deepEqual(edges(p,k,p.bounds[3],i?-2500:-1500),edges(old,k,p.bounds[3],i?-2500:-1500),p.id+' '+k);
}
original.trip=Retki.state(legacy,original,d0,null,Bike);
original.car=Auto.create(original,'hki');
original.pin='hki7-lansi/waltari';original.seen.add(original.pin);
original.foes[1].hp=0;original.foes[1].dead=true;
const save=clone(original.dump());
function restore(snapshot){
 assert(engine.okSave(snapshot),'V1');
 const s=engine.create(snapshot);s.explore();
 s.trip=Retki.state(engine,s,data,snapshot.retki,Bike);
 s.car=Auto.create(s,'hki',snapshot.kokeilu.auto);
 return s
}
const loaded=restore(save),now=loaded.dump();
assert.equal(loaded.pin,original.pin);
assert.deepEqual(loaded.car.save(),original.car.save());
const byId=new Map(now.foeIds.map((id,i)=>[id,i]));
save.foeIds.forEach((id,i)=>{
 assert(byId.has(id),id);
 assert.equal(now.foes[byId.get(id)][3],save.foes[i][3],id);
});
const bytes=Buffer.byteLength(JSON.stringify(now));
assert(engine.okSave(now)&&bytes<524288);
console.log('V1 vanhat tunnukset',save.foeIds.length,'yhteensä',now.foeIds.length,'tavua',bytes);
original.trip.depart(d0.routes.find(r=>!r.short));
for(let i=0;i<90;i++)original.step(1/60,{ly:1});
assert(original.trip.trip.d>0);
assert.equal(restore(original.dump()).trip.trip.d,original.trip.trip.d);
const flat=data.rooms.filter(r=>!r.level);
state.trip=Retki.state(engine,state,data,null,Bike);
const atStreet=(s,r)=>{Object.assign(s.P,{x:r.x,z:r.z});assert.equal(s.trip.nearby()?.o.id,r.id)};
for(const door of flat){
 atStreet(state,door);
 state.trip.enter(door);assert.equal(state.trip.nearby()?.kind,'out');
 state.trip.leave();
 assert.deepEqual([state.P.x,state.P.z],door.door);
}
for(const row of d0.rooms){
 const s=Retki.state(engine,state,data,{inside:{id:row.id,x:row.entry[0],z:row.entry[1],a:0}},Bike);
 assert.equal(s.inside.id,row.id);
 assert.deepEqual(s.inside.door,row.door);
}
const buildings=flat.filter(p=>p.buildingId);
let stairs=0;
for(const door of buildings){
 atStreet(state,door);state.trip.enter(door);
 const storeys=data.rooms.filter(r=>r.buildingId===door.buildingId);
 for(const r of storeys){
  for(const other of storeys){
   if(other===r)continue;
   // Tasonvaihdon päätepisteet. Kävely jokaiseen huoneeseen testataan tilat.cjs:ssä.
   state.trip.enter(r,{x:r.stairs[0],z:r.stairs[1],a:.7});
   state.trip.enter(other,{x:other.stairs[0],z:other.stairs[1],a:state.trip.person.a});
   assert.deepEqual([state.trip.person.x,state.trip.person.z],other.stairs);
   assert.equal(state.trip.inside.id,other.id);
   stairs++;
  }
 }
 if(door.buildingId==='torni'||door.buildingId==='silta'){
   const top=storeys.at(-1);
   state.trip.enter(top);
   const restored=restore(clone(state.dump()));
   assert.equal(restored.trip.inside.id,top.id);
   assert.deepEqual([restored.P.x,restored.P.z],door.door);
 }
 state.trip.enter(door);state.trip.leave();
}
console.log('Ovet',flat.length,'vanhat',d0.rooms.length,'uudet',buildings.length,'porrasparit',stairs);
state.foes.length=state.robots.length=0;
state.trip=null;
for(const p of parts){
 for(const l of p.links.filter(l=>l.z===p.bounds[3])){
   assert(w.free(l.x,l.z,.38),l.id);
   Object.assign(state.P,{x:l.x,z:l.z+2});
   for(const dir of [1,-1]){
     for(let j=0;j<65;j++)state.step(1/60,{lx:0,ly:dir});
     assert(dir*(l.z-state.P.z)>1.1,l.id+' ylitys '+[state.P.x,state.P.z]);
   }
 }
}
console.log('Reunat, vanhat matkat ja yhdeksän kävelyliitosta OK');

// © Helsingin kaupunki, Liikennevaylat, CC BY 4.0. Ajokoe pääkatua pitkin.
const road=[[-1108.07,-493],[-1109.7,-500],[-1130.5,-589.5],[-1143.8,-648],[-1154.2,-694.2],[-1155.8,-700.8],[-1157.7,-708.5],[-1175.8,-781.5],[-1177.4,-785.3],[-1179.2,-790.4],[-1182.4,-797.4],[-1183.4,-799.7],[-1185,-803.3],[-1189.7,-807.9],[-1193.9,-827],[-1201,-858.6],[-1206.8,-894.1],[-1210.9,-924.8],[-1212.7,-944.8],[-1213.8,-957.3],[-1214,-961.3],[-1214.2,-965.8],[-1214.6,-982.4],[-1214.7,-985.6],[-1215.2,-1017.4],[-1214.3,-1041.9],[-1212.2,-1070.2],[-1210,-1097],[-1207.7,-1112.7],[-1206.6,-1120.5],[-1205.6,-1126.8],[-1200.8,-1156.8],[-1179.4,-1272.1],[-1177.8,-1282.7],[-1176.9,-1287.9],[-1176.4,-1291.4],[-1175.8,-1296.9],[-1176.8,-1304.1],[-1179.5,-1310.4],[-1183.7,-1317.6],[-1189.6,-1319.4],[-1195.6,-1321.1],[-1201.9,-1322.1],[-1210.9,-1321.5],[-1226.4,-1319.5],[-1282.8,-1312.6],[-1285.3,-1312],[-1287.8,-1311.7],[-1290.3,-1311.3],[-1297.7,-1310.5],[-1358.7,-1303.2],[-1364.3,-1302.6],[-1403.1,-1297.6],[-1429,-1294.6],[-1440.8,-1293],[-1447.2,-1292.3],[-1455.8,-1292.1],[-1464.2,-1292.2],[-1471.2,-1293],[-1483.6,-1294.9],[-1572.4,-1308.4],[-1581.7,-1309.8],[-1587.6,-1310.5],[-1592.2,-1311.2],[-1600.1,-1312.9],[-1609,-1315.1],[-1612.5,-1316.2],[-1617.5,-1317.9],[-1623.9,-1320.4],[-1633.9,-1324.9],[-1643.5,-1330.1],[-1648.5,-1333.3],[-1653.3,-1336.7],[-1658.1,-1340.7],[-1662.6,-1345],[-1668.7,-1351.3],[-1672.9,-1356.2],[-1677.2,-1362.1],[-1680.6,-1367.1],[-1701.3,-1400.2],[-1703.8,-1404],[-1706.7,-1408.6],[-1709.7,-1413.2],[-1714.7,-1421.1],[-1718.3,-1427.2],[-1720.4,-1430.1],[-1722.5,-1433.3],[-1726,-1438.6],[-1806,-1565],[-1811,-1572.9],[-1814.1,-1578.2],[-1816.5,-1581.7],[-1818.9,-1585.3],[-1823.4,-1592.4],[-1834.6,-1609.8],[-1844.6,-1626.5],[-1851.1,-1638.4],[-1859.4,-1656],[-1867.6,-1674.9],[-1871.6,-1684.7],[-1880.1,-1708.1],[-1885,-1721.7],[-1886.8,-1726.4],[-1888.7,-1730.9],[-1891,-1736.7],[-1893.5,-1743.4],[-1896,-1747.8],[-1901.6,-1756.3],[-1910.9,-1769.2],[-1916,-1776.4],[-1925.2,-1791.2],[-1948.1,-1830.5],[-1962.7,-1855.4],[-1974.7,-1873.1],[-1989.8,-1895.5],[-2005.5,-1918.1],[-2013.1,-1928.9],[-2031,-1953.9],[-2043.4,-1969.9],[-2051.9,-1979.1],[-2057.1,-1985.1],[-2064.2,-1993.7],[-2068.7,-1998.2],[-2072,-2005.6],[-2077.1,-2013.7],[-2088.3,-2028.3],[-2093.5,-2031.2],[-2112.2,-2044.5],[-2171.1,-2087.6],[-2194.2,-2104.4],[-2216.7,-2120.8],[-2251.2,-2145.8],[-2286.9,-2173.2],[-2334.7,-2209.9],[-2343.5,-2218.8],[-2379.8,-2246.6],[-2410.3,-2269.6],[-2431.9,-2287.6],[-2458.7,-2311.6],[-2493,-2344.5]];
function drive(path){
 const [[x,z],[u,v]]=path,a=Math.atan2(v-z,u-x);
 Object.assign(state.P,{x,z,a});
 const car=Auto.create(state,'hki',{v:1,city:'hki',x,z,a,riding:true});
 assert(car.riding());
 const p=state.P;
 let length=0;
 for(const [gx,gz]of path.slice(1)){
  const distance=()=>hypot(gx-p.x,gz-p.z),limit=140+Math.ceil(distance()*23);
  for(let i=0;i<limit&&distance()>.38;i++){
   const {x,z,a}=p,delta=Math.atan2(gz-z,gx-x)-a;
   const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
   car.step(1/60,Math.abs(turn)>.28?0:.2,turn*14);
   length+=hypot(p.x-x,p.z-z);
  }
  assert(distance()<.45,'Ajo '+[p.x,p.z]+' → '+[gx,gz]);
 }
 return round(length)
}
console.log('Pääkatu autolla',drive(road),drive([...road].reverse()),'m');

// Tarkista katuverkko metrin askelin rakennukset, vesi ja kalusteet huomioiden.
const W=4000,H=3000,seen=new Uint8Array(W*H),queue=new Int32Array(W*H);
const key=(x,z)=>(floor(z)+2500)*W+floor(x)+2500;
let n=1;queue[0]=key(...city.spawn);seen[queue[0]]=1;
for(let i=0;i<n;i++){
 const k=queue[i],a=k%W-2499.5,b=floor(k/W)-2499.5;
 for(let d of [-W,-1,1,W]){
  const j=k+d;
  if(j<0||j>=seen.length||seen[j])continue;
  const x=j%W-2499.5,z=floor(j/W)-2499.5;
  if(Math.abs(x-a)>1||!playable(x,z)||!w.free(x,z,.43)){seen[j]=2;continue}
  if(!w.free((x+a)/2,(z+b)/2,.43))continue;
  seen[j]=1;queue[n++]=j
 }
}
console.log('Katuverkko',n);
function near(x,z,r=1.5){
 for(let a=floor(x)-2;a<=floor(x)+2;a++)for(let b=floor(z)-2;b<=floor(z)+2;b++){
  if(hypot(a+.5-x,b+.5-z)>r||seen[key(a,b)]!==1)continue;
  let clear=true;
  for(let i=1;i<=8;i++)if(!w.free(x+(a+.5-x)*i/8,z+(b+.5-z)*i/8,.32))clear=false;
  if(clear)return true
 }
 return false;
}
for(const p of [...parts.flatMap(a=>a.landmarks),...buildings])assert(near(p.x,p.z),p.name);
console.log("Kaikki uudet ovet ja maamerkit tavoitettavissa");
