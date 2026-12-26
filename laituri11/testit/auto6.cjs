// node testit/auto6.cjs [edellisen version index.html]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const Auto=require('../auto/auto.js'),B=require('../pyora/pyora.js'),Retki=require('../retki.js');
const Bots=require('../botit/botit.js'),V=require('../harjoitus/valineet.js');
const roads=require('../maailma/tiet3/reitit.json');
const open=file=>Function(fs.readFileSync(file,'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1]+';return {TJ,CITIES,INDOORS,TILES,joinCity,makeEngine}')();
const e=open(path.resolve(__dirname,'../index.html')),prev=process.argv[2]?open(process.argv[2]):e;
assert(!e.TJ.create().dump().kokeilu);
const run=(s,seconds,i)=>{for(let n=0;n<Math.round(seconds*60);n++)s.step(1/60,{...i})};
for(const [id,spec] of Object.entries(e.CITIES)){
 const parts=spec.parts.map(k=>require('../maailma/'+k+'/alue.json'));
 const t=e.makeEngine(e.joinCity(id,parts)),old=prev.makeEngine(prev.joinCity(id,parts.filter(p=>prev.CITIES[id].parts.includes(p.id))));
 const rooms=e.INDOORS.filter(k=>e.TILES[k].id===id).map(k=>require('../maailma/'+k+'/sisat.json'));
 const data=Retki.prepare(t,t.create().W,rooms,roads,e.CITIES);
 function build(save){
   const s=t.create(save);s.explore();s.priorDemo=save?.kokeilu||{};
   s.people=Bots.create(s,id,s.priorDemo.people);s.walkers=s.people.list();
   s.pack=V.city(s,s.priorDemo.pack);s.gear=s.pack.gear();
   s.trip=Retki.state(t,s,data,save?.retki,B);
   s.car=Auto.create(s,id,s.priorDemo.auto);return s
 }
 const orig=old.create();orig.explore();orig.hits=11;
 const v1=orig.dump();delete v1.kokeilu;
 const s=build(v1),p=s.P;
 assert.equal(s.hits,11);assert.equal(s.skill().at,22);
 assert(s.car.canEnter());assert(s.trip.bikeAction());assert(s.trip.parkedCar());
 assert(s.trip.toggle());assert(!s.car.canEnter());assert(s.trip.toggle());
 const a=build(v1);const memory=a.people.save(),start=a.car.pose(),bike=a.trip.bicycle();
 a.pack.select('puukko');a.gear=a.pack.gear();
 assert(a.car.toggle());assert(!a.trip.toggle());assert(!a.trip.parkedCar());
 a.step(1/60,{shot:{move:'spin'},ready:true});assert(!a.attack&&!a.aim);
 run(a,.35,{ly:-.32});assert(a.car.speed()>0&&a.car.speed()<13);
 const driven=a.dump();assert(t.okSave(driven));if(old.N===t.N&&old.H===t.H)assert(old.okSave(driven));else assert(t.okSave(orig.dump())&&old.okSave(orig.dump()));assert.deepEqual(memory,driven.kokeilu.people);
 const back=build(driven);assert(back.car.riding());assert.equal(back.car.speed(),0);
 assert.equal(back.pack.save().kind,'puukko');assert.equal(back.P.cd,0);
 assert.deepEqual(back.trip.bicycle(),bike);assert(back.car.toggle());
 const parked=back.car.pose(),saved=build(back.dump());
 assert(!saved.car.riding());assert(Math.hypot(parked.x-saved.car.pose().x,parked.z-saved.car.pose().z)<1e-5);
 assert(Math.hypot(start.x-parked.x,start.z-parked.z)>.02);
 assert(saved.trip.find('auto'));assert(saved.car.toggle());
 const automatic=build(v1);automatic.setCam(1,[2,2]);assert(automatic.car.toggle());
 run(automatic,.35,{ly:-.5});assert(automatic.car.speed()>0&&automatic.car.reversing());
 assert(automatic.P.x<start.x&&Math.cos(automatic.P.ta)<0);
 const hit=build(v1);assert(hit.car.toggle());
 const f=hit.foes.find(f=>!f.dead&&f.t==='raato');
 Object.assign(f,{x:start.x-2.26,z:start.z});
 run(hit,.35,{ly:-1});assert(f.dead&&hit.car.trails().length===1&&hit.car.reversing());
 const after=hit.dump();assert(t.okSave(after));if(old.N===t.N&&old.H===t.H)assert(old.okSave(after));assert.equal(hit.hits,11);
 const reload=build(after);assert(reload.foes[hit.foes.indexOf(f)].dead);
 assert(!reload.car.trails().length&&!reload.car.reversing());
 run(automatic,2,{});assert(automatic.car.speed()<.01);
 for(const road of data.routes){
   const q=build(v1);assert(q.car.toggle());
   // Kokeile matkatilaa suoraan kuten maantievalikon Lähde tielle.
   assert(q.trip.depart(road));assert(q.trip.trip.auto);assert(!q.car.riding());
   const piha=q.car.pose();
   run(q,6,{ly:1});
   assert(Math.abs(q.trip.person.mv-100/3.6)<1e-5);
   const d=q.trip.trip.d;assert(d>95&&d<170);assert(!q.trip.carToggle());
   const mid=build(q.dump());assert(mid.trip.trip.auto);assert.equal(mid.trip.trip.d,d);
   run(mid,2,{ly:-1});assert(mid.trip.trip.d<d-6&&mid.trip.person.drive<0);
   assert(Math.abs(mid.trip.person.a+Math.PI/2)<.001);
   run(mid,.5,{ly:-.4,lx:.3});assert(mid.trip.trip.side<0&&mid.trip.person.drive<0);
   const angled=mid.trip.person.a,restored=build(mid.dump());run(restored,.1,{});
   assert.equal(restored.trip.person.a,angled);assert.equal(restored.trip.person.mv,0);
   run(mid,1,{ly:.28});assert(mid.trip.person.mv>0&&mid.trip.person.mv<9);
   run(mid,2,{});assert.equal(mid.trip.person.mv,0);assert(mid.trip.carToggle());assert(mid.trip.carNear());
   const park=build(mid.dump());assert(park.trip.carNear());assert(park.trip.carToggle());
   park.trip.leave();assert(!park.trip.local());assert(!park.car.riding());
   assert(Math.hypot(piha.x-park.car.pose().x,piha.z-park.car.pose().z)<.01);
   console.log('OK',road.id,id,'100 km/h, matkan tallennus, pysäköinti ja paluu')
 }
 console.log('OK',id,'V1, kamera, auto ja pyörä, välineet ja erillinen pysäköinti')
}
