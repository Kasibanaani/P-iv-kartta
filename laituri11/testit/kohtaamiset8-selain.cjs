// WEBKIT=1 WIDTH=320 HEIGHT=568 SEED=0 node testit/kohtaamiset8-selain.cjs
// Valikot ja tallennusteksti kuten pelissä. Vakioi kuvakello ja arvonta.
// Toinen henkilö tavoitetaan siirtämällä koekävelijä hänen lähelleen.
'use strict';
const pw=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const {CHROMIUM,WEBKIT,WIDTH,HEIGHT,SHOTS,CITY='hki',SEED='0',SHORT}=process.env;
const width=+(WIDTH||390),height=+(HEIGHT||844),seed=+SEED;
const base='https://peli.test/laituri11/',key='laituri11:koe:'+CITY+':v1';
const name={hki:'Helsinki',tre:'Tampere',jyv:'Jyväskylä'}[CITY];
(async()=>{
 const b=await(WEBKIT==='1'?pw.webkit:pw.chromium).launch(WEBKIT==='1'?{executablePath:pw.webkit.executablePath()}:{executablePath:CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']});
 try{
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
 p.setDefaultTimeout(245000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route(base+'**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname.slice('/laituri11/'.length)||'index.html')}));
 await p.addInitScript(n=>{
   const frame=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='tick'?(window.nextFrame=f,0):frame(f);
   window.draw=()=>nextFrame(window.tm=(window.tm||performance.now()+80)+46);
   document.addEventListener('DOMContentLoaded',()=>{
     const bots=globalThis.LautturiBotit,create=bots.create;
     bots.create=(s,id,d)=>{window.sim=s;return create(s,id,d,{seed:n})};
   })
 },seed);
 const btn=label=>p.getByRole('button',{name:label,exact:true}).first().tap();
 const shot=async id=>{if(SHOTS)await p.screenshot({path:SHOTS+'-'+id+'.png'})};
 const tick=async(n=1)=>p.evaluate(n=>{for(let i=0;i<n;i++)draw()},n);
 const ready=async()=>{await p.waitForSelector('#bag:visible');await p.waitForFunction(()=>window.sim&&window.nextFrame);await tick()};
 const data=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).game,key);
 const story=()=>p.evaluate(()=>localStorage.getItem('laituri11:v1'));
 const act=id=>p.locator('[data-act="'+id+'"]').tap();
 const notes=()=>p.evaluate(()=>sim.people.journal());
 const clues=async()=>(await notes()).filter(r=>/:(rumour|notice)$/.test(r.id));
 const actor=()=>p.evaluate(()=>sim.people.near()?.id);
 const faces=()=>p.evaluate(()=>sim.walkers.map(n=>n.face));
 const kit=async name=>{await p.tap('#bag');await p.tap('[data-kit="'+name+'"]');await p.waitForSelector('#pack',{state:'hidden'});await tick()};
 const playing=()=>p.waitForSelector('#bar:visible');
 let start=null;
 if(!SHORT){
   await p.goto(base);await p.tap('#go');await p.tap('#pause');await btn('Valitse alue');start=await story();assert(start);await btn(name)
 }else await p.goto(base+'?alue='+CITY);
 await ready();
 assert.deepEqual(await notes(),[]);
 const armed=await faces();assert(armed.includes('fear')&&armed.includes('angry'));await shot('varuste');
 await kit('empty');assert((await data()).kokeilu.emptyHands);
 await p.keyboard.press('ArrowUp');await tick();assert(await p.evaluate(()=>!sim.attack&&!sim.aim&&!sim.P.cd));
 assert(!(await faces()).includes('fear'));await shot('tyhjat');
 await p.keyboard.press('0');assert(!(await data()).kokeilu.emptyHands);
 await kit('linko');await kit('empty');await p.keyboard.press('0');
 assert.equal((await data()).kokeilu.pack.kind,'linko');await kit('empty');
 console.log('OK',name,'varusteet, ilmeet, ei lyöntiä ja palautus');
 const who=await actor();assert(who);
 await p.tap('#talk');await shot('valinnat');await act('talk');await shot('vastaus');
 const first=await clues();assert.equal(first.length,1);assert.equal(first[0].kind,seed?'said':'seen');
 const role=(await data()).kokeilu.people.actors.find(a=>a.id===who).role;
 await btn('Päiväkirja');assert.equal(await p.locator('article.entry').count(),1);
 await btn('Rauhallinen kävely');await playing();assert((await data()).kokeilu.calm);
 if(!SHORT){
   await p.tap('#pause');await btn('Tallennus ja uusi peli');
   const exported=await p.locator('textarea').inputValue();assert.equal(JSON.parse(exported).game.kokeilu.people.v,2);
   await p.reload();await ready();assert.deepEqual(await clues(),first);
   assert(await p.evaluate(()=>sim.calm&&sim.emptyHands));
   await kit('maila');assert(!(await data()).kokeilu.calm);
   await p.tap('#pause');await btn('Tallennus ja uusi peli');
   await p.locator('textarea').fill(exported);
   p.once('dialog',d=>d.accept());
   await Promise.all([p.waitForEvent('load'),btn('Tuo teksti')]);await ready();
   const saved=(await data()).kokeilu;
   assert(saved.calm&&saved.emptyHands);assert.equal(saved.people.actors.find(a=>a.id===who).role,role);
   assert.deepEqual(await clues(),first);
   console.log('OK',name,'uudelleenlataus, vienti, muutettu tila, tuonti ja sama rooli',role)
 }
 await p.tap('#talk');await act('talk');assert.equal((await clues()).length,1);
 await act('help');await playing();
 await p.evaluate(()=>{for(let i=0;i<201;i++)sim.people.step(1/60,{gear:'none'})});await tick();
 assert((await notes()).some(n=>n.id.endsWith(':help')));
 await p.tap('#talk');await act('team');await playing();
 await p.evaluate(()=>{for(let i=0;i<201;i++)sim.people.step(1/60,{gear:'none'})});await tick();
 assert((await notes()).some(n=>n.id.endsWith(':team')));
 await p.evaluate(()=>{const a=sim.walkers[1];Object.assign(sim.P,{x:a.x,z:a.z+.3});sim.people.step(0,{gear:'none'})});await tick();
 assert.notEqual(await actor(),who);
 await p.tap('#talk');await act('talk');await btn('Päiväkirja');await shot('lahteet');
 const both=await clues();
 assert.equal(both.length,2);assert.equal(both[0].kind,seed?'seen':'said');
 assert.deepEqual(both[1],first[0]);assert(both[0].time>both[1].time);
 const book=await p.innerText('#body');assert.match(book,/ilmoituksen/);assert.match(book,/kuulopuhe/i);assert.match(book,/vahvistamatta/);
 assert.equal(await p.locator('[data-note$=":notice"]').count(),1);assert.equal(await p.locator('[data-note$=":rumour"]').count(),1);
 assert(await p.evaluate(()=>document.querySelector('#panel').scrollWidth<=document.querySelector('#panel').clientWidth+1));
 await btn('Jatka matkaa');await playing();await p.tap('#talk');await act('talk');assert.equal((await clues()).length,2);
 await btn('Takaisin kadulle');await playing();await kit('maila');assert(!(await data()).kokeilu.calm);
 assert.equal(await story(),start);assert.deepEqual(errors,[]);
 console.log('OK',b.browserType().name(),width,height,name,role,'molemmat lähteet, apu ja yhteinen tauko, eristys')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
