// node laituri11/botit/testi.cjs
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const bots=require('./botit.js');
const create=(s,id,saved,seed=2)=>bots.create(s,id,saved,{seed});
const src=fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {makeEngine,joinCity,CITIES}=Function(src+';return {makeEngine,joinCity,CITIES}')();
const run=(b,seconds,hz=60)=>{for(let i=0;i<seconds*hz;i++)b.step(1/hz)};
const copy=s=>JSON.parse(JSON.stringify(s));
const player=3,trust=(b,i,j=player)=>b.save().actors[i].trust[j];
const visit=(s,p,dz=.3)=>{s.P.x=p.x;s.P.z=p.z+dz};
const ids=new Set();
for(const [id,spec] of Object.entries(CITIES)){
 const city=joinCity(id,spec.parts.map(k=>require('../maailma/'+k+'/alue.json')));
 const t=makeEngine(city),s=t.create(),before=s.dump(),b=create(s,id);
 assert.equal(create(s,'tarina'),null);assert.equal(create({...s,drill:{}},id),null);
 assert.equal(b.list().length,3);assert.equal(b.near()?.id,b.list()[0].id);
 for(const p of b.list()){
   assert(!ids.has(p.id));ids.add(p.id);
   assert.match(p.color,/^#[0-9a-f]{6}$/i);assert(p.name);assert(s.W.sight(s.P,p))
 }
 // Pelaaja ei tee mitään. Molempien vastausten pitää syntyä ilman käsikirjoitettua kellotapahtumaa.
 const start=b.save(),seen=new Set(),span=b.list().map(p=>[p.x,p.x]);
 for(let n=0;n<60*30;n++){
   b.step(1/30);
   for(const [i,p] of b.list().entries()){
     assert(s.W.free(p.x,p.z,.36));assert(Number.isFinite(p.a));
     assert.equal(p.line,'');seen.add(p.face);
     for(const q of b.list())if(q!==p)assert(t.DIST(p,q)>.72);
     span[i][0]=Math.min(span[i][0],p.x);span[i][1]=Math.max(span[i][1],p.x)
   }
 }
 assert(span.every(([a,z])=>z-a>6));assert(seen.has('happy')&&seen.has('neutral'));
 assert(b.save().actors.every(a=>!a.role));assert(b.journal().length);
 assert(b.save().actors.some((a,i)=>a.trust.some((v,j)=>v!==start.actors[i].trust[j])));
 assert(b.save().actors.every(a=>a.met<8));
 assert.deepEqual(s.dump(),before,'Ei muutoksia pelaajaan, vastustajiin tai V1-tallenteeseen');
 const replay=create(s,id);run(replay,60,120);assert.deepEqual(replay.save(),b.save());
 const away=create({...s,P:{x:-100,z:-100}},id);run(away,60);
 assert.deepEqual(away.journal(),[]);assert.deepEqual(away.save().actors.map(a=>a.trust),b.save().actors.map(a=>a.trust));
 // Sama maailma ilman näköyhteyttä. Puhe ja henkilökohtainen tieto eivät kulje esteen läpi.
 const blind=create({...s,W:{...s.W,sight:()=>false}},id);
 assert.equal(blind.near(),null);assert.equal(blind.talk(),'');run(blind,60);
 assert(blind.list().every(p=>!p.line));assert(blind.save().actors.every(a=>!a.met));
 const first=create(s,id);run(first,1.9);
 const snapshot=copy(first.save()),next=create(s,id,snapshot);
 assert.deepEqual(next.save(),snapshot);assert.deepEqual(next.list(),first.list());run(first,13);run(next,13,30);assert.deepEqual(next.save(),first.save());
 assert.deepEqual(create(s,id,{...snapshot,city:'eri'}).save(),start);
 for(const patch of [{t:Infinity},{trust:[0,3,4,7]},{words:'vieras'},{reply:20}]){
   const bad=copy(snapshot);Object.assign(bad.actors[0],patch);
   const fixed=create(s,id,bad).save();assert.deepEqual(fixed.actors.slice(1),snapshot.actors.slice(1));
   assert.equal(fixed.phase,snapshot.phase);assert.equal(fixed.ticks,snapshot.ticks);assert(fixed.actors[0].trust.every(v=>v>=1&&v<=10))
 }
 const responses=new Set();
 for(let i=0;i<3;i++){
   const a=create(s,id);visit(s,a.list()[i]);assert.equal(a.near(),a.list()[i]);
   const answer=a.talk();assert(answer);responses.add(answer);
   const state=a.save();assert.equal(answer,a.talk());assert.deepEqual(a.save(),state);
   assert(state.actors.every((row,k)=>k===i||row.trust[player]===start.actors[k].trust[player]))
 }
 if(id==='hki')assert.equal(responses.size,3);
 const cautious=create(s,id);visit(s,cautious.list()[2]);assert.match(cautious.talk(),/tilaa/);
 const pending=copy(cautious.save()),restored=create(s,id,pending);
 assert.deepEqual(restored.save(),pending);
 visit(s,restored.list()[2],3.4);run(restored,.2);assert(trust(restored,2)>trust(cautious,2));
 assert.match(restored.list()[2].line,/Kiitos/);run(restored,2);
 const known=create(s,id,copy(restored.save()));visit(s,known.list()[2]);
 assert.match(known.talk(),/Hei taas/);
 const blocked=create({...s,W:{...s.W,sight:()=>false}},id,pending);
 visit(s,blocked.list()[2],3.4);run(blocked,6);assert.equal(trust(blocked,2),trust(cautious,2));
 if(id==='hki'){
   const q=create(s,id);visit(s,q.list()[0]);assert.match(q.talk(),/seuraksi/);
   run(q,1);const mid=copy(q.save()),left=create(s,id,mid),stay=create(s,id,mid);
   run(stay,2);assert.match(stay.list()[0].line,/Kiitos/);
   visit(s,left.list()[0],4);run(left,2);assert(trust(stay,0)>trust(left,0));
   assert.equal(trust(left,0),start.actors[0].trust[player]);
   const altered=copy(start);altered.actors[2].trust[1]=10;
   const familiar=create(s,id,altered),strangers=create(s,id,start);
   Object.assign(s.P,t.start);run(familiar,7);run(strangers,7);
   assert.equal(strangers.list()[2].face,'neutral');assert.equal(familiar.list()[2].face,'happy');
   assert.notEqual(trust(strangers,1,2),trust(familiar,1,2))
 }
 const inside=create({...s,trip:{local:()=>true}},id);
 assert.equal(inside.near(),null);run(inside,2);assert.deepEqual(inside.save(),start);
 const cycling=create({...s,trip:{cycling:()=>true}},id);assert.equal(cycling.talk(),'');
 Object.assign(s.P,t.start);
 // Oikean V1-kentän muoto. Myös vanha, kesken jäänyt pyyntö ja suunnatut suhteet.
 const v1={v:1,city:id,part:.25,phase:3,actors:start.actors.map((a,i)=>{
   const {id,role,notes,uneasy,mood,moodTicks,...prior}=a;
   return {...prior,t:.31+i*.13,load:i+1,met:10,trust:[2,4+i,1,6+i]}
 })};
 Object.assign(v1.actors[0],{request:'listen',toPlayer:true,words:'listen',ttl:33,stop:33});
 const imported=create(s,id,copy(v1)),stable=imported.save();
 assert.equal(stable.v,2);assert.equal(stable.part,.25);assert.equal(stable.phase,3);
 for(let i=0;i<3;i++){
   for(const [k,v] of Object.entries(v1.actors[i]))assert.deepEqual(stable.actors[i][k],v,k);
   assert.equal(stable.actors[i].id,b.list()[i].id)
 }
 const missing=copy(v1);missing.actors[1]=null;missing.actors.push({});missing.actors[0].t=-100;
 const repaired=create(s,id,missing).save();
 assert.deepEqual(repaired.actors[2],stable.actors[2]);assert.deepEqual(repaired.actors[0].trust,v1.actors[0].trust);
 assert.equal(repaired.actors[1].id,start.actors[1].id);assert.equal(repaired.actors[0].t,start.actors[0].t);
 const fewer=copy(v1);fewer.actors.pop();
 assert.deepEqual(create(s,id,fewer).save().actors.slice(0,2),stable.actors.slice(0,2));
 const swapped=copy(stable);swapped.actors.reverse();assert.deepEqual(create(s,id,swapped).save(),stable);
 visit(s,imported.list()[0]);run(imported,1.2);assert.equal(trust(imported,0),8);
 // Aito V1-kuori, JSON-vienti ja kokonaan uusi maailmantila. Toista lähteet kummassakin järjestyksessä.
 const clues=b=>b.journal().filter(n=>n.id.endsWith(':notice')||n.id.endsWith(':rumour'));
 for(const seed of [0,1]){
   const game=t.create(),a=create(game,id,null,seed);
   assert(a.list().every(p=>p.face==='neutral'&&!p.line));assert.deepEqual(a.journal(),[]);
   assert(a.save().actors.every(r=>!r.role));
   const look=a.list().map(({name,color,id})=>({name,color,id}));
   const p=a.near();assert.equal(p.id,a.list()[0].id);
   const prior=a.save();assert.equal(a.act('talk',a.list()[1].id),'');assert.equal(a.act('muu'),'');
   assert.deepEqual(a.save(),prior);assert(a.act('talk',p.id));
   assert.equal(clues(a).length,1);assert.equal(clues(a)[0].kind,seed?'said':'seen');
   assert.equal(a.save().actors[0].role,seed?'rumour':'notice');
   assert(a.save().actors.slice(1).every(r=>!r.role));
   Object.assign(game,{exploring:true,priorDemo:{},people:a});
   const exported=copy(game.dump());assert(t.okSave(exported));assert.equal(exported.ver,1);
   assert.equal(exported.kokeilu.people.v,2);
   const restoredGame=t.create(exported),again=create(restoredGame,id,exported.kokeilu.people,1-seed);
   assert.deepEqual(again.save(),a.save());assert.deepEqual(again.journal(),a.journal());
   assert.deepEqual(again.list().map(({name,color,id})=>({name,color,id})),look);
   assert(again.talk());assert.equal(clues(again).length,1);
   const hesitant=create(restoredGame,id,copy(again.save()));
   const reply=hesitant.act('team');assert.match(reply,seed?/tarkistaa/:/tarpeeksi/);
   run(again,.1);visit(restoredGame,again.list()[1]);assert(again.talk());
   const entries=clues(again);assert.equal(entries.length,2);
   assert.equal(entries[0].kind,seed?'seen':'said');assert(entries[0].time>entries[1].time);
   const read=entries.find(n=>n.kind==='seen'),heard=entries.find(n=>n.kind==='said');
   assert.match(read.source,/ilmoituksen/);assert.match(read.text,/19/);assert(!read.uncertain);
   assert.match(heard.source,/kuulopuhe/);assert.match(heard.text,/kuudelta/);assert(heard.uncertain);
   assert.notEqual(read.personId,heard.personId);assert.equal(again.journal().length,2);
   const third=again.list()[2];visit(restoredGame,third);assert.match(again.talk(),/tilaa/);
   visit(restoredGame,third,3.5);run(again,.2);assert.equal(again.save().actors[2].role,'ordinary');
   assert.equal(clues(again).length,2);assert.equal(again.list()[2].face,'happy');
   run(again,6);
   for(const who of again.list()){visit(restoredGame,who);again.talk()}
   assert.deepEqual(clues(again),entries);
   const data=copy(again.save());data.actors[0].notes.injected=1;data.actors[1].words='keksittyä';
   const loaded=create(restoredGame,id,data);assert.deepEqual(clues(loaded),entries);
   assert(!loaded.journal().some(n=>n.id.endsWith('injected')));
   assert(!loaded.list().some(p=>p.line==='keksittyä'))
 }
 // Näkyvä varuste vaikuttaa kohtaamiseen, ei osumiin. Muisti ei perustu seinän takana olleeseen.
 Object.assign(s.P,t.start);
 const equipment=create(s,id),blockedGear=create({...s,W:{...s.W,sight:()=>false}},id);
 for(const gear of ['bat','knife','sling']){
   equipment.step(0,{gear});assert.equal(equipment.near().face,'fear');
   assert.equal(equipment.list()[1].face,'angry');
   assert(!equipment.choices().some(o=>o.id==='help'));
   assert.equal(equipment.act('team'),'');assert.match(equipment.talk(),/tyhjät/);
   blockedGear.step(.1,{gear});assert(blockedGear.list().every(p=>p.face==='neutral'));
   assert(blockedGear.save().actors.every(a=>!a.uneasy));assert.deepEqual(blockedGear.journal(),[])
 }
 assert.deepEqual(equipment.journal(),[]);assert(equipment.save().actors.every(a=>!a.role));
 equipment.step(.2,{gear:'none'});assert.equal(equipment.near().face,'sad');
 assert.doesNotMatch(equipment.talk(),/tyhjät/);
 const meeting=create(s,id);assert.match(meeting.act('team'),/tarpeeksi/);
 assert(meeting.act('help'));assert.equal(meeting.act('help'),'');assert(!meeting.save().actors[0].role);
 run(meeting,3);assert.equal(meeting.near().face,'happy');assert.equal(trust(meeting,0),8);
 assert.match(meeting.act('team'),/tauko/);run(meeting,3);assert(meeting.journal().some(m=>m.id.endsWith(':team')));
 assert.equal(meeting.act('team'),'');assert.equal(trust(meeting,0),10);
 const bye=create(s,id);bye.act('help');bye.act('leave');run(bye,4);
 assert.equal(trust(bye,0),5);assert(!bye.save().actors[0].role);
 const armedMid=create(s,id);armedMid.act('help');armedMid.step(.2,{gear:'bat'});
 assert(!armedMid.save().actors[0].role);assert.equal(trust(armedMid,0),5);
 const car=create({...s,car:{riding:()=>true}},id);
 assert.equal(car.near(),null);assert.deepEqual(car.choices(),[]);assert.equal(car.act('talk'),'');
 const invalid=create(s,id);invalid.step(NaN);invalid.step(-2);assert.deepEqual(invalid.save(),start);
 const perf=create(s,id),n=60*120,begin=performance.now();run(perf,n/60);
 const elapsed=performance.now()-begin,bytes=Buffer.byteLength(JSON.stringify(perf.save()));
 assert(bytes<2200);
 console.log(id,'OK ·',Array.from(responses).join(' / '),'·',bytes,'tavua ·',n,'askelta',elapsed.toFixed(1),'ms')
}
