'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const data = require('./sisat.json')
assert.deepEqual([data.schema, data.id, data.city], [1, 'jyv-sisat12', 'jyv'])
const earlier = require('../jyv3-ita/sisat.json')
const R = require('../../retki.js')
const flat = new Set(['rug', 'mat', 'paper', 'book', 'cup', 'poster', 'window'])
const rooms = R.roomsOf(data, data.id, 'jyv')
const prefix = data.id + '/'
const byBuilding = new Map()
const keep = new Set()
const issues = []
const problem = (id, ...reasons) => issues.push(id.slice(prefix.length) + ' ' + reasons.join(' '))
const distance = ([x, z], [a, b]) => Math.hypot(a - x, b - z)
const rect = ([k, x, z, w, h]) => [x - w / 2, z - h / 2, x + w / 2, z + h / 2]
const touches = ([a, b, c, d], [x, y, u, v]) => a < u - 1e-7 && b < v - 1e-7 && c > x + 1e-7 && d > y + 1e-7
for (const r of rooms) {
  const {
    id,
    buildingId,
    level,
    stairs,
    entry,
    items,
    zones,
    walls,
    size: [w, h]
  } = r
  assert(Number.isInteger(level) && level >= 0 && r.levelLabel && buildingId.startsWith('jyv-'))
  assert(!keep.has(id))
  keep.add(id)
  if (!byBuilding.has(buildingId)) byBuilding.set(buildingId, [])
  byBuilding.get(buildingId).push(r)
  const solids = []
  for (const [x, z, u, v] of walls) {
    assert((x === u) !== (z === v), id)
    assert(Math.min(x, u, z, v) >= 0 && Math.max(x, u) <= w && Math.max(z, v) <= h, id)
    solids.push([
      'wall',
      [Math.min(x, u) - 0.08, Math.min(z, v) - 0.08, Math.max(x, u) + 0.08, Math.max(z, v) + 0.08]
    ])
    assert(!R.free(r, (x + u) / 2, (z + v) / 2))
  }
  for (const o of items) {
    const [k, x, z, a, b] = o,
      box = rect(o)
    if (a <= 0 || b <= 0 || box[0] < 0 || box[1] < 0 || box[2] > w || box[3] > h) problem(id, 'raja', o)
    if (flat.has(k)) continue
    assert(!R.free(r, x, z))
    for (const [other, shape] of solids) if (touches(shape, box)) problem(id, 'päällekkäin', other, o)
    solids.push([o, box])
  }
  for (const p of [entry, ...(stairs ? [stairs] : [])]) {
    assert(R.free(r, ...p, 0.75), id + ' sisääntulo')
  }
  const ids = new Set()
  for (const { id: key, at, name } of zones) {
    assert(key && name && !ids.has(key))
    ids.add(key)
    if (!R.free(r, ...at, 0.38)) problem(id, 'paikkapiste', key, at)
  }
}
for (const levels of byBuilding.values()) {
  levels.sort((a, b) => a.level - b.level)
  levels.forEach((r, i) => {
    assert.equal(r.level, i)
    assert.deepEqual(r.door, levels[0].door)
    if (levels.length > 1) {
      assert.deepEqual(r.stairs, levels[0].stairs)
      if (i) assert.deepEqual(r.entry, r.stairs)
      else assert(distance(r.entry, r.stairs) > 3.4)
    }
  })
}
if (issues.length) throw Error(issues.length + ' virhettä\n' + issues.slice(0, 45).join('\n'))
console.log('OK rajat, seinät, kalusteet, saapumispaikat ja paikkatunnukset')

// Havaitse tahattomat siirtymät, vaikka sisustus, kieli tai listan järjestys
// muuttuisi. Tunnusten ja sijaintien muutokset vaativat erillisen migraation.
// Tarkistussummassa ei ole nimeä, valaistusta, seiniä eikä kalusteita.
function addressHash(pack) {
  const points = pack.rooms
    .map((r) => [
      r.id,
      r.buildingId,
      r.level,
      r.size,
      r.door,
      r.entry,
      r.stairs,
      r.zones?.map((p) => [p.id, p.at]).sort()
    ])
    .sort()
  return require('node:crypto').createHash('sha256').update(JSON.stringify(points)).digest('hex')
}
assert.equal(addressHash(earlier), 'bb3192d9767e5ba7bb03e8420de8f1e066866c533fcf74cd4073adfe855747e3')
assert.equal(addressHash(data), 'b15e9cbfaa715c087de3b8e43706486e5ce3fa79fc8e40e668daf98729e2a5d6')
assert.equal(byBuilding.get('jyv-forum').length, 5)
assert.equal(byBuilding.get('jyv-matkakeskus').length, 4)
assert.equal(byBuilding.size, 26)
assert.equal(rooms.length, 73)
assert.equal(
  rooms.reduce((sum, r) => sum + r.zones.length, 0),
  734
)
assert(fs.statSync(path.join(__dirname, 'sisat.json')).size <= 524288)
console.log('OK vanhan ja uuden paikkarekisterin tarkistussummat')

// Käytä julkaisupohjan moottoria. Lataa sisätilapaketti erikseen, jotta
// koe toimii myös ennen yhteisen valikon ja portaikon liittämistä.
const html = fs.readFileSync(path.resolve(__dirname, '../../index.html'), 'utf8')
const src = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]
const { makeEngine, joinCity, CITIES, TJ } = Function(src + ';return {makeEngine,joinCity,CITIES,TJ}')()
const parts = CITIES.jyv.parts.map((id) => require('../' + id + '/alue.json'))
const city = joinCity('jyv', parts)
const t = makeEngine(city)
const seed = t.create()
const w = seed.W
const roads = require('../tiet3/reitit.json')
const bike = require('../../pyora/pyora.js')
const old = R.prepare(t, w, [earlier], roads, CITIES)
const all = R.prepare(t, w, [earlier, data], roads, CITIES)
const street = all.rooms.filter((r) => !r.level)
assert.equal(old.rooms.length, 30)
assert.equal(street.length, old.rooms.length + byBuilding.size)
assert.deepEqual(all.rooms.slice(0, old.rooms.length), old.rooms)
assert.deepEqual(city.bounds, [-600, 0, 1200, 1200])
assert.equal(new Set(street.map((r) => r.door.join(','))).size, street.length)
assert.equal(new Set(all.rooms.map((r) => r.id)).size, all.rooms.length)
for (const r of street.filter((v) => v.id.startsWith(prefix))) {
  const [x, z] = r.door
  assert(w.free(x, z, 0.75), r.name + ' ovi')
  for (const o of street) if (o.id !== r.id) assert(distance(o.door, r.door) > 5)
}

// Kaupungin aloituspisteestä pitää olla yhteys jokaisen uuden oven luo.
// 1 m:n ruudukon välipisteet tarkistetaan myös. Vanhan kaupungin
// käveltävä jää ja siltojen yhteinen taso noudattavat pelin törmäyksiä.
function outside() {
  const [l, n, r, b] = city.bounds,
    width = r - l
  const size = width * (b - n)
  const visited = new Uint8Array(size)
  const q = new Int32Array(size)
  const [u, v] = city.spawn
  let end = 1
  const index = (x, z) => (z - n) * width + x - l
  q[0] = index(u, v)
  visited[q[0]] = 1
  const steps = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ]
  const need = street.filter((a) => a.id.startsWith(prefix))
  for (let pos = 0; pos < end; pos++) {
    const k = q[pos],
      x = l + (k % width),
      z = n + Math.floor(k / width)
    for (const [dx, dz] of steps) {
      const a = x + dx,
        c = z + dz,
        j = index(a, c)
      if (a <= l || a >= r - 1 || c <= n || c >= b - 1 || visited[j]) continue
      if (!w.free(a, c, 0.57)) {
        visited[j] = 2
        continue
      }
      if (!w.free(x + dx / 2, z + dz / 2, 0.57)) continue
      q[end++] = j
      visited[j] = 1
    }
  }
  for (const p of need) {
    const [x, z] = p.door
    const opts = []
    for (const u of [Math.floor(x), Math.ceil(x)])
      for (const v of [Math.floor(z), Math.ceil(z)]) {
        if (visited[index(u, v)] === 1 && w.free((x + u) / 2, (z + v) / 2, 0.6)) opts.push([u, v])
      }
    assert(opts.length, p.name + ' ei yhteyttä aloituksesta')
  }
  console.log('OK kaupungin aloituksesta', need.length, 'uudelle ovelle')
}
outside()
const copy = (s) => JSON.parse(JSON.stringify(s.dump()))
seed.explore()
seed.seen.add('jyv/matkakeskus')
seed.hits = 8
seed.pin = 'jyv-lansi/vesilinna'
const base = copy(seed)
const restore = (v, data = all) => {
  assert(t.okSave(v) && !TJ.okSave(v))
  const s = t.create(v)
  s.explore()
  s.trip = R.state(t, s, data, v.retki, bike)
  assert.equal(s.hits, 8)
  assert(s.seen.has('jyv/matkakeskus'))
  return s
}
const previous = restore(base, old)
const updated = restore(copy(previous))
assert.equal(updated.target().id, base.pin)
for (const r of old.rooms) {
  const s = restore({ ...base, x: r.x, z: r.z }, old)
  assert.equal(s.trip.nearby().o.id, r.id)
  s.trip.enter(r)
  const before = copy(s)
  const after = restore(before)
  assert.deepEqual(copy(after).retki, before.retki)
  assert.equal(after.trip.inside.id, r.id)
  assert.equal(after.trip.nearby().kind, 'out')
  after.trip.leave()
  assert.deepEqual([after.P.x, after.P.z], r.door)
}
console.log('OK vanhat 30 ovea ja sisätallennetta, merkki, osumat ja löydöt')

// Käytä oikeaa 0,32 m pelaajan törmäystä. Hae reitti väljemmällä
// säteellä, jotta ruudukon pyöristys ja moottorin jarrutus mahtuvat mukaan.
function routes(r) {
  const [width, height] = r.size,
    step = 0.25
  const [x, z] = r.entry
  const cols = Math.ceil(width / step),
    rows = Math.ceil(height / step)
  const X = x % step,
    Z = z % step
  const at = (k) => [X + (k % cols) * step, Z + Math.floor(k / cols) * step]
  const cell = ([u, v]) => Math.round((v - Z) / step) * cols + Math.round((u - X) / step)
  const parent = new Int32Array(cols * rows).fill(-2)
  const q = [cell(r.entry)]
  parent[q[0]] = -1
  for (let pos = 0; pos < q.length; pos++) {
    const cur = q[pos]
    for (const j of [cur + 1, cur - 1, cur + cols, cur - cols]) {
      if (parent[j] !== -2) continue
      if (!R.free(r, ...at(j), 0.43)) {
        parent[j] = -3
        continue
      }
      parent[j] = cur
      q.push(j)
    }
  }
  const result = []
  for (const { id, name, at: target } of r.zones) {
    let k = cell(target)
    if (parent[k] < -1) k = q.find((j) => distance(at(j), target) < 0.39)
    if (k === undefined) {
      problem(r.id, 'ei reittiä', id, name, target)
      continue
    }
    const line = [target]
    let last = 0
    while (k >= 0) {
      if (last !== parent[k] - k) line.push(at(k))
      last = parent[k] - k
      k = parent[k]
    }
    result.push({ id, line: line.reverse() })
  }
  return result
}
const paths = new Map(rooms.map((r) => [r.id, routes(r)]))
if (issues.length) throw Error(issues.length + ' katkennutta reittiä\n' + issues.slice(0, 30).join('\n'))
let length = 0,
  count = 0,
  transitions = 0
function walk(s, points) {
  const p = s.trip.person
  for (const [x, z] of points) {
    let remaining = 100 + Math.ceil(Math.hypot(x - p.x, z - p.z) * 24)
    while (Math.hypot(x - p.x, z - p.z) > 0.068) {
      assert(remaining-- > 0, 'Tukos ' + s.trip.inside.id + ' ' + [p.x, p.z] + ' → ' + [x, z])
      const { x: u, z: v } = p
      s.step(1 / 60, { lx: 3 * (x - u), ly: 3 * (v - z) })
      length += Math.hypot(p.x - u, p.z - v)
    }
  }
}
// Testisovitus käyttää Retki.enter-kutsua vain oman rakennuksen
// portaissa. Varsinainen E-valikko ja ajansiirto kuuluvat pelipohjaan.
function stairs(s, to) {
  const from = s.trip.inside
  assert.equal(from.buildingId, to.buildingId)
  assert(distance(from.stairs, [s.trip.person.x, s.trip.person.z]) < 0.1)
  s.trip.enter(to, { x: to.stairs[0], z: to.stairs[1], a: -Math.PI / 2 })
  assert.equal(s.trip.inside.id, to.id)
  assert.deepEqual([s.trip.person.x, s.trip.person.z], to.stairs)
  transitions++
}
for (const levels of byBuilding.values()) {
  const first = levels[0]
  let s = restore({ ...base, x: first.x, z: first.z })
  const door = s.trip.nearby()
  assert.equal(door?.o?.id, first.id, first.name)
  s.trip.enter(door.o)
  for (const r of levels) {
    if (r.level) stairs(s, r)
    assert.equal(s.trip.inside.id, r.id)
    const stops = paths.get(r.id)
    for (const { line } of stops) {
      walk(s, line)
      if (line === stops.at(-1).line) {
        const snapshot = copy(s)
        s = restore(snapshot)
        assert.equal(s.trip.inside.id, r.id)
        assert.deepEqual(copy(s).retki, snapshot.retki)
      }
      walk(s, line.slice().reverse())
      count++
    }
    if (!r.level && r.stairs) walk(s, stops.find((p) => p.id === 'porras').line)
  }
  for (const r of levels.slice(0, -1).reverse()) stairs(s, r)
  if (first.stairs)
    walk(
      s,
      paths
        .get(first.id)
        .find((p) => p.id === 'porras')
        .line.slice()
        .reverse()
    )
  assert.equal(s.trip.nearby().kind, 'out')
  s.trip.leave()
  const returned = restore(copy(s))
  assert(!returned.trip.local())
  assert.deepEqual([returned.P.x, returned.P.z], first.door)
  for (const r of levels) assert(returned.trip.found.has(r.id))
}
console.log(
  'OK',
  rooms.length,
  'tasoa,',
  count,
  'kohdetta edestakaisin,',
  transitions,
  'siirtymää,',
  Math.round(length),
  'm, V1 ja paluu'
)

assert.equal(count, 734)
assert.equal(transitions, 94)
