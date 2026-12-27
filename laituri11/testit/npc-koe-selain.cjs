// Oikea peli ja sen painikkeet. Aja WEBKIT=1 tai Chromiumilla. SHOTS on valinnainen hakemisto.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),kit=process.env.WEBKIT==='1';
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,name.slice('/laituri11/'.length)||'index.html');
 if(!name.startsWith('/laituri11/')||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
   res.writeHead(404);return res.end()
 }
 res.setHeader('Content-Type',({js:'text/javascript',json:'application/json',html:'text/html'}[file.split('.').pop()]||'application/octet-stream')+'; charset=utf-8');
 fs.createReadStream(file).pipe(res)
});
async function check(browser){
 const url=process.env.LAUNCH_URL||'http://127.0.0.1:'+server.address().port+'/laituri11/';
 const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(Number(process.env.PW_TIMEOUT)||95000);
 // Valinnainen savukoe tavallisella pelikellolla ilman askellusta tai simulaation lukemista.
 if(process.env.ELAVA){
   await p.setViewportSize({width:390,height:844});
   await p.goto(url);await p.tap('#sandbox');await p.tap('[data-plan="katu"]');await p.tap('#pickStart');
   await p.locator('.koeResult').filter({hasText:'Kaikki lähtivät · 3/3'}).waitFor();
   await p.tap('#koeRead');await p.locator('.koeRead').waitFor();
   for(let i=0;i<3;i++){
     await p.tap('[data-actor="'+i+'"]');
     assert.match(await p.innerText('#body'),/Toimitettu .*poistunut/i)
   }
   assert.deepEqual(errors,[]);console.log('Elävä katu · kolme toimitusta ja poistumista ilman pelaajaa tavallisella pelikellolla OK');
   return
 }
 await p.addInitScript(()=>{
   const native=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='tick'?(window.nextFrame=f,0):native(f);
   // Lue syntynyt ele muuttamatta pelaajan tai NPC:n tilaa.
   Object.defineProperty(window,'LautturiToiminta',{configurable:true,set(rules){
     const create=rules.create;
     rules.create=(s,options)=>{const v=create(s,options);window.sim=s;window.gesture=()=>v.gesture?.kind;return v};
     Object.defineProperty(window,'LautturiToiminta',{configurable:true,writable:true,value:rules})
   }})
 });
 const frame=()=>p.evaluate(async()=>{
   for(let i=0;i<2;i++)await new Promise(ok=>requestAnimationFrame(t=>{window.nextFrame(t);ok()}))
 });
 const frames=n=>p.evaluate(n=>{
   const start=performance.now();
   for(let i=1;i<=n;i++)window.nextFrame(start+55*i)
 },n);
 // Pyyhkäisy pitää ehtiä pelin 270 ms eleikkunaan myös hitaalla ohjelmistopiirrolla.
 const swipe=async()=>{
   if(kit){
     await p.mouse.move(260,346);await p.mouse.down();await p.mouse.move(260,238);await p.mouse.up();
     return
   }
   const client=await p.context().newCDPSession(p),start=Date.now()/1000;
   const send=(type,y,delay)=>client.send('Input.dispatchTouchEvent',{
     type,timestamp:start+delay,touchPoints:y?[{id:1,x:260,y}]:[]
   });
   try{
     await send('touchStart',346,0);await send('touchMove',238,.08);await send('touchEnd',0,.12)
   }finally{await client.detach()}
 };
 const tap=async sel=>p.locator(sel).first().tap();
 const shot=async label=>{
   if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,(kit?'wk-':'ch-')+label+'.png')})
 };
 const visible=async sel=>p.locator(sel).first().waitFor({state:'visible'});
 const fits=async sel=>assert(await p.locator(sel).evaluate(el=>el.scrollWidth<=el.clientWidth+1),sel);
 const buttons=async()=>{
   const state=await p.locator('.koeTools button').evaluateAll(bs=>bs.map(b=>{
     const r=b.getBoundingClientRect();
     return r.width>=44&&r.height>=44&&[.12,.5,.88].every(t=>document.elementFromPoint(r.left+r.width*t,r.top+r.height*.5)===b)
   }));
   assert.deepEqual(state,[true,true,true])
 };
 const marks=['laituri11:v1','lautturi:tarinastudio:1','laituri11:koe:hki:v1'];
 const launch=async sel=>{
   await Promise.all([p.waitForNavigation({waitUntil:'domcontentloaded'}),tap(sel)]);
   await visible('#koeRead');await p.waitForFunction(()=>window.nextFrame);await frame();
   assert.equal(new URL(p.url()).searchParams.get('tila'),'hiekkalaatikko');
   assert.match(await p.title(),/Hiekkalaatikko/);assert(await p.locator('#writeHere').isHidden())
 };
 try{
   if(process.env.VUORO){
     await require('./vuoro-selain.cjs')({p,url,frame,tap,launch,shot,visible,fits});
     assert.deepEqual(errors,[]);return
   }
   await p.goto(url);await visible('#free');
   await p.evaluate(keys=>keys.forEach(k=>localStorage.setItem(k,'säilyy')),marks);
   await tap('#write');assert.equal(await p.locator('#chooseNPC').count(),0);
   await p.keyboard.press('Escape');await tap('#free');await fits('#picker');await shot('vapaa');
   await tap('[data-city="jyv"]');await tap('[data-level="1"]');
   await tap('#chooseNPC');await fits('#picker');
   assert.equal(await p.locator('[data-city="jyv"]').getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('#pickTag').textContent(),'Hiekkalaatikko');
   await tap('[data-city="tre"]');await tap('[data-plan="risti"]');
   assert.equal(await p.locator('#pickStart').innerText(),'Aloita koe');
   await tap('.koeLink');assert.equal(await p.locator('.levels11 button').count(),4);
   assert.equal(await p.locator('[data-city="tre"]').getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('[data-level="1"]').getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('#pickStart').innerText(),'Lähde liikkeelle');
   await p.keyboard.press('Escape');await tap('#sandbox');await fits('#picker');
   assert.equal(await p.locator('.koeLink').count(),0);
   await tap('[data-plan="palo"]');await tap('[data-city="tre"]');
   assert.equal(await p.locator('[data-plan="palo"]').getAttribute('aria-pressed'),'true');
   await tap('[data-city="hki"]');await tap('[data-plan="arki"]');
   await shot('koe');await launch('#pickStart');assert.match(p.url(),/koe=arki/);
   await buttons();await shot('aukio');console.log('Hiekkalaatikko ja oikotien paluu, 320 × 568 OK');
   await tap('#talk');await tap('[data-act="talk"]');await visible('.meetResult');
   await tap('[data-act="help"]');await visible('#koeRead');await frame();
   await tap('#koeRead');await visible('.koeRead');await fits('#body');
   assert.match(await p.locator('.koeRead').innerText(),/Yhdessä/i);
   const title=await p.locator('#section').textContent();
   for(let i=0;i<3;i++){
     await tap('[data-actor="'+i+'"]');assert.equal(await p.locator('.koeMeters div').count(),6);
     assert.equal(await p.locator('#section').textContent(),title)
   }
   await tap('.koeRow .primary');await tap('#koeFire');await frame();await tap('#koeBang');await frame();await shot('palo');
   await tap('#koeRead');await tap('[data-actor="1"]');await shot('arvio');
   assert.match(await p.locator('#body').innerText(),/Pamaus idässä/);
   assert.match(await p.locator('#body').innerText(),/Mitä Onni teki/);
   await tap('#body details summary');await visible('#body details[open]');await tap('.koeRow .primary');
   await tap('#koeFire');await tap('#koeFire');assert.equal(await p.locator('#koeFire').innerText(),'Tuli');
   for(const [width,height] of [[390,844],[430,932],[844,390],[568,320],[932,430],[820,1180],[1280,800],[1440,900]]){
     await p.setViewportSize({width,height});await frame();await buttons();
     if(width===844||width===568)await shot('vaaka-'+width);
     await tap('#koeRead');await fits('#body');await tap('.koeRow .primary')
   }
   console.log('9 näkymää, Tutki ja toimintopainikkeet OK');
   await tap('#pause');assert.match(await p.locator('#section').textContent(),/Hiekkalaatikko/);
   await tap('#body button:has-text("Tutki NPC")');
   await launch('#koeRestart');await tap('#koeRead');
   assert.doesNotMatch(await p.locator('#body').innerText(),/Tuli syttyi/);
   await launch('#koeSwap');assert.match(p.url(),/paikat=1/);
   await tap('#koeRead');await launch('#body button:has-text("Kaksi suuntaa")');assert.match(p.url(),/koe=risti/);
   assert.deepEqual(await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),marks),marks.map(()=>'säilyy'));

   // Palataan oikean aloituksen kautta kumpaankin tilaan. Käytetään vain pelin valikkoja.
   const home=async()=>{
     await tap('#pause');
     await Promise.all([p.waitForNavigation({waitUntil:'domcontentloaded'}),tap('#body button:has-text("Palaa alkuun")')]);
     await visible('#free')
   };
   const settings=async()=>{await tap('#pause');await tap('#body button:has-text("Pelikoe ja taidot")');await fits('#body')};
   await p.setViewportSize({width:320,height:568});
   await home();await tap('#free');await tap('[data-city="tre"]');
   await tap('#chooseNPC');await tap('[data-plan="arki"]');await launch('#pickStart');
   assert.equal(new URL(p.url()).searchParams.get('kaupunki'),'tre');
   await tap('#talk');await tap('[data-act=challenge]');await frame();await tap('#talk');
   await visible('[data-act=bind]');await shot('luovutus');await tap('[data-act=bind]');await frame();
   await tap('#talk');await visible('[data-act=release]');await tap('[data-act=release]');
   for(const story of [true,false]){
     await home();await tap(story?'#write':'#free');if(!story)await tap('[data-level="0"]');
     await Promise.all([p.waitForNavigation({waitUntil:'domcontentloaded'}),tap('#pickStart')]);
     await visible('#hearts.energy');await p.waitForFunction(()=>window.nextFrame);await frame();
     assert.equal(await p.locator('#koeRead').count(),0);
     const before=await p.getAttribute('#bag','data-kind');
     await tap('#bag');await visible('#rope');await shot(story?'reppu-tarina':'reppu-vapaa');
     await tap('#rope');assert.match(await p.innerText('#say'),/antautuneen/);
     assert.equal(await p.getAttribute('#bag','data-kind'),before);
     assert.equal(await p.locator('[data-act=bind]').count(),0);
     await tap('#bag');assert.match(await p.innerText('[data-kit="empty"]'),/Nyrkit ja potkut/);
     await tap('[data-kit="empty"]');await frame();
     assert.match(await p.innerText('#say'),/napautus.*pyyhkäisy/);
     await p.touchscreen.tap(244,306);await frame();
     assert.equal(await p.evaluate(()=>gesture()),'hand');
     await frames(14);
     await swipe();await frame();
     assert.equal(await p.evaluate(()=>gesture()),'kick');
     await frames(17);
     await settings();await shot(story?'tarina':'pelikoe');
     await tap('[data-skill=linko] button');assert.equal(await p.locator('[data-skill=linko] b').innerText(),'4/5');
     await tap('[data-power="35"]');await frame();
     assert.equal(await p.locator('#hearts').getAttribute('aria-valuenow'),'35');
     await settings();await p.locator('[data-power="12"]').nth(1).tap();await frame();
     await tap('#bag');await tap('#rope');await visible('[data-act=bind]');
     await tap('[data-act=bind]');await frame();
     await tap('#bag');await tap('#rope');await visible('[data-act=release]');
     await tap('[data-act=release]');await frame();
     await settings();await tap('#trialZombie');await frame();await settings();
     assert.equal(await p.locator('#trialZombie').innerText(),'Poista koezombi');
     await tap('#trialZombie');await frame();await settings();
     await tap('[data-power="12"]');await frame();await shot(story?'lepo-tarina':'lepo-vapaa');
     assert.equal(await p.locator('#hearts').getAttribute('aria-valuenow'),'12');
     assert(await p.locator('#talk').isHidden())
   }
   assert.deepEqual(await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),marks),marks.map(()=>'säilyy'));
   console.log('Tarina ja Vapaa · haaste, antautuminen, köysi, vapautus, aseeton ele, taidot, voimavara, lepo, koezombi ja tallenteet OK');
   await p.goto(url+'?tila=vapaa&kaupunki=hki&koe=risti');await visible('#koeRead');await frame();
   assert.match(await p.title(),/Hiekkalaatikko/);
   await tap('#koeRead');assert.equal(await p.locator('#heading').textContent(),'Kaksi suuntaa');
   await tap('.koeRow .primary');
   await p.keyboard.down('w');
   await p.evaluate(()=>{const now=performance.now();for(let i=1;i<=9;i++)window.nextFrame(now+i*52)});
   await p.keyboard.up('w');await frame();
   await visible('#use');assert.match(await p.textContent('#use'),/Sisään · Valopaja/);await tap('#use');await frame();
   assert(await p.locator('#koeRead').isHidden());assert.match(await p.textContent('#place13'),/Painosali/);
   await tap('#use');await frame();await visible('#koeRead');await buttons();
   assert.deepEqual(await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),marks),marks.map(()=>'säilyy'));
   console.log('Aiempi koelinkki, Valopaja ja paluu kokeeseen OK');
   assert.deepEqual(errors,[]);
   console.log(kit?'WebKit':'Chromium','· Hiekkalaatikko, Vapaan oikotie, puhe, apu, pamaus, tuli, tarkastelu, tauko, 9 kokoa, toisto, tehtävien ja tilanteen vaihto sekä tallenteiden eristys OK')
 }catch(e){
   console.error(p.url(),await p.locator('body').innerText().then(s=>s.slice(-460)).catch(()=>''));
   await shot('virhe');throw e
 }
}
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 let b;
 try{
   b=await(kit?webkit:chromium).launch(kit?{}:{...(process.env.LAUNCH_URL&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{}),executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
   await check(b)
 }finally{await b?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
