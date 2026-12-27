// Geometriaa ja kulkua testataan Retken omalla vapaa tila -tarkistuksella.
'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const pack=require('./sisat.json'),Retki=require('../../retki.js');
const floors=Retki.roomsOf(pack,pack.id,'hki');
const solid=new Set('table chair sofa bed shelf counter desk cabinet crate plant sink stove lamp'.split(' '));
const world=new Map(),errors=[],ids=new Set(),layouts=new Set();
const check=(r,v,e)=>{if(!v)errors.push(r.id+' '+e)};
for(const r of floors){
 if(!world.has(r.buildingId))world.set(r.buildingId,[]);
 world.get(r.buildingId).push(r);
 check(r,!layouts.has(JSON.stringify(r.walls)),'pohjan toisto');
 layouts.add(JSON.stringify(r.walls));
 for(const [id,name,x,z]of r.spaces){
   const key=r.id+'/'+id;
   check(r,name&&!ids.has(key)&&Retki.free(r,x,z,.37),'paikka '+id+' '+[x,z]);
   ids.add(key);
 }
 const [w,h]=r.size;
 check(r,Retki.free(r,...r.entry,.65)&&Retki.free(r,...r.stairs,.75),'tulo');
 for(const [i,[m,x,z,a,b]]of r.items.entries()){
   check(r,x-a/2>=0&&z-b/2>=0&&x+a/2<=w&&z+b/2<=h,'reuna '+m+' '+[x,z]);
   if(!solid.has(m))continue;
   for(const [q,u,v,c,d]of r.items.slice(i+1)){
     if(!solid.has(q))continue;
     check(r,Math.abs(u-x)>=(c+a)/2-.001||Math.abs(v-z)>=(b+d)/2-.001,'päällekkäin '+m+' '+q+' '+[x,z,u,v]);
   }
   for(const [p,q,u,v]of r.walls)
     check(r,Math.abs(x-(p+u)/2)>=a/2+.079+Math.abs(p-u)/2||Math.abs(z-(q+v)/2)>=b/2+.079+Math.abs(q-v)/2,'kaluste seinässä '+m+' '+[x,z]);
 }
 for(const [a,b,c,d]of r.walls)check(r,Math.min(a,c)>=0&&Math.max(a,c)<=w&&Math.min(b,d)>=0&&Math.max(b,d)<=h&&!Retki.free(r,(a+c)/2,(b+d)/2),'seinä');
}
for(const rows of world.values()){
 assert(rows.length>=2);
 rows.forEach((r,i)=>{
  assert.equal(i,r.level);assert.deepEqual(r.door,rows[0].door);
  assert.deepEqual(r.stairs,rows[0].stairs);assert.equal(r.id,pack.id+'/'+r.buildingId+'-k'+i)
 });
}
console.log('Rakennukset ja kerrokset',world.size,floors.length,'huoneet',ids.size,'pohjat',layouts.size);
if(errors.length){console.log(errors.length,'virhettä',errors.slice(0,12));process.exitCode=1}

// Paikkamuistiinpanojen kiinteä pohja. Uudet tasot lisätään listan loppuun.
// Nimiä, värejä ja käyttötekstejä voi hioa viitteitä muuttamatta.
const v12=pack.rooms.slice(0,108).map(r=>[r.id,r.buildingId,r.level,r.size,r.door,r.entry,r.stairs,
  r.spaces.map(([id,,x,z])=>[id,x,z])]);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(v12)).digest('hex'),
  'cc0fb5de54de9535c601252b8f285ff02d0d8a8416ff64f23894b786787bde5a',
  'Alkuperäinen huone, ovi tai porrastasanne vaihtoi paikkaa. Säilytä viitteet.');

// Hae 25 cm:n verkosta käytävä, seuraa sitä pelin liikkeellä ja palaa.
function explore(r){
 const [w,h]=r.size,W=w*4+1,H=h*4+1;
 const key=([x,z])=>Math.round(x*4)+W*Math.round(z*4);
 const xy=i=>[i%W/4,Math.floor(i/W)/4];
 const parent=new Int32Array(W*H).fill(-1),q=new Int32Array(W*H);
 const start=key(r.entry);
 q[0]=start;parent[start]=start;
 let n=1;
 for(let i=0;i<n;i++){
   for(const d of [-W,1,W,-1]){
     const j=q[i]+d;
     if(parent[j]!==-1)continue;
     if(!Retki.free(r,...xy(j),.40)){parent[j]=-2;continue}
     parent[j]=q[i];q[n++]=j;
   }
 }
 const S={P:{x:r.x,z:r.z},W:{sight:()=>true,free:()=>true},t:0};
 const context={left:-2500,top:-2500,right:1500,bottom:500,start:{x:r.x,z:r.z}};
 const data={rooms:[r],routes:[]};
 const trip=Retki.state(context,S,data,null,null);
 trip.enter(r);
 function walk([x,z]){
   const p=trip.person;
   for(let j=0;j<1000;j++){
     const a=x-p.x,b=z-p.z,d=Math.hypot(a,b);
     if(d<.025)return;
     trip.step(Math.min(1/60,d/3.25),{lx:a/d,ly:-b/d});
   }
   assert.fail(r.id+' este '+[p.x,p.z]+' → '+[x,z]);
 }
 for(const dest of [r.stairs,...r.spaces.map(p=>p.slice(2))]){
   let i=key(dest),d=0;
   assert(parent[i]>=0,r.id+' suljettu '+dest);
   const line=[dest];
   while(i!==start){
     if(parent[i]-i!==d)line.push(xy(i));
     d=parent[i]-i;i=parent[i];
   }
   line.push(xy(i),r.entry);
   for(const p of [...line].reverse())walk(p);
   const saved=JSON.parse(JSON.stringify(trip.save()));
   const t=Retki.state(context,S,data,saved,null);
   assert.equal(t.inside.id,r.id);
   assert.deepEqual(t.save().inside,saved.inside);
   for(const p of line)walk(p);
 }
 trip.leave();assert(!trip.local());
}
for(const r of floors)explore(r);
console.log('Kaikki paikat, tasanteet, paluu ja kerroksen tallennus OK');
