// Oikea aloitus ja ajoneuvopainikkeet. Chromiumissa kaksi kosketusta
// selaimen syötekanavalla, WebKitissä kaksi PointerEventiä ja erilliset täppäykset.
'use strict';
const assert=require('node:assert/strict');
require('./kerrokset12-selain.cjs')(async({p,kit,tap,visible,hidden,frame,capture,home,run,intact})=>{
 const cd=kit?null:await p.context().newCDPSession(p);
 const send=async(type,...points)=>{
   if(cd)return cd.send('Input.dispatchTouchEvent',{type,touchPoints:points});
   await p.evaluate(({type,points})=>{
     const pad=document.getElementById('pad'),old=window.contacts21||{};
     if(type==='touchEnd')points=Object.values(old);
     for(const {id,x,y}of points){
       const name=type==='touchEnd'?'pointerup':old[id]?'pointermove':'pointerdown';
       pad.dispatchEvent(new PointerEvent(name,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,
         isPrimary:id===1,bubbles:true,cancelable:true,buttons:name==='pointerup'?0:1}));
       old[id]={id,x,y}
     }
     window.contacts21=type==='touchEnd'?{}:old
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
   const err=await p.evaluate(()=>{
     const b=document.querySelector('#reverse'),r=b.getBoundingClientRect();
     if(r.width<44||r.height<44||r.top<0||r.bottom>innerHeight*.60||
       !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return 'Pakki ei käytettävissä';
     for(const e of document.querySelectorAll('#buttons button,#speed,#drive,#mini,#map')){
       const q=e.getBoundingClientRect();
       if(q.width&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top)return e.id
     }
     return ''
   });
   assert.equal(err,'')
 };
 for(const [width,height,story]of [[320,568,false],[844,390,true]]){
   await p.setViewportSize({width,height});await run('hki',story,0);
   await p.evaluate(()=>{
     const step=sim.step;
     sim.step=(dt,input)=>{window.motion21={...input};return step(dt,input)}
   });
   await hidden('#reverse');await tap('#drive');await visible('#reverse');await frame();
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
   await send('touchStart',l,r);a=await sample(72);
   assert.equal(a.gas,.5);assert.equal(a.speed,50);assert(a.moved>0);
   await capture('laukku-'+width);
   r.y-=72;await send('touchMove',l,r);a=await sample(72);
   assert.equal(a.gas,1);assert.equal(a.speed,100);
   r.y+=72;await send('touchMove',l,r);a=await sample(25);
   assert.equal(a.gas,.5);assert.equal(a.speed,50);
   const first=a.a;l.x+=34;await send('touchMove',l,r);a=await sample(6);
   assert(a.steer>.25&&a.a>first);assert(!a.reverse&&!a.busy);
   await send('touchEnd');
   await tap('#reverse');assert.equal(await p.getAttribute('#reverse','aria-pressed'),'false','vaihde vaihtui liikkeessä');
   a=await sample(34);assert.equal(a.speed,0);
   await tap('#reverse');assert.equal(await p.getAttribute('#reverse','aria-pressed'),'true');
   await send('touchStart',r);a=await sample(18);assert(a.reverse&&a.gas===-1&&a.speed>0&&a.speed<=14.41);
   await send('touchEnd');a=await sample(22);assert(!a.busy&&a.speed===0);
   await tap('#reverse');await tap('#drive');await hidden('#reverse');await visible('#bag');
   await frame();await intact();await home();
   console.log(kit?'WebKit':'Chromium',width,story?'Tarina':'Vapaa','50 → 100 → 50, kaasu ja käännös, pysähdys, Pakki, poistuminen, V1 OK')
 }
 await run('hki',false,0);await tap('#ride');await frame();await hidden('#reverse');await tap('#ride');
 await visible('#bag');await intact();await home()
}).catch(e=>{console.error(e);process.exitCode=1});
