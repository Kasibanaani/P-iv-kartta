// node laituri11/testit/taidot.cjs [polku aiempaan index.html:ään]
const fs=require('node:fs'),assert=require('node:assert/strict');
function load(path){
 const src=fs.readFileSync(path,'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
 return new Function('pack',src+';return id=>id?makeEngine(joinCity(id,CITIES[id].parts.map(pack))):TJ')
   .call(null,pack)
}
// Lue samat paikalliset karttapaketit sekä vertailuversiolle että uudelle moottorille.
const pack=p=>require('../maailma/'+p+'/alue.json');
const current=load(__dirname+'/../index.html'),old=process.argv[2]?load(process.argv[2]):null;
const E=current(),run=(s,n,input={})=>{for(let i=0;i<n;i++)s.step(1/60,{...input})};
function play(rank,move,frames=55){
 const s=E.practice(rank);s.step(1/60,{shot:{move}});run(s,frames);
 return s
}
const impacts=s=>s.ev.filter(e=>e.e==='impact');
const eq=(a,b)=>assert(Math.abs(a-b)<1e-6,[a,b].join(' ≠ '));
assert.deepEqual(E.ranks.map(r=>r.at),[0,2,5,11,22]);
for(const [x,y,t,move] of [[0,27,269,'down'],[1,-30,180,'up'],[-40,3,118,'left'],[35,0,180,'right'],[25,0,120,null],[44,0,271,null],[30,30,125,null]]){
 assert.equal(E.swipe(x,y,t),move)
}
for(const cam of [0,1])for(const move of ['left','right','up','down']){
 const s=E.practice(E.ranks[3]);s.setCam(cam,[2,2]);
 const east=cam?{steer:1}:{lx:1,ly:0};
 s.step(1/60,{...east,shot:{move}});
 eq(s.attack.a,0);eq(s.P.ta,0);assert.equal(s.P.move,move);
 run(s,60);s.step(1/60,{shot:{move}});
 eq(s.attack.a,0);eq(s.P.ta,0)
}
console.log('OK · neljä elettä, nopeus, molemmat kamerat, liikkeessä ja pysähdyksissä');
for(const [i,r] of E.ranks.entries()){
 const s=E.practice(r),x=s.P.x;
 s.step(1/60,{lx:1,shot:{move:'left'}});
 eq(s.P.x-x,4.3*r.move/60);assert.equal(!!s.P.rank.one,i>=3);
 assert.equal(s.P.delay,r.delay);
 if(i)assert(r.delay<E.ranks[i-1].delay);
 assert.equal(E.rankAt(r.at),r);
 if(i)assert.equal(E.rankAt(r.at-1),E.ranks[i-1])
}
const top=E.ranks[4],low=E.ranks[0];
const up=play(low,'up'),down=play(low,'down'),left=play(low,'left'),right=play(low,'right');
assert(down.P.delay<left.P.delay&&left.P.delay<up.P.delay);
assert(down.P.wind<up.P.wind);
// Nousu kulkee takaa alhaalta eteen ja ylös, Lasku pään takaa eteen ja alas. Kumpikin
// on leveä kaari, jonka vauhti kasvaa osumaan (k=1, suoraan eteen) ja hidastuu sen jälkeen.
for(const [s,dir] of [[up,-1],[down,1]]){
 const at=k=>E.pose(s.P,k),start=at(.42),end=at(1.75),v=k=>(at(k+.001).angle-at(k-.001).angle)*dir;
 assert((end.angle-start.angle)*dir>Math.PI);eq(at(1).angle,0);
 assert(s===up?start.lift<end.lift&&start.tilt>0&&end.tilt<-.5:start.lift>end.lift&&start.tilt<-.5&&end.tilt>0);
 for(let k=.45;k<1;k+=.05)assert(v(k+.04)>v(k));
 for(let k=1.02;k<1.6;k+=.05)assert(v(k+.04)<v(k));
 assert(Math.abs(at(s.P.delay/s.P.wind).angle-.82)<1e-6)
}
for(const dir of [-1,1]){
 const move=E.batGesture(42*dir,2,200,true,true);
 assert.deepEqual(move,{move:'spin',spinDir:dir});
 assert.equal(E.batGesture(42*dir,2,200,true,false),null);
 const s=E.practice(top);s.step(1/60,{shot:move});run(s,28);
 // Kierroksen aikana maila on pystyssä kehoa vasten. Se irtoaa vasta lopussa.
 let pose=E.pose(s.P);assert.equal(pose.tuck,1);assert(pose.tilt<-1);assert(pose.turn*dir>2);
 run(s,11);pose=E.pose(s.P);assert(pose.angle*dir<0&&pose.tuck<1);assert.equal(impacts(s).length,0);
 run(s,2);eq(E.pose(s.P).angle,0);eq(E.pose(s.P).turn,dir*E.TAU);run(s,8);assert(E.pose(s.P).angle*dir>1);
 assert.deepEqual(impacts(s).map(e=>e.f.id),[0]);assert.equal(s.foes[0].spinDir,dir);
 assert(s.foes[0].spinAt>=E.styles.spin.contact);assert(s.foes.slice(1).every(f=>f.spinAt==null))
}
for(const wide of [false,true]){
 assert.deepEqual(E.batGesture(0,0,120,false,wide),{move:'left'});
 for(const [dx,dy,ms] of [[0,0,70],[45,45,180],[24,0,140],[50,1,271]]){
   assert.equal(E.batGesture(dx,dy,ms,true,wide),null)
 }
 assert.equal(E.batGesture(0,0,400,false,wide),null)
}
assert(E.pose(left.P,.8).angle>0&&E.pose(right.P,.8).angle<0);
for(const [s,k,id,power] of [[up,'up',0,1],[down,'down',0,2],[left,'left',2,1],[right,'right',1,1]]){
 assert.equal(impacts(s).length,1);const [event]=impacts(s);
 assert.equal(event.f.id,id);assert.equal(event.power,power);assert.equal(event.f.reaction,k);
 assert.equal(s.hits,0);assert.equal(s.drill.contacts,1);assert(!s.act())
}
const flow=play(E.ranks[2],'left',24);
flow.step(1/60,{shot:{move:'right'}});assert(flow.want);run(flow,13);
assert.equal(flow.combo,2);assert.equal(flow.attack.power,2);assert(flow.P.delay<E.ranks[2].delay);
run(flow,57);flow.step(1/60,{shot:{move:'left'}});assert.equal(flow.combo,1);
const learn=E.practice();
for(let i=0;i<22;i++){
 learn.step(1/60,{shot:{move:'up'}});run(learn,53);assert.equal(learn.hits,i+1)
}
assert.deepEqual(learn.ev.filter(e=>e.e==='level').map(e=>e.rank.at),[2,5,11,22]);
console.log('OK · kehityskäyrä, lukitut tasot, liike, rytmi, eri radat, pisteet ja reaktiot');
assert.equal(impacts(play(E.ranks[3],'spin')).length,0);
const buffered=play(top,'left',18);
buffered.step(1/60,{shot:{move:'down'}});assert(buffered.want);
run(buffered,8,{lx:-1});
assert.equal(buffered.P.move,'down');eq(Math.abs(buffered.attack.a),Math.PI);
const behind=E.practice(low);
behind.foes=[behind.foes[3]];
behind.step(1/60,{shot:{move:'left'}});run(behind,42);
assert.equal(impacts(behind).length,0);eq(behind.P.ta,-Math.PI/2);
for(const move of ['right','left'])assert.deepEqual(impacts(play(top,move)).map(e=>e.f.id).sort(),[0,1,2]);
const spin=play(top,'spin',30);
assert(E.pose(spin.P).turn>0&&E.pose(spin.P).turn<E.TAU);
assert.equal(impacts(spin).length,0);run(spin,11);
assert.deepEqual(impacts(spin).map(e=>e.f.id),[0]);assert.equal(impacts(spin)[0].power,4);
run(spin,42);assert.equal(impacts(spin).length,1);eq(spin.C.c,-Math.PI/2);
const turn=play(top,'spin',26);
turn.step(1/60,{ly:-1});run(turn,40);
assert.deepEqual(impacts(turn).map(e=>e.f.id),[3]);eq(turn.C.c,-Math.PI/2);
const empty=E.practice(top);empty.foes.shift();
empty.step(1/60,{shot:{move:'spin'}});run(empty,86);assert.equal(impacts(empty).length,0);
assert.equal(spin.hits,22);assert.equal(spin.P.hp,5);
const blocked=E.practice(top);
Object.assign(blocked.P,{x:364.1,z:201.65});
Object.assign(blocked.foes[0],{x:364.1,z:200.1});
assert(!blocked.W.sight(blocked.P,blocked.foes[0]));
blocked.step(1/60,{shot:{move:'spin'}});run(blocked,65);assert.equal(impacts(blocked).length,0);
const real=E.create();real.stage=1;real.hits=22;
for(const d of spin.foes)Object.assign(real.foes[d.id],{x:d.x,z:d.z,hp:3,st:'rest',tm:2});
real.step(1/60,{shot:{move:'spin'}});run(real,70);
assert.equal(real.hits,23);assert(real.foes[0].dead);assert(real.foes.slice(1,4).every(f=>f.hp===3));
assert(E.okSave(real.dump()));assert.equal(E.create(real.dump()).hits,23);
console.log('OK · 360° ja yksi osuma eteen, kääntö, sivuvedot molempiin suuntiin, sivukaari kolme, este, V1-palautus');
for(const id of ['', 'hki','tre','jyv']){
 const t=id?current(id):E,base=old?old(id):t,save=base.create().dump();
 for(const hits of [0,1,2,5,11,12,22,93]){
   const d={...save,hits};
   assert(t.okSave(d));const restored=t.create(d);
   const next=restored.dump(),expected=base.create(d).dump();
   assert(t.okSave(next));
   if(id&&next.foeIds.length>expected.foeIds.length){
     // Lisäalueen tunnukset saavat tulla vanhojen rinnalle. Kaikkien vanhojen on säilyttävä.
     const byId=new Map(next.foeIds.map((key,i)=>[key,next.foes[i]]));
     next.foes=expected.foeIds.map(key=>byId.get(key));next.foeIds=expected.foeIds
   }
   assert.deepEqual(next,expected);assert(base.okSave(next))
 }
 if(!id){
   for(const [stage,ending] of [[0,''],[1,''],[2,''],[3,'vastaa'],[3,'kuuntele']]){
     const d={...save,stage,ending,hits:7,deaths:3,notes:[0,1],used:[1,3]};
     assert(t.okSave(d));const restored=t.create(JSON.parse(JSON.stringify(d)));
     assert.deepEqual(restored.dump(),base.create(d).dump());
     assert.equal(t.rankAt(restored.hits).name,'Rytmi');assert(base.okSave(restored.dump()))
   }
   console.log('OK · viisi aiemman tallenteen vaihetta ja molemmat loppuvalinnat')
 }
 assert(!t.okSave({...save,hits:-1}));
 const prac=t.practice(top);
 assert(prac.foes.every(f=>prac.W.free(f.x,f.z,f.r)&&prac.W.sight(prac.P,f)));
 prac.step(1/60,{shot:{move:'spin'}});run(prac,70);
 assert.deepEqual(impacts(prac).map(e=>e.f.id),[0]);
 console.log('OK ·',id||'tarina','V1, harjoituskohteet',old?'ja aiempi versio':'')
}

// Elementin sisällön lisäksi varmista, ettei paikallaanolo tai 120 Hz:n ruutukello
// kasvata karttapohjan piirtojen määrää. Tarkista molemmat karttasuunnat Helsingin saumalla.
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const miniSource=html.slice(html.indexOf("const mini=$('mini')"),html.indexOf("on('mini',"));
const miniTest=new Function('$','el','TJ','S','set','terrain','TAU','abs','min','hypot','entry',miniSource+';return Object.assign(updateMini,{place13})');
const calls=[],mock=new Proxy({canvas:{},drawImage:(sheet,x,y,w,h)=>{assert.equal(w,t.N*2);assert.equal(h,t.H*2);calls.push([x,y])}},{get:(target,key)=>target[key]||(()=>{})});
const mini={firstElementChild:{getContext:()=>mock},getBoundingClientRect:()=>({}),setAttribute(){}},settings={mini:false};
// DOMStringMap muuntaa numeroarvon merkkijonoksi.
const parts={bar:{dataset:{set size(v){this.value=String(v)},get size(){return this.value}}},mini,map:{},place13:{}};
let sheets=0;
const t=current('hki'),s=t.create(),update=miniTest(id=>parts[id],()=>({getContext:()=>mock}),t,s,settings,()=>sheets++,2*Math.PI,Math.abs,Math.min,Math.hypot,{parts:[]});
for(const [room,text] of [
 [{name:'Aula',level:0,floor:'stone'},'Aula'],
 [{name:'Aula',level:0,levelLabel:'Katukerros'},'Aula · Katukerros'],
 [{name:'Talo · 2. krs',level:1,levelLabel:'2. krs'},'Talo · 2. krs']
])assert.equal(update.place13({inside:room}),text);
update();assert(mini.hidden);assert.equal(calls.length,0);assert.equal(sheets,0);
settings.mini=true;s.P.x=-1;s.P.z=300;
for(let i=0;i<120;i++){s.t+=1/120;update()}
assert.equal(calls.length,1);const offset=120+2*(t.left-s.P.x);assert.deepEqual(calls[0],[offset,87+2*(t.top-s.P.z)]);
for(let i=0;i<120;i++){s.t+=1/120;s.P.x+=.04;update()}
assert(calls.length>6&&calls.length<=13);assert(calls.at(-1)[0]<offset-2);assert.equal(sheets,1);
settings.largeMini=true;update();
assert.deepEqual(calls.at(-1),[272+2*t.left-Math.round(2*s.P.x),153+2*(t.top-s.P.z)]);assert.equal(sheets,1);
settings.mini=false;update();assert(mini.hidden);assert(!parts.map.hidden);
console.log('OK · pienkartan piirrot 120 Hz:n kokeessa, paikallaan 1, liikkeessä',calls.length-1,'/ s, yksi pohja');

const big={...t,N:3000,H:2000},background={getContext:()=>mock};
const bigMap={...mini,firstElementChild:{getContext:()=>new Proxy({canvas:{},drawImage:(sheet,x,y,w,h)=>{
 assert.deepEqual([sheet.width,sheet.height,w,h],[1500,1000,6000,4000]);
}}, {get:(obj,k)=>obj[k]||(()=>{})})}};
miniTest(id=>id==='mini'?bigMap:parts[id],()=>background,big,s,{mini:true},()=>{},2*Math.PI,Math.abs,Math.min,Math.hypot,{parts:[]})();
assert.equal(background.width,1500);
console.log('OK · kerroksen nimi ja ison kaupungin pienennetty karttapohja');
