'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {create,swipe,sites,gems,springs,dist}=vm.runInNewContext(src+';({create,swipe,sites,gems,springs,dist})');
const step=(s,t=1,I={})=>{for(let i=0;i<Math.round(t*120);i++)s.step(1/120,I)};
for(const [x,z,id] of [[0,80,'down'],[0,-80,'up'],[50,0,'right'],[-50,0,'left']]){
 assert.equal(swipe(x,z,190),id);
 assert.equal(swipe(x,z,320),null)
}
const s=create();
step(s,.55,{steer:1});
assert.ok(s.C.c>.2&&s.P.x>2&&Math.abs(s.P.z-12.5)<.2,'kameran mukana korjautuva ohjaus');
step(s);const ang=s.C.c;step(s);assert.equal(s.C.c,ang);
s.align();step(s);assert.ok(Math.abs(s.C.c-s.P.ta)<.01);
const touch=create();step(touch,.45,{L:{x:50,y:45,x0:50,y0:126,seq:1}});
assert.ok(touch.P.z<11);
const events=[];
const v=create({cam:false},(name)=>events.push(name));
function goto(x,z){
 for(let i=0;i<2400;i++){
  const dx=x-v.P.x,dz=z-v.P.z,d=Math.hypot(dx,dz);
  if(d<.32){step(v,.24);return}
  v.step(1/120,{go:-dz/d,steer:dx/d});
  if(i%53===0)v.cast('down')
 }
 throw Error('reitti katkesi '+[x,z,v.P.x,v.P.z])
}
goto(0,4.4);assert.equal(v.lit,1);
goto(-6,-2);goto(-10,-7);v.cast();step(v,.64);assert.equal(v.lit,3);
goto(-4,-8);goto(5.5,-7.5);goto(10,-7.5);goto(12,-.5);v.cast();step(v,.64);
assert.ok(v.won);assert.equal(v.tamed,31);assert.equal(events.filter(x=>x==='win').length,1);
goto(12,5.9);goto(5.5,6.5);goto(0,6.5);
assert.equal(events.filter(x=>x==='win').length,1);
goto(-4,10);goto(-10,12);step(v,.48);
goto(-15,4);goto(-16,-5);goto(-10,-8);goto(-3,-13);goto(-1,-14);
goto(1,-15);goto(5.5,-15.6);goto(5.5,-8);goto(9,-7.5);goto(12,1);goto(14,8);step(v,.55);
assert.equal(v.found,63);assert.ok(events.includes('bounce'));assert.ok(events.includes('splash'));
const r=create(v.snapshot());assert.equal(r.found,63);assert.equal(r.lit,7);assert.ok(r.won);
assert.ok(r.mobs.every(e=>!e.hp));assert.equal(r.cam,false);
const wait=[];
const f=create({x:0,z:7.7},name=>wait.push(name));step(f,2);
assert.ok(wait.includes('warn')&&wait.includes('bump'));
assert.ok(f.P.z>8);assert.equal(f.lit,0);
const b=create({x:-11,z:-7});b.cast();step(b,.12);assert.equal(b.mobs[2].hp,1);b.cast();step(b,.5);assert.equal(b.mobs[2].hp,0);
const edge=create();step(edge,6,{go:-1});assert.ok(edge.P.z<=17.601);
console.log('OK · kulku, kosketus, kamera, lenkki molempien siltojen yli, pörröt, kolme kukkaa, kuusi kiteen paikkaa, tallennus');
