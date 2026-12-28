// Oikea aloitus ja ajoneuvopainikkeet. Chromiumissa kaksi kosketusta
// selaimen syötekanavalla, WebKitissä kaksi PointerEventiä ja erilliset täppäykset.
'use strict';
const assert=require('node:assert/strict');
require('./kerrokset12-selain.cjs')(async({p,kit,tap,visible,hidden,frame,capture,home,run,intact,btn})=>{
 const cd=kit?null:await p.context().newCDPSession(p);
 const send=async(type,...points)=>{
   if(cd)return cd.send('Input.dispatchTouchEvent',{type,touchPoints:points});
   await p.evaluate(({type,points})=>{
     const pad=document.getElementById('pad'),old=window.contacts21||{};
     const end=type==='touchEnd'||type==='touchCancel';if(end)points=Object.values(old);
     for(const {id,x,y}of points){
       const name=end?(type==='touchEnd'?'pointerup':'pointercancel'):old[id]?'pointermove':'pointerdown';
       pad.dispatchEvent(new PointerEvent(name,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,
         isPrimary:id===1,bubbles:true,cancelable:true,buttons:name==='pointerup'?0:1}));
       old[id]={id,x,y}
     }
     window.contacts21=end?{}:old
   },{type,points})
 };
 const sample=async(n=0)=>{
   await frame();
   // Aja viimeisimmällä selaimen lukemalla syötteellä 60 Hz askeleet.
   // Ei sijainti-, nopeus- eikä vaihdeasetuksia testin puolelta.
   return p.evaluate(n=>{
     const v=sim.car,I=window.motion21;
     for(let i=0;i<n;i++)sim.step(1/60,I);
     return {gas:I.gas,steer:I.lx,speed:v.speed()*3.6,reverse:v.reversing(),...v.pose(),moved:sim.W.moved.size,
       busy:!!(I.shot||sim.attack||sim.want)}
   },n)
 };
 const range=async()=>{
   assert.equal(await p.locator('#reverse').count(),0);
   await visible('#speed');await visible('#drive')
 };
 for(const [width,height,story]of [[320,568,false],[844,390,true]]){
   await p.setViewportSize({width,height});await run('hki',story,0);
   if(process.env.TAKAA==='1'){
     if(!story){await tap('#pause');await btn('Vaihda takakameraan');await tap('#turn')}
     await frame();assert(await p.evaluate(()=>Gfx.cam.low?.auto))
   }
   await p.evaluate(()=>{
     const step=sim.step;
     sim.step=(dt,input)=>{window.motion21={...input};return step(dt,input)}
   });
   await hidden('#speed');await tap('#drive');await visible('#speed');await frame();
   await range();
   if(!story){
     for(const [width,height]of [[390,844],[430,932],[568,320],[932,430],[820,1180],[1280,800],[1440,900],[320,568]]){
       await p.setViewportSize({width,height});await frame();await range()
     }
   }
   await capture('ajo-'+width);
   const l={id:1,x:40,y:height-39},r={id:2,x:width-36,y:height-45};
   await send('touchStart',l);l.y-=58;await send('touchMove',l);
   let a=await sample(8);assert.equal(a.speed,0);assert.equal(a.steer,0);
   const y=r.y,move=async(d,n=0)=>{r.y=y-d;await send('touchMove',l,r);return sample(n)};
   await send('touchStart',l,r);a=await sample(20);
   assert.equal(a.gas,0);assert.equal(a.speed,0);
   const tiny=await move(2,4);
   assert(tiny.gas>0&&tiny.speed>0&&tiny.speed<5,JSON.stringify(tiny));
   const slow=await move(14,26),mid=await move(35,68);
   assert(tiny.speed<slow.speed&&slow.speed<mid.speed&&mid.speed<50);
   a=await move(115,102);assert.equal(a.gas,1);assert.equal(a.speed,100);assert(a.moved>0);
   await capture('laukku-'+width);
   const lower=await move(35,36);assert(Math.abs(lower.speed-mid.speed)<.01);
   const first=lower.a;l.x+=34;a=await move(35,5);
   assert(a.steer>.25&&a.a>first);assert(!a.reverse&&!a.busy);
   l.x=40;a=await move(-30);
   assert(a.gas===0&&!a.reverse&&a.speed>0&&a.speed<lower.speed,JSON.stringify(a));
   a=await sample(60);assert(!a.reverse&&a.speed===0&&a.gas===0);
   a=await sample(8);assert.equal(a.speed,0);
   await move(0);a=await move(-2,4);assert(a.reverse&&a.speed>0&&a.speed<2);
   a=await move(-32,25);assert(a.reverse&&Math.abs(a.speed-14.4)<.01);
   await sample();assert.equal(await p.getAttribute('#speed','data-reverse'),'');
   assert.match(await p.getAttribute('#speed','aria-label'),/Peruutus/);
   a=await move(34,30);assert(!a.reverse&&a.speed===0&&a.gas===0);
   await send('touchEnd');r.y=y;await send('touchStart',l,r);
   a=await move(-5,6);assert(a.reverse&&a.speed>0);
   await send('touchCancel');a=await sample(22);assert.equal(a.speed,0);assert.equal(a.gas,0);
   await send('touchStart',l,r);a=await sample(4);assert.equal(a.speed,0);
   a=await move(24,9);assert(a.speed>0&&!a.reverse);
   await send('touchEnd');a=await sample(24);assert(!a.busy&&a.speed===0);
   await p.keyboard.down('w');a=await sample(10);assert(a.speed>0&&!a.reverse);
   await p.keyboard.up('w');await p.keyboard.down('s');a=await sample(30);assert.equal(a.speed,0);
   await p.keyboard.up('s');await p.keyboard.down('s');a=await sample(12);assert(a.reverse);
   await p.keyboard.up('s');a=await sample(18);assert.equal(a.speed,0);
   await tap('#drive');await hidden('#speed');await visible('#bag');
   await frame();await intact();await home();
   console.log(kit?'WebKit':'Chromium',width,story?'Tarina':'Vapaa','0 → hidas → 100 → jarru → 0 → peruutus, keskeytys ja näppäimet, poistuminen, V1 OK')
 }
 await run('hki',false,0);await tap('#ride');await frame();await hidden('#speed');await tap('#ride');
 await visible('#bag');await intact();await home()
}).catch(e=>{console.error(e);process.exitCode=1});
