'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const env=process.env,kit=!!env.WEBKIT,live=!!env.LIVE;
const path=__dirname+'/../index.html',html=fs.readFileSync(path);
const url=live?'https://kasibanaani.github.io/P-iv-kartta/pandaseikkailu/':'https://paju.test/pandaseikkailu/';
const key='pandaseikkailu.kajokoski.v2',old='pandaseikkailu.kajokoski.v1';
async function run(){
 const type=kit?pw.webkit:pw.chromium;
 const opts=kit?{executablePath:type.executablePath()}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']};
 if(!kit&&env.CHROMIUM)opts.executablePath=env.CHROMIUM;
 const b=await type.launch({...opts,timeout:180000});
 try{
  const errors=[],t0=Date.now(),log=(...a)=>console.log(type.name(),Math.round((Date.now()-t0)/1000),...a);
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(300000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  if(!live)await p.route(url,r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
  const $=s=>p.locator(s),tap=s=>$(s).tap(),wait=s=>$(s).waitFor({state:'visible'});
  // Varmista että näppäin ehtii ainakin kahteen peliruutuun myös ohjelmistopiirrossa.
  const frames=n=>p.evaluate(async n=>{while(n--)await new Promise(r=>requestAnimationFrame(r))},n);
  const shot=async n=>{if(env.SHOTS)await p.screenshot({path:env.SHOTS+n+'.png'})};
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const box=async s=>{
   const r=await $(s).boundingBox(),v=p.viewportSize();
   assert.ok(r&&r.x>=-1&&r.y>=-1&&r.x+r.width<=v.width+1&&r.y+r.height<=v.height+1,s+' ei mahdu')
  };
  const r=await p.goto(url);assert.ok(r.ok());assert.ok(html.equals(await r.body()));
  await wait('#play:enabled');assert.equal(await $('#playText').textContent(),'Aloita');await box('#play');await box('#logo');
  await shot('title');log('390 × 844 aloitus + tavut OK');
  // Oma uusi testiprofiili, vanhan tallennuksen koskemattomuus.
  await p.evaluate(k=>localStorage.setItem(k,'vanha'),old);
  await tap('#play');await wait('#hud');await box('#mapBtn');await box('#nav');
  assert.equal((await state()).v,2);await shot('play');
  await tap('#mapBtn');await wait('#large');await box('#large');await shot('map');
  await tap('#plus');await tap('#center');await tap('#minus');await tap('#close');
  log('pelin käynnistys, kartta, zoomaus, keskitys OK');
  if(!env.QUICK){
   const timings=await p.evaluate(async()=>{
    const ts=[];for(let i=0;i<10;i++)ts.push(await new Promise(r=>requestAnimationFrame(r)));
    return Math.round((ts.at(-1)-ts[0])/9)
   });
   log('ruutukutsujen väli',timings,'ms');
   if(kit){
    for(const [name,y] of [['pointerdown',420],['pointermove',350],['pointerup',350]]){
     await $('#game').dispatchEvent(name,{pointerId:32,pointerType:'touch',clientX:63,clientY:y});
     if(name==='pointermove')await p.waitForTimeout(550)
    }
    await p.touchscreen.tap(329,443)
   }else{
    const c=await p.context().newCDPSession(p);
    const a={x:53,y:583,id:1},d={x:302,y:447,id:2};
    const touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
    await touch('touchStart',a);a.y-=70;await touch('touchMove',a);await p.waitForTimeout(430);
    await touch('touchStart',a,d);d.y-=64;await touch('touchMove',a,d);await touch('touchEnd')
   }
   await p.waitForTimeout(500);await tap('#pause');await wait('#panel');
   const moved=await state();assert.ok(moved.z<104.95,'Liike '+moved.z);log('kosketus',moved.z);
   await tap('#panel .main');
  }
  for(const [width,height] of [[844,390],[1280,800],[1440,900],[320,568]]){
   await p.setViewportSize({width,height});await box('#mapBtn');await box('#turn');await box('#pause');
   if(width===1280&&!env.QUICK){
    await p.keyboard.down('d');await frames(4);await p.keyboard.up('d');
    await p.mouse.click(922,555);await p.keyboard.press('q');await frames(6);
    await p.keyboard.press('m');await wait('#large');await p.keyboard.press('Escape')
   }
   if(width===1440||width===320)await shot('play'+width);
   log(width,height,'ohjaimet OK')
  }
  await tap('#pause');await wait('#panel');const before=await state();
  if(!env.QUICK){log('D ja Q',before.x,before.z,before.c);assert.ok(before.x>.02&&Math.abs(before.c)>.02,'D ja Q')}
  const reload=await p.reload();assert.ok(html.equals(await reload.body()));
  await wait('#play:enabled');assert.equal(await $('#playText').textContent(),'Jatka');await box('#play');
  await tap('#play');await wait('#hud');const after=await state();
  assert.ok(Math.hypot(before.x-after.x,before.z-after.z)<.01);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),old),'vanha');
  assert.deepEqual(errors,[]);log('palautus ja vanhan tallennuksen säilyminen OK')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
