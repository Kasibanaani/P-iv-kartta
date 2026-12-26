'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const TJ=Function(html.split('<script id="engine">')[1].split('</script>')[0]+';return TJ')();
const idle=()=>({lx:0,ly:0,rx:0,ry:0,fire:false});
function tick(s,n=1,keys={}){for(let i=0;i<n;i++)s.step(1/60,{...idle(),...keys})}
function visit(s,o,range=1.2){
  for(let i=0;i<36;i++){
    const a=2*Math.PI*i/36,x=o.x+Math.cos(a)*range,z=o.z+Math.sin(a)*range;
    if(s.freeAt(x,z,.34)&&s.los(o.x,o.z,x,z)){s.P.x=x;s.P.z=z;return}
  }
  assert.fail('Kohde ei ole saavutettavissa '+o.name);
}
function interact(s,o,v){visit(s,o);assert.equal(s.transact(o,v),true,o.name);assert.ok(TJ.okSave(s.dump()))}
function route(s){
  const pos=(x,z)=>Math.floor(z)*128+Math.floor(x),start=pos(s.P.x,s.P.z),q=[start],seen=new Set(q);
  for(const a of q)for(const d of [1,-1,128,-128]){
    const b=a+d,x=b%128+.5,z=(b>>7)+.5;
    if(!seen.has(b)&&s.freeAt(x,z,.32)){seen.add(b);q.push(b)}
  }
  for(const n of s.wing().nodes){
    assert.ok(q.some(v=>{const x=v%128+.5,z=(v>>7)+.5;return Math.hypot(n.x-x,n.z-z)<2&&s.los(x,z,n.x,n.z)}),n.name+' jumissa');
  }
}
function campaign(seed,choice){
 let s=TJ.create(null,seed);
 for(let i=0;i<4;i++){
   route(s);assert.equal(s.level,i);assert.equal(s.awake(),false);
   const get=k=>s.wing().nodes.filter(o=>o.kind===k),lift=s.node('lift');
   interact(s,s.node('phone'),choice===1?1:0);
   assert.equal(s.awake(),true);visit(s,lift);assert.equal(s.transact(lift,s.pass()),false);
   if(choice===3)for(const o of get('tape'))interact(s,o);
   if(i===1){
     for(const o of get('optic')){
       visit(s,o,1.5);s.P.mana=2;s.P.cd=0;
       const a=Math.atan2(o.z-s.P.z,o.x-s.P.x)-s.C.c;
       tick(s,1,{shot:{x:Math.sin(a),y:Math.cos(a)}});assert.ok(s.seen(o),o.name);
     }
   }else if(i===2){
     const n=get('relay').find(o=>o.i!==+s.order()[0]);visit(s,n);
     assert.equal(s.transact(n),false);assert.equal(s.done,0);
     for(const v of s.order())interact(s,get('relay')[+v]);
   }else for(const o of get(i?'echo':'line'))interact(s,o);
   assert.equal(s.ready(),true);
   if(!i){visit(s,lift);assert.equal(s.transact(lift,'99'),false)}
   if(i===3&&choice!==3){visit(s,lift);assert.equal(s.transact(lift,3),false)}
   interact(s,lift,i?choice:s.pass());
   const dump=s.dump();s=TJ.create(dump);assert.deepEqual(s.dump(),dump);
 }
 assert.equal(s.final,choice);
 interact(s,s.node('phone'));
 assert.ok(s.won);assert.equal(s.best,1<<(choice-1));assert.equal(TJ.create(s.dump()).won,true);
}
for(let seed=0;seed<6;seed++)campaign(seed,1+seed%3);
console.log('Kampanja OK · 6 relejärjestystä, 3 loppua, tallennus ja käveltävät reitit');
for(let a=0;a<5;a++)for(let b=0;b<5;b++){
 const s=TJ.create();s.setCam(1,[a,b]);s.P.x=31;s.P.z=42;
 const old=s.C.c;tick(s,36,{go:-1});assert.equal(s.C.c,old);
 tick(s,90);assert.equal(s.C.c,old);s.P.ta=0;s.align();tick(s,70);assert.ok(Math.abs(s.C.c-Math.PI/2)<.001);
}
{
 const s=TJ.create();s.setCam(1);s.P.x=30;s.P.z=42;
 const old=s.C.c;tick(s,55,{steer:1});assert.ok(s.C.c>old+.1);s.halt();tick(s,20);const c=s.C.c;tick(s,20);assert.equal(s.C.c,c);
 s.setCam(0);tick(s,36,{lx:-1});assert.equal(s.C.c,c);
 const dump=s.dump();assert.ok(TJ.okSave(dump));for(const bad of [{app:'muu'},{ver:2},{tapes:256},{voices:1},{c:NaN},{level:4},{done:2},{level:3,final:3},{hp:-1},{x:'a'},{won:true}])assert.equal(TJ.okSave({...dump,...bad}),false);
}
console.log('Ohjaus OK · 25 eteläkeilaa, sivukierto, pysähdys, täpäytys ja käsikamera. Tuontitarkistukset OK');
{
 const s=TJ.create(),p=s.P;interact(s,s.node('phone'),0);
 p.x=31;p.z=41;p.inv=0;
 const ghost=()=>s.foes.push({x:p.x,z:p.z-1,a:0,rise:0,breath:1,age:1});
 ghost();tick(s,10);assert.ok(s.foes[0].still);tick(s,1,{shot:{auto:true}});assert.equal(s.foes.length,0);
 assert.ok(p.mana<1);tick(s,355);assert.ok(p.mana>=1);
 s.foes.length=0;
 for(let h=2;h>=0;h--){ghost();p.kx=p.kz=0;p.inv=0;p.a=p.ta=1.57;tick(s,1);assert.equal(p.hp,h)}
 assert.equal(s.deaths,1);assert.ok(p.dead);s.respawn();assert.equal(p.hp,3);assert.ok(s.awake());
 s.level=2;s.heard=7;s.respawn();s.cycle=15;s.P.inv=0;tick(s,4);assert.equal(s.P.hp,3);tick(s,1,{lx:1});assert.equal(s.P.hp,2);
}
console.log('Kytkijä OK · katse, välähdys, lataus, menetys, paluu ja punainen linja');


/* 1.1: takaa-ajo ja valinnat. Samasta kohdasta ilman palautumisbonusta. */
{
 const s=TJ.create(null,746221);
 const v1=s.dump();delete v1.chase;
 assert.ok(TJ.okSave(v1));assert.equal(TJ.create(v1).P.mana,2);
 const phone=s.node('phone');assert.ok(s.transact(phone,0));
 tick(s,300);assert.equal(s.P.mana,1);
 tick(s,485);assert.equal(s.foes.length,1);
 s.P.mana=.47;s.P.cd=.42;s.P.md=.8;s.P.inv=.72;
 const saved=JSON.parse(JSON.stringify(s.dump())),r=TJ.create(saved);
 assert.deepEqual(r.dump(),saved);
 assert.notEqual(r.foes[0],saved.chase.foe);
 tick(s,10);tick(r,10);assert.equal(s.foes[0].rise,r.foes[0].rise);
 for(const broken of [{mana:3},{md:-1},{inv:500},{cycle:17},{foe:{...saved.chase.foe,x:-200}},{foe:null,age:'1'}])
   assert.equal(TJ.okSave({...saved,chase:{...saved.chase,...broken}}),false);
 const t=TJ.create(null,746221);t.P.mana=.2;t.P.md=.6;t.P.cd=.25;
 assert.ok(t.transact(t.node('phone'),1));assert.equal(t.P.mana,2);assert.equal(t.P.cd,0);
 t.done=3;t.P.hp=1;interact(t,t.node('lift'),t.pass());assert.equal(t.P.hp,2);
 t.P.hp=1;t.level=3;t.heard=15;t.done=3;interact(t,t.node('lift'),1);
 assert.equal(t.P.hp,1);assert.equal(t.P.mana,2);
 t.cycle=12.14;assert.equal(TJ.create(t.dump()).surge(),2);
 t.respawn();assert.equal(t.P.hp,3);assert.equal(t.P.mana,2);
}
console.log('Tallennus OK · vanha yö, takaa-ajo, lataus, vaaravaihe, puhelun hyöty ja osittainen toipuminen');

/* Tavallinen pelireitti. Botti päättää suunnat kartasta, mutta ei muuta pelitilaa. */
function walkCampaign(seed,ending,guard=true){
 const s=TJ.create(null,seed),p=s.P;let frames=0,flashes=0,alarms=0;
 s.setCam(0);
 function walk(o){
   const wing=s.wing(),size=90,n=size*size;
   const point=k=>({x:wing.x+(k%size)/2,z:wing.z+(k/size|0)/2});
   const start=Math.round((p.z-wing.z)*2)*size+Math.round((p.x-wing.x)*2);
   const from=new Int32Array(n).fill(-1),q=[start];from[start]=start;
   let end;
   for(const c of q){
     const u=point(c);
     if(TJ.dist(u,o)<1.76&&!wing.nodes.some(n=>n!==o&&TJ.dist(n,u)<TJ.dist(o,u)+.2)&&s.los(u.x,u.z,o.x,o.z)){end=c;break}
     for(const i of [1,-1,size,-size]){
       const k=c+i,w=point(k);
       if(from[k]!==-1||!s.freeAt(w.x,w.z,.394))continue;
       from[k]=c;q.push(k);
     }
   }
   assert.ok(end,'reitti puuttuu '+o.name);const trail=[];
   while(end!==start){trail.unshift(point(end));end=from[end]}
   for(const t of trail){
     for(let j=0;TJ.dist(p,t)>.088;j++){
       if(j>430)throw Error('reittijumi '+o.name+' '+JSON.stringify([p.x,p.z,t]));
       const x=t.x-p.x,z=t.z-p.z,angle=Math.atan2(z,x)-s.C.c;
       const I={...idle(),lx:Math.sin(angle),ly:Math.cos(angle),hold:true};
       if(guard&&(s.surge()===2||s.surge()===1&&s.cycle> (s.final?11.51:14.51))){I.lx=I.ly=0;alarms++}
       const f=s.foes[0];
       if(guard&&f&&TJ.dist(f,p)<4.4&&s.visible(f)&&p.mana>=1&&p.cd<=0){
          const a=Math.atan2(f.z-p.z,f.x-p.x)-s.C.c;
          I.shot={x:Math.sin(a),y:Math.cos(a)};flashes++;
       }
       s.step(1/60,I);frames++;
       if(p.dead){s.respawn();assert.ok(s.deaths<5,'liian vaikea');return walk(o)}
     }
   }
   assert.equal(s.near(),o,o.name);
 }
 function use(o,v){walk(o);assert.ok(s.transact(s.near(),v),o.name)}
 for(let i=0;i<4;i++){
   use(s.node('phone'),ending===1?1:0);
   if(ending===3)for(const o of s.wing().nodes.filter(o=>o.kind==='tape'))use(o);
   while(!s.ready()){
     const o=s.targets()[0];walk(o);
     if(o.kind==='optic'){
       for(let j=0;!s.seen(o)&&j<600;j++){
         const a=Math.atan2(o.z-p.z,o.x-p.x)-s.C.c;
         tick(s,1,p.cd<=0&&p.mana>=1?{shot:{x:Math.sin(a),y:Math.cos(a)}}:{});
       }
       assert.ok(s.seen(o),'prisma');
     }else assert.ok(s.transact(s.near()),o.name);
   }
   use(s.node('lift'),i?ending:s.pass());
 }
 use(s.node('phone'));
 assert.ok(s.won&&s.final===ending);if(guard)assert.ok(alarms>0&&flashes>0);
 else assert.ok(s.deaths>0&&flashes===0,'Kiirehtijä juoksi läpi ilman katkoa');
 console.log('Kävelty loppuun '+ending+' · '+Math.round(s.time)+' s, torjuntoja '+flashes+', katkoksia '+s.deaths);
}
for(let i=1;i<=3;i++)walkCampaign(2515+i,i);
walkCampaign(746221,1,false);
