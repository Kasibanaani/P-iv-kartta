// node laituri11/maailma/hki3-lansi/kulku.cjs [polku/laituri11]
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const here = __dirname;
const root = path.resolve(process.argv[2] || path.join(here, '../..'));
const load = id => require(path.join(root, 'maailma', id, 'alue.json'));
const area = require(path.join(here, 'alue.json'));
const rooms = require(path.join(here, 'sisat.json'));
const old = load('hki-arkadia');
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = source.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {CITIES,TILES,joinCity,makeEngine} = new Function(code+';return {CITIES,TILES,joinCity,makeEngine}')();
// Pohjan 5655e0ed testissä vain muistissa. Pelin tiedostoihin ei kirjoiteta.
TILES[area.id] ??= {id:'hki', box:[-1500,0,-1000,500], via:['arkadiankatu-lansi','hietaniemenkatu-lansi']};
const parts = CITIES.hki.parts.filter(id => id !== area.id).map(load);
const city = joinCity('hki', [...parts,area]);
const engine = makeEngine(city), state = engine.create(), world = state.W;
const {hypot,round,max,min} = Math;
const dist = (a,b) => hypot(a[0]-b[0],a[1]-b[1]);
function checkMap() {
  assert.equal(area.id,'hki3-lansi');
  assert.equal(area.schema,1);
  assert.equal(area.crs,3879);
  assert.deepEqual(area.origin,[25496520,6673390]);
  assert.deepEqual(area.bounds,[-1500,0,-1000,500]);
  assert.equal(area.licenseUrl,old.licenseUrl);
  assert(fs.statSync(path.join(here,'alue.json')).size <= 512*1024);
  assert(world.free(...area.spawn,.55));
  assert.deepEqual(city.spawn,load('hki-asema').spawn);
  function seam(map,k) {
    const points = new Set();
    const lines = k==='x' ? map.x : map[k].flatMap(r => k==='g' ? r.slice(1) : r);
    for (const line of lines) {
      assert(line.every(Number.isInteger) && line.length%2===0);
      if (k!=='x') {
        assert(line.length>=8);
        assert.deepEqual(line.slice(0,2),line.slice(-2));
      }
      for (let i=0; i<line.length; i+=2) {
        const x=line[i], z=line[i+1];
        if (map===area) assert(x>=-15000 && x<=-10000 && z>=0 && z<=5000);
        if (x===-10000) points.add(z);
      }
    }
    return points;
  }
  for (const k of ['b','g','x']) assert.deepEqual(seam(area,k),seam(old,k),k);
  for (const [,x,z] of area.t)
    assert(Number.isInteger(x) && Number.isInteger(z) && x>=-15000 && x< -10000 && z>=0 && z<5000);
  for (const m of area.landmarks) assert(world.free(m.x,m.z,.5),m.name);
  assert(area.landmarks.length>=3 && area.links.length>=4);
}
function restore(s) {
  const save=JSON.parse(JSON.stringify(s.dump()));
  assert(engine.okSave(save));
  const loaded=engine.create(save);
  assert.deepEqual([loaded.P.x,loaded.P.z],[s.P.x,s.P.z]);
  assert.equal(loaded.pin,s.pin);
  assert.deepEqual([...loaded.seen],[...s.seen]);
  assert.deepEqual(loaded.dump().foeIds,save.foeIds);
  return loaded;
}
function cross(id,z) {
  for (const part of [old,area]) {
    const a=part.links.find(p=>p.id===id);
    assert.deepEqual([a.x,a.z],[-1000,z]);
  }
  let s=engine.create();
  Object.assign(s.P,{x:-998,z});
  s.pin=area.id+'/kentta';
  s.seen.add('hki-lansi/narinkka');
  for (const dir of [-1,1]) {
    s.P.inv=10;
    for (let i=0;i<68;i++) s.step(1/60,{lx:dir,ly:0});
    assert(dir*(s.P.x+1000)>1.4 && Math.abs(s.P.z-z)<.1,id);
    s=restore(s);
  }
  console.log('OK',id,'edestakaisin ja molemmat palautukset');
}
// Pitkät kulkukokeet eristävät kiinteät esteet liikkuvista vastustajista.
const reached = new Set();
function walk(name,points) {
  const p=state.P;
  [p.x,p.z]=points[0];
  let length=0;
  for (const [x,z] of [...points.slice(1),...points.slice(0,-1).reverse()]) {
    const d=()=>hypot(x-p.x,z-p.z);
    const cap=Math.ceil((d()+1)*60/4.3);
    for (let i=0;i<cap && d()>.085;i++) {
      const a=p.x,b=p.z,r=d();
      state.step(1/60,{lx:(x-a)/r,ly:(b-z)/r});
      length+=hypot(p.x-a,p.z-b);
    }
    assert(d()<.09,name+' · este matkalla '+[x,z]+' kohdassa '+[p.x,p.z]);
    for (const m of [...area.landmarks,...area.links])
      if (hypot(m.x-p.x,m.z-p.z)<3.1) reached.add(m.id);
  }
  console.log('OK',name,round(length),'m edestakaisin');
}
checkMap();
cross('arkadiankatu-lansi',197.6);
cross('hietaniemenkatu-lansi',334.6);
state.foes.length=state.robots.length=0;
walk('Arkadiankatu – kenttä – Hietakannas',[[-998,197.6],[-1000,197.6],[-1102,214],[-1107.5,213.8],[-1127,216],[-1139.1,170.3],[-1151,129],[-1160,111],[-1164,92],[-1161,63],[-1155,53],[-1130,33],[-1128,32.2],[-1083.1,3]]);
walk('Hietaniemenkatu – Väinämöisenpuistikko',[[-998,334.6],[-1000,334.6],[-1018,324],[-1021,322],[-1023,320],[-1035,245],[-1036,243],[-1037,242],[-1045,242],[-1045.6,243.1],[-1037,241],[-1036,240],[-1038,218],[-1040,209],[-1042,207],[-1054,206],[-1103,214],[-1107.5,213.8]]);
walk('Hietaniemenkatu länteen',[[-998,334.6],[-1000,334.6],[-1018,324],[-1157,239],[-1160,227],[-1162,225],[-1170,226],[-1171,227],[-1175,227],[-1313,144],[-1315.4,142.3],[-1406,88],[-1414,98],[-1417,101],[-1497,51]]);
assert.equal(reached.size,area.links.length+area.landmarks.length);

// Varmista ulko-ovet kaupungin yhtenäisessä vapaassa tilassa, Narinkalta
// alkavalla metrin verkolla. Tarkista myös siirtymän puoliväli.
function streets() {
  const key=(x,z)=>round(z)*1000+round(x)+1000;
  const seen=new Set([key(...load('hki-lansi').spawn)]);
  for (const i of seen) {
    const x=i%1000-1000,z=Math.floor(i/1000);
    for (const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      const u=x+a,v=z+b,j=key(u,v);
      if (u< -998 || u> -2 || v<2 || v>498 || seen.has(j)) continue;
      if (world.free(u,v,.48) && !world.touch(x+a*.5,z+b*.5,.43)) seen.add(j);
    }
  }
  const doors=[];
  for (const r of rooms.rooms) {
    const [x,z]=r.door;
    assert(x>=-1000 && x<0 && z>=0 && z<500 && world.free(x,z,.66),r.id);
    assert(seen.has(key(x,z)),r.id);
    assert(doors.every(p=>dist(p,r.door)>50),r.id);
    doors.push(r.door);
    for (let i=0;i<=5;i++)
      assert(world.free(x+(round(x)-x)*i/5,z+(round(z)-z)*i/5,.36),r.id);
    const outside=engine.create();
    Object.assign(outside.P,{x,z});
    outside.pin=area.id+'/kentta';
    restore(outside);
  }
  assert.equal(doors.filter(([x])=>x< -500).length,15);
  console.log('OK Narinkalta 30 ovelle ja ulkopelin tallenteen palautus jokaisella ovella');
}

// Sisätilojen erillinen geometriakoe sopimuksen mukaan. Ei oleta yhteisen
// käyttöliittymän tai tulevan sisätallenteen kenttien nimiä.
const solid=new Set('table chair sofa bed shelf counter desk cabinet crate plant sink stove lamp'.split(' '));
const flat=new Set('rug mat paper book cup poster window'.split(' '));
function inspect(r) {
  const [w,h]=r.size;
  assert(w>0 && w<=40 && h>0 && h<=40 && r.name && r.id);
  assert(['wood','tile','concrete','carpet'].includes(r.floor));
  const boxes=[];
  for (const wall of r.walls) {
    const [x,z,u,v]=wall;
    assert(wall.length===4 && wall.every(Number.isFinite));
    assert((x===u)!==(z===v));
    assert(x>=0 && z>=0 && u<=w && v<=h && x<=u && z<=v);
    boxes.push([x-.08,z-.08,u+.08,v+.08]);
  }
  for (const [kind,x,z,a,b,color] of r.items) {
    assert(solid.has(kind)||flat.has(kind),kind);
    assert(/^#[0-9a-f]{6}$/.test(color));
    assert(a>0 && b>0 && x>=a/2 && z>=b/2 && x+a/2<=w && z+b/2<=h,r.id);
    if (solid.has(kind)) boxes.push([x-a/2,z-b/2,x+a/2,z+b/2]);
  }
  function free(x,z,radius=.32) {
    if (min(x,z,w-x,h-z)<radius) return false;
    for (const [l,t,a,b] of boxes) {
      const dx=max(0,l-x,x-a), dz=max(0,t-z,z-b);
      if (dx*dx+dz*dz<radius*radius) return false;
    }
    return true;
  }
  const [sx,sz]=r.entry;
  assert(free(sx,sz,.55),r.id);
  const n=256, start=n*128+128, pos=i=>[sx+(i%n-128)/5,sz+(Math.floor(i/n)-128)/5];
  const back=new Map([[start,null]]);
  let end=start;
  for (const i of back.keys()) {
    const [x,z]=pos(i);
    for (const j of [i-1,i+1,i-n,i+n]) {
      if (back.has(j)) continue;
      const [u,v]=pos(j);
      if (!free(u,v,.34) || !free((x+u)/2,(z+v)/2,.34)) continue;
      back.set(j,i);
      end=j;
    }
  }
  // Jokaisesta väljästä lattiapisteestä on päästävä lähtöpisteeseen.
  for (let i=0;i<n*n;i++) {
    const [x,z]=pos(i);
    if (free(x,z,.54)) assert(back.has(i),r.id+' · umpiosa '+[x,z]);
  }
  assert(back.size>600);
  const itinerary=[];
  for (let i=end;i!==null;i=back.get(i)) itinerary.push(pos(i));
  const snapshot=JSON.parse(JSON.stringify({room:r.id,inside:itinerary[0],door:r.door}));
  assert.deepEqual(snapshot.inside,pos(end));
  assert.deepEqual(rooms.rooms.find(t=>t.id===snapshot.room).door,snapshot.door);
  for (const p of [...itinerary].reverse().concat(itinerary)) assert(free(...p));
  assert(dist(itinerary.at(-1),r.entry)<.001);
  return back.size;
}
assert.equal(rooms.id,area.id);
assert.equal(rooms.city,'hki');
assert.equal(rooms.schema,1);
assert.equal(rooms.rooms.length,30);
for (const key of ['id','name','walls'])
  assert.equal(new Set(rooms.rooms.map(r=>JSON.stringify(r[key]))).size,30,key);
streets();
const points=rooms.rooms.reduce((sum,r)=>sum+inspect(r),0);
console.log('OK 30 erilaista sisätilaa · 0,2 m verkko,',points,'saavutettua pistettä');
