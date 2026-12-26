// node laituri11/maailma/tiet7/testi.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const node = require('./siirtyma.js');
const browser = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'siirtyma.js'), 'utf8'), browser);
assert.deepEqual(Object.keys(browser), ['LautturiSiirtyma']);

const pairs = [
  ['hki', 'tre', 'hki-tre', 'hki7-tre', 'tre7-hki'],
  ['tre', 'hki', 'hki-tre', 'tre7-hki', 'hki7-tre'],
  ['tre', 'jyv', 'tre-jyv', 'tre7-jyv', 'jyv7-tre'],
  ['jyv', 'tre', 'tre-jyv', 'jyv7-tre', 'tre7-jyv']
];
const modes = ['auto', 'pyora', 'jalka'];
const wire = obj => JSON.parse(JSON.stringify(obj));

function check(api, label) {
  const { plan, accept } = api;
  let count = 0;
  for (const [from, to, id, exit, entry] of pairs) {
    for (const mode of modes) {
      const token = 'matka-' + (++count);
      const request = Object.freeze({ from, to, mode, token });
      const expected = { v: 1, id, from, to, mode, token, exit, entry };
      assert.deepEqual(wire(plan(request)), expected);
      const ticket = Object.freeze(wire(plan(request)));
      const accepted = accept(ticket, to, token);
      assert.deepEqual(wire(accepted), expected);
      assert.notEqual(accepted, ticket);
      // Puhdas tarkistin ei itse kuluta lippua.
      assert.deepEqual(wire(accept(ticket, to, token)), expected);
      assert.equal(accept(ticket, from, token), null);
      assert.equal(accept(ticket, to, token + ' '), null);
      assert.equal(accept(ticket, to), null);
      assert.equal(accept({ ...ticket, entry: exit, exit: entry }, to, token), null);
      assert.equal(accept({ ...ticket, extra: true }, to, token), null);
      assert.equal(accept({ ...ticket, v: '1' }, to, token), null);
      assert.equal(accept({ ...ticket, v: 2 }, to, token), null);
      assert.equal(accept({ ...ticket, id: id === 'hki-tre' ? 'tre-jyv' : 'hki-tre' }, to, token), null);
      for (const key of Object.keys(ticket)) {
        const missing = { ...ticket };
        delete missing[key];
        assert.equal(accept(missing, to, token), null);
        for (const bad of [null, 0, true, '', [], {}, 'unknown']) {
          assert.equal(accept({ ...ticket, [key]: bad }, to, token), null);
        }
      }
      const inherited = Object.create(ticket);
      assert.equal(accept(inherited, to, token), null);
      const getter = Object.defineProperty({ ...ticket }, 'entry', {
        get() { throw Error('Virheellistä kenttää ei saa suorittaa'); }
      });
      assert.equal(accept(getter, to, token), null);
    }
  }
  const valid = { from: 'hki', to: 'tre', mode: 'auto', token: 'a' };
  for (const item of [null, undefined, true, 0, false, 'tre', {}, [], Object.create(valid)]) {
    assert.equal(plan(item), null);
    assert.equal(accept(item, 'tre', 'a'), null);
  }
  for (const [from,to] of [['hki','hki'], ['tre','tre'], ['jyv','jyv'],
    ['hki','jyv'], ['jyv','hki'], ['constructor','tre'], ['tre','__proto__']]) {
    assert.equal(plan({ ...valid, from, to }), null);
  }
  for (const mode of ['Auto', 'pyörä', 'juna', ['auto'], null]) {
    assert.equal(plan({ ...valid, mode }), null);
  }
  for (const token of [1, false, {}, [], null, undefined, '', '  ', '\t']) {
    assert.equal(plan({ ...valid, token }), null);
    assert.equal(accept({ ...plan(valid), token }, 'tre', token), null);
  }
  assert.equal(count, 12);
  console.log('OK', label, '· 4 suuntaa × 3 kulkutapaa, lipun tarkistus ja virhetapaukset');
}
check(node, 'CommonJS');
check(browser.LautturiSiirtyma, 'Selainrajapinta');


const db = require('./liittymat.json');
assert.equal(db.schema, 1);
assert.equal(db.crs, 3067);
assert.match(db.credit, /Väylävirasto.*Digiroad.*CC BY 4\.0/);
assert.equal(db.licenseUrl, 'https://creativecommons.org/licenses/by/4.0/');
assert.deepEqual(db.links.map(link => link.id).sort(), pairs.map(p => p[3]).sort());

// Digiroad-leikkaus TM35FINissä ja pelin erillinen portti paikallisina metreinä.
const gates = {
  'hki7-tre': ['hki7-lansi', 385152.165, 6673018.878, -427, -500],
  'tre7-hki': ['tre7-etela', 328127.955, 6821650, 123.6, 1200],
  'tre7-jyv': ['tre7-ita', 329721.957, 6822850, 1731.3, 0],
  'jyv7-tre': ['jyv7-etela', 434382.139, 6900850, -517.5, 1200]
};
let checked = 0;
for (const { id, points } of db.links) {
  const [part, east, north, x, z] = gates[id];
  const sign = z === 1200 ? -1 : 1;
  const helsinki = id === 'hki7-tre';
  assert.deepEqual(points[0], [east, north]);
  assert.equal(new Set(points.map(p => p.join())).size, points.length);
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    assert.equal(points[i].length, 2);
    assert(points[i].every(Number.isFinite));
    const [e, n] = points[i];
    // GK25:n pohjoisrajan kaltevuus TM35FINissä on täällä noin −0,0303.
    // Varmuusvara 0,04 pitää muut pisteet varmasti rajan pohjoispuolella.
    assert((n - north) * sign > (helsinki ? 0.04 * Math.abs(e - east) : 0), id);
    const d = Math.hypot(e - points[i-1][0], n - points[i-1][1]);
    assert(d > 0 && d <= 32.15, id);
    length += d;
  }
  assert(length >= 430 && length <= 600, id);
  console.log('OK', id, points.length, 'pistettä', length.toFixed(3), 'm');

  const file = path.join(__dirname, '..', part, 'alue.json');
  if (!fs.existsSync(file) && !process.argv.includes('--kaupungit')) continue;
  const area = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(area.id, part);
  const ports = area.links.filter(l => l.id === id);
  assert.equal(ports.length, 1, id);
  const [port] = ports;
  assert.deepEqual([port.x, port.z], [x, z], id);
  const [west, top, right, bottom] = area.bounds;
  assert(x >= west && x <= right && z === (sign > 0 ? top : bottom));
  assert.equal(area.crs, helsinki ? 3879 : 3067);
  const [e0, n0] = area.origin;
  if (helsinki) assert.deepEqual([e0 + x, n0 - z], [25496093, 6673890]);
  else assert(n0 - z === north && Math.abs(e0 + x - east) < 10, id);
  assert.equal(port.entry.length, 3);
  const [ex, ez, heading] = port.entry;
  assert(port.entry.every(Number.isFinite));
  assert(ex > west && ex < right && ez > top && ez < bottom);
  const inset = (ez - z) * sign;
  assert(inset >= 6 && inset <= 25 && Math.sin(heading) * sign > 0, id);
  checked++;
}
console.log('Kaupunkipaketteja tarkistettu', checked, '/ 4');
