// Run from the repository root with node laituri11/testit/maailma.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const {makeEngine,joinCity,CITIES,TJ}=new Function(src.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]+';return {makeEngine,joinCity,CITIES,TJ}')();
function sample(id,spec){
 const bounds=id==='hki-asema'?[0,0,500,500]:id==='hki-lansi'?[-500,0,0,500]:spec.bounds;
 const x=bounds[0]+300;
 return {schema:1,id,bounds,origin:spec.origin,crs:spec.crs,spawn:[x,100],
  b:[[[x*10,1200,x*10+150,1200,x*10+150,1400,x*10,1400,x*10,1200]]],
  g:[[1,[x*10,600,x*10+50,600,x*10+50,800,x*10,800,x*10,600]]],t:[['tree',x*10+44,1000]],x:[],
  links:[{id:'sauma1',name:'A',x:0,z:100},{id:'sauma2',name:'B',x:0,z:112}],
  landmarks:[1,2,3].map(i=>({id:'m'+i,name:'A'+i,x:x+i*2,z:102})),rails:[],props:[],
  credit:'Koeruutu',licenseUrl:'https://example.org/'}
}
function verify(id,parts){
 const city=joinCity(id,parts),t=makeEngine(city),s=t.create(),w=s.W;
 assert.equal(t.N*t.H,w.H.length);
 assert(w.free(s.P.x,s.P.z,.5));
 assert.equal(s.stage,3);
 assert(!s.nearby());
 assert(s.foes.length>0&&s.robots.length>0);
 const d=s.dump();assert(t.okSave(d));assert(!TJ.okSave(d));assert(!t.okSave(TJ.create().dump()));
 assert(!t.okSave({...d,city:'muu'}));assert(!t.okSave({...d,z:t.bottom+1}));
 const other=makeEngine(joinCity(id,[...parts].reverse())).create();
 assert.deepEqual(other.dump(),d);
 s.pin=city.landmarks[0].id;s.seen.add(city.landmarks[1].id);
 s.foes[0].hp=0;s.foes[0].dead=true;
 const saved=s.dump(),r=t.create(JSON.parse(JSON.stringify(saved)));
 assert.equal(r.target().id,s.pin);assert(r.seen.has(city.landmarks[1].id));assert(r.foes[0].dead);
 for(let i=0;i<80;i++)r.step(1/60,{lx:.6,ly:.6});
 assert(t.DIST(r.P,t.start)>.1);assert(t.okSave(r.dump()));
 assert(w.touch(t.left,t.top,.5)&&w.touch(t.right,t.bottom,.5));
 for(const part of parts){
  assert(part.landmarks.length>=3&&part.links.length>=2);
  assert(w.free(...part.spawn,.43),part.id+' spawn');
  assert.equal(new Set(part.landmarks.map(k=>k.id)).size,part.landmarks.length);
 }
 if(id==='hki'){
   for(const key of ['sauma1','sauma2']){
     const [a,b]=parts.map(p=>p.links.find(k=>k.id===key));assert(a&&b,key);
     assert.equal(a.x,0);assert.equal(b.x,0);assert.equal(a.z,b.z);
     for(const sign of [-1,1]){
       const player=t.create();Object.assign(player.P,{x:-2*sign,z:a.z,inv:10});
       for(let j=0;j<68;j++)player.step(1/60,{lx:sign,ly:0});
       assert(sign*player.P.x>1.5,key+' '+sign+' '+player.P.x);
       assert(t.okSave(player.dump()));assert.equal(t.create(player.dump()).P.x,player.P.x)
     }
   }
 }
 console.log('OK',id,t.N+' × '+t.H,'m · rakennuksia',t.blocks.length,'pintoja',t.ground.length,'paikkoja',city.landmarks.length,'· reuna, ohjaus, pysyvyys, tallenteet');
 return t
}
const packs={};
for(const [id,spec] of Object.entries(CITIES)){
 const parts=spec.parts.map(k=>sample(k,spec)),t=verify(id,parts);
 if(id==='hki'){
  const w=t.create().W;assert(w.H[t.index(-196,125)]>0);
  assert(w.touch(-195.6,100,.42));
 }
 assert.throws(()=>joinCity(id,[{...parts[0],crs:0},...parts.slice(1)]));
 packs[id]=parts;
}
if(require.main===module&&!process.argv.includes('--pohja')){
 for(const [id,spec] of Object.entries(CITIES)){
  const parts=spec.parts.map(k=>require('../maailma/'+k+'/alue.json'));verify(id,parts)
 }
}
module.exports={packs,makeEngine,joinCity,CITIES,TJ};
