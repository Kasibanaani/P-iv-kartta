// Käytä samaa moottoria, aloitusta ja komponentteja kuin pelin käyttöliittymä.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const part=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const {TJ:story,joinCity,CITIES,makeEngine,Pelitilat:M}=Function(part('engine')+part('pelitilat')+';return {TJ,joinCity,CITIES,makeEngine,Pelitilat}')();
const ui=part('ui'),connect=ui.slice(ui.indexOf('function connectTrip('),ui.indexOf('function restore(){'));
Object.assign(globalThis,{Pelitilat:M,LautturiPyora:require('../pyora/pyora.js'),LautturiRetki:require('../retki.js'),LautturiAuto:require('../auto/auto.js'),LautturiBotit:require('../botit/botit.js'),LautturiValineet:require('../harjoitus/valineet.js')});
const attach=Function('TJ','S','run','extra',[
 "const areaId='hki',save=null,Gfx={wardrobe(){}},updatePeople=()=>S.people.step(0,{gear:S.emptyHands?'none':'bat'}),driving=()=>S.car?.riding();",
 "let actions,$,button,para,menu,row,resume,say,el,body,store,canSave;",
 connect,'connectTrip();return actions'
].join('\n'));
const city=makeEngine(joinCity('hki',CITIES.hki.parts.map(k=>require('../maailma/'+k+'/alue.json'))));
const data=LautturiRetki.prepare(city,city.create().W,[],null,CITIES,null);
assert.equal(M.read('?alue=hki'),null);
for(const q of ['?tila=koe&vaihe=ei','?tila=vapaa&osat=0','?tila=koe&alue=jyv','?tila=&osat=11111','?tila=vapaa&osat=11112'])assert(M.read(q).invalid);
let before=story.create().dump();
for(const phase of M.phases){
 const snap=M.snapshot(story,phase),s=story.create(snap);
 assert.equal(s.stage,phase.step);assert.equal(s.nearby().type,'main');
 assert(s.act());assert.equal(s.ev.at(-1).e,phase.step===2?'phone':'found');
 if(phase.step===2){
   for(const answer of ['vastaa','kuuntele']){
     const copy=story.create(M.snapshot(story,phase));assert(copy.act());copy.choose(answer);
     assert.equal(copy.ending,answer);assert.equal(copy.stage,3);assert(story.okSave(copy.dump()))
   }
 }
 assert.deepEqual(M.snapshot(story,phase),snap)
}
assert.deepEqual(story.create().dump(),before);
console.log('Vaiheet, puhelun molemmat päätökset ja uusi yritys OK');
// Myös paikallaan tehty ensimmäinen toiminto käynnistää Vapaan kokeen.
// Repun avaaminen ja välineen valinta eivät yksinään käynnistä sitä.
{
 const s=city.create();
 attach(city,s,M.read('?tila=vapaa&osat=11000'),data);
 assert(s.pack.select('linko'));s.gear=s.pack.gear();
 const start=ui.indexOf('function gearEvents(');
 const deliver=Function('S','set','Snd',ui.slice(start,ui.indexOf('\n}',start)+2)+';return gearEvents')(s,{shake:false},{noise(){}});
 s.step(1/60,{});deliver();assert(s.waitForStart);
 s.gear.step(1/60,{shot:{move:'left'}});deliver();assert(!s.waitForStart);
 console.log('Vapaa · valinta odottaa, ensimmäinen toiminto käynnistää kokeen')
}
for(let i=0;i<32;i++){
 const bits=i.toString(2).padStart(5,'0'),run=M.read('?tila=vapaa&osat='+bits),s=city.create();
 const ctl=attach(city,s,run,data);
 const flags=[s.foes.length>0,!!s.pack,!!s.people,!!s.car,!!s.trip.bike];
 assert.equal(flags.map(Number).join(''),bits);
 assert.equal(s.trip.routes.length,0);assert(!ctl.confirmArrival());
 assert.equal(!!s.emptyHands,!run.kit);
 if(s.people){assert(s.people.near());assert.equal(s.walkers.length,3)}
 if(s.pack){for(const kit of ['maila','linko','puukko','maila'])assert(s.pack.select(kit))}
 if(s.car)assert(s.car.canEnter());
 if(s.trip.bike)assert(s.trip.bikeAction());
 if(s.foes.length){
   assert(city.DIST(s.foes[0],s.P)<=7&&s.W.sight(s.P,s.foes[0]));
   const position=s.foes.map(f=>[f.x,f.z]);s.step(1/60,{});
   assert.deepEqual(s.foes.map(f=>[f.x,f.z]),position);
   s.step(1/60,{lx:1,ly:0});assert(!s.waitForStart)
 }else{s.step(1/60,{});assert.equal(s.foes.length,0)}
 // Kokeile kumpaakin kulkupeliä samasta alusta myös yksin ja ilman varusteita.
 for(const part of ['car','bike']){
   if(!run[part])continue;
   const vehicle=city.create();attach(city,vehicle,run,data);
   const driving=part==='car',v=driving?vehicle.car:vehicle.trip;
   assert(v.toggle());vehicle.step(1/60,{lx:0,ly:0});
   assert(driving?v.riding():v.cycling());
   if(driving)assert(!vehicle.trip.toggle());
   else if(vehicle.car)assert(!vehicle.car.canEnter());
   assert(v.toggle());assert(!vehicle.car?.riding()&&!vehicle.trip.cycling())
 }
 if(i%8===7)console.log(i+1,'/ 32 OK');
}
console.log('Vapaa · ajoneuvoon nousu ja poistuminen yhdistelmissä OK');
console.log('Vapaa · kaikki 32 yhdistelmää sekä lähellä olevat kulkijat, ajoneuvot ja välineet OK');
