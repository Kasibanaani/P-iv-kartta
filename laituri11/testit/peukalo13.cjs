// Käyttää samaa paikallista HTTP-peliä ja selainta kuin Tarinastudion koe.
// Aja PEUKALO=1 node testit/modet10-selain.cjs. Ei muutoksia pelin tilaan.
const assert=require('node:assert/strict');
module.exports=async function check({p,kit,sizes,tap,at,btn,outside,visible,hidden,screen,capture,frame}){
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lautturi:ohjaus:1')));
 const kind=()=>p.getAttribute('#bag','data-kind');
 const pause=()=>tap('#pause');
 const fit=async sel=>assert(await p.locator(sel).evaluate(e=>e.scrollWidth<=e.clientWidth+1),sel);
 const phone=async size=>{
   await screen(size,'#bar');await frame();
   const {width:w,height:h}=size;
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const boxes=async selector=>p.locator(selector).evaluateAll(els=>els.filter(b=>b.offsetWidth&&getComputedStyle(b).visibility!=='hidden').map(b=>{
     const {x,y,width:w,height:h}=b.getBoundingClientRect();
     return {id:b.id||b.dataset.kit,x,y,w,h,hit:b.contains(document.elementFromPoint(x+w/2,y+h/2))}
   }));
   function valid(list){
     for(const [i,a] of list.entries()){
       assert(a.hit&&a.x>=-1&&a.y>=0&&a.w>=44&&a.h>=44&&a.x+a.w<=w+1&&a.y+a.h<=h+1,JSON.stringify(a));
       for(const b of list.slice(i+1))assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,JSON.stringify([a,b]))
     }
   }
   const hud=await boxes('#bar button');
   valid(hud);
   for(const id of ['mini','bag','turn','writeHere','pause','drive','ride','talk'])assert(hud.find(b=>b.id===id),id);
   const find=id=>hud.find(b=>b.id===id);
   assert(!find('map'));assert((await p.textContent('#place13')).length>2);
   assert.equal((await p.textContent('#bag')).trim(),'');
   if(h>w){
     // Kohdemerkki seuraa paperia. Kaikkien, myös merkin, mitat ja osumat tarkistetaan yllä.
     assert.deepEqual(hud.filter(b=>b.y<h/2&&b.id!=='inspectMark').map(b=>b.id),['mini']);
     const space=await p.evaluate(()=>[10,innerWidth-10].map(x=>document.elementFromPoint(x,innerHeight-34).id));
     assert.deepEqual(space,['pad','pad'])
   }else{
     const cam=find('turn'),bag=find('bag'),pauseButton=find('pause'),pen=find('writeHere');
     assert(cam.y<80&&bag.x>w-120&&find('mini').x<90);
     assert.equal(cam.x,bag.x);assert.equal(cam.y,pauseButton.y);
     assert.equal(pen.x,pauseButton.x);assert(pen.y+pen.h<=bag.y);
     assert(bag.y+bag.h<h/2&&bag.y+bag.h>h/2-12);
     assert(await p.evaluate(()=>[.52,.65,.82,.95].every(y=>[.05,.95].every(x=>
       document.elementFromPoint(x*innerWidth,y*innerHeight).id==='pad'))))
   }
   if(process.env.SHOTS&&[320,390,844].includes(w)){await frame();await capture('hud-'+w)}
   await tap('#bag');await hidden('#bag');const options=await boxes('#pack button');
   assert.equal(options.length,5);assert(options.some(b=>b.id==='rope'));valid(options);
   if(w>h){
     assert.equal(new Set(options.map(b=>b.y)).size,2);
     assert.equal(new Set(options.map(b=>b.x)).size,3);
     assert(options.every(b=>b.x>=w/2&&b.y>=h/2));
   }else assert(new Set(options.map(b=>b.y)).size>2);
   if([320,390,844].includes(w))await capture('kaari-'+w);
   await at(w-6,h-12);await hidden('#pack');await visible('#bag');
   await pause();await fit('#panel');
   assert.equal(await p.textContent('#heading'),'Tarina · Helsinki');
   assert(!await p.isVisible('#section'));
   if(w===390||w===844)await capture('tauko-'+w);
   await btn('Ohjaus ja asetukset');await fit('#panel');await tap('#panelTrail div button');await visible('.pauseMenu');
   await outside();await hidden('#veil');
   console.log('OK',w,h,'painikkeet, vapaat nurkat, viuhka ja valikkopolku')
 };
 await p.evaluate(()=>{window.padCount=0;for(const ev of ['pointerdown','pointerup','click'])document.getElementById('pad').addEventListener(ev,()=>padCount++,true)});
 for(const size of sizes)await phone(size);
 await screen(sizes[0],'#bar');
 assert.equal(await p.evaluate(()=>padCount),0);
 await tap('#bag');await tap('[data-kit=empty]');assert.equal(await kind(),'empty');
 await tap('#bag');await at(sizes[0].width-6,sizes[0].height-12);await hidden('#pack');assert.equal(await kind(),'empty');
 await tap('#bag');await tap('[data-kit=maila]');assert.equal(await kind(),'maila');
 await tap('#turn');assert.equal((await state()).kam,1);
 assert.equal(await p.textContent('#turn text'),'A');
 await tap('#turn');assert.equal((await state()).kam,0);
 const large=async()=>{
   await visible('#mini');await hidden('#map');
   const box=await p.locator('#mini canvas').boundingBox();
   assert(Math.abs(box.width/box.height-16/9)<.02);
   if(sizes[0].width<480)assert(box.width>sizes[0].width*.85)
 };
 await tap('#mini');await btn('Suuri');await outside();await large();if(process.env.SHOTS)await frame();await capture('suuri');
 await tap('#mini');await btn('Pois');await outside();await hidden('#mini');await visible('#map');
 await tap('#map');await btn('Pieni');await outside();await visible('#mini');await hidden('#map');
 await pause();await btn('Aikajana');await btn('+ Uusi vaihe');await p.fill('#stageText','Koe 13');
 await btn('Lisää sijainti');await visible('#studioMap');assert.equal(await p.locator('#desk .miniSizes').count(),0);
 await btn('Lisää oma paikka');await tap('#deskTrail>button');assert.equal(await p.inputValue('#stageText'),'Koe 13');
 await btn('Lisää muistiinpano');await outside();await hidden('#desk');await hidden('#veil');
 await pause();await btn('Aikajana');await tap('.steps11 button');assert.equal(await p.inputValue('#stageText'),'Koe 13');
 await tap('#deskTrail div button:first-child');await visible('.pauseMenu');await outside();
 if(!kit&&!process.env.DESKTOP){
   const c=await p.context().newCDPSession(p);
   const a={id:1,x:24,y:sizes[0].height-66};
   const send=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
   const center=async q=>{const b=await p.locator(q).boundingBox();assert(b,q);return {id:2,x:b.x+b.width/2,y:b.y+b.height/2}};
   await send('touchStart',a);
   a.y-=30;await send('touchMove',a);
   for(const selector of ['#turn','#bag','[data-kit=empty]']){
     const b=await center(selector);await send('touchStart',a,b);await send('touchEnd',b);
     await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
   }
   await send('touchEnd');assert.equal(await kind(),'empty');assert.equal((await state()).kam,1);
   await tap('#bag');await tap('[data-kit=maila]');
   await send('touchStart',a);const b={id:2,x:sizes[0].width-22,y:a.y};
   await send('touchStart',a,b);a.y-=20;b.y-=30;await send('touchMove',a,b);await send('touchCancel');
   console.log('OK Chromium · kaksi samanaikaista kosketusta, kameran vaihto ja valinta')
 }else await tap('#turn');
 await tap('#mini');await btn('Suuri');await outside();
 if(!process.env.LIVE_CLOCK&&!process.env.DESKTOP)await module.exports.observe(p);
 await p.reload();await visible('#bag');await large();
 assert.equal(await p.textContent('#turn text'),'A');
 await tap('#mini');await btn('Pieni');await outside();
 console.log('OK kamera, kolme karttakokoa, tekstin säilyminen ja lataus');
 if(!process.env.LIVE_CLOCK&&!process.env.DESKTOP){
   await module.exports.camera({p,tap,capture,btn,visible,hidden,outside});
   await require('./vaaka14.cjs')({p,tap,capture,btn,visible,hidden,outside,frame})
 }
};
// Kameraa mitataan samasta projektiosta kuin pelimaailman muistilappuja.
// Havainnoi simulaation paikkaa julkisen luontikutsun kohdalta, kuten valikot9.
module.exports.observe=async p=>p.addInitScript(()=>{
 document.addEventListener('DOMContentLoaded',()=>{
   const mod=globalThis.LautturiBotit,create=mod.create;
   mod.create=(s,...args)=>{
     window.subject13=s;window.alignments13=0;
     const align=s.align;
     s.align=(...a)=>{window.alignments13++;return align(...a)};
     return create(s,...args)
   }
 })
});
module.exports.camera=async({p,tap,capture,btn,visible,hidden,outside})=>{
 const advance=async n=>p.evaluate(count=>{
   const points=[];
   const s=window.subject13;
   for(let i=0;i<count;i++){
     window.t13=(window.t13||performance.now()+1000)+55;
     window.nextFrame(t13);
     const [x,y]=Gfx.project(s.P.x,.85,s.P.z);
     const k=Math.max(1,Math.round(innerHeight*devicePixelRatio/176))/devicePixelRatio;
     points.push({x:.5+x*k/innerWidth,y:.5+y*k/innerHeight,a:s.C.c,X:s.P.x,Z:s.P.z})
   }
   return points
 },n);
 const centered=(q,y)=>assert(Math.abs(q.x-.5)<.003&&Math.abs(q.y-y)<.003,JSON.stringify(q));
 const change=async sign=>{
   await tap('#turn');
   const path=await advance(7);
   for(let i=1;i<path.length;i++){
     const d=sign*(path[i].y-path[i-1].y);
     assert(d>=-.001&&d<.047,JSON.stringify(path))
   }
   centered(path.at(-1),sign>0?2/3:.5);
   return path.at(-1)
 };
 const wide=async(width,height)=>{
   await p.setViewportSize({width,height});
   await p.waitForFunction(w=>innerWidth===w,width);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const [q]=await advance(1);centered(q,2/3);
   return q
 };
 if(await p.textContent('#turn text')==='M')await tap('#turn');
 await wide(844,390);await advance(1);await capture('auto');
 await p.touchscreen.tap(82,302);assert.equal(await p.evaluate(()=>alignments13),1);
 const q=await change(-1);await advance(1);await capture('manual');
 await p.touchscreen.tap(82,302);assert.equal(await p.evaluate(()=>alignments13),1);
 const drag=async(dir,from)=>{
   await p.evaluate(d=>{
     const pad=document.querySelector('#pad');
     for(const [type,y] of [['pointerdown',280],['pointermove',280+55*d]])
       pad.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:71,clientX:83,clientY:y,bubbles:true}))
   },dir);
   const path=await advance(5);
   for(const r of path)centered(r,.5);
   await p.evaluate(()=>document.querySelector('#pad').dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',pointerId:71,bubbles:true})));
   const to=path.at(-1);
   assert(((to.X-from.X)*Math.cos(from.a)+(to.Z-from.Z)*Math.sin(from.a))*dir<-.04,JSON.stringify([from,to]));
   return to
 };
 const down=await drag(1,q);await drag(-1,down);
 // Oikea sormi valitsee vasemman joko jo ohjatessa tai aloitettua viuhkan alta.
 if(p.context().browser().browserType().name()==='chromium'){
   const cd=await p.context().newCDPSession(p);
   const send=(type,...touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints});
   const a={id:1,x:42,y:285};
   const second=async selector=>{
     const r=await p.locator(selector).boundingBox();
     assert(r,selector);
     const b={id:2,x:r.x+r.width/2,y:r.y+r.height/2};
     await send('touchStart',a,b);await send('touchEnd',b)
   };
   const walk=async()=>{
     const pts=await advance(4),u=pts[0],v=pts.at(-1);
     assert(Math.hypot(v.X-u.X,v.Z-u.Z)>.025,'liike katkesi '+JSON.stringify(pts))
   };
   for(const first of [false,true]){
     if(first)await tap('#bag');
     a.y=285;await send('touchStart',a);
     a.y+=first?50:-50;await send('touchMove',a);
     if(!first)await second('#bag');
     await visible('#pack');await walk();
     const kind=first?'maila':'linko';
     await second('[data-kit='+kind+']');await hidden('#pack');
     await walk();assert.equal(await p.getAttribute('#bag','data-kind'),kind);
     await second('#bag');await visible('#pack');
     const b={id:2,x:823,y:365};
     await send('touchStart',a,b);await send('touchEnd',b);await hidden('#pack');
     assert.equal(await p.getAttribute('#bag','data-kind'),kind);
     assert.equal(await p.evaluate(()=>!!(subject13.attack||subject13.want)),false);
     await send('touchEnd');await advance(2)
   }
   // Taustan sulkeminen ei laukaise toimintoa, seuraava erillinen ele toimii.
   assert.equal(await p.evaluate(()=>!!(subject13.attack||subject13.want)),false);
   await p.touchscreen.tap(771,300);await advance(1);
   assert(await p.evaluate(()=>!!(subject13.attack||subject13.want)));
   await advance(24);
   await cd.detach();
   console.log('OK kaksi kosketusta · kävely ennen viuhkaa, viuhkasta ja valinnan jälkeen, oikea taustatäppäys')
 }
 await change(1);assert.equal(await p.evaluate(()=>alignments13),1);
 await wide(932,430);
 console.log('OK 844 ja 932 · kamera 2/3 → 1/2 → 2/3, pehmeä vaihto ja liike alas sekä ylös');
 await tap('#writeHere');await p.fill('#noteText','Paikkakoe');
 await visible('#deskReturn');await tap('#deskReturn');await hidden('#desk');
 await advance(1);await visible('#marks11 button');
 await tap('#marks11 button');assert.equal(await p.inputValue('#noteText'),'Paikkakoe');
 await outside();await hidden('#desk');
 await tap('#mini');await p.selectOption('#goPoint','0');await hidden('#desk');await advance(2);
 const [name,label]=await p.evaluate(()=>[subject13.trip.inside.name,subject13.trip.inside.levelLabel]);
 const place=await p.textContent('#place13');
 assert(place.includes(name)&&(!label||place.includes(label)));
 await tap('#mini');await btn('Ulos kadulle');await hidden('#desk');await advance(2);
 assert(!await p.evaluate(()=>!!subject13.trip.inside));
 console.log('OK lappu, lyhyen näkymän paluu, sisätila ja katu')
};
