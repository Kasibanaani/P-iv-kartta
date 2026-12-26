// WEBKIT=1 node testit/ele3.cjs — sama HTML ja syötteet, ruutukello pysäytetään kuvatarkistuksiin.
const assert=require('node:assert/strict'),pw=require('playwright'),path=require('node:path');
const webkit=process.env.WEBKIT==='1',shots=process.env.SHOTS;
(async()=>{
 const options=webkit?{executablePath:pw.webkit.executablePath()}:{executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']};
 const b=await (webkit?pw.webkit:pw.chromium).launch({...options,timeout:240000});
 try{
  const p=await b.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true}),errors=[];
  p.setDefaultTimeout(240000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  if(!process.env.LIVE)await p.route('https://peli.test/**',r=>r.request().resourceType()==='document'
    ?r.fulfill({path:path.join(__dirname,'../index.html')}):r.request().url().split('?')[0].endsWith('/retki.js')?r.fulfill({path:__dirname+'/../retki.js'}):r.request().url().split('?')[0].endsWith('/pyora/pyora.js')?r.fulfill({path:__dirname+'/../pyora/pyora.js'}):r.request().url().split('?')[0].endsWith('/harjoitus/valineet.js')?r.fulfill({path:__dirname+'/../harjoitus/valineet.js'}):r.fulfill({status:204}));
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='tick'?(window.nextFrame=f,0):raf(f)
  });
  await p.goto(process.env.LIVE?'https://kasibanaani.github.io/P-iv-kartta/laituri11/':'https://peli.test/P-iv-kartta/laituri11/');
  await p.waitForSelector('#train:enabled');
  await p.evaluate(()=>{
   const practice=TJ.practice;
   TJ.practice=rank=>window.session=practice(rank);
   window.now=performance.now()+100;
   window.frame=()=>nextFrame(now+=16);
   window.advance=seconds=>{
     for(let i=0;i<Math.round(seconds*60);i++)session.step(1/60,{})
   }
  });
  await p.tap('#train');await p.tap('.rank:last-of-type');
  assert.equal(await p.locator('#spin').count(),0);
  console.log('OK',b.browserType().name(),'Harjoittele → Pyörre');
  for(const [width,height] of [[320,568],[820,1180]]){
   await p.setViewportSize({width,height});
   for(const [name,dx,dy,at,count] of [['up',0,-44,.23,1],['down',0,44,.18,1],['left',0,0,.16,3],['spin',-42,0,.72,1],['spin',42,0,.72,1]]){
    const read=await p.evaluate(({dx,dy,at})=>{
     const x=innerWidth*.75,y=innerHeight*.6,pad=document.querySelector('#pad'),s=session,before=s.drill.contacts;
     const fire=(type,u,v)=>pad.dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,pointerType:'touch',pointerId:8,button:0,clientX:x+u,clientY:y+v}));
     for(let i=0;i<9;i++)frame(); // edellisen osuman pysäytys ohi
     fire('down',0,0);fire('move',dx,dy);fire('up',dx,dy);frame();
     advance(at-s.P.cast);frame();
     const pose=TJ.pose(s.P),move=s.P.move,turn=pose.turn,moment=s.t;
     const ctx=document.querySelector('#hud').getContext('2d');
     const c=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
     let aqua=0;
     for(let i=0;i<c.length;i+=4)if(c[i]<185&&c[i+1]>222&&c[i+2]>224&&c[i+3]>100)aqua++;
     advance(1.6);
     return {move,turn,count:s.drill.contacts-before,flash:s.foes.filter(f=>f.spinAt>moment-.1).map(f=>f.id),aqua,gl:document.querySelector('#c').getContext('webgl2').getError()}
    },{dx,dy,at});
    console.log(width,name,dx,read);
    assert.equal(read.move,name);assert.equal(read.count,count);assert.equal(read.gl,0);
    if(name==='spin'){assert.equal(read.turn,Math.sign(dx)*Math.PI*2);assert.deepEqual(read.flash,[0]);assert(read.aqua>5)}
    if(shots)await p.screenshot({path:shots+'-'+width+'-'+name+dx+'.png'})
   }
  }
  assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>localStorage.getItem('laituri11:v1')),null)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
