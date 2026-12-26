// Aja yhdistetyssä pelipohjassa projektin juuresta
// node laituri11/maailma/jyv/reitit.cjs
// Testin karttakoordinaatit © OpenStreetMap contributors, ODbL 1.0, ks. LAHTEET.md.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const data = require('./alue.json')
const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8')
const source = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]
const { makeEngine, joinCity, TJ } = new Function(source + ';return {makeEngine,joinCity,TJ}')()
const city = joinCity('jyv', [data])
const engine = makeEngine(city)
const s = engine.create()
const w = s.W
const routes = {
  'Vanha asema':[[376,319],[364,316],[359,311],[331.7,339.2],[319.7,352.1],[319.8,357],[258,421.6],[263,425],[270,426]],
  'Kompassi':[[376,319],[364,316],[359,311],[331.7,339.2],[319.7,352.1],[312.2,355.7],[277.6,391.3],[240,429.3],[170.4,362.5],[128.7,319.6],[122.1,312.5],[68.1,260.5],[14.9,209.5]],
  'Kauppakatu':[[14.9,209.5],[59,163.1],[131.5,87.2],[175.6,42]],
  'Paviljonki':[[376,319],[381.4,323.2],[383,328.3],[388.7,336.4],[395,342.8],[409.9,357.3],[483.4,428.8],[484.8,430.2],[477.4,437.5],[472.4,444.8],[469,452.6],[467.2,460.6],[466.9,472.5],[469.8,483.2],[475.6,495],[484.6,503.8],[489.9,507.4],[496.4,510.4],[513,496]],
  'Hannikaisenkatu etelään':[[376,319],[364,316],[359,311],[331.7,339.2],[319.7,352.1],[312.2,355.7],[277.6,391.3],[240,429.3],[217.9,453.1],[195,476.8],[194.7,481.6],[175.7,500.9],[122.8,552.8],[111.9,563.1],[79,597.8]],
  'Hannikaisenkatu pohjoiseen':[[376,319],[364,316],[359.2,311],[366.7,297],[371.7,277.9],[379.1,260.5],[411.4,173.2],[421.8,142.9],[435.2,100.2],[437.6,81.9],[437.3,51.6],[435.7,39.3],[437.9,23.5],[445.2,2.4]],
  'Vapaudenkatu länteen':[[128.7,319.6],[121.7,327],[38.1,413.4],[18.2,434],[11.3,440.8],[3.6,449.2],[2,450.9]],
}

assert.equal(engine.N, 600)
assert.equal(engine.H, 600)
assert.deepEqual(data.origin, [434900, 6902050])
assert.deepEqual(data.bounds, [0, 0, 600, 600])
assert.equal(data.crs, 3067)
assert.equal(s.stage, 3)
assert.deepEqual([s.P.x, s.P.z], routes.Kompassi[0])
assert(w.free(s.P.x, s.P.z, .6))
assert(s.robots.length && s.foes.length)
assert(s.foes.every(f => engine.DIST(f, s.P) >= 20))
assert.equal(new Set([...city.landmarks,...city.links].map(p=>p.id)).size, city.landmarks.length + city.links.length)

function line(r) {
  assert(r.length >= 4 && r.length % 2 === 0)
  assert(r.every(v => Number.isInteger(v) && 0 <= v && v <= 6000))
}
for (const polygon of [...data.b, ...data.g.map(g => g.slice(1))]) {
  assert(polygon.length)
  for (const ring of polygon) {
    line(ring)
    assert(ring.length >= 8)
    assert.deepEqual(ring.slice(0,2), ring.slice(-2))
  }
}
for (const r of data.x) line(r)
for (const [,x,z] of data.t) {
  assert(Number.isInteger(x) && Number.isInteger(z))
  assert(x >= 0 && x < 6000 && z >= 0 && z < 6000)
}
for (const p of city.landmarks) assert(w.free(p.x, p.z, .55), p.name)
for (const p of city.links) {
  assert([p.x,p.z].some(n => n === 0 || n === 600))
  for (let m = 1.5; m <= 3; m += .25) {
    const inset = n => Math.max(m, Math.min(600-m, n))
    assert(w.free(inset(p.x), inset(p.z), .5), p.name)
  }
}
s.seen.add(city.landmarks[0].id)
s.pin = city.landmarks[1].id
const save = JSON.parse(JSON.stringify(s.dump()))
assert(engine.okSave(save))
assert(!TJ.okSave(save))
assert(!engine.okSave(TJ.create().dump()))
const back = engine.create(save)
assert(back.seen.has(city.landmarks[0].id))
assert.equal(back.target().id, s.pin)
assert.deepEqual(back.dump().foeIds, save.foeIds)

// Reitit kuljetaan molempiin suuntiin pelin omalla liikkeellä.
// Erotetaan esteet taistelusta antamalla pelaajalle vahinkosuoja.
const reached = new Set()
for (const [name, route] of Object.entries(routes)) {
  const { P } = s
  Object.assign(P, {x:route[0][0], z:route[0][1], inv:1e6})
  let len = 0
  for (const [x,z] of [...route.slice(1), ...route.slice(0,-1).reverse()]) {
    const maxSteps = Math.ceil(Math.hypot(x - P.x, z - P.z) * 15) + 100
    let j = 0
    while (Math.hypot(x - P.x, z - P.z) > .1) {
      assert(j++ < maxSteps, name + ' tukossa kohdassa ' + P.x + ', ' + P.z)
      const u = P.x, v = P.z
      s.step(1/60, {lx:2*(x-u), ly:2*(v-z)})
      s.ev.length = 0
      len += Math.hypot(P.x-u, P.z-v)
      for (const p of city.landmarks) if (engine.DIST(P, p) < 1) reached.add(p.id)
    }
  }
  console.log('OK', name, 'edestakaisin', len.toFixed(1), 'm')
}
assert.equal(reached.size, city.landmarks.length)
console.log('OK Jyväskylän geometria, aloitus, tallennus, maamerkit ja rajaliitokset')
