// Nyrkit ja potkut kosketuksella oikeassa sivussa, leveydet 390 ja 320. SHOTS on valinnainen hakemisto.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..');
(async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 await Promise.all([[390,700],[320,568]].map(async([width,height])=>{
  const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true}),p=await c.newPage(),errors=[];
  p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://peli.test/**',r=>{
   const f=path.join(root,new URL(r.request().url()).pathname.replace('/laituri11/','')||'index.html'),q=f===root+path.sep||f===root?path.join(root,'index.html'):f;
   return q.startsWith(root)&&fs.statSync(q,{throwIfNoEntry:false})?.isFile()?r.fulfill({path:q}):r.fulfill({status:204})
  });
  // Peli etenee vain testin pyytämänä, joten hidas kone ei muuta tulosta.
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='tick'?(window.nextFrame=f,0):raf(f);
   let api;Object.defineProperty(window,'LautturiToiminta',{configurable:true,get:()=>api,set(r){
    const create=r.create;api={...r,create:(s,o)=>(window.game=s,create(s,o))}
   }})
  });
  await p.goto('https://peli.test/laituri11/?tila=vapaa&kaupunki=hki&vihut=0');
  await p.waitForFunction(()=>window.nextFrame&&window.game);
  await p.evaluate(()=>{
   let now=performance.now()+100;window.frames=(n,hz=60)=>{for(let i=0;i<n;i++)nextFrame(now+=1000/hz)};
   frames(5);document.querySelector('[data-kit="empty"]').click();frames(10);
   game.voima.toggleZombie();window.foe=game.foes.at(-1);
   // Aloitusaukion pysäköity pyörä on nyt este. Palauta myös pelaaja
   // joka elettä varten, jotta edellisten eleiden askeleet eivät kerry.
   const start={x:game.P.x-2,z:game.P.z};
   window.reset=()=>{const P=game.P;Object.assign(P,start,{kx:0,kz:0});Object.assign(foe,{x:P.x+1.4,z:P.z,a:Math.PI,rise:0,st:'rest',tm:99,seen:true,hp:90});if(!game.W.sight(P,foe)||!game.W.free(foe.x,foe.z,.36))throw Error("Koepaikka ei ole vapaa");game.voima.get(foe).value=100;game.voima.get(foe).steady=0;game.voima.get(P).value=100;P.a=P.ta=0;frames(1)}
  });
  assert.equal(await p.evaluate(()=>!!game.emptyHands),true);
  const cdp=await c.newCDPSession(p),x=width*.72,y=height*.62;
  // Eleen kesto annetaan aikaleimoina, joten kuormitettu kone ei hidasta pyyhkäisyä.
  const swipe=async(dx,dy)=>{
   const start=Date.now()/1000,send=(type,at,q)=>cdp.send('Input.dispatchTouchEvent',{type,timestamp:start+at,touchPoints:q?[{id:1,x:x+dx*q[0],y:y+dy*q[0]}]:[]});
   await send('touchStart',0,[0]);
   if(dx||dy)for(let i=1;i<=4;i++)await send('touchMove',i*.025,[i/4]);
   await send('touchEnd',.12)
  };
  for(const [dx,dy,name,kind] of [[0,0,'jab','stumble'],[0,-70,'hyppy','fall'],[0,70,'kirves','fall'],[70,0,'kierto','fall'],[-70,0,'kierto','fall']]){
   await p.evaluate(()=>{foe.x+=30;frames(45,20);reset()});await swipe(dx,dy);
   const r=await p.evaluate(()=>{
    let move='',flip=null,kind='',down=false;
    for(let i=0;i<36&&!down;i++){frames(1,30);const g=game.voima.gesture;if(g&&!move){move=g.move;flip=g.flip}kind||=game.voima.reacting(foe);down||=game.voima.fallen(foe)}
    return {move,flip,kind:down?'fall':kind,gl:document.getElementById('c').getContext('webgl2').getError(),alive:!foe.dead}
   });
   assert.equal(r.move,name,width+' '+dx+','+dy);assert.equal(r.kind,kind,name);assert.equal(r.gl,0);assert(r.alive);
   if(name==='kierto')assert.equal(r.flip,dx>0,'pyörähdys pyyhkäisyn suuntaan')
  }
  // Voimat loppuvat: pelaaja kaatuu ja istuu, napautus ei lyö, tehosteiden vähennys ei riko piirtoa.
  const end=await p.evaluate(()=>{game.foes=game.foes.filter(f=>f!==foe);game.voima.spend(game.P,90);frames(70,20);return {fallen:game.voima.fallen(game.P),sit:game.voima.shape(game.P).sit}});
  assert(end.fallen&&end.sit>.8);
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'tappelu-'+width+'.png')});
  await swipe(0,0);assert.equal(await p.evaluate(()=>{frames(3);return game.voima.gesture}),null);
  assert.deepEqual(errors,[]);await c.close()
 }));
 await b.close();console.log('OK · napautus ja neljä pyyhkäisyä 390 ja 320 px, kaatuminen, voimien loppu, ei virheitä')
})().catch(e=>{console.error(e);process.exit(1)});
