'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {create,dist,camps,paths,sites,point,pose,attacks,batGesture,world,trail,level,wet,deck,newKey}=vm.runInNewContext(code+';({create,dist,camps,paths,sites,point,pose,attacks,batGesture,world,trail,level,wet,deck,newKey})');
const {hypot}=Math;
assert.equal(newKey,'pandaseikkailu.kajokoski.v2');
assert.equal(batGesture(0,0,110,false,true).move,'left');
assert.equal(batGesture(0,0,110,true,true),null);
assert.equal(batGesture(63,0,120,true,true).spinDir,1);
assert.equal(batGesture(-72,0,220,true,true).spinDir,-1);
assert.equal(batGesture(0,-57,120,true,true).move,'up');
assert.equal(batGesture(0,74,155,true,true).move,'down');
assert.equal(batGesture(57,0,321,true,true),null);
for(const [move,style] of Object.entries(attacks)){
 const p={move,side:-1};
 const a=pose(p,style.beat),b=pose(p,style.cycle);
 assert.ok(Object.values(a).every(Number.isFinite));
 assert.ok(Math.abs(a.yaw-b.yaw)>.23,move);assert.ok(Math.abs(b.yaw-.98)<.01)
}
const s=create({cam:true});
function step(g,t,I={}){for(let j=0;j<Math.round(120*t);j++)g.step(1/120,I)}
step(s,4);assert.equal(s.P.hp,6);assert.equal(s.P.z,105);
step(s,.5,{L:{x:87,y:210,x0:16,y0:210,seq:1}});
assert.ok(s.P.x>1.75&&s.C.c>.2);step(s,1);
const c=s.C.c;step(s,1);assert.equal(s.C.c,c);s.align();step(s,1);
assert.ok(Math.abs(s.C.c-s.P.ta)<.02);
const face=create({x:0,z:94});
face.cast('up');step(face,.23);assert.equal(face.mobs[0].hp,3);
step(face,.1);assert.ok(!face.mobs[0].hp);
const back=create({x:0,z:90});
back.cast('left');step(back,.25);assert.equal(back.mobs[0].hp,3);
const survival=[],q=create({x:0,z:94,hp:1},t=>survival.push(t));
step(q,2);assert.ok(survival.includes('warn')&&survival.includes('return'));
assert.ok(dist(q.P,camps[0])<1);assert.equal(q.P.hp,6);q.travel(4);assert.equal(q.checkpoint,0);
const closed=create({x:16,z:-117});step(closed,1);assert.equal(closed.lit,0);assert.ok(!closed.clear(3));
let count=0;world.nearby(0,105,26,()=>count++);
assert.ok(count>0&&count<world.objects.length/10);
assert.ok(deck(45,1)&&!wet(45,1));assert.ok(level(-38,-85)>3);
console.log('OK · eleet, kamera, osumahetket, suunta, suoja, leiri, aluerajaus',count,'/',world.objects.length);
const ev=[];
const v=create({cam:false},(type)=>ev.push(type));
function tick(sec,input={}){
 for(let i=0;i<Math.round(sec*90);i++)v.step(1/90,input)
}
function advance(dest,guard=false){
 const goal=point(...dest);
 for(let j=0;j<90*52;j++){
  const e=v.mobs.filter(q=>v.live(q)&&q.hp&&dist(q,v.P)<(guard?10:6.1)).sort((a,b)=>dist(a,v.P)-dist(b,v.P))[0];
  if(!e&&dist(v.P,goal)<.32){tick(.18);return}
  const target=e||goal,dx=target.x-v.P.x,dz=target.z-v.P.z,d=hypot(dx,dz)||.001;
  let input={steer:dx/d,go:-dz/d};
  if(e&&d<2.8){
   if(v.P.cd<.04)v.cast(e.kind===3&&v.hits>=5?'spin':'up');
   if(d<1.96){input.steer*=.26;input.go*=.26}
  }
  v.step(1/90,input)
 }
 throw Error('Pysähtyi: '+JSON.stringify([dest,v.snapshot(),ev.slice(-10)]))
}
function route(path){for(const o of path)advance(o)}
route(paths[0]);advance([-92,46],true);
assert.equal(v.lit,1);
route(paths[2]);advance([-51,-77],true);
assert.equal(v.lit,5);
route(paths[3]);route(paths[1]);advance([99,13],true);assert.equal(v.lit,7);
route(paths[5]);advance([16,-117],true);
assert.equal(v.lit,15);assert.ok(v.won);assert.equal(ev.filter(n=>n==='win').length,1);

const won=create(v.snapshot());assert.ok(won.won);assert.equal(won.lit,15);assert.equal(won.visited,31);
console.log('OK · kolme sinettiä ja Kuunportti',v.t.toFixed(1),'s');
route([[14,-92],[-16,-89],[-25,-120],[-16,-89],[-51,-77],[-66,-51],[-72,-18],[-113,-51],[-72,-18],[-99,13],[-129,24],[-99,13],[-92,46],[-71,53],[-85,91],[-71,53],[-49,68],[-24,67],[0,70],[0,87],[-37,117],[0,87],[0,70],[24,62],[51,62],[58,97],[51,62],[69,33],[99,13],[94,-20],[138,-28],[94,-20],[66,-51],[48,-79],[84,-92],[48,-79],[14,-92],[-16,-89],[-51,-77],[-25,-50],[-12,-21],[7,-32]]);
assert.equal(v.found,511);assert.equal(v.maxhp(),9);assert.equal(ev.filter(n=>n==='win').length,1);

route([[-12,-21],[2,2],[-39,-4],[2,2],[41,1],[69,1]]);
const restored=create(v.snapshot());
assert.equal(restored.found,511);assert.ok(restored.mobs.every(e=>!e.hp));
restored.travel(1);assert.equal(restored.checkpoint,1);assert.equal(restored.P.hp,9);
console.log('OK · kaikki varjot, kaikki murtokivet, paluu ja v2-tallennus',v.t.toFixed(1),'s');
