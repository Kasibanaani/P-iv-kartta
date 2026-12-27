// WebKit tai Chromium. Tavallinen pelivalikko ja erillisen selainprofiilin V1 lähtöväylällä.
'use strict';
const pw=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const R=require('../retki.js'),B=require('../pyora/pyora.js'),A=require('../auto/auto.js');
const root=path.join(__dirname,'..'),read=k=>require('../maailma/'+k+'/alue.json');
const code=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {makeEngine,joinCity,CITIES}=Function(code+';return {makeEngine,joinCity,CITIES}')();
const {FROM='jyv',TO='tre',MODE='auto',DIRECT,LIVE,WEBKIT,CHROMIUM,SHOTS}=process.env;
const width=+(process.env.WIDTH||390),height=+(process.env.HEIGHT||844);
const base=LIVE?'https://kasibanaani.github.io/P-iv-kartta/laituri11/':'https://peli.test/laituri11/';
const key=id=>'laituri11:koe:'+id+':v1';
const t=makeEngine(joinCity(FROM,CITIES[FROM].parts.map(read))),s=t.create();
const data=R.prepare(t,s.W,[],require('../maailma/tiet3/reitit.json'),CITIES,require('../maailma/tiet7/liittymat.json'));
const gate=data.routes.find(p=>p.short&&p.to===TO);assert(gate);s.explore();
const a=gate.entry[2]+(gate.entry[2]>0?-Math.PI:Math.PI);
Object.assign(s.P,{x:gate.x,z:gate.z,a,ta:a});Object.assign(s.C,{x:gate.x,z:gate.z});
s.trip=R.state(t,s,data,null,B);
s.car=A.create(s,FROM,MODE==='auto'?{v:1,city:FROM,x:gate.x,z:gate.z,a,riding:true}:null);
if(MODE==='pyora'){s.trip.bike.riding=true;B.sync(s.trip.bike,s.P)}
assert.equal(s.car.riding(),MODE==='auto');assert.equal(s.trip.nearby()?.o.id,gate.id);
const initial={game:s.dump(),set:{pitch:62,zoom:14}};assert(t.okSave(initial.game));
(async()=>{
 const kit=WEBKIT==='1';
 const b=await (kit?pw.webkit:pw.chromium).launch(kit?{executablePath:pw.webkit.executablePath()}:{executablePath:CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']});
 try{
  const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true});p.setDefaultTimeout(240000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  if(!LIVE)await p.route(base+'**',r=>r.fulfill({path:path.join(root,new URL(r.request().url()).pathname.slice('/laituri11/'.length)||'index.html')}));
  // Lähtöväylä on kaukana aukiosta. Aseta vain testin lähtötila moottoriin.
  // Vapaa ei lataa V1:tä. Vanha tallenne toimii muuttumattomana vertailukappaleena.
  await p.addInitScript(({data,k,from,mode})=>{
    if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(data));
    const request=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='tick'?(window.nextFrame=f,0):request(f);
    document.addEventListener('DOMContentLoaded',()=>{
      const bot=LautturiBotit.create,auto=LautturiAuto.create;
      LautturiBotit.create=(s,...args)=>{
        window.sim=s;
        if(args[0]===from){
          const {x,z,a}=data.game;
          Object.assign(s.P,{x,z,a,ta:a});Object.assign(s.C,{x,z})
        }
        return bot(s,...args)
      };
      LautturiAuto.create=(s,area,prior)=>{
        if(area!==from)return auto(s,area,prior);
        if(mode==='pyora'){s.trip.bike.riding=true;LautturiPyora.sync(s.trip.bike,s.P)}
        return auto(s,area,data.game.kokeilu.auto)
      }
    })
  },{data:initial,k:key(FROM),from:FROM,mode:MODE});
  const tap=label=>p.getByRole('button',{name:label,exact:true}).first().tap();
  const state=()=>p.evaluate(()=>({game:sim.dump()}));
  const story=()=>p.evaluate(()=>localStorage.getItem('laituri11:v1'));
  const shot=async id=>{if(SHOTS)await p.screenshot({path:SHOTS+'-'+id+'.png'})};
  const level='&vihut=2',url=area=>base+'?tila=vapaa&kaupunki='+area+level;
  if(DIRECT)await p.goto(url(FROM));
  else{
    await p.goto(base);await p.tap('#free');await tap(CITIES[FROM].name);await p.tap('#pickStart')
  }
  // Chromium voi palauttaa kosketuksen ennen uuden sivun käynnistymistä.
  await p.waitForURL(url(FROM));await p.waitForSelector('#use:visible');
  const prior=await story();assert.equal(prior,null);
  await p.tap('#use');await p.waitForSelector('#body:visible');
  assert(await p.getByText(/^Pitkä reitti ·/).isVisible());
  await tap('Lähde liittymälle');
  await p.waitForSelector('#bar:visible');
  assert.equal((await state(FROM)).game.retki.trip.id,gate.id);
  await p.tap('#use');await shot('lahto');await tap('Aikahyppy · '+CITIES[TO].name);
  await p.waitForURL(url(TO),{timeout:240000});
  await p.waitForSelector('#use:visible');
  const arrived=(await state(TO)).game;
  assert.equal(arrived.retki.trip.id,TO+'7-'+FROM);assert(arrived.retki.trip.inbound);
  assert.equal(!!arrived.retki.trip.auto,MODE==='auto');assert.equal(!!arrived.retki.trip.riding,MODE==='pyora');
  assert.equal(await p.evaluate(()=>sessionStorage.getItem('laituri11:siirtyma:v1')),null);
  await shot('tulo');
  await p.tap('#use');await tap('Jatka kaupunkiin · '+CITIES[TO].name);await p.waitForSelector('#bar:visible');
  const end=(await state(TO)).game;
  assert(!end.retki.trip);assert.equal(end.kokeilu.auto.riding,MODE==='auto');
  assert.equal(end.retki.bike.riding,MODE==='pyora');assert.equal(await story(),prior);
  if(MODE==='auto'){await p.waitForSelector('#speed:visible');await tap('Nouse autosta');await p.waitForSelector('#bag:visible')}
  await shot('kaupunki');
  await p.reload();await p.waitForSelector('#bag:visible');
  assert.deepEqual(await p.evaluate(()=>[sim.P.x,sim.P.z]),await p.evaluate(()=>[TJ.start.x,TJ.start.z]));
  assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key(FROM)),JSON.parse(JSON.stringify(initial)));
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key(TO)),null);
  assert.deepEqual(errors,[]);
  console.log('OK',b.browserType().name(),p.url(),width,height,FROM,TO,MODE,'lähtö, aikahyppy, kertakäyttö, tulo, lataus ja katu')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
