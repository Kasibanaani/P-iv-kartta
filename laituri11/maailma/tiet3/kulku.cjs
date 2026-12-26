// node laituri11/maailma/tiet3/kulku.cjs
// Pelin omat kaupunkirajat ja V1-tallenne. Pitkän viivan koe on erillinen
// laskentamalli, joka ei asenna peliin liikkumista tai tallennusmuotoa.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const data = require('./reitit.json');
const size = fs.statSync(path.join(__dirname, 'reitit.json')).size;
assert(size <= 512 * 1024);
assert.equal(data.schema, 1);
assert.equal(data.crs, 3067);
assert.match(data.credit, /© OpenStreetMap contributors/);
assert.match(data.credit, /ODbL 1\.0/);
assert.equal(data.licenseUrl, 'https://opendatacommons.org/licenses/odbl/1-0/');
assert.deepEqual(data.routes.map(r => [r.id, r.from, r.to]), [
  ['hki-tre', 'hki-asema/toolonlahdenkatu', 'tre/hatanpaa-etela'],
  ['tre-jyv', 'tre-ita/teiskontie-ita', 'jyv/rantavayla-etela']
]);

const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
const code = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {CITIES, joinCity, makeEngine} = Function(code + ';return {CITIES,joinCity,makeEngine}')();
const clone = v => JSON.parse(JSON.stringify(v));
const distance = ([x,y],[u,v]) => Math.hypot(u-x,v-y);
const checked = new Set();

function checkCities() {
  for (const id of ['hki', 'tre', 'jyv']) {
    const parts = CITIES[id].parts.map(k => require('../' + k + '/alue.json'));
    const city = joinCity(id, parts);
    const engine = makeEngine(city);
    for (const r of data.routes) {
      for (const [ref, point] of [[r.from, r.points.at(0)], [r.to, r.points.at(-1)]]) {
        const part = parts.find(p => p.id === ref.split('/')[0]);
        if (!part) continue;
        const link = city.links.find(p => p.id === ref);
        assert(link, 'Vanha liitos puuttuu ' + ref);
        const {x,z} = link;
        if (id === 'hki') {
          assert.equal(part.crs, 3879);
          assert.deepEqual([...part.origin,x,z], [25496520,6673390,68.6,0]);
          // EPSG:3879 → EPSG:3067 pyprojilla, ks. LAHTEET.md.
          assert(distance(point,[385631.2484850642,6672504.254207525]) < .071);
        } else {
          assert.equal(part.crs, 3067);
          assert.deepEqual(point, [part.origin[0]+x,part.origin[1]-z]);
        }
        // Pitkän reitin liitos säilyy alkuperäisellä ruudun reunalla,
        // vaikka laajentunut kaupunki jatkuu nyt sen toiselle puolelle.
        const [left,top,right,bottom] = part.bounds;
        assert(x >= city.bounds[0] && z >= city.bounds[1] &&
               x <= city.bounds[2] && z <= city.bounds[3], ref);
        const dx = (x === left) - (x === right);
        const dz = (z === top) - (z === bottom);
        assert.equal(Math.hypot(dx,dz),1);
        let s = engine.create();
        // Tampereen kadut kaartuvat. Väistä reunasta sisäänpäin
        // katsottuna molempien sisääntulojen pelimaailman esteet.
        function approach(d) {
          const t = Math.max(0,d-2)/28;
          const east = ref === 'tre/hatanpaa-etela' ? 4*t : 0;
          const south = ref === 'tre-ita/teiskontie-ita' ? 9*t : 0;
          return [x+dx*d+east, z+dz*d+south];
        }
        for (let d=.5; d<=30; d+=.25) {
          assert(s.W.free(...approach(d),.43), ref + ' / ' + d);
        }
        // Aloita kadulta. Kävele 2 metrin saapumiskohtaan, tallenna,
        // jatka ladatusta pelistä ja kävele takaisin kaupungin puolelle.
        [s.P.x,s.P.z] = approach(30);
        for (const d of [2,30]) {
          s.foes = [];
          s.robots = [];
          const [u,v] = approach(d);
          for (let tick=0; tick<600; ++tick) {
            const a = u-s.P.x, b = v-s.P.z, len = Math.hypot(a,b);
            if (len < .08) break;
            s.step(1/60,{lx:a/len,ly:-b/len});
          }
          assert(Math.hypot(u-s.P.x,v-s.P.z) < .08, ref + ' / ' + d);
          const save = clone(s.dump());
          assert(engine.okSave(save), ref + ' V1');
          s = engine.create(save);
          assert(Math.hypot(u-s.P.x,v-s.P.z) < .1, ref + ' paluu');
        }
        checked.add(ref);
        console.log('OK',ref,'· kävely, V1-paluu ja vastasuunta');
      }
    }
  }
  assert.equal(checked.size,4);
}

// Kaikki etäisyydet lasketaan samasta murtoviivasta. Vastasuunnassa
// tarkistus käyttää itsenäisesti käännettyä piste- ja pituustaulukkoa.
function measure(points) {
  const sums = [0];
  for (let i=1; i<points.length; i++) {
    const d = distance(points[i-1],points[i]);
    assert(d > 1 && d <= 96.2,'Pisteväli ' + d);
    sums.push(sums.at(-1)+d);
  }
  function at(m) {
    assert(m >= 0 && m <= sums.at(-1));
    let lo = 0, hi = sums.length-1;
    while (hi-lo > 1) {
      const k = (lo+hi)>>1;
      if (sums[k] <= m) lo = k;
      else hi = k;
    }
    const t = (m-sums[lo])/(sums[hi]-sums[lo]);
    return points[lo].map((x,i) => x + t*(points[hi][i]-x));
  }
  return {length:sums.at(-1),at,sums};
}

function checkRoad(r, expected, raw) {
  assert(r.name && r.points.length > 2);
  for (const p of r.points) {
    assert(Array.isArray(p) && p.length === 2);
    assert(p.every(v => Number.isFinite(v) && Math.round(v*10)/10 === v));
  }
  const fwd = measure(r.points), rev = measure([...r.points].reverse());
  const length = fwd.length, speed = 20 / 3.6;
  assert(Math.abs(length-expected) < .01, r.id + ' pituus');
  assert(Math.abs(length-raw)/raw < .002, r.id + ' poikkeama');
  assert(Math.abs(length-rev.length) < .000001);
  for (let i=0; i<r.points.length; ++i) {
    assert(distance(fwd.at(fwd.sums[i]),r.points[i]) < .000001);
  }
  for (const sign of [1,-1]) {
    const end = sign > 0 ? length : 0;
    let state = {road:r.id, metres:length-end, sign};
    let elapsed = 0, previous = fwd.at(state.metres), tests = 0;
    while (state.metres !== end) {
      const remaining = Math.abs(end-state.metres);
      const step = Math.min(speed,remaining);
      state.metres = remaining <= speed ? end : state.metres + sign*step;
      elapsed += step/speed;
      const p = fwd.at(state.metres);
      assert(distance(p,previous) <= step + .000001, 'Katkos ' + r.id);
      const reverse = rev.at(Math.min(rev.length, length-state.metres));
      assert(distance(p,reverse) < .000001, 'Paluu ' + r.id);
      if (++tests % 113 === 0 || state.metres === end) {
        const restored = clone(state);
        assert.equal(restored.road,r.id);
        assert.equal(restored.sign,sign);
        assert.deepEqual(fwd.at(restored.metres),p);
        state = restored;
      }
      previous = p;
    }
    assert(Math.abs(elapsed-length/speed) < .000001);
    assert(distance(previous,r.points.at(sign > 0 ? -1 : 0)) < .000001);
    console.log('OK',r.id,sign,'·',length.toFixed(3),'m ·',elapsed.toFixed(3),'s');
  }
}

checkRoad(data.routes[0],196187.076,196407.168);
checkRoad(data.routes[1],184613.800,184867.273);
console.log('OK',size,'tavua · pyöräilyvauhdin laskentakoe');
checkCities();
