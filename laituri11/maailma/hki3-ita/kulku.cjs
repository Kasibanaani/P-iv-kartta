// node laituri11/maailma/hki3-ita/kulku.cjs [laituri11-hakemisto]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const pack=id=>id==='hki3-ita'?require('./alue.json'):require(path.join(root,'maailma',id,'alue.json'));
const east=pack('hki3-ita'),west=pack('hki-ita'),interior=require('./sisat.json');
const source=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
// 5655e0ed:n kokeessa rekisteröidään uusi aineisto muistissa.
function register(source) {
  if (/['"]hki3-ita['"]/.test(source)) {
    if (/const OPEN_AREAS=\[[^\]]*hki3-ita/.test(source))return source;
    return source.replace(/(const OPEN_AREAS=\[[^\]]*)\]/,"$1,'hki3-ita']");
  }
  const a='\n};\nconst extent=', b='const OPEN_AREAS=[';
  assert(source.includes(a)&&source.includes(b),'Tarkista alueluettelo');
  return source.replace(a,",\n'hki3-ita':{id:'hki',box:[1000,0,1500,500],via:['hallituskatu-ita','aleksanterinkatu-ita'],name:'Pohjoisranta'}"+a)
    .replace(/(const OPEN_AREAS=\[[^\]]*)\]/,"$1,'hki3-ita']");
}
function engine(src) {
  const {CITIES,joinCity,makeEngine}=Function(src+';return {CITIES,joinCity,makeEngine}')();
  return makeEngine(joinCity('hki',CITIES.hki.parts.map(pack)));
}
const code=register(source), T=engine(code), s=T.create(), W=s.W;
console.log(T.city.parts.map(p=>p.id).join(' + '), T.N, T.H, code===source?'yhteinen':'koerekisteri');

assert.equal(east.schema,1);
assert.deepEqual(east.bounds,[1000,0,1500,500]);
assert.deepEqual([east.crs,...east.origin],[3879,25496520,6673390]);
assert.deepEqual([T.start.x,T.start.z],pack('hki-asema').spawn);
assert(fs.statSync(path.join(__dirname,'alue.json')).size<=524288);
assert(east.t.every(([,x,z])=>Number.isInteger(x)&&Number.isInteger(z)&&x>=10000&&x<15000&&z>=0&&z<5000));
assert(east.props.every(([,x,z,a])=>Number.isFinite(a)&&x>=1000&&x<1500&&z>=0&&z<500));
for (const k of ['b','g','x']) {
  function cuts(p) {
    const result=[];
    for(const poly of p[k]) for(const r of k==='b'?poly:k==='g'?poly.slice(1):[poly]) {
      if(p===east) {
        assert(r.length%2===0&&r.every((v,i)=>Number.isInteger(v)&&(i%2?v>=0&&v<=5000:v>=10000&&v<=15000)));
        if(k!=='x') {assert(r.length>=8);assert.deepEqual(r.slice(0,2),r.slice(-2))}
      }
      for(let i=0;i<r.length;i+=2)if(r[i]===10000){
        if(k==='x')result.push(r[i+1]);
        else if(r[i+2]===10000)result.push([Math.min(r[i+1],r[i+3]),Math.max(r[i+1],r[i+3]),k==='g'?poly[0]:0]);
      }
    }
    return result.sort();
  }
  assert.deepEqual(cuts(east),cuts(west),k);
  console.log('Yhteinen reuna',k,cuts(east).length);
}
for(const r of west.rails.filter(r=>r.at(-1)[0]===1000))
  assert(east.rails.some(t=>t[0][0]===1000&&t[0][1]===r.at(-1)[1]));
assert(W.free(...east.spawn,.6));
assert(s.foes.every(f=>Math.hypot(f.x-east.spawn[0],f.z-east.spawn[1])>10));
for(const p of east.landmarks) assert(W.free(p.x,p.z,.55),p.name);
for(const p of east.links) assert(W.free(p.x,Math.max(3,Math.min(497,p.z)),.55),p.id);
function save(state) {
  const d=JSON.parse(JSON.stringify(state.dump()));
  assert(T.okSave(d));
  const r=T.create(d);
  assert.deepEqual([r.P.x,r.P.z,r.pin,...r.seen],[d.x,d.z,d.pin,...d.seen]);
  return r;
}
if(source!==code) {
  const old=engine(source).create();
  old.pin='hki-ita/senaatintori';
  old.seen.add('hki-asema/kivi');
  const before=old.dump(), after=save(old).dump();
  for (const [i,k] of before.foeIds.entries()){
    const j=after.foeIds.indexOf(k);
    assert(j>=0,k);
    assert.deepEqual(after.foes[j].slice(0,2),before.foes[i].slice(0,2));
  }
  console.log('OK · neljän ruudun tallenne ja',before.foeIds.length,'aiempaa tunnusta');
}
for (const [id,z] of [['hallituskatu-ita',371.3],['aleksanterinkatu-ita',471.8]]) {
  const p=east.links.find(l=>l.id===id);
  assert.deepEqual([p.x,p.z],[1000,z]);
  assert.deepEqual(p,west.links.find(l=>l.id===id));
  let a=T.create();
  Object.assign(a.P,{x:998,z,inv:10});
  a.pin='hki3-ita/halkolaituri';
  for (const sign of [1,-1]) {
    for(let i=0;i<68;i++) a.step(1/60,{lx:sign,ly:0});
    assert(sign*(a.P.x-1000)>1.4,id);
    a=save(a);
  }
  console.log('OK ·',p.name,z,'ylitys, tallennus ja paluu');
}
function atSea({x,z}) {
  for (const [kind,r] of east.g) if(kind===0){
    let v=0;
    for(let i=2;i<r.length;i+=2) {
      const a=r[i-2]/10,b=r[i-1]/10,c=r[i]/10,d=r[i+1]/10;
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a) v^=1;
    }
    if(v)return true;
  }
  return false;
}
assert(!s.foes.some(atSea)&&!s.robots.some(atSea),'aloitus vedessä');
let edge=0;
for(const [kind,r] of east.g)if(kind===0)for(let i=2;i<r.length;i+=2){
  const x=r[i-2]/10,z=r[i-1]/10,u=r[i]/10,v=r[i+1]/10;
  const n=Math.ceil(Math.hypot(x-u,z-v)*10);
  for(let j=0;j<n;j++){
    const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
    if(a>=1499.99||b>=499.99||b<=.01)continue;
    assert(W.touch(a,b,.32),'laiturin reuna '+a+', '+b);
    edge++;
  }
}
assert(edge>5000);
console.log('OK · rantakaide',edge,'näytettä ja veden ulkopuoliset lähtöpaikat');

// Sisätilojen erillinen sopimuskoe. Käyttää oikeita ulko-ovia ja moottorin
// ulkotallennetta. Huoneen tila kiertää omana JSON-koerivinään.
assert.deepEqual([interior.schema,interior.id,interior.city,interior.rooms.length],[1,east.id,'hki',30]);
for (const key of ['id','name','door']) assert.equal(new Set(interior.rooms.map(r=>JSON.stringify(r[key]))).size,30);
assert.equal(new Set(interior.rooms.map(r=>JSON.stringify([r.size,r.walls,r.items]))).size,30);
const pass=new Set('rug mat paper book cup poster window'.split(' '));
const solid=new Set('table chair sofa bed shelf counter desk cabinet crate plant sink stove lamp'.split(' '));
const mod=path.join(root,'retki.js');
const retki=fs.existsSync(mod)?require(mod):null;
const runtimeData=retki?.prepare(T,W,[interior],null,{hki:T.city});
function roomWalk(r) {
  const [w,h]=r.size,[ex,ez]=r.entry;
  assert(w>0&&h>0&&w<=40&&h<=40&&['wood','tile','concrete','carpet'].includes(r.floor));
  const blocks=[];
  for(const [a,b,c,d] of r.walls){
    assert(a>=0&&a<=w&&c>=0&&c<=w&&b>=0&&b<=h&&d>=0&&d<=h&&(a===c||b===d),r.name+' seinä '+[a,b,c,d]);
    blocks.push([Math.min(a,c)-.08,Math.min(b,d)-.08,Math.max(a,c)+.08,Math.max(b,d)+.08]);
  }
  for(const [m,x,z,u,v,col] of r.items) {
    assert(solid.has(m)||pass.has(m),m);
    assert(/^#[0-9a-f]{6}$/.test(col)&&u>0&&v>0&&x>=u/2&&x<=w-u/2&&z>=v/2&&z<=h-v/2,r.name+' '+m);
    if(solid.has(m)){
      assert(!blocks.some(([a,b,c,d])=>x+u/2>a&&x-u/2<c&&z+v/2>b&&z-v/2<d),r.id+' · päällekkäinen '+m);
      blocks.push([x-u/2,z-v/2,x+u/2,z+v/2]);
    }
  }
  // Testaa sekä lähdeaineiston mitat että pelissä seisovat kehykset ja taulut.
  const live=runtimeData?.rooms.find(o=>o.id===east.id+'/'+r.id);
  const free=(x,z,R=.32)=>(!live||retki.free(live,x,z,R))&&x>=R&&z>=R&&x<=w-R&&z<=h-R&&!blocks.some(([a,b,c,d])=>
    Math.max(a-x,0,x-c)**2+Math.max(b-z,0,z-d)**2<R*R);
  assert(free(ex,ez,.6),r.name);
  // Neljännessosametrin haku ankkuroidaan täsmälleen ovimatolle.
  const pos=i=>[ex+(i%400-200)/4,ez+(Math.floor(i/400)-200)/4];
  const q=[80200], prev=new Map([[80200,80200]]);
  for(let k=0;k<q.length;k++){
    const i=q[k],[a,b]=pos(i);
    for(const j of [i-1,i+1,i-400,i+400]){
      if(prev.has(j))continue;
      const [x,z]=pos(j);
      if(!free(x,z,.34)||!free((a+x)/2,(b+z)/2,.34))continue;
      q.push(j);prev.set(j,i);
    }
  }
  assert(q.length>w*h*7,r.name+' · vapaa lattia');
  for(let y=-1;y<=1;y+=2) assert(prev.has(q[0]+2*y),r.name+' · vapaa käännös');
  for(let z=0;z<h*4;z+=2)for(let x=Math.ceil(-4*ex);x<4*(w-ex);x+=2){
    const i=80200+x+400*(z-Math.round(4*ez));
    if(free(...pos(i),.6))assert(prev.has(i),r.name+' · irrallinen lattia '+pos(i));
  }
  const route=[];
  for(let i=q.at(-1);i!==q[0];i=prev.get(i))route.push(i);
  route.push(q[0]);
  let state={id:r.id,at:r.entry,door:r.door};
  function traverse(indices) {
    for(const i of indices) {
      const [a,b]=state.at,[x,z]=pos(i);
      assert(Math.hypot(a-x,b-z)<.251&&free(x,z)&&free((a+x)/2,(b+z)/2),r.name);
      state.at=[x,z];
    }
  }
  traverse(route.slice().reverse());
  assert(Math.hypot(state.at[0]-ex,state.at[1]-ez)>h/2,r.name);
  state=JSON.parse(JSON.stringify(state));
  assert(interior.rooms.find(v=>v.id===state.id)===r);
  traverse(route);
  assert.deepEqual(state.at,r.entry);
  assert.deepEqual(state.door,r.door);
  if (retki) {
    const model=runtimeData.rooms.find(p=>p.id===east.id+'/'+r.id);
    let a=T.create();
    Object.assign(a.P,{x:model.x,z:model.z});
    a.trip=retki.state(T,a,runtimeData,null,null);
    assert.equal(a.trip.nearby()?.o?.id,model.id);
    a.trip.enter(model);
    function run(indices) {
      for(const i of indices){
        const [x,z]=pos(i),p=a.trip.person;
        for(let k=0;k<9;k++) {
          const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
          if(d<1e-6)break;
          const m=.1+.75*Math.min(3,60*d)/3.25;
          a.step(1/60,{lx:m*dx/d,ly:-m*dz/d});
        }
        assert(Math.hypot(x-p.x,z-p.z)<.001,r.name+' · ohjaus');
      }
    }
    run(route.slice().reverse());
    const data=JSON.parse(JSON.stringify(a.dump()));
    assert(T.okSave(data));
    assert.equal(data.retki.inside.id,model.id);
    a=T.create(data);
    a.trip=retki.state(T,a,runtimeData,data.retki,null);
    assert.equal(a.trip.inside.id,model.id);
    assert(a.trip.found.has(model.id));
    run(route);
    assert.equal(a.trip.nearby().kind,'out');
    a.trip.leave();
    assert(!a.dump().retki.inside);
    assert.deepEqual([a.P.x,a.P.z],r.door);
  }
  return (route.length-1)*.5;
}
const metres=interior.rooms.reduce((total,r)=>total+roomWalk(r),0);
console.log('OK · 30 sisäkierrosta,',retki?'retki.js ja moottorin sisätallenne':'erillinen sisätallenne', 'meno ja paluu',metres,'m');
// Löytyykö jokaiselle ovelle kulku molemmilta asemaliitoksilta?
// Yksi yhtenäinen, kaksisuuntaisin askelin haettu katualue riittää.
const doorGrid=new Int32Array(1000*500);
const queue=[264498];doorGrid[queue[0]]=1;
for(let k=0;k<queue.length;k++){
  const i=queue[k],x=i%1000,z=Math.floor(i/1000);
  for(const j of [i+1,i-1,i+1000,i-1000]){
    if(doorGrid[j]!==0)continue;
    const u=j%1000,v=Math.floor(j/1000);
    if(u<3||u>998||v<1||v>498)continue;
    if(!W.free(u,v,.55)){doorGrid[j]=-1;continue}
    if(W.touch((x+u)/2,(z+v)/2,.52))continue;
    queue.push(j);doorGrid[j]=1;
  }
}
assert.equal(doorGrid[496498],1);
for (const room of interior.rooms) {
  const [x,z]=room.door;
  assert(W.free(x,z,.62)&&doorGrid[Math.round(z)*1000+Math.round(x)]===1,room.id);
  const state=T.create();
  Object.assign(state.P,{x,z});
  const after=save(state);
  assert.deepEqual([after.P.x,after.P.z],room.door);
}
assert.equal(interior.rooms.filter(r=>r.door[0]<500).length,11);
console.log('OK · 30 ulko-ovea, molemmat asemaliitokset, ulkotallenteiden palautus');

// Metrihaku arvioi reitin. Ohjaussyötteet todentavat jokaisen osuuden.
const ix = (x,z) => (Math.round(x)-T.left)+T.N*(Math.round(z)-T.top);
const xy = i => [T.left+i%T.N,T.top+Math.floor(i/T.N)];
function walk(target) {
  const q = [ix(s.P.x,s.P.z)], prev = new Int32Array(T.N*T.H).fill(-1);
  prev[q[0]]=q[0];
  for (let k=0; k<q.length; k++) {
    const i=q[k], [x,z]=xy(i);
    if (Math.hypot(x-target[0],z-target[1]) < .85) {
      const path=[];
      for (let j=i; j!==q[0]; j=prev[j]) path.push(j);
      let dist=0;
      for (const j of path.reverse()) {
        const [a,b]=xy(j);
        for (let n=0; n<48; n++) {
          const dx=a-s.P.x, dz=b-s.P.z;
          if (Math.hypot(dx,dz) < .1) break;
          const last={x:s.P.x,z:s.P.z};
          s.step(1/60,{lx:dx*2,ly:-dz*2});
          dist+=T.DIST(last,s.P);
          assert(n<47,'Reitti tukossa kohdassa '+a+', '+b);
        }
      }
      assert(T.okSave(s.dump()));
      return dist;
    }
    for (const d of [1,-1,T.N,-T.N,1+T.N,-1+T.N,1-T.N,-1-T.N]) {
      const j=i+d;
      if (prev[j]!==-1) continue;
      const [u,v]=xy(j);
      if (!W.free(u,v,.49)) { prev[j]=-2; continue }
      if (W.touch((u+x)/2,(v+z)/2,.47)) continue;
      prev[j]=i;
      q.push(j);
    }
  }
  assert.fail('Ei reittiä pisteeseen '+target);
}

// Yksi yhtenäinen kävely kummankin liittymän ja kaikkien kohteiden kautta.
Object.assign(s.P,{x:997,z:371.3,inv:1e6});
const L=Object.fromEntries(east.landmarks.map(p=>[p.id,[p.x,p.z]]));
for (const [name,points] of [
 ['Hallituskatu ja Kirkkokatu',[[1003,371.3],L.kirkkokatu]],
 ['Pohjoisranta ja Halkolaituri',[L.pohjoisranta,L.halkolaituri]],
 ['Meritullintori ja Ritaritalon puistikko',[L.meritullintori,east.spawn,L['ritaritalon-puistikko']]],
 ['Aleksanterinkatua takaisin',[[1003,471.8],[997,471.8]]]
]) {
  let dist=0;
  for(const p of points)dist+=walk(p);
  console.log('OK ·',name,Math.round(dist),'m');
}
assert(s.P.x<998);
save(s);
