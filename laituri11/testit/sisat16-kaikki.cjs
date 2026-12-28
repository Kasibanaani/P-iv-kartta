// Valinnainen koko aineiston WebGL-koe. Lataa kaupungit käyttöliittymästä.
// Vaihda kerrosta suoraan moottorissa. Ovet ja portaat testataan erikseen.
'use strict';
const assert=require('node:assert/strict');
require('./kerrokset12-selain.cjs')(async({p,kit,run,home,frame,intact,tap,btn})=>{
 let total=0,maxBlack=0;
 for(const [city,n] of [['hki',169],['tre',103],['jyv',103]]){
   await run(city,false,0);await frame();
   if(process.env.TAKAA==='1'&&city==='hki'){
     await tap('#pause');await btn('Vaihda takakameraan');await frame();
     assert(await p.evaluate(()=>!!Gfx.cam.low))
   }
   assert.equal(await p.evaluate(()=>sim.trip.rooms.length),n);
   for(let i=0;i<n;i+=5){
     const rows=await p.evaluate(i=>{
       const {trip}=sim,gl=Gfx.gl,result=[];
       for(const room of trip.rooms.slice(i,i+5)){
         const before=window.calls;
         trip.enter(room);
         nextFrame(window.t12=Math.max(performance.now(),(window.t12||0)+48));
         if(Gfx.cam.low)throw Error('Takakamera sisällä '+room.id);
         const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,data=new Uint8Array(4*w*h);
         gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
         let dark=0;
         for(let j=0;j<data.length;j+=4)if(data[j]+data[j+1]+data[j+2]<9)dark++;
         const [x,y]=Gfx.project(trip.person.x,.85,trip.person.z),k=Gfx.size.scale/devicePixelRatio;
         result.push({room:room.id,dark:dark/(w*h),draw:window.calls-before,
           x:x*k/innerWidth,y:y*k/innerHeight,error:gl.getError(),lost:gl.isContextLost()})
       }
       return result
     },i);
     for(const a of rows){
       assert(!a.lost&&!a.error&&a.draw>0&&a.dark<.01&&Math.abs(a.x)<.34&&Math.abs(a.y)<.25,JSON.stringify(a));
       total++;maxBlack=Math.max(maxBlack,a.dark)
     }
   }
   await intact();await home();console.log(city,n,'kerrosta OK')
 }
 assert.equal(total,375);console.log(kit?'WebKit':'Chromium',total,'pimeiden pikselien suurin osuus',maxBlack)
}).catch(e=>{console.error(e);process.exitCode=1})
