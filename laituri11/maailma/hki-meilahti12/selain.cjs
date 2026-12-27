// Paikallinen WebKit-koe pohjalle c4029633. Rekisteri ja portaiden koeohjaus
// sovitetaan vain selaimen vastauksiin. Oikeita tallenteita ei lueta.
'use strict';
const {webkit}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../..'),file=f=>path.join(root,f),raw=f=>fs.readFileSync(file(f),'utf8');
const registry=require('./alueet.json'),pack=require('./sisat.json'),ground=pack.rooms[0],upper=pack.rooms[5];
const base='https://peli.test/laituri11/',slot='laituri11:koe:hki:v1';
const original=raw('index.html');
const {CITIES,joinCity,makeEngine}=Function(original.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]+';return {CITIES,joinCity,makeEngine}')();
const legacy=makeEngine(joinCity('hki',CITIES.hki.parts.map(id=>require(file('maailma/'+id+'/alue.json')))));
const s=legacy.create();s.explore();
const game=s.dump();
[game.x,game.z]=ground.door;
const koe=require('./koepohja.cjs');
const html=koe.index(original);
const retki=koe.routes(raw('retki.js'))
 .replace("const cur=()=>S().trip;","const cur=()=>S().trip;window.testTrip=cur;")
 .replace("if(inside)return hypot(person.x",`if(inside?.stairs&&hypot(person.x-inside.stairs[0],person.z-inside.stairs[1])<1.55)return {kind:"stairs",label:"Portaat"};
   if(inside?.level>0)return null;
   if(inside)return hypot(person.x`)
 .replace("for(const o of [...routes,...rooms]){","for(const o of [...routes,...rooms]){if(o.level>0)continue;")
 .replace("if(a.kind==='door'){",`if(a.kind==='stairs'){
   menu('Portaat',r.inside.name,'map');
   for(const room of r.rooms.filter(o=>o.buildingId===r.inside.buildingId&&o.id!==r.inside.id)){
    button(room.levelLabel,()=>{r.enter(room,{x:room.stairs[0],z:room.stairs[1],a:r.person.a});resume()})
   }
   return true
   }
   if(a.kind==='door'){`);
(async()=>{
 const b=await webkit.launch({executablePath:webkit.executablePath()});
 try{
  const ctx=await b.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,storageState:{cookies:[],origins:[{origin:'https://peli.test',localStorage:[{name:slot,value:JSON.stringify({game,set:{snd:false}})}]}]}});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(240000);
  p.on('pageerror',e=>{console.log('error',String(e));errors.push(String(e))});
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,180))});
  await p.route(base+'**',r=>{
   const f=new URL(r.request().url()).pathname.split('/laituri11/')[1]||'index.html';
   if(f==='index.html')return r.fulfill({contentType:'text/html;charset=utf-8',body:html});
   if(f==='retki.js')return r.fulfill({contentType:'text/javascript;charset=utf-8',body:retki});
   return r.fulfill({path:file(f)})
  });
  const tap=async n=>p.getByRole('button',{name:n,exact:true}).first().tap();
  const current=()=>p.evaluate(()=>{const r=testTrip();return [r.inside?.id||'',r.person?.x,r.person?.z]});
  const report=async tag=>{
    const out=await p.evaluate(()=>[innerWidth,innerHeight,document.documentElement.scrollWidth,document.querySelector('#goal').textContent]);
    console.log(tag,out,await current());assert(out[2]<=out[0]+1);
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'-'+tag+'.png'});
  };
  await p.goto(base,{waitUntil:'domcontentloaded'});await p.waitForSelector('#go:enabled');
  await p.tap('#areas');await tap('Helsinki');await p.waitForSelector('#bar:visible');
  await p.waitForSelector('#use:visible');console.log('Helsinki',await p.locator('#use').textContent());
  await p.tap('#use');await p.waitForFunction(()=>testTrip()?.inside);
  await report('aula');assert.equal((await current())[0],pack.id+'/'+ground.id);
  // Käytä pelin oikeaa liikefunktiota. Ohita vain pitkä odotus käytävällä.
  const walk=async points=>p.evaluate(pts=>{
    const r=testTrip(),p=r.person;
    for(const [x,z]of pts){
      for(let i=0;i<1800;i++){
        const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
        if(d<.03)break;
        r.step(Math.min(1/60,d/3.25),{lx:dx/d,ly:-dz/d});
      }
      if(Math.hypot(x-p.x,z-p.z)>.035)throw Error('Käytävän este '+[p.x,p.z])
    }
  },points);
  const path=[[13,11.5],[13,10.5],[21,10.5],[21,11.5]];
  await walk([...path,ground.stairs]);await tap('Portaat');
  await tap(upper.levelLabel);await p.waitForFunction(()=>testTrip().inside.level===5);await report('ylakerta');
  await p.setViewportSize({width:844,height:390});
  await p.waitForFunction(()=>innerWidth===844);await report('vaaka');
  await p.keyboard.press('KeyE');await tap(ground.levelLabel);
  await walk([...path.reverse(),ground.entry]);await tap('Takaisin kadulle');
  await p.waitForFunction(()=>!testTrip().inside);await p.tap('#pause');
  const entries=Object.fromEntries((await ctx.storageState()).origins.flatMap(o=>o.localStorage).map(o=>[o.name,o.value]));
  assert(!entries['laituri11:v1']);const out=JSON.parse(entries[slot]).game;
  assert(!out.retki.inside);assert.deepEqual([out.x,out.z],ground.door);
  assert(out.retki.found.includes(pack.id+'/'+upper.id));assert.deepEqual(errors,[]);
  console.log('Katu ja V1 OK',out.x,out.z)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
