// node laituri11/maailma/hki-ita/kulku.cjs [laituri11-hakemisto]
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const east = require('./alue.json');
const pack = id => id === 'hki-ita' ? east : require(path.join(root,'maailma',id,'alue.json'));
const station = pack('hki-asema');
const source = fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
function register(html) {
  if (html.includes("'hki-ita'") || html.includes('"hki-ita"')) return html;
  // Vain b5b07e56:n kahden osan rekisteri, rajat ja pakettikohtainen rajatarkistus.
  for (const [a,b] of [
    ["parts:['hki-asema','hki-lansi']", "parts:['hki-asema','hki-lansi','hki-ita']"],
    ["bounds:[-500,0,500,500]", "bounds:[-500,0,1000,500]"],
    ["key==='hki-asema'?", "key==='hki-ita'?[500,0,1000,500]:key==='hki-asema'?"]
  ]) {
    assert(html.includes(a), 'Tarkista muuttunut aluerajaus ' + a);
    html = html.replace(a,b);
  }
  return html;
}
function engine(code) {
  const {makeEngine,joinCity,CITIES} = Function(code + ';return {makeEngine,joinCity,CITIES}')();
  return makeEngine(joinCity('hki', CITIES.hki.parts.map(pack)));
}
const code = register(source);
const T = engine(code), s = T.create(), W = s.W;
console.log('Helsinki', T.city.parts.map(p=>p.id), code===source?'pelin rekisteri':'koerekisteri');
assert.deepEqual(east.bounds,[500,0,1000,500]);
assert.deepEqual(east.origin,[25496520,6673390]);
assert.equal(east.crs,3879);
assert.equal(east.schema,1);
assert(fs.statSync(path.join(__dirname,'alue.json')).size<=512*1024);
assert.deepEqual([T.start.x,T.start.z],station.spawn);
const inTile = (x,z) => x>=500 && x<1000 && z>=0 && z<500;
const line = r => r.length%2===0 && r.every((v,i)=>Number.isInteger(v) &&
  (i%2 ? v>=0 && v<=5000 : v>=5000 && v<=10000));
assert(east.t.every(([,x,z])=>Number.isInteger(x)&&Number.isInteger(z)&&inTile(x/10,z/10)));
// Julkisivuun kiinnitetty ovi voi osua samaan metriruutuun seinän kanssa.
assert(east.props.every(([m,x,z,a])=>inTile(x,z)&&Number.isFinite(a)&&(m==='door'||!W.H[T.index(x,z)])));
assert(east.x.every(r=>line(r)&&r.length>=4));
for (const poly of [...east.b,...east.g.map(g=>g.slice(1))]) {
  assert(poly.length);
  for (const r of poly) {
    assert(r.length>=8 && line(r));
    assert.deepEqual(r.slice(0,2),r.slice(-2));
  }
}
// Pistemäinen sivuaminen ei muodosta viereiselle alueelle julkisivua.
function cut(part,key) {
  const result=[];
  for (const row of part[key]) {
    const rings=key==='x'?[row]:key==='g'?row.slice(1):row;
    for (const r of rings) for (let i=0;i<r.length;i+=2) {
      if (r[i]!==5000) continue;
      if (key==='x') result.push(r[i+1]);
      else if (r[i+2]===5000) result.push([Math.min(r[i+1],r[i+3]),Math.max(r[i+1],r[i+3]),key==='g'?row[0]:0]);
    }
  }
  return result.sort();
}
for (const key of ['b','g','x']) {
  assert.deepEqual(cut(east,key),cut(station,key),key);
  console.log('OK · yhteinen reuna',key,cut(east,key).length);
}
for (const r of station.rails.filter(r=>r.at(-1)[0]===500)) {
  assert(east.rails.some(t=>t[0][0]===500 && t[0][1]===r.at(-1)[1]));
}
assert(W.free(...east.spawn,.6));
assert(s.foes.every(f=>Math.hypot(f.x-east.spawn[0],f.z-east.spawn[1])>10));
assert(east.landmarks.length>=3);
assert.equal(new Set([...east.links,...east.landmarks].map(p=>p.id)).size,east.links.length+east.landmarks.length);
for (const p of east.landmarks) assert(inTile(p.x,p.z)&&W.free(p.x,p.z,.5),p.name);
const exits=east.links.filter(p=>p.x===1000||p.z===0);
assert(exits.length>=2);
for(const p of exits) assert(W.free(p.x===1000?997:p.x,p.z||3,.5),p.name);
function reload(state) {
  const data=JSON.parse(JSON.stringify(state.dump()));
  assert(T.okSave(data));
  const loaded=T.create(data);
  assert.deepEqual([loaded.P.x,loaded.P.z,loaded.pin,...loaded.seen],[data.x,data.z,data.pin,...data.seen]);
  return loaded;
}
if (code!==source) {
  const prior=engine(source).create();
  prior.pin='hki-asema/rautatientori';
  prior.seen.add('hki-asema/kivi');
  const old=prior.dump(), after=reload(prior).dump();
  assert(old.foeIds.length>0);
  for (const [i,id] of old.foeIds.entries()) {
    const j=after.foeIds.indexOf(id);
    assert(j>=0,id);
    assert.deepEqual(after.foes[j].slice(0,2),old.foes[i].slice(0,2),id);
  }
  console.log('OK · edellinen Helsinki-tallenne, tunnuksia',old.foeIds.length);
}
for (const [id,z] of [['kaisaniemenkatu',263.9],['aleksanterinkatu',496.1]]) {
  const p=east.links.find(p=>p.id===id);
  assert.deepEqual([p.x,p.z],[500,z]);
  assert.deepEqual(p,station.links.find(p=>p.id===id));
  let a=T.create();
  Object.assign(a.P,{x:498,z,inv:10});
  a.pin='hki-ita/senaatintori';
  for (const sign of [1,-1]) {
    for (let i=0;i<68;i++) a.step(1/60,{lx:sign,ly:0});
    assert((a.P.x-500)*sign>1.4,id);
    a=reload(a);
  }
  console.log('OK ·',p.name,z,'m, ylitys ja paluu tallenteista');
}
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
// Yhtenäinen kierros aseman aloituksesta. Vahinkosuoja eristää reittikokeen taistelusta.
s.P.inv=1e6;
const L=Object.fromEntries(east.landmarks.map(p=>[p.id,[p.x,p.z]]));
const visited=new Set();
for (const [name,targets] of [
  ['Rautatientori – Kaisaniemenkatu',[[497,263.9],[503,263.9],L['kaisaniemen-mutka']]],
  ['Kaisaniemi – Säätytalon puisto',[L['saatytalon-puisto']]],
  ['Puistosta portaille ja kirjastolle',[L.tuomiokirkko,L.kansalliskirjasto]],
  ['Yliopistolta Senaatintorille',[L.yliopisto,L.senaatintori,east.spawn]],
  ['Yliopistonkatu – Aleksanterinkatu',[L.yliopistonkatu,[503,496.1],[497,496.1]]],
  ['Takaisin Rautatientorille',[station.spawn]]
]) {
  let dist=0;
  for (const target of targets) {
    dist+=walk(target);
    for (const p of east.landmarks) if (T.DIST(s.P,p)<1.1) visited.add(p.id);
  }
  console.log('OK ·',name,Math.round(dist),'m');
}
assert.equal(visited.size,east.landmarks.length);
assert(T.DIST(s.P,T.start)<1.1);
for (const id of visited) s.seen.add(east.id+'/'+id);
assert.equal(reload(s).seen.size,visited.size);
console.log('OK · maamerkit ja tallenne',visited.size);
