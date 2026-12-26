// node laituri11/pyora/testi.cjs
// Moduuli ja pelin julkinen maailma. Ei kirjoita HTML:ää eikä selaimen tallennetta.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require('./pyora.js');
assert.equal(globalThis.LautturiPyora,B);
const copy=o=>JSON.parse(JSON.stringify(o));
const free=()=>true,point=()=>({x:0,z:0,a:0,ta:0});
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' ≠ '+b);
{
 const b=B.create(null,[1.6,0]),p=point();
 assert.deepEqual(Object.keys(b).sort(),['a','riding','x','z']);
 assert.equal(B.speed(b),null);assert(B.canUseBat(b));
 assert(!B.toggle(b,{...p,dead:1},free));
 assert(!B.toggle(b,{...p,x:-1},free));
 assert(!B.toggle(b,p,x=>x<.5||x>1.1)); // seinä välissä
 assert.deepEqual(p,point());assert.equal(b.riding,false);
 assert(B.toggle(b,p,(x,z,r)=>r===.32));
 assert.equal(B.speed(b),20/3.6);assert(!B.canUseBat(b));
 assert.deepEqual([p.x,p.z,p.a,p.ta],[b.x,b.z,b.a,b.a]);
 Object.assign(p,{x:-36,z:42,a:0});B.sync(b,p);
 const last=copy([b,p]);
 assert(!B.toggle(b,p,()=>false));assert.deepEqual([b,p],last);
 assert(B.toggle(b,p,(x,z)=>z<=42));assert(p.z<42); // toisella puolella tilaa
 const parked={x:-36,z:42,a:0,riding:false};
 assert.deepEqual(b,parked);assert(B.canUseBat(b));assert.equal(B.speed(b),null);
 p.x+=100;B.sync(b,p);assert.deepEqual(b,parked);
 const old=copy(b),restored=B.create(old,[0,0]);assert.deepEqual(restored,parked);
 assert.notEqual(old,restored);
 for(const bad of [null,{}, {...b,a:NaN},{...b,x:Infinity},{...b,riding:'false'}])
   assert.deepEqual(B.create(bad,[1,2]),{x:1,z:2,a:-Math.PI/2,riding:false});
 console.log('OK · nouto, vapaa kulkureitti, jalkautuminen, mailalukko ja pysyvä sijainti')
}
{
 const pulses=[],tab={navigator:{vibrate:value=>pulses.push(value)}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/pyora.js','utf8'),tab);
 const api=tab.LautturiPyora,b=api.create(null,[0,0]),p=point();
 api.feedback(b,false);api.feedback(b,true);
 api.toggle(b,p,free);api.feedback(b,true);
 assert.equal(pulses.length,2);assert.notDeepEqual(pulses[0],pulses[1]);
 delete tab.navigator.vibrate;api.feedback(b,true);
 tab.navigator.vibrate=()=>{throw Error('Värinä estetty')};api.feedback(b,true);
 const ops=[],c={};
 for(const k of ['save','restore','translate','rotate','beginPath','moveTo','lineTo','ellipse','stroke','fill'])
   c[k]=(...args)=>{assert(args.every(Number.isFinite));ops.push([k,...args])};
 for(const riding of [true,false]){
   b.riding=riding;const snap=copy(b);api.draw(c,b,1.5);
   assert.equal(ops[0][0],'save');assert.equal(ops.at(-1)[0],'restore');
   assert(ops.filter(o=>o[0]==='ellipse').length>=6);assert.deepEqual(copy(b),snap);ops.length=0
 }
 console.log('OK · selainvienti, Canvas 2D, värinä sallittuna ja estettynä')
}

const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const src=html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {TJ,CITIES,makeEngine,joinCity}=Function(src+';return {TJ,CITIES,makeEngine,joinCity}')();
function drive(s,b,n,hz=60){
 for(let i=0;i<n;i++){
   const p=s.P,d=B.speed(b)/hz;
   p.x+=d*Math.cos(p.a);p.z+=d*Math.sin(p.a);
   s.W.resolve(p,.32);B.sync(b,p)
 }
}
function roundtrip(T,s,b,spawn){
 const rec=copy({...s.dump(),bike:b});assert(T.okSave(rec));
 const next=T.create(rec),bike=B.create(rec.bike,spawn);
 assert.deepEqual(bike,b);assert.equal(next.hits,s.hits);assert.equal(next.stage,s.stage);
 assert.equal(next.P.x,s.P.x);assert.equal(next.P.z,s.P.z);
 return [next,bike]
}
for(const hz of [30,60,120]){
 const s=TJ.create();Object.assign(s.P,{x:368,z:212});
 const b=B.create(null,[368,212]);assert(B.toggle(b,s.P,s.W.free));
 s.P.a=Math.PI/2;drive(s,b,hz,hz);
 close(b.z-212,20/3.6);close(b.x,368)
}
{
 const s=TJ.create();Object.assign(s.P,{x:364.1,z:201.65});
 const b=B.create(null,[s.P.x,s.P.z]);assert(B.toggle(b,s.P,s.W.free));
 drive(s,b,60);assert(b.z>201&&b.z<201.65); // Rautatientorin penkki
 assert.equal(b.z,s.P.z);assert(B.toggle(b,s.P,s.W.free));assert(B.toggle(b,s.P,s.W.free));
 console.log('OK · 20 km/h (30, 60 ja 120 Hz), esteeseen pysähtyminen ja uusi nouto')
}
function area(T,id,parts=[]){
 const spawn=[T.start.x+1.57,T.start.z+.48];
 const old=T.create();old.hits=22;if(!T.city)old.stage=1;
 const save=copy(old.dump());delete save.bike;assert(T.okSave(save));
 const s=T.create(save),b=B.create(save.bike,spawn);
 assert(!b.riding&&B.canMount(b,s.P,s.W.free));assert.equal(s.hits,22);
 assert(B.toggle(b,s.P,s.W.free));drive(s,b,3);
 const [r,rb]=roundtrip(T,s,b,spawn);assert(rb.riding);assert(B.toggle(rb,r.P,r.W.free));
 const [walk,parked]=roundtrip(T,r,rb,spawn);assert(!parked.riding);
 const before=copy({...walk.dump(),bike:parked});
 for(const rank of [null,T.ranks.at(-1)]){
   const practice=T.practice(rank),trial=B.create(null,spawn);
   assert(B.toggle(trial,practice.P,practice.W.free));drive(practice,trial,6);
   assert(B.toggle(trial,practice.P,practice.W.free));assert.notDeepEqual(trial,parked);
   assert.deepEqual(copy({...walk.dump(),bike:parked}),before)
 }
 assert(B.toggle(parked,walk.P,walk.W.free));
 if(id==='tre'){
   // Tarkan kosketuskohdan pyöristys ei saa lukita ajajaa satulaan.
   const r=T.practice(null),test=B.create(null,spawn);
   assert(B.toggle(test,r.P,r.W.free));r.P.a=0;drive(r,test,90);
   assert(B.toggle(test,r.P,r.W.free));assert(B.toggle(test,r.P,r.W.free))
 }
 const links=parts.flatMap(t=>t.links),done=new Set();
 for(const {x,z,id:key} of links){
   if(done.has(key)||links.filter(l=>l.id===key&&l.x===x&&l.z===z).length!==2)continue;
   done.add(key);
   const test=T.create();Object.assign(test.P,{x:x-2,z});
   const bike=B.create(null,[x-2,z]);
   assert(B.toggle(bike,test.P,test.W.free));test.P.a=0;drive(test,bike,44);
   assert(bike.x>x+1,key);
   const [back,same]=roundtrip(T,test,bike,spawn);
   back.P.a=Math.PI;drive(back,same,44);assert(same.x<x-1,key);
   assert(B.toggle(same,back.P,back.W.free));roundtrip(T,back,same,spawn)
 }
 if(parts.length>1)assert(done.size>0);
 console.log('OK ·',id,'V1, paluu pyörällä ja jalkaisin, harjoituksen eristys, edestakaiset liitokset',done.size)
}
area(TJ,'tarina');
for(const [id,city] of Object.entries(CITIES)){
 const parts=city.parts.map(name=>require('../maailma/'+name+'/alue.json'));
 area(makeEngine(joinCity(id,parts)),id,parts)
}
