// node laituri11/testit/kamera3.cjs  (WEBKIT=1 tai CHROMIUM=/polku/chromium)
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),pw=require('playwright');
const kit=process.env.WEBKIT==='1',root=path.join(__dirname,'..'),url='https://peli.test/P-iv-kartta/laituri11/';
const opts=kit?{executablePath:pw.webkit.executablePath()}:{
 executablePath:process.env.CHROMIUM||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
 args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
};
(async()=>{
 const browser=await (kit?pw.webkit:pw.chromium).launch(opts);
 try{
  const p=await browser.newPage({...pw.devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:3});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(180000);
  await p.route(url+'**',r=>r.fulfill({path:path.join(root,new URL(r.request().url()).pathname.slice(new URL(url).pathname.length)||'index.html')}));
  // Ohjataan vain ruutukelloa. Aloitus, asetukset ja tallennus pelin omasta käyttöliittymästä.
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='tick'?(window.tickCamera=f,0):raf(f)
  });
  const press=name=>p.getByRole('button',{name,exact:true}).first().tap();
  const load=async(area='')=>{
   await p.goto(url+area);await p.waitForSelector('#go:enabled',{state:'attached'});
   if(!area)await p.tap('#go');
   await p.waitForSelector('#pause')
  };
  const settings=async()=>{await p.tap('#pause');await press('Ohjaus ja asetukset')};
  const resume=async()=>{await press('Takaisin');await press('Jatka matkaa')};
  const range=p.locator('#body input[type=range]'),pitch=range.nth(0),zoom=range.nth(1);
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('laituri11:v1')));
  async function check(deg,requested,limited=false){
   const result=await p.evaluate(()=>{
    const gl=Gfx.gl,frame=Gfx.frame,inst=gl.drawElementsInstanced,arrays=gl.drawArrays;
    let calls=0,tri=0,ground=0;
    // Käännä kamera juuri siihen suuntaan, jossa nurkka yltää pisimmälle.
    Gfx.frame=o=>{
     const {W,H}=Gfx.size;
     Gfx.cam.c=Math.atan2(W*(-Gfx.basis().v[1]),H);
     return frame(o)
    };
    gl.drawElementsInstanced=function(...a){calls++;tri+=a[1]*a[4]/3;return inst.apply(this,a)};
    gl.drawArrays=function(...a){
     calls++;arrays.apply(this,a);
     if(ground||a[0]!==gl.TRIANGLE_STRIP)return;
     // Ensimmäinen nelikulmio on maapinta. Tyhjässä kulmassa myös syvyystieto olisi nolla.
     gl.readBuffer(gl.COLOR_ATTACHMENT1);
     const {W,H}=Gfx.size,px=new Uint8Array(4);
     for(const x of [0,W-1])for(const y of [0,H-1]){
      gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
      if(px.some(v=>v!==0))ground++
     }
     gl.readBuffer(gl.COLOR_ATTACHMENT0)
    };
    try{tickCamera(performance.now()+16)}finally{Gfx.frame=frame;gl.drawArrays=arrays;gl.drawElementsInstanced=inst}
    const center=new Uint8Array(4);
    gl.readPixels(Gfx.size.W>>1,Gfx.size.H>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,center);
    return {deg:Math.round(Math.acos(Gfx.basis().u[1])*180/Math.PI),zoom:Gfx.PPU,ground,calls,tri,
     light:center[0]+center[1]+center[2],error:gl.getError(),size:[innerWidth,innerHeight]}
   });
   console.log(result.size.join('×'),result.deg+'°',result.zoom,result.calls,result.tri);
   assert.equal(result.deg,deg);assert.equal(result.error,0);assert.equal(result.ground,4);
   assert(result.light>0&&result.tri>0);
   if(limited)assert(result.zoom>requested);else assert.equal(result.zoom,requested);
   return result
  }
  await load();
  const base=await check(62,14);
  await settings();
  assert.deepEqual(await pitch.evaluate(i=>[i.min,i.max,i.step,i.value]),['45','90','1','62']);
  await pitch.fill('90');await resume();await check(90,14);
  await settings();await press('Kamera kääntyy napista');await range.nth(2).fill('4');
  await pitch.scrollIntoViewIfNeeded();
  const r=await pitch.boundingBox();await p.touchscreen.tap(r.x+2,r.y+r.height/2);
  assert.equal(await pitch.inputValue(),'45');await resume();
  const low=await check(45,14);
  assert(low.tri<=base.tri*1.35&&low.calls<=base.calls*1.25,'Aloituspaikan piirron määrä kasvoi liikaa');
  await settings();await zoom.fill('9');await resume();await check(45,9);
  const before=await saved();assert.equal(before.set.pitch,45);assert.equal(before.set.zoom,9);
  assert.equal(before.set.kam,1);assert.equal(before.set.saa[0],4);
  await p.reload();await p.waitForSelector('#go:enabled');assert.equal(await p.locator('#go').textContent(),'Jatka matkaa');
  await p.tap('#go');assert.deepEqual((await saved()).set,before.set);await check(45,9);
  for(const [width,height,limited] of [[320,568],[360,1000,true],[844,390],[820,1180]]){
   await p.setViewportSize({width,height});await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await check(45,9,limited);assert.equal((await saved()).set.zoom,9)
  }
  await p.tap('#turn');await check(45,9);await p.tap('#pause');await press('Harjoittele');
  const parked=await saved();await press('Kehity alusta');await check(45,9);
  await p.tap('#pause');await press('Palaa tauolle');assert.deepEqual(await saved(),parked);
  await press('Jatka matkaa');await settings();await zoom.fill('18');await resume();await check(45,18);
  await load('?alue=hki');await check(62,14);await settings();await pitch.fill('45');await zoom.fill('9');await resume();
  await check(45,9);await p.reload();await p.waitForSelector('#pause');await check(45,9);
  assert.equal((await saved()).set.zoom,18);
  assert.deepEqual(errors,[]);console.log('OK',browser.browserType().name(),'kamera, kosketus, tallennus, harjoitus ja kaupunki')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
