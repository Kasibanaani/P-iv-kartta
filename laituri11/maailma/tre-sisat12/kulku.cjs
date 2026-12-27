'use strict';
const assert=require('node:assert/strict');
const R=require('../../retki.js');
const pack=require('./sisat.json');
const flat=new Set(['rug','mat','paper','book','cup','poster','window']);
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const unique=(a,id)=>assert.equal(new Set(a).size,a.length,id);
function geometry(r){
 const [w,h]=r.size;
 const solids=[];
 unique(r.zones.map(p=>p.id),r.id);
 for(const [k,x,z,b,d,tint] of r.items){
  const where=r.id+' '+[k,x,z].join(' ');
  const box=[x-b/2,z-d/2,x+b/2,z+d/2];
  assert(box[0]>=0&&box[1]>=0&&box[2]<=w&&box[3]<=h&&b>0&&d>0,where);
  assert(/^#[0-9a-f]{6}$/.test(tint),where);
  if(flat.has(k))continue;
  const clash=([l,t,u,v])=>box[0]<u-.0001&&box[1]<v-.0001&&box[2]>l+.0001&&box[3]>t+.0001;
  assert(!solids.some(clash),where+' osuu kalusteeseen');
  for(const [a,b,c,d] of r.walls)
   assert(!clash([Math.min(a,c)-.08,Math.min(b,d)-.08,Math.max(a,c)+.08,Math.max(b,d)+.08]),where+' osuu seinään');
  solids.push(box);
  assert(!R.free(r,x,z),where);
 }
 for(const [x,z,u,v] of r.walls){
  assert(x>=0&&z>=0&&u<=w&&v<=h&&(x===u||z===v)&&Math.hypot(u-x,v-z)>.1,r.id);
  assert(!R.free(r,(x+u)/2,(z+v)/2),r.id);
 }
 assert(R.free(r,...r.entry,.7),r.id+' sisääntulo');
 if(r.stairs){
  assert(dist(r.stairs,r.entry)>=4,r.id);
  assert(R.free(r,...r.stairs,1.1),r.id+' porrastasanne');
 }
 for(const {id,at,box:[l,t,u,v]} of r.zones){
  assert(at[0]>l&&at[0]<u&&at[1]>t&&at[1]<v&&R.free(r,...at,.45),r.id+'/'+id);
 }
}
// Vapaa 25 cm ruudukko. Pelaajan säde on 32 cm, testissä pidetään
// lisäväliä. Kävele jokainen reitti lopuksi moottorin omalla askeleella.
function paths(r){
 const [w,h]=r.size,N=4*w,H=4*h;
 const index=([x,z])=>Math.round(z*4)*N+Math.round(x*4);
 const xy=i=>[(i%N)/4,Math.floor(i/N)/4];
 const previous=new Int32Array(N*H).fill(-1),q=new Int32Array(N*H),start=index(r.entry);
 q[0]=previous[start]=start;
 let n=1;
 for(let j=0;j<n;j++){
  const i=q[j];
  for(const a of [i-N,i-1,i+1,i+N]){
   if(previous[a]!==-1)continue;
   previous[a]=-2;
   const [x,z]=xy(a);
   if(!R.free(r,x,z,.415))continue;
   previous[a]=i;q[n++]=a;
  }
 }
 assert(n>=w*h*16*.38,r.id+' liian vähän vapaata tilaa');
 return dest=>{
  const idx=index(dest);
  assert(previous[idx]>=0,r.id+' katkos '+dest);
  let last=0;
  const out=[dest];
  for(let i=idx;i!==start;i=previous[i]){
   const delta=i-previous[i];
   if(delta!==last)out.push(xy(i));
   last=delta;
  }
  out.push(xy(start),r.entry);
  return out.reverse();
 };
}

// Varsinaiset kaupunginosat, autoliittymät ja sisätilojen nykyinen lukija.
// Uusia huoneita ei tarvitse rekisteröidä yhteiseen index.html:ään tätä varten.
const fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../../index.html','utf8');
const source=html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {makeEngine,joinCity,CITIES}=Function(source+';return {makeEngine,joinCity,CITIES}')();
const old=require('../tre3-lansi/sisat.json');
const places=CITIES.tre.parts.map(id=>require('../'+id+'/alue.json'));
const T=makeEngine(joinCity('tre',places)),S=T.create(),W=S.W;
const roads=require('../tiet3/reitit.json'),gates=require('../tiet7/liittymat.json');
const data=R.prepare(T,W,[old,pack],roads,CITIES,gates);
// Paikkasopimus 12. Järjestys, käännökset ja sisustaminen eivät saa
// siirtää vanhaa kirjoituspaikkaa. Vertaa vanhat paikat ennen uuden mallin lisäämistä.
const coordinates=pack.rooms.map(r=>[pack.id,r.id,r.buildingId,r.level,r.door,
 r.size,r.entry,r.stairs,r.zones.map(z=>[z.id,z.box,z.at]).sort()]).sort();
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(coordinates)).digest('hex'),
 'b621ebab5fd1fcfd2c5fd8a76a933147962b22a48777aafb0d709cb4db25b4e7','Paikkatunnus tai muistiinpanon ankkuri muuttui');
const rooms=R.roomsOf(pack,pack.id,'tre'),prior=R.roomsOf(old,old.id,'tre');
assert.equal(prior.length,30);
assert.equal(rooms.length,73);
assert.deepEqual(T.city.bounds,[-600,0,1800,1200]);
assert.deepEqual(require('./rakenna.cjs'),pack);
assert(fs.statSync(__dirname+'/sisat.json').size<512*1024);
unique([...rooms,...prior].map(r=>r.id),'kerrostunnukset');
unique(rooms.map(r=>JSON.stringify(r.items)),'sisustukset');
unique(rooms.map(r=>r.name),'nimet');
const buildings=new Map();
for(const room of rooms){
 const key=room.buildingId;
 assert(/^tre12-[a-z]+$/.test(key)&&Number.isInteger(room.level)&&room.level>=0);
 if(!buildings.has(key))buildings.set(key,[]);
 buildings.get(key).push(room);
}
const street=[...rooms.filter(r=>r.level===0),...prior];
assert.equal(street.length,66);
assert.equal(buildings.size,36);
unique(street.map(r=>r.door.join(',')),'ulko-ovet');
for(const r of street){
 assert(W.free(...r.door,.62),r.id);
 for(const p of street)if(p.id!==r.id)assert(dist(r.door,p.door)>3.5,r.id);
}
// Puolen metrin lisävara metrin pituisen akseliaskeleen keskipisteessä.
// 0,64 m > hypot(0,32 m, 0,50 m). Reunat eivät kierrä ruudun toiselle laidalle.
function streetPaths(){
 const {left,top,N,H,index}=T;
 const seen=new Uint8Array(N*H),q=new Int32Array(N*H);
 q[0]=index(...places[0].spawn);seen[q[0]]=1;
 let n=1;
 for(let i=0;i<n;i++){
  const j=q[i];
  for(const k of [j-1,j+1,j-N,j+N]){
   if(seen[k])continue;
   seen[k]=2;
   const x=k%N+left+.5,z=Math.floor(k/N)+top+.5;
   if(x<left+2||z<top+2||x>left+N-2||z>top+H-2||!W.free(x,z,.64))continue;
   seen[k]=1;q[n++]=k;
  }
 }
 for(const r of rooms.filter(r=>!r.level)){
  assert(r.door.every(x=>x-Math.floor(x)===.5));
  assert.equal(seen[index(...r.door)],1,r.id);
 }
 console.log('Asemalta kaikkien uusien ovien luo, vapaita ruutuja',n);
}
streetPaths();
const api=(s,save,d=data)=>s.trip=R.state(T,s,d,save?.retki,null);
function save(s){
 const state=JSON.parse(JSON.stringify(s.dump()));
 assert(T.okSave(state));
 return state;
}
function approach(r,d=data){
 const [x,z]=r.door;
 Object.assign(S.P,{x,z});S.trip=null;
 const t=api(S,null,d),a=t.nearby();
 assert(a&&a.kind==='door'&&a.o.id===r.id,r.id);
 t.enter(a.o);
 return t;
}
function leave(t,r){
 assert.equal(t.nearby()?.kind,'out',r.id);
 t.leave();assert(!t.local());
 assert.deepEqual([S.P.x,S.P.z],r.door);
}
function restore(t,r,full=false){
 const snapshot=save(S);
 assert.equal(snapshot.retki.inside.id,r.id);
 if(full){
  const copy=T.create(snapshot),local=api(copy,snapshot);
  assert.equal(local.inside.id,r.id);
  assert.deepEqual([copy.P.x,copy.P.z],r.door);
 }
 const restored=api(S,snapshot);
 assert.equal(restored.inside.id,r.id);assert(restored.found.has(r.id));
 // JSON muuntaa -0:n nollaksi. Suunta ja koordinaatit säilyvät samoina.
 assert(['x','z','a'].every(k=>restored.person[k]===t.person[k]));
 return restored;
}
// Vanhan paketin tallenne ennen uutta kerrosdataa, palautus molempien kanssa.
const legacy=R.prepare(T,W,[old],roads,CITIES,gates);
for(const [i,r]of prior.entries()){
 const t=approach(r,legacy);leave(restore(t,r,i===0),r);
}
console.log('30 vanhaa ovea, V1 ja paluu OK');
let steps=0,hops=0,visited=0;
function walk(t,points){
 for(const [x,z]of points){
  const pos=t.person;
  let ticks=0;
  while(Math.hypot(x-pos.x,z-pos.z)>.024){
   const dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz);
   const dt=Math.min(1/40,d/3.25);
   S.step(dt,{lx:dx/d,ly:-dz/d});steps++;
   assert(++ticks<700,t.inside.id+' este '+[pos.x,pos.z]+' -> '+[x,z]);
  }
 }
}
// Portaiden valinta ja animaatio kuuluvat yhteiseen käyttöliittymään.
// Testi käyttää pelin enter-metodia ja valitun kerroksen saapumispistettä.
function change(t,next){
 const from=t.inside;
 assert.equal(from.buildingId,next.buildingId);
 assert(dist([t.person.x,t.person.z],from.stairs)<.05);
 assert.deepEqual(from.stairs,next.stairs);
 const [x,z]=next.stairs;
 assert(R.free(next,x,z,1.1));
 t.enter(next,{x,z,a:t.person.a});hops++;
 assert.equal(t.inside.id,next.id);assert.deepEqual([t.person.x,t.person.z],[x,z]);
}
for(const levels of buildings.values()){
 levels.sort((a,b)=>a.level-b.level);
 const [ground]=levels;
 assert.equal(ground.level,0);
 let t=approach(ground);
 const routes=new Map();
 for(const [i,r] of levels.entries()){
  assert.equal(r.level,i);assert.deepEqual(r.door,ground.door);
  assert.equal(Boolean(r.stairs),levels.length>1);
  geometry(r);const route=paths(r);routes.set(r.id,route);
  if(i){change(t,r);walk(t,route(r.stairs).reverse())}
  for(const zone of r.zones){
   const points=route(zone.at);walk(t,points);visited++;
   if(zone===r.zones[0])t=restore(t,r,r.id===rooms[1].id);
   walk(t,points.reverse());
  }
  if(r.stairs){
   walk(t,route(r.stairs));
   t=restore(t,r);
  }
 }
 if(levels.length>1){
  for(const r of levels.slice(0,-1).reverse())change(t,r);
  walk(t,routes.get(ground.id)(ground.stairs).reverse());
 }
 leave(t,ground);
}
assert.equal(visited,283);assert.equal(hops,74);
console.log('OK',buildings.size,'uutta ovea,',rooms.length,'tasoa,',visited,'huonetta,',hops,'porrassiirtymää,',steps,'peliaskelta');
