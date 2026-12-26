// Aja yhdistetyllä puulla: node laituri11/maailma/tre/reitit.cjs
// Pelin omat liike-, kääntö- ja törmäystarkistukset ilman taistelua.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
const body = src.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {makeEngine, joinCity} = new Function(body + ';return {makeEngine,joinCity}')();
const map = require('./alue.json');
const city = joinCity('tre', [map]);
const T = makeEngine(city);
const start = map.spawn;
const via=[198,278], junction=[190,242], crossroads=[348,240.3];
const tests={
 'Hämeenkatu, länsi':[via,[185,278.7],[101.5,287.3],[2,297.3]],
 'Rautatienkatu, pohjoinen':[via,[191.8,273],junction,[178.6,155.6],[172.7,98.8],[160.5,2]],
 'Rautatienkatu, etelä':[via,[192.9,292.8],[198.4,348.2],[207.5,437.7],[213.2,488.4],[221.8,585.6],[221.5,598]],
 'Itsenäisyydenkatu, itä':[[235,252],[235,237],crossroads,[421,241.8],[487,242.4],[598,245.3]],
 'Posteljooninpuisto':[[235,252],[235,237],[236.1,213.1],[226.8,200.7],[218,195]],
 'Torni ja veturitallit':[[235,252],[235,237],crossroads,[346.1,311.8],[344,400],[348,440],[356,442]],
 'Tuomiokirkonkatu':[via,[185,278.7],[102.8,287.1],[99.9,257.6],[94.2,202.1],[91,170.9],[80.2,65.8],[73.8,2]],
 'Rongankatu – Tammela':[via,[191.8,273],junction,[178.6,155.6],[172.7,98.8],[167,59.3],[239,53.8],[266,50.4],[350,45],[360,46]],
 'Ratapihankatu, etelä':[[235,252],[235,237],crossroads,[346.1,311.8],[343.1,485.2],[346.2,527.2],[346.3,542.9],[342.8,570.8],[335.2,598]],
 'Hatanpään valtatie, etelä':[via,[185,278.7],[101.5,287.3],[18.9,295.6],[24.3,343.3],[32.1,411.2],[42.3,506.9],[47.8,558.6],[54,586.4],[35.4,596.2],[36.6,598]],
 'Tulli':[[235,252],[235,237],crossroads,[346.1,311.8],[358,311.9],[375.5,312.8]],
};

function coordinates(a) {
  assert.equal(a.length % 2, 0);
  for (const n of a) assert(Number.isInteger(n) && n >= 0 && n <= 6000);
}
for (const polygon of [...map.b, ...map.g.map(g => g.slice(1))]) {
  for (const ring of polygon) {
    coordinates(ring);
    assert(ring.length >= 8);
    assert.deepEqual(ring.slice(0, 2), ring.slice(-2));
  }
}
for (const [model, ...p] of map.t) {
  assert(model);
  coordinates(p);
  assert.equal(p.length, 2);
}
for (const line of map.x) { coordinates(line); assert(line.length >= 4); }
for (const [material] of map.g) assert(material >= 1 && material <= 8);
assert.equal(new Set([...city.landmarks,...city.links].map(p => p.id)).size,
  city.landmarks.length + city.links.length);
assert.equal(T.N, 600);
assert.equal(T.H, 600);
const initial = T.create();
assert(T.okSave(initial.dump()));
assert(initial.W.free(...start, .6));
assert(initial.foes.every(f => T.DIST(f,initial.P) >= 20));
assert(!initial.W.free(255,287));
assert(!initial.W.free(387,441));
assert(!initial.W.sight({x:240,z:289},{x:272,z:289}));
for (const p of city.landmarks) assert(initial.W.free(p.x,p.z,.45), p.name);
const remaining = new Set([...city.landmarks,...city.links]);
let total = 0;
for (const [name, waypoints] of Object.entries(tests)) {
  const s = T.create();
  s.foes = [];
  s.robots = [];
  let metres = 0;
  for (const [x,z] of [...waypoints,...waypoints.slice(0,-1).reverse(),start]) {
    for (let j = 0; j < 9000; j++) {
      const dx = x - s.P.x, dz = z - s.P.z, d = Math.hypot(dx,dz);
      if (d < .08) break;
      const before = {x:s.P.x,z:s.P.z};
      s.step(1/60,{lx:dx/d,ly:-dz/d});
      const step = T.DIST(before,s.P);
      assert(Math.abs(step - 4.3 / 60) < .001, name + ' · este ' + s.P.x + ', ' + s.P.z);
      metres += step;
      for (const p of remaining) if (T.DIST(p,s.P) < 3) remaining.delete(p);
    }
    assert(Math.hypot(s.P.x-x,s.P.z-z) < .08, name);
  }
  total += metres;
  console.log('OK',name,'· meno-paluu',metres.toFixed(2),'m');
}
assert.deepEqual([...remaining].map(p => p.name), []);
console.log('OK · kaikki maamerkit ja liitokset',total.toFixed(2),'m');
