// Käytä Vapaa- ja Tarina-painikkeita kuten pelaaja. Askella ruutukelloa.
// Vain Kimpun nurkan seinätesti siirtää hahmon suoraan toisen oven viereen.
// Rajaa mittaus WebGL:lle lähetettyihin kolmioihin, älä johda niistä laitteen FPS:ää.
'use strict';
const assert=require('node:assert/strict');
require('./kerrokset12-selain.cjs')(async({p,kit,tap,btn,frame,capture,home,run,hidden,visible,outside,point,intact})=>{
 const size=async(width,height)=>{await p.setViewportSize({width,height});await frame()};
 const view=async(label,low=true)=>{
   await frame();
   const a=await p.evaluate(()=>{
     const gl=Gfx.gl,tri=gl.drawElementsInstanced.bind(gl),send=gl.uniformMatrix4fv.bind(gl);
     let matrix,calls=0,triangles=0;
     gl.drawElementsInstanced=(...a)=>{calls++;triangles+=a[1]*a[4]/3;tri(...a)};
     gl.uniformMatrix4fv=(l,t,v)=>{if(v[15]!==1||Math.abs(Math.hypot(v[2],v[6],v[10])-1/30)<1e-6)matrix=v.slice();send(l,t,v)};
     try{nextFrame(window.t12+=48)}finally{gl.drawElementsInstanced=tri;gl.uniformMatrix4fv=send}
     const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,data=new Uint8Array(w*h*4);
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);let dark=0;
     for(let j=0;j<data.length;j+=4)if(data[j]+data[j+1]+data[j+2]<9)dark++;
     const low=Gfx.cam.low,p=sim.trip.person||sim.P;
     const r=document.getElementById('inspectMark').getBoundingClientRect(),s=Gfx.size.scale/devicePixelRatio;
     const q=[368.7,.05,203.5,1],v=[0,1,2,3].map(i=>q.reduce((a,b,j)=>a+b*matrix[i+4*j],0));
     const x=innerWidth*(1+v[0]/v[3])/2,y=innerHeight*(1-v[1]/v[3])/2;
     const [u,z]=Gfx.project(p.x,.85,p.z);
     return {calls,triangles,w,h,dark:dark/(w*h),low:!!low,back:low?.back,arm:low?.arm,angle:low?.yaw,
       error:gl.getError(),hero:[.5+u*s/innerWidth,.5+z*s/innerHeight],room:sim.trip.inside?.id,
       pin:r.width?Math.hypot(r.left+12-x,r.top+39-y):null,
       hit:r.width?document.elementFromPoint(r.x+23,r.y+23)?.closest('button')?.id:null}
   });
   console.log(label,JSON.stringify(a));await capture(label);
   assert.equal(a.error,0);assert.equal(a.low,low);assert(a.calls>0&&a.dark<.012);
   assert(a.hero.every(n=>n>.09&&n<.86));return a
 };
 const paper=async label=>{
   const a=await view(label);assert(a.pin!=null&&a.pin<1,JSON.stringify(a));assert.equal(a.hit,'inspectMark');
   await tap('#inspectMark');await visible('#inspectView img');await tap('#inspectView form button');await hidden('#inspectView');await frame();return a
 };
 const settings=async()=>{await tap('#pause');await btn('Ohjaus ja asetukset')};
 const distance=async n=>{
   await settings();const range=p.locator('#distance22');await visible('#distance22');
   await range.press('Home');for(let i=1;i<n;i++)await range.press('ArrowRight');
   assert.equal(await range.inputValue(),String(n));await outside();await hidden('#veil')
 };
 await p.evaluate(()=>localStorage.setItem('lautturi:ohjaus:1',JSON.stringify({pitch:62,zoom:14,kam:0,saa:[1,3]})));
 await p.setViewportSize({width:844,height:390});await run('hki',false,0);
 await view('ylhaalla',false);await tap('#pause');await btn('Vaihda takakameraan');
 assert.equal((await paper('tori')).back,7.16);
 await size(390,844);await paper('pysty');
 await distance(1);assert.equal((await paper('lahella')).back,6.35);
 await size(320,568);await paper('kapea');
 await distance(5);assert.equal((await paper('kaukana')).back,10.45);
 await size(568,320);await paper('vaaka');
 await tap('#turn');assert.equal(await p.getAttribute('#turn','data-auto'),'1');
 await tap('#turn');assert.equal(await p.getAttribute('#turn','data-auto'),'0');
 await tap('#drive');await visible('#speed');await view('auto');
 await tap('#turn');await frame();
 const before=await p.evaluate(()=>({angle:sim.P.a,yaw:Gfx.cam.low.yaw}));
 await p.keyboard.down('w');await p.keyboard.down('d');await frame();await frame();
 await p.keyboard.up('w');await p.keyboard.up('d');
 const turning=await view('kaannos');assert(turning.angle!==before.yaw);
 assert(await p.evaluate(a=>sim.P.a!==a&&Gfx.cam.low.auto,before.angle));
 await tap('#turn');await frame();
 assert(await p.evaluate(a=>Math.abs(Gfx.cam.low.yaw-a)<.01,turning.angle));
 for(let i=0;i<7&&await p.evaluate(()=>sim.car.speed()>0);i++)await frame();
 assert.equal(await p.evaluate(()=>sim.car.speed()),0);
 await tap('#drive');await hidden('#speed');
 await home();await run('hki',false,0);await tap('#ride');await view('pyora');
 await p.keyboard.down('w');await frame();await frame();await p.keyboard.up('w');await frame();
 assert(await p.evaluate(()=>sim.trip.cycling()&&Math.abs(sim.trip.speed-20/3.6)<.0001));
 await tap('#ride');await home();await run('hki',false,0);
 await p.keyboard.down('w');
 await frame();assert.equal(await p.evaluate(()=>sim.P.mv),4.3);
 for(let i=0;i<7&&!await p.isVisible('#use');i++)await frame();
 await p.keyboard.up('w');await frame();
 assert.equal(await p.evaluate(()=>sim.P.mv),0);
 assert.match(await p.textContent('#use'),/Sisään · Valopaja/);
 await paper('ovi');
 await tap('#use');await frame();await hidden('#inspectMark');
 assert.equal((await view('sali',false)).room,'hki-valopaja/paja');await tap('#use');
 assert.equal((await view('takaisin')).back,10.45);
 await p.evaluate(()=>{
   const {x,z}=sim.trip.find('hki3-ita/kukka');
   Object.assign(sim.P,{x,z});Object.assign(sim.C,{x,z,c:-Math.PI/2,t:1})
 });
 const corner=await view('seina');assert(corner.arm<corner.back-.5);await intact();
 await home();await run('hki',true);assert.equal((await paper('tarina')).back,10.45);
 await point('Sisään · Valopaja');await view('tarinasali',false);
 await tap('#use');await view('tarinakatu');
 await size(1280,800);await point('Ovelle · Kalliorinteen sairaala');await view('sairaala');
 await size(1440,900);await view('sairaalaiso');
 await tap('#pause');await btn('Vaihda yläkameraan');await view('vanha',false);
 const old=await p.evaluate(()=>JSON.parse(localStorage.getItem('lautturi:ohjaus:1')));
 assert.deepEqual([old.pitch,old.zoom,old.saa,old.behind22,old.distance22],[62,14,[1,3],false,5]);
 await size(568,320);
 await home();await run('tre',false,0);await view('tampere',false);await settings();
 assert.equal(await p.locator('#distance22').count(),0);await outside();await hidden('#veil');
 await home();await run('jyv',false,0);await view('jyvaskyla',false);await intact();
 console.log(kit?'WebKit':'Chromium','takakamera, suurennuslasi, ajoneuvot, seinä, sisätilat, vanhat tiedot OK')
}).catch(e=>{console.error(e);process.exitCode=1})
