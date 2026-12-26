// Aja yhdistetyssä pelissä tai anna argumenttina yhteisen laituri11-hakemiston polku.
// Koe käyttää pelin omaa moottoria. Reitillä ei siirretä pelaajaa käsin.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const east = require('./alue.json');
const west = require(path.join(root, 'maailma/hki-lansi/alue.json'));
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = source.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {joinCity, makeEngine} = Function(code + ';return {makeEngine,joinCity}')();
const T = makeEngine(joinCity('hki', [east, west]));
const s = T.create();
const W = s.W;
assert.deepEqual(east.bounds, [0,0,500,500]);
assert(east.t.every(([,x,z]) => x >= 0 && x < 5000 && z >= 0 && z < 5000));
assert.deepEqual(east.t.filter(t => t[1] === 0), [['tree',0,2463]]);
for (const rings of [...east.b, ...east.g.map(p => p.slice(1))]) {
  assert(rings.length);
  for (const ring of rings) {
    assert(ring.length >= 8 && ring.length % 2 === 0 && ring.every(n => Number.isInteger(n) && n >= 0 && n <= 5000));
    assert.deepEqual(ring.slice(0,2), ring.slice(-2));
  }
}
// Leikattujen julkisivujen ja suojatien on kohdattava samalla desimetrillä.
function cut(part, key) {
  const lines=key==='b'?part.b.map(p=>p[0]):part.x;
  const z = new Set();
  for (const line of lines) for (let i=0; i<line.length; i+=2) {
    if (line[i]===0) z.add(line[i+1]);
  }
  return [...z].sort((a,b)=>a-b);
}
for (const k of ['b','x']) {
  assert(cut(east,k).length);
  assert.deepEqual(cut(east,k),cut(west,k));
}
assert(W.free(...east.spawn, .5));
assert(s.foes.every(f => T.DIST(f,s.P) > 10));
assert.equal(W.props.filter(p => p.m === 'bearer').length, 4);
for (const p of east.landmarks) assert(W.free(p.x,p.z,.43), p.name);
const L = Object.fromEntries(east.landmarks.map(p => [p.id,[p.x,p.z]]));
const seams = east.links.filter(p => /^sauma[12]$/.test(p.id));
assert.equal(seams.length,2);
for (const p of seams) {
  const q = west.links.find(link => link.id === p.id);
  assert(q && p.x === 0 && q.x === 0 && p.z === q.z, p.id);
  for (const sign of [-1,1]) {
    const a = T.create();
    Object.assign(a.P, {x:-2*sign, z:p.z, inv:10});
    for (let i=0; i<68; i++) a.step(1/60,{lx:sign,ly:0});
    assert(sign*a.P.x > 1.5, p.id);
    const save = JSON.parse(JSON.stringify(a.dump()));
    assert(T.okSave(save));
    assert.equal(T.create(save).P.x, a.P.x);
  }
  console.log('OK',p.name,p.z,'m · sauma molempiin suuntiin, tallennus ja palautus');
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
s.P.inv=1e6;
const n=seams.find(p=>p.id==='sauma1').z, k=seams.find(p=>p.id==='sauma2').z;
for (const [name,targets] of [
  ['Torilta Kaivokadun kautta pääoville',[L.rautatientori,L.ateneum,L.kaivokatu,L.paarautatieasema]],
  ['Pääovilta Elielinaukion yli Kansalaistorille',[L.elielinaukio,[2,n],[-3,n]]],
  ['Kansalaistorilta takaisin ja Simonaukiolle',[[2,n],L.elielinaukio,[2,k],[-3,k]]],
  ['Simonaukiolta asemalle ja teatterille',[[2,k],L.paarautatieasema,L.kansallisteatteri,L.kivi,east.spawn]]
]) {
  let dist=0;
  for (const target of targets) dist+=walk(target);
  console.log('OK',name,Math.round(dist),'m');
}
assert(T.DIST(s.P,T.start)<1.1);
