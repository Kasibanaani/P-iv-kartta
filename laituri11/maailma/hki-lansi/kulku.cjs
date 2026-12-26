// Aja yhdistetyssä pelissä tai anna argumentiksi yhteisen laituri11-kansion polku.
// Node.js, ei verkkohakuja. Moottorin koodia ei muuteta.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const west = require('./alue.json');
const east = require(path.join(root, 'maailma/hki-asema/alue.json'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {joinCity, makeEngine} = new Function(code + ';return {joinCity,makeEngine}')();
const city = joinCity('hki', [east, west]);
const engine = makeEngine(city);
const state = engine.create();
const world = state.W;
assert.deepEqual(west.bounds, [-500, 0, 0, 500]);
assert(west.t.every(([,x,z]) => x >= -5000 && x < 0 && z >= 0 && z < 5000));
for (const k of ['b','g','t','x']) {
  const expected = new Set([...west[k], ...east[k]].map(r => JSON.stringify(r)));
  assert.equal(city[k].length, expected.size, k);
}
for (const row of [...west.b, ...west.g.map(g => g.slice(1))]) {
  assert(row.length);
  for (const ring of row) {
    assert(ring.length >= 8 && ring.length % 2 === 0 && ring.every(Number.isInteger));
    assert.deepEqual(ring.slice(0, 2), ring.slice(-2));
  }
}
// Reunalla pitää olla sama desimetripaikka kummallakin puolella.
function border(part, key) {
  const values = new Set();
  for (const shape of part[key]) {
    for (const line of key === 'b' ? shape : [shape]) {
      for (let i = 0; i < line.length; i += 2) {
        if (line[i] === 0) values.add(line[i + 1]);
      }
    }
  }
  return values;
}
for (const k of ['b','x']) assert.deepEqual(border(west, k), border(east, k), k);
for (const part of [west,east]) {
  const [left, top, right, bottom] = part.bounds.map(v => v * 10);
  for (const group of [...part.b, ...part.g.map(g => g.slice(1)), part.x]) {
    for (const line of group) {
      for (let i = 0; i < line.length; i += 2) {
        assert(line[i] >= left && line[i] <= right && line[i+1] >= top && line[i+1] <= bottom, part.id);
      }
    }
  }
}
assert(world.free(...west.spawn, .55));
for (const p of west.landmarks) assert(world.free(p.x, p.z, .43), p.name);
assert.equal(new Set(west.landmarks.map(p => p.id)).size, west.landmarks.length);
for (const id of ['sauma1', 'sauma2']) {
  const a = west.links.find(p => p.id === id);
  const b = east.links.find(p => p.id === id);
  assert(a && b && a.x === 0 && b.x === 0 && a.z === b.z, id);
  for (const dir of [-1, 1]) {
    const s = engine.create();
    Object.assign(s.P, {x: -2 * dir, z: a.z, inv: 10});
    for (let i = 0; i < 68; i++) s.step(1 / 60, {lx: dir, ly: 0});
    assert(dir * s.P.x > 1.5, id);
    const save = JSON.parse(JSON.stringify(s.dump()));
    assert(engine.okSave(save));
    assert.equal(engine.create(save).P.x, s.P.x);
  }
  console.log('OK', id, a.z, 'm · molemmat suunnat ja tallenteen palautus');
}
// Kävelykokeessa eristetään kartta ja kalusteet liikkuvista vastustajista.
const paths = {
  Simonaukio: [[-136.5,411.3],[-100,420],[-84,425],[-65.5,421],[-56.9,420.7],[-34.7,412.1],[-33.2,412.1],[-19.7,408.1],[-11,408],[0,401.9],[13.3,393.1],[30,382]],
  Salomonkatu: [[-136.5,411.3],[-163,395],[-179,374],[-186,360],[-218,376],[-218,376.5],[-223,379.5],[-226.5,382],[-235.5,388.5],[-248,395],[-248.5,395],[-280,415],[-305.5,430.5],[-320,439],[-327.5,445.5],[-346.5,458.5],[-370.5,479],[-379,478]],
  Arkadiankatu: [[-136.5,411.3],[-137,371],[-134,358],[-145,343],[-157,345.5],[-159,345.5],[-169.5,355.5],[-178,358],[-194,348],[-194,343],[-222.5,314.5],[-222,306],[-251,262],[-255,247],[-290,247],[-330,247],[-380,247],[-430,247],[-485,242],[-488,247.2],[-497,248]],
  Kiasma: [[-136.5,411.3],[-138,370],[-143,345],[-120,325],[-108,310],[-102,305],[-99,297],[-92.5,290.5],[-87.5,286],[-79,284.3],[-78.5,284.8],[-74.5,284.8],[-65,274],[-86,233],[-56,218],[-34.3,221.1],[-12,228],[-12,232],[-8.5,239],[-1,242],[0,235.8],[1,245.8],[1,251.3],[8.9,268.5]],
  Kansalaistori: [[21.1,26.3],[0,32],[-32,41],[-36.3,14.6],[-44.8,31.1],[-51.7,46],[-46.1,63.1],[-35.6,62.6],[0,51.4],[27.5,47.4]],
  Eduskuntatalo: [[-255,247],[-249,222],[-230,205],[-197,172],[-175,153],[-160,135],[-183,108],[-192,87.5]]
};
state.foes.length = state.robots.length = 0;
const reached = new Set();
const p = state.P;
for (const [name, pts] of Object.entries(paths)) {
  [p.x, p.z] = pts[0];
  let total = 0;
  for (const [x,z] of [...pts.slice(1), ...pts.slice(0, -1).reverse()]) {
    const dist = () => Math.hypot(x - p.x, z - p.z);
    const limit = Math.ceil((dist() + 1) * 60 / 4.3);
    for (let i = 0; i < limit && dist() > .085; i++) {
      const dx = x - p.x, dz = z - p.z, d = dist(), a = p.x, b = p.z;
      state.step(1 / 60, {lx: dx / d, ly: -dz / d});
      total += Math.hypot(p.x - a, p.z - b);
    }
    assert(dist() < .09, name + ' · este matkalla kohtaan ' + [x,z] + ' · ' + [p.x,p.z]);
    for (const m of west.landmarks) if (Math.hypot(m.x - p.x, m.z - p.z) < 1) reached.add(m.id);
  }
  console.log('OK', name, Math.round(total), 'm edestakaisin');
}
assert.equal(reached.size, west.landmarks.length);
console.log('OK · kaikki Kampin maamerkit saavutettu');
