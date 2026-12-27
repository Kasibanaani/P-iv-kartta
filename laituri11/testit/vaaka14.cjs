// Kutsu peukalo13-kokeesta. Selaimen käännösviesti ja kahden reunan yhtä
// suuret insetit mallinnetaan tässä. Laitteen todelliset reunat vaativat laitekokeen.
'use strict';
const assert=require('node:assert/strict');
module.exports=async function vaaka({p,tap,btn,visible,hidden,outside,capture,frame}){
 const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const size=async(width,height)=>{
   await p.setViewportSize({width,height});await wait();await frame()
 };
 const turn=async pose=>{
   await p.evaluate(t=>{window.side14=t;screen.orientation.dispatchEvent(new Event('change'))},pose);
   await wait();await frame()
 };
 const options=async side=>{
   await tap('#pause');await btn('Ohjaus ja asetukset');
   const q='#island14 [data-side='+side+']';
   await tap(q);
   assert.equal(await p.getAttribute(q,'aria-pressed'),'true');
   if(side==='left')await capture('reunavalinta');
   await outside();await hidden('#veil');await frame()
 };
 const measure=()=>p.evaluate(()=>{
   const box=q=>{
     const n=document.querySelector(q),b=n.getBoundingClientRect();
     return {x:b.x,b:b.bottom,w:b.width,h:b.height,gap:innerWidth-b.right,hit:n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}
   };
   const c=document.querySelector('#mini canvas'),txt=document.getElementById('place13');
   return {side:document.getElementById('bar').dataset.island,
     bag:box('#bag'),turn:box('#turn'),map:box('#mini'),canvas:box('#mini canvas'),
     status:box('#status').x,meter:getComputedStyle(document.querySelector('#speed')).right,
     w:c.width,h:c.height,label:txt.textContent,overflow:txt.scrollHeight>txt.clientHeight+1||txt.scrollWidth>txt.clientWidth+1}
 });
 const check=async(side,gap)=>{
   const t=await measure(),v=p.viewportSize();
   assert.equal(t.side,side);
   assert.equal(t.bag.gap,gap);assert.equal(t.turn.gap,gap);
   assert(t.bag.hit&&t.turn.hit&&t.map.hit&&!t.overflow,JSON.stringify(t));
   assert(t.bag.b<v.height/2&&t.bag.b>v.height/2-12);
   assert.equal(t.meter,'59px');
   assert.deepEqual([t.w,t.h],[240,88]);
   assert(Math.abs(t.canvas.w/t.canvas.h-240/88)<.01);
   return t
 };
 await p.addInitScript(()=>{
   window.side14='landscape-primary';
   const o=new EventTarget();Object.defineProperty(o,'type',{get:()=>window.side14});
   Object.defineProperty(screen,'orientation',{value:o});
   Object.defineProperty(window,'orientation',{value:0});
   document.addEventListener('DOMContentLoaded',()=>{
     const s=document.createElement('style');s.textContent='@media (orientation: landscape){#bar{--edge13:59px;--left13:59px}}';document.head.append(s)
   })
 });
 await size(844,390);await p.reload();await visible('#bag');await frame();
 const safe=await check('safe',59);
 assert.equal(safe.map.x,59);
 await options('left');
 const left=await check('left',7);
 assert.equal(left.status,safe.status);
 assert(left.map.x<59&&left.map.b<=390/2-88);
 await capture('saareke-vasen');
 await tap('#bag');await capture('varusteet');await tap('[data-kit=linko]');await hidden('#pack');
 await tap('#bag');await p.touchscreen.tap(833,377);await hidden('#pack');
 assert.equal(await p.getAttribute('#bag','data-kind'),'linko');
 await tap('#bag');await tap('[data-kit=maila]');
 await turn('landscape-secondary');
 const right=await check('right',59);assert.equal(right.status,safe.status);
 await capture('saareke-oikea');
 await tap('#bag');await capture('varusteet-oikea');await tap('[data-kit=maila]');await hidden('#pack');
 await turn('landscape-primary');await p.reload();await visible('#bag');await frame();await check('left',7);
 await tap('#mini');await btn('Suuri');await outside();await frame();
 const big=await measure();assert.deepEqual([big.w,big.h],[544,306]);assert.equal(big.map.x,59);
 await tap('#mini');await btn('Pois');await outside();await hidden('#mini');await visible('#map');
 await tap('#map');await btn('Pieni');await outside();await frame();await check('left',7);
 await size(1536,709);await check('left',7);
 await size(390,844);assert.equal((await measure()).h,174);await tap('#bag');
 assert.equal(await p.locator('#pack button').evaluateAll(bs=>new Set(bs.map(b=>b.getBoundingClientRect().y)).size),4);
 await p.touchscreen.tap(384,830);
 await size(568,320);
 await tap('#mini');await visible('#goPoint');
 const label=await p.locator('#goPoint option').evaluateAll(opts=>opts.find(o=>o.textContent.startsWith('Sisään · Kalliorinteen sairaala'))?.textContent);
 assert(label);await p.selectOption('#goPoint',{label});await hidden('#desk');await frame();
 const room=await measure();
 assert(room.label.includes('Kalliorinteen sairaala')&&room.label.includes('1.')&&!room.overflow,JSON.stringify(room));
 assert.equal(room.map.x,59);await capture('kerros-vaaka');
 await tap('#mini');await btn('Ulos kadulle');await hidden('#desk');
 await size(844,390);await options('right');await check('right',59);
 await turn('landscape-secondary');await check('left',7);
 await turn('');await check('safe',59);
 await options('left');await check('left',7);
 await p.evaluate(()=>window.dispatchEvent(new Event('orientationchange')));await frame();await check('safe',59);
 await options('safe');await turn('landscape-primary');await check('safe',59);
 console.log('OK Vaaka 14 · 59/59, kumpikin suunta, epävarma kierto, asetuksen palautus, karttakoot, turva-alue ja pitkä sisätilan nimi')
};
