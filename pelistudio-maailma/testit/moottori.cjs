'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const TJ=Function(html.split('<script id="engine">')[1].split('</script>')[0]+';return TJ;')();
const {dist,N,ports}=TJ;
let S=TJ.create(),n=0;
function test(name,fn){fn();n++;console.log('ok',name);}
const step=(s,k,input={})=>{for(let i=0;i<k;i++)s.step(1/60,input);};
const snap=()=>{const j=S.dump();assert(TJ.okSave(j));S=TJ.create(j);assert.deepEqual(S.dump(),j);};
test('Kaupunki ja kaikki 54 löytöä',()=>{
  assert.equal(N,384);assert.equal(S.W.sites.length,9);assert.equal(S.W.relic.length,9);assert.equal(S.W.ore.length,45);
  for(const p of [...ports,...S.W.nodes,...S.W.ore,...S.W.relic])assert(S.freeAt(p.x,p.z,.33));
});
test('Kaikki kameran säädöt, etelä, pysähdys, käännös ja täpäytys',()=>{
  const s=TJ.create(),c=-Math.PI/2;
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    s.setCam(1,[i,j]);s.P.x=192;s.P.z=195;s.C.c=c;s.halt();
    step(s,42,{go:-1});assert.equal(s.C.c,c);step(s,35);assert.equal(s.C.c,c);
    s.align();step(s,70);assert(Math.abs(TJ.wrap(s.C.c+c))<.01);
  }
  s.C.c=c;s.P.z=195;s.P.x=192;
  step(s,60,{steer:1});assert(s.C.c>c+.3);
  step(s,50);let a=s.C.c;step(s,90);assert.equal(s.C.c,a);
  s.setCam(0);step(s,30,{lx:1,ly:0});assert.equal(s.C.c,a);
});
test('Väärä peli, tyyppi, vioittunut edistyminen ja uusi versio hylätään',()=>{
  for(const d of [{app:'x'},{ram:[3,0,0]},{ending:3},{pipes:{}},{scan:[0,7,0,0,0,0,0,0,0]},{race:5},{final:1},{ver:2},{x:NaN},{goal:9},{done:[1]},{elapsed:null},{gear:['a']},{won:true},{progress:[0,6,0,0,0,0,0,0,0]}])assert(!TJ.okSave({...S.dump(),...d}));
});
test('Sivusuunnat, pohjoiskeila, perääntyminen ja ammunta kaikilla säädöillä',()=>{
  const s=TJ.create();
  for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(const turn of [-1,0,1]){
    s.setCam(1,[i,j]);s.P.x=192;s.P.z=195;s.C.c=-Math.PI/2;s.C.ds=s.C.w=0;s.halt();
    step(s,42,{go:turn===0?1:0,steer:turn,rx:0,ry:-1});
    if(turn===0)assert.equal(s.C.c,-Math.PI/2);else assert(turn*TJ.wrap(s.C.c+Math.PI/2)>.045);
    const theta=s.C.c;
    step(s,50,{rx:1,ry:0});const end=s.C.c;
    step(s,30,{rx:1,ry:0});assert.equal(s.C.c,end);assert(Math.abs(TJ.wrap(end-theta))<.4);
  }
});
test('Väärä työntösuunta ja paluu tallennuksesta',()=>{
  const s=TJ.create();step(s,30,{shot:{auto:true}});
  assert(!s.travel(3));
  const p=ports[3],o=s.W.sites[3].targets[0];
  // Erillinen yksikkökoe. Läpipeluu alla kulkee paikkojen välillä pelin ohjauksella.
  s.P.x=p.x;s.P.z=p.z;step(s,1);
  const shove=d=>{
    s.P.x=o.x-o.dx*d*2;s.P.z=o.z-o.dz*d*2;
    step(s,1,{shot:{x:o.dx*d,y:-o.dz*d}});step(s,40);
  };
  shove(-1);assert.equal(s.D.ram[0],0);assert(s.ev.some(e=>e.e==='miss'));
  shove(1);assert.equal(s.D.ram[0],1);assert(TJ.okSave(s.dump()));
  const t=TJ.create(s.dump());assert.equal(t.D.ram[0],1);assert.equal(dist(t.W.sites[3].targets[0],o),0);
});
test('Pelimaailman kuormitus, aluehaku ja 10 minuutin ajo',()=>{
  const s=TJ.create(),r=TJ.rng(591);
  let all=0,max=0,m=0;
  s.W.bins.forEach(v=>all+=v.length);
  for(let x=6;x<378;x+=9)for(let z=6;z<378;z+=9){
    let k=0;s.W.each(x,z,20,()=>k++);max=Math.max(k,max);
  }
  const time=performance.now();s.setCam(1,[2,2]);
  for(let j=0;j<600;j++){
    const a=r()*Math.PI*2;
    step(s,60,{steer:Math.cos(a),go:Math.sin(a),shot:{auto:true}});
    m+=s.ev.length;s.ev=[];assert(Number.isFinite(s.P.x+s.P.z+s.C.c));
  }
  console.log(all,'maisemaesinettä, enintään',max,'20 metrin päässä, 36 000 askelta',Math.round(performance.now()-time),'ms,',m,'tapahtumaa');
  assert(max<all/10);
});
// Reitinhaku vapailla metriruuduilla. Botti käyttää samaa liikesyötettä ja pulssia kuin pelaaja.
const grid=new Uint8Array(N*N);
for(let z=5;z<N-5;z++)for(let x=5;x<N-5;x++)grid[z*N+x]=S.freeAt(x+.5,z+.5,.43)?1:0;
const index=p=>Math.floor(p.x)+Math.floor(p.z)*N;
const center=k=>({x:k%N+.5,z:Math.floor(k/N)+.5});
function walk(p,until=1.1){
  const prev=new Int32Array(N*N),q=new Int32Array(N*N);
  const a=index(S.P);q[0]=a;prev[a]=-1;
  let end=-1;
  for(let j=0,k=1;j<k;j++){
    const h=q[j];
    if(dist(center(h),p)<until){end=h;break;}
    for(const d of [1,-1,N,-N])if(grid[h+d]&&!prev[h+d]){q[k++]=h+d;prev[h+d]=h;}
  }
  assert(end>=0,'Ei reittiä pisteeseen '+JSON.stringify(p));
  const path=[];
  while(end!==a){path.push(center(end));end=prev[end];}
  for(const v of path.reverse()){
    for(let i=0;dist(S.P,v)>.18&&i<55;i++){
      const a=Math.atan2(v.z-S.P.z,v.x-S.P.x);
      step(S,1,{lx:Math.cos(a),ly:-Math.sin(a)});
    }
    assert(dist(S.P,v)<.2,'Törmäys '+JSON.stringify(v)+' '+JSON.stringify(S.P));
    step(S,1);S.ev.length=0;
  }
  step(S,6);
}
const shoot=()=>{
  const t=S.target(),a=Math.atan2(t.z-S.P.z,t.x-S.P.x);
  const shot=['lamp','ram'].includes(t.type)?{x:Math.cos(a),y:-Math.sin(a)}:{auto:true};
  step(S,1,{shot});step(S,40);
};
test('Ytimen opastus ja paluu tallennuksesta',()=>{
  step(S,20,{rx:0,ry:1});assert.equal(S.shots.length,0);assert(S.aim);shoot();assert(S.D.done[0]);snap();
});
for(const p of ports.slice(1))test('Asema '+p.name,()=>{
  const i=p.i;
  S.track(i);walk(p,2);assert(S.D.visit[i]);
  for(let k=0;!S.D.done[i]&&k<20;k++){
    const t=S.target();
    if(t.type==='ring'||!t.type)walk(t,1.3);
    else if(t.type==='buried'){
      walk(t,1.17);shoot();snap();step(S,105);
    }else if(t.type==='ram'){
      walk(S.stand(t),.91);shoot();
    }else if(t.type==='hatch'){
      if(process.argv[2]&&i===2)fs.writeFileSync(process.argv[2]+'.verkko',JSON.stringify(S.dump()));
      shoot();assert(S.ev.some(a=>a.e==='network'));
      for(let j=0;j<S.D.pipes[i].length&&!S.D.done[i];j++){
        for(let m=3-(j*7+i+j%3+1)%3;m>0&&!S.D.done[i];m--)assert(S.rotate(i,j));
        if(j===2)snap();
      }
      assert(S.circuit(i).ready);
    }
    else{
      if(dist(t,S.P)>7||!S.los(S.P.x,S.P.z,t.x,t.z))walk(t.type==='star'?{x:t.ox,z:t.oz}:t,1.7);
      shoot();
    }
    if(k===1)snap();
  }
  assert(S.D.done[i],'Kesken '+JSON.stringify(S.D));assert(S.travel(i));snap();
});
test('Loppuratkaisu ja tallennettu vapaa jatko',()=>{
  assert.equal(S.count(),8);assert(S.travel(0));S.track(0);
  if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(S.dump()));
  for(let i=0;S.D.final<3&&i<18;i++)shoot();
  assert.equal(S.D.final,3);snap();assert(!S.decide(3));assert(S.decide(2));assert(S.D.won);snap();
});
test('Pikamatka, uusinta ja ennätys',()=>{
  assert(S.race(5));assert(!S.travel(0));const time=S.D.best[5];
  while(S.D.race===5)walk(S.target(),1.1);
  assert(S.D.best[5]<=time);snap();
});
test('Malmi, varusteet ja yhdeksän arkistolevyä',()=>{
  for(const o of S.W.ore)if(!S.D.ore[o.id])walk(o);
  assert.equal(S.D.ore.reduce((a,b)=>a+b),45);
  for(let i=0;i<4;i++){assert(S.buy(i));assert(!S.buy(i));}
  for(const o of S.W.relic)if(!S.D.relic[o.id]){S.focus(o);walk(o);}
  snap();assert.equal(S.coins(),49);assert(S.D.relic.every(v=>v===1));
  assert(S.travel(0));assert(S.decide(3));snap();assert(S.decide(1));snap();
});
test('Kaikki sivulöydöt ja tallennus',()=>{
  for(const o of TJ.memories)if(!S.D.log[o.j]){S.focus(o);walk(o,2);}
  assert(S.D.log.every(Boolean));snap();
});
console.log(n,'moottorikoetta läpi, peliaikaa',Math.round(S.t),'s');
