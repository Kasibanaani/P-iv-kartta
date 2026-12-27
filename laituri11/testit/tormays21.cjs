// Testaa sekä kohteiden todelliset piirtoankkurit että liike niiden kohdalla.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const A=require('../auto/auto.js'),R=require('../retki.js');
const source=fs.readFileSync(__dirname+'/../index.html','utf8').split('<script id="engine">')[1].split('</script>')[0];
const {makeEngine,joinCity,CITIES,indoorKeys}=Function(source+';return {makeEngine,joinCity,CITIES,indoorKeys}')();
let doors=0,levels=0,solid=0,outdoors=0;
for(const [id,spec]of Object.entries(CITIES)){
 const t=makeEngine(joinCity(id,spec.parts.map(k=>require('../maailma/'+k+'/alue.json'))));
 const s=t.create(),{W,P}=s;
 for(const o of W.props){
   if(['paper','chunk'].includes(o.m))continue;
   assert(!W.free(o.x,o.z,.05),id+' '+o.m);outdoors++
 }
 for(const kind of ['paper','chunk'])assert(W.props.some(o=>o.m===kind&&W.free(o.x,o.z,.32)));
 const rooms=indoorKeys(id).flatMap(k=>R.roomsOf(require('../maailma/'+k+'/sisat.json'),k,id));
 const walk=R.state(t,s,{rooms,routes:[]});
 for(const r of rooms){
   if(!r.level){doors++;assert(W.free(r.x,r.z,.32),r.id)}
   assert(R.free(r,...r.entry));levels++;
   for(const [m,x,z]of r.items){
     if(['rug','mat','paper','book','cup'].includes(m))continue;
     assert(!R.free(r,x,z,.02),r.id+' '+m);solid++
   }
 }
 for(const obstacle of ['chair','wall','poster']){
   const wall=obstacle==='wall';
   walk.enter({id:'koe',size:[9,6],entry:[1,3],walls:wall?[[3,0,3,6]]:[],
     items:[['rug',1,3,1,1],...(wall?[]:[[obstacle,3,3,.2,1]])]});
   walk.step(1.6,{lx:1,ly:0});assert(walk.person.x>2&&walk.person.x<2.61);
   walk.step(.4,{lx:-1,ly:0});assert(walk.person.x<1.5)
 }
 if(id!=='hki')continue;
 // Helsingin oikea aloitus. Sama laukku pysäyttää jalan, väistyy autolla.
 const bag=W.props.find(o=>o.m==='bag'&&o.x===369.5&&o.z===206.7);
 assert(bag);const foot=t.create();foot.foes=[];
 Object.assign(foot.P,{x:bag.x-1,z:bag.z});foot.step(.5,{lx:1,ly:0});
 assert(foot.P.x<bag.x-.6&&foot.P.x>bag.x-.8);
 s.explore();s.trip=R.state(t,s,{rooms,routes:[]});s.car=A.create(s,id);assert(s.car.toggle());
 let peak=0,hit=false;
 for(let i=0;i<420;i++){
   s.step(1/60,{gas:.5});
   peak=Math.max(peak,s.car.speed());
   if(s.ev.some(e=>e.e==='crash'&&!e.loose)){hit=true;break}
 }
 assert(hit&&peak>13.8&&s.car.speed()===0,'kiinteä este');
 assert(W.moved.has(bag)&&W.free(bag.x,bag.z,.32));
 assert(!t.create().W.free(bag.x,bag.z,.32),'uusi koe');
 const saved=JSON.parse(JSON.stringify(s.dump()));assert(t.okSave(saved));
 const again=t.create(saved),car=A.create(again,id,saved.kokeilu.auto);
 assert(again.W.free(bag.x,bag.z,.32));assert.deepEqual(car.save(),saved.kokeilu.auto);
 // Etsi kaupunkiaineistosta penkki, jonka edessä ei ole muuta estettä.
 let seat;
 find:for(const o of W.props.filter(o=>o.m==='bench')){
   for(let j=0;j<8;j++){
     const a=j*Math.PI/4,x=o.x-5*Math.cos(a),z=o.z-5*Math.sin(a);
     const trial={W:W.session(),P:{x,z},ev:[],t:0};
     const c=A.create(trial,id,{v:1,city:id,x,z,a,riding:true});
     if(!c.riding())continue;
     for(let i=0;i<60&&c.riding();i++){
       trial.t+=1/60;c.step(1/60,.5,0);
       if(!c.debris.has(o))continue;
       const d=c.debris.get(o);
       if(Math.hypot(o.x-d.x,o.z-d.z)<.5)break;
       assert(c.speed()>0&&d.lift>0&&trial.W.moved.has(o));
       assert(trial.ev.some(e=>e.e==='crash'&&e.loose));
       assert(!W.moved.has(o));
       if(trial.W.free(o.x,o.z,.32)){
         // V1 voi päättyä entisen penkin kohdalle. Esteet on palautettava ennen pelaajaa.
         const snap=JSON.parse(JSON.stringify(saved));
         Object.assign(snap,{x:o.x,z:o.z});snap.kokeilu.auto={...c.save(),riding:false};
         const load=t.create(snap);assert.equal(load.P.x,o.x);assert.equal(load.P.z,o.z)
       }
       seat=[o.x,o.z];break find
     }
   }
 }
 assert(seat);console.log('Katu · kävely, auto, pysähdys, laukku, V1, eristys ja lentävä penkki',seat)
}
assert.equal(doors,220);assert.equal(levels,375);
console.log({doors,levels,outdoors,solid});
