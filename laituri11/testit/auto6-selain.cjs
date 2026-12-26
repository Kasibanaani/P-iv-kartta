// Esim. WEBKIT=1 CITY=tre WIDTH=320 HEIGHT=568 node testit/auto6-selain.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),pw=require('playwright');
const {WEBKIT,CHROMIUM,WIDTH,HEIGHT,SHOTS,LIVE,CITY='hki',DIRECT}=process.env;
const root=LIVE?'https://kasibanaani.github.io/P-iv-kartta/laituri11/':'https://peli.test/laituri11/';
const width=+(WIDTH||390),height=+(HEIGHT||844),kit=WEBKIT==='1';
const name={hki:'Helsinki',tre:'Tampere',jyv:'Jyväskylä'}[CITY];
(async()=>{
 const b=await (kit?pw.webkit:pw.chromium).launch(kit?{executablePath:pw.webkit.executablePath()}:{executablePath:CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']});
 try{
  const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true});p.setDefaultTimeout(210000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  if(!LIVE)await p.route(root+'**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname.slice('/laituri11/'.length)||'index.html')}));
  // Pysäytä ruutukello, pidä peli ja valikot alkuperäisinä.
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='tick'?(window.draw=f,0):raf(f);
   document.addEventListener('DOMContentLoaded',()=>{
     const a=window.LautturiAuto;
     window.LautturiAuto={...a,create(s,...args){window.playing=s;return a.create(s,...args)}}
   })
  });
  const tap=name=>p.getByRole('button',{name,exact:true}).first().tap();
  const shot=async name=>{if(SHOTS)await p.screenshot({path:SHOTS+'-'+name+'.png'})};
  const story=()=>p.evaluate(()=>localStorage.getItem('laituri11:v1'));
  const data=()=>p.evaluate(id=>JSON.parse(localStorage.getItem('laituri11:koe:'+id+':v1')),CITY);
  const active=id=>p.locator('#'+id).isVisible();
  const frame=async(n=1,file)=>{const result=await p.evaluate(({n,capture})=>{
    for(let i=0;i<n;i++)draw(window.tm=(window.tm||performance.now()+100)+55);
    const s=playing,car=s.car;
    let image;
    if(capture){
      const a=document.createElement('canvas');a.width=innerWidth;a.height=innerHeight;
      const ctx=a.getContext('2d');
      for(const id of ['c','hud'])ctx.drawImage(document.getElementById(id),0,0,a.width,a.height);
      image=a.toDataURL().split(',')[1]
    }
    return {image,reverse:document.querySelector('#speed').hasAttribute('data-reverse'),speed:car.speed(),car:car.pose(),seat:car.riding(),bike:s.trip.cycling(),people:s.walkers.length,kind:s.pack.save().kind,cd:s.P.cd,
     label:document.querySelector('#speed b').textContent,gl:Gfx.gl.getError(),cam:[Gfx.cam.x,Gfx.cam.z,Gfx.PPU],x:s.P.x,z:s.P.z}
  },{n,capture:!!(file&&SHOTS)});
  if(result.image)fs.writeFileSync(SHOTS+'-'+file+'.png',Buffer.from(result.image,'base64'));
  return result
  };
  const swipe=(type,dx=0,dy=0)=>p.evaluate(({type,dx,dy})=>{
    const pad=document.querySelector('#pad');
    pad.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:6,pointerType:'touch',clientX:65+dx,clientY:innerHeight*.65+dy,button:0,bubbles:true}))
  },{type,dx,dy});
  let prior=null;
  if(!DIRECT){
    await p.goto(root);await p.tap('#go');assert(!await active('drive'));await p.tap('#pause');await tap('Valitse alue');prior=await story();assert(prior);await tap(name)
  }else await p.goto(root+'?alue='+CITY);
  await p.waitForSelector('#drive:visible');
  const start=await frame(1,'katu');assert(!start.seat);assert.equal(start.people,3);assert.equal(start.gl,0);
  assert(await active('ride'));assert(await active('bag'));assert(!await active('speed'));await shot('alku');
  assert(await p.evaluate(()=>{
    const rect=[...document.querySelectorAll('#bar button')].filter(b=>b.offsetWidth).map(b=>b.getBoundingClientRect());
    return rect.every((a,i)=>a.left>=0&&a.right<=innerWidth+1&&a.bottom<=innerHeight+1&&rect.slice(i+1).every(b=>a.left>=b.right||b.left>=a.right||a.top>=b.bottom||b.top>=a.bottom))
  }),'painikkeet');
  await p.tap('#bag');await p.tap('[data-kit=linko]');await p.waitForSelector('#pack',{state:'hidden'});
  await tap('Nouse autoon');await p.waitForSelector('#speed:visible');const seat=await frame();
  assert(seat.seat&&!seat.bike);assert.equal(seat.kind,'linko');assert.equal(seat.label,'0');
  for(const id of ['ride','bag','talk'])assert(!await active(id),id);
  await p.keyboard.press('b');await p.keyboard.press('2');await p.keyboard.press('ArrowUp');
  await swipe('down');await swipe('move',0,32);const low=await frame(4);
  assert(low.speed>0&&low.speed<12&&low.seat&&!low.bike);assert.equal(low.cd,0);
  await swipe('move',0,135);const moving=await frame(5,'auto');
  assert(moving.speed>low.speed&&moving.speed<=100/3.6+.001);
  assert.equal(+moving.label,Math.round(moving.speed*3.6));
  assert(moving.reverse&&moving.x<low.x&&low.x<seat.x);
  assert(moving.cam[2]<start.cam[2]&&moving.cam[0]<moving.x);
  assert.equal(moving.gl,0);await shot('matkalla');
  console.log(name,b.browserType().name(),width,height,'mittari',low.label,moving.label,'km/h, zoom',start.cam[2],moving.cam[2]);
  await swipe('up',0,135);await p.tap('#pause');
  const v=await data();assert.equal(v.set.zoom,14);assert.equal(v.set.pitch,62);assert(v.game.kokeilu.auto);
  await p.reload();await p.waitForSelector('#speed:visible');
  const restored=await frame();assert(restored.seat&&restored.speed<.1);assert.equal(restored.kind,'linko');
  await tap('Nouse autosta');await p.waitForSelector('#bag:visible');const parked=await frame();
  assert(!parked.seat&&!await active('speed'));assert.equal(parked.cam[2],start.cam[2]);assert.equal(parked.kind,'linko');await shot('parkki');
  await p.tap('#pause');await p.reload();await p.waitForSelector('#drive:visible');const again=await frame();
  assert(!again.seat);assert(Math.hypot(again.car.x-parked.car.x,again.car.z-parked.car.z)<.01);
  await p.keyboard.press('c');assert((await frame()).seat);await p.keyboard.press('c');assert(!(await frame()).seat);
  if(process.env.TRACK){
    await tap('Nouse autoon');await frame();
    // Järjestä yksi toistettava kohtaaminen aidolla aloitusaukiolla.
    const hit=await p.evaluate(()=>{
      const s=playing;
      for(let i=0;i<36;i++)s.step(Math.PI/(2*2.65*36),{lx:1});
      const {x,z}=s.car.pose(),f=s.foes.find(f=>!f.dead&&f.t==='raato');
      Object.assign(f,{x,z:z+2.36});
      for(let i=0;i<57;i++)s.step(1/60,{ly:1});
      return {down:f.dead,marks:s.car.trails().length,travel:s.P.z-z}
    });
    assert(hit.down&&hit.marks&&hit.travel>4,JSON.stringify(hit));
    await swipe('down');await swipe('move',0,-120);
    const trail=await frame(1,'vana');assert(!trail.reverse&&trail.speed>8);
    await swipe('up',0,-120);
    const visible=()=>p.evaluate(()=>{
      const c=document.getElementById('hud'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let n=0;
      for(let i=0;i<a.length;i+=4)if(a[i+3]>40&&Math.abs(a[i]-174)<5&&Math.abs(a[i+1]-38)<5&&Math.abs(a[i+2]-55)<5)n++;
      return n
    });
    const ink=await visible();assert(ink>0,'jälki puuttuu');
    await p.evaluate(()=>{for(let i=0;i<110;i++)playing.step(1/60,{})});
    await frame(1,'jalkeen');assert(!(await p.evaluate(()=>playing.car.trails().length)));assert.equal(await visible(),0);
    console.log('OK · liike jatkui, jälki näkyi ja katosi',ink)
  }else if(process.env.ROAD){
    // Avaa reittivalikon sama siirtymä suoraan, jotta koetta varten ei tarvitse ajaa lähtöportille.
    const route=await p.evaluate(()=>{
      const road=playing.trip.routes[0];
      if(!playing.car.toggle()||!playing.trip.depart(road))throw Error("Tie ei avautunut");
      return road.id
    });
    await frame();await p.tap('#pause');await p.reload();await p.waitForSelector('#speed:visible');
    await p.evaluate(()=>{for(let i=0;i<360;i++)playing.step(1/60,{ly:1})});
    await swipe('down');await swipe('move',0,-150);const road=await frame(2,'tie');
    assert.equal(road.label,'100');await shot('mittari');await swipe('up',0,-150);
    await p.evaluate(()=>{for(let i=0;i<130;i++)playing.step(1/60,{})});await frame();
    const dist=()=>p.evaluate(()=>playing.trip.trip.d),before=await dist();
    await swipe('down');await swipe('move',0,120);const rev=await frame(4,'pakki-tie');
    assert(rev.reverse&&+rev.label>0&&(await dist())<before);await swipe('up',0,120);
    await p.evaluate(()=>{for(let i=0;i<40;i++)playing.step(1/60,{})});await frame();
    await tap('Nouse autosta');await p.waitForSelector('#speed',{state:'hidden'});
    await tap('Nouse autoon');await p.waitForSelector('#speed:visible');await p.tap('#use');
    await tap('Palaa lähtöpaikkaan');await p.waitForSelector('#bag:visible');
    assert(!await active('speed'));
    const ret=await frame();assert(Math.hypot(ret.car.x-parked.car.x,ret.car.z-parked.car.z)<.01);
    console.log('OK maantie',route,'100 km/h, pakki, ulos, sisään ja takaisin kaupunkiin')
  }
  assert.equal(await story(),prior);assert.deepEqual(errors,[]);
  console.log('OK',p.url(),'ajo ja pysäköinti latauksen yli · kamera, vaihto, pyörä, reppu, kulkijat ja tarinan eristys')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
