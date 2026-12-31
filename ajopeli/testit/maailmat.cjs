'use strict';
/* Radat ja kulkuneuvot ilman selainta. RATA=kanjoni | tunturi | laakso valitsee radan, ja jokainen kulkuneuvo ajaa sillä kokonaisen kisan. */
const assert=require('node:assert/strict'),{Maa,Ajo,Kisa,quiet,sarja}=require('./lataa.cjs');
const {abs,atan2,hypot,max,min}=Math,h=Ajo.step,R=Kisa.reitti,C=R.kierros,rata=process.env.RATA||'laakso',{test,loppu}=sarja('radat '+rata);
const koneet=['pyora','karting','skuutti'],alkuun=k=>{while(k.tila==='lahto')Kisa.advance(k,h,quiet);return k};
const lue=k=>{const l=k.events.splice(0);for(const q of k.kuskit)for(const e of q.g.events.splice(0))l.push({...e,kuka:q});return l};
function vie(q,s,v=0,e=0,kulma=0){
  const p=Kisa.piste(s),b=q.g.bike;Object.assign(b,{x:p.x+p.dz*e,z:p.z-p.dx*e,yaw:atan2(p.dx,p.dz)+kulma,v,set:v,slide:0,drift:0,steer:0,lean:0,vy:0,wobble:0});b.y=Maa.ground(b.x,b.z);
  Object.assign(q.g.boy,{x:b.x,y:b.y,z:b.z,yaw:b.yaw,look:b.yaw});Object.assign(q,{i:p.i,s,ulkona:0,jumissa:0,suoja:0});q.portti=R.portit.filter(x=>x<s).length;
}
for(const kone of koneet)test('kisa: '+kone+', kaikki neljä maaliin',()=>{
  Ajo.reset();const k=Kisa.luo({siemen:3,ajoneuvo:kone}),P=k.pelaaja,o={kaatui:0,palautus:0,tonaisy:0};P.botti=Kisa.tavat.sininen;let huippu=0,jono='',ohitus=0;const kierrokset=new Map();
  for(let n=0;k.kuskit.some(q=>q.aika===null)&&k.t<300;n++){
    Kisa.advance(k,h,quiet);for(const e of lue(k)){if(e.k in o&&(e.k!=='palautus'||e.q))o[e.k]++;if(e.k==='kierros'){const l=kierrokset.get(e.q)||[];l.push(e.aika);kierrokset.set(e.q,l)}}
    for(const q of k.kuskit)huippu=max(huippu,q.g.bike.v);if(n%24===0&&k.t>4){const j=[...k.kuskit].sort((a,b)=>a.sija-b.sija).map(q=>q.avain).join();if(jono&&j!==jono)ohitus++;jono=j}
  }
  const ajat=k.kuskit.map(q=>q.aika),A=Ajo.Ajoneuvot[kone];
  for(const q of k.kuskit){assert.ok(q.aika>90&&q.aika<240,q.nimi+' '+q.aika+' kohdassa '+q.s);assert.equal(q.g.ajoneuvo,A);assert.deepEqual({...q.g.tuntuma},{...Ajo.tuntuma()})}
  assert.ok(huippu<A.huippu.tie+1.5,'huippu '+huippu*3.6);assert.ok(huippu>A.huippu.tie*.8,'ei vauhtia '+huippu*3.6);assert.ok(o.kaatui<=6,'kaatumisia '+o.kaatui);assert.ok(o.palautus<=3,'palautuksia '+o.palautus);assert.ok(ohitus>=1,'ei ohituksia');
  if(C)for(const q of k.kuskit){const l=kierrokset.get(q)||[];assert.equal(l.length,C.n,q.nimi+' kierroksia '+l.length);assert.ok(abs(l.reduce((a,b)=>a+b,0)-q.aika)<.05,'kierrokset '+l+' eivät ole '+q.aika);for(const t of l)assert.ok(t>25&&t<90,'kierros '+t)}
  console.log('    '+ajat.map(t=>t.toFixed(0)).join('/')+' s, huippu '+(huippu*3.6).toFixed(0)+' km/h, ohituksia '+ohitus+', kaatumisia '+o.kaatui);
});
test('tiellä ei ole esteitä eikä vettä',()=>{
  const l=R.line.filter(p=>p.s>=R.alku-20);for(let i=1;i<l.length;i++){const p=l[i];assert.ok(hypot(p.x-l[i-1].x,p.z-l[i-1].z)<8,'aukko kohdassa '+p.s);assert.ok(Maa.water(p.x,p.z)<Maa.ground(p.x,p.z)+.15||Maa.bridge,'vettä '+p.s);
    for(const o of Maa.around(p.x,p.z,1)||[]){const r=o.r??0,d=hypot(o.x-p.x,o.z-p.z);if(r)assert.ok(d>r+1.6,'este '+d.toFixed(1)+' m kohdassa '+p.s)}}
});
if(C){
  test('rata on yksi suljettu tie ilman risteyksiä',()=>{
    // Kartalla tie on kolmessa peräkkäisessä pätkässä, jotka jatkuvat toisistaan.
    for(let i=0;i<Maa.roads.length;i++){const l=Maa.roads[i].line,n=Maa.roads[(i+1)%Maa.roads.length].line[0],e=l[l.length-1];assert.ok(hypot(e.x-n.x,e.z-n.z)<8,'tien pätkät eivät jatku toisistaan '+i)}const a=Kisa.piste(R.alku+5),b=Kisa.piste(R.alku+5+C.matka);assert.ok(hypot(a.x-b.x,a.z-b.z)<.6&&a.dx*b.dx+a.dz*b.dz>.99,'silmukka ei sulkeudu');
    // Toinen kohta samasta tiestä ei tule lähelle: väärälle pätkälle ei voi harhautua.
    const l=[];for(let s=0;s<C.matka;s+=6)l.push({...Kisa.piste(R.alku+s),s});let lahin=99;for(const p of l)for(const q of l){const d=abs(p.s-q.s);if(min(d,C.matka-d)>90)lahin=min(lahin,hypot(p.x-q.x,p.z-q.z))}
    assert.ok(lahin>18,'tie kulkee '+lahin.toFixed(1)+' m päässä itsestään');console.log('    '+C.n+' × '+C.matka.toFixed(0)+' m, lähin toinen kohta '+lahin.toFixed(0)+' m');
  });
  test('oikaisu ei hyödytä: maaston poikki ajava ei etene, eikä maaliviivan sahaaminen anna kierroksia',()=>{
    for(let s=60;s<C.matka-300;s+=130){const k=alkuun(Kisa.luo({botit:[]})),P=k.pelaaja;vie(P,s,0);const s0=P.s,p=Kisa.piste(s+240),b=P.g.bike;Object.assign(b,{x:p.x,z:p.z,y:Maa.ground(p.x,p.z)});for(let n=0;n<30;n++)Kisa.advance(k,h,quiet);assert.ok(P.s<s0+130,'eteni '+(P.s-s0)+' m kohdasta '+s);assert.equal(P.aika,null)}
    const k=alkuun(Kisa.luo({botit:[]})),P=k.pelaaja;let n=0;for(let i=0;i<6;i++){vie(P,R.maali-C.matka*2-3,16);P.portti=2;for(let j=0;j<90;j++){Kisa.advance(k,h,{...quiet,set:16});for(const e of lue(k))if(e.k==='kierros')n++}}assert.equal(n,0,'kierros ilman ajamista');assert.equal(P.aika,null);
  });
  test('portista porttiin linnuntietä maaston huippuvauhdilla on hitaampi kuin tie',()=>{
    for(const kone of koneet){Ajo.reset();const k=Kisa.luo({siemen:3,ajoneuvo:kone,botit:[]}),P=k.pelaaja,t=[];P.botti=Kisa.tavat.punainen;while(P.aika===null&&k.t<300){Kisa.advance(k,h,quiet);for(const e of lue(k))if(e.k==='portti')t[P.portti]=k.t}
      let ero=99;for(let i=C.portteja+1;i<2*C.portteja;i++){const a=Kisa.piste(R.portit[i-1]),b=Kisa.piste(R.portit[i]);ero=min(ero,hypot(a.x-b.x,a.z-b.z)/(P.g.ajoneuvo.huippu.pelto*Maa.pehmea)-(t[i+1]-t[i]))}assert.ok(ero>0,kone+': oikaisu voittaisi '+-ero+' s');console.log('    '+kone+': oikaisu häviää vähintään '+ero.toFixed(1)+' s')}
  });
  test('tieltä pääsee pois, mutta pehmeä maa tai seinä hidastaa',()=>{
    for(const kone of koneet){let ulkona=0,n=0;const huippu=Ajo.Ajoneuvot[kone].huippu.tie;
      for(let s=100;s<C.matka;s+=220)for(const e of [1,-1]){const k=alkuun(Kisa.luo({botit:[],ajoneuvo:kone})),P=k.pelaaja,b=P.g.bike;vie(P,s,20,e*2,e*.8);let d=0;const p0=[b.x,b.z];for(let i=0;i<360;i++)Kisa.advance(k,h,{...quiet,set:huippu});d=hypot(b.x-p0[0],b.z-p0[1]);assert.ok(d>1.5,'näkymätön seinä kohdassa '+s);if(hypot(...(c=>[c.x-b.x,c.z-b.z])(R.line.reduce((a,c)=>(c.x-b.x)**2+(c.z-b.z)**2<(a.x-b.x)**2+(a.z-b.z)**2?c:a)))>7){ulkona++;assert.ok(b.v<huippu*.66,kone+': maastossa '+(b.v*3.6).toFixed(0)+' km/h kohdassa '+s)}n++}
      assert.ok(ulkona>n*.4,kone+' ulkona '+ulkona+'/'+n)}
  });
  test('harjoittelu jatkuu kierros toisensa perään',()=>{
    const k=Kisa.luo({laji:'harjoitus',ajoneuvo:'karting'}),P=k.pelaaja;P.botti=Kisa.tavat.punainen;while(k.t<C.n*75&&P.kierrokset.length<=C.n){Kisa.advance(k,h,quiet);lue(k)}
    assert.equal(P.aika,null);assert.ok(P.kierrokset.length>C.n,'kierroksia '+P.kierrokset.length+' kohdassa '+P.s);assert.equal(k.tila,'ajo');
  });
  test('kaatuminen tai jumi missä tahansa: takaisin tielle ja kyytiin',()=>{
    for(const kone of koneet)for(let s=80;s<C.matka;s+=260){const k=alkuun(Kisa.luo({botit:[],ajoneuvo:kone})),P=k.pelaaja;vie(P,s,24);Ajo.crash(P.g,'Osuma',[0,0]);let t=0;while(!P.g.boy.on&&t<9){Kisa.advance(k,h,quiet);t+=h}assert.ok(t<4.2,kone+' paluu '+t.toFixed(1)+' s kohdassa '+s)}
    for(let s=80;s<C.matka;s+=400){const k=alkuun(Kisa.luo({botit:[]})),P=k.pelaaja,b=P.g.bike;vie(P,s,0);const p=Kisa.piste(s);Object.assign(b,{x:p.x+p.dz*40,z:p.z-p.dx*40});b.y=Maa.ground(b.x,b.z);Object.assign(P.g.boy,{x:b.x,y:b.y,z:b.z});let t=0,ok=false;while(t<11&&!ok){Kisa.advance(k,h,quiet);t+=h;ok=lue(k).some(e=>e.k==='palautus')}assert.ok(ok,'ei palautettu kohdassa '+s);const q=Kisa.piste(P.s);assert.ok(hypot(b.x-q.x,b.z-q.z)<4,'palautus '+hypot(b.x-q.x,b.z-q.z).toFixed(1)+' m sivuun kohdassa '+s+' → '+P.s.toFixed(0))}
  });
}
loppu();
