'use strict';
// PELI=/polku/koottuun.html node --expose-gc karku/testit/m1b-matka.cjs
// Lähde on sama koonti kuin selaimessa. Matka ajetaan ohjaussyötteillä, ei reittipisteestä toiseen siirtämällä.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const html=fs.readFileSync(process.env.PELI||require('node:path').join(__dirname,'../index.html'),'utf8');
const osat=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(a=>a[1]);
const ctx=vm.createContext({location:{search:'?maailma=iso'},URLSearchParams,console,performance,Math});
for(const s of osat.slice(0,2)) vm.runInContext(s,ctx);
const {Maa,Karku}=vm.runInContext('({Maa,Karku})',ctx);
assert.ok(Maa.iso,'Koetie ei käynnistynyt');
const {palat,paivita,verkko:V}=Maa.iso;
const [tie,sivu]=V.polut;
const {atan2,hypot,sin,abs,max,min}=Math;
const paikka=k=>V.paikat.find(p=>p.laji===k);
const haara=paikka('risteys');
console.log('Tiet metreinä',tie.length,sivu.length,'haara',haara.s,'viitat',V.viitat.length);
assert.equal(Math.round(tie.length/10),4964);
assert.ok(sivu.length>3000);
assert.ok(hypot(haara.x-sivu.piste(0).x,haara.z-sivu.piste(0).z)<.01);
for(const q of V.paikat.filter(p=>p.laji==='kyla'||p.laji==='risteys')) {
  const viitat=V.viitat.filter(v=>hypot(v.x-q.x,v.z-q.z)<q.r+35);
  assert.equal(viitat.length,2);
  if(q===haara) assert.equal(viitat[0].nuoli*viitat[1].nuoli,-1);
  for(const v of viitat) {
    assert.ok(Maa.around(v.x,v.z).some(o=>o.why===v.why&&Maa.gap(o,v.x,v.z)[0]<0),'Viitan törmäys');
    assert.equal(v.nimi,q===haara?V.paikat.find(o=>o.tie===sivu.id&&o.laji==='paa').nimi:q.nimi);
  }
}

function aja(reitti) {
  const g=Karku.fresh('vapaa',2),b=g.bike,haaraan=reitti===sivu;
  const loppu=Maa.main.at(-1).s, piste=s=>s<0?Maa.lineY(Maa.main,loppu+s):reitti.piste(s);
  let s=haaraan?0:Maa.goal.s-46-loppu;
  const alku=piste(s);
  // Sivutien toinen ajo alkaa risteyksestä. Päätiellä käytetään pelin aloitusta solan edestä.
  if(haaraan) {
    const yaw=atan2(alku.dx,alku.dz);
    Object.assign(b,{x:alku.x,z:alku.z,y:Maa.ground(alku.x,alku.z),yaw});
    Object.assign(g.boy,{x:b.x,z:b.z,y:b.y,yaw,look:yaw});
  }
  assert.ok(hypot(b.x-alku.x,b.z-alku.z)<.01);
  let matka=0,suurin=0,seuraava=0,kylassa=0;
  const tavoite=haaraan?12:22,katto=2*(reitti.length+200)/tavoite;
  const paikka=()=>[reitti.id,'s',s.toFixed(2),'x',b.x,'z',b.z,'v',b.v].join(' ');
  for(let i=0;s<reitti.length-.6;i++) {
    const q=piste(s);
    s+=(b.x-q.x)*q.dx+(b.z-q.z)*q.dz;
    const p=piste(s),r=piste(s+max(6,.85*b.v)),dx=r.x-b.x,dz=r.z-b.z;
    const virhe=hypot(b.x-p.x,b.z-p.z);
    if(virhe>suurin) suurin=virhe;
    if(virhe>reitti.w||g.over||g.boy.fall||!g.boy.on||g.time>katto||!Number.isFinite(s+b.y))
      throw Error('Ajo keskeytyi '+paikka()+' poikkeama '+virhe+' tila '+g.over?.why);
    const e=Maa.wrap(atan2(dx,dz)-b.yaw);
    const kaari=2*sin(e)/max(2,hypot(dx,dz));
    const steer=Maa.clamp(Math.atan(kaari*max(8,b.v)**2/19.11)/(haaraan?.83:.92),-1,1);
    const x=b.x,z=b.z;
    Karku.advance(g,Karku.step,{x:0,y:0,set:tavoite,pull:0,brake:0,steer});
    const ds=hypot(b.x-x,b.z-z);
    if(!(ds<.5)) throw Error('Hyppy '+paikka());
    matka+=ds;
    kylassa=max(kylassa,g.zombies.length);
    g.events.length=0;
    if(s>=seuraava) {
      console.log('Ajo',reitti.id,seuraava,'m, sekuntia',Math.round(g.time),'suurin poikkeama',suurin.toFixed(3));
      seuraava+=10000;
    }
  }
  const maali=piste(reitti.length),ero=hypot(maali.x-b.x,maali.z-b.z);
  assert.ok(ero<1.5&&matka>reitti.length*.998,'Matka tai maalipiste '+matka+' '+ero);
  if(!haaraan) assert.equal(kylassa,2);
  assert.equal(g.zombies.length,0);
  console.log('Maali',reitti.id,'ajettu',matka.toFixed(2),'m, maaliero',ero.toFixed(3),
    'm, aika',g.time.toFixed(2),'s, poikkeama',suurin.toFixed(3),'m, enintään zombeja',kylassa);
}

function palakoe() {
  const kaynnit=new Map(),heap=[];
  for(const km of [10,100,250,500,700,1000,10,100,250,500,700,1000,10]) {
    const x=km*600,z=km*800;
    for(let j=0;j<60;j++) {
      paivita(x,z);
      assert.ok(palat.size<=49);
    }
    assert.equal(palat.size,49);
    const h=createHash('sha256');
    let n=0;
    for(const [id,p] of palat) {
      h.update(JSON.stringify([id,p.x,p.z,p.trees,p.builds]));
      for(const t of p.trees.slice(0,4)) {
        const o=Maa.around(t.x,t.z).find(o=>o.tree===t);
        assert.ok(o&&Maa.gap(o,t.x,t.z)[0]<0,'Puun törmäys '+km);
        assert.ok(abs(Maa.gap(o,t.x+o.r+.05,t.z)[0]-.05)<1e-7,'5 cm tarkkuus');
        n++;
      }
    }
    const d=h.digest('hex');
    assert.ok(n>0&&Number.isFinite(Maa.height(x,z)+Maa.ground(x,z)+Maa.slope(x,z)[0]));
    if(kaynnit.has(km)) assert.equal(kaynnit.get(km),d,'Paluu '+km);
    else kaynnit.set(km,d);
    global.gc?.();
    const m=process.memoryUsage().heapUsed;
    heap.push(m);
    console.log('Piste',km,'km',palat.size,'palaa',n,'törmäystä',d.slice(0,12),'heap',m);
  }
  if(global.gc) console.log('Sama 10 km piste, heap-tavut',heap[0],heap[6],heap[12]);
}
if(!process.argv[2]||process.argv[2]==='--ajo') {aja(tie);aja(sivu)}
if(!process.argv[2]||process.argv[2]==='--palat') palakoe();
console.log('Matkakoe läpi',process.argv[2]||'kaikki');
