// node laituri11/maailma/jyv-lansi/kulku.cjs
// Reittien karttatiedot © OpenStreetMap contributors, ODbL 1.0, ks. LAHTEET.md.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const core = require('../jyv/alue.json')
const west = require('./alue.json')
const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8')
const source = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]
const { makeEngine, joinCity, TJ, CITIES } = new Function(source + ';return {makeEngine,joinCity,TJ,CITIES}')()
const integrated = CITIES.jyv.parts.includes(west.id)

// Vanha tallenne syntyy pelkän aseman kartalla. Ennen valikkopäivitystä
// yhdistetään samat kaksi aineistoa vain tämän kokeen muistissa.
function assemble(parts) {
  const city = { ...CITIES.jyv, id:'jyv', parts, spawn:core.spawn, bounds:parts.length === 1 ? core.bounds : [-600,0,600,600] }
  for (const k of ['b','g','x','t','props','rails']) city[k] = parts.flatMap(p => p[k])
  for (const k of ['landmarks','links']) city[k] = parts.flatMap(p => p[k].map(m => ({...m,id:p.id+'/'+m.id})))
  return city
}
const old = makeEngine(integrated ? assemble([core]) : joinCity('jyv',[core]))
const city = integrated ? joinCity('jyv',[core,west]) : assemble([core,west])
const engine = makeEngine(city)
const s = engine.create()
const w = s.W
assert.equal(west.schema,1)
assert.equal(west.id,'jyv-lansi')
assert.equal(west.crs,3067)
assert.deepEqual(west.origin,[434900,6902050])
assert.deepEqual(west.bounds,[-600,0,0,600])
assert.deepEqual(city.bounds,[-600,0,600,600])
assert.deepEqual([s.P.x,s.P.z],[376,319])
assert(w.free(...west.spawn,.65))
assert(w.free(...core.spawn,.65))
assert(fs.statSync(path.join(__dirname,'alue.json')).size <= 512 * 1024)
assert.equal(new Set(city.landmarks.map(p=>p.id)).size,city.landmarks.length)
for (const p of city.landmarks) assert(w.free(p.x,p.z,.55),p.name)
for (const p of [core,west]) {
  const seam = p.links.find(m=>m.id==='vapaudenkatu-lansi')
  assert.deepEqual([seam.x,seam.z],[0,452.9])
}
for (const p of west.links) {
  assert(p.x===0 || p.x===-600 || p.z===0 || p.z===600)
  for (let m=1.5; m<=3; m+=.25)
    assert(w.free(Math.max(-600+m,p.x),Math.max(m,Math.min(600-m,p.z)),.5),p.name)
}
function line(r) {
  assert(r.length>=4 && r.length%2===0)
  assert(r.every((v,i)=>Number.isInteger(v) && (i%2 ? v>=0 && v<=6000 : v>=-6000 && v<=0)))
}
for (const polygon of [...west.b,...west.g.map(p=>p.slice(1))]) {
  assert(polygon.length)
  for (const ring of polygon) {
    line(ring)
    assert(ring.length>=8)
    assert.deepEqual(ring.slice(0,2),ring.slice(-2))
  }
}
for (const r of west.x) line(r)
for (const [,x,z] of west.t) assert(Number.isInteger(x) && Number.isInteger(z) && x>=-6000 && x<0 && z>=0 && z<6000)
for (const [,x,z] of west.props) assert(x>=-600 && x<0 && z>=0 && z<600)
function edges(p) {
  const segments=[]
  function ring(type,r) {
    for (let i=2; i<r.length; i+=2) {
      if (r[i-2]===0 && r[i]===0)
        segments.push([type,Math.min(r[i-1],r[i+1]),Math.max(r[i-1],r[i+1])])
    }
  }
  for (const poly of p.b) for (const r of poly) ring('b',r)
  for (const [k,...poly] of p.g) for (const r of poly) ring(k,r)
  for (const r of p.x) for (let i=0; i<r.length; i+=2) if (r[i]===0) segments.push(['x',r[i+1]])
  return segments.sort()
}
assert.deepEqual(edges(west),edges(core))
console.log('OK',integrated?'joinCity':'koeliitos',edges(west).length,'reunaa')

const copy = game => JSON.parse(JSON.stringify(game.dump()))
const first = old.create()
first.seen.add('jyv/matkakeskus')
first.pin='jyv/kompassi'
const save = copy(first)
assert(old.okSave(save) && engine.okSave(save))
const loaded = engine.create(save)
assert.equal(loaded.target().id,first.pin)
assert(loaded.seen.has('jyv/matkakeskus'))
assert.deepEqual(loaded.dump().foeIds.filter(id=>id.startsWith('jyv/')),save.foeIds)
assert(!TJ.okSave(save))
assert(!engine.okSave(TJ.create().dump()))

const routes = {
  'Matkakeskus – Vapaudenkatu':[[376,319],[364,316],[359,311],[331.7,339.2],[319.7,352.1],[312.2,355.7],[277.6,391.3],[240,429.3],[170.4,362.5],[128.7,319.6],[121.7,327],[38.1,413.4],[18.2,434],[11.3,440.8],[3.6,449.2],[0,452.9],[-24,478],[-50,504],[-104.8,561.2],[-115,572],[-123,580],[-141,598.5]],
  'Kompassi – Asemakatu':[[14.9,209.5],[0,194.7],[-34.9,160.4],[-95,105],[-109,91]],
  'Kompassi – Kauppakatu – Kirkkopuisto':[[14.9,209.5],[0,224.6],[-23.8,247.8],[-100,327],[-102,348],[-99,352],[-100,387],[-90,401],[-50,440]],
  'Kilpisenkatu':[[11.3,440.8],[0,431.1],[-36,397],[-62,371],[-103,330]],
  'Kirkkopuisto – kirkko – kaupungintalo':[[-50,440],[-87,454],[-95,465],[-109,475],[-119,477],[-103,511],[-92,523],[-82,543]],
  'Kauppakatu – Gummeruksenkatu – Neron portaat – Vesilinna':[[-103,330.2],[-229,461.2],[-241.4,449.2],[-278.1,413.4],[-308.2,385],[-338.3,356.6],[-349.5,345.6],[-369,325],[-382.7,312.2],[-418,278.3],[-431.8,265.1],[-455.5,241.4],[-460.8,241.7],[-443.6,215.8],[-418.8,196.4],[-394.5,179.3]]
}

// Kävely mitataan samoilla ohjaussyötteillä kuin pelissä. Vahinkosuoja
// erottaa esteiden kokeen taistelusta, eikä poista törmäystarkistusta.
const reached = new Set()
function walk(game,points,name) {
  const {P} = game
  P.inv=1e6
  let length=0
  for (const [x,z] of points) {
    const limit=Math.ceil(Math.hypot(x-P.x,z-P.z)*15)+100
    let i=0
    while (Math.hypot(x-P.x,z-P.z)>.1) {
      assert(i++<limit,name+' tukossa kohdassa '+P.x+', '+P.z)
      const u=P.x, v=P.z
      game.step(1/60,{lx:2*(x-u),ly:2*(v-z)})
      game.ev.length=0
      length+=Math.hypot(P.x-u,P.z-v)
      for (const p of west.landmarks) if (engine.DIST(P,p)<1) reached.add(p.id)
    }
  }
  return length
}
for (const [name,route] of Object.entries(routes)) {
  const game=engine.create()
  const [[x,z],...outbound]=route
  assert(w.free(x,z,.55))
  Object.assign(game.P,{x,z})
  const out=walk(game,outbound,name)
  const snapshot=copy(game)
  assert(snapshot.x<0 && engine.okSave(snapshot), name)
  const back=engine.create(snapshot)
  assert.deepEqual([back.P.x,back.P.z],[snapshot.x,snapshot.z])
  const ret=walk(back,route.slice(0,-1).reverse(),name)
  console.log('OK',name,'meno ja paluu',(out+ret).toFixed(1),'m')
}
assert.deepEqual(reached,new Set(west.landmarks.map(p=>p.id)))
s.pin='jyv-lansi/vesilinna'
s.seen.add('jyv-lansi/kirkkopuisto')
const restored=engine.create(copy(s))
assert.equal(restored.target().id,s.pin)
assert(restored.seen.has('jyv-lansi/kirkkopuisto'))
assert.deepEqual(restored.dump().foeIds,s.dump().foeIds)
console.log('OK',reached.size,'uutta maamerkkiä, vanha ja uusi tallenne')
