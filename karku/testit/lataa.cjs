'use strict';
// Lukee pelin maailman ja logiikan samasta sivusta, jonka pelaaja saa. PELI=<polku> vaihtaa sivun: aja.sh antaa osista juuri kootun.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const page=fs.readFileSync(process.env.PELI||path.resolve(__dirname,'../index.html'),'utf8');
const blocks=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const box={console,Math,performance};box.globalThis=box;vm.createContext(box);
const [Maa,Karku]=['Maa','Karku'].map((name,i)=>vm.runInContext(blocks[i].replace(/module\.exports\s*=\s*\w+/g,'void 0')+';'+name,box));
// Sama maailma pienellä muutoksella, esimerkiksi yhdellä kylällä lisää.
const maailma=muuta=>{const own={console,Math,performance};own.globalThis=own;vm.createContext(own);return vm.runInContext(muuta(blocks[0]).replace(/module\.exports\s*=\s*\w+/g,'void 0')+';Maa',own)};
const {clamp,wrap}=Maa,{abs,max,min,sqrt,atan2,hypot,round}=Math;

// Kuljettaja, joka näkee saman kuin pelaaja: tien, autot ja zombit edessään.
// Se valitsee kaistalta väljimmän kohdan ja sovittaa vauhdin mutkaan.
function pilot(g,line,dir=1,vmax=30,o={}){
  const b=g.bike,k=Maa.nearest(line,b.x,b.z),at=i=>line[clamp(k+dir*i,0,line.length-1)],step=line.at(-1).s/(line.length-1);
  const far=max(6,round((10+b.v*1.5)/step)),half=o.half??3.6;let best=0,cost=1e9;
  const things=[];
  for(let i=0;i<=far;i++)for(const q of Maa.around(at(i).x,at(i).z))if(!things.includes(q)&&!q.rail)things.push(q);
  const walkers=g.zombies.filter(q=>q.alive&&!q.limp&&hypot(q.x-b.x,q.z-b.z)<20+b.v*2);
  const now=(b.x-at(0).x)*at(0).dz*dir-(b.z-at(0).z)*at(0).dx*dir;
  for(let w=-half;w<=half+.01;w+=.45){
    let c=abs(w-now)*.22+abs(w-1.2)*.12;
    for(let i=1;i<=far;i++){
      const q=at(i),x=q.x+q.dz*dir*w,z=q.z-q.dx*dir*w,near=1.4-i/far;
      for(const t of things){const [d]=Maa.gap(t,x,z);if(d<1.3)c+=(1.3-d)*14*near}
      for(const r of Maa.ramps){const f=(x-r.x)*r.s+(z-r.z)*r.c;if(f>-1&&f<r.len+1&&abs((x-r.x)*r.c-(z-r.z)*r.s)<r.w+.8)c+=12*near}
      for(const t of walkers){const s=i*step/max(6,b.v),d=hypot(t.x+(t.tx-t.x)*min(1,s*t.v/6)-x,t.z+(t.tz-t.z)*min(1,s*t.v/6)-z);if(d<1.7)c+=(1.7-d)*5*near}
    }
    if(c<cost){cost=c;best=w}
  }
  const p=at(max(2,round((3+b.v*.5)/step))),px=p.x+p.dz*dir*best,pz=p.z-p.dx*dir*best,e=wrap(atan2(px-b.x,pz-b.z)-b.yaw);
  let bend=0;for(let i=0;i<round(b.v*2/step)+4;i++)bend=max(bend,abs(at(i).bend));
  const v=min(vmax,sqrt((o.grip??13)/max(bend,.004)),cost>9?15:99);
  return {steer:clamp(e*2.6,-1,1),set:v,brake:b.v>v+2.5?.8:0,pull:0,x:0,y:0};
}
const quiet={steer:0,set:0,pull:0,x:0,y:0};
module.exports={Maa,Karku,maailma,pilot,quiet,page,blocks};
