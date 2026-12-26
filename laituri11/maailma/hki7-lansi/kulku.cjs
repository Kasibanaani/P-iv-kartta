// node laituri11/maailma/hki7-lansi/kulku.cjs [itäruudun alue.json]
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const at=f=>path.join(root,f);
const load=id=>require(at('maailma/'+id+'/alue.json'));
const area=require('./alue.json');
const src=fs.readFileSync(at('index.html'),'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {CITIES,TILES,joinCity,makeEngine}=new Function(src+';return {CITIES,TILES,joinCity,makeEngine}')();
const Auto=require(at('auto/auto.js')),Retki=require(at('retki.js')),Bike=require(at('pyora/pyora.js'));
const rooms=['hki3-ita','hki3-lansi'].map(id=>require(at('maailma/'+id+'/sisat.json')));
const routes=require(at('maailma/tiet3/reitit.json'));
const old=['hki-asema','hki-lansi','hki-ita','hki-arkadia','hki3-ita','hki3-lansi'].map(load);
const prior=joinCity('hki',old),legacy=makeEngine(prior),base=legacy.create();
base.explore();
const pd=Retki.prepare(legacy,base.W,rooms,routes,CITIES);
base.trip=Retki.state(legacy,base,pd,null,Bike);
base.car=Auto.create(base,'hki');
base.pin='hki-arkadia/kulmapuisto';
base.seen.add(base.pin);
const save=base.dump();
base.trip.depart(pd.routes[0]);
for(let i=0;i<100;i++)base.step(1/60,{ly:1});
const driving=base.dump();
const south=['vainamoinen-pohjoinen','runeberginkatu-pohjoinen'];
const shared=[1,2,3].map(n=>'hki7-yhteys-'+n);
const eastPath=process.argv[2]?path.resolve(process.argv[2]):at('maailma/hki7-ita/alue.json');
const east=process.argv[2]||fs.existsSync(eastPath)?require(eastPath):null;
// Vain testiprosessin rekisteri. Vanha Tampereen-yhteys jää sisäiseksi.
TILES[area.id]??={id:'hki',box:[-1500,-500,0,0],via:south};
if(east)TILES[east.id]??={id:'hki',box:east.bounds,via:shared};
const city=joinCity('hki',[...old,area,...(east?[east]:[])]);
const previous='hki-asema/toolonlahdenkatu';
if(!city.links.some(l=>l.id===previous))city.links.push(prior.links.find(l=>l.id===previous));
const engine=makeEngine(city),state=engine.create(save);
state.explore();
const w=state.W,nd=Retki.prepare(engine,w,rooms,routes,CITIES);
state.trip=Retki.state(engine,state,nd,save.retki,Bike);
state.car=Auto.create(state,'hki',save.kokeilu.auto);
assert(engine.okSave(save));
const ids=new Set(save.foeIds);
assert.deepEqual(state.dump().foeIds.filter(id=>ids.has(id)),save.foeIds);
assert.equal(state.pin,save.pin);
assert(state.seen.has(save.pin));
assert.deepEqual(state.car.pose(),base.car.pose());
assert(state.trip.arrive('hki-tre',false));
assert.equal(nd.rooms.length,pd.rooms.length);
const resume=engine.create(driving);
resume.explore();
resume.trip=Retki.state(engine,resume,nd,driving.retki,Bike);
assert(driving.retki.trip.d>0);
assert.equal(resume.trip.trip.d,driving.retki.trip.d);
console.log('V1 OK',ids.size,'aiempaa tunnusta,',nd.rooms.length,'ovea, auto, merkki ja matka');
assert.equal(area.id,'hki7-lansi');
assert.equal(area.schema,1);
assert.equal(area.crs,3879);
assert.deepEqual(area.origin,[25496520,6673390]);
assert.deepEqual(area.bounds,[-1500,-500,0,0]);
assert.deepEqual(city.spawn,prior.spawn);
assert(fs.statSync(path.join(__dirname,'alue.json')).size<=524288);
assert(w.free(...area.spawn,.55));
assert(area.landmarks.length>=3);
for(const p of area.landmarks)assert(w.free(p.x,p.z,.5),p.name);
for(const [,x,z]of area.t)assert(Number.isInteger(x)&&Number.isInteger(z)&&x>=-15000&&x<0&&z>=-5000&&z<0);
function seam(p,k,axis,min,max){
  const points=new Set();
  for(const row of p[k]||[])for(const r of k==='x'?[row]:k==='g'?row.slice(1):row){
    if(p===area){
      assert(r.every(Number.isInteger)&&!(r.length%2));
      if(k!=='x'){
        assert(r.length>=8);
        assert.deepEqual(r.slice(0,2),r.slice(-2));
      }
    }
    for(let i=0;i<r.length;i+=2){
      if(p===area)assert(r[i]>=-15000&&r[i]<=0&&r[i+1]>=-5000&&r[i+1]<=0);
      const u=r[i+1-axis];
      if(r[i+axis]===0&&u>=10*min&&u<=10*max)points.add(u);
    }
  }
  return points;
}
for(const k of ['b','g','x','water']){
  for(const p of old.filter(p=>p.bounds[2]<=0))
    assert.deepEqual(seam(area,k,1,p.bounds[0],p.bounds[2]),seam(p,k,1,p.bounds[0],p.bounds[2]),p.id+' '+k);
  if(east)assert.deepEqual(seam(area,k,0,-500,0),seam(east,k,0,-500,0),'itä '+k);
}
console.log('Kartta OK',area.landmarks.length,'maamerkkiä');
const point=(id,p=area)=>p.links.find(l=>l.id===id);
const gate=point('hki7-tre');
assert.deepEqual([gate.x,gate.z],[-427,-500]);
assert.deepEqual(gate.entry,[-440.4,-485,1.3102]);
function restore(s){
  const data=JSON.parse(JSON.stringify(s.dump()));
  assert(engine.okSave(data));
  const t=engine.create(data);
  t.explore();
  if(s.car){
    t.car=Auto.create(t,'hki',data.kokeilu.auto);
    assert.deepEqual(t.car.pose(),s.car.pose());
  }
  assert.deepEqual([t.P.x,t.P.z,t.pin],[s.P.x,s.P.z,s.pin]);
  return t;
}
function enter(s,x,z,a){
  Object.assign(s.P,{x,z,a});
  s.car=Auto.create(s,'hki',{v:1,city:'hki',x,z,a,riding:true});
  assert(s.car.riding(),'Auton lähtö '+[x,z]);
}
let arrival=engine.create();
arrival.explore();
enter(arrival,...gate.entry);
arrival=restore(arrival);
assert(arrival.car.toggle()&&arrival.car.canEnter()&&arrival.car.toggle());
console.log('Tulo, V1, poistuminen ja paluu autoon OK');
function cross(id,x,z,partner){
  for(const p of [area,partner].filter(Boolean)){
    const l=point(id,p);
    assert.deepEqual([l.x,l.z],[x,z]);
  }
  let s=engine.create();
  s.explore();
  const dx=x===0?1:0,dz=x===0?0:-1;
  Object.assign(s.P,{x:x-2*dx,z:z-2*dz});
  s.pin=area.id+'/waltari';
  for(const dir of [1,-1]){
    s.P.inv=10;
    for(let i=0;i<68;i++)s.step(1/60,{lx:dir*dx,ly:-dir*dz});
    assert(dir*((s.P.x-x)*dx+(s.P.z-z)*dz)>1.3,id+' '+[s.P.x,s.P.z]);
    s=restore(s);
  }
  console.log('Ylitys ja paluu OK',id);
}
cross(south[0],-1083.1,0,load('hki3-lansi'));
cross(south[1],-802.1,0,load('hki-arkadia'));
cross('mannerheimintie-pohjoinen',-179.1,0);
cross('mannerheimintie-etela',-192.4,0);
if(east)[-130.3,-124.7,-137.4].forEach((z,i)=>cross(shared[i],0,z,east));
else console.log('Itäruutu puuttuu. Aja myös itäruudun alue.json parametrina.');

// © Helsingin kaupunki, Liikennevaylat, CC BY 4.0. Katso LAHTEET.md.
// Päät ulotettu 5 m vanhalle puolelle ja rajattu 6 m ennen ulkoreunaa.
const axes=[
  ['Mechelin',[[-1002.95,5],[-1004.2,0],[-1008.1,-15.6],[-1012.8,-33.9],[-1017.2,-50.2],[-1019.3,-58.1],[-1051.2,-180.3],[-1053.8,-190.7],[-1055.2,-196.2],[-1074.5,-270.5],[-1076.7,-279],[-1077.3,-285.7],[-1077.6,-289.3],[-1097.3,-363.1],[-1099.7,-372.5],[-1101.4,-380.1],[-1116.1,-446.2],[-1127.295,-494]]],
  ['Mechelin',[[-984.124,5],[-985.4,0],[-990.4,-19.6],[-993.5,-31.3],[-999,-53.2],[-1000,-56.9],[-1001.6,-62.8],[-1009.3,-91.6],[-1036.6,-195.3],[-1038,-200.6],[-1038.7,-203.1],[-1057.6,-275.1],[-1059.7,-283.1],[-1061.5,-289.9],[-1062.5,-293.3],[-1080.2,-367.5],[-1082.9,-378.4],[-1084.1,-383.8],[-1098.2,-450.1],[-1108.317,-494]]],
  ['Runeberg',[[-819.226,5],[-820.7,0],[-823,-7.8],[-826.3,-19.2],[-831.2,-39.4],[-836.9,-68.4],[-838.6,-77.4],[-838.7,-77.6],[-840.1,-86.8],[-843.4,-106.6],[-845.8,-127],[-847.1,-146.6],[-848.1,-164.4],[-852,-182.3],[-853.2,-188.3],[-855.7,-197.5],[-855.7,-197.7],[-857.6,-208.4],[-859,-220.3],[-857.7,-234.8],[-849.8,-300.7],[-845.6,-331.9],[-844,-344.4],[-842.9,-351.9],[-841.5,-360.6],[-835,-406.7],[-832.5,-420.1],[-831,-427.5],[-822.837,-494]]],
  ['Runeberg',[[-805.272,5],[-806.8,0],[-811.2,-14.4],[-815.2,-28.5],[-819.1,-44.1],[-825,-70.7],[-826.8,-80.3],[-828.4,-89.3],[-830.5,-101.2],[-834.6,-134.8],[-835.4,-155],[-838,-185.7],[-839.2,-197.5],[-843.9,-217.2],[-844.3,-233.4],[-834.7,-298.9],[-831.8,-312.3],[-826.9,-350.6],[-826.2,-358.8],[-825.5,-369.4],[-820.3,-419.3],[-819,-428.1],[-810.934,-494]]],
  ['Mannerheim',[[-189.975,5],[-192.4,0],[-203.7,-23.3],[-210.9,-39.3],[-218.4,-57.8],[-221.1,-64.4],[-235.3,-96.2],[-247.1,-121.6],[-259.8,-146.4],[-289.5,-204.3],[-294,-213.4],[-304.2,-232.8],[-326.6,-275.1],[-349.8,-317.2],[-353.9,-324.7],[-357.2,-330],[-372.6,-355.1],[-386.8,-378.5],[-400,-403.3],[-406,-415.5],[-411.3,-425],[-427,-452.9],[-429.6,-457.5],[-431.7,-461.2],[-436.8,-471.5],[-442.8,-494]]],
  ['Mannerheim',[[-176.664,5],[-179.1,0],[-184.8,-11.7],[-188.7,-20.2],[-192,-28.7],[-198.7,-47.2],[-204.7,-63],[-212.4,-81.3],[-223.5,-106.7],[-230,-122],[-237.9,-140],[-244.7,-154.2],[-247.7,-160.1],[-274.3,-211.9],[-286,-233.7],[-289.7,-240.2],[-303,-263.9],[-316.2,-285.9],[-329.3,-307.4],[-339.2,-323.7],[-347,-336.5],[-372.7,-378.5],[-381.6,-394.5],[-392.8,-416.5],[-402.5,-436],[-411.5,-456.8],[-413.3,-461.5],[-414.8,-465.2],[-421.5,-482.3],[-425.136,-494]]]
];
// Poista muuttuvat kohtaamiset ajokokeesta. Korin törmäystarkistus jää peliin.
const carState=engine.create();
carState.explore();
carState.foes.length=carState.robots.length=0;
function drive(pts,angle){
  const [[x,z],[u,v]]=pts;
  enter(carState,x,z,angle??Math.atan2(v-z,u-x));
  const p=carState.P;
  let meters=0;
  for(const [gx,gz] of pts.slice(1)){
    const distance=()=>Math.hypot(gx-p.x,gz-p.z);
    const limit=120+Math.ceil(distance()*24);
    for(let i=0;i<limit&&distance()>.38;i++){
      const {x,z,a}=p,delta=Math.atan2(gz-z,gx-x)-a;
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      carState.car.step(1/60,Math.abs(turn)>.28?0:.20,turn*14);
      meters+=Math.hypot(p.x-x,p.z-z);
    }
    assert(distance()<.41,'Ajotesti '+[p.x,p.z]+' → '+[gx,gz]);
  }
  return Math.round(meters);
}
for(const [name,path]of axes)console.log(name,path[1][0],drive(path),drive([...path].reverse()),'m');
const incoming=axes.find(([,p])=>p[1][0]===-192.4)[1].slice(0,-1).reverse();
console.log('Tulopisteestä keskustaan',drive([gate.entry.slice(0,2),...incoming],gate.entry[2]),'m');
if(east){
  const street=[[-12,-129.6],[0,-130.3],[5,-130.6]];
  console.log('Töölönlahdenkatu',drive(street),drive([...street].reverse()),'m');
}

// Hae yhtenäinen kävelyalue metrin verkossa ja varmista myös askelten puolivälit.
// W.free tarkistaa veden, rakennukset ja muut kiinteät esteet.
function reachable(){
  const width=1500,height=500,mask=new Uint8Array(width*height);
  const q=new Int32Array(mask.length);
  const key=(x,z)=>Math.floor(z+height)*width+Math.floor(x+width);
  const first=key(...area.spawn);
  q[0]=first;
  mask[first]=1;
  let n=1;
  for(let i=0;i<n;i++){
    const k=q[i],x=k%width-width+.5,z=Math.floor(k/width)-height+.5;
    for(const d of [1,-1,width,-width]){
      const j=k+d;
      if(j<0||j>=mask.length||mask[j])continue;
      const u=j%width-width+.5,v=Math.floor(j/width)-height+.5;
      if(Math.abs(u-x)>1)continue;
      if(!w.free(u,v,.45)){mask[j]=2; continue}
      if(!w.free((x+u)/2,(z+v)/2,.45))continue;
      mask[j]=1;
      q[n++]=j;
    }
  }
  const targets=[...area.landmarks,...area.links,{name:'Tulokaista',x:gate.entry[0],z:gate.entry[1]}];
  for(const {name,x,z}of targets){
    let found=false;
    for(let u=Math.floor(x)-2;u<=Math.floor(x)+2;u++)for(let v=Math.floor(z)-2;v<=Math.floor(z)+2;v++){
      if(u>=0||u< -width||v>=0||v< -height||Math.hypot(u+.5-x,v+.5-z)>2)continue;
      if(mask[key(u,v)]===1)found=true;
    }
    assert(found,'Ei kävely-yhteyttä kahden metrin päähän · '+name);
  }
  console.log('Kävelyverkko OK',targets.length,'kohdetta');
}
reachable();
