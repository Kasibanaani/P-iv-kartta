// Todellinen kerros, jossa este ja ulko-ovi ovat lähempänä kuin käyttöetäisyys.
'use strict';
const assert=require('node:assert/strict');
require('./kerrokset12-selain.cjs')(async({p,kit,tap,visible,frame,capture,home,run,point,state,intact})=>{
 await run('jyv',true);await frame();
 if(await p.getAttribute('#turn','data-auto')!=='0')await tap('#turn');
 await point('Sisään · Suksipaja');await frame();
 const id='jyv3-ita/havu';
 assert.equal((await state()).room,id);
 const walk=async(...path)=>{
   await p.evaluate(path=>{
     const a=sim.trip.person;
     for(const [x,z] of path){
       for(let i=0;i<300;i++){
         const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
         if(d<.001)break;
         sim.step(Math.min(1/60,d/3.25),{lx:dx/d,ly:-dz/d})
       }
       if(Math.hypot(x-a.x,z-a.z)>.001)throw Error('Ei perillä '+[a.x,a.z])
     }
   },path);
   await frame()
 };
 // Kierrä seinän pää. Ulko-ovi on nyt 1,59 metrin päässä seinän takana.
 await walk([7.95,13.88],[7.95,12.41],[10.488,12.411]);
 assert(await p.isHidden('#use'));await capture('katve');
 await p.keyboard.press('e');await frame();assert.equal((await state()).room,id);
 await walk([7.95,12.41],[7.95,13.88],[8.26,13.88]);
 assert(await p.isHidden('#use'));await capture('1-62');
 await walk([8.30,13.88]);assert(await p.isVisible('#use'));
 assert.equal(await p.textContent('#use'),'Takaisin kadulle');await capture('1-58');
 await p.keyboard.press('e');await frame();assert(!(await state()).room);
 await home();

 // Aloitusaukiolta omin askelin, ilman siirtoa. Katuun sidottu koe
 // pysyy piilossa Valopajassa, reppu ja pelihahmon eleet toimivat.
 await p.setViewportSize({width:844,height:390});
 await tap('#sandbox');await tap('[data-city=hki]');await tap('[data-plan=arki]');
 await tap('#pickStart');await visible('#koeRead');await frame();
 if(await p.getAttribute('#turn','data-auto')!=='0')await tap('#turn');
 assert(await p.isHidden('#use'));await capture('lahto');
 await p.keyboard.down('w');for(let i=0;i<4;i++)await frame();
 await p.keyboard.up('w');await frame();
 assert.equal(await p.textContent('#use'),'Sisään · Valopaja');
 await tap('#use');await frame();assert(await p.isHidden('#koeRead')&&await p.isHidden('#talk'));
 assert.match(await p.textContent('#place13'),/Painosali/);
 for(const [key,kind] of [['1','maila'],['2','linko'],['3','puukko'],['0','empty']]){
   await p.keyboard.press(key);await frame();assert.equal(await p.getAttribute('#bag','data-kind'),kind)
 }
 await p.touchscreen.tap(580,215);await frame();await capture('hiekkalaatikko');
 await tap('#use');await frame();assert(await p.isVisible('#koeRead'));await intact();
 console.log(kit?'WebKit':'Chromium','Suksipajan seinä, E, 1,62 ja 1,58 m, Hiekkalaatikko, kävely, reppu ja paluu OK')
}).catch(e=>{console.error(e);process.exitCode=1})
