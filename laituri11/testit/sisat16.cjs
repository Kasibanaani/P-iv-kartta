// Kaikki tuotannon kerrokset, myös nimettömät tilat ja käytävien sisäsaarekkeet.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const R=require('../retki.js'),kits=require('../harjoitus/valineet.js');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const code=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const {CITIES,indoorKeys,Valopaja:V,Mod,joinCity,makeEngine}=Function(code('engine')+'\n'+code('models')+
  '\nreturn {CITIES,indoorKeys,Valopaja,Mod,joinCity,makeEngine}')();
const inside=([l,t,r,b],x,z)=>l<=x&&x<r&&t<=z&&z<b;
const width=([l,t,r,b])=>(r-l)*(b-t);
let floors=0,places=0,views=0,one=0,bent=0,doors=0,items=0,cameras=0;
function camera(a,x,z){
 const p={x,z},limits=V.limits(a,p);
 assert(inside(limits,x,z));
 for(const [w,h] of [[160,284],[195,422],[422,195]])for(const [pitch,zoom] of [[45,9],[62,14],[90,18]]){
   const tilt=pitch*Math.PI/180,d=Math.sin(tilt);
   let last=null;
   for(let j=0;j<8;j++){
     const angle=j*Math.PI/4,f=[Math.cos(angle),Math.sin(angle)],r=[-f[1],f[0]],u=[f[0]*d,Math.cos(tilt),f[1]*d];
     for(const lift of [0,h/(6*zoom*d)]){
       const goal={x:x+lift*f[0],z:z+lift*f[1]};
       const c=V.follow(last,a,p,{f,r,u},goal,w,h,zoom,.016),scale=c.k*zoom;
       assert(scale>=zoom&&scale<=21.001);
       assert(Math.abs(((x-c.x)*r[0]+(z-c.z)*r[1])*scale)<w*.321);
       assert(Math.abs(((x-c.x)*u[0]+(z-c.z)*u[2]+.85*u[1])*scale)<h*.231);
       last=c;cameras++
     }
   }
 }
}
function check(r,walk){
 const before=JSON.stringify(r),plan=R.indoorPlan(r),{areas,parts,at}=plan,[w,h]=r.size;
 assert.equal(R.indoorPlan(r),plan);
 const reached=new Set([at(...r.entry)]);
 for(const a of reached)for(const d of parts.get(a).open)reached.add(d.to);
 assert.equal(areas.length,reached.size,r.id);
 if(areas.length===1)one++;
 for(const z of r.zones){
   const a=at(...z.at);assert(a,r.id);
   if(z.box)assert(z.box.every((v,i)=>Math.abs(v-a.box[i])<1e-6),r.id+' '+z.id);
   places++
 }
 const rects=Array.from(parts.values()).flatMap(p=>p.rects);
 assert(Math.abs(rects.reduce((s,b)=>s+width(b),0)-w*h)<1e-6);
 for(const q of rects){
   const [l,t,e,b]=q;
   assert(width(q)>0&&l>=0&&t>=0&&e<=w&&b<=h);
   for(const other of rects)if(q!==other){
     const [x,z,u,v]=other;
     assert(x>=e||z>=b||u<=l||v<=t,r.id+' päällekkäiset rajat')
   }
 }
 let count=0;
 for(const a of areas){
   const part=parts.get(a),batch=V.slice(r,a),mesh=Mod.interior(r,a);
   views++;if(part.rects.length>1)bent++;
   for(const [l,t,e,b] of part.rects){
     const x=(l+e)/2,z=(t+b)/2;
     assert.equal(at(x,z),a);camera(a,x,z)
   }
   for(const {x,z,dx,dz,width,to} of part.open){
     assert(R.free(r,x,z),r.id+' varattu kynnys '+[x,z]);
     assert.equal(at(x+.001*dx,z+.001*dz),a);
     assert.equal(at(x-.001*dx,z-.001*dz),to);assert.notEqual(a,to);
     assert(parts.get(to).open.some(d=>d.to===a&&d.x===x&&d.z===z&&d.width===width&&d.dx===-dx&&d.dz===-dz));
     assert(!R.indoorSight(r,{x:x+.01*dx,z:z+.01*dz},{x:x-.01*dx,z:z-.01*dz}));
     // Kävele kynnyksen keskilinjaa 32 cm molemmilla puolilla.
     // Rajapiste voi osua kumman tahansa puoliskon liukulukuun.
     walk.enter(r,{x:x+.32*dx,z:z+.32*dz,a:0});
     const p=walk.person;
     for(let i=0;i<32;i++){
       if(i!==16)assert.equal(at(p.x,p.z),i<16?a:to,r.id);
       walk.step(.02/3.25,{lx:-dx,ly:dz})
     }
     assert(Math.hypot(p.x-x+.32*dx,p.z-z+.32*dz)<.0001,r.id);
     camera(a,x+.01*dx,z+.01*dz);doors++
   }
   const [l,t]=a.box;
   for(const [,x,z] of batch.items)assert.equal(at(x+l,z+t),a,r.id);
   count+=batch.items.length;
   for(const point of ['entry','stairs'])assert.equal(!!batch[point],!!r[point]&&at(...r[point])===a);
   for(const [x,y,z] of mesh.lights)assert(Number.isFinite(y)&&at(x,z)===a,r.id+' valo '+[x,z]);
   const f=new Float32Array(mesh.buf),buf=new Uint8Array(mesh.buf);
   assert(mesh.ix.length>0&&mesh.ix.every(i=>i<f.length/5));let deck=false;
   for(let j=0;j<f.length;j+=5){
     assert(Number.isFinite(f[j]+f[j+1]+f[j+2]));
     if(buf[j*4+19]===21)deck=true
   }
   assert(deck,r.id)
 }
 assert.equal(count,r.items.length);items+=count;
 assert.equal(JSON.stringify(r),before,r.id+' alkuperäinen aineisto');
 floors++
}
for(const city of Object.keys(CITIES)){
 const rooms=indoorKeys(city).flatMap(k=>R.roomsOf(require('../maailma/'+k+'/sisat.json'),k,city));
 const world={left:-90,right:90,top:-90,bottom:90,start:{x:1,z:1}};
 const walk=R.state(world,{W:{free:()=>true},t:0,P:{}},{rooms,routes:[]});
 for(const r of rooms)check(r,walk);
 console.log(city,rooms.length,'tasoa OK')
}
assert.equal(floors,375);assert.equal(places,1652);
console.log({floors,places,views,one,bent,doors:doors/2,items,cameras});
// Mailan liike ei osu kadun vastustajaan. Maahan jääneen esineen
// sijainti ei vaihdu ovella eikä siirry samojen metrien mukana kerroksiin.
const t=makeEngine(joinCity('hki',CITIES.hki.parts.map(k=>require('../maailma/'+k+'/alue.json'))));
const [r]=R.roomsOf(require('../maailma/hki-valopaja/sisat.json'),'hki-valopaja','hki');
const s=t.create();s.explore();
const trip=s.trip=R.state(t,s,{rooms:[r],routes:[]});
s.pack=kits.city(s);const street=[s.P.x,s.P.z,s.P.ta];
trip.enter(r,{x:10,z:13,a:-Math.PI/2});
const foe=s.foes[0];Object.assign(foe,{t:'raato',x:s.P.x,z:s.P.z-1,hp:3,dead:false});
for(const move of ['left','right','up','down','spin']){
 s.step(.016,{shot:{move}});assert.equal(s.attack.move,move);
 for(let i=0;i<100;i++)s.step(.016,{});
 assert.equal(s.attack,null);assert.equal(foe.hp,3)
}
assert.deepEqual([s.P.x,s.P.z,s.P.ta],street);
assert(s.pack.select('puukko'));s.gear=s.pack.gear();
s.gear.step(.7,{shot:{move:'throw',a:-Math.PI/2}});
const dropped=s.pack.save();assert.equal(dropped.knife.room,r.id);
assert.equal(dropped.knife.state,'ground');assert(dropped.knife.z>11);
assert(s.gear.scene().knife);assert(t.okSave(s.dump()));
Object.assign(trip.person,{x:10,z:10.9});s.gear.step(1);assert(!s.gear.scene().knife);
assert.equal(s.gear.item().state,'ground');trip.leave();assert(!s.gear.scene().knife);
const restored=s.pack=kits.city(s,JSON.parse(JSON.stringify(dropped)));
trip.enter(r,{x:10,z:11.42,a:0});assert(restored.scene().knife);
assert(restored.select('maila'));restored.idle(1);
assert.equal(restored.save().knife.state,'held');assert.equal(foe.hp,3);
console.log('Sisällä ja ulkona · välineet, liikkeet, kynnys, tallenne ja nouto OK')

// Sama näkö- ja etäisyysehto napille ja ohjauskomennolle. Käytä
// alkuperäistä seinän peittämää kohtaa ja oikeaa porrastasannetta.
const load=(key,id)=>R.roomsOf(require('../maailma/'+key+'/sisat.json'),key,key.split('-')[0].slice(0,3))
 .find(q=>q.id===key+'/'+id);
const havu=load('jyv3-ita','havu'),hall=load('hki-meilahti12','torni-k0'),floor=load('hki-meilahti12','torni-k1');
const controls={use:{},ride:{},turn:{},goal:{}};
let visible=true;
const controller=R.controller({t,S:()=>s,ui:{$:id=>controls[id],inView:()=>visible,resume(){}}});
trip.enter(havu,{x:10.488,z:12.411,a:0});
assert(Math.hypot(trip.person.x-havu.entry[0],trip.person.z-havu.entry[1])<1.6);
assert.equal(trip.nearby(),null);assert(!controller.act());
trip.enter(hall);
for(const [kind,point,sign,d] of [['out',hall.entry,1,1.6],['stairs',hall.stairs,-1,1.55]]){
 const [x,z]=point;
 trip.enter(hall,{x:x+sign*(d+.01),z,a:0});
 controller.actions();assert(controls.use.hidden);assert(!controller.act());
 trip.step(.02/3.25,{lx:-sign});assert.equal(trip.nearby()?.kind,kind);
 visible=false;controller.actions();assert(controls.use.hidden);assert(!controller.act());
 visible=true;controller.actions();assert(!controls.use.hidden)
}
assert(floor);
s.pack=kits.city(s);s.gear=null;
s.walkers=[];s.emptyHands=true;
s.voima=require('../botit/toiminta.js').create(s,{random:()=>.5});
for(const [move,kind] of [['up','kick'],['left','hand']]){
 s.voima.input({shot:{move}});assert.equal(s.voima.gesture.kind,kind);
 for(let j=0;j<90;j++)s.step(1/60,{});
 assert(!s.voima.busy);assert.equal(s.voima.get(foe).value,100)
}
s.voima.samplePower(s.P,12);
const old=trip.person.x;
s.step(.05,{lx:1,ly:0});assert.equal(trip.person.x,old);
for(let j=0;j<450;j++)s.step(1/60,{});
assert(s.voima.can(s.P));assert(s.voima.pace(s.P)<1);
s.step(.05,{lx:1,ly:0});assert(trip.person.x>old&&trip.person.x-old<.16);
s.voima.samplePower(s.P,100);s.voima.input({shot:{move:'left'}});
assert(s.voima.busy);trip.enter(floor);assert(!s.voima.busy);
s.emptyHands=false;assert(s.pack.select('puukko'));s.gear=s.pack.gear();
s.gear.step(.9,{shot:{move:'throw',a:0}});
const after=s.pack.save();assert.equal(after.knife.room,floor.id);assert(s.pack.scene().knife);
trip.enter(hall);s.gear.step(1);assert(!s.pack.scene().knife);
assert.equal(s.pack.save().knife.state,'ground');
trip.enter(floor);assert(s.pack.scene().knife);
console.log('Lähellä, kaukana, katveessa ja rajauksen ulkopuolella · eleet, lepo ja kerrosten eristys OK')
