// node testit/matka7.cjs
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const R=require('../retki.js'),B=require('../pyora/pyora.js'),A=require('../auto/auto.js');
const L=require('../maailma/tiet7/siirtyma.js'),links=require('../maailma/tiet7/liittymat.json'),roads=require('../maailma/tiet3/reitit.json');
const js=fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {CITIES,joinCity,makeEngine}=Function(js+';return {CITIES,joinCity,makeEngine}')();
const games={};
for(const [id,spec] of Object.entries(CITIES)){
 const city=joinCity(id,spec.parts.map(k=>require('../maailma/'+k+'/alue.json')));
 const t=makeEngine(city),data=R.prepare(t,t.create().W,[],roads,CITIES,links);
 function open(save){
   const s=t.create(save);s.explore();s.priorDemo=save?.kokeilu||{};
   s.trip=R.state(t,s,data,save?.retki,B);s.car=A.create(s,id,save?.kokeilu?.auto);return s
 }
 games[id]={t,data,open}
}
function step(s,n){for(let i=0;i<n;i++)s.step(1/30,{ly:1})}
const close=(a,b)=>assert(Math.abs(a-b)<.002,a+' vs '+b);
for(const [from,to] of [['hki','tre'],['tre','hki'],['tre','jyv'],['jyv','tre']]){
 const src=games[from],dst=games[to];
 for(const mode of ['jalka','pyora','auto']){
   const ticket=L.plan({from,to,mode,token:'testi'}),s=src.open();
   const leg=src.data.routes.find(p=>p.id===ticket.exit);
   const car=mode==='auto',bike=mode==='pyora';
   if(bike)assert(s.trip.toggle());if(car)assert(s.car.toggle());
   assert(s.trip.depart(leg));step(s,90);
   const back=src.open(s.dump());assert(back.trip.road.short&&!back.trip.trip.inbound);
   close(back.trip.trip.d,s.trip.trip.d);assert.equal(back.trip.cycling(),bike);
   assert.equal(!!back.trip.trip.auto,car);
   step(back,Math.ceil(leg.length/3*30));close(back.trip.trip.d,leg.length);
   const z=dst.open();z.hits=17;assert(z.trip.approach(ticket));
   assert(z.trip.trip.inbound);assert.deepEqual(z.trip.road.points[0],links.links.find(l=>l.id===ticket.entry).points.at(-1));
   step(z,100);const saved=z.dump();assert(dst.t.okSave(saved));
   const w=dst.open(JSON.parse(JSON.stringify(saved)));
   assert(w.trip.trip.inbound);close(w.trip.trip.d,z.trip.trip.d);assert(w.trip.trip.d>0);

   // Sama kulkuneuvo pitää voida jättää tulotielle, ladata uudelleen ja noutaa.
   if(car||bike){
     const parking=dst.open(saved);
     assert(car?parking.trip.carToggle():parking.trip.toggle());
     const again=dst.open(JSON.parse(JSON.stringify(parking.dump())));
     assert(again.trip.trip.inbound&&!again.trip.cycling()&&!again.trip.trip.auto);
     if(car){assert(again.trip.carNear());assert(again.trip.carToggle());assert(again.trip.trip.auto)}
     else{assert(again.trip.toggle());assert(again.trip.cycling())}
     close(again.trip.trip.d,w.trip.trip.d)
   }
   step(w,Math.ceil(w.trip.road.length/3*30));close(w.trip.trip.d,w.trip.road.length);
   const [x,y,a]=w.trip.road.entry;assert(w.trip.finish(A));
   assert(!w.trip.local());assert.equal(w.car.riding(),car);assert.equal(w.trip.cycling(),bike);
   close(w.P.x,x);close(w.P.z,y);close(w.P.a,a);
   const restored=dst.open(w.dump());assert.equal(restored.hits,17);
   assert.equal(restored.car.riding(),car);assert.equal(restored.trip.cycling(),bike);
   if(car){assert(restored.car.toggle());assert(restored.car.canEnter())}
   if(bike)assert(restored.trip.toggle());
   console.log('OK',from,to,mode,'lähtö, tulo, V1 ja jatkaminen')
 }
}

// Väärä tai vanha lippu ei ohita tallennetta. Tallennustilan loppuessa lippu säilyy.
globalThis.LautturiSiirtyma=L;
const map=new Map(),key="laituri11:siirtyma:v1";let consumed=0;
globalThis.sessionStorage={getItem:k=>map.get(k)??null,removeItem:k=>{map.delete(k);consumed++}};
globalThis.location={href:'https://peli.test/?alue=tre&matka=koe'};
globalThis.history={replaceState(a,b,u){assert.equal(u,'?alue=tre')}};
const g=games.tre;
function visit(ticket,can=true){
 if(ticket)map.set(key,JSON.stringify(ticket));
 const s=g.open();let ok=can;
 const ctrl=R.controller({t:g.t,area:'tre',S:()=>s,data:g.data,B,ui:{store:()=>ok,say:()=>{}}});
 ctrl.attach();return {s,ctrl,retry(){ok=true;return ctrl.confirmArrival()}}
}
const pass=L.plan({from:'jyv',to:'tre',mode:'auto',token:'koe'});
for(const t of [{...pass,entry:'tre7-hki'},{...pass,token:'väärä'},{...pass,v:2},{...pass,mode:'bad'},L.plan({from:'tre',to:'hki',mode:'jalka',token:'koe'})]){
 const a=visit(t);assert(!a.s.trip.road&&!a.ctrl.confirmArrival());assert.equal(consumed,0);
}
const ready=visit(pass,false);assert(ready.s.trip.trip.auto&&ready.s.trip.trip.inbound);
assert(ready.ctrl.confirmArrival());assert(map.has(key));assert.equal(consumed,0);
assert(ready.retry());assert(!map.has(key));assert.equal(consumed,1);
assert(!ready.retry());const replay=visit();assert(!replay.s.trip.road&&!replay.ctrl.confirmArrival());assert.equal(consumed,1);
console.log('OK · väärä kohde/portti/tunnus/versio/kulkutapa, tallennusvirhe, kuittaus kerran, paluulinkki');
