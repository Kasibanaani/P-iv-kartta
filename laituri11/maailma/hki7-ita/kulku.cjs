// node laituri11/maailma/hki7-ita/kulku.cjs [lännen alue.json]
'use strict';
const assert=require('node:assert/strict');
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../..'), Auto=require(root+'/auto/auto.js');
const file=k=>require(path.join(root,'maailma',k,'alue.json'));
const src=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {CITIES,TILES,joinCity,makeEngine}=Function(src+';return {CITIES,TILES,joinCity,makeEngine}')();

const tile=file('hki7-ita'),R=require(root+'/retki.js');
assert.deepEqual(tile.bounds,[0,-500,1500,0]);
assert(fs.statSync(path.join(__dirname,'alue.json')).size<=512*1024);
const before=CITIES.hki.parts.filter(k=>!k.startsWith('hki7-')).map(file);
// Kokonaiset desimetrit. Vanha ranta on pintaluokassa 0.
function edge(parts,key,axis){
 const result=[];
 for(const p of parts){
   const rows=key==='g'?[...p.g,...(p.water||[]).map(r=>[0,...r])]:p[key];
   for(const row of rows){
     const rings=key==='g'?row.slice(1):key==='x'?[row]:row;
     for(const ring of rings)for(let j=0;j<ring.length;j+=2){
       if(ring[j+axis]!==0)continue;
       const x=ring[j+1-axis],y=ring[j+3-axis];
       if(key==='x')result.push([x]);
       else if(ring[j+axis+2]===0)result.push([Math.min(x,y),Math.max(x,y),key==='g'?row[0]:0]);
     }
   }
 }
 return result.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
}
const southTiles=before.filter(t=>['hki-asema','hki-ita','hki3-ita'].includes(t.id));
for(const key of 'bgx')assert.deepEqual(edge([tile],key,1),edge(southTiles,key,1),'Eteläreuna '+key);
const old=joinCity('hki',before),previous=makeEngine(old).create().dump();
const parts=[...before,tile];
const adjacent=path.join(root,'maailma/hki7-lansi/alue.json');
const neighbor=process.argv[2]|| (fs.existsSync(adjacent)&&adjacent);
const westTile=neighbor&&require(path.resolve(neighbor));
const south=tile.links.filter(p=>p.z===0),side=tile.links.filter(p=>p.x===0);
assert.deepEqual(south.map(p=>p.x),[68.6,654.9,731.9,1058.6,1336.9]);
assert.deepEqual(side.map(p=>[p.id,p.z]),[['hki7-yhteys-1',-130.3],['hki7-yhteys-2',-124.7],['hki7-yhteys-3',-137.4]]);
assert(tile.links.every(p=>!p.entry));
TILES[tile.id]={id:'hki',box:tile.bounds,via:south.map(p=>p.id)};
if(westTile){
 if(westTile.id==='hki7-lansi'){
   for(const key of 'bgx')assert.deepEqual(edge([tile],key,0),edge([westTile],key,0),'Länsireuna '+key);
 }
 for(const p of side)assert(westTile.links.some(q=>p.id===q.id&&p.x===q.x&&p.z===q.z),p.id);
 TILES[westTile.id]={id:'hki',box:westTile.bounds,via:[]};
 parts.push(westTile);
}else console.warn('Länsipaketti puuttuu. Kolmen länsiylityksen tarkistus jää väliin.');
const city=joinCity('hki',parts),T=makeEngine(city),s=T.create(previous),W=s.W;
assert(T.okSave(previous));
assert.deepEqual([s.P.x,s.P.z],[previous.x,previous.z]);
const ids=new Set(s.dump().foeIds);
assert(previous.foeIds.every(id=>ids.has(id)));
// Vanha pääte säilytetään testin muistissa ennen yhteisen pelin päivitystä.
const endpoint='hki-asema/toolonlahdenkatu';
if(!city.links.some(l=>l.id===endpoint))city.links.push(old.links.find(l=>l.id===endpoint));
const indoor=['hki3-ita','hki3-lansi'].map(k=>require(path.join(root,'maailma',k,'sisat.json')));
const data=R.prepare(T,W,indoor,require(root+'/maailma/tiet3/reitit.json'),CITIES);
assert(data.rooms.length>=60&&data.routes.some(r=>r.link===endpoint));
assert(W.free(...tile.spawn,.55));
for(const l of tile.landmarks)assert(W.free(l.x,l.z,.55),l.name);
for(const pt of [[665,-360],[790,-360],[1105,-459],[1188,-464],[211,-145]])assert(!W.free(...pt,.32),String(pt));
for(const [i,p] of side.entries())if(westTile){
 const slope=i===2?.054:.05;
 for(const dir of [-1,1])for(let j=-50;j<=50;j++){
   const x=dir*j/10;
   assert(W.free(x,p.z+x*slope,.32),p.id+' '+x);
 }
}
console.log('V1',previous.foeIds.length,'ovea',data.rooms.length,'maamerkkejä',tile.landmarks.length);
function drive(points,speed=.36){
 const [[x,z],[u,v]]=points;let a=Math.atan2(v-z,u-x);
 const o={P:{x,z},W},car=Auto.create(o,'hki',{v:1,city:'hki',x,z,a,riding:true});
 if(!car.riding())return 'alku esteessä '+x+' '+z;
 let sum=0;
 for(const [bx,bz] of points.slice(1)) {
  for(let k=0;k<12000;k++){
   const {x,z}=o.P,dx=bx-x,dz=bz-z,d=Math.hypot(dx,dz);
   if(d<.75)break;
   const f=Math.min(speed,.19+.021*d);
   const err=Math.atan2(dz,dx)-car.pose().a;
   car.step(1/60,f,Math.atan2(Math.sin(err),Math.cos(err))*5);
   sum+=Math.hypot(o.P.x-x,o.P.z-z);
   if(k>5&&car.speed()<.001||k===11999)return ['este',x.toFixed(1),z.toFixed(1),'kohti',bx,bz];
  }
 }
 const pose=car.pose();
 const resume={P:{x:pose.x,z:pose.z},W};
 assert(Auto.create(resume,'hki',JSON.parse(JSON.stringify(car.save()))).riding());
 return ['ok',Math.round(sum)];
}

function roundTrip(name,pts,speed=.36){
 const dist=[];
 for(const r of [pts,[...pts].reverse()]){
   const result=drive(r,speed);
   assert.equal(result[0],'ok',name+' '+JSON.stringify(result));
   dist.push(result[1]);
 }
 console.log(name,dist.join(' / '),'m');
}
for(const p of south){
 const slope=p.x===654.9?-.55:p.x===1336.9?-.248:.066;
 roundTrip(p.id,[8,0,-9].map(z=>[p.x+z*slope,z]),.25);
}
const west=[[68.6,8],[68.6,0],[67,-55],[66,-104],[62,-122],[54,-130],[4,-130.3]];
if(westTile)west.push([0,-130.3],[-10,-130.8]);
roundTrip('Töölönlahdenkatu',west);
const routes=[
[[672.5,8],[676.8,0],[691,-27],[696,-35],[706,-48],[716,-56],[725,-66],[729,-83],[727,-94],[725,-100],[726,-129],[722,-260],[720,-286],[719,-306],[716,-363],[718,-391],[720,-408],[716.4,-492]],
[[1334.9,8],[1336.9,0],[1344.6,-31.6],[1352,-65],[1357,-99],[1358,-129],[1357,-157],[1353.4,-183.4],[1346,-208],[1344,-236],[1349,-253],[1344,-266],[1331,-281],[1308,-300],[1263,-329],[1213,-346],[1199,-352],[1190.5,-358],[1182.7,-364.7],[1175.9,-371.9],[1171.2,-378.1],[1166,-386.4],[1161,-395.7],[1155.3,-408.7],[1149.8,-424.9],[1146.5,-439],[1145.2,-446.8],[1143.9,-454.7],[1142.9,-465.2],[1142,-495]]];

roundTrip('Pitkäsilta',routes[0]);
roundTrip('Hakaniemensilta',routes[1]);
s.explore();
Object.assign(s.P,{x:1142,z:-470});
s.car=Auto.create(s,'hki',{v:1,city:'hki',x:s.P.x,z:s.P.z,a:Math.PI/2,riding:true});
assert(s.car.riding());
const saved=JSON.parse(JSON.stringify(s.dump()));
assert(T.okSave(saved));
const back=T.create(saved);
assert(Auto.create(back,'hki',saved.kokeilu.auto).riding());
assert.deepEqual([back.P.x,back.P.z],[1142,-470]);
console.log('V1-paluu Hakaniemensillalle OK');

