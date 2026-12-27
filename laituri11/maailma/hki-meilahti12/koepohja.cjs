// Paikallinen, julkaistavaa moottoria muuttamaton sovitus c4029633-pohjan kokeisiin.
'use strict';
const registry=require('./alueet.json');
function index(original){
 const adapted=original.includes('"hki-meilahti12-sibelius"')?original:original
  .replace('const extent=', 'Object.assign(TILES,'+JSON.stringify(registry)+'); OPEN_AREAS.push(...'+JSON.stringify(Object.keys(registry))+'); INDOORS.push("hki-meilahti12");const extent=')
  .replace("legacy.has(p.id)||","p.id==='hki7-lansi/hki7-tre'||legacy.has(p.id)||")
  .replace("if(maxSize<Math.max(N,H))","if(N*H>4500000||maxSize<Math.max(N,H))")
  .replace("for(let j=b;j<d;j+=40)for(let i=a;i<c;i+=40)",'const step=part.id.startsWith("hki-meilahti12")?64:40;for(let j=b;j<d;j+=step)for(let i=a;i<c;i+=step)')
  .replace("W.touch=(x,z,R)=>{",`
   const hki12=city?.id==="hki"&&top===-2500;
   if(hki12){
     for(const [a,b,c,d] of [[-2500,-500,-1500,-500],[-1500,-500,-1500,500],[-1000,-2500,-1000,-500],[-1000,-500,1500,-500]])hull(a,b,.025,c,d)
   }
   W.touch=(x,z,R)=>{
    if(hki12&&(z< -500?x>=-1000:x< -1500))return true;
  `);
 return adapted;
}
function routes(src){
 return src.replace("openPoint(world,t,gate.x,gate.z,3.5)","openPoint(world,city==='hki'?{left:-1500,right:1500,top:-500,bottom:500}:t,gate.x,gate.z,3.5)")
}
module.exports={index,routes};
