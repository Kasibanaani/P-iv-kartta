// WEBKIT=1 valitsee WebKitin. LIVE_CLOCK=1 jättää myös pelin ruutukellon käyntiin.
// Paikallinen oikea peli, ei tallenteiden syöttöä eikä pelin sisäisen tilan muokkausta.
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
 res.setHeader('Content-Type',({'js':'text/javascript','json':'application/json','html':'text/html'}[file.split('.').pop()]||'application/octet-stream')+'; charset=utf-8');
 fs.createReadStream(file).pipe(res)
});
const kit=process.env.WEBKIT==='1',shot=process.env.SHOTS;
const sizes=(process.env.SIZES||'320x568,390x844,844x390,820x1180,1280x800').split(',').map(o=>{const [width,height]=o.split('x').map(Number);return {width,height}});
async function test(b){
 const url='http://127.0.0.1:'+server.address().port+'/laituri11/';
 const p=await b.newPage({viewport:sizes[0],hasTouch:true,isMobile:true});
 p.setDefaultTimeout(Number(process.env.PW_TIMEOUT)||240000);
 // Piirrä yksi kehys kerrallaan myös hitaalla ohjelmistopiirrolla (kuten valikot9).
 if(!process.env.LIVE_CLOCK)await p.addInitScript(()=>{
   const native=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='tick'?(window.nextFrame=f,0):native(f)
 });
 const frame=async()=>{if(!process.env.LIVE_CLOCK)await p.evaluate(async()=>{
   // Anna WebKitin näyttää myös WebGL-pinta ennen kuvakaappausta.
   for(let i=0;i<2;i++)await new Promise(done=>requestAnimationFrame(t=>{window.nextFrame(t);done()}))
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
 const title=()=>visible('#go:enabled');
 const screen=async (size,q)=>{
   mouse=size.width>=1100;
   await p.setViewportSize(size);
   await p.waitForFunction(s=>innerWidth===s.width&&innerHeight===s.height,size);
   await visible(q);
   const result=await p.locator(q).evaluate(n=>{
     const items=[...n.querySelectorAll('button')].filter(e=>e.offsetWidth);
     return [n.scrollWidth<=n.clientWidth+1,items.filter(e=>{let r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||r.height<40}).map(e=>e.textContent)]
   });
   assert.deepEqual(result,[true,[]],q+' '+JSON.stringify({size,result}))
 };
 const saves=()=>p.evaluate(()=>['laituri11:v1',...['hki','tre','jyv'].map(s=>'laituri11:koe:'+s+':v1')].map(k=>localStorage.getItem(k)));
 const outside=async()=>{if(mouse)await p.mouse.click(3,12);else await p.touchscreen.tap(3,12);await hidden('#picker')};
 const home=async()=>{await btn('Palaa aloitukseen');await title();assert.equal(p.url(),url)};
 const check=async before=>assert.deepEqual(await saves(),before);
 try{
   await p.goto(url);console.log('Ladattu');await title();if(!process.env.MENUS)await frame();console.log('Käynnistetty');await capture('alku');
   const empty=await saves();assert(empty.every(v=>v===null));
   if(process.env.LEGACY==='1'){
     await tap('#train');await btn('Kehity alusta');await visible('#pause');await frame();
     await tap('#pause');await btn('Palaa alkuun');await title();await check(empty);
     console.log('Harjoituksen keskeytys ja paluu alkuun OK');
     await tap('#go');await tap('#pause');await btn('Valitse alue');
     const prior=(await saves())[0];assert(prior);await btn('Helsinki');
     await visible('#bag');await frame();await tap('#drive');await frame();await visible('#speed');
     await tap('#pause');await btn('Pelitilat');await title();
     const local=await saves();assert.equal(local[0],prior);assert.equal(JSON.parse(local[1]).game.ver,1);
     console.log('Helsinki · auto ja V1 tallessa');
     await tap('#free');await btn('Tyhjä');await tap('.toggles button:nth-child(5)');await tap('#pickStart');
     await visible('#ride');await frame();assert(!await p.isVisible('#drive'));
     await tap('#ride');await frame();await check(local);
     await p.reload();await visible('#ride');await frame();await tap('#pause');await home();await check(local);
     console.log('Vapaa · vain pyörä, uudelleenlataus ja tallenteiden eristys OK');
     await tap('#timeline');await tap('[data-phase=penkki]');await tap('#pickStart');
     await visible('#use');await frame();await tap('#pause');await home();await check(local);
     await tap('#areas');await btn('Helsinki');await visible('#speed');await frame();
     assert.equal((await saves())[0],prior);assert.deepEqual(errors,[]);
     console.log('OK',b.browserType().name(),'vaihekokeen keskeytys ja paluu omaan kaupunkiin autossa');
     return
   }
   for(const size of sizes){
     await screen(size,'#title');
     await tap('#free');await screen(size,'#picker');await btn('Tyhjä');await outside();
     await tap('#timeline');await screen(size,'#picker');
     assert(await p.locator('.phases [aria-pressed=true]').evaluate(n=>n===document.activeElement));
     await outside();
     console.log('Valikot',size.width,size.height)
   }
   await check(empty);assert.deepEqual(errors,[]);
   if(process.env.MENUS)return;
   await screen(sizes[0],'#title');await tap('#go');await tap('#pause');
   const before=await saves();assert.equal(JSON.parse(before[0]).game.stage,0);
   await btn('Pelitilat');await title();console.log('Tarina tallessa');
   await tap('#free');await btn('Kaikki');await capture('valinnat');
   await tap('#pickStart');await visible('#bag');await frame();await visible('#talk');await visible('#drive');await visible('#ride');
   await capture('vapaa');await check(before);
   for(const size of sizes){
     await screen(size,'#bar');
     await tap('#bag');await visible('#pack');
     if(mouse)await p.mouse.click(4,64);else await p.touchscreen.tap(4,64);
     await hidden('#pack');await tap('#pause');await screen(size,'#panel');
     if(mouse)await p.mouse.click(4,64);else await p.touchscreen.tap(4,64);
     await hidden('#veil');console.log('Pelinäkymä',size.width,size.height)
   }
   await tap('#pause');await btn('Muuta valintoja');await btn('Kohtaaminen');await tap('#pickStart');
   await p.waitForURL(/osat=00100/);console.log('Valittu kohtaaminen');await visible('#talk');await frame();
   for(const k of ['1','2','3','0','i','b','c'])await p.keyboard.press(k);
   for(const k of ['bag','drive','ride','pack'])assert(!await p.isVisible('#'+k),k);
   await tap('#talk');await visible('#veil');await capture('kohtaaminen');
   await p.mouse.click(4,64);await hidden('#veil');await tap('#pause');
   await check(before);
   await Promise.all([p.waitForEvent('load'),btn('Uusi yritys')]);await visible('#talk');
   assert(!await p.isVisible('#bag'));await tap('#pause');await home();
   await tap('#free');assert.equal(await p.locator('.toggles [aria-pressed=true]').textContent(),'Kulkijat');
   await btn('Takaisin');await check(before);
   console.log('Vapaa · valinnat, kohtaaminen, tausta, uusinta ja V1 OK');
   await screen(sizes[1]||sizes[0],'#title');
   await tap('#timeline');await capture('vaiheet');await tap('[data-phase=puhelu]');await tap('#pickStart');
   await visible('#use');await frame();await btn('Käytä puhelinta');
   await btn('”Äiti, se olen minä.”');await visible('#veil');
   assert.equal(await p.locator('#heading').textContent(),'Tiedän äänesi');await check(before);
   await Promise.all([p.waitForEvent('load'),btn('Kokeile toista valintaa')]);
   await btn('Käytä puhelinta');await btn('Pysy hiljaa ja kuuntele');
   assert.equal(await p.locator('#heading').textContent(),'Yksitoista');await capture('vastaus');
   await btn('Vaihda vaihetta');await tap('[data-phase=ratikka]');await tap('#pickStart');
   await p.waitForURL(/vaihe=ratikka/);await btn('Tutki ratikkaa');await btn('Lähde pääoville');
   await tap('#pause');await home();await check(before);
   assert.equal(await p.locator('#go').textContent(),'Jatka matkaa');
   await tap('#go');await tap('#pause');
   assert.equal(JSON.parse((await saves())[0]).game.stage,0);
   assert.deepEqual(errors,[]);
   console.log('OK',b.browserType().name(),'molemmat puhelut, vaiheen vaihto ja oikea tarina');
 }catch(e){
   console.error('Kohta',p.url(),await p.locator('body').innerText().then(t=>t.slice(-470)).catch(()=>''));await capture('virhe');throw e
 }
}
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 let b;
 try{
   b=await(kit?webkit:chromium).launch(kit?{executablePath:webkit.executablePath()}:{executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']});
   await test(b)
 }finally{await b?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
