// Run from the repository root with node laituri11/testit/maailma.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const {makeEngine,joinCity,CITIES,TJ,TILES}=new Function(src.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]+';return {makeEngine,joinCity,CITIES,TJ,TILES}')();
function sample(id,spec){
 const bounds=TILES[id].box;
 const links=[{id:'sauma1',name:'A',x:0,z:100},{id:'sauma2',name:'B',x:0,z:112}];
 for(const k of spec.parts){
  const tile=TILES[k],edge=tile.box[0]<spec.bounds[0]+1?tile.box[2]:tile.box[0];
  for(const name of tile.via||[])if(id===k||id===tile.base||spec.core.includes(id))links.push({id:name,name,x:edge,z:200})
 }
 const x=bounds[0]+300,z=bounds[1]+100;
 return {schema:1,id,bounds,origin:spec.origin,crs:spec.crs,spawn:[x,z],
  b:[[[x*10,1200,x*10+150,1200,x*10+150,1400,x*10,1400,x*10,1200]]],
  g:[[1,[x*10,600,x*10+50,600,x*10+50,800,x*10,800,x*10,600]]],t:[['tree',x*10+44,1000]],x:[],
  links,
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
// The metre grid is a conservative walkability check. At 0.5 m intervals
// a 0.42 m clearance covers a 0.32 m player along the complete segment.
function routes(t){
 const s=t.create(),w=s.W,city=t.city,queue=new Int32Array(t.N*t.H);
 const distance=new Int32Array(queue.length).fill(-1);
 const near=city.landmarks.map(p=>({p,range:Infinity,steps:0}));
 const x0=t.left+.5,z0=t.top+.5,cell=(x,z)=>Math.floor(x-t.left)+Math.floor(z-t.top)*t.N;
 let n=0;const at=cell(s.P.x,s.P.z);
 for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
   const k=at+j*t.N+i,x=x0+k%t.N,z=z0+Math.floor(k/t.N);
   if(w.free(x,z,.43)&&Math.hypot(x-s.P.x,z-s.P.z)<1.55&&w.sight(s.P,{x,z})){
     queue[n++]=k;distance[k]=0
   }
 }
 assert(n,city.id+' aloitus');
 for(let i=0;i<n;i++){
   const k=queue[i],x=x0+k%t.N,z=z0+Math.floor(k/t.N);
   for(const a of near){
     const d=(x-a.p.x)**2+(z-a.p.z)**2;
     if(d<a.range){a.range=d;a.steps=distance[k]}
   }
   for(const offset of [-1,1,-t.N,t.N]){
     const j=k+offset;
     if(distance[j]!==-1)continue;
     const a=x0+j%t.N,b=z0+Math.floor(j/t.N);
     if(a<t.left+1.32||b<t.top+1.32||a>t.right-1.32||b>t.bottom-1.32)continue;
     if(!w.free(a,b,.42)||w.touch((x+a)/2,(z+b)/2,.42))continue;
     distance[j]=distance[k]+1;queue[n++]=j
   }
 }
 console.log(city.name,n,'m² · ruudukossa saavutetut pisteet',near.map(a=>[a.p.name,Math.sqrt(a.range).toFixed(1),a.steps]));
 for(const a of near)assert(Math.sqrt(a.range)<=(a.p.radius||18),city.id+' '+a.p.name+' ei saavutettavissa');
 return distance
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
  const parts=spec.parts.map(k=>require('../maailma/'+k+'/alue.json'));routes(verify(id,parts))
 }
}
module.exports={packs,makeEngine,joinCity,CITIES,TJ,TILES};
