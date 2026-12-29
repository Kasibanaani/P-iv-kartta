'use strict';
// Lisämittaus Node 24:llä. Hyväksyntärajan ratkaisee edelleen alkuperäinen aja.sh kuorma.
// VERTAA=vanha.html PELI=uusi.html node karku/testit/m1b-kuorma.cjs
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');

if(process.argv[2]==='--mittaa') {
  const {Maa,Karku,pilot,quiet}=require('./lataa.cjs');
  assert.ok(!Maa.iso);
  const h=Karku.step,n=Math.round(8/h),alku=Maa.lineY(Maa.main,900);
  const yaw=Math.atan2(alku.dx,alku.dz);
  assert.equal(n,960);
  for(let i=0;i<5;i++) {
    const g=Karku.fresh('pako',3);
    const paikka={x:alku.x,z:alku.z,y:Maa.ground(alku.x,alku.z),yaw};
    Object.assign(g.bike,paikka,{v:20});
    Object.assign(g.boy,paikka,{look:yaw});
    for(let j=0;j<Math.round(2/h);j++) Karku.advance(g,h,pilot(g,Maa.main,1,24));
    const prosessori=process.threadCpuUsage(),alkoi=performance.now();
    for(let j=0;j<n;j++) Karku.advance(g,h,quiet);
    const kesto=(performance.now()-alkoi)/n,{user,system}=process.threadCpuUsage(prosessori);
    console.log(JSON.stringify({kesto,saie:(user+system)/1000/n,x:g.bike.x,z:g.bike.z,hp:g.boy.hp}));
  }
} else {
  const {VERTAA,PELI}=process.env;
  assert.ok(VERTAA&&PELI&&VERTAA!==PELI,'Anna kaksi eri koontia');
  const versiot={ennen:VERTAA,nyt:PELI};
  let vertailu;
  for(const versio of ['ennen','nyt','nyt','ennen']) {
    const r=spawnSync(process.execPath,[__filename,'--mittaa'],
      {env:{...process.env,PELI:versiot[versio]},encoding:'utf8'});
    assert.equal(r.status,0,r.stderr);
    const luvut=r.stdout.trim().split('\n').map(v=>JSON.parse(v));
    const tila=luvut.map(({x,z,hp})=>[x,z,hp]);
    vertailu??=tila;
    assert.deepEqual(tila,vertailu,'Ajotilanne muuttui');
    for(const k of ['kesto','saie']) {
      const a=luvut.map(t=>t[k]);
      assert.ok(a.length===5&&a.every(x=>Number.isFinite(x)&&x>0));
      const b=a.slice(1).sort((x,y)=>x-y);
      console.log(versio,k,'ms/askel',a.map(x=>x.toFixed(3)).join(' '),'lämpimät mediaani',((b[1]+b[2])/2).toFixed(3));
    }
  }
}
