// Peli käynnistyy oikeista aloituspainikkeista tyhjällä selainprofiililla.
// Vapaassa ohitetaan pitkät katuosuudet siirtämällä lähtöpiste talon luo.
// Sisällä reitit kävellään törmäystarkistuksin ilman väliruutujen piirtoa.
'use strict';
const assert=require('node:assert/strict');
const cases={
 hki:['hki3-ita/kukka','hki-meilahti12/torni-k0','Vastaanottohuone'],
 tre:['tre-sisat12/kukka-0','tre-sisat12/kudelma-0','Kahvila'],
 jyv:['jyv3-ita/kello','jyv-sisat12/forum-katu','Paahtimo']
};
// Pienet sivuhuoneet, kapeat tilat ja suuret salit. Indeksit seuraavat
// testattavan seinäaineiston alueita. Pelissä niitä ei tallenneta.
const samples={
 hki:[['hki3-lansi/kaiku',1],['hki3-lansi/hidas']],
 tre:[['tre-sisat12/raami-0',0,1],['tre3-lansi/laine'],['tre-sisat12/viila-0',0]],
 jyv:[['jyv-sisat12/keila-soitto',6,5],['jyv3-ita/vyyhti',0],['jyv-sisat12/matkakeskus-halli']]
};
require('./kerrokset12-selain.cjs')(async({p,kit,tap,btn,hidden,frame,outside,capture,intact,home,run,point,state,doc})=>{
 const advance=()=>p.evaluate(()=>window.nextFrame(window.t12=Math.max(performance.now(),(window.t12||0)+48)));
 const camera=async n=>{
   if(await p.getAttribute('#turn','data-auto')!==String(n))await tap('#turn');
   assert.equal(await p.evaluate(()=>Number(sim.cam)),n)
 };
 const size=async wide=>{
   await p.setViewportSize(wide?{width:844,height:390}:kit?{width:390,height:844}:{width:320,height:568});
   await p.evaluate(()=>new Promise(requestAnimationFrame))
 };
 const zoom=async value=>{
   await tap('#pause');await btn('Ohjaus ja asetukset');
   await p.locator('.sliders input[min="9"]').evaluate((el,n)=>{
     el.value=n;for(const type of ['input','change'])el.dispatchEvent(new Event(type,{bubbles:true}))
   },value);
   await outside();await hidden('#veil')
 };
 const walk=async target=>p.evaluate(target=>{
   const t=sim.trip,r=t.inside,a=t.person,R=LautturiRetki;
   const [x,z]=typeof target==='string'?r[target]:target;
   if(!R.free(r,x,z))throw Error('Varattu kohta '+[x,z]);
   const queue=[[a.x,a.z,-1]],seen=new Set(),path=[];
   for(let j=0;j<queue.length;j++){
     const [u,v]=queue[j];
     if(Math.hypot(u-x,v-z)<.15){
       for(let i=j;i>0;i=queue[i][2])path.push(queue[i]);
       break
     }
     for(const [dx,dz] of [[.2,0],[0,.2],[-.2,0],[0,-.2]]){
       const b=u+dx,c=v+dz,key=Math.round(5*(b-a.x))+','+Math.round(5*(c-a.z));
       if(seen.has(key))continue;
       seen.add(key);
       if(R.free(r,b,c)&&R.free(r,(u+b)/2,(v+c)/2))queue.push([b,c,j])
     }
   }
   for(const [u,v] of [...path.reverse(),[x,z]]){
     const d=Math.hypot(u-a.x,v-a.z);
     if(d<1e-6)continue;
     if(d>.21)throw Error('Ei reittiä '+[r.id,a.x,a.z,x,z]);
     const n=Math.ceil(d/.04),lx=(u-a.x)/d,ly=(a.z-v)/d;
     for(let i=0;i<n;i++)t.step(d/n/3.25,{lx,ly});
     if(Math.hypot(u-a.x,v-a.z)>.001)throw Error('Törmäys '+[r.id,u,v])
   }
   a.ta=a.a
 },target);
 let count=0;
 const inspect=async(tag,room,action,zoom)=>{
   const m=await p.evaluate(()=>{
     const labels=[],proto=CanvasRenderingContext2D.prototype,fill=proto.fillText;
     proto.fillText=function(s,...args){if(this.canvas.id==='hud')labels.push(s);return fill.call(this,s,...args)};
     try{nextFrame(window.t12=Math.max(performance.now(),(window.t12||0)+48))}finally{proto.fillText=fill}
     const gl=Gfx.gl,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,data=new Uint8Array(w*h*4);
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
     const t=sim.trip,a=t.person,r=t.inside,area=LautturiRetki.indoorPlan(r).at(a.x,a.z);
     const [u,v]=Gfx.project(a.x,.85,a.z),k=Gfx.size.scale/devicePixelRatio;
     let dark=0;
     for(let i=0;i<data.length;i+=4)if(data[i]+data[i+1]+data[i+2]<9)dark++;
     const use=document.querySelector('#use');
     return {id:r.id,area:area.name,key:area.id,label:document.querySelector('#place13').textContent,labels,
       x:.5+u*k/innerWidth,y:.5+v*k/innerHeight,ppu:Gfx.PPU,cam:sim.cam,dark:dark/(w*h),error:gl.getError(),lost:gl.isContextLost(),
       use:use.hidden?'':use.textContent,bag:!document.querySelector('#bag').hidden}
   });
   assert.equal(m.id,room,tag);assert(m.bag&&!m.error&&!m.lost&&m.dark<.01,JSON.stringify(m));
   assert(m.x>.16&&m.x<.84&&m.y>.25&&m.y<.75,JSON.stringify(m));
   assert(m.ppu>=zoom-.001&&m.ppu<=21.001,JSON.stringify(m));
   assert(!m.labels.some(l=>/Ulos|Portaat|\d+ m$/.test(l)),JSON.stringify(m));
   assert(action?m.use.startsWith(action):!m.use,JSON.stringify(m));
   if(m.area!=='Sisätila')assert(m.label.includes(m.area),JSON.stringify(m));
   count++;
   // WebKit esittää koon vaihtumisen jälkeen piirtoalustan seuraavalla
   // pystytahdistuksella. Yllä luetaan nimenomaan ensimmäinen peliruutu.
   if(process.env.SHOTS){await frame();await capture(tag)}
   console.log(tag,m.area,m.cam?'A':'M',m.ppu.toFixed(2),'musta',m.dark);return m
 };
 const equip=async kind=>{
   await tap('#bag');await tap('[data-kit="'+kind+'"]');await hidden('#pack');
   assert.equal(await p.getAttribute('#bag','data-kind'),kind)
 };
 const rest=()=>p.evaluate(()=>{for(let i=0;i<80;i++){sim.step(1/60,{});sim.pack.idle(1/60)}});
 async function gear(){
   const {width:w,height:h}=p.viewportSize();
   await equip('empty');assert(await p.evaluate(()=>sim.emptyHands));
   await p.touchscreen.tap(Math.round(w*.7),Math.round(h*.58));await advance();
   assert.equal(await p.evaluate(()=>sim.voima.gesture?.kind),'hand');await rest();
   await p.keyboard.press('ArrowUp');await advance();
   assert.equal(await p.evaluate(()=>sim.voima.gesture?.kind),'kick');await rest();
   await equip('linko');
   await p.touchscreen.tap(Math.round(w*.7),Math.round(h*.58));await advance();
   assert(await p.evaluate(()=>sim.gear.item().kind==='linko'&&sim.gear.face()!=null));
   await equip('puukko');await p.keyboard.press('ArrowUp');await advance();
   assert(await p.evaluate(()=>sim.gear.item().kind==='puukko'&&sim.gear.face()!=null));
   await equip('maila');await p.touchscreen.tap(Math.round(w*.7),Math.round(h*.58));await advance();
   assert(await p.evaluate(()=>!!sim.attack&&sim.P.cd>0));
   await rest();
   assert(await p.evaluate(()=>!sim.attack&&sim.P.cd===0))
 }
 const climb=async level=>{
   const before=await state();
   await tap('#use');await btn(before.floors[level]);await hidden('#veil');await advance();
   const after=await state();assert.equal(after.level,level);assert.deepEqual([after.x,after.z],after.stairs);
   return after.room
 };
 for(const city of (process.env.AREAS||'hki,tre,jyv').split(','))for(const story of [false,true]){
   const tag=city+(story?'-tarina':'-vapaa'),[small,big,to]=cases[city];
   await size(true);await run(city,story,0);await advance();await camera(0);
   await gear();
   const enter=async(id,direct=false)=>{
     const name=await p.evaluate(id=>sim.trip.find(id).name,id);
     if(story){
       await point((direct?'Sisään':'Ovelle')+' · '+name);
       if(direct){await advance();return}
     }else{
       await p.evaluate(id=>{
         const {x,z}=sim.trip.find(id);
         Object.assign(sim.P,{x,z});Object.assign(sim.C,{x,z})
       },id)
     }
     await advance();
     assert(await p.isVisible('#use'),name+' · katuovi');
     assert.equal(await p.textContent('#use'),'Sisään · '+name);
     await tap('#use');await advance()
   };
   await zoom(9);await enter(small,true);
   await inspect(tag+'-pieni',small,'Takaisin',9);
   await size(false);await camera(1);await zoom(18);
   await inspect(tag+'-pysty',small,'Takaisin',18);
   await gear();await camera(0);
   // Kadun kulkijaa ei voi valita huoneesta. Köysi jättää varusteen ennalleen.
   const beforeRope=await p.getAttribute('#bag','data-kind');
   await tap('#bag');await tap('#rope');await hidden('#pack');
   assert.match(await p.innerText('#say'),/Köysi.*kadulla/);
   assert.equal(await p.getAttribute('#bag','data-kind'),beforeRope);
   assert(await p.isHidden('#veil')&&await p.isHidden('#talk'));
   if(city==='hki'){
     await tap('#pause');await btn('Pelikoe ja taidot');
     await tap('[data-skill=linko] button:first-of-type');
     assert.equal(await p.textContent('[data-skill=linko] b'),'4/5');
     const red=p.locator('[data-power="12"]');
     assert(await red.nth(1).isDisabled());await tap(red.first());await advance();
     assert.equal(await p.getAttribute('#hearts','aria-valuenow'),'12');
     assert(await p.isHidden('#use')&&await p.isHidden('#bag'));
     for(let i=0;i<6;i++)await rest();
     await advance();assert(await p.isVisible('#use')&&await p.isVisible('#bag'))
   }
   await tap('#use');await advance();assert(!(await state()).room);
   await enter(big);const initial=await inspect(tag+'-aula',big,'Takaisin',18);
   await zoom(14);await size(true);await camera(1);
   const gate=await p.evaluate(to=>{
     const {inside:r,person:a}=sim.trip,v=LautturiRetki.indoorPlan(r);
     const {x,z,dx,dz}=v.parts.get(v.at(a.x,a.z)).open.find(g=>g.to.name===to);
     return [[x+.04*dx,z+.04*dz],[x-.04*dx,z-.04*dz]]
   },to);
   await walk(gate[0]);const a=await inspect(tag+'-ennen',big,'',14);assert.equal(initial.key,a.key);
   await walk(gate[1]);const b=await inspect(tag+'-jalkeen',big,'',14);assert.equal(b.area,to);assert.notEqual(a.key,b.key);
   assert(Math.abs(a.ppu-b.ppu)<4);
   await camera(0);await walk(gate[0]);assert.equal((await inspect(tag+'-takaisin',big,'',14)).key,a.key);
   await walk('stairs');await advance();await inspect(tag+'-portaat',big,'Portaat',14);
   const floor=await climb(1);await size(false);await camera(1);
   await inspect(tag+'-ylakerta',floor,'Portaat',14);
   assert.equal(await climb(0),big);await walk('entry');await advance();assert(await p.isVisible('#use'));
   await tap('#use');await advance();assert(!(await state()).room);
   for(const [id,...steps] of samples[city]){
     await size(!!steps.length);await camera(steps.length?1:0);
     await enter(id,true);
     for(const i of steps){
       const goal=await p.evaluate(i=>{
         const t=sim.trip,a=t.person,v=LautturiRetki.indoorPlan(t.inside);
         const d=v.parts.get(v.at(a.x,a.z)).open.find(g=>g.to===v.areas[i]);
         return [d.x-.32*d.dx,d.z-.32*d.dz]
       },i);
       await walk(goal)
     }
     const m=await inspect(tag+'-'+id.split('/')[1],id,steps.length?'':'Takaisin',14);
     if(steps.length){
       assert.equal(m.key,'view-'+steps.at(-1));await walk('entry');await advance()
     }
     assert(await p.isVisible('#use'),id+' · ulos');
     await tap('#use');assert(!(await state()).room)
   }
   await intact();if(!story)assert.equal(await doc(),null);
   await home();console.log(tag,'reppu, välineet, kynnys molempiin suuntiin, portaat ja paluu OK')
 }
 console.log(kit?'WebKit':'Chromium',count,'WebGL-tarkistusta OK')
}).catch(e=>{console.error(e);process.exitCode=1})
