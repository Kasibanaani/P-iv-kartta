// WEBKIT=1 valitsee WebKitin. LIVE_CLOCK=1 jättää myös pelin ruutukellon käyntiin.
// Paikallinen oikea peli, synteettiset V1-suojamerkit, ei pelin sisäisen tilan muokkausta.
'use strict';
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,name.slice('/laituri11/'.length)||'index.html');
 if(!name.startsWith('/laituri11/')||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
   res.writeHead(404);return res.end()
 }
 res.setHeader('Content-Type',({'js':'text/javascript','json':'application/json','html':'text/html','svg':'image/svg+xml'}[file.split('.').pop()]||'application/octet-stream')+'; charset=utf-8');
 fs.createReadStream(file).pipe(res)
});
const kit=process.env.WEBKIT==='1',shot=process.env.SHOTS;
const sizes=[{width:320,height:568},{width:844,height:390},{width:390,height:844}];
async function test(b,scenario){
 const url=process.env.LAUNCH_URL||'http://127.0.0.1:'+server.address().port+'/laituri11/';
 const mobile=!process.env.DESKTOP;
 const p=await b.newPage({viewport:sizes[0],hasTouch:mobile,isMobile:mobile});
 p.setDefaultTimeout(Number(process.env.PW_TIMEOUT)||240000);
 // Piirrä yksi kehys kerrallaan myös hitaalla ohjelmistopiirrolla (kuten valikot9).
 if(!process.env.LIVE_CLOCK)await p.addInitScript(()=>{
   const native=requestAnimationFrame.bind(window);
   window.calls=0;window.warm=0;
   const proto=WebGL2RenderingContext.prototype,draw=proto.drawElementsInstanced,lights=proto.uniform3fv;
   proto.drawElementsInstanced=function(...a){window.calls++;return draw.apply(this,a)};
   proto.uniform3fv=function(l,v){if(v?.length>6&&v[0]>0)window.warm++;return lights.apply(this,arguments)};
   document.addEventListener('DOMContentLoaded',()=>{
     const mod=globalThis.LautturiBotit,create=mod.create;
     mod.create=(s,...args)=>{window.sim=s;return create(s,...args)}
   });
   window.requestAnimationFrame=f=>f.name==='tick'?(window.nextFrame=f,0):native(f)
 });
 const frame=async()=>{if(!process.env.LIVE_CLOCK)await p.evaluate(async()=>{
   // Anna WebKitin näyttää myös WebGL-pinta ennen kuvakaappausta.
   for(let i=0;i<2;i++)await new Promise(done=>requestAnimationFrame(t=>{window.nextFrame(window.t12=Math.max((window.t12||0)+48,t));done()}))
 })};
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
 let mouse=false;
 const tap=async q=>{
   const l=typeof q==='string'?p.locator(q):q;
   if(mouse)await l.click();else await l.tap()
 };
 const btn=name=>tap(p.getByRole('button',{name,exact:true}).first());
 const visible=q=>p.locator(q).waitFor({state:'visible'});
 const hidden=q=>p.locator(q).waitFor({state:'hidden'});
 const capture=async name=>{if(shot)await p.screenshot({path:shot+'-'+name+'.png'})};
 const title=()=>visible('#free:enabled');
 const k='lautturi:tarinastudio:1';
 const doc=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 const old=['laituri11:v1','laituri11:koe:hki:v1','laituri11:koe:tre:v1','laituri11:koe:jyv:v1','lautturi:vapaa:valinnat:1'];
 const seeds=old.map((key,i)=>[key,JSON.stringify({ver:1,stage:i})]);
 const intact=async()=>assert.deepEqual(await p.evaluate(keys=>keys.map(k=>[k,localStorage.getItem(k)]),old),seeds);
 const at=async(x,y)=>mouse?p.mouse.click(x,y):p.touchscreen.tap(x,y);
 const outside=()=>at(3,12);
 const home=async()=>{await tap('#pause');await btn('Palaa alkuun');await title();await intact()};
 const run=async(city,story,amount=2)=>{
   await title();await tap(story?'#write':'#free');await tap('[data-city='+city+']');
   assert.equal(await p.locator('.levels11 button').count(),story?0:4);
   if(!story)await tap('[data-level="'+amount+'"]');
   await tap('#pickStart');await visible('#bag');await visible('#drive');await visible('#ride');await visible('#talk');
   assert.equal(await p.isVisible('#writeHere'),story);
   if(story)assert.doesNotMatch(await p.textContent('#goal'),/\d+\/\d+/);
   await intact();console.log(story?'Tarina':'Vapaa',city,'reppu, kulkijat, molemmat ajoneuvot ja V1 OK')
 };
 const showTime=async()=>{await tap('#pause');await btn('Aikajana');await p.locator('.steps11').waitFor({state:'attached'})};
 const closeTime=async()=>{await outside();await hidden('#desk');await hidden('#veil')};
 const samples={hki:['Kalliorinteen sairaala','Aallonsillan sairaala'],tre:['Kauppahuone Kudelma'],jyv:['Forum · Lasipiha','Matkakeskus ·']};
 const state=()=>p.evaluate(()=>{
   const r=sim.trip,i=r.inside,a=r.person||sim.P,gl=document.getElementById('c').getContext('webgl2');
   return {room:i?.id,level:i?.level,x:a.x,z:a.z,cx:sim.C.x,cz:sim.C.z,calls,light:warm,error:gl.getError(),lost:gl.isContextLost(),floors:r.levels().map(o=>o.levelLabel),stairs:i?.stairs}
 });
 const check=async indoor=>{
   const start=await state();await frame();const q=await state();
   assert(!q.lost&&!q.error&&q.calls>start.calls&&q.light>start.light,JSON.stringify(q));
   assert.equal(!!q.room,indoor);
   if(indoor){
     const shown=await p.evaluate(()=>{
       const r=sim.trip.inside,p=sim.trip.person;
       const [x,y]=Gfx.project(p.x,.85,p.z);
       const k=Math.max(1,Math.round(innerHeight*devicePixelRatio/176))/devicePixelRatio;
       return {label:r.levelLabel,place:document.getElementById('place13').textContent,
         wide:innerWidth>innerHeight,y:.5+y*k/innerHeight,x:.5+x*k/innerWidth,auto:sim.cam}
     });
     assert(shown.place.includes(shown.label),JSON.stringify(shown));
     if(shown.wide)assert(Math.abs(shown.x-.5)<.003&&Math.abs(shown.y-(shown.auto?2/3:.5))<.003,JSON.stringify(shown))
   }
   assert(Math.hypot(q.cx-q.x,q.cz-q.z)<1);
   return q
 };
 const point=async name=>{
   await tap('#mini');const label=await p.locator('#goPoint option').evaluateAll((o,n)=>o.find(v=>v.textContent.startsWith(n))?.textContent,name);
   assert(label,name);await p.selectOption('#goPoint',{label});await hidden('#desk')
 };
 const write=async(name,named)=>{
   await tap('#writeHere');await visible('#noteText');
   await p.selectOption('#noteZone',{index:named?1:0});await p.fill('#noteText',name);
   await outside();await hidden('#desk');const n=(await doc()).notes.at(-1);assert.equal(n.text,name);return n
 };
 const climb=async level=>{
   const before=await state();assert.match(await p.textContent('#use'),/Portaat/);
   await tap('#use');await btn(before.floors[level]);await hidden('#veil');
   const a=await check(true);assert.equal(a.level,level);assert.deepEqual([a.x,a.z],a.stairs);return a
 };
 try{
   await p.goto(url);await title();
   await p.evaluate(a=>a.forEach(([k,v])=>localStorage.setItem(k,v)),seeds);
   if(scenario){
     await scenario({p,kit,tap,btn,visible,hidden,frame,outside,capture,doc,intact,home,run,point,state,showTime,closeTime});
     await intact();assert.deepEqual(errors,[]);return
   }
   const cities=(process.env.AREAS||'hki,tre,jyv').split(',');
   for(const [j,city]of cities.entries()){
     const size=sizes[(j+(kit?2:0))%3];
     await p.setViewportSize(size);const start=Date.now();await run(city,true);
     await p.waitForFunction(()=>window.sim&&window.nextFrame);
     console.log(city,size,'lataus ms',Date.now()-start);
     for(const [i,name]of samples[city].entries()){
       if(i)await p.setViewportSize(sizes[1]);
       await point('Ovelle · '+name);
       const street=await check(false);await visible('#use');
       assert((await p.textContent('#use')).includes(name),await p.textContent('#use'));
       await capture(city+i+'-katu');await tap('#use');
       const ground=await check(true);assert.equal(ground.level,0);assert(ground.floors.length>=4);
       console.log(name,'katu → katutaso',ground.room,ground.floors.length,'kerrosta');
       await capture(city+i+'-sisalla');
       const key=/Kalliorinteen/.test(name)?'d':'w';
       await p.keyboard.down(key);await frame();await frame();await p.keyboard.up(key);await frame();
       const moved=await state();assert(Math.hypot(moved.x-ground.x,moved.z-ground.z)>.06,JSON.stringify(moved));
       assert(Math.hypot(moved.cx-ground.cx,moved.cz-ground.cz)>.02);
       await tap('#mini');await btn('Kerroskartta');await hidden('#desk');await visible('#panel canvas');
       await outside();await hidden('#veil');assert.equal((await state()).room,ground.room);
       await tap('#mini');await btn('Portaiden luo');await hidden('#desk');await check(true);
       const a=await climb(1);
       await tap('#mini');assert.equal(await p.getByRole('button',{name:'Ulos kadulle'}).count(),0);await outside();
       const first=await write('Koe '+name+' A',true);
       await p.setViewportSize(sizes[j===1?0:1]);await frame();
       const z=await climb(a.floors.length-1);
       const second=await write('Koe '+name+' B',false);
       assert.equal(first.place.room,a.room);assert.equal(second.place.room,z.room);
       assert(first.place.zone&&!second.place.zone&&a.room!==z.room);
       for(const k of ['city','tile','x','z','rx','rz'])assert.equal(first.place[k],second.place[k],name+' '+k);
       assert.deepEqual([first.place.rx,first.place.rz],a.stairs);
       await capture(city+i+'-portaat');
       await showTime();await btn('+ Uusi vaihe');await p.fill('#stageTitle','Koe '+name);
       await btn('Lisää sijainti');await btn('Lisää oma paikka');await tap('#deskTrail>button');
       await btn('Lisää muistiinpano');
       for(const n of [first,second])await tap('#page [data-note="'+n.id+'"]');
       await tap('#deskTrail>button');await tap('#deskTrail>button');await closeTime();
       const saved=await doc(),stage=saved.stages.at(-1);
       assert.deepEqual(stage.noteIds,[first.id,second.id]);assert.equal(stage.places[0].room,z.room);
       await climb(0);await tap('#mini');await btn('Ulos kadulle');await check(false);
       console.log(name,'portaat ylös ja alas, kamera, valo, kaksi kerroslappua ja vaihe OK');
     }
     const saved=await doc();await p.reload();await visible('#bag');await intact();
     assert.deepEqual(await doc(),saved);
     await tap('#pause');await btn('Tarinan tiedosto');
     const [file]=await Promise.all([p.waitForEvent('download'),btn('Lataa JSON')]);
     const bytes=fs.readFileSync(await file.path());assert.deepEqual(JSON.parse(bytes.toString()),saved);
     await p.fill('#importText',JSON.stringify({...saved,notes:[],stages:[]}));await btn('Tarkista teksti');await btn('Korvaa aineisto');
     assert.equal((await doc()).notes.length,0);
     await p.setInputFiles('#importFile',{name:'koe.json',mimeType:'application/json',buffer:bytes});
     await btn('Korvaa aineisto');assert.deepEqual(await doc(),saved);
     await closeTime();await showTime();await tap(p.locator('.steps11 button').last());
     await tap(p.locator('.line11').nth(1).locator('button').first());
     assert.equal(await p.inputValue('#noteText'),saved.notes.at(-2).text);
     await btn('Siirry paikalle');const target=await check(true);
     assert.equal(target.room,saved.notes.at(-2).place.room);
     await home();console.log(city,'reload, vienti, tuonti ja paluu kerrokseen',saved.notes.length,'lappua OK')
   }
   await intact();assert.deepEqual(errors,[]);console.log('OK',b.browserType().name(),cities)
 }catch(e){
   console.error('Kohta',p.url(),await p.locator('body').innerText().then(t=>t.slice(-470)).catch(()=>''));console.error(e.message);await capture('virhe').catch(()=>{});throw e
 }
}
async function suite(scenario){
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 let b;
 try{
   b=await(kit?webkit:chromium).launch(kit?{executablePath:webkit.executablePath()}:{...(process.env.LAUNCH_URL&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{}),executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']});
   await test(b,scenario)
 }finally{await b?.close();server.close()}
}
module.exports=suite;
if(require.main===module)suite().catch(e=>{console.error(e);process.exitCode=1});
