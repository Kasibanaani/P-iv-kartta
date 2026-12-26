
// node laituri11/testit/retki.cjs
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const js=fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {makeEngine,joinCity,CITIES,TILES,INDOORS,HAS_ROADS,densityFor,TJ}=Function(js+';return {makeEngine,joinCity,CITIES,TILES,INDOORS,HAS_ROADS,densityFor,TJ}')();
const api=require('../retki.js');
const B=fs.existsSync(__dirname+'/../pyora/pyora.js')?require('../pyora/pyora.js'):null;
const load=id=>require('../maailma/'+id+'/alue.json');
const routeData=HAS_ROADS?require('../maailma/tiet3/reitit.json'):null;
const simple={id:'koe',name:'Koe',size:[8,7],entry:[2,2],floor:'wood',walls:[[3,0,3,3]],items:[['desk',4,1,.8,.6,'#446677'],['mat',2,2,.5,.5,'#336688']]};
const testBike={create:(v,[x,z])=>v||{x,z,a:0,riding:false},toggle(b){b.riding=!b.riding;return true},sync(b,p){if(b.riding)Object.assign(b,{x:p.x,z:p.z,a:p.a})},speed:b=>b.riding?20/3.6:null};
assert(!api.free(simple,3,2));assert(!api.free(simple,4,1));assert(api.free(simple,2,2));
const fake={id:'hki-tre',from:'hki-asema/toolonlahdenkatu',to:'tre/hatanpaa-etela',points:[[0,0],[300,400],[600,400]]};
assert.deepEqual(api.routeOf(fake,'hki').at(250),[150,200]);
assert.deepEqual(api.routeOf(fake,'tre').at(550),[150,200]);
const simulate=(s,n,I)=>{for(let j=0;j<n;j++)s.step(1/60,{...I})};
for(const [id,spec] of Object.entries(CITIES)){
 const parts=spec.parts.map(load),t=makeEngine(joinCity(id,parts)),s=t.create(),W=s.W;
 const packs=INDOORS.filter(k=>TILES[k].id===id).map(k=>require('../maailma/'+k+'/sisat.json'));
 const data=api.prepare(t,W,packs,routeData,CITIES);
 assert.equal(data.rooms.length,packs.length*30);
 assert.equal(new Set(data.rooms.map(r=>r.id)).size,data.rooms.length);
 const old=makeEngine(joinCity(id,parts.filter(k=>!TILES[k.id].base&&!TILES[k.id].round)));
 const prior=old.create(),uid=prior.dump().foeIds,mark=t.city.landmarks[1].id;
 prior.pin=mark;prior.seen.add(mark);prior.hits=5;
 const restored=t.create(prior.dump());
 assert.equal(restored.target().id,mark);assert.equal(restored.hits,5);
 assert.deepEqual(restored.dump().foeIds.slice(0,uid.length),uid);
 assert.deepEqual(restored.W.props.slice(0,prior.W.props.length),prior.W.props);
 for(const max of [2048,4096,8192]){
   const m=densityFor(t,max);
   assert(m>0&&m*t.N<=max&&m*t.H<=max&&m*m*t.N*t.H<=4500000)
 }
 for(const part of parts.filter(p=>TILES[p.id].base)){
   for(const label of TILES[part.id].via){
     const pt=part.links.find(l=>l.id===label);assert(pt);
     for(const dir of [-1,1]){
       const q=t.create();
       Object.assign(q.P,{x:pt.x-dir*1.8,z:pt.z,inv:20});
       simulate(q,65,{lx:dir,ly:0});
       assert((q.P.x-pt.x)*dir>1,label+' '+dir+' '+q.P.x);
       const back=t.create(q.dump());assert.equal(back.P.x,q.P.x)
     }
   }
 }
 const connect=(s,d,source=data,cycle=B)=>s.trip=api.state(t,s,source,d?.retki,cycle);
 const base=JSON.parse(JSON.stringify(s.dump()));
 const model={...simple,x:s.P.x,z:s.P.z,door:[s.P.x,s.P.z],kind:'door'};
 const training={rooms:[model],routes:[]};let r=connect(s,null,training,testBike);
 assert.equal(r.nearby().kind,'door');r.enter(model);simulate(s,60,{lx:1});assert(r.person.x<2.61&&r.person.x>2.4);
 assert.equal(s.P.x,base.x);assert.equal(s.P.z,base.z);assert.equal(s.dump().retki.inside.id,'koe');r.leave();
 const fresh=t.create(),u=connect(fresh,null,training,testBike);assert(u.toggle());
 const a=fresh.P.x,b=fresh.P.z;simulate(fresh,4,{ly:1,shot:{move:'left'}});
 assert(!fresh.attack);assert(Math.abs(Math.hypot(fresh.P.x-a,fresh.P.z-b)-20/3.6*4/60)<.0001);
 const x=fresh.dump(),re=t.create(x);assert(connect(re,x,training,testBike).cycling());assert(re.trip.toggle());
 if(B){
   const cycle=t.create(),obj=connect(cycle);assert(obj.bikeAction());assert(obj.toggle());
   simulate(cycle,4,{ly:1,shot:{move:'left'}});assert(!cycle.attack&&obj.cycling());
   const dump=cycle.dump(),next=t.create(dump);assert(connect(next,dump).cycling());assert(next.trip.toggle());
   const parked={...next.trip.bike};simulate(next,8,{lx:1});assert.deepEqual(next.trip.bike,parked)
 }
 for(const room of data.rooms){
   const q=t.create();Object.assign(q.P,{x:room.x,z:room.z});r=connect(q);
   assert.equal(r.nearby()?.o.id,room.id);r.enter(room);
   const d=JSON.parse(JSON.stringify(q.dump()));assert(t.okSave(d),room.id);
   let next=t.create(d);const loc=connect(next,d);assert.equal(loc.inside.id,room.id);assert(loc.found.has(room.id));
   assert.equal(loc.nearby().kind,'out');loc.leave();
   assert.equal(next.P.x,room.x);assert.equal(next.P.z,room.z)
 }
 for(const road of data.routes){
   const q=t.create();Object.assign(q.P,{x:road.x,z:road.z});r=connect(q);
   assert.equal(r.nearby()?.o.id,road.id);r.depart(road);simulate(q,120,{ly:1});
   assert(Math.abs(r.trip.d-6.5)<.001);
   const d=JSON.parse(JSON.stringify(q.dump())),next=t.create(d);assert.equal(connect(next,d).trip.d,r.trip.d);
   assert(next.trip.arrive(road.id,false));assert(!next.trip.local());assert.equal(next.P.x,road.x)
 }
 console.log('OK',id,t.N+' × '+t.H,'m · V1, saumat, pyörä, ovet',data.rooms.length,'ja reitit',data.routes.length)
}
assert(!TJ.create().dump().retki);
if(B){
 for(const rank of [null,...TJ.ranks]){
   const s=TJ.practice(rank),before=TJ.create().dump(),r=s.trip=api.state(TJ,s,{routes:[],rooms:[]},null,B);
   assert.equal(r.bikeAction(),'Nouse pyörälle');
   assert(r.toggle());simulate(s,10,{ly:1,shot:{move:'left'}});
   assert(!s.attack&&r.cycling());assert(r.toggle());assert(!s.dump().retki);
   assert.equal(before.app,s.dump().app)
 }
 console.log('OK harjoituspyörä kaikilla tasoilla')
}
