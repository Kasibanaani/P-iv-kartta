'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const a=src.indexOf('const Takaa='),b=src.indexOf('const Gfx=',a);
assert(a>=0&&b>a);
const {follow,metres,clearArm,distant}=new Function(src.slice(a,b)+';return Takaa')();
assert.deepEqual(metres,[6.35,6.73,7.16,8.54,10.45]);
const world=(...edges)=>({walls:[{edges}]}),empty=world();
const edge=(x,z,u,v)=>({x,z,u,v});
const near=(x,y,t=.0001)=>assert(Math.abs(x-y)<t,x+' / '+y);
const wall=world(edge(-14,-30,-14,30));
near(clearArm(wall,-19.5,-15,1,0,11),5.5-.325);
near(clearArm(wall,-19.5,-15,-1,0,11),11-.035);
near(clearArm(wall,-14.25,0,1,0,11),0);
near(clearArm(wall,-19.5,30.2,1,0,11),5.5-Math.sqrt(.29**2-.2**2)-.035);
near(clearArm(wall,-19.5,30.32,1,0,11),11-.035);
let count=0;
const S={P:{x:368,z:203,ta:0},C:{c:0},cam:0,W:empty,car:{riding:()=>false},trip:{cycling:()=>false}};
const lens=(n=3,old=null,w=844,h=390,px=2)=>follow(S,old,n,w,h,px,1/60);
for(const [w,h] of [[320,568],[390,844],[844,390],[568,320],[1280,800],[1440,900]]){
 for(let n=1;n<=5;n++)for(let i=0;i<64;i++){
   S.C.c=i*Math.PI/32;
   const px=2.27,cam=lens(n,null,w,h,px),{f,r}=cam.basis;
   near(cam.arm,metres[n-1]);near(cam.pitch,14*Math.PI/180);
   const [x,y]=cam.project(S.P.x,.83,S.P.z);
   near((x+Math.ceil(w/px)*.5)*px,w/2,.02);
   const screenY=(y+Math.ceil(h/px)*.5)*px/h;
   assert(screenY>.48&&screenY<.58);
   assert(cam.sees(S.P.x+f[0]*60,S.P.z+f[1]*60,0));
   assert(!cam.sees(S.P.x-f[0]*60,S.P.z-f[1]*60,0));
   const go=d=>cam.project(S.P.x+d[0],.83,S.P.z+d[1]);
   assert(go(f)[1]<y&&go(r)[0]>x);
   const [p,q]=go(f.map(v=>-v*20));assert(p< -1000&&q< -1000);
   // Käännä myös seinä. Keskellä ja kulmassa suojaväli pysyy samana.
   const end=k=>[S.P.x-3*f[0]+k*r[0],S.P.z-3*f[1]+k*r[1]];
   S.W=world(edge(...end(-5),...end(5)));
   const stuck=lens(n,cam,w,h,px);near(stuck.arm,3-.325);
   assert(stuck.pitch>cam.pitch&&stuck.eye[1]>cam.eye[1]);
   assert(stuck.visible(S.P.x,S.P.z));
   assert(!stuck.visible(S.P.x-4*f[0],S.P.z-4*f[1]));
   S.W=empty;const lifted=lens(n,stuck,w,h,px);
   assert(lifted.arm>stuck.arm&&lifted.arm<cam.arm);count++
 }
}
const objects=[{m:'tree0',x:44,z:1},{m:'lampOn',x:-57,z:1},{m:'tree0',x:25,z:1},{m:'lampOff',x:107,z:1},{m:'bin',x:42,z:1}];
const bins=new Map();
for(const o of objects){
 const id=Math.floor(o.x/16);
 if(!bins.has(id))bins.set(id,[]);
 bins.get(id).push(o)
}
const drawn=[];
distant({bins},0,0,28,(x,z,r)=>x+r>=0,o=>drawn.push(o));
assert.deepEqual(drawn,[objects[0]]);
S.car={riding:()=>true,speed:()=>27.78};S.cam=1;S.P.ta=Math.PI-.01;
const car=lens();S.P.ta=-Math.PI+.01;
const turned=lens(3,car);assert(turned.yaw>car.yaw&&turned.yaw-car.yaw<.01);
near(turned.back,7.16+1.45+1.6);
S.cam=0;S.C.c=1;near(lens(3,turned).yaw,1);
console.log('OK',count,'Helsingin takakameran asentoa, peitto, seinät, palautus ja auton käännös');
