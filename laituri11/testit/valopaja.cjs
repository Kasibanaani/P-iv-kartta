'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const code=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const {Valopaja:V,Mod}=Function(code('engine')+'\n'+code('models')+'\nreturn {Valopaja,Mod}')();
const R=require('../retki.js'),[r]=R.roomsOf(require('../maailma/hki-valopaja/sisat.json'),'hki-valopaja','hki');
assert.equal(r.id,V.id);
const zone=(x,z)=>V.zone(r,x,z);
for(let x=.025;x<20;x+=.05)for(let z=.025;z<26;z+=.05)
 assert.equal(r.zones.filter(({box:[l,t,h,b]})=>x>=l&&z>=t&&x<h&&z<b).length,1);
const loop=[r.entry,[10,9.5],[10,4],[3.5,4],[3.5,9.5],[10,9.5],r.entry];
const crossed=[];
for(const path of [loop,loop.slice().reverse()]){
 let last;
 for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[a,b]=path[i];
   for(let v=0;v<=500;v++){
     const u=x+(a-x)*v/500,w=z+(b-z)*v/500;
     assert(R.free(r,u,w),'Kulku '+u+' '+w);
     const next=zone(u,w).id;
     if(last&&next!==last)crossed.push([last,next]);
     last=next
   }
 }
}
assert.equal(crossed.length,10);
for(const [l,h,x,z,d] of r.portals){
 const side=l==='tauko';
 for(const [a,b] of [[l,h],[h,l]])assert(crossed.some(([m,n])=>m===a&&n===b));
 const near=k=>zone(x+(side?k:0),z+(side?0:k)).id;
 assert.deepEqual([near(-.001),near(.001)].sort(),[l,h].sort());
 assert(!R.free(r,x+(side?0:d/2+.25),z+(side?d/2+.25:0)))
}
let total=0,count=0;
for(const a of r.zones){
 const [l,t,h,b]=a.box,part=V.slice(r,a),model=Mod.interior(r,a);
 total+=part.items.length;
 assert(model.lights.length&&model.buf.byteLength>1000);
 for(const [x,,z]of model.lights)assert.equal(zone(x,z),a);
 // Yhteisiä laatikon kärkiä ei saa siirtää moneen kertaan kerroksen koordinaatistoon.
 const v=new Float32Array(model.buf),c=new Uint8Array(model.buf);
 for(let j=0;j<v.length;j+=5){
   const x=v[j],z=v[j+2],mat=c[j*4+19];
   assert(Number.isFinite(x+z));
   if(mat!==21&&mat!==24&&v[j+1]>.03)assert(x>=l-1.5&&x<=h+1.5&&z>=t-1.5&&z<=b+1.5,[x,z,a.name].join(' '))
 }
 for(const [w,y] of [[160,284],[195,422],[422,195],[341,256]])
 for(const pitch of [45,62,90])for(const zoom of [9,14,18])for(let i=0;i<16;i++){
   const theta=i*Math.PI/8,ct=Math.sin(pitch*Math.PI/180),st=Math.cos(pitch*Math.PI/180);
   const f=[Math.cos(theta),Math.sin(theta)],s=[-f[1],f[0]],u=[f[0]*ct,st,f[1]*ct];
   let prev=null;
   for(const [x,z]of [[l+.4,t+.4],[h-.4,b-.4],a.at])for(const lift of [0,y/(6*zoom*ct)]){
     const goal={x:x+lift*f[0],z:z+lift*f[1]};
     const cur=V.follow(prev,a,{x,z},{f,r:s,u},goal,w,y,zoom,.016);
     const scale=cur.k*zoom,dx=x-cur.x,dz=z-cur.z;
     assert(scale<=21.001&&scale>=zoom);
     assert(Math.abs((dx*s[0]+dz*s[1])*scale)<w*.321);
     assert(Math.abs((dx*u[0]+dz*u[2]+.85*st)*scale)<y*.231);
     prev=cur;count++
   }
 }
}
assert.equal(total,r.items.length);
console.log('Valopaja · neljä aluetta, aukot molempiin suuntiin, rajatut mallit ja valot,',count,'kameratarkistusta OK')
