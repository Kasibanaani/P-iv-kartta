// node laituri11/maailma/tre-ita/kulku.cjs
// Aito liike ja törmäykset, reittikokeissa ei liikkuvia vastuksia.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const src = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
const body = src.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {makeEngine, joinCity, CITIES} = new Function(body + ';return {makeEngine,joinCity,CITIES}')();
const west = require('../tre/alue.json');
const east = require('./alue.json');
const seam = {id:'itsenaisyys-ita',name:'Itsenäisyydenkatu itään',x:600,z:245.3};
assert.equal(east.id,'tre-ita');
assert.equal(east.schema,1);
assert.equal(east.crs,3067);
assert.deepEqual(east.origin,[328000,6822850]);
assert.deepEqual(east.bounds,[600,0,1200,600]);
assert.equal(east.licenseUrl,'https://creativecommons.org/licenses/by/4.0/');
assert.match(east.credit,/Tampereen kaupunki/);
assert(fs.statSync(path.join(__dirname,'alue.json')).size <= 512*1024);
for (const p of [west,east]) assert.deepEqual(p.links.find(q=>q.id===seam.id),seam);
assert(east.landmarks.length>=3 && east.links.length>=3);
function inBounds(x,z) {
  assert(x>=600 && x<1200 && z>=0 && z<600);
}
function coords(r) {
  assert(r.length>=4 && r.length%2===0);
  r.forEach((v,i)=>assert(Number.isInteger(v) && (i%2 ? v>=0 && v<=6000 : v>=6000 && v<=12000)));
}
for (const p of [...east.b,...east.g.map(a=>a.slice(1))]) {
  assert(p.length);
  for (const r of p) {
    coords(r);
    assert(r.length>=8);
    assert.deepEqual(r.slice(0,2),r.slice(-2));
  }
}
for (const [m] of east.g) assert(Number.isInteger(m) && m>=1 && m<=8);
for (const [k,x,z] of east.t) {
  assert(k && Number.isInteger(x) && Number.isInteger(z));
  inBounds(x/10,z/10);
}
for (const [k,x,z,a] of east.props) { assert(k && Number.isFinite(a)); inBounds(x,z); }
for (const r of east.rails) for (const [x,z] of r) assert(x>=600 && x<=1200 && z>=0 && z<=600);
for (const r of east.x) coords(r);
inBounds(...east.spawn);
for (const p of east.landmarks) inBounds(p.x,p.z);
for (const {x,z} of east.links) {
  assert(x>=600 && x<=1200 && z>=0 && z<=600);
  assert(x===600 || x===1200 || z===0 || z===600);
}
function edges(p) {
  const list=[];
  for (const [m,...rings] of [...p.b.map(b=>['b',...b]),...p.g]) {
    for (const r of rings) for (let j=0;j<r.length-2;j+=2) {
      if (r[j]===6000 && r[j+2]===6000)
        list.push([m,Math.min(r[j+1],r[j+3]),Math.max(r[j+1],r[j+3])]);
    }
  }
  return list.sort();
}
function ends(lines) {
  return lines.flatMap(line=>[line[0],line.at(-1)]).filter(([x])=>x===600).sort();
}
assert.deepEqual(edges(west),edges(east));
assert.deepEqual(ends(west.rails),ends(east.rails));
for (const p of [west,east]) for (const r of p.x) assert(!r.some((v,i)=>!(i%2)&&v===6000));

// Pohjan b5b07e56 valikko tuntee vasta aseman. Kokoa siinä testin
// muistissa samat taulukot kuin joinCity ilman muutoksia pelitiedostoihin.
function assemble(parts) {
  const city = {...CITIES.tre,id:'tre',parts,spawn:west.spawn,
    bounds:parts.length===1?west.bounds:[0,0,1200,600]};
  for (const k of ['b','g','t','x','rails','props']) city[k]=parts.flatMap(p=>p[k]);
  for (const k of ['landmarks','links'])
    city[k]=parts.flatMap(p=>p[k].map(q=>({...q,id:p.id+'/'+q.id})));
  return city;
}
const integrated=CITIES.tre.parts.includes(east.id);
const old = makeEngine(assemble([west]));
const city = integrated ? joinCity('tre',[west,east]) : assemble([west,east]);
console.log('Tampere ·',integrated?'joinCity':'erillinen koekokoaja',city.bounds);
assert.deepEqual(city.spawn,west.spawn);
assert.equal(new Set([...city.landmarks,...city.links].map(p=>p.id)).size,city.landmarks.length+city.links.length);
const T = makeEngine(city);
assert.equal(T.N,1200);
assert.equal(T.H,600);
const original=old.create();
original.pin='tre/'+west.landmarks[0].id;
original.seen.add(original.pin);
const save=original.dump();
assert(old.okSave(save) && T.okSave(save));
const restored=T.create(save);
assert.equal(restored.pin,original.pin);
assert(restored.seen.has(original.pin));
const ids=new Set(restored.dump().foeIds);
assert(save.foeIds.every(id=>ids.has(id)));
assert(restored.W.free(...east.spawn,.65));
for (const q of city.landmarks) assert(restored.W.free(q.x,q.z,.45),q.name);
// Kummankin Ilmarinkadun haaran, muiden katujen sekä kävely- ja
// pyöräväylien vapaat kohdat vanhan ja uuden alueen rajalla.
const streets=[15.1,24.6,95.1,245.3,364.1,468.1];
const footways=[30.6,87.26,89.41,102.65,237.17,240.2,263.09,370.75,390.13,567.98];
for (const z of [...streets,...footways]) {
  const radius=streets.includes(z)?5:1.5;
  for(let x=600-radius;x<=600+radius;x+=.25) assert(restored.W.free(x,z,.43),[x,z].join(','));
}
const start=west.spawn;
const approach=[[235,252],[235,237],[348,240.3],[421,241.8],[487,242.4],[600,245.3]];
const corner=[616.5,250.6], avenue=[623.4,251.1];
const north=[...approach,corner,avenue,[633,247.7],[698,248.3]];
const south=[...approach,corner,[614,332.4]];
const square=[...north,[722,250.4],[773,250.1],[795,250.6],[861,253.6],[908,251.7],[965,253]];
const kaleva=[...square,[1005,253]];
const tests={
  'Tammelan stadion':[...north,[698.8,173],[841,176.4],[922,178],[922,174.3]],
  'Sammonaukio':[...square,[965,261]],
  'Ilvespuisto':[...kaleva,[1005,167.5],[1048,168.5],[1065,156],[1082,137],[1090,137.4]],
  'Kalevan puistotie':[...kaleva,[1006,211.5],[1004.6,179.5],[1009.1,35.1],[1010,2]],
  'Teiskontie':[...kaleva,[1073.6,239.9],[1140.7,203.4],[1198,183]],
  'Sammonkatu':[...kaleva,[1005,270],[1040,270],[1066.2,268.7],[1077.2,273.6],[1090.7,288],[1102.8,304],[1129.6,323.6],[1198,349.1]],
  'Tampere-talo ja Yliopistonkatu':[...south,[607.5,544],[652,560],[607.5,544],[606.2,598]],
  'Sorsapuisto':[...south,[641,331.5],[669,332],[696,334],east.spawn,[749,400],[784,382],[822,407.4]],
  'Viinikankatu':[...south,[641,331.5],[669,332],[696,334],[841.1,339.9],[846,352],[937.4,431.9],[963.3,454],[974.3,464],[922.4,512.1],[894.9,539.2],[876.8,558.4],[855,587.7],[847,598]],
};
const remaining=new Set([...east.links,...east.landmarks]);
let total=0;
const failed=[];
for (const [name,route] of Object.entries(tests)) {
  let s=T.create(save);
  s.foes=[]; s.robots=[];
  const target=city.landmarks.find(p=>p.name===name);
  if (target) s.pin=target.id;
  let metres=0;
  try {
    for (const [x,z] of [...route,...route.slice(0,-1).reverse(),start]) {
      for (let tick=0;tick<10000;tick++) {
        const dx=x-s.P.x,dz=z-s.P.z,d=Math.hypot(dx,dz);
        if (d<.08) break;
        const before={x:s.P.x,z:s.P.z};
        s.step(1/60,{lx:dx/d,ly:-dz/d});
        const step=T.DIST(before,s.P);
        assert(Math.abs(step-4.3/60)<.001,name+' · este '+s.P.x+', '+s.P.z+' matkalla '+[x,z]);
        metres+=step;
        for (const q of remaining) if (T.DIST(q,s.P)<3) remaining.delete(q);
      }
      assert(Math.hypot(s.P.x-x,s.P.z-z)<.08,name);
      if (x===600 || (x===route.at(-1)[0] && z===route.at(-1)[1]) || x===start[0]) {
        const saved=JSON.parse(JSON.stringify(s.dump()));
        assert(T.okSave(saved));
        const back=T.create(saved);
        assert(T.DIST(back.P,s.P)<.001);
        assert.equal(back.pin,s.pin);
        assert.deepEqual([...back.seen],[...s.seen]);
        s=back; s.foes=[]; s.robots=[];
      }
    }
    console.log('OK',name,metres.toFixed(2),'m');
    total+=metres;
  } catch (e) { failed.push(e.message); }
}
assert.deepEqual(failed,[]);
assert.deepEqual([...remaining].map(q=>q.name),[]);
console.log('OK · asema, sauma, itäalue ja paluu',total.toFixed(2),'m');
