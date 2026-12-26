// Selaimen tyhjä testiprofiili. Sisäänkirjautumista tai oikeita tallenteita ei tarvita.
const {webkit,chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'..'),file=f=>path.join(dir,f);
const live=process.env.LIVE==='1',chrome=process.env.CHROME==='1',sample=process.argv.includes('--koe');
if(live&&sample)throw Error('Ei koeaineistoa julkaistuun peliin');
const width=+(process.env.WIDTH||390),height=+(process.env.HEIGHT||844),base=live?'https://kasibanaani.github.io/P-iv-kartta/laituri11/':'https://peli.test/laituri11/';
const src=fs.readFileSync(file('index.html'),'utf8');
const {CITIES,TILES,INDOORS,HAS_ROADS,joinCity,makeEngine}=Function(src.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]+';return {CITIES,TILES,INDOORS,HAS_ROADS,joinCity,makeEngine}')();
const R=require('../retki.js');
const quick=process.env.JUST_BIKE==='1';
const e=quick?null:sample?'hki3-ita':process.env.PACK||INDOORS[0],id=e?TILES[e].id:process.env.CITY||'hki',spec=CITIES[id];
const t=makeEngine(joinCity(id,spec.parts.map(k=>require(file('maailma/'+k+'/alue.json')))));
const packs=sample?[{schema:1,id:e,city:id,rooms:[{id:'huone',name:'Koekahvila',door:t.city.spawn,entry:[4,5],size:[8,7],walls:[[5,0,5,3]],floor:'wood',items:[['table',2,2,1.8,.85,'#905835'],['chair',2,3,.6,.6,'#76453b'],['lamp',1,1,.5,.5,'#febd46'],['plant',7,1,.75,.75,'#528569'],['window',1,.15,1.5,.18,'#719ca8']]}]}]:INDOORS.filter(k=>TILES[k].id===id).map(k=>require(file('maailma/'+k+'/sisat.json')));
const roads=sample?{schema:1,crs:3067,credit:'Koe',licenseUrl:'https://example.org/',routes:[{id:'hki-tre',name:'Koe',from:'hki-asema/toolonlahdenkatu',to:'tre/hatanpaa-etela',points:[[0,0],[0,70],[60,200],[120,300]]}]}:HAS_ROADS?require('../maailma/tiet3/reitit.json'):null;
const data=R.prepare(t,t.create().W,packs,roads,CITIES),bike=src.includes('pyora/pyora.js');
const slot='laituri11:koe:'+id+':v1';
(async()=>{
 const b=await (chrome?chromium:webkit).launch(chrome?{executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']}:{executablePath:webkit.executablePath()});
 try{
 const c=await b.newContext({viewport:{width,height},isMobile:width<1000,hasTouch:true});
 const p=await c.newPage(),errors=[];p.setDefaultTimeout(230000);
 // Valinnainen kuvakello ohjelmistopiirtoon. Selain käsittelee syötteet tavallisesti.
 const frames=!!process.env.FRAMES;
 // Sivulta poistuva peli tallentaa vielä oman sijaintinsa. Aseta koepiste vasta
 // seuraavan latauksen alussa ja kuluta se vain kerran.
 await p.addInitScript(()=>{
   const v=sessionStorage.getItem('lautturi.testipaikka');
   if(v){sessionStorage.removeItem('lautturi.testipaikka');const [k,s]=JSON.parse(v);localStorage.setItem(k,s)}
 });
 if(frames)await p.addInitScript(()=>{
   const frame=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>fn.name==='tick'?(window.drawTestFrame=fn,0):frame(fn);
   window.advance=()=>{const t=performance.now();for(let i=1;i<=3;i++)drawTestFrame(t+i*34)}
 });
 p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.warn(m.text().slice(-120))});
 p.on('crash',()=>console.warn('Selaimen sivu kaatui'));
 p.on('pageerror',err=>{errors.push(String(err));console.error(err)});
 if(!live)await p.route('https://peli.test/**',r=>{
   const f=new URL(r.request().url()).pathname.split('/laituri11/')[1]||'index.html';
   if(sample){
     if(f==='index.html')return r.fulfill({contentType:'text/html;charset=utf-8',body:src.replace(/const INDOORS=.*?;/,'const INDOORS=["hki3-ita"],HAS_ROADS=true;')});
     if(f.endsWith('/sisat.json'))return r.fulfill({json:packs[0]});
     if(f.endsWith('/reitit.json'))return r.fulfill({json:roads})
   }
   return r.fulfill({path:file(f)})
 });
 const shot=async tag=>{if(frames)await p.evaluate(()=>advance());if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'-'+tag+'.png'})};
 const btn=async name=>p.getByRole('button',{name,exact:true}).tap(),tap=async selector=>p.locator(selector).tap();
 const start=async()=>{await p.waitForSelector('#bar:visible');console.log('Peli näkyvissä',p.url())},read=k=>p.evaluate(k=>localStorage.getItem(k),k);
 const game=async()=>JSON.parse(await read(slot)).game;
 const move=async code=>{await p.keyboard.down(code);if(frames)await p.evaluate(()=>advance());else await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))));await p.keyboard.up(code)};
 await p.goto(base,{waitUntil:'domcontentloaded'});await p.waitForSelector('#go:enabled');
 if(bike){
   await tap('#train');await btn('Kehity alusta');await start();await shot('harjoittele');await btn('Nouse pyörälle');
   await move('KeyW');await shot('harjoitus');await btn('Jätä pyörä');await tap('#pause');
   await btn('Palaa alkuun');assert.equal(await read('laituri11:v1'),null);console.log('OK pyörä heti harjoittelussa, ei tallennetta')
 }
 await tap('#areas');await btn(spec.name);await start();
 if(bike){
   await btn('Nouse pyörälle');const before=await game();await move('KeyW');await tap('#pause');
   const moved=await game();assert(moved.retki.bike.riding);assert(Math.hypot(moved.x-before.x,moved.z-before.z)>.02);
   await p.reload();await start();await btn('Jätä pyörä');await tap('#pause');assert(!(await game()).retki.bike.riding);await btn('Jatka matkaa');console.log('OK pyörä, liike, lataus ja pysäköinti')
 }
 // Aseta vain tyhjän selaimen oma koehenkilö kohteeseen, muuten valikot ja toiminnot normaalisti.
 async function approach(o){
   await tap('#pause');const v=JSON.parse(await read(slot));v.game.x=o.x;v.game.z=o.z;delete v.game.retki;
   await p.evaluate(pair=>sessionStorage.setItem('lautturi.testipaikka',JSON.stringify(pair)),[slot,JSON.stringify(v)]);await p.reload({waitUntil:'domcontentloaded'});await start();const here=await game();assert.equal(here.x,o.x);assert.equal(here.z,o.z)
 }
 if(e){
   const room=data.rooms.find(a=>a.id.startsWith(e+'/'));assert(room);
   await tap('#map');await btn('Ovet ja kulku');await shot('ovet');
   await p.locator('#body button').filter({hasText:room.name+' ·'}).first().tap();await start();await tap('#pause');assert.equal((await game()).pin,room.id);await btn('Jatka matkaa');
   await approach(room);await tap('#use');await p.getByText('Takaisin kadulle',{exact:true}).waitFor();await shot('sisa');
   await move('KeyW');await tap('#pause');const old=(await game()).retki.inside;assert.equal(old.id,room.id);
   await p.reload();await start();await tap('#map');await btn('Takaisin peliin');await tap('#pause');assert.deepEqual((await game()).retki.inside,old);
   await btn('Jatka matkaa');await tap('#map');await btn('Palaa kadulle');await start();
   await tap('#pause');assert(!(await game()).retki.inside);assert((await game()).retki.found.includes(room.id));await btn('Jatka matkaa');
   console.log('OK sisään, tallennus, sijainti, paluu',room.id)
 }
 if(!quick&&data.routes.length){
   const route=data.routes[+(process.env.ROUTE||0)];await approach(route);await tap('#use');await shot('reitti');await btn('Lähde tielle');await move('KeyW');await shot('tie');await tap('#pause');
   const d=(await game()).retki.trip.d;assert(d>0);await p.reload();await start();await tap('#map');await btn('Siirry perille · '+route.name);
   await p.waitForURL(base+'?alue='+route.to);await start();assert.equal(await p.title(),'Lautturi · '+CITIES[route.to].name);
   console.log('OK tie, tallennus ja kaupunkisiirtymä',route.id,route.to,d)
 }
 assert.equal(await read('laituri11:v1'),null);assert.deepEqual(errors,[]);console.log('OK',base,width,height,chrome?'Chromium':'WebKit')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
