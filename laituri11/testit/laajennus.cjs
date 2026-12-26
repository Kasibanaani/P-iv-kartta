// node laituri11/testit/laajennus.cjs [oman alue.json-tiedoston polku ...]
// Kokeen lisäruudut eivät muuta pelin avattujen alueiden luetteloa.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),src=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {CITIES,TILES,makeEngine,joinCity,densityFor,loadAreas}=Function(src+';return {CITIES,TILES,makeEngine,joinCity,densityFor,loadAreas}')();
const supplied=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p,'utf8')));
const pack=k=>require('../maailma/'+k+'/alue.json');
for(const p of supplied)assert(TILES[p.id]?.via,'Tuntematon lisäruutu '+p.id);
const fake=(key,core)=>{
 const {box,via,id}=TILES[key],links=via.map(name=>core.flatMap(p=>p.links).find(l=>l.id===name));
 return {schema:1,id:key,bounds:box,origin:CITIES[id].origin,crs:CITIES[id].crs,links,landmarks:[],
   spawn:[box[0]+175,185],b:[],g:[],x:[],t:[],rails:[],props:[],credit:'Koe',licenseUrl:'https://example.org/'}
};
async function check(){
 const read=[];
 for(const [id,spec] of Object.entries(CITIES)){
  const core=spec.core.map(pack),extras=Object.keys(TILES).filter(k=>TILES[k].id===id&&TILES[k].via&&!TILES[k].base&&!TILES[k].round);
  const engine=parts=>makeEngine(joinCity(id,parts));
  const base=engine(core).create();
  base.hits=14;base.foes[0].hp=0;base.foes[0].dead=true;
  const pin=core[0].id+'/'+core[0].landmarks[0].id;base.pin=pin;base.seen.clear();base.seen.add(pin);
  const saved=JSON.parse(JSON.stringify(base.dump()));
  // Vertaa kahta palautettua peliä, jotta molemmat kulkevat kulman normalisoinnin kautta.
  const restored=engine(core).create(saved).dump();
  const staged=extras.map(k=>supplied.find(p=>p.id===k)||(spec.parts.includes(k)?pack(k):fake(k,core)));
  for(const k of extras){
   const invalid=fake(k,core);invalid.links=invalid.links.map(l=>({...l,z:l.z+1}));
   assert.throws(()=>joinCity(id,[...core,invalid]),/Liitos/);
  }
  for(const set of [...staged.map(p=>[p]),...(staged.length>1?[staged]:[])]){
   const parts=[...core,...set],next=engine(parts),s=next.create(saved),copy=s.dump();
   assert(next.okSave(copy));assert.equal(s.target().id,pin);assert.equal(s.hits,14);assert(s.seen.has(pin));
   assert.deepEqual(copy.foeIds.slice(0,saved.foeIds.length),saved.foeIds);
   assert.deepEqual(copy.foes.slice(0,saved.foes.length),restored.foes);
   assert.deepEqual(s.W.props.slice(0,base.W.props.length),base.W.props);
   assert.deepEqual(engine([...parts].reverse()).create(saved).dump(),copy);
   for(const limit of [2048,4096,8192]){
    const m=densityFor(next,limit);
    assert(m>=1&&m*next.N<=limit&&m*next.H<=limit&&m*m*next.N*next.H<=4500000)
   }
   for(const tile of set){
    assert(s.W.free(...tile.spawn,.43),tile.id+' aloitus');
    for(const name of TILES[tile.id].via){
     const {x,z}=tile.links.find(p=>p.id===name);
     for(const sign of [-1,1]){
      const r=next.create();
      Object.assign(r.P,{x:x-2*sign,z,inv:10});
      for(let i=0;i<68;i++)r.step(1/60,{lx:sign,ly:0});
      assert((r.P.x-x)*sign>1.5,tile.id+' '+name+' suunta '+sign);
      assert.equal(next.create(r.dump()).P.x,r.P.x)
     }
    }
   }
   console.log('OK',id,set.map(p=>p.id+(p.credit==='Koe'?' (testiruutu)':'')).join(', '),next.N+' × '+next.H,'m · vanha tallenne ja esineet, liitos ja paluu, piirron rajat');
  }
  const mock={...spec,parts:[...spec.core,...extras]};
  const values=await loadAreas(mock,async url=>{
    const key=url.split('/')[2];read.push(key);
    const a=[...core,...staged].find(p=>p.id===key);
    return {ok:true,arrayBuffer:async()=>new TextEncoder().encode(JSON.stringify(a)).buffer}
  },()=>{});
  assert.deepEqual(values.map(p=>p.id),mock.parts);
  assert.deepEqual(read.splice(0),mock.parts);
  await assert.rejects(loadAreas(mock,async()=>({ok:true,arrayBuffer:async()=>new TextEncoder().encode('{}').buffer}),()=>{}),/aluetunnus/);
  await assert.rejects(loadAreas(mock,async()=>({ok:false,status:404}),()=>{}),/404/);
  await assert.rejects(loadAreas(mock,async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(524289)}),()=>{}),/suuri/);
 }
 console.log('OK · valitun kaupungin latausjärjestys, puuttuva ja liian suuri paketti')
}
check().catch(e=>{console.error(e);process.exitCode=1});
