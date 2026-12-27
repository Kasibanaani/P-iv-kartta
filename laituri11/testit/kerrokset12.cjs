// Tarkista tuotannon oikea ruuturekisteri, moduulit ja viitteet ilman koepohjaa.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../index.html','utf8');
const code=id=>src.split('<script id="'+id+'">')[1].split('</script>')[0];
const {CITIES,TILES,joinCity,makeEngine,indoorKeys,Mod,Tarinadata}=Function(code('engine')+'\n'+code('models')+'\n'+code('tarinadata')+'\nreturn {CITIES,TILES,joinCity,makeEngine,indoorKeys,Mod,Tarinadata}')();
const R=require('../retki.js'),B=require('../pyora/pyora.js');
const roads=require('../maailma/tiet3/reitit.json'),gates=require('../maailma/tiet7/liittymat.json');
const expected={hki:[60,38,109,635],tre:[30,36,73,283],jyv:[30,26,73,734]};
const all=Tarinadata.empty();let maxBytes=0;
for(const [id,spec] of Object.entries(CITIES)){
 const packs=indoorKeys(id).map(k=>require('../maailma/'+k+'/sisat.json'));
 const parts=spec.parts.map(k=>require('../maailma/'+k+'/alue.json'));
 const t=makeEngine(joinCity(id,parts)),s=t.create();s.explore();
 const data=R.prepare(t,s.W,packs,roads,CITIES,gates);
 const trip=s.trip=R.state(t,s,data,null,B);
 const [old,n,floors,zones]=expected[id];
 assert.equal(trip.doors.length,n+old);assert.equal(trip.rooms.length,old+floors);
 assert.equal(new Set(trip.rooms.map(r=>r.id)).size,old+floors);
 assert.equal(trip.rooms.reduce((n,r)=>n+r.zones.length,0),zones);
 let transitions=0;
 for(const door of trip.doors){
   assert.equal(door.level,0);Object.assign(s.P,{x:door.x,z:door.z});
   assert.equal(trip.nearby()?.o?.id,door.id,'Ovi '+door.id);
   trip.enter(door);
   assert.equal(trip.nearby()?.kind,'out',door.id);
   const group=trip.rooms.filter(q=>q.building===door.building);
   assert.equal(trip.levels().length,group.length===1?0:group.length);
   for(const r of group){
     const {buf,ix,lights}=Mod.interior(r);
     assert(buf.byteLength>0&&ix.length&&ix.every(i=>i<buf.byteLength/20));
     assert(lights.every(a=>a.flat().every(Number.isFinite)));
     const view=new Float32Array(buf);for(let i=0;i<view.length;i+=5)assert(Number.isFinite(view[i]+view[i+1]+view[i+2]));
     maxBytes=Math.max(maxBytes,buf.byteLength+ix.byteLength);
     if(r.stairs){
       trip.enter(r,{x:r.stairs[0],z:r.stairs[1],a:0});
       assert.equal(trip.nearby()?.kind,'stairs');
       assert(!trip.changeFloor(r.id));assert(!trip.changeFloor(trip.doors.find(v=>v!==door).id));
       for(const other of group)if(other!==r){
         assert(trip.changeFloor(other.id));assert.equal(trip.inside.id,other.id);
         assert.deepEqual([trip.person.x,trip.person.z],other.stairs);
         assert(trip.changeFloor(r.id));transitions++
       }
     }else trip.enter(r);
     const save=trip.save(),copy=R.state(t,s,data,save,B);
     assert.equal(copy.inside.id,r.id);assert(copy.found.has(r.id));
     const tile=parts.find(({bounds:[a,b,c,d]})=>r.x>=a&&r.z>=b&&r.x<=c&&r.z<=d).id;
     const place={city:id,tile,x:r.x,z:r.z,name:r.name,room:r.id,rx:r.entry[0],rz:r.entry[1]};
     for(const zone of r.zones){
       assert(R.free(r,...zone.at));
       const p={...place,zone:zone.id,zoneName:zone.name,rx:zone.at[0],rz:zone.at[1]};
       all.notes.push({id:'p'+all.notes.length,text:'Koe',place:p})
     }
     if(!r.zones.length)all.notes.push({id:'p'+all.notes.length,text:'Koe',place})
   }
   trip.leave()
 }
 assert.equal(trip.found.size,old+floors);assert(t.okSave(s.dump()));
 console.log(id,'ovet',trip.doors.length,'tasoja',trip.rooms.length,'siirtymäpareja',transitions,'paikkoja',zones,'karttakohteita',t.city.landmarks.length)
}
assert.deepEqual(Tarinadata.parse(JSON.stringify(all)),all);
console.log('JSON-läpikäynti ·',all.notes.length,'paikkaa · suurin aktiivisen kerroksen piirtoaineisto',maxBytes,'tavua')
