// node laituri11/botit/testi.cjs
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {create}=require('./botit.js');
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
     if(p.line)seen.add(p.line);
     for(const q of b.list())if(q!==p)assert(t.DIST(p,q)>.72);
     span[i][0]=Math.min(span[i][0],p.x);span[i][1]=Math.max(span[i][1],p.x)
   }
 }
 assert(span.every(([a,z])=>z-a>6));assert(seen.size>3);
 assert(b.save().actors.some((a,i)=>a.trust.some((v,j)=>v!==start.actors[i].trust[j])));
 assert(b.save().actors.every(a=>a.met<8));
 assert.deepEqual(s.dump(),before,'Ei muutoksia pelaajaan, vastustajiin tai V1-tallenteeseen');
 const replay=create(s,id);run(replay,60,120);assert.deepEqual(replay.save(),b.save());
 const away=create({...s,P:{x:-100,z:-100}},id);run(away,60);
 assert.deepEqual(away.save().actors.map(a=>a.trust),b.save().actors.map(a=>a.trust));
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
   assert.deepEqual(create(s,id,bad).save(),start)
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
 assert.match(known.talk(),/Kuunteletko/);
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
   assert.match(strangers.list()[2].line,/yksin/);
   assert.match(familiar.list()[2].line,/mielelläni/)
 }
 const inside=create({...s,trip:{local:()=>true}},id);
 assert.equal(inside.near(),null);run(inside,2);assert.deepEqual(inside.save(),start);
 const cycling=create({...s,trip:{cycling:()=>true}},id);assert.equal(cycling.talk(),'');
 Object.assign(s.P,t.start);
 const perf=create(s,id),n=60*120,begin=performance.now();run(perf,n/60);
 const elapsed=performance.now()-begin,bytes=Buffer.byteLength(JSON.stringify(perf.save()));
 assert(bytes<1600);
 console.log(id,'OK ·',Array.from(responses).join(' / '),'·',bytes,'tavua ·',n,'askelta',elapsed.toFixed(1),'ms')
}
