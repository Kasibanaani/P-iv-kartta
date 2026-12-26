// node laituri11/maailma/jyv3-ita/kulku.cjs
// Ulkokartan reitit © OpenStreetMap contributors, ODbL 1.0, ks. LAHTEET.md.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const core = require('../jyv/alue.json')
const west = require('../jyv-lansi/alue.json')
const east = require('./alue.json')
const inside = require('./sisat.json')
const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8')
const source = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]
const { makeEngine, joinCity, TILES, TJ } = Function(source + ';return {makeEngine,joinCity,TILES,TJ}')()
// Rekisteröidään uusi ruutu vain tämän testin muistissa ennen julkaisua.
TILES[east.id] ??= {id:'jyv',box:[600,0,1200,600],via:['rantavayla-ita'],name:'Lutakko'}
const old = makeEngine(joinCity('jyv',[core,west]))
const city = joinCity('jyv',[core,west,east])
const engine = makeEngine(city)
const first = old.create()
const state = engine.create()
const w = state.W
const copy = s => JSON.parse(JSON.stringify(s.dump()))
const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1])
assert.deepEqual([east.schema,east.id,east.crs,east.origin],[1,'jyv3-ita',3067,[434900,6902050]])
assert.deepEqual(east.bounds,[600,0,1200,600])
assert.deepEqual(city.bounds,[-600,0,1200,600])
assert.deepEqual(city.spawn,[376,319])
assert(w.free(...east.spawn,.65))
for (const name of ['alue.json','sisat.json']) assert(fs.statSync(path.join(__dirname,name)).size <= 512*1024)
assert.deepEqual(east.links.find(p=>p.id==='rantavayla-ita'),core.links.find(p=>p.id==='rantavayla-ita'))
assert(east.links.length>=3 && east.landmarks.length>=3)
for(const p of east.landmarks) assert(w.free(p.x,p.z,.6),p.name)
for(const p of east.links) {
  assert(p.z===0 || p.z===600 || p.x===600 || p.x===1200)
  for(let j=1.5;j<=3;j+=.25) assert(w.free(p.x,Math.min(600-j,Math.max(j,p.z)),.53),p.name)
}
function edges(part) {
  const cuts=[]
  function line(kind,r) {
    assert(r.length>=4 && r.length%2===0)
    if(part===east) assert(r.every((v,i)=>Number.isInteger(v) && (i%2?v>=0&&v<=6000:v>=6000&&v<=12000)))
    if(kind==='x') {
      for(let i=0;i<r.length;i+=2) if(r[i]===6000) cuts.push([kind,r[i+1]])
    } else {
      assert(r.length>=8)
      assert.deepEqual(r.slice(0,2),r.slice(-2))
      for(let i=2;i<r.length;i+=2) if(r[i-2]===6000 && r[i]===6000)
        cuts.push([kind,Math.min(r[i-1],r[i+1]),Math.max(r[i-1],r[i+1])])
    }
  }
  for(const p of part.b) for(const r of p) line('b',r)
  for(const [k,...p] of part.g) for(const r of p) line(k,r)
  for(const r of part.x) line('x',r)
  return cuts.sort()
}
assert.deepEqual(edges(east),edges(core))
const rails = p => p.rails.flat().filter(([x])=>x===600)
assert.deepEqual(rails(core),rails(east))
for(const [,x,z] of east.t) assert(Number.isInteger(x)&&Number.isInteger(z)&&x>=6000&&x<12000&&z>=0&&z<6000)
for(const [,x,z] of east.props) assert(x>=600&&x<1200&&z>=0&&z<600)
first.seen.add('jyv/matkakeskus')
first.pin='jyv-lansi/vesilinna'
const save = copy(first)
assert(old.okSave(save) && engine.okSave(save) && !TJ.okSave(save))
const back = engine.create(save)
assert.equal(back.target().id,first.pin)
assert(back.seen.has('jyv/matkakeskus'))
assert.deepEqual(copy(back).foeIds.filter(id=>!id.startsWith(east.id+'/')),save.foeIds)
console.log('OK',edges(east).length,'rajajaksoa, raidekuvio, vanha tallenne ja aloitus')

// Esikokeessa kalusteiden ja seinien suorakulmiot muunnetaan moottorin
// törmäysrenkaiksi. Tallenteen sisäinen tila koskee vain tätä koetta.
const solid = 'table chair sofa bed shelf counter desk cabinet crate plant sink stove lamp'.split(' ')
const flat = 'rug mat paper book cup poster window'.split(' ')
const rooms = inside.rooms
const retki = fs.existsSync(path.join(__dirname,'../../retki.js')) ? require('../../retki.js') : null
const locations = retki?.prepare(engine,w,[inside],null,{})
assert.deepEqual([inside.schema,inside.id,inside.city,rooms.length],[1,east.id,'jyv',30])
for(const key of ['id','name','door','items']) assert.equal(new Set(rooms.map(r=>JSON.stringify(r[key]))).size,30)
function walk(game,points,name) {
  const P=game.trip?.person || game.P
  P.inv=1e6
  let len=0
  for(const [x,z] of points) {
    let remaining=Math.ceil(Math.hypot(x-P.x,z-P.z)*17)+120
    while(Math.hypot(x-P.x,z-P.z)>.095) {
      assert(remaining-- > 0,name+' tukos '+P.x+','+P.z+' kohti '+x+','+z)
      const u=P.x,v=P.z
      game.step(1/60,{lx:2*(x-u),ly:2*(v-z)})
      game.ev.length=0
      len+=Math.hypot(P.x-u,P.z-v)
    }
  }
  return len
}
function checkRoom(r) {
  const [W,H]=r.size
  assert(W>0 && H>0 && W<=40 && H<=40)
  assert(['wood','tile','concrete','carpet'].includes(r.floor))
  assert(first.W.free(...r.door,.6) && w.free(...r.door,.6),r.name)
  assert(r.door[0]>=-600 && r.door[0]<600 && r.door[1]>=0 && r.door[1]<600)
  const boxes=[]
  for(const [a,b,c,d] of r.walls) {
    assert((a===c)!==(b===d))
    boxes.push([Math.min(a,c)-.08,Math.min(b,d)-.08,Math.max(a,c)+.08,Math.max(b,d)+.08])
  }
  for(const [k,x,z,u,v,color] of r.items) {
    assert((solid.includes(k)||flat.includes(k)) && /^#[0-9a-f]{6}$/.test(color))
    const box=[x-u/2,z-v/2,x+u/2,z+v/2]
    assert(u>0&&v>0&&box[0]>=0&&box[1]>=0&&box[2]<=W&&box[3]<=H,r.name)
    if(solid.includes(k)) {
      assert(!boxes.some(([a,b,c,d])=>a<box[2]&&c>box[0]&&b<box[3]&&d>box[1]),r.name+' päällekkäinen '+k)
      boxes.push(box)
    }
  }
  const free=(x,z,R)=>x>=R&&x<=W-R&&z>=R&&z<=H-R&&!boxes.some(([a,b,c,d])=>
    Math.hypot(Math.max(a-x,0,x-c),Math.max(b-z,0,z-d))<R)
  assert(free(...r.entry,.55),r.name)
  const shift=([x,z])=>[x+2,z+2]
  // Etsitään neljään suuntaan kuljettava reitti perälle ja takaisin.
  const step=.4,at=(i,j)=>[r.entry[0]+step*i,r.entry[1]+step*j]
  const q=[[0,0,-1]],seen=new Set(['0,0'])
  for(let k=0;k<q.length;k++) {
    const [i,j]=q[k]
    for(const [dx,dz] of [[0,-1],[-1,0],[1,0],[0,1]]) {
      const x=i+dx,z=j+dz,key=x+','+z
      if(seen.has(key) || !free(...at(x,z),.53))continue
      q.push([x,z,k])
      seen.add(key)
    }
  }
  // Varmista, ettei takahuoneeseen jää erillistä käveltävää aluetta.
  for(let i=-Math.ceil(W/step);i<=Math.ceil(W/step);i++) {
    for(let j=-Math.ceil(H/step);j<=0;j++) {
      if(free(...at(i,j),.68))assert(seen.has(i+','+j),r.name+' irrallinen nurkka')
    }
  }
  const route=[]
  let end=q.length-1
  while(end>0 && at(...q[end])[1]>H*.35)end--
  for(let k=end;k>=0;k=q[k][2])route.push(shift(at(...q[k])))
  assert(route.length*step>Math.max(W,H)*.75,r.name)
  assert(route.some(p=>p[1]<2+H*.35),r.name+' perälle')
  if(retki) {
    // Yhteisen pohjan oma sisäänkäynti, liike ja V1-tallenne.
    const onStreet=engine.create({...save,x:r.door[0],z:r.door[1]})
    onStreet.trip=retki.state(engine,onStreet,locations)
    const match=onStreet.trip.nearby()
    assert.equal(match?.kind,'door')
    assert.equal(match.o.id,inside.id+'/'+r.id)
    onStreet.trip.enter(match.o)
    const pathInRoom=route.map(([x,z])=>[x-2,z-2])
    walk(onStreet,[...pathInRoom].reverse(),r.name)
    const dump=copy(onStreet)
    assert(engine.okSave(dump))
    assert.equal(dump.retki.inside.id,match.o.id)
    const continuing=engine.create(dump)
    continuing.trip=retki.state(engine,continuing,locations,dump.retki)
    assert.deepEqual(copy(continuing).retki.inside,dump.retki.inside)
    walk(continuing,pathInRoom,r.name)
    assert.equal(continuing.trip.nearby()?.kind,'out')
    continuing.trip.leave()
    const left=copy(continuing)
    assert(!left.retki.inside && left.retki.found.includes(match.o.id))
    assert.deepEqual([left.x,left.z],r.door)
    return
  }
  const b=boxes.map(([x,z,u,v])=>[[x,z,u,z,u,v,x,v,x,z].map(n=>(n+2)*10)])
  const room=makeEngine({id:'jyv',name:r.name,bounds:[0,0,Math.ceil(W)+4,Math.ceil(H)+4],
    parts:[],b,g:[],t:[],x:[],props:[],rails:[],links:[],landmarks:[],spawn:shift(r.entry)})
  const game=room.create()
  walk(game,[...route].reverse(),r.name)
  const snapshot=JSON.parse(JSON.stringify({id:r.id,room:copy(game),outside:r.door}))
  assert(room.okSave(snapshot.room) && snapshot.id===r.id)
  const resumed=room.create(snapshot.room)
  assert(dist([resumed.P.x,resumed.P.z],route[0])<.11,r.name)
  walk(resumed,route,r.name)
  assert(dist([resumed.P.x,resumed.P.z],shift(r.entry))<.11)
  const outer=engine.create({...save,x:snapshot.outside[0],z:snapshot.outside[1]})
  assert.deepEqual([outer.P.x,outer.P.z],r.door)
  assert.equal(outer.target().id,first.pin)
}
for(const r of rooms)checkRoom(r)
console.log('OK 30 sisätilaa, ovet, meno, tallennus, paluu ja ulkopiste',retki?'retki.js':'erilliskoe')

// Neljä eri katuyhteyttä. Keskilinjojen lisäksi käydään kolmella aukiolla.
const routes = {
  'Rantaväylä':[[588,280],[600,262.5],[682.2,143.5],[735.9,85.4],[787.8,44.3],[845.6,10.9],[863.5,3]],
  'Veturitallinkatu':[[588,62],[600,49.7],[635.7,13.1],[638.5,6.7],[636,2.2]],
  'Fortunakuja – Piippukatu':[[589,316],[600,304.8],[624.3,280.1],[629.2,278.5],[671.7,303.8],[652.6,380.3],[600,404],[589,409]],
  'Neliötori – Lutakonpuisto':[[686,506],[693,495],[742,501.6],[744.7,490.9],[745.5,460.7],[754,417],[765.7,418.6],[787,423.8],[911.6,454.2],[915.3,485.4],[912,503],[903,504],[897.8,515.5]],
  'Lutakonpuisto – Lutakonranta':[[897.8,515.5],[903,504],[912,503],[915.3,485.4],[911.6,454.2],[938.6,329.3]]
}
const visited = new Set()
for(const [name,route] of Object.entries(routes)) {
  const [x,z]=route[0]
  assert(w.free(x,z,.5),name)
  const game=engine.create()
  Object.assign(game.P,{x,z})
  game.pin='jyv3-ita/lutakonranta'
  const out=walk(game,route.slice(1),name)
  const snapshot=copy(game)
  assert(engine.okSave(snapshot),name)
  const resumed=engine.create(snapshot)
  assert.equal(resumed.target().id,game.pin)
  assert.deepEqual([resumed.P.x,resumed.P.z],[snapshot.x,snapshot.z])
  const ret=walk(resumed,route.slice(0,-1).reverse(),name)
  for(const p of east.landmarks) if(route.some(pt=>dist(pt,[p.x,p.z])<.1)) visited.add(p.id)
  console.log('OK',name,(out+ret).toFixed(1),'m')
}
assert.equal(visited.size,east.landmarks.length)
