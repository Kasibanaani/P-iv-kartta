// Oikea kaupunkimoottori ja kokeen rajat. Ei paikallista tallennustilaa.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const trial=require('../botit/koe.js'),bots=require('../botit/botit.js'),play=require('../botit/toiminta.js'),gear=require('../harjoitus/valineet.js');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const read=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const {makeEngine,joinCity,CITIES,Pelitilat}=Function(read('engine')+read('pelitilat')+';return {makeEngine,joinCity,CITIES,Pelitilat}')();
const make=id=>makeEngine(joinCity(id,CITIES[id].parts.map(k=>require('../maailma/'+k+'/alue.json'))));
const makeGame=(engine,id,koe='arki',story=false,seat=0)=>{
 const s=engine.create();s.explore();
 Pelitilat.prepare(s,{story,level:0});
 s.pack=gear.city(s);s.emptyHands=true;
 s.people=koe?trial.create(s,{koe,seat}):bots.create(s,id,undefined,{seed:2710});
 s.walkers=s.people.list();
 s.voima=play.create(s,{random:()=>.75,template:s.trialFoe});s.people.step(0);
 return s
};
const advance=(s,sec,hz=60)=>{
 for(let i=0;i<sec*hz;i++){s.step(1/hz,{});s.people.step(1/hz)}
};
const seen=(s,i=0)=>s.people.inspect().people[i];
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const readRun=(mode,opts)=>Pelitilat.read('?tila='+mode+'&kaupunki=hki&vihut=3&'+opts);
assert(!readRun('tarina','koe=arki').koe);
assert(!readRun('vapaa','koe=constructor').koe);
assert.equal(readRun('vapaa','koe=risti&paikat=10').seat,0);
assert.equal(readRun('vapaa','koe=risti').level,0);
for(const id of Object.keys(trial.plans)){
 const key='koe='+id+'&paikat=2';
 const run=readRun('hiekkalaatikko',key);
 assert.deepEqual(run,{city:'hki',story:false,level:0,label:'Hiekkalaatikko',koe:id,seat:2});
 assert.deepEqual(readRun('vapaa',key),run);
}
assert.equal(readRun('hiekkalaatikko','').koe,'arki');
assert.equal(readRun('hiekkalaatikko','koe=constructor').koe,'arki');
assert.equal(readRun('tarina','koe=palo').label,'Tarina');
assert.equal(readRun('vapaa','').label,'Vapaa');
const w={P:{x:0,z:0},W:{sight:()=>true,free:()=>true}};
const blind=trial.create({...w,W:{...w.W,sight:()=>false}},{koe:'arki'});
blind.signal('fire');blind.signal('east');
assert(!blind.near());assert(blind.list().every(p=>!p.fire&&!p.playerSeen));
assert(blind.list().some(p=>p.noise));assert(blind.list().every(p=>!p.friends.length));
const scene=trial.create(w,{koe:'arki'});
scene.signal('fire');const onni=scene.list()[1];assert(onni.fire);assert(!scene.list()[0].fire);
scene.step(3.2);assert.equal(onni.surprise,0);
assert.equal(scene.signal('fire'),false);assert.equal(onni.surprise,0);
onni.a=Math.atan2(scene.scene().burn.z-onni.z,scene.scene().burn.x-onni.x);
scene.signal('grow');assert(onni.surprise>.6);assert.equal(onni.fire.level,2);
assert.equal(onni.memory.filter(m=>m.text==='Huomasin tulen.').length,1);
scene.signal('out');assert(!onni.fire);
scene.signal('fire');assert.equal(onni.fire.id,2);
const practice=trial.create(w,{koe:'arki'});practice.signal('east');
assert(!practice.signal('west'));practice.step(7);
assert(practice.list().some(p=>p.known>.36||p.known>0&&p.i!==1));
const solo=trial.create(w,{koe:'arki'});solo.signal('fire');solo.step(1);solo.signal('out');solo.step(13);
assert(solo.list().every(p=>p.action.id==='job'));
// Samassa paikassa voi havaita zombin mutta olla näkemättä pelaajaa.
{
 const s={P:{x:0,z:0},W:{free:()=>true,sight:(from,to)=>!(from.i===1&&to===s.P)},foes:[]};
 s.people=trial.create(s,{koe:'arki'});s.walkers=s.people.list();
 const [first,other,kajo]=s.walkers;
 Object.assign(first,{x:-.55,z:-1.3,a:0});Object.assign(other,{x:.55,z:-1.3,a:Math.PI});
 const f={id:991,t:'raato',x:0,z:-2.55,rise:0,st:'idle'};
 s.foes.push(f);
 const v=s.voima=play.create(s);
 v.tick(.01);s.people.step(0);
 assert(v.detail(first).danger&&v.detail(other).danger);
 const before=s.walkers.map(s.people.trust);
 v.assisted(f);v.assisted(f);s.people.step(0);
 assert.equal(s.people.trust(first),before[0]+.32);
 assert.equal(s.people.trust(other),before[1]);
 assert(seen(s).fear>0&&seen(s).trust[3]>50);
 assert.equal(seen(s).memory.filter(m=>m.text.includes('pysäyttävän')).length,1);
 assert(!seen(s,1).memory.some(m=>m.text.includes('pysäyttävän')));
 Object.assign(s.P,{x:kajo.x,z:kajo.z+.8});
 s.foes=[];v.tick(3);assert(v.act('challenge',kajo));assert.equal(v.state(kajo),'retreat');
 const where={...v.detail(kajo).escape};
 s.P.x+=10;v.tick(.3);assert.deepEqual(v.detail(kajo).escape,where);
}

for(const id of Object.keys(CITIES)){
 const t=make(id),before=t.create().dump(),modes=new Set();
 {
   const s=t.create();s.explore();Pelitilat.prepare(s,{story:false,level:2});
   s.people=bots.create(s,id,undefined,{seed:2710});s.walkers=s.people.list();
   s.voima=play.create(s);advance(s,.3);
   assert(s.waitForStart);assert(s.people.near(),'Alussa odottava zombi ei vie keskustelukumppania');
   assert(s.walkers.every(p=>!s.voima.detail(p).danger));
   s.step(.016,{lx:1});advance(s,.3);assert(!s.waitForStart);
   assert(s.walkers.some(p=>s.voima.detail(p).danger));
 }
 for(const koe of Object.keys(trial.plans))for(let seat=0;seat<3;seat++){
   const s=makeGame(t,id,koe,false,seat);
   for(let i=0;i<25*20;i++){
     if(koe==='arki'&&i===80)s.people.signal('west');
     if(i===320)s.people.signal('out');
     s.voima.tick(.05);s.people.step(.05);
     for(const p of s.walkers){
       assert(s.W.free(p.x,p.z,.36),id+' este '+p.name);
       assert(s.walkers.every(q=>q===p||d(q,p)>.72));
       assert(Number.isFinite(p.a));assert(p.options.every(o=>Number.isFinite(o.score)));
       assert(p.history.length<=12&&p.memory.length<=8);modes.add(p.action.id)
     }
   }
 }
 assert(['watch','freeze','away','job','shelter','friend'].every(key=>modes.has(key)),[...modes].join(','));
 const run=hz=>{
   const s=makeGame(t,id,'risti');
   for(let j=0;j<hz*15;j++)s.people.step(1/hz);
   assert.equal(s.people.inspect().log.length,2);
   return s.people.inspect()
 };
 assert.deepEqual(run(30),run(120));
 {
   const s=makeGame(t,id),p=s.people.near(),v=s.voima;
   const prior=seen(s).trust[3];
   assert(s.people.act('help',p.id));assert.equal(seen(s).trust[3],prior);
   advance(s,3.2);assert(seen(s).helped);assert(seen(s).trust[3]>prior);
   s.people.signal('west');assert(seen(s).fear>20&&seen(s).trust[3]>60);
   assert(s.people.journal().some(e=>e.id.endsWith(':help')));
   const next=makeGame(t,id);assert(!seen(next).helped);assert.equal(seen(next).trust[3],prior);
   const p2=next.people.near();next.people.act('help',p2.id);next.P.x+=6;advance(next,.5);
   assert(!seen(next).helped&&seen(next).trust[3]===prior);
   assert(!v.act('bind',p));assert.equal(v.state(p),'calm')
 }
 {
   const s=makeGame(t,id),v=s.voima,p=s.people.near();
   assert(v.act('challenge',p));assert.equal(v.state(p),'surrender');assert.equal(v.get(p).value,100);
   assert(v.act('bind',p));assert(!v.act('bind',p));assert(!v.spend(p,10));
   const initial=[p.x,p.z];
   advance(s,15);assert.equal(v.state(p),'tied');assert.deepEqual([p.x,p.z],initial);
   assert(v.act('release',p));assert.equal(v.state(p),'calm');
   assert(!v.act('release',p));assert(!v.act('bind',s.walkers[2]));
   for(const [index,state] of [[1,'conflict'],[2,'retreat']]){
     const q=s.walkers[index];Object.assign(s.P,{x:q.x,z:q.z+.8});
     assert(v.act('challenge',q));assert.equal(v.state(q),state);
     assert(!v.act('bind',q));assert(v.act('peace',q))
   }
 }
 for(const story of [false,true]){
   const s=makeGame(t,id,null,story),v=s.voima,p=s.people.near();
   assert(v&&p);assert.equal(s.freePlay,!story);assert.equal(v.pace(p),1);
   v.spend(s.P,50);assert.equal(v.pace(s.P),1);
   v.spend(s.P,.5);assert(v.pace(s.P)<1);
   v.spend(s.P,29.5);assert.equal(v.pace(s.P),.4);
   v.spend(s.P,.5);assert.equal(v.pace(s.P),0);assert(!s.P.dead);
   const pos=[s.P.x,s.P.z];s.step(.016,{lx:1,ly:0});assert.deepEqual(pos,[s.P.x,s.P.z]);
   advance(s,5);assert(v.can(s.P));assert(!s.P.dead);
   Object.assign(s.P,{x:p.x,z:p.z+.8});
   v.samplePower(p,12);assert.equal(v.state(p),'down');assert(!p.dead);
   assert(v.act('bind',p));const value=v.get(p).value;
   advance(s,10);assert(v.get(p).value>value);assert.equal(v.state(p),'tied');
   assert(v.act('release',p));assert(v.can(p));assert(!v.bindable(p));
   assert.equal(v.gesture.kind,'symbol');v.tick(.7);assert(!v.gesture);
   assert(v.toggleZombie());assert.equal(s.foes.length,1);const f=s.foes[0];
   Object.assign(f,{x:s.P.x,z:s.P.z-1,a:Math.PI*.5,st:'idle',rise:0});
   s.P.ta=-Math.PI*.5;s.P.a=s.P.ta;
   v.tick(.01);const witness=s.walkers.find(q=>v.detail(q).danger);
   assert(witness);
   const trust=s.people.trust(witness);
   s.emptyHands=false;s.pack.select('linko');s.gear=s.pack.gear();
   const shot={shot:{move:'left'}};v.input(shot);assert(!shot.shot);assert.equal(v.gesture.kind,'hand');
   const hp=f.hp;
   for(let i=0;i<36;i++)v.tick(1/60);
   assert.equal(f.st,'stagger');assert.equal(f.hp,hp);assert(!f.dead);
   assert(s.people.trust(witness)>=trust);
   const previous=s.people.trust(witness);v.assisted(f);assert.equal(s.people.trust(witness),previous);
   v.tick(.5);s.emptyHands=true;s.gear=null;v.input({shot:{move:'up'}});assert.equal(v.gesture.kind,'kick');
   v.tick(1);assert(!v.gesture);
   v.skills.linko=0;const wide=v.spread('linko');v.skills.linko=4;assert(v.spread('linko')<wide);
   assert.equal(v.rank('puukko'),4);assert(v.vary(0,'linko')>0&&v.vary(0,'linko')<wide);
   assert(v.toggleZombie());assert.equal(s.foes.length,0);
   // Oikea heittoväline saa suunnan vaihtelun. Sama koevakio kummassakin tilassa.
   const g=makeGame(t,id,null,story),a=g.voima;
   assert(a.toggleZombie());const target=g.foes[0];
   Object.assign(target,{x:g.P.x,z:g.P.z-3.1,rise:0,st:'idle'});
   g.emptyHands=false;g.pack.select('linko');g.gear=g.pack.gear();
   const request={shot:{move:'throw',a:-Math.PI/2}};
   a.input(request);assert(request.shot);
   const health=target.hp;
   g.gear.step(.9,request);
   const events=g.gear.drainEvents(),start=events.find(e=>e.type==='launch'),hit=events.find(e=>e.type==='contact');
   assert(start&&hit);assert.equal(hit.stop,2.7);assert.equal(target.hp,health);assert(!target.dead);
   assert(start.angle>request.shot.a&&start.angle-request.shot.a<=a.spread('linko'));
   a.skills.puukko=1;assert(a.spread('puukko')>a.spread('linko'));
   // Pelaajan punainen tila ei lukitse pelaajaa pysyvästi edes yksin koezombin kanssa.
   a.samplePower(g.P,12);advance(g,7);assert(a.can(g.P));assert(!g.P.dead);

   s.P.dead=1;v.tick(2);assert.equal(v.state(s.P),'dead')
 }
 assert(t.okSave(before));
 console.log(id,'· kaikki kokeet, valintojen vaihtelu, muisti, 30/120 Hz, toimintakyky, tilojen erot ja toipuminen OK')
}
