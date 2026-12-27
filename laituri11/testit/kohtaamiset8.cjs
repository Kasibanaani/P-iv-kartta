'use strict';
// node testit/kohtaamiset8.cjs [edellisen Lautturin kansio]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const here=path.resolve(__dirname,'..');
const old=process.argv[2]?path.resolve(process.argv[2]):null;
const load=dir=>Function(fs.readFileSync(path.join(dir,'index.html'),'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1]+';return {TJ,makeEngine,joinCity,CITIES}')();
const game=load(here),prev=old?load(old):game;
const Bots=require('../botit/botit.js'),V=require('../harjoitus/valineet.js');
const engine=(g,id)=>g.makeEngine(g.joinCity(id,g.CITIES[id].parts.map(k=>require('../maailma/'+k+'/alue.json'))));
assert(!game.TJ.create().dump().kokeilu);
assert(game.TJ.okSave(prev.TJ.create().dump()));
for(const id of ['hki','tre','jyv']){
 const current=engine(game,id),before=old?engine(prev,id):current;
 const prior=before.create();prior.explore();
 const people=(old?require(path.join(old,'botit','botit.js')):Bots).create(prior,id,null);
 const data=people.save();
 data.v=1;data.phase=3;data.part=.25;
 if(!old){
   delete data.seed;delete data.ticks;
   data.actors=data.actors.map(({id,role,notes,uneasy,mood,moodTicks,...row})=>row)
 }
 const ids=people.list().map(n=>n.id);
 for(let i=0;i<3;i++){
   const a=data.actors[i];a.trust[3]=i+6;a.met|=8;
   a.t=[.22,.36,.45][i]
 }
 const snap=prior.dump();snap.kokeilu={people:data};
 snap.hits=41;snap.seen=[before.city.landmarks[0].id];snap.pin=snap.seen[0];
 assert(before.okSave(snap));assert(current.okSave(snap));
 const s=current.create(snap);s.explore();s.priorDemo=snap.kokeilu;
 s.people=Bots.create(s,id,data);s.pack=V.city(s);
 const rows=s.people.save().actors;
 assert.deepEqual(s.people.list().map(n=>n.id),ids);
 const wrong=structuredClone(data);wrong.actors[1].t=80;
 const other=Bots.create(s,id,wrong).save().actors;
 for(let i=0;i<3;i++){
   assert.deepEqual(rows[i].trust,data.actors[i].trust);assert.equal(rows[i].met,data.actors[i].met);
   assert.equal(rows[i].t,data.actors[i].t);if(i!==1)assert.deepEqual(other[i].trust,rows[i].trust)
 }
 s.calm=true;s.emptyHands=true;
 const positions=()=>s.foes.map(f=>[f.x,f.z,f.st,f.hp]);
 const staticFoes=positions(),hits=s.hits;
 for(let i=0;i<60;i++)s.step(1/60,{shot:{move:'spin'},ready:true});
 assert.deepEqual(positions(),staticFoes);assert.equal(s.hits,hits);assert(!s.attack&&!s.want&&!s.aim);
 const point=JSON.parse(JSON.stringify(s.dump()));
 assert(point.kokeilu.emptyHands&&point.kokeilu.calm);
 assert(point.seen.includes(snap.pin));assert.equal(point.pin,snap.pin);
 assert(current.okSave(point));assert.equal(point.ver,1);assert.equal(point.kokeilu.people.v,2);
 assert(Buffer.byteLength(JSON.stringify(point))<500000);
 assert.deepEqual(Bots.create(s,id,point.kokeilu.people).save().actors.map(a=>a.trust),rows.map(a=>a.trust));
 s.emptyHands=s.calm=false;s.step(1/60,{shot:{move:'spin'}});assert(s.attack);
 console.log('OK',id,old?'aiempi V1':'V1','tunnukset, yksittäinen vioittunut rivi, luottamus, eteneminen, rauhallinen koe ja paluu')
}
