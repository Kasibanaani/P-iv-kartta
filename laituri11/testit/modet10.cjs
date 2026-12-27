// Käytä samaa moottoria, aloitusta ja komponentteja kuin pelin käyttöliittymä.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const part=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const {TJ:story,joinCity,CITIES,makeEngine,Pelitilat:M}=Function(part('engine')+part('pelitilat')+';return {TJ,joinCity,CITIES,makeEngine,Pelitilat}')();
const ui=part('ui'),connect=ui.slice(ui.indexOf('function connectTrip('),ui.indexOf('function restore(){'));
Object.assign(globalThis,{Pelitilat:M,LautturiKoe:require('../botit/koe.js'),LautturiToiminta:require('../botit/toiminta.js'),LautturiPyora:require('../pyora/pyora.js'),LautturiRetki:require('../retki.js'),LautturiAuto:require('../auto/auto.js'),LautturiBotit:require('../botit/botit.js'),LautturiValineet:require('../harjoitus/valineet.js')});
const attach=Function('TJ','S','run','extra',[
 "const areaId=run.city,Gfx={wardrobe(){}},updatePeople=()=>S.people.step(0,{gear:S.emptyHands?'none':'bat'}),driving=()=>S.car?.riding();",
 "let actions,$,button,para,menu,row,resume,say,el,body,store,canSave;",
 connect,'connectTrip();return actions'
].join('\n'));
const {INDOORS,TILES}=Function(part('engine')+';return {INDOORS,TILES}')();
for(const q of ['?alue=hki','?tila=koe&vaihe=puhelu','?tila=vapaa&osat=11111','?tila=tarina&kaupunki=muu'])assert.equal(M.read(q),null);
for(const answer of ['vastaa','kuuntele']){
 let s=story.create();
 for(const dest of story.route.slice(0,3)){
   Object.assign(s.P,{x:dest.x,z:dest.z});assert.equal(s.nearby().type,'main');
   const d=s.dump();assert(story.okSave(d));s=story.create(d);assert(s.act())
 }
 s.choose(answer);assert.equal(s.ending,answer);assert(story.okSave(s.dump()))
}
console.log('V1 · alkuperäisen luvun tallenteet ja vastaukset OK');
for(const [id,spec] of Object.entries(CITIES)){
 const city=makeEngine(joinCity(id,spec.parts.map(k=>require('../maailma/'+k+'/alue.json'))));
 const packs=INDOORS.filter(k=>TILES[k].id===id).map(k=>require('../maailma/'+k+'/sisat.json'));
 const routes=require('../maailma/tiet3/reitit.json'),gates=require('../maailma/tiet7/liittymat.json');
 const data=LautturiRetki.prepare(city,city.create().W,packs,routes,CITIES,gates);
 const author=LautturiRetki.prepare(city,city.create().W,packs,null,CITIES,null);
 assert(data.routes.length);assert(author.rooms.length);assert.equal(author.routes.length,0);
 // Kokeen samat autot, pyörät ja reitit kuin pelissä. Mittaa toteutunut
 // siirtymä eikä ainoastaan päätöstä tai animaation nopeutta.
 for(const koe of ['risti','palo','arki']){
   const s=city.create();
   attach(city,s,M.read('?tila=hiekkalaatikko&kaupunki='+id+'&koe='+koe),data);
   const group=s.walkers.map(p=>({p,x:p.x,z:p.z,still:0,longest:0,walked:0,escape:0}));
   const bike=s.trip.bicycle(),car=s.car.pose();
   if(koe==='arki'){s.people.signal('fire');s.people.signal('east')}
   for(let t=0;t<72*20;t++){
     // Ajoneuvot ja pelaaja pysyvät paikoillaan koko vertailun ajan.
     s.voima.tick(.05);s.people.step(.05);
     for(const g of group){
       const {p}=g,delta=city.DIST(g,p);
       assert(s.W.free(p.x,p.z,.36)&&city.DIST(p,bike)>=.89&&city.DIST(p,car)>=1.36);
       assert(s.walkers.every(q=>q===p||city.DIST(p,q)>=.77));
       g.still++;
       if(delta>=.35){
         g.walked+=delta;g.x=p.x;g.z=p.z;g.still=0;
         if(['away','friend','shelter'].includes(p.action.id))g.escape+=delta
       }
       g.longest=Math.max(g.longest,g.still)
     }
   }
   for(const g of group){
     const key=[id,koe,g.p.name].join(' ');
     assert(g.longest<20*12,key+' jäi samaan paikkaan '+g.longest/20+' s');
     assert(g.walked>12&&g.p.visits>=3,key+' ei palannut työpisteille')
   }
   assert(group.filter(g=>g.escape>1).length>=2,koe+' ei tuottanut näkyviä väistöjä');
   assert(s.people.inspect().people.every(p=>p.steps.length&&p.steps.length<=8&&p.activity));
   console.log(id,koe,'· pisimmät tauot (s) / työpisteet',group.map(g=>[g.longest/20,g.p.visits]))
 }
 require('./vuoro.cjs')({city,id,attach,M,data});
 const counts=[];
 for(const i of [0,1,2,3,4]){
   const run=M.read(M.url(i===4,id,i)),s=city.create();
   assert.equal(run.city,id);assert.equal(run.level,i===4?0:i);
   const ctl=attach(city,s,run,run.story?author:data);
   assert(!ctl.confirmArrival());
   assert.deepEqual([s.P.x,s.P.z],[city.start.x,city.start.z]);
   assert(s.people.near());assert.equal(s.walkers.length,3);
   for(const kit of ['maila','linko','puukko','maila'])assert(s.pack.select(kit));
   assert(s.car.canEnter());assert(s.trip.bikeAction());
   counts.push(s.foes.length);
   if(s.foes.length){
     assert(city.DIST(s.foes[0],s.P)<=7&&s.W.sight(s.P,s.foes[0]));
     const position=s.foes.map(f=>[f.x,f.z]);s.step(1/60,{});
     assert.deepEqual(s.foes.map(f=>[f.x,f.z]),position);
     s.step(1/60,{lx:1,ly:0});assert(!s.waitForStart)
   }else{s.step(1/60,{});assert.equal(s.foes.length,0)}
   if(run.story){
     for(const r of s.trip.rooms){
       s.trip.enter(r);assert.equal(s.trip.inside.id,r.id);
       assert(LautturiRetki.free(r,...r.entry));s.trip.leave()
     }
   }
 }
 assert(!counts[0]&&counts[1]>0&&counts[1]<counts[2]&&counts[2]<counts[3]&&!counts[4]);
 console.log(spec.name,'· reppu, kulkijat, ajoneuvot, sisätilat, vastustajia',counts);
 const run=M.read(M.url(false,id,2));
 for(const part of ['car','bike']){
   const vehicle=city.create();attach(city,vehicle,run,data);
   const driving=part==='car',v=driving?vehicle.car:vehicle.trip;
   assert(v.toggle());vehicle.step(1/60,{lx:0,ly:0});
   assert(driving?v.riding():v.cycling());
   if(driving)assert(!vehicle.trip.toggle());
   else assert(!vehicle.car.canEnter());
   assert(v.toggle());assert(!vehicle.car.riding()&&!vehicle.trip.cycling())
 }
 // Myös paikallaan tehty ensimmäinen toiminto käynnistää Vapaan kokeen.
// Repun avaaminen ja välineen valinta eivät yksinään käynnistä sitä.
{
 const s=city.create();
 attach(city,s,run,data);
 assert(s.pack.select('linko'));s.gear=s.pack.gear();
 const start=ui.indexOf('function gearEvents(');
 const deliver=Function('S','set','Snd',ui.slice(start,ui.indexOf('\n}',start)+2)+';return gearEvents')(s,{shake:false},{noise(){}});
 s.step(1/60,{});deliver();assert(s.waitForStart);
 s.gear.step(1/60,{shot:{move:'left'}});deliver();assert(!s.waitForStart);
 console.log('Vapaa · valinta odottaa, ensimmäinen toiminto käynnistää kokeen')
}
}
