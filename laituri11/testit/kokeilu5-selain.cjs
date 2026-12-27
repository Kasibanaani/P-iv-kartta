// WEBKIT=1 WIDTH=320 HEIGHT=568 node testit/kokeilu5-selain.cjs
// Pelin alkuperäiset sivut ja valikot. Vain ruutukello ja havaintojen keruu selaimen ulkopuolelta.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),pw=require('playwright');
const {WEBKIT,CHROMIUM,WIDTH,HEIGHT,SHOTS,LIVE,CITY='hki',DIRECT}=process.env;
const src=LIVE?'https://kasibanaani.github.io/P-iv-kartta/laituri11/':'https://peli.test/laituri11/';
const width=+(WIDTH||390),height=+(HEIGHT||844),kit=WEBKIT==='1';
const city={hki:'Helsinki',tre:'Tampere',jyv:'Jyväskylä'}[CITY];
(async()=>{
 const b=await (kit?pw.webkit:pw.chromium).launch(kit?{executablePath:pw.webkit.executablePath()}:{executablePath:CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']});
 try{
  const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true});p.setDefaultTimeout(210000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  if(!LIVE)await p.route(src+'**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname.slice('/laituri11/'.length)||'index.html')}));
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='tick'?(window.nextFrame=f,0):raf(f);
   window.draw=()=>nextFrame(window.t=(window.t||performance.now()+100)+48);
   document.addEventListener('DOMContentLoaded',()=>{
    const mod=globalThis.LautturiValineet;
    if(mod?.city){
      const create=mod.city;
      mod.city=(s,d)=>{window.playing=s;return create(s,d)}
    }
    const paint=CanvasRenderingContext2D.prototype.stroke;
    window.marks=[];
    CanvasRenderingContext2D.prototype.stroke=function(...args){
      if(this.canvas.id==='hud')marks.push(this.strokeStyle);
      return paint.apply(this,args)
    }
   })
  });
  const btn=name=>p.getByRole('button',{name,exact:true}).first().tap();
  const story=()=>p.evaluate(()=>localStorage.getItem('laituri11:v1'));
  const frame=async(n=1,label='')=>{
    const o=await p.evaluate(({n,capture})=>{
      marks.length=0;
      for(let i=0;i<n;i++)draw();
      const s=playing,c=document.querySelector('#c'),h=document.querySelector('#hud');
      let image=null;
      if(capture){
        const a=document.createElement('canvas');a.width=innerWidth;a.height=innerHeight;
        const ctx=a.getContext('2d');ctx.drawImage(c,0,0,a.width,a.height);ctx.drawImage(h,0,0,a.width,a.height);
        image=a.toDataURL().split(',')[1]
      }
      return {image,kind:s.pack.save().kind,skill:s.skill().at,count:s.foes.length,move:s.P.move,
       cd:s.P.cd,aim:!!s.aim,knife:s.pack.save().knife.state,gl:c.getContext('webgl2').getError(),
       marks:marks.slice(),bots:s.people?.list().length,cycling:!!s.trip?.cycling()}
    },{n,capture:!!(label&&SHOTS)});
    if(o.image)fs.writeFileSync(SHOTS+'-'+label+'.png',Buffer.from(o.image,'base64'));
    assert.equal(o.gl,0);assert.deepEqual(errors,[]);return o
  };
  const shot=async tag=>{if(SHOTS)await p.screenshot({path:SHOTS+'-'+tag+'.png'})};
  const move=(type,x,y)=>p.evaluate(({type,x,y})=>document.querySelector('#pad').dispatchEvent(new PointerEvent('pointer'+type,{pointerType:'touch',clientX:x,clientY:y,pointerId:21,bubbles:true,button:0})),{type,x,y});
  const choose=async kind=>{await p.tap('#bag');await p.tap('[data-kit="'+kind+'"]');await p.waitForSelector('#pack',{state:'hidden'})};
  let first=null;
  if(!DIRECT){
    await p.goto(src);await p.waitForSelector('#go:enabled');await p.tap('#go');await p.tap('#pause');await btn('Valitse alue');
    first=await story();assert(first);await btn(city)
  }else await p.goto(src+'?alue='+CITY);
  await p.waitForSelector('#bag:visible');
  const base=await frame(1,'alku');assert.equal(base.kind,'maila');assert.equal(base.skill,22);
  if(!process.env.ONLYGEAR){
    assert.equal(base.bots,3);
    await p.tap('#talk');await p.tap('[data-act=talk]');
    const response=await p.locator('.meetResult').innerText();assert(response);
    await shot('juttele');
    assert.equal(await p.locator('[data-act=help]').count(),0);
    await btn('Laita väline reppuun');await p.tap('[data-act=help]');await frame(1,'keskustelu');
    const prior=await p.evaluate(()=>playing.people.save().actors[0].trust[3]);
    const memory=await p.evaluate(()=>{
      const s=playing;
      for(let i=0;i<200;i++)s.people.step(1/60,{gear:'none'});
      return s.people.save().actors[0]
    });
    await frame(1,'vastaus');
    assert(memory.met&8);assert(memory.trust[3]>prior);
    assert('help' in memory.notes);await choose('maila');await frame();
    console.log('OK',city,'kulkijat',response,memory.trust[3]);
  }
  await p.tap('#bag');await p.locator('#pack').evaluate(e=>Promise.all(e.getAnimations().map(a=>a.finished)));await frame();await shot('reppu');
  assert(await p.locator('#pack').isVisible());
  assert(await p.evaluate(()=>[...document.querySelectorAll('#bar button')].filter(e=>e.offsetWidth).every(e=>{const r=e.getBoundingClientRect();return r.right<=innerWidth+1&&r.left>=0&&r.top>=0&&r.bottom<=innerHeight+1})));
  await p.touchscreen.tap(Math.floor(width*.8),Math.floor(height*.32));assert(!(await p.locator('#pack').isVisible()));
  assert.equal((await frame()).cd,0);
  const x=Math.floor(width*.65),y=Math.floor(height*.55);
  await move('down',x,y);const held=await frame(1,'maila-ennen');assert(held.aim);
  assert(!held.marks.includes('#ffe1a3')&&!held.marks.includes('#df7052'));
  await move('cancel',x,y);
  // Liikkeen on oltava nopeampi kuin 270 ms. Kuvan luku ei kuulu eleen aikaan.
  await p.evaluate(({x,y})=>{
    for(const [type,dx] of [['down',0],['move',51],['up',51]]){
      document.querySelector('#pad').dispatchEvent(new PointerEvent('pointer'+type,{pointerType:'touch',pointerId:22,clientX:x+dx,clientY:y,bubbles:true,button:0}))
    }
  },{x,y});
  const spin=await frame(1,'maila-liike');assert.equal(spin.move,'spin');assert(spin.cd>1);
  assert(!spin.marks.some(t=>['#0c1823','#f6c973','#86fceb'].includes(t)));
  console.log('OK',city,width,height,base.count,'Reppu, sulkeminen, Pyörre, ei ennakkokeilaa tai latauspalkkia');
  await p.evaluate(()=>{for(let i=0;i<95;i++)playing.step(1/60,{})});
  await choose('linko');assert.equal((await frame()).kind,'linko');
  await move('down',x,y);await move('move',x+48,y-30);const aim=await frame(2,'linko');
  assert(aim.marks.length>held.marks.length,JSON.stringify({aim:aim.marks,held:held.marks}));
  await move('up',x+48,y-30);await frame(1);
  await choose('puukko');assert.equal((await frame()).kind,'puukko');
  await move('down',x,y);await move('move',x,y-60);await frame(1,'puukko');
  await move('up',x,y-60);await frame(1);
  await p.evaluate(()=>{for(let i=0;i<60;i++){playing.step(1/60,{});playing.gear.step(1/60,{})}});
  const knife=await frame(1,'nouto');assert(['ground','attached'].includes(knife.knife));
  await choose('maila');assert.equal((await frame()).knife,knife.knife);
  if(await p.locator('#ride').isVisible()){
    await p.tap('#ride');assert((await frame()).cycling);assert(!(await p.locator('#bag').isVisible()));
    await p.tap('#ride');assert(!(await frame()).cycling)
  }
  await choose('linko');await p.tap('#pause');await btn('Harjoittele');await btn('Kehity alusta');
  assert(!(await p.locator('#bag').isVisible()));
  await p.tap('#pause');await btn('Palaa tauolle');await btn('Jatka matkaa');
  const memory=await p.evaluate(()=>playing.people.save());
  await p.reload();await p.waitForSelector('#bag:visible');assert.deepEqual(await p.evaluate(()=>playing.people.save().actors.map(a=>a.trust)),memory.actors.map(a=>a.trust));
  const restored=await frame();
  assert.equal(restored.kind,'linko');assert.equal(restored.knife,knife.knife);assert.equal(await story(),first);
  console.log('OK',b.browserType().name(),p.url(),'heitot, vaihto, pyörä, vapaaehtoinen harjoitus ja V1');
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
