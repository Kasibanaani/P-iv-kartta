// Tyhjä selainprofiili, kummankin pelitilan tavallinen aloitus. Pitkien kävelyjen
// välissä moottorille annetaan ohjaussyöte pienin askelin ilman välipiirtoja.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
require('./kerrokset12-selain.cjs')(async({
 p,kit,tap,btn,visible,hidden,frame,outside,capture,doc,intact,home,run,point,state,closeTime
})=>{
 const tag='hki-valopaja/paja',old='hki3-ita/paperi';
 const portrait=async on=>{await p.setViewportSize(on?{width:kit?390:320,height:kit?844:568}:{width:844,height:390});await frame()};
 async function camera(n){
   if(await p.getAttribute('#turn','data-auto')!==String(n))await tap('#turn');
   await frame();assert.equal(await p.evaluate(()=>Number(sim.cam)),n)
 }
 const move=async(x,z)=>{
   const result=await p.evaluate(([x,z])=>{
     const a=sim.trip.person;
     for(let i=0;i<600;i++){
       const dx=x-a.x,dz=z-a.z,h=Math.hypot(dx,dz);
       if(h<.01)return true;
       sim.step(Math.min(1/60,h/3.25),{lx:dx/h,ly:-dz/h})
     }
     return [a.x,a.z]
   },[x,z]);assert.equal(result,true,JSON.stringify({x,z,result}));await frame()
 };
 const inspect=async(label,name)=>{
   await frame();const m=await p.evaluate(()=>{
     window.nextFrame(t12+=48);
     const gl=Gfx.gl,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,rgba=new Uint8Array(w*h*4);
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
     const a=sim.trip.person,[u,v]=Gfx.project(a.x,.85,a.z),k=Gfx.size.scale/devicePixelRatio;
     let dark=0;
     for(let i=0;i<rgba.length;i+=4)if(rgba[i]+rgba[i+1]+rgba[i+2]<9)dark++;
     return {room:sim.trip.inside.id,scale:Gfx.PPU,dark:dark/(w*h),lost:gl.isContextLost(),error:gl.getError(),
       x:.5+u*k/innerWidth,y:.5+v*k/innerHeight,area:document.querySelector('#place13').textContent}
   });
   assert.equal(m.room,tag);
   assert(m.area.includes(label)&&m.scale>14&&m.scale<=21.001&&!m.lost&&!m.error&&m.dark<.01,JSON.stringify(m));
   assert(m.x>.16&&m.x<.84&&m.y>.25&&m.y<.75,JSON.stringify(m));
   await frame();await capture(name);console.log(name,label,m.scale.toFixed(2),'px/m, musta osuus',m.dark)
 };
 const pin=async n=>{
   await frame();
   const a=await p.evaluate(n=>{
     const pins=[...document.querySelectorAll('#marks11 button:not([hidden])')],s=Gfx.size.scale/devicePixelRatio;
     const [u,v]=Gfx.project(n.place.rx,0,n.place.rz),b=pins[0]?.getBoundingClientRect();
     return {ids:pins.map(b=>b.dataset.note),dx:b?.x+21-s*(Math.ceil(innerWidth/s)/2+u),
       dy:b?.y+22+48-s*(Math.ceil(innerHeight/s)/2+v)}
   },n);
   assert.deepEqual(a.ids,[n.id]);assert(Math.hypot(a.dx,a.dy)<1,JSON.stringify(a))
 };
 const write=async(text,id)=>{
   await tap('#writeHere');await visible('#noteText');await p.selectOption('#noteZone',id);
   await p.fill('#noteText',text);await outside();await hidden('#desk');
   const n=(await doc()).notes.at(-1);assert.equal(n.text,text);assert.equal(n.place.room,tag);
   assert.equal(n.place.zone||'',id);await pin(n);return n
 };
 const legacy=async()=>{
   await frame();assert.equal((await state()).room,old);
   for(const wide of [false,true]){
     await portrait(!wide);
     for(const a of [0,1]){
       await camera(a);assert(await p.evaluate(()=>Gfx.PPU>14&&Gfx.PPU<=21.001));assert(!(await state()).error)
     }
   }
   await tap('#use');await frame();assert(!(await state()).room);await intact()
 };
 for(const story of [false,true]){
   await p.setViewportSize({width:844,height:390});await run('hki',story,0);await frame();await camera(0);
   if(story)await point('Sisään · Valopaja');
   else{
     await capture('lahto');
     await p.keyboard.down('w');for(let i=0;i<4;i++)await frame();await p.keyboard.up('w');await frame();
     await visible('#use');assert.equal(await p.textContent('#use'),'Sisään · Valopaja');await tap('#use')
   }
   const mode=story?'tarina':'vapaa';
   await inspect('Painosali',mode+'-ovi');
   await move(10,18);await inspect('Painosali',mode+'-sali');
   await camera(1);await inspect('Painosali',mode+'-auto');await portrait(true);await inspect('Painosali',mode+'-pysty');
   await camera(0);await move(10,11.04);await inspect('Painosali',mode+'-kynnys');
   await move(10,10.96);await inspect('Yhdyskäytävä',mode+'-yli');
   await move(10,9.5);await inspect('Yhdyskäytävä',mode+'-kaytava');
   await move(10,4);await move(8.45,4);await inspect('Ateljee',mode+'-ateljee');
   if(story){
     await tap('#mini');await btn('Kerroskartta');await hidden('#desk');await visible('#panel canvas');
     assert.match(await p.textContent('#section'),/Ateljee/);await capture('kartta');
     await outside();await hidden('#veil');await frame()
   }
   const n=story?await write('Koe A','ateljee'):null;
   await move(7.05,4);if(story)await pin(n);
   await move(6.95,4);if(story)assert.equal(await p.locator('#marks11 button:visible').count(),0);
   await move(5.55,4);await inspect('Kahvihuone',mode+'-kahvi');
   const m=story?await write('Koe B',''):null;
   await portrait(false);await camera(1);await inspect('Kahvihuone',mode+'-vaaka');
   if(story)await pin(m);
   await camera(0);
   if(story){
     for(const [pitch,zoom] of [[45,9],[90,18],[62,14]]){
       await tap('#pause');await btn('Ohjaus ja asetukset');
       for(const [min,value] of [[45,pitch],[9,zoom]])await p.locator('.sliders input[min="'+min+'"]').evaluate((i,v)=>{
         i.value=v;for(const key of ['input','change'])i.dispatchEvent(new Event(key,{bubbles:true}))
       },value);
       await outside();await hidden('#veil');await pin(m);
       const scale=await p.evaluate(()=>Gfx.PPU);
       assert(scale>=zoom&&scale<=Math.max(21.01,zoom*1.55),String(scale));
       await capture('zoom-'+zoom)
     }
     await move(8.1,4);await pin(n);await capture('lappu');await move(5.6,4);await pin(m);
     await tap('#pause');await btn('Muistilaput');assert.equal(await p.locator('#page [data-note]').count(),2);
     await closeTime()
   }
   await move(3.5,4);await move(3.5,9.5);await move(10,9.5);await move(10,24.55);
   await tap('#use');await frame();assert(!(await state()).room);await intact();
   if(!story){
     assert.equal(await doc(),null);
     // Erillinen Vapaa-regressio vanhalla huoneella (ei karttasiirtymää tässä tilassa).
     await p.evaluate(id=>sim.trip.enter(sim.trip.find(id)),old);
     await legacy();await home();continue
   }
   const saved=await doc();assert.equal(saved.notes.length,2);
   assert.equal(n.place.rz,m.place.rz);assert(n.place.rx>7&&m.place.rx<7);
   await p.reload();await visible('#bag');await intact();assert.deepEqual(await doc(),saved);
   await tap('#pause');await btn('Tarinan tiedosto');
   const [file]=await Promise.all([p.waitForEvent('download'),btn('Lataa JSON')]);
   const bytes=fs.readFileSync(await file.path());assert.deepEqual(JSON.parse(bytes.toString()),saved);
   await p.fill('#importText',JSON.stringify({...saved,notes:[]}));await btn('Tarkista teksti');await btn('Korvaa aineisto');
   assert.equal((await doc()).notes.length,0);
   await p.setInputFiles('#importFile',{name:'koe.json',mimeType:'application/json',buffer:bytes});
   await btn('Korvaa aineisto');assert.deepEqual(await doc(),saved);await closeTime();
   for(const t of [m,n]){
     await tap('#pause');await btn('Muistilaput');await tap('#page [data-note="'+t.id+'"]');
     assert.equal(await p.inputValue('#noteText'),t.text);await btn('Siirry paikalle');await pin(t)
   }
   await point('Sisään · Paperikauppa Raita');await legacy();await home()
 }
 console.log('OK',kit?'WebKit':'Chromium','Vapaa, Tarina, molemmat kamerat, kynnykset, laput, JSON, vanha huone ja V1')
}).catch(e=>{console.error(e);process.exitCode=1})
