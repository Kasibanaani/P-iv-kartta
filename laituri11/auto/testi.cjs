// node laituri11/auto/testi.cjs
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Auto=require('./auto.js'),copy=o=>JSON.parse(JSON.stringify(o));
const tab={};
vm.runInNewContext(fs.readFileSync(__dirname+'/auto.js','utf8'),tab);
assert.equal(typeof tab.LautturiAuto.create,'function');
const near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<=e,a+' ≠ '+b);
const top=100/3.6;
function run(car,secs,x,z,hz=60){
  for(let i=0;i<Math.round(secs*hz);i++){
    car.step(1/hz,x,z);
    assert(car.speed()>=0&&car.speed()<=top)
  }
}
function lot(){
  const S={P:{x:367.35,z:205.6},W:{free:()=>true},walkers:[]};
  const car=Auto.create(S,'hki');
  assert(car.canEnter()&&car.toggle());
  return {car,S,at:car.pose()}
}
for(const hz of [30,60,120]){
  for(const strength of [.10,.25,.50,.75,1,2]){
    const {car,S}=lot();
    car.step(1/hz,strength,0);
    assert(car.speed()>0&&car.speed()<top*Math.min(1,strength));
    run(car,3,strength,0,hz);
    const x=S.P.x;
    run(car,1,strength,0,hz);
    near(S.P.x-x,top*Math.min(1,strength));near(car.speed(),S.P.mv);
    run(car,1,0,0,hz);assert.equal(car.speed(),0);
    const still=car.pose();run(car,.5,0,0,hz);assert.deepEqual(car.pose(),still)
  }
}
{
  const {car}=lot();
  run(car,4,1,1);near(car.speed(),top);
  const p=car.pose();assert(Math.abs(p.a)>.1);run(car,1,1,0);
  near(Math.hypot(car.pose().x-p.x,car.pose().z-p.z),top);
  car.step(NaN,NaN,NaN);car.step(Infinity,0,0);car.step(.1,NaN,1);
  assert(Number.isFinite(car.pose().x+car.pose().z+car.speed()))
}
console.log('OK · kiihdytys, kuusi vetopituutta, vinottain, enintään 100 km/h ja pysähdys 30/60/120 Hz');
for(const hz of [30,60,120]){
  const {car,S,at}=lot();
  run(car,1,-.25,0,hz);near(car.speed(),1);assert(car.reversing());assert(S.P.x<at.x);
  run(car,1,1,0,hz);assert(!car.reversing());assert(car.speed()>9);
  run(car,1,-1,0,hz);assert(car.reversing());near(car.speed(),4);
  const x=S.P.x;run(car,1,-1,0,hz);near(S.P.x,x-4);near(car.pose().a,0);
  run(car,.25,-1,1,hz);assert(car.pose().a<-.35);assert(S.P.z>at.z)
}
for(const dir of [-1,1]){
  const {S,car,at}=lot();
  S.t=0;
  S.foes=[1,3].map((hp,i)=>({x:at.x+dir*(2.1+i*2.3),z:at.z,t:'raato',hp}));
  const miss={x:at.x+dir*3,z:at.z+2,t:'raato',hp:3};S.foes.push(miss);
  car.step(.1,0,0);assert.equal(car.trails().length,0);
  car.step(.8,dir,0);assert.equal(car.trails().length,2);
  assert(S.foes.slice(0,2).every(f=>f.dead&&f.hp===0));assert.equal(miss.hp,3);
  assert(car.speed()>=4);run(car,1,dir,0);assert(dir*(S.P.x-at.x)>6);
  assert(car.trails().every(m=>m.len>0&&m.len<=3.1));S.t=2.3;assert(!car.trails().length)
}
{
  const {S,car,at}=lot();
  S.walkers.push({x:at.x+4,z:at.z});S.foes=[{x:at.x+6,z:at.z,t:'raato',hp:1}];
  car.step(1,1);assert.equal(car.speed(),0);assert(!car.trails().length);assert.equal(S.foes[0].hp,1)
}
console.log('OK · pakki, suunnanvaihto, zombikontaktit, rajattu jälki ja kulkijan etusija');
for(const obstacle of ['seinä','kulma','kulkija','pyörä','huoltokone','muu']){
  const {S,car,at}=lot();
  run(car,3,1,0);near(car.speed(),top);
  const x=S.P.x+9,z=at.z,p={x,z};
  if(obstacle==='seinä')S.W.free=(u,v,r)=>Math.abs(u-x)>r;
  if(obstacle==='kulma')S.W.free=(u,v,r)=>Math.hypot(u-x,v-z-.83)>r;
  if(obstacle==='kulkija')S.walkers.push(p);
  if(obstacle==='pyörä')S.trip={bike:p,local:()=>false,cycling:()=>false};
  if(obstacle==='huoltokone')S.robots=[p];
  if(obstacle==='muu')S.foes=[p];
  const other=copy(p);
  car.step(.8,1,0); // Koko este jäisi yhden pitkän päivityksen sisään.
  assert(S.P.x<x-1.89&&S.P.x>x-4,obstacle);
  assert.equal(car.speed(),0);assert.deepEqual(p,other);
  const before=S.P.x;run(car,1,-1,0);assert(S.P.x<before-1);
  assert.deepEqual(p,other)
}
{
  const {car,S,at}=lot();
  S.W.free=(u,v,r)=>Math.abs(v-at.z)+r<1.2;
  assert.equal(car.toggle(),false);assert(car.riding());assert.deepEqual(car.pose(),at);
  S.W.free=()=>true;
  S.W.resolve=(p,r)=>p.z<at.z-1; // samalla puolella kartan V1-ulkoreuna

  assert(car.toggle());assert(S.P.z>at.z+1.2);
  const parked=car.pose();
  S.W.free=(u,v,r)=>Math.abs(v-at.z-1.1)>r;
  assert(!car.canEnter()&&!car.toggle());
  S.W.free=()=>true;delete S.W.resolve;assert(car.toggle());
  S.walkers.push({x:at.x,z:at.z-1.48});
  assert(car.toggle());assert(S.P.z>at.z);
  S.P.x+=12;assert(!car.toggle());car.step(.5,1,0);
  assert.deepEqual(car.pose(),parked)
}
console.log('OK · pitkä askel, korin kulma, kulkijat ja esteet, peruutus, turvallinen poistuminen ja nouto');

const src=fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {makeEngine,joinCity,CITIES,TJ}=Function(src+';return {makeEngine,joinCity,CITIES,TJ}')();
const B=require('../pyora/pyora.js'),R=require('../retki.js');
const Bots=require('../botit/botit.js'),Gear=require('../harjoitus/valineet.js');
assert.equal(Auto.create(TJ.create(),'',null),null);
for(const id of ['hki','tre','jyv']){
  const T=makeEngine(joinCity(id,CITIES[id].parts.map(k=>require('../maailma/'+k+'/alue.json'))));
  assert.equal(Auto.create(T.practice(),id,null),null);
  function game(d){
    const s=T.create(d);
    s.explore();s.priorDemo=d?.kokeilu||{};
    s.pack=Gear.city(s,s.priorDemo.pack);s.gear=s.pack.gear();
    s.people=Bots.create(s,id,s.priorDemo.people);s.walkers=s.people.list();
    s.trip=R.state(T,s,{rooms:[],routes:[]},d?.retki,B);
    s.car=Auto.create(s,id,s.priorDemo.auto);
    return s
  }
  function save(s){
    const d=s.dump();d.kokeilu.auto=s.car.save();assert(T.okSave(d));
    return copy(d)
  }
  const prev=T.create();prev.hits=11;prev.foes[0].dead=true;prev.foes[0].hp=0;
  const old=copy(prev.dump());old.kokeilu={extra:'säilyy'};
  const s=game(old),at=s.car.pose();assert(!s.car.riding());
  assert(s.car.canEnter());assert.equal(s.trip.bikeAction(),'Nouse pyörälle');
  assert(s.pack.select('linko'));assert(s.trip.toggle());assert(!s.car.toggle());
  const cycling=game(save(s));assert(cycling.trip.cycling()&&!cycling.car.canEnter());
  assert(s.trip.toggle());assert(s.pack.select('puukko'));
  const r=game(old),bike=r.trip.save(),people=r.people.save();
  assert(r.pack.select('linko'));const pack=r.pack.save();
  assert(r.car.toggle());r.car.step(Math.PI/(2*2.65),0,1);run(r.car,3,1,0);
  const z0=r.P.z;run(r.car,1,1,0);near(r.P.z-z0,top);
  near(r.car.speed(),top);near(r.P.x,r.car.pose().x);near(r.P.z,r.car.pose().z);
  assert.deepEqual(r.trip.save(),bike);assert.deepEqual(r.people.save(),people);
  assert.deepEqual(r.pack.save(),pack);assert.equal(r.hits,11);
  const d=save(r);assert.equal(d.kokeilu.extra,'säilyy');
  const again=game(d);
  assert(again.car.riding());assert.equal(again.car.speed(),0);
  assert.deepEqual(again.car.pose(),r.car.pose());assert.deepEqual(again.trip.save(),bike);
  assert.equal(again.pack.save().kind,'linko');assert(again.foes[0].dead);
  assert(again.car.toggle());assert(!again.car.riding());
  const parked=again.car.pose();assert.notDeepEqual(parked,at);
  assert(again.pack.select('puukko'));assert(again.pack.select('maila'));
  const foot=game(save(again));assert.deepEqual(foot.car.pose(),parked);
  assert(foot.car.canEnter()&&foot.car.toggle());
  if(id==='tre'||id==='jyv'){
    const edge=game(old);assert(edge.car.toggle());
    run(edge.car,2,1,0);near(edge.car.speed(),0);
    const wall=edge.P.x;run(edge.car,1,-1,0);
    assert(edge.P.x<wall-1&&edge.P.x===edge.car.pose().x);
    assert(edge.car.toggle()&&edge.car.canEnter())
  }
  const original=copy(d.kokeilu.auto);
  for(const bad of [null,{}, {...original,v:2},{...original,city:'vieras'},{...original,z:1e8},
                    {...original,a:Infinity},{...original,x:NaN},{...original,riding:'false'}]){
    const car=Auto.create(s,id,bad);
    assert(!car.riding());assert.deepEqual(car.pose(),at)
  }
  assert(!Auto.create(s,id,original).riding()); // pelaaja toisessa pisteessä
  const conflict=copy(d);conflict.retki.bike.riding=true;
  const clash=game(conflict);assert(clash.trip.cycling()&&!clash.car.riding());
  const indoor=game(old);indoor.trip.local=()=>true;
  assert(!indoor.car.canEnter()&&!indoor.car.toggle());
  assert.deepEqual(old.kokeilu,{extra:'säilyy'});assert.deepEqual(original,d.kokeilu.auto);
  console.log('OK ·',id,'lähtöpaikka',at.x,at.z,'· 100 km/h, V1, tallennus, pyörä, välineet, kulkijat ja harjoituksen eristys')
}
