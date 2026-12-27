// Aja VUORO=1 node testit/npc-koe-selain.cjs. Käytä samaa valikkoa kuin peli.
'use strict';
const assert=require('node:assert/strict');
module.exports=async({p,url,frame,tap,launch,shot,visible,fits})=>{
 const state=()=>p.evaluate(()=>sim.walkers.map(q=>({name:q.name,x:q.x,z:q.z,
   done:q.work?.delivered,gone:q.offstage,loaded:q.work?.loaded,mode:sim.voima.state(q),
   strikes:q.spar?.answers,blocked:q.spar?.blocks,call:q.work?.heard?.name})));
 // Aja pelin normaalit simulaatioaskeleet. Piirrä vain vertailtavat ruudut.
 const forward=async seconds=>{
   await p.evaluate(sec=>{
     for(let i=0;i<sec*20;i++){
       for(let j=0;j<3;j++)sim.step(1/60,{});
       sim.people.step(.05)
     }
   },seconds);
   await frame();return state()
 };
 for(const [key,width,height] of [['kaksin',320,568],['jengi',844,390],['katu',390,844]]){
   await p.setViewportSize({width,height});await p.goto(url);await visible('#sandbox');
   await tap('#sandbox');await tap('[data-plan="'+key+'"]');await fits('#picker');
   assert.equal(await p.locator('[data-plan]').count(),6);
   await shot('valinta-'+key);await launch('#pickStart');
   assert.equal(new URL(p.url()).searchParams.get('koe'),key);
   const initial=await state();
   if(key==='kaksin'){
     assert.equal(initial[0].mode,'calm');await tap('#koeBang');await frame();
     assert.equal(await p.innerText('#koeBang'),'Rauha');
     const a=await forward(1);assert(a[0].z>initial[0].z);
     await p.touchscreen.tap(252,344);await frame();await shot('ottelu');
     const b=await forward(2.5);assert(b[0].strikes>0||b[0].blocked>0);
     await tap('#koeBang');await frame();assert.equal((await state())[0].mode,'calm');
     await tap('#koeRead');assert.match(await p.innerText('#body'),/Sovittiin rauha/);
     await launch('#koeSwap');assert.notEqual((await state())[0].name,initial[0].name)
   }else{
     if(key==='katu')assert(await p.evaluate(()=>sim.walkers.every(q=>q.x<sim.P.x-7)));
     const mid=await forward(key==='katu'?9:6);
     assert(mid.some(q=>q.loaded));assert(mid.every((q,i)=>Math.hypot(q.x-initial[i].x,q.z-initial[i].z)>.32));
     if(key==='jengi')assert.equal(mid.filter(q=>q.call).length,2);
     await shot('kantaa-'+key);
     const end=await forward(32);assert(end.every(q=>q.done&&q.gone));
     assert.match(await p.innerText('.koeResult'),/Kaikki lähtivät/);
     await shot('valmis-'+key);await tap('#koeRead');await fits('#body');
     for(let i=0;i<3;i++){
       await tap('[data-actor="'+i+'"]');
       assert.match(await p.innerText('#body'),/Toimitettu .*poistunut/i)
     }
     await shot('tulos-'+key)
   }
   console.log(key,width,height,'· valikko, toteutuneet teot, Tutki OK')
 }
}
