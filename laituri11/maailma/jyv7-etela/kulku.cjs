// Jyväskylän julkiset kadut © OpenStreetMap contributors, ODbL 1.0.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const folder = __dirname
const load = k=>require(path.resolve(folder,'../'+k+'/alue.json'))
const area = require(path.join(folder,'alue.json'))
const Auto = require(path.resolve(folder,'../../auto/auto.js'))
const before = ['jyv','jyv-lansi','jyv3-ita'].map(load)
const html = fs.readFileSync(path.resolve(folder,'../../index.html'),'utf8')
const source = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]
const {makeEngine,joinCity,TILES,CITIES,TJ,densityFor}=Function(source+';return {makeEngine,joinCity,TILES,CITIES,TJ,densityFor}')()
assert.deepEqual([area.schema,area.id,area.bounds],[1,'jyv7-etela',[-600,600,1200,1200]])
const via=before.flatMap(p=>p.links.filter(l=>l.z===600))
for(const l of via) {
  const match=area.links.find(a=>a.id===l.id)
  assert.deepEqual([match.x,match.z],[l.x,l.z])
}
TILES[area.id]??={id:'jyv',name:'Rantaväylä',box:area.bounds,via:via.map(p=>p.id)}
const old = makeEngine(joinCity('jyv',before))
const city = joinCity('jyv',[...before,area])
const t = makeEngine(city)
const w = t.create().W
const copy = s=>JSON.parse(JSON.stringify(s.dump()))
assert.deepEqual(city.spawn,[376,319])
assert.deepEqual(city.origin,[434900,6902050])
assert.equal(city.crs,3067)
assert.deepEqual(city.landmarks.slice(0,old.city.landmarks.length),old.city.landmarks)
assert.deepEqual(city.bounds,[-600,0,1200,1200])
assert(w.free(...area.spawn,.6))
assert(fs.statSync(path.join(folder,'alue.json')).size<=512*1024)
for(const p of area.landmarks)assert(w.free(p.x,p.z,.6),p.name)
for(const [,x,z] of area.props)assert(x>=-600&&x<1200&&z>=600&&z<1200)
for(const l of area.links)assert(w.free(l.x,Math.min(l.z,1197),.6))
for(const [k,x,z] of area.t)assert(Number.isInteger(x)&&Number.isInteger(z)&&x>=-6000&&x<12000&&z>=6000&&z<12000,k)
function cuts(map) {
  const spans=[]
  function line(k,r){
    if(map===area)assert(r.every((v,i)=>Number.isInteger(v)&&v<=12000&&v>=(i%2?6000:-6000)))
    if(k==='x'){
      for(let i=0;i<r.length;i+=2)if(r[i+1]===6000)spans.push([k,r[i]])
      return
    }
    assert(r.length>=8&&r.length%2===0)
    assert.deepEqual(r.slice(0,2),r.slice(-2))
    for(let i=2;i<r.length;i+=2)if(r[i+1]===6000&&r[i-1]===6000)spans.push([k,Math.min(r[i-2],r[i]),Math.max(r[i-2],r[i])])
  }
  for(const p of map.b)for(const r of p)line('b',r)
  for(const [k,...p]of map.g)for(const r of p)line(k,r)
  for(const r of map.x)line('x',r)
  for(const p of map.rails.flat())if(p[1]===600)spans.push(['rail',p[0]])
  return spans
}
assert.deepEqual(cuts(area).sort(),before.flatMap(cuts).sort())
for(const m of [2048,4096]) {
  const d=densityFor(t,m)
  assert(d*t.N<=m&&d*t.H<=m&&d*t.N*d*t.H<=4500000)
}
const start=old.create()
start.pin='jyv-lansi/vesilinna'
start.seen.add('jyv/matkakeskus')
start.hits=11
const oldSave=copy(start)
assert(t.okSave(oldSave)&&!TJ.okSave(oldSave))
const restored=t.create(oldSave)
assert.equal(restored.target().id,start.pin)
assert(restored.seen.has('jyv/matkakeskus'))
assert.equal(restored.hits,start.hits)
assert.deepEqual(copy(restored).foeIds.slice(0,oldSave.foeIds.length),oldSave.foeIds)
console.log('OK',cuts(area).length,'rajakohdetta, vanha tallenne, aloitus ja maamerkit')

// Ennen integraatiota vain paikallinen testiprosessi säilyttää pitkän reitin
// vanhan tunnuksen sisärajalla. Rekisteröity ruutu käyttää pelin omaa kytkentää.
const Retki=require('../../retki.js')
const B=require('../../pyora/pyora.js')
const rooms=[require('../jyv3-ita/sisat.json')]
const roads=require('../tiet3/reitit.json')
const previous=Retki.prepare(old,old.create().W,rooms,roads,CITIES)
const link=old.city.links.find(l=>l.id==='jyv/rantavayla-etela')
const links=city.links.slice()
if (!CITIES.jyv.parts.includes(area.id)&&!links.some(l=>l.id===link.id)) {
  links.push(link)
  console.log('Erilliskoe säilytti vanhan matkalinkin sisärajalla')
}
const updated=Retki.prepare({...t,city:{...city,links}},w,rooms,roads,CITIES)
assert.equal(updated.rooms.length,30)
assert.deepEqual(updated.routes.map(r=>[r.id,r.x,r.z]),[['tre-jyv',269,600]])
for(const mode of [{auto:true,angle:-1.5},{riding:true},{}]){
  const s=old.create()
  s.explore()
  s.trip=Retki.state(old,s,previous,{trip:{...mode,id:'tre-jyv',d:55555,side:.15}},B)
  const save=copy(s)
  assert(t.okSave(save))
  const after=t.create(save)
  after.explore()
  after.trip=Retki.state(t,after,updated,save.retki,B)
  assert.equal(after.trip.road.id,'tre-jyv')
  assert.equal(after.trip.trip.d,55555)
  assert.deepEqual(after.trip.save().trip,save.retki.trip)
}
console.log('OK V1, 30 ovea, vanha matka autolla, pyörällä ja jalan')

const gate=area.links.find(l=>l.id==='jyv7-tre')
assert.deepEqual([gate.x,gate.z],[-517.5,1200])
assert.deepEqual(gate.entry,[-479.6,1190,-.588042])
const [ex,ez,ea]=gate.entry
assert(gate.z-ez>=6&&gate.z-ez<=25)
assert(Math.cos(ea)>0&&Math.sin(ea)<0)
assert(city.links.some(p=>p.id===area.id+'/'+gate.id))
assert.equal(via.length,4)
assert.equal(area.landmarks.length,5)

// Portin tulo ja lähtö, myös autoilijan poistuminen ja paluu autoon.
// Jätä tässä kaikki pelin perusvastustajat ja huoltokoneet paikoilleen.
function gateCheck(x,z,a) {
  const auto={v:1,city:'jyv',x,z,a,riding:true}
  const s=t.create({...oldSave,x,z})
  s.explore()
  s.car=Auto.create(s,'jyv',auto)
  assert.deepEqual(s.car.save(),auto)
  assert(s.car.toggle()&&!s.car.riding())
  assert(s.W.free(s.P.x,s.P.z,.32))
  assert(s.car.canEnter()&&s.car.toggle())
  assert.deepEqual(s.car.save(),auto)
  assert(t.okSave(copy(s)))
}
gateCheck(ex,ez,ea)
gateCheck(-514.5,1198,Math.atan2(2,-3))
console.log('OK jyv7-tre, kori, poistuminen, paluu ja tallennus')

// Ajokokeissa liikkujat sivuutetaan. Pelin auton kori, käännökset, kiihdytys,
// jarrutus ja kaikki pysyvät törmäysesteet jäävät käyttöön.
function carGame(save) {
  assert(t.okSave(save))
  const s=t.create(save)
  s.explore()
  s.foes.length=0
  s.robots.length=0
  s.priorDemo=save.kokeilu
  s.car=Auto.create(s,'jyv',save.kokeilu.auto)
  assert(s.car.riding())
  return s
}
function drive(name,route) {
  const [[x,z],[a,b]]=route
  const auto={v:1,city:'jyv',x,z,a:name==='Rantaväylä0'?ea:Math.atan2(b-z,a-x),riding:true}
  let s=carGame({...oldSave,x,z,kokeilu:{auto}})
  let length=0
  for(let i=1;i<route.length;i++) {
    const [u,v]=route[i]
    const p=s.P
    let count=250+Math.ceil(Math.hypot(p.x-u,p.z-v)*10)
    while(Math.hypot(p.x-u,p.z-v)>.35) {
      assert(count-- > 0,name+' tukos '+p.x+', '+p.z)
      const {x,z}=p
      const diff=Math.atan2(v-z,u-x)-s.car.pose().a
      const turn=Math.atan2(Math.sin(diff),Math.cos(diff))
      const gas=Math.abs(turn)>.4?0:Math.min(.52,Math.hypot(u-x,v-z)*.085)
      s.car.step(1/30,gas,Math.max(-1,Math.min(1,turn*5)))
      length+=Math.hypot(p.x-x,p.z-z)
    }
    if(i===Math.floor(route.length/2)){
      const snapshot=copy(s)
      s=carGame(snapshot)
      assert.deepEqual([s.P.x,s.P.z],[snapshot.x,snapshot.z])
      assert.equal(s.car.speed(),0)
    }
  }
  if(name==='Rantaväylä1')assert(Math.hypot(s.P.x-gate.x,s.P.z-gate.z)<4)
  console.log(name,length.toFixed(1),'m')
}

function walk(name,points) {
  const [x,z]=points[0]
  const game=t.create({...oldSave,x,z})
  game.explore()
  game.foes.length=0
  game.robots.length=0
  const P=game.P
  P.inv=1e6
  let len=0
  for(const [a,b] of points.concat(points.slice().reverse())) {
    let remaining=Math.ceil(Math.hypot(a-P.x,b-P.z)*20)+120
    while(Math.hypot(a-P.x,b-P.z)>.095) {
      assert(remaining-- > 0,name+' tukos '+P.x+','+P.z+' kohti '+a+','+b)
      const u=P.x,v=P.z
      game.step(1/60,{lx:2*(a-u),ly:2*(v-b)})
      game.ev.length=0
      len+=Math.hypot(P.x-u,P.z-v)
    }
  }
  console.log(name,len.toFixed(1),'m edestakaisin')
}
const walks={
  lounaispuisto:[[-506,866.5],[-480,839],[-454.1,811.6]],
  paakirjasto:[[-293.5,646.1],[-267,691]],
  'kilpisen-silta':[[154.7,591.7],[166.3,600],[225.8,657.4],[251,681.1]],
  'lutakon-satama':[[359.4,833.6],[402,838],[420.3,843.5],[523.3,927.1]],
  'kuokkalan-silta':[[710.9,987.8],[804,1072],[867.5,1140.4],[915.5,1197]]
}
for(const p of area.landmarks) {
  assert(walks[p.id].some(([x,z])=>x===p.x&&z===p.z))
  walk(p.name,walks[p.id])
}
for(const {id,x,z} of via)walk(id,[[x,z-3],[x,z],[x,z+3]])
// Reittipisteet on yksinkertaistettu kadun keskilinjasta. Saapuessa ajetaan
// entry-pisteestä vanhan alueen puolelle, lähtiessä toisella ajoradalla portille.
const paths={
  'Rantaväylä0':[[ex,ez],[-457.7,1175.4],[-247.2,1053],[-184.1,1017.3],[-147.1,993.7],[-99.7,961.2],[-47.1,920.8],[49,841],[226.2,668.2],[254.4,637.7],[292.2,600],[324.8,567]],
  'Rantaväylä1':[[302.2,567],[269,600],[213,656.8],[146.2,722.5],[89.4,773.3],[34.6,818.8],[20.4,829.4],[-210.3,1013.4],[-243,1035.4],[-283.2,1059.3],[-326.6,1082.9],[-467.6,1166.1],[-514.5,1198]],
  'Hannikaisenkatu0':[[-596,1148.7],[-594.8,1148],[-589.1,1147.2],[-563.8,1130.5],[-480.4,1080.5],[-343.3,1007.4],[-276.1,969.1],[-244.6,947.2],[-216.2,924.8],[-187.8,896.4],[-142.8,842],[-140.6,833.2]],
  'Hannikaisenkatu1':[[-140.6,833.2],[-148.9,836.7],[-176.1,866.2],[-224,915.7],[-252.3,938.3],[-273.6,954],[-295.8,968.3],[-347.1,998.5],[-449.2,1052.9],[-516.7,1092.1],[-558,1118.1],[-580.3,1131.2],[-594,1138.6],[-596,1139.1]],
  'Hannikaisenkatu2':[[108.1,567],[-8.2,689.3],[-76.1,759.3],[-110.2,797.2],[-140.6,833.2]],
  'Vapaudenkatu0':[[-596,1059.5],[-546.1,1015],[-498.9,969.2],[-399.1,864.6],[-359.9,825],[-352.5,816.3],[-242.7,701.9],[-227.1,686.9],[-110.4,567]],
  'Schaumanin puistotie0':[[720.3,567],[706.3,623.7],[691.1,690],[685.7,707.4],[679,722.2]],
  'Schaumanin puistotie1':[[564.6,870.4],[571.4,863.6],[624.7,797.1],[637,778.5],[642.1,767.9]],
  'Schaumanin puistotie2':[[632.5,762.3],[632.4,767.6],[629.3,774],[617.7,791.8],[583.3,833.2]],
  'Satamakatu0':[[591.6,886.6],[693,971.6],[710.9,987.8]],
  'Satamakatu1':[[356.2,696.8],[312.5,670.7],[277.3,641.5],[268.4,638.2],[249.9,619.7]],
  'Satamakatu2':[[243.4,626.2],[270.4,655.1],[281.2,663.4],[344.1,701.2]],
  'Siltakatu0':[[710.9,987.8],[803.6,1071.3],[867.5,1140.4],[915.5,1197]]
}
for(const [k,r]of Object.entries(paths))drive(k,r)
