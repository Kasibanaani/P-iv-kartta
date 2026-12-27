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
 res.setHeader('Content-Type',({'js':'text/javascript','json':'application/json','html':'text/html'}[file.split('.').pop()]||'application/octet-stream')+'; charset=utf-8');
 fs.createReadStream(file).pipe(res)
});
const kit=process.env.WEBKIT==='1',shot=process.env.SHOTS;
const sizes=(process.env.SIZES||'320x568,390x844,430x932,568x320,844x390,932x430,820x1180,1280x800,1440x900').split(',').map(o=>{const [width,height]=o.split('x').map(Number);return {width,height}});
async function test(b){
 const url=process.env.LAUNCH_URL||'http://127.0.0.1:'+server.address().port+'/laituri11/';
 const mobile=!process.env.DESKTOP;
 const p=await b.newPage({viewport:sizes[0],hasTouch:mobile,isMobile:mobile});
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
 const title=()=>visible('#free:enabled');
 const screen=async (size,q)=>{
   mouse=!mobile||size.width>=1100;
   await p.setViewportSize(size);
   await p.waitForFunction(s=>innerWidth===s.width&&innerHeight===s.height,size);
   await visible(q);
   // Pelikello on pysäytetty. Piirrä kohdemerkki uuteen sijaintiin vasta koon vaihduttua.
   if(q==='#bar')await frame();
   const result=await p.locator(q).evaluate(n=>{
     const items=[...n.querySelectorAll('button')].filter(e=>e.offsetWidth);
     return [n.scrollWidth<=n.clientWidth+1,items.filter(e=>{let r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||r.height<40}).map(e=>e.textContent)]
   });
   assert.deepEqual(result,[true,[]],q+' '+JSON.stringify({size,result}))
 };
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
 const mapPoint=async(x,y)=>{
   const b=await p.locator('#studioMap').boundingBox();return at(Math.round(b.x+b.width*x),Math.round(b.y+b.height*y))
 };
 const note=async text=>{
   await tap('#writeHere');await p.fill('#noteText',text);await outside();await hidden('#desk');
   assert.equal((await doc()).notes.at(-1).text,text)
 };
 const showTime=async()=>{await tap('#pause');await btn('Aikajana');await p.locator('.steps11').waitFor({state:'attached'})};
 const back=()=>tap('#deskTrail>button');
 const closeTime=async()=>{await outside();await hidden('#desk');await hidden('#veil')};
 const saveNames=['Kaupunki <testi> & ää','Toinen lappu','Sisällä'];
 try{
   await p.goto(url);await title();console.log('Aloitus',b.browserType().name());
   await p.evaluate(a=>a.forEach(([k,v])=>localStorage.setItem(k,v)),seeds);
   assert.deepEqual(await p.locator('#title button').evaluateAll(a=>a.map(n=>n.getAttribute('aria-label'))),['Vapaa','Tarina','Hiekkalaatikko']);
   const cities=(process.env.CITIES11||'hki,tre,jyv').split(',');
   for(const size of sizes){
     await screen(size,'#title');
     const ready=await p.locator('#launch button').evaluateAll(a=>a.every(b=>{
       const r=b.getBoundingClientRect();
       return r.top>=0&&r.bottom<=innerHeight+1&&r.height>=44&&b.scrollWidth<=b.clientWidth+1
     }));
     assert(ready,'Kolme aloitusvalintaa näkymässä '+size.width);
     if(shot&&size.width===568)await capture('aloitus-vaaka');
     await tap('#free');await screen(size,'#picker');
     if(shot&&size.width===320)await capture('oikotie');
     await outside();await hidden('#picker');
     await tap('#write');await screen(size,'#picker');await outside();await hidden('#picker');
     await tap('#sandbox');await screen(size,'#picker');
     const plans=p.locator('#picker [data-plan]');
     assert.deepEqual(await plans.evaluateAll(bs=>bs.map(b=>[b.dataset.plan,b.textContent.trim()]).sort()),[
       ['arki','Tavallinen päivä'],['jengi','Jengikohtaaminen'],['kaksin','Ihminen vastaan ihminen'],
       ['katu','Elävä katu'],['palo','Sama tulipalo'],['risti','Kaksi suuntaa']
     ]);
     assert.deepEqual(await plans.evaluateAll(bs=>bs.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.plan)),['arki']);
     assert.equal(await p.locator('#pickStart').innerText(),'Aloita koe');
     assert.equal(await p.locator('#picker [data-level]').count(),0);
     if(shot&&[320,568,844].includes(size.width))await capture('hiekka-'+size.width);
     await outside();await hidden('#picker')
   }
   await screen(sizes[0],'#title');
   if(shot){await frame();await capture('alku')}
   if(process.env.MENUS){assert.deepEqual(errors,[]);console.log('Kolme aloitusvalintaa OK',sizes.length);return}
   // Ensin testataan kirjoittaminen tavallisesta aloituksesta.
   await run(cities[0],true);
   if(process.env.PEUKALO){
     await require('./peukalo13.cjs')({p,kit,sizes,tap,at,btn,outside,visible,hidden,screen,capture,frame});
     await intact();assert.deepEqual(errors,[]);return
   }
   await note(saveNames[0]);
   const first=(await doc()).notes[0];assert.equal(first.place.city,cities[0]);
   await frame();await visible('#marks11 button');
   if(shot)await capture('lappu');
   await tap('#marks11 button');assert.equal(await p.inputValue('#noteText'),first.text);await outside();await hidden('#desk');
   await tap('#mini');await visible('#studioMap');await btn('Lähennä');await btn('Loitonna');
   const canvas=await p.locator('#studioMap').boundingBox();
   await p.mouse.move(canvas.x+50,canvas.y+50);await p.mouse.down();await p.mouse.move(canvas.x+120,canvas.y+72,{steps:5});await p.mouse.up();
   await visible('#studioMap');await outside();await hidden('#desk');
   await tap('#writeHere');assert((await p.locator('.where11').textContent()).includes('('+Math.round(first.place.x)+', '+Math.round(first.place.z)+')'));
   await outside();await hidden('#desk');assert.equal((await doc()).notes.length,1);
   await tap('#mini');await visible('#studioMap');await btn('Koko kartta');await mapPoint(.5,.5);
   if(cities[0]==='hki'){
     // Laajennetun L-muotoisen kartan keskipiste jää pelialueen ulkopuolelle.
     assert.equal(await p.textContent('#mapHint'),'Valitse kohta kartan sisältä.');
     assert.deepEqual(await doc().then(d=>d.notes),[first]);
     const [u,v]=await p.locator('#studioMap').evaluate(n=>{
       const b=n.getBoundingClientRect(),w=n.clientWidth,h=n.clientHeight;
       const scale=Math.min((w-10)/4000,(h-10)/3000);
       return [b.left+n.clientLeft+w/2+500*scale,b.top+n.clientTop+h/2+1051.4*scale]
     });
     await at(Math.round(u),Math.round(v))
   }else if(await p.isVisible('#desk'))await mapPoint(.57,.48);
   await hidden('#desk');await note(saveNames[1]);
   const second=(await doc()).notes[1];assert.notDeepEqual(first.place,second.place);
   await tap('#mini');await p.selectOption('#goPoint','0');await hidden('#desk');await note(saveNames[2]);
   assert((await doc()).notes[2].place.room);
   await tap('#mini');await btn('Ulos kadulle');
   console.log('Lappu, paluu, karttasiirtymä, vedon esto ja sisätila OK');
   await showTime();console.log('Aikajana');await btn('+ Uusi vaihe');await p.fill('#stageTitle','Alku');await p.fill('#stageText','Kirjoitus\nToinen rivi');
   await btn('Lisää sijainti');await visible('#studioMap');await mapPoint(.38,.48);await mapPoint(.65,.55);
   assert.equal((await doc()).stages[0].places.length,2);
   if(shot)await capture('kartta');
   await back();console.log('Paikat liitetty');assert.equal(await p.inputValue('#stageText'),'Kirjoitus\nToinen rivi');
   await btn('Lisää muistiinpano');const picks=p.locator('#page [data-note]');
   for(const i of [0,1,2,2])await tap(picks.nth(i));
   await back();assert.equal((await doc()).stages[0].noteIds.length,2);
   await tap(p.locator('.line11').last().locator('button').last());
   assert.equal((await doc()).stages[0].noteIds.length,1);assert.equal((await doc()).notes.length,3);
   await back();await btn('+ Uusi vaihe');await p.fill('#stageTitle','Toinen');await back();
   await tap(p.locator('.steps11 button').last());await btn('↑ Aiemmaksi');await back();
   const now=await doc();assert.deepEqual(now.stages.map(s=>s.title),['Toinen','Alku']);
   assert.deepEqual(now.stages[1].noteIds,[first.id]);await capture('aikajana');
   await closeTime();await p.reload();await visible('#bag');
   await showTime();await tap(p.locator('.steps11 button').last());assert.equal(await p.inputValue('#stageTitle'),'Alku');
   await back();await closeTime();assert.deepEqual(await doc(),now);
   console.log('Kaksi sijaintia, monivalinta, irrotus, järjestys ja uudelleenavaus OK');
   await tap('#pause');await btn('Tarinan tiedosto');
   const [file]=await Promise.all([p.waitForEvent('download'),btn('Lataa JSON')]);
   const exportText=fs.readFileSync(await file.path(),'utf8');assert.deepEqual(JSON.parse(exportText),now);
   await p.fill('#importText',JSON.stringify({...now,version:99}));await btn('Tarkista teksti');await visible('#page .warn');assert.deepEqual(await doc(),now);
   const next=JSON.stringify({...now,stages:[]});
   await p.fill('#importText',next);await btn('Tarkista teksti');await outside();await hidden('#desk');await tap('#pause');await btn('Tarinan tiedosto');assert.deepEqual(await doc(),now);
   await p.fill('#importText',next);await btn('Tarkista teksti');await btn('Korvaa aineisto');assert.equal((await doc()).stages.length,0);
   await btn('Palauta tuontia edeltävä versio');await btn('Korvaa aineisto');assert.deepEqual(await doc(),now);
   await p.setInputFiles('#importFile',{name:'lautturi.json',mimeType:'application/json',buffer:Buffer.from(exportText)});
   await btn('Korvaa aineisto');assert.deepEqual(await doc(),now);
   await closeTime();await home();console.log('JSON-tiedosto, tekstin tarkistus, peruutus ja varakopio OK');
   for(const [i,city] of cities.entries()){
     await screen(sizes[i%sizes.length],'#title');await run(city,false,i);
     if(!i)await frame();
     await tap('#bag');await visible('#pack');
     const view=p.viewportSize();
     await at(view.width-6,view.height-16);await hidden('#pack');
     await tap('#mini');await visible('#mapView');assert(!await p.isVisible('#studioMap'));await outside();
     await tap('#pause');await visible('#panel');await outside();await hidden('#veil');
     await p.reload();await visible('#bag');await visible('#drive');await visible('#ride');await visible('#talk');
     await home();assert.deepEqual(await doc(),now);
   }
   for(const [i,city] of cities.slice(1).entries()){
     await screen(sizes.at(-1-i)||sizes[0],'#title');await run(city,true);
     await note('Koe '+city);assert.equal((await doc()).notes.at(-1).place.city,city);
     await showTime();await tap(p.locator('.steps11 button').last());await btn('Lisää muistiinpano');
     assert.equal(await picks.count(),4+i);await tap(picks.last());await back();
     if(i===cities.length-2){
       const linked=await doc();
       assert.equal(linked.stages[1].noteIds.length,cities.length);
       await tap(p.locator('.line11').nth(2).locator('button').first());
       assert.equal(await p.inputValue('#noteText'),first.text);
       await btn('Siirry paikalle');
       await p.waitForURL(url+'?tila=tarina&kaupunki='+cities[0]);
       await visible('#bag');await visible('#writeHere');
       assert.deepEqual(await doc(),linked);assert(!(new URL(p.url())).hash);
       await showTime();await tap(p.locator('.steps11 button').last());
       await tap(p.locator('.line11').first().locator('button').last());
       const changed=await doc();assert.deepEqual(changed.stages[1].places,[linked.stages[1].places[1]]);
       assert.deepEqual(changed.notes,linked.notes);
       console.log('Linkki kaupungista toiseen ja sijainnin irrotus OK')
     }
     await back();await closeTime();await home()
   }
   await intact();assert.deepEqual(errors,[]);console.log('OK',b.browserType().name(),sizes.length,cities.length)
 }catch(e){
   console.error('Kohta',p.url(),await p.locator('body').innerText().then(t=>t.slice(-470)).catch(()=>''));await capture('virhe');throw e
 }
}
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 let b;
 try{
   b=await(kit?webkit:chromium).launch(kit?{executablePath:webkit.executablePath()}:{...(process.env.LAUNCH_URL&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{}),executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']});
   await test(b)
 }finally{await b?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
