// WEBKIT=1 WIDTH=320 HEIGHT=568 node laituri11/testit/taidot-selain.cjs
// Pelin oikea aloitus, koskematon HTML ja ruutukello. Kosketuspisteet PointerEvent-rajapinnalla.
const assert=require('node:assert/strict'),pw=require('playwright'),path=require('node:path');
const kit=process.env.WEBKIT==='1',width=+(process.env.WIDTH||390),height=+(process.env.HEIGHT||844);
const mobile=width<1000,live=process.env.LIVE==='1',key='laituri11:v1';
const base=live?'https://kasibanaani.github.io/P-iv-kartta/laituri11/':'https://peli.test/laituri11/';
(async()=>{
 const options=kit?{executablePath:pw.webkit.executablePath()}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']};
 if(!kit&&process.env.CHROMIUM)options.executablePath=process.env.CHROMIUM;
 const browser=await (kit?pw.webkit:pw.chromium).launch(options);
 try{
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  p.setDefaultTimeout(+(process.env.PW_TIMEOUT||120000));
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  if(!live)await p.route('https://peli.test/**',r=>r.request().resourceType()==='document'
    ?r.fulfill({path:path.join(__dirname,'../index.html')}):r.request().url().split('?')[0].endsWith('/retki.js')?r.fulfill({path:__dirname+'/../retki.js'}):r.request().url().split('?')[0].endsWith('/pyora/pyora.js')?r.fulfill({path:__dirname+'/../pyora/pyora.js'}):r.request().url().split('?')[0].endsWith('/harjoitus/valineet.js')?r.fulfill({path:__dirname+'/../harjoitus/valineet.js'}):r.fulfill({status:204}));
  const click=l=>mobile?l.tap():l.click(),button=name=>click(p.getByRole('button',{name,exact:true}).first());
  const tap=sel=>click(p.locator(sel)),saved=()=>p.evaluate(key=>localStorage.getItem(key),key);
  const frames=n=>p.evaluate(n=>new Promise(resolve=>{
    const f=()=>--n?requestAnimationFrame(f):resolve(true);requestAnimationFrame(f)
  }),n);
  const check=async label=>{
   assert.deepEqual(errors,[]);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
     [...document.querySelectorAll('button')].filter(b=>b.offsetWidth).every(b=>{
       const r=b.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1
     })));
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'-'+label+'.png'})
  };
  const waitBeat=async text=>{
    await p.waitForFunction(text=>document.getElementById('beat').textContent.includes(text),text).catch(async e=>{
     console.error('Odote',text,'näkyy',await p.locator('#beat').textContent());throw e
    })
  };
  const gesture=(dx,dy,end='up',pointerType='touch',edge=false)=>p.evaluate(({dx,dy,end,pointerType,edge})=>{
    const pad=document.getElementById('pad'),x=edge?innerWidth-32:innerWidth*.74,y=innerHeight*.52;
    const event=(type,a,b)=>pad.dispatchEvent(new PointerEvent('pointer'+type,{
     bubbles:true,pointerType,pointerId:31,button:0,clientX:x+a,clientY:y+b,cancelable:true}));
    event('down',0,0);
    if(end==='loop')for(let j=1;j<=16;j++)event('move',20*(Math.cos(j*Math.PI/8)-1),20*Math.sin(j*Math.PI/8));
    else event('move',dx,dy);
    if(end==='lost'){pad.dispatchEvent(new PointerEvent('lostpointercapture',{pointerId:31}));return}
    if(end==='back')event('move',0,0);
    event(end==='cancel'?'cancel':'up',end==='back'?0:dx,end==='back'?0:dy)
  },{dx,dy,end,pointerType,edge});
  const inward=end=>gesture(-52,2,end,'touch',true);
  const ready=async()=>{await waitBeat('Valmis')};
  await p.goto(base);await p.waitForSelector('#train:enabled');await check('alku');
  await tap('#train');await check('tasot');await tap('.rank:last-of-type');
  await ready();await frames(3);await check('harjoitus');assert.equal(await saved(),null);
  assert.equal(await p.locator('#spin, #bar button[aria-label*="360"]').count(),0);
  for(const end of ['back','cancel','lost']){
   await inward(end);await frames(3);assert.match(await p.locator('#beat').textContent(),/Pyyhkäise/)
  }
  await gesture(0,0,'loop','touch',true);await frames(3);assert.match(await p.locator('#beat').textContent(),/Pyyhkäise/);
  for(const end of ['back','cancel']){
   await gesture(36,0,end);await frames(3);assert.match(await p.locator('#beat').textContent(),/Pyyhkäise/)
  }
  for(const [dx,dy] of [[-width*.36,0],[width*.36,0],[30,30],[20,0]]){
   await gesture(dx,dy);await frames(3);assert.match(await p.locator('#beat').textContent(),/Pyyhkäise/)
  }
  for(const [x,y,text,score] of [[0,41,'↓ Lasku',3],[0,-41,'↑ Nousu',2],[46,0,'360° Pyörre',4],[-46,0,'360° Pyörre',4]]){
   await gesture(x,y);await waitBeat('Odota');await waitBeat(text);
   await waitBeat('1 × '+score+' p');console.log('OK',x,text);await ready();
   assert.match(await p.locator('#beat').textContent(),/1 × /)
  }
  await gesture(0,-46,'up','touch',true);await waitBeat('↑ Nousu');await ready();
  await inward('up');await waitBeat('360° Pyörre');await waitBeat('1 × 4 p');await ready();
  await gesture(48,0,'up','mouse');await waitBeat('Odota');await waitBeat('1 × 4 p');await ready();
  await p.keyboard.press('ArrowDown');await waitBeat('↓ Lasku');await ready();
  await tap('#pad');await waitBeat('← Kaari');await waitBeat('3 × 2 p');await ready();
  await p.keyboard.press('r');await waitBeat('360° Pyörre');await waitBeat('1 × 4 p');await ready();
  await tap('#pause');await tap('.rank:nth-last-of-type(2)');await ready();
  await p.keyboard.press('r');await frames(3);assert.match(await p.locator('#beat').textContent(),/Pyyhkäise/);
  await inward('up');await frames(3);assert.match(await p.locator('#beat').textContent(),/Pyyhkäise/);
  await tap('#pause');await button('Palaa alkuun');assert.equal(await saved(),null);
  console.log('OK',width,height,kit?'WebKit':'Chromium','· harjoitus, pyyhkäisyt, peruminen, hiiri, näppäimistö, molemmat sivuvedot, 360° ja yksi osuma, lukitus, tallennuksen esto');
  await tap('#go');await p.waitForSelector('#mini:visible');await check('pienkartta');
  const mapImage=()=>p.evaluate(()=>document.querySelector('#mini canvas').toDataURL());
  const initial=await mapImage();await frames(3);assert.equal(initial,await mapImage());
  assert(await p.evaluate(()=>{
   const r=document.querySelector('#mini').getBoundingClientRect(),ctx=document.querySelector('#mini canvas').getContext('2d');
   const colors=new Set(new Uint32Array(ctx.getImageData(0,0,192,160).data.buffer));
   return colors.size>8&&r.top>document.querySelector('#map').getBoundingClientRect().bottom&&r.bottom<innerHeight/2
  }));
  await p.keyboard.down('d');await frames(7);await p.keyboard.up('d');await frames(2);
  assert.notEqual(await mapImage(),initial);
  await tap('#mini');await p.waitForSelector('#mapView');await check('iso');
  await button('Takaisin peliin');await p.waitForSelector('#mini:visible');
  await tap('#pause');await button('Ohjaus ja asetukset');await button('Pienoiskartta päällä');
  await button('Takaisin');await button('Jatka matkaa');assert(await p.locator('#mini').isHidden());
  await tap('#pause');const before=await saved();assert.equal(JSON.parse(before).set.mini,false);
  await button('Harjoittele');await button('Kehity alusta');await ready();await gesture(0,-37);await waitBeat('1 × 1 p');
  await ready();await gesture(0,-38);await p.waitForFunction(()=>document.getElementById('goal').textContent.includes('Askel'));
  await tap('#pause');await button('Palaa tauolle');assert.equal(before,await saved());
  await p.reload();await p.waitForSelector('#go:enabled');await tap('#go');assert(await p.locator('#mini').isHidden());
  await tap('#pause');await button('Ohjaus ja asetukset');await button('Pienoiskartta pois');await button('Takaisin');
  await button('Jatka matkaa');await p.waitForSelector('#mini:visible');await check('paluu');
  assert.equal(await p.evaluate(()=>document.getElementById('c').getContext('webgl2').getError()),0);
  assert.deepEqual(errors,[]);
  console.log('OK',width,height,kit?'WebKit':'Chromium','· pienkartta, liike, avaus, paluu, poiskytkentä ja palautus, tarinan eristys')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
