'use strict';
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const part=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const {CITIES,TILES,INDOORS,joinCity,makeEngine,D}=Function(part('engine')+part('tarinadata')+';return {CITIES,TILES,INDOORS,joinCity,makeEngine,D:Tarinadata}')();
const ui=part('ui');
const bind=Function('areaId','TJ','CITIES','TILES','entry','hypot',ui.slice(ui.indexOf('function location11('),ui.indexOf('function here11('))+';return location11');
const R=require('../retki.js');
const store=new Map(),mem={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const a=D.open(()=>mem);
for(const [id,spec] of Object.entries(CITIES)){
 const t=makeEngine(joinCity(id,spec.parts.map(k=>require('../maailma/'+k+'/alue.json'))));
 const locate=bind(id,t,CITIES,TILES,spec,Math.hypot),at=locate(t.start.x,t.start.z);
 assert.equal(at.city,id);
 a.doc.notes.push({id:D.id(),text:'Ää\n<koe> & "1"',place:at});
 const rooms=INDOORS.filter(k=>TILES[k].id===id).flatMap(k=>R.roomsOf(require('../maailma/'+k+'/sisat.json'),k,id));
 for(const r of rooms){
   const p=locate(r.x,r.z,r,...r.entry);assert.equal(p.room,r.id);
   assert(R.free(r,p.rx,p.rz));
   a.doc.notes.push({id:D.id(),place:p,text:'Testi'});
   assert(a.save(),id+' '+r.id)
 }
 console.log('Paikkatunnisteet',id,rooms.length,'sisätilaa OK')
}
const notes=a.doc.notes,one={id:D.id(),title:'A',text:'',places:notes.map(n=>n.place),noteIds:notes.map(n=>n.id)};
const two={id:D.id(),title:'B',text:'测试',places:[],noteIds:[notes[0].id]};
a.doc.stages.push(one,two);assert(D.move(a.doc.stages,1,-1));assert(!D.move(a.doc.stages,0,-1));assert(a.save());
const raw=a.print();assert.deepEqual(D.parse(raw),a.doc);
const b=D.open(()=>mem);assert.deepEqual(a.doc,b.doc);
for(const bad of [
 o=>o.version++,o=>o.notes.push(o.notes[0]),o=>o.notes[0].place.city='__proto__',
 o=>o.notes[0].place.x=-1e9,o=>o.notes[1].place.rx='1',o=>o.stages[0].noteIds.push('ei-ole'),
 o=>o.stages[1].noteIds.push(notes[0].id),o=>o.notes[1].place.room='muu',o=>o.unexpected=2]){
 const d=JSON.parse(raw);bad(d);assert.throws(()=>a.replace(JSON.stringify(d)));assert.equal(a.print(),raw)
}
a.replace(JSON.stringify(D.empty()));assert.equal(a.doc.notes.length,0);assert.deepEqual(JSON.parse(a.backup()),b.doc);
b.doc.notes[0].text='Toinen ikkuna';assert(!b.save());assert(b.dirty);assert.match(b.print(),/Toinen ikkuna/);
assert.deepEqual(D.open(()=>mem).doc,D.empty());a.replace(a.backup());assert.equal(a.print(),raw);
const blocked=D.open(()=>{throw Error('Ei tilaa')});
blocked.doc.notes.push(notes[0]);assert(!blocked.save());assert(blocked.dirty);assert.equal(D.parse(blocked.print()).notes.length,1);
const over=D.open(()=>({...mem,setItem(){throw Error('Ei tilaa')}}));
over.doc.stages[0].text='Ää';assert(!over.save());assert.equal(D.open(()=>mem).print(),raw);
store.set(D.key,'ei JSON');const broken=D.open(()=>mem);assert(!broken.save());assert.equal(store.get(D.key),'ei JSON');
console.log('Vaiheet, linkit, JSON, väärät versiot, samanaikainen kirjoitus, varakopio ja estetty tallennus OK');
