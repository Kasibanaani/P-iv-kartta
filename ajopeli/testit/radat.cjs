'use strict';
/* Sama ohjaus, sama paikka, sama liike: 14 lyhyttä ajoa ja lentoa valmiilla ohjauksella.
   Vertailuluvut (karku-radat.json) on mitattu Karkun commitista d4c9bcf tällä samalla tiedostolla. Niitä ei päivitetä ajopelin koodista. */
const {sin,atan2}=Math;
function radat(Maa,Peli,uusi){
  const h=Peli.step,out={},cases=[
    ['tie suoraan',0,1390,20,0,t=>({set:50,steer:.05*sin(t)})],['tie mutkat',0,1470,22,0,t=>({set:25,steer:sin(t*1.7)})],['tie sladi',0,1380,25,0,t=>({set:25,steer:1,slide:t>.4&&t<1.6?-1:0})],
    ['tie sladi vasen',0,1392,30,0,t=>({set:32,steer:-1,slide:t>.3&&t<1.4?.7:0})],['tie jarru',0,1390,30,0,t=>({set:0,brake:t<1.2?1:0,steer:.4})],['pelto',0,300,20,14,t=>({set:20,steer:-.7,slide:t>.5?.8:0})],
    ['pelto suoraan',2,440,24,3,t=>({set:28,steer:.2*sin(t*3)})],['rantatie',1,200,18,0,t=>({set:24,steer:.5*sin(t*2)})],['rantatie sladi',1,300,20,0,t=>({set:22,steer:.8,slide:t>.3?-1:0})],['keula',0,1390,12,0,t=>({set:30,pull:t>.5&&t<2?1:0})],['pakki',0,1390,3,0,t=>({set:0,brake:1,steer:.6})]
  ];
  const kuva=g=>{const b=g.bike;return [b.x,b.y,b.z,b.yaw,b.v,b.lean,b.drift,b.slide,b.roll,b.pitch,b.wobble].map(v=>+v.toFixed(5))};
  const aja=(g,s,f)=>{const l=[];for(let i=0;i<s/h;i++){Peli.advance(g,h,{steer:0,set:undefined,brake:0,pull:0,x:0,y:0,...f(i*h)});if(i%12===0)l.push(kuva(g))}return l};
  const alku=(x,z,yaw,v)=>{Peli.reset();const g=uusi(),b=g.bike;Object.assign(b,{x,z,y:Maa.ground(x,z),yaw,v,set:v});Object.assign(g.boy,{x,z,y:b.y,yaw,look:yaw});return g};
  for(const [n,tie,s,v,sivu,f] of cases){const q=Maa.lineY(Maa.roads[tie].line,s),g=alku(q.x+q.dz*sivu,q.z-q.dx*sivu,atan2(q.dx,q.dz),v);out[n]=aja(g,2.6,f)}
  for(const [n,v,f] of [['lento kaarto',42,t=>({set:42,steer:sin(t)*.8})],['lento nousu',60,t=>({set:70,pull:t<1?.7:-.3})],['lento kiinni',50,t=>({set:50})]]){
    const g=alku(208,-264,4.42,v);Peli.glide(g);const a=aja(g,2.4,f);if(n==='lento kiinni')Peli.glide(g);out[n]=a.concat(aja(g,1.2,()=>({})))}
  return out;
}
module.exports=radat;
if(require.main===module){
  // Vertailuluvut Karkusta: node radat.cjs <karku/index.html> > karku-radat.json
  const vm=require('node:vm'),page=require('node:fs').readFileSync(process.argv[2],'utf8'),blocks=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]),box={console,Math,performance};box.globalThis=box;vm.createContext(box);
  const [Maa,Karku]=['Maa','Karku'].map((n,i)=>vm.runInContext(blocks[i].replace(/module\.exports\s*=\s*\w+/g,'void 0')+';'+n,box));
  console.log(JSON.stringify(radat(Maa,Karku,()=>{const g=Karku.fresh('vapaa',0);g.zombies=[];return g})));
}
