// Avaa pelin normaalista Vapaa- ja Tarina-valikosta puhtaassa selainprofiilissa.
// Pelikelloa ohjataan kerroskokeen tavoin, selaimen tapahtumia ja kuvan latausta ei pysäytetä.
'use strict';
const assert=require('node:assert/strict');
require('./kerrokset12-selain.cjs')(async({p,kit,tap,frame,capture,home,run,intact,hidden,visible,outside,point})=>{
 const mark='#inspectMark',view='#inspectView',image=view+' img',close=view+' form button';
 const shown=async q=>p.locator(q).waitFor({state:'visible',timeout:15000});
 const stopped=()=>p.evaluate(()=>({
   x:sim.P.x,z:sim.P.z,t:sim.t,a:sim.P.a,hp:sim.P.hp,cam:sim.C.c,mode:sim.cam,
   walkers:sim.walkers.map(o=>[o.x,o.z]),calls
 }));
 const fit=async()=>assert(await p.evaluate(()=>['#inspectView figure','#inspectView form button'].every(q=>{
   const b=document.querySelector(q).getBoundingClientRect();
   return b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&b.height>=44
 })));
 const closed=async()=>{
   await hidden(view);await p.locator(image).waitFor({state:'detached',timeout:4000});
   await intact()
 };
 let fetches=0,release;
 const blocked=new Promise(done=>release=done);
 await p.route('**/tarkastelu/vedos.svg',async route=>{
   fetches++;
   if(fetches===2)return route.fulfill({status:404,body:''});
   if(fetches===1){await blocked;return route.abort().catch(()=>{})}
   return route.continue()
 });
 await run('hki',false,0);await frame();
 await shown(mark);assert.equal(fetches,0);
 assert(await p.evaluate(()=>sim.W.props.some(o=>o.m==='paper'&&o.x===368.7&&o.z===203.5)));
 const start=await stopped();
 // Hidas pyyntö ei lukitse peliä. Vanha kosketus ei saa herätä palattaessa.
 const touch=(type,x)=>p.dispatchEvent('#pad',type,{pointerId:77,pointerType:'touch',clientX:x,clientY:300,button:0});
 await touch('pointerdown',90);await touch('pointermove',60);
 // Koe ennen ensimmäistä onnistumista, koska selain voi säilyttää puretun kuvan muistissa.
 try{
   await tap(mark);await shown('#inspectStatus');
   await p.locator('#inspectRetry').waitFor({state:'visible',timeout:35000});
   await frame();assert.deepEqual(await stopped(),start);
   await tap(close);await closed()
 }finally{release()}
 await touch('pointermove',45);await frame();await touch('pointerup',45);
 const resumed=await stopped();
 assert.deepEqual([resumed.x,resumed.z,resumed.a],[start.x,start.z,start.a]);
 console.log('Aikakatkaisu, sulkeminen ja viivästynyt kosketus OK');
 await tap(mark);await shown('#inspectRetry');assert.equal(fetches,2);
 await frame();assert.deepEqual(await stopped(),resumed);await capture('virhe');
 await tap('#inspectRetry');await shown(image);await fit();
 assert.equal(fetches,3);await tap(close);await closed();assert.deepEqual(await stopped(),resumed);
 for(const [w,h] of [[320,568],[390,844],[844,390],[568,320]]){
   const reduced=w===390||w===568;
   await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
   await p.setViewportSize({width:w,height:h});await frame();await shown(mark);
   const pos=await stopped();await capture('aukio'+w);
   await tap(mark);await shown(image);await fit();await capture('lahikuva'+w);
   const info=await p.locator(image).evaluate(el=>[el.naturalWidth,getComputedStyle(el).animationName,el.alt]);
   assert(info[0]>=1000);assert.equal(info[1],reduced?'none':'inspectDrift');assert.match(info[2],/kortti/);
   await p.keyboard.down('w');await p.keyboard.press('KeyC');await p.keyboard.press('KeyM');
   await p.touchscreen.tap(w/2,h/2);await frame();await shown(image);
   assert.deepEqual(await stopped(),pos);
   if(w===390)await outside();else if(w===568)await p.keyboard.press('Escape');else await tap(close);
   await closed();assert.deepEqual(await stopped(),pos);
   // Pitkä painallus ei saa jatkaa liikkumista näppäimen automaattitoistosta.
   await p.keyboard.down('w');await frame();await p.keyboard.up('w');
   const after=await stopped();assert.deepEqual([after.x,after.z,after.a],[pos.x,pos.z,pos.a]);assert(after.t>pos.t);
   console.log(w,h,'kuva, liikeasetus, tauko ja paluu OK')
 }
 await p.setViewportSize({width:390,height:844});await frame();
 await tap(mark);await shown(image);const before=await stopped();
 await p.setViewportSize({width:844,height:390});await frame();await fit();assert.deepEqual(await stopped(),before);
 await tap(close);await closed();await frame();
 await tap('#bag');await frame();await hidden(mark);await p.touchscreen.tap(535,135);await hidden('#pack');await frame();await shown(mark);
 await tap('#drive');await frame();assert.equal(await p.evaluate(()=>sim.car.riding()),true);await hidden(mark);
 await tap('#drive');await frame();assert.equal(await p.evaluate(()=>sim.car.riding()),false);
 await p.keyboard.down('a');for(let i=0;i<6;i++)await frame();await p.keyboard.up('a');await frame();await hidden(mark);
 assert(await p.evaluate(()=>Math.hypot(sim.P.x-368.7,sim.P.z-203.5)>2.8));
 await home();await run('hki',true);await frame();await shown(mark);
 await tap(mark);await shown(image);await tap(close);await closed();
 await point('Sisään · Valopaja');await frame();await hidden(mark);
 console.log('OK',kit?'WebKit':'Chromium','Vapaa, Tarina, virhe ja uusi yritys, kääntö, reppu, auto, etäisyys, sisätila ja V1')
}).catch(e=>{console.error(e);process.exitCode=1})
