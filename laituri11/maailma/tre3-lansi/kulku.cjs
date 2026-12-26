// node laituri11/maailma/tre3-lansi/kulku.cjs
// Pelin aito ulkoliike. Sisätilojen sopimuksen erillinen geometria- ja paluukoe.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const body=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8')
  .match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {makeEngine,joinCity,TILES}=new Function(body+';return {makeEngine,joinCity,TILES}')();
const core=require('../tre/alue.json'),east=require('../tre-ita/alue.json'),rooms=require('./sisat.json');
const initial=joinCity('tre',[core,east]);
const old=makeEngine(initial);
const state=old.create();
const solid=new Set('table chair sofa bed shelf counter desk cabinet crate plant sink stove lamp'.split(' '));
const soft=new Set('rug mat paper book cup poster window'.split(' '));
const paths=new Map();
function inside(r){
  const [w,h]=r.size;
  assert(w>0&&h>0&&w<=40&&h<=40&&['wood','tile','concrete','carpet'].includes(r.floor));
  const boxes=[];
  for(const [x,z,u,v] of r.walls){
    assert(x>=0&&x<=w&&u>=0&&u<=w&&z>=0&&z<=h&&v>=0&&v<=h);
    assert((x===u)!==(z===v));
    boxes.push([Math.min(x,u)-.08,Math.min(z,v)-.08,Math.max(x,u)+.08,Math.max(z,v)+.08]);
  }
  for(const [k,x,z,a,b,color] of r.items){
    assert((solid.has(k)||soft.has(k))&&/^#[a-f0-9]{6}$/.test(color));
    assert(a>0&&b>0&&x>=a/2&&x<=w-a/2&&z>=b/2&&z<=h-b/2,r.id+' '+k);
    if(solid.has(k)){
      const obstacle=[x-a/2,z-b/2,x+a/2,z+b/2];
      for(const [l,t,u,v] of boxes)assert(u<=obstacle[0]||v<=obstacle[1]||l>=obstacle[2]||t>=obstacle[3],r.id+' päällekkäisyys '+k);
      boxes.push(obstacle);
    }
  }
  function free(x,z,rad=.36){
    return x>=rad&&z>=rad&&x<=w-rad&&z<=h-rad&&boxes.every(([l,t,u,v])=>
      Math.max(0,l-x,x-u)**2+Math.max(0,t-z,z-v)**2>=rad*rad);
  }
  assert(free(...r.entry,.6),r.id+' sisäänkäynti');
  const stride=w*4,area=stride*h*4,from=new Int32Array(area).fill(-1);
  const xy=i=>[(i%stride)/4,Math.floor(i/stride)/4];
  const start=4*r.entry[0]+4*r.entry[1]*stride;
  const q=[start];
  from[start]=start;
  let far=start;
  for(let j=0;j<q.length;j++){
    const i=q[j],[x,z]=xy(i);
    if(Math.hypot(x-r.entry[0],z-r.entry[1])>Math.hypot(xy(far)[0]-r.entry[0],xy(far)[1]-r.entry[1]))far=i;
    for(const t of [i+1,i-1,i+stride,i-stride]){
      if(from[t]!==-1)continue;
      const [u,v]=xy(t);
      if(!free(u,v)||!free((x+u)/2,(z+v)/2))continue;
      from[t]=i;q.push(t);
    }
  }
  // Jokainen väliseinien jakama käveltävä osa pitää saavuttaa.
  for(let i=0;i<area;i++) if(from[i]===-1&&free(...xy(i),.67))assert.fail(r.id+' irrallinen tila '+xy(i));
  const route=[];
  for(let i=far;i!==start;i=from[i])route.push(xy(i));
  assert(route.length>32);
  paths.set(rooms.id+'/'+r.id,route);
  const out=old.create({...state.dump(),x:r.door[0],z:r.door[1]});
  assert.deepEqual([out.P.x,out.P.z],r.door);
  // V1-tallenne ja kokeen oma vierailutila pidetään erillään.
  const visit={outside:out.dump(),room:r.id,position:r.entry};
  for(const point of [...route].reverse()){assert(free(...point));visit.position=point}
  const back=JSON.parse(JSON.stringify(visit));
  assert.equal(back.room,r.id);
  assert.deepEqual(back.position,xy(far));
  for(const point of [...route,r.entry]){assert(free(...point));back.position=point}
  assert.deepEqual(back.position,r.entry);
  assert(old.okSave(back.outside));
  const restored=old.create(back.outside);
  assert.deepEqual([restored.P.x,restored.P.z],r.door);
  return route.length/2;
}
assert.equal(rooms.schema,1);
assert.equal(rooms.city,'tre');
assert.equal(rooms.id,'tre3-lansi');
assert.equal(rooms.rooms.length,30);
for(const k of ['id','name','door','items'])assert.equal(new Set(rooms.rooms.map(r=>JSON.stringify(r[k]))).size,30);
let indoors=0;
for(const r of rooms.rooms){
  assert(state.W.free(...r.door,.62),r.id);
  indoors+=inside(r);
}
console.log('OK · 30 sisätilan geometria ja paluu, yhteensä',indoors,'m');
// Levitä metrin ruudukolla vapaa kulku aseman aloituspisteestä oville.
// Pidä akselisuuntaisten askelten päissä reilusti pelihahmon sädettä enemmän tilaa.
function doorPaths(){
  const {N,H}=old,prev=new Uint8Array(N*H),queue=new Int32Array(N*H);
  const index=(x,z)=>Math.floor(z)*N+Math.floor(x);
  const start=index(...core.spawn);
  queue[0]=start;prev[start]=1;
  let n=1;
  for(let j=0;j<n;j++){
    const i=queue[j];
    for(const t of [i+1,i-1,i-N,i+N]){
      if(prev[t]!==0)continue;
      const x=t%N+.5,z=Math.floor(t/N)+.5;
      prev[t]=2;
      if(x<2||x>N-2||z<2||z>H-2||!state.W.free(x,z,.61))continue;
      prev[t]=1;queue[n++]=t;
    }
  }
  for(const r of rooms.rooms){
    const [x,z]=r.door;
    assert.equal(prev[index(x,z)],1,r.id+' ovelle ei pääse');
    assert(state.W.free((x+Math.floor(x)+.5)/2,(z+Math.floor(z)+.5)/2,.4));
  }
  console.log('OK · aseman aloituspisteestä kaikkien ovien kohdalle ruudukolla');
}
doorPaths();
const west=require('./alue.json');
for(const key of ['alue','sisat'])assert(fs.statSync(path.join(__dirname,key+'.json')).size<=524288);
assert.deepEqual(west.bounds,[-600,0,0,600]);
assert.deepEqual(west.origin,[328000,6822850]);
assert.equal(west.crs,3067);
assert.equal(west.schema,1);
assert.equal(west.id,rooms.id);
assert.equal(west.licenseUrl,'https://creativecommons.org/licenses/by/4.0/');
const via='hameenkatu-lansi';
assert.deepEqual(west.links.find(p=>p.id===via),core.links.find(p=>p.id===via));
function edges(data){
  const list=[];
  for(const [m,...rings] of [...data.b.map(b=>['b',...b]),...data.g]){
    for(const r of rings){
      assert.deepEqual(r.slice(0,2),r.slice(-2));
      if(data===west)assert(r.length>=8&&r.length%2===0&&r.every((v,i)=>Number.isInteger(v)&&(i%2?v>=0&&v<=6000:v>=-6000&&v<=0)));
      for(let i=0;i<r.length-2;i+=2)if(r[i]===0&&r[i+2]===0)
        list.push([m,Math.min(r[i+1],r[i+3]),Math.max(r[i+1],r[i+3])]);
    }
  }
  return list.sort();
}
assert.deepEqual(edges(core),edges(west));
assert.deepEqual(west.rails.map(r=>r.at(-1)),core.rails.filter(r=>!r[0][0]).map(r=>r[0]));
for(const [k,x,z] of west.t)assert(k&&Number.isInteger(x)&&Number.isInteger(z)&&x>=-6000&&x<0&&z>=0&&z<6000);
for(const [k,x,z,a] of west.props)assert(k&&Number.isFinite(a)&&x>=-600&&x<0&&z>=0&&z<600);
for(const r of west.x)assert(r.length>=4&&r.length%2===0&&r.every((v,i)=>Number.isInteger(v)&&(i%2?v>=0&&v<=6000:v>=-6000&&v<0)));
// Vain muistiin ladatun koekokoajan rekisteri, kunnes integraatio on tehty.
if(!TILES[west.id]) TILES[west.id]={id:'tre',box:west.bounds,via:[via],name:'Keskustori'};
const city=joinCity('tre',[core,east,west]);
const T=makeEngine(city);
assert.deepEqual(city.bounds,[-600,0,1200,600]);
assert.deepEqual(city.spawn,core.spawn);
const original=state.dump();
assert(T.okSave(original));
const ready=T.create(original),ids=new Set(ready.dump().foeIds);
assert(original.foeIds.every(id=>ids.has(id)));
assert(ready.W.free(...west.spawn,.65));
for(const p of city.landmarks) assert(ready.W.free(p.x,p.z,.45),p.name);
for(const r of rooms.rooms) assert(ready.W.free(...r.door,.62),r.id);
// Yhteisessä pohjassa toista jokainen kävely varsinaisella sisämoottorilla.
if(fs.existsSync(path.join(__dirname,'../../retki.js'))){
  const api=require('../../retki.js');
  const data=api.prepare(T,ready.W,[rooms],null,{});
  assert.equal(data.rooms.length,30);
  for(const r of data.rooms){
    let s=T.create();
    Object.assign(s.P,{x:r.x,z:r.z});
    s.trip=api.state(T,s,data);
    assert.equal(s.trip.nearby()?.o.id,r.id);
    s.trip.enter(r);
    const route=paths.get(r.id);
    function go([x,z]){
      // 0,25 metrin välietappi, 5 askelta nopeudella 3,25 m/s.
      const p=s.trip.person,dx=x-p.x,dz=z-p.z;
      for(let i=0;i<5;i++)s.step(1/65,{lx:4*dx,ly:-4*dz});
      assert(Math.hypot(x-p.x,z-p.z)<.001,r.id+' '+[x,z]);
    }
    for(const p of [...route].reverse())go(p);
    const dump=JSON.parse(JSON.stringify(s.dump()));
    assert(T.okSave(dump));
    assert.equal(dump.retki.inside.id,r.id);
    s=T.create(dump);
    s.trip=api.state(T,s,data,dump.retki);
    const q=s.trip.person;
    assert(Math.hypot(q.x-route[0][0],q.z-route[0][1])<.001);
    for(const p of [...route.slice(1),r.entry])go(p);
    assert.equal(s.trip.nearby()?.kind,'out');
    s.trip.leave();
    assert.deepEqual([s.P.x,s.P.z],r.door);
    assert(s.trip.found.has(r.id)&&!s.dump().retki.inside);
  }
  console.log('OK · 30 ovea ja sisäkävelyä, sijainnin lataus ja paluu retki.js:llä');
}
const seam=[0,297.5],bridge=[-240,321];
const street=[[198,278],[185,278.7],[101.5,287.3],seam,[-67.2,303.3],[-135,310.4]];
const crossing=[...street,[-205.5,317.7],bridge,[-354,332.5]];
const plaza=[...crossing,[-405,337.6]];
const walks={
  'Hämeenkatu':[...plaza,[-598,356.9]],
  'Keskustori ja Raatihuone':[...plaza,west.spawn,[-446,307]],
  'Tampereen Teatteri':[...crossing,[-354,311],[-342,290]],
  'Koskipuisto':[...street,[-139.2,280],[-142.5,240],[-144,209],[-151,207]],
  'Puutarhakatu':[...plaza,[-443,340],[-449,260.7],[-450.4,239.2],[-460,150],[-598,167.5]],
  'Satakunnankatu':[...plaza,[-443,340],[-449,260.7],[-450.4,239.2],[-472.3,10],[-474,3],[-560.4,11.3],[-598,18]],
  'Hallituskatu':[...plaza,[-366,334],[-368,373],[-372,387],[-386,392],[-385,421],[-382.6,451.4],[-433.5,457.8],[-598,477.1]],
  'Laukontori':[...plaza,[-366,334],[-368,373],[-372,387],[-386,392],[-385,421],[-382.6,451.4],[-433.5,457.8],[-421.9,558.7],[-418,592],[-403.3,597.8]],
  'Kehräsaaren silta':[...street,[-146,321],[-151.2,345.9],[-88,418],[-92,421.2],[-111,430],[-139,431],[-150,432],[-157,451],[-165,494],[-168.6,529.6],[-196.6,532.2],[-219.5,534.7],[-231.5,545.3],[-241.6,550.3]],
  'Rongankadun ylitys':[...street,[-139,280],[-142,234],[-144,191],[-100,187],[-78,185],[-83,100],[-102,78],[-135.9,59.5],[-160.2,40.5],[-193.8,5.4],[-201.6,11.1],[-219.6,18.2],[-234.9,19.6],[-247.1,23],[-282.8,40.6],[-300.7,48.9],[-325.3,60.6]],
};
const remaining=new Set([...west.landmarks,...west.links]);
let metres=0;
const errors=[];
for(const [name,route] of Object.entries(walks)){
  let s=T.create(original);
  s.foes=[];s.robots=[];
  try{
    let distance=0;
    for(const p of [...route,...route.slice(0,-1).reverse(),core.spawn]){
      const [x,z]=p;
      for(let j=0;j<9000;j++){
        const dx=x-s.P.x,dz=z-s.P.z,dist=Math.hypot(dx,dz);
        if(dist<.08)break;
        const before={x:s.P.x,z:s.P.z};
        s.step(1/60,{lx:dx/dist,ly:-dz/dist});
        const step=T.DIST(before,s.P);
        assert(Math.abs(step-4.3/60)<.001,name+' · este '+[s.P.x.toFixed(2),s.P.z.toFixed(2)]+' → '+p);
        distance+=step;
        for(const q of remaining)if(T.DIST(q,s.P)<3)remaining.delete(q);
      }
      assert(Math.hypot(s.P.x-x,s.P.z-z)<.08,name);
      if(p===seam||p===route.at(-1)||p===core.spawn){
        const snap=JSON.parse(JSON.stringify(s.dump()));
        assert(T.okSave(snap));
        const next=T.create(snap);
        assert(T.DIST(next.P,s.P)<.001);
        s=next;s.foes=[];s.robots=[];
      }
    }
    console.log('OK',name,distance.toFixed(2),'m');
    metres+=distance;
  }catch(e){errors.push(e.message)}
}
if(errors.length)throw Error(errors.join('\n'));
assert.deepEqual([...remaining].map(p=>p.name),[]);
console.log('OK · länsialue ja paluu',metres.toFixed(2),'m');
