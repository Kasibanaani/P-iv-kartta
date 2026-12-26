// Ei DOM-riippuvuuksia. Aja täsmälleen index.html:ään upotettu simulaatio.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../index.html','utf8');
const T=new Function(src.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]+';return TJ;')();
const step=(s,n,i={})=>{for(let k=0;k<n;k++)s.step(1/60,i)};
const check=(x,y)=>assert(Math.abs(T.wrap(x-y))<.001);
function fight(fresh=false){
 const s=T.create(),f=s.foes[fresh?1:0];s.stage=1;
 Object.assign(f,{x:s.P.x,z:s.P.z-1.28,a:Math.PI/2});return [s,f]
}
{
 const s=T.create();
 assert.equal(T.blocks.length,81);assert.equal(T.ground.length,1033);
 assert.equal(s.foes.length,178);assert(T.okSave(s.dump()));
 const k=s.W.props.find(o=>o.m==='kivi');
 assert.deepEqual([k.x,k.z],[366.8,188.3]);
 assert.equal(s.W.props.filter(o=>o.m==='bearer').length,4);
 for(const o of [T.start,...T.route,...T.records,...T.clinics])assert(s.W.free(o.x,o.z,.32));
 step(s,30,{shot:{move:"left"}});assert.equal(s.hits,0);assert.equal(s.P.cd,0);assert(!s.act());
 step(s,76,{lx:-.61,ly:.78});assert(s.act());assert.equal(s.stage,1);assert(!s.act());
 assert.equal(s.C.c,-Math.PI/2);
 // Penkin takaa pitää päästä kiertämään. Isku ei saa läpäistä penkkiä.
 const f=s.foes[0];
 step(s,540);assert(s.P.hp<5);assert(s.W.sight(s.P,f));
 const [b,o]=fight();Object.assign(b.P,{x:364.1,z:201.65});Object.assign(o,{x:364.1,z:200.1});
 assert(!b.W.sight(b.P,o));step(b,19,{shot:{move:"left"}});assert(!o.dead);
 console.log('OK  kartta, poiminta, esteet ja takaa-ajo')
}
{
 const slow=T.create(),fast=T.create();step(slow,25,{lx:.3,ly:0});step(fast,25,{lx:1,ly:0});
 assert(T.DIST(fast.P,T.start)>2*T.DIST(slow.P,T.start));
 check(fast.C.c,-Math.PI/2);fast.align();step(fast,12);assert(fast.C.c<0&&fast.C.c>-Math.PI/2);step(fast,55);check(fast.C.c,0);
 for(const c of [-Math.PI/2,0,Math.PI,1.9])for(const [x,y,a] of [[0,1,0],[1,0,Math.PI/2],[0,-1,Math.PI],[-1,0,-Math.PI/2]]){
   const s=T.create();s.stage=1;s.C.c=c;step(s,1);step(s,1,{lx:x,ly:y,shot:{move:"down"}});check(s.attack.a,c+a)
 }
 const [s,f]=fight();step(s,27,{ly:-1,shot:{move:"up"}});assert(!f.dead);
 const [b,bf]=fight();bf.z-=1.9;step(b,25,{shot:{move:"left"}});assert(!bf.dead);
 console.log('OK  kävelyn nopeus, kameran kääntö, 16 lyöntisuuntaa ja ohi lyöminen')
}
{
 const [s,f]=fight();
 step(s,5,{shot:{move:"left"}});assert(!f.dead);step(s,13);assert(f.dead);assert.equal(s.hits,1);
 assert.equal(s.ev.filter(e=>e.e==='impact').length,1);step(s,60);assert.equal(f.fall,1);
 assert(T.create(s.dump()).foes[0].dead);
 const [b,o]=fight(true);
 for(let i=1;i<=3;i++){
   step(b,55,{shot:{move:"left"}});assert.equal(o.hp,3-i);assert.equal(o.dead,i===3)
 }
 step(b,58);assert.equal(o.fall,1);assert.equal(b.hits,3);
 const j=b.dump();const restored=T.create(JSON.parse(JSON.stringify(j)));
 assert(restored.foes[1].fresh&&restored.foes[1].dead);
 assert.equal(restored.foes[1].fall,1);assert.equal(restored.hits,3);
 assert(!T.okSave({...j,x:NaN}));assert(!T.okSave({...j,foes:[]}));
 b.hits=12;step(b,1,{shot:{move:"left"}});assert(b.P.wind<s.P.wind);
 const [d]=fight(true);step(d,1000);assert(d.P.dead);assert.equal(d.deaths,1);d.respawn();assert.equal(d.P.hp,5);assert(d.P.inv>0);assert.equal(d.stage,1);
 console.log('OK  hajoaminen, kolmen osuman kaatuminen, taito, tallennus ja paluupiste')
}
// Etsi kävelyreitit aidon törmäyskartan läpi. Reitillä ei hypitä kohteisiin.
function walk(s,goal){
 const width=501,start=Math.round(s.P.z)*width+Math.round(s.P.x);
 const prev=new Int32Array(width*width).fill(-1),q=[start];
 const x=i=>i%width,z=i=>Math.floor(i/width);prev[start]=start;
 for(let k=0;k<q.length;k++){
   const i=q[k],a=x(i),b=z(i);
   if(Math.hypot(a-goal.x,b-goal.z)<1.02&&s.W.sight({x:a,z:b},goal)){
     const route=[];
     for(let v=i;v!==start;v=prev[v])route.push(v);
     for(const v of route.reverse()){
       for(let n=0;n<40;n++){
         const dx=x(v)-s.P.x,dz=z(v)-s.P.z;
         if(Math.hypot(dx,dz)<.1)break;
         step(s,1,{lx:dx*2,ly:-dz*2});
         assert(n<39,'Reitti tukossa '+x(v)+' / '+z(v))
       }
     }
     return
   }
   for(const j of [i+1,i-1,i+width,i-width]){
     if(prev[j]!==-1)continue;
     prev[j]=-2;
     if(!s.W.free(x(j),z(j),.46))continue;
     if(s.W.touch((a+x(j))/2,(b+z(j))/2,.4))continue;
     prev[j]=i;q.push(j)
   }
 }
 assert.fail('Ei reittiä pisteeseen '+JSON.stringify(goal))
}
{
 const s=T.create();s.P.inv=1e5;
 for(const o of T.route){walk(s,o);assert(s.act())}
 assert.equal(s.stage,2);
 for(const a of ['vastaa','kuuntele']){
   const b=T.create(s.dump());b.choose(a);assert.equal(b.stage,3);
   assert.equal(T.create(b.dump()).ending,a);assert(!b.target())
 }
 s.choose('vastaa');
 for(const o of T.records){walk(s,o);assert(s.act())}assert.equal(s.notes.length,3);
 s.P.hp=3;walk(s,T.clinics[0]);assert(s.act());assert.equal(s.P.hp,5);assert(!s.act());
 console.log('OK  käveltävät pää- ja sivureitit, molemmat loppuvalinnat ja ensiapu')
}
{
 // Tyhjät toimitukset ja päämäärätön lakaisu. Kontrollissa poistetaan vain koneet.
 const s=T.create(),control=T.create();control.robots=[];
 assert.equal(s.robots.length,15);assert(s.robots.some(b=>T.DIST(b,s.P)<4));
 const seen=s.robots.map(()=>new Set()),action=s.robots.map(()=>0);
 for(let i=0;i<60*90;i++){
   step(s,1);step(control,1);
   for(const b of s.robots){
     seen[b.id].add(b.mode);action[b.id]=Math.max(action[b.id],b.courier?b.lid:b.work);
     assert(!s.W.touch(b.x,b.z,.65));
     assert(b.wheels.every(Number.isFinite));
     if(i%20===0)assert(!s.foes.some(f=>Math.abs(f.x-b.x)<1&&T.DIST(f,b)<1))
   }
 }
 assert(seen.every(m=>['wait','drive','turn','reverse'].every(k=>m.has(k))));
 assert(action.every(a=>a>.9));assert.deepEqual(s.dump(),control.dump());
 assert.equal(s.P.hp,5);assert(!s.ev.some(e=>['notice','impact','ouch'].includes(e.e)));
 // Mailan vedot osuvat robotin kohdalle vahingoittamatta mitään.
 const r=T.create();r.stage=1;
 const b=r.robots[0];Object.assign(b,{x:r.P.x+1,z:r.P.z,time:4,mode:'wait'});
 step(r,23,{lx:1,shot:{move:"left"}});assert.equal(r.hits,0);assert(!r.ev.some(e=>e.e==='impact'));
 assert(r.robots.includes(b)&&!b.dead);assert.equal(r.P.hp,5);assert.equal(b.mode,'wait');
 // Lähin esine on robotti, mutta napautus säilyttää katsesuunnan kohti kauempana olevaa zombia.
 const [fightState,f]=fight();
 Object.assign(fightState.robots[0],{x:fightState.P.x+.86,z:fightState.P.z,mode:'wait',time:4});
 step(fightState,1,{shot:{move:"left"}});check(fightState.attack.a,-Math.PI/2);
 step(fightState,22);assert(f.dead);assert.equal(fightState.hits,1);
 assert.equal(fightState.robots.length,15);assert(!Object.hasOwn(fightState.dump(),'robots'));
 console.log('OK  15 huoltokonetta, esteet, molemmat työliikkeet, ei vahinkoa eikä automaattitähtäystä')
}
