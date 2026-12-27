// Käyttäjän valikot ja aidot napautukset. Vain koezombi asetetaan toistettavalle
// etäisyydelle, jotta satunnaisesti valittu lähtöpaikka ei ratkaise osumaa.
'use strict';
const assert=require('node:assert/strict');
require('./kerrokset12-selain.cjs')(async({p,kit,tap,btn,run,frame,capture,home,intact})=>{
 for(const story of [false,true]){
   await p.setViewportSize(story?{width:844,height:390}:{width:320,height:568});
   await run('hki',story,0);await frame();
   await tap('#pause');await btn('Pelikoe ja taidot');await tap('#trialZombie');await frame();
   const inspect=()=>p.evaluate(()=>{
     const f=sim.foes.find(o=>o.uid==='pelikoe');
     return {value:sim.voima.get(f).value,hp:f.hp,dead:!!f.dead,kind:sim.gear.item().kind,can:sim.voima.can(f)}
   });
   const select=async(kind,d)=>{
     await tap('#bag');await tap('[data-kit="'+kind+'"]');await frame();
     await p.evaluate(d=>{
       const f=sim.foes.find(o=>o.uid==='pelikoe'),a=sim.P;
       const x=a.x+Math.cos(a.ta)*d,z=a.z+Math.sin(a.ta)*d;
       if(!f||!sim.W.free(x,z,.37)||!sim.W.sight(a,{x,z}))throw Error('Koeasetelma estynyt');
       Object.assign(f,{x,z,tm:6,st:'rest',rise:0,kx:0,kz:0})
     },d);
     assert.equal((await inspect()).kind,kind)
   };
   const hit=async()=>{
     const {width,height}=p.viewportSize();
     await p.touchscreen.tap(width-46,Math.round(height*.62));
     for(let i=0;i<8;i++)await frame();
     return inspect()
   };
   await select('linko',2.6);
   const before=await inspect(),yellow=await hit();
   assert.equal(yellow.hp,before.hp);assert.equal(yellow.value,40);assert(yellow.can&&!yellow.dead);
   await capture('keltainen-'+story);
   const down=await hit();
   assert.equal(down.hp,before.hp);assert(!down.can&&!down.dead&&down.value===0);
   await capture('lepo-'+story);
   await select('puukko',1.12);
   const end=await hit();
   assert(end.dead&&end.hp===0);
   await intact();await home();
   console.log(kit?'WebKit':'Chromium',story?'Tarina':'Vapaa','Pelikoe, Reppu ja napautukset, voimavarat 100 → 40 → 0, lepo ja zombin lopputila OK')
 }
}).catch(e=>{console.error(e);process.exitCode=1});
