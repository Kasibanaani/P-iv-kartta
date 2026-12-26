// Aja Node.js:llä. Valinnainen argumentti on toisen Laituri 11 -version hakemisto.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const ark = require('./alue.json');
const load = id => require(path.join(root, 'maailma', id, 'alue.json'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {joinCity, makeEngine, CITIES} = new Function(code + ';return {joinCity, makeEngine, CITIES}')();
const kamppi = load('hki-lansi');
const station = load('hki-asema');
const parts = CITIES.hki.parts.map(id => id === ark.id ? ark : load(id));
const city = joinCity('hki', parts);
// Julkaisu b5b07e56 tuntee vain kaksi keskustaruutua. Liitä uusi paketti silloin
// testin muistiin. Integroitu versio tekee liitoksen itse omalla joinCity-koodillaan.
if (!CITIES.hki.parts.includes(ark.id)) {
  assert.deepEqual(city.bounds, [-500, 0, 500, 500]);
  city.bounds = [-1000, 0, 500, 500];
  city.parts.push(ark);
  for (const k of ['b','t','x','g','props','rails']) city[k].push(...ark[k]);
  for (const k of ['landmarks','links'])
    city[k].push(...ark[k].map(p => ({...p, id: ark.id + '/' + p.id})));
}
const engine = makeEngine(city);
const state = engine.create();
const world = state.W;
assert.equal(ark.schema, 1);
assert.equal(ark.id, 'hki-arkadia');
assert.equal(ark.crs, 3879);
assert.deepEqual(ark.origin, [25496520,6673390]);
assert.deepEqual(ark.bounds, [-1000,0,-500,500]);
assert.deepEqual(city.spawn, station.spawn);
assert(fs.statSync(path.join(__dirname, 'alue.json')).size <= 512 * 1024);
assert.equal(ark.licenseUrl, 'https://creativecommons.org/licenses/by/4.0/');
assert(ark.credit.includes('Helsingin kaupunki'));
assert.equal(city.parts.filter(p => p.id === ark.id).length, 1);
const inside = (x,z) => x >= -1000 && x < -500 && z >= 0 && z < 500;
for (const [,x,z] of ark.t) {
  assert(Number.isInteger(x) && Number.isInteger(z) && inside(x/10,z/10));
}
for (const [,x,z,a] of ark.props) assert(inside(x,z) && Number.isFinite(a));
function lines(area, key) {
  if (key === 'x') return area.x;
  return area[key].flatMap(r => key === 'g' ? r.slice(1) : r);
}
function seam(rows) {
  const points = new Set();
  for (const line of rows) {
    for (let i=0; i<line.length; i+=2) if (line[i] === -5000) points.add(line[i+1]);
  }
  return points;
}
for (const k of ['b','g','x']) {
  const rows = lines(ark,k);
  assert.deepEqual(seam(rows), seam(lines(kamppi,k)), k);
  for (const line of rows) {
    assert(line.length >= (k === 'x' ? 4 : 8) && line.length % 2 === 0);
    assert(line.every(Number.isInteger));
    if (k !== 'x') assert.deepEqual(line.slice(0,2), line.slice(-2));
    for (let i=0; i<line.length; i+=2) {
      assert(line[i] >= -10000 && line[i] <= -5000 && line[i+1] >= 0 && line[i+1] <= 5000);
    }
  }
  console.log('OK', k, seam(rows).size, 'yhteistä reunakoordinaattia');
}
assert(inside(...ark.spawn) && world.free(...ark.spawn, 1));
const oldLink = kamppi.links.find(p => p.id === 'arkadiankatu');
const link = ark.links.find(p => p.id === oldLink.id);
assert.deepEqual([link.x,link.z], [-500,248.2]);
assert.deepEqual([link.x,link.z], [oldLink.x,oldLink.z]);
assert(ark.landmarks.length >= 3 && ark.links.length >= 3);
const places = [...ark.landmarks,...ark.links];
assert.equal(new Set(places.map(p => p.id)).size, places.length);
for (const m of ark.landmarks) assert(inside(m.x,m.z) && world.free(m.x,m.z,.55), m.name);

// Sama pelaaja ylittää sauman, tallentaa länsipuolella ja palaa ladatusta pelistä.
const target = ark.id + '/' + ark.landmarks[0].id;
function cross(s,dir) {
  s.P.inv = 10;
  for (let i=0; i<68; i++) s.step(1/60, {lx:dir,ly:0});
  assert(dir * (s.P.x - link.x) > 1.5 && Math.abs(s.P.z - link.z) < .1);
  const save = JSON.parse(JSON.stringify(s.dump()));
  assert(engine.okSave(save));
  const restored = engine.create(save);
  assert.deepEqual([restored.P.x,restored.P.z], [s.P.x,s.P.z]);
  assert.equal(restored.target().id, target);
  assert(restored.seen.has('hki-lansi/narinkka'));
  assert.deepEqual(restored.dump().foeIds, save.foeIds);
  return restored;
}
const player = engine.create();
Object.assign(player.P, {x:link.x+2, z:link.z});
player.pin = target;
player.seen.add('hki-lansi/narinkka');
cross(cross(player,-1),1);
console.log('OK Arkadiankatu · ylitys, tallennus, lataus, paluu ja uusi lataus');

// Pitkissä kulkukokeissa vain liikkuvat vastustajat poistetaan.
// Peli käsittelee jokaisen askeleen ja törmäykset tavallisella ohjauksella.
state.foes.length = state.robots.length = 0;
const p = state.P;
const reached = new Set();
function walk(name, points) {
  [p.x,p.z] = points[0];
  let length = 0;
  for (const [x,z] of [...points.slice(1), ...points.slice(0,-1).reverse()]) {
    const dist = () => Math.hypot(x-p.x,z-p.z);
    const limit = Math.ceil((dist()+1) * 60 / 4.3);
    for (let i=0; i<limit && dist()>.085; i++) {
      const {x:a,z:b} = p, d = dist();
      state.step(1/60, {lx:(x-a)/d,ly:(b-z)/d});
      length += Math.hypot(p.x-a,p.z-b);
    }
    assert(dist()<.09, name+' · este matkalla '+[x,z]+' kohdassa '+[p.x,p.z]);
    for (const m of places) if (Math.hypot(m.x-p.x,m.z-p.z)<3.1) reached.add(m.id);
  }
  console.log('OK', name, Math.round(length), 'm edestakaisin');
}
const aloitus = [[-500,248.2],[-525,250],[-530,252],[-534,248],[-554,248],[-559,245],[-694,238],[-693.9,215.6]];
const kirkko = [[-693.9,215.6],[-702,210],[-711,210],[-713,208],[-739,164],[-749,145],[-757,123],[-751,121],[-722,117],[-722,104],[-719,103],[-690,99],[-674,98],[-640,78]];
const sammonpuistikko = [[-640,78],[-674,98],[-759,107],[-769,106],[-770,107],[-783,113],[-790,116],[-809,117],[-810,117],[-812,115],[-813,112],[-835,112],[-844.7,80.8]];
const perho = [[-844.7,80.8],[-835,120],[-838,121],[-873,126],[-871,134],[-873,136],[-884,137],[-886,138],[-874,190],[-877,195],[-880,198],[-911,194],[-915,195],[-920,193],[-926,195],[-925,223],[-911,301],[-869,304],[-865,300],[-864.7,293.8]];
const leppasuo = [[-864.7,293.8],[-861,277],[-860,276],[-817,281],[-818,308],[-815,312],[-814,313],[-766,321],[-764,323],[-768,369],[-762,371],[-691,381],[-690,382],[-691,394],[-610,407],[-597.2,413.9]];
const runeberginkatu = [[-693.9,215.6],[-694,239],[-689,246],[-609,354],[-603,368],[-606,371],[-609,372],[-611,373],[-612,374],[-614,375],[-615,376],[-616,385],[-600,413],[-597.2,413.9]];
const lansi = [[-693.9,215.6],[-702,210],[-730,211],[-731,212],[-754,215],[-773,212],[-890,197],[-911,194],[-915,195],[-929,191],[-934,186],[-935,187],[-994,197],[-998,197]];
const pohjoinen = [[-844.7,80.8],[-850,52],[-829,44],[-829,39],[-828,38],[-819,33],[-821,21],[-819,17],[-803,14],[-801,13],[-799,11],[-802.1,3]];
const etela = [[-864.7,293.8],[-868,304],[-909,304],[-910,305],[-899,394],[-887,457],[-884,488],[-882.7,497]];
const hietaniemenkatu = [[-864.7,293.8],[-868,304],[-909,304],[-910,305],[-903,369],[-913,369],[-920,367],[-934,366],[-939,371],[-983,345],[-998,336]];
walk('Kamppi – Arkadiankatu', [[-485,242],[-488,247.2],[-497,248],...aloitus,...lansi.slice(1)]);
walk('Lutherinkatu – Sammonpuistikko – Runeberginkatu', [...kirkko,...sammonpuistikko.slice(1),...pohjoinen.slice(1)]);
walk('Sammonpuistikko – Perhon kenttä – Mechelininkatu', [...perho,...etela.slice(1)]);
walk('Perhon kenttä – Hietaniemenkatu', hietaniemenkatu);
walk('Perhon kenttä – Leppäsuonaukio – Arkadian kulmapuisto', [...leppasuo,...runeberginkatu.slice(0,-1).reverse()]);
assert.deepEqual(reached,new Set(places.map(m => m.id)));
console.log('OK · kaikki maamerkit ja katujen jatkopisteet');
