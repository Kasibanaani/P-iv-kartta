// Vanhat lähtöpisteet eivät saa hävitä, vaikka vanha reuna jää keskelle kaupunkia.
const fs=require('node:fs'),assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {CITIES,TILES,INDOORS,makeEngine,joinCity,densityFor}=Function(code+';return {CITIES,TILES,INDOORS,makeEngine,joinCity,densityFor}')();
const Retki=require('../retki.js'),Bike=require('../pyora/pyora.js'),Auto=require('../auto/auto.js');
const roads=require('../maailma/tiet3/reitit.json');
const load=k=>require('../maailma/'+k+'/alue.json');
const clone=x=>JSON.parse(JSON.stringify(x));
for(const [id,spec] of Object.entries(CITIES)){
 const keys=spec.parts,extra=keys.filter(k=>TILES[k].round===7);
 if(!extra.length)continue;
 const rooms=INDOORS.filter(k=>TILES[k].id===id).map(k=>require('../maailma/'+k+'/sisat.json'));
 const game=parts=>{
   const t=makeEngine(joinCity(id,parts.map(load)));
   const data=Retki.prepare(t,t.create().W,rooms,roads,CITIES);
   function open(save){
     const s=t.create(save);s.explore();s.priorDemo=save?.kokeilu||{};
     s.trip=Retki.state(t,s,data,save?.retki,Bike);
     s.car=Auto.create(s,id,save?.kokeilu?.auto);return s
   }
   return {t,data,open}
 };
 const old=game(keys.filter(k=>!extra.includes(k)&&TILES[k].round!==12)),next=game(keys);
 const {t,data}=next;
 assert.deepEqual(t.city.bounds,spec.bounds);
 assert.equal(keys.reduce((a,k)=>{const [l,u,r,b]=TILES[k].box;return a+(r-l)*(b-u)},0),id==='hki'?6000000:t.N*t.H);
 if(id==='hki'){assert(!t.create().W.free(0,-1000));assert(!t.create().W.free(-2000,5))}
 for(const size of [2048,4096]){const m=densityFor(t,size);assert(m>0&&t.N*t.H*m*m<=4500000&&Math.max(t.N,t.H)*m<=size)}
 for(const k of extra){
   const p=load(k);assert.equal(p.id,k);assert(fs.statSync(__dirname+'/../maailma/'+k+'/alue.json').size<=524288);
   assert(p.credit&&p.licenseUrl);assert.equal(new Set(p.links.map(l=>l.id)).size,p.links.length);
   for(const name of TILES[k].via){
     const a=p.links.find(l=>l.id===name);
     assert(a&&keys.filter(q=>q!==k).some(q=>load(q).links.some(b=>b.id===name&&b.x===a.x&&b.z===a.z)),k+' '+name);
   }
 }
 const gates=t.city.links.filter(p=>p.entry);
 assert.equal(gates.length,id==='tre'?2:1);
 for(const g of gates){
   const [x,z,a]=g.entry;
   assert(g.entry.length===3&&Number.isFinite(x+z+a));
   const s=next.open();Object.assign(s.P,{x,z});
   const car=Auto.create(s,id,{v:1,city:id,x,z,a,riding:true});
   assert(car.riding()&&car.toggle()&&car.canEnter(),g.id+' tulo ja poistuminen');
 }
 assert.deepEqual(data.routes.map(r=>r.link),old.data.routes.map(r=>r.link));
 const prev=old.open();prev.foes[1].hp=0;prev.foes[1].dead=true;prev.pin=old.t.city.landmarks[0].id;
 prev.seen.add(prev.pin);assert(prev.car.toggle());
 const snap=clone(prev.dump()),s=next.open(snap);
 assert.equal(s.pin,prev.pin);assert(s.seen.has(prev.pin)&&s.car.riding());assert.deepEqual(s.car.save(),prev.car.save());
 const now=s.dump(),byId=new Map(now.foeIds.map((uid,i)=>[uid,i]));
 for(let j=0;j<snap.foeIds.length;j++){
   const key=snap.foeIds[j],i=byId.get(key);assert(Number.isInteger(i),key);
   assert.equal(now.foes[i][3],snap.foes[j][3],key)
 }
 assert(t.okSave(now)&&now.foeIds.length<=2000);assert(Buffer.byteLength(JSON.stringify(now))<524288);
 for(const road of old.data.routes)for(const mode of ['auto','pyora','jalka']){
   const q=old.open();
   if(mode==='auto')assert(q.car.toggle());
   if(mode==='pyora')assert(q.trip.toggle());
   assert(q.trip.depart(road));
   for(let i=0;i<80;i++)q.step(1/60,{ly:1});
   const d=clone(q.dump()),restored=next.open(d);
   assert(t.okSave(d)&&restored.trip.road.id===road.id);
   assert.equal(restored.trip.trip.d,q.trip.trip.d);assert(q.trip.trip.d>0);
   assert.equal(!!restored.trip.trip.auto,mode==='auto');
   assert.equal(!!restored.trip.cycling(),mode==='pyora');
   restored.trip.leave();assert(!restored.trip.local())
 }
 console.log('OK',id,t.N,t.H,'·',gates.map(g=>g.id),'· V1, auto, pyörä, jalka, matkoja',data.routes.length*3,'tavuja',Buffer.byteLength(JSON.stringify(now)))
}