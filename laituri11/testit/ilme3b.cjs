// Oikea ruutukello ja pelivalikko. SHOTS=/tmp/ilme tallentaa kuvajonot.
// EDELLINEN=polku/index.html ajaa saman harjoituksen vertailuversiolla.
const fs=require('node:fs'),path=require('node:path'),pw=require('playwright'),assert=require('node:assert/strict');
const kit=process.env.WEBKIT==='1',shots=process.env.SHOTS,html=process.env.EDELLINEN||path.join(__dirname,'../index.html');
(async()=>{
 const options=kit?{executablePath:pw.webkit.executablePath()}:{executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']};
 const b=await (kit?pw.webkit:pw.chromium).launch({...options,timeout:180000});
 try{
  const p=await b.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  const errors=[];p.setDefaultTimeout(360000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const scripts=['harjoitus/valineet.js','retki.js','pyora/pyora.js'];
  await p.route('https://peli.test/**',r=>{
   if(r.request().resourceType()==='document')return r.fulfill({path:html});
   const file=scripts.find(f=>r.request().url().split('?')[0].endsWith('/'+f));
   return file?r.fulfill({path:path.join(path.dirname(html),file)}):r.fulfill({status:204})
  });
  // Kopioi ruutu heti varsinaisen piirron jälkeen, ennen WebGL-puskurin tyhjenemistä.
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>raf(f.name==='tick'?t=>{f(t);window.capture?.(t)}:f)
  });
  await p.goto('https://peli.test/P-iv-kartta/laituri11/');
  await p.waitForSelector('#train:enabled');
  await p.evaluate(()=>{
   const practice=TJ.practice;TJ.practice=r=>window.game=practice(r);
   window.fire=(id,type,x,y)=>document.getElementById(id).dispatchEvent(new PointerEvent('pointer'+type,
     {pointerType:'touch',pointerId:13,button:0,bubbles:true,cancelable:true,clientX:x,clientY:y}));
  });
  // Piirretty kärki: huippuvauhti osumahetkellä, sama ulottuvuus kuin osumalla, ei maan läpi.
  // Pyörteessä maila pysyy kehon lähellä irrotukseen asti.
  if(!process.env.EDELLINEN)await p.evaluate(()=>{
   for(const [move,spinDir] of [['up'],['down'],['spin',-1],['spin',1]])for(const r of TJ.ranks){
    const spin=move==='spin',style=TJ.styles[move];if(spin&&!r.wide)continue;
    const P={x:0,z:0,a:0,move,spinDir,wind:spin?style.cycle/3:r.wind*style.wind,delay:spin?style.cycle:r.delay+style.delay};
    const hit=spin?style.contact:P.wind,at=t=>Rig.path(P,t/P.wind).tip,name=[move,spinDir,r.name].join(' ');
    let best=0,when=0;
    const [from,to]=TJ.pose(P,1).trail;
    for(let t=from;t<to;t+=.001){
     const a=at(t),b=at(t+.001),v=Math.hypot(...a.map((q,i)=>q-b[i]));if(v>best){best=v;when=t}
     if(a[1]<0)throw Error('Kärki maan alla '+name+' @ '+t)
    }
    if(Math.abs(when-hit)>.02)throw Error('Huippuvauhti ei osumassa '+name+' '+when+' / '+hit);
    const [x,,z]=at(hit),d=Math.hypot(x,z);
    if(Math.abs(d-style.reach)>.07||Math.abs(z)>.35)throw Error('Ulottuvuus '+name+' '+d+' / '+style.reach);
    if(spin)for(let t=style.start;t<style.release;t+=.01){const [u,,v]=at(t);if(Math.hypot(u,v)>.85)throw Error('Maila irti kehosta '+name+' @ '+t)}
   }
  });
  const rounds=process.env.EDELLINEN?[[4,0]]:[[4,0],[0,1],[4,1]];
  for(const [rank,cam] of rounds){
   await p.tap('#train');await p.locator('.rank').nth(rank).tap();
   if(cam){
    await p.evaluate(()=>fire('turn','down',0,0));await p.waitForFunction(()=>game.cam===1);
    await p.evaluate(()=>fire('turn','up',0,0))
   }
   await p.waitForFunction(()=>game.t>.1);console.log('Harjoitus',rank,cam,b.browserType().name());
   for(const [move,dx,dy] of [['up',0,-44],['down',0,44],['left',0,0],['spin',44,0],['spin',-44,0]]){
    if(move==='spin'&&rank<4)continue;
    const a=await p.evaluate(({move,dx,dy,shots})=>new Promise((resolve,reject)=>{
     const g=game,P=g.P,before=g.drill.contacts;
     const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d'),samples=[];
     sheet.width=168*6;sheet.height=172*2;
     const marks=move==='spin'?[.05,.14,.25,.36,.45,.52,.58,.63,.67,.75,.88,1.1]:
        [.18,.43,.65,.85,1,1.22,1.45,1.7,1.95,2.18,2.46,2.75];
     let n=0,frames=0;
     window.capture=()=>{
      if(++frames===1&&(P.move!==move||P.cast>.1)){window.capture=null;reject(Error('Ele '+move+' → '+P.move));return}
      const phase=move==='spin'?P.cast:P.cast/P.wind;
      if(n<marks.length&&phase>=marks[n]){
       const x=168*(samples.length%6),y=172*Math.floor(samples.length/6);samples.push(Math.round(P.cast*1000));
       if(shots){
        for(const id of ['c','hud']){
         const c=document.getElementById(id);
         ctx.drawImage(c,c.width*76/320,c.height*220/568,c.width*168/320,c.height*150/568,x,y,168,150)
        }
        ctx.fillStyle='#13202a';ctx.fillRect(x,y+150,168,22);ctx.fillStyle='white';ctx.font='12px monospace';
        ctx.fillText(move+'  '+samples.at(-1)+' ms',x+8,y+165)
       }
       do n++;while(n<marks.length&&phase>=marks[n])
      }
      if(P.cd>0||phase<marks.at(-1))return;
      window.capture=null;
      resolve({move:P.move,cam:g.cam,frames,samples,contacts:g.drill.contacts-before,gl:document.querySelector('#c').getContext('webgl2').getError(),image:shots?sheet.toDataURL().split(',')[1]:null})
     };
     fire('pad','down',230,390);fire('pad','move',230+dx,390+dy);fire('pad','up',230+dx,390+dy)
    }),{move,dx,dy,shots:!!shots});
    if(shots)fs.writeFileSync(shots+'-'+rank+'-'+cam+'-'+move+dx+'.png',Buffer.from(a.image,'base64'));
    console.log(move,dx,a.frames,'ruutua',a.contacts,'osumaa',a.samples.join(','));
    assert.equal(a.cam,cam);assert.equal(a.gl,0);assert.equal(a.move,move);assert(a.samples.length>=5);
    assert.equal(a.contacts,move==='left'&&rank===4?3:1)
   }
   await p.tap('#pause');await p.getByRole('button',{name:'Palaa alkuun',exact:true}).tap();
   assert.equal(await p.evaluate(()=>localStorage.getItem('laituri11:v1')),null);
   assert.deepEqual(errors,[])
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
