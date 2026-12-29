'use strict';
/* Vartioi tuntumaa: samat liikkeet mitataan joka kerta samoin, ja luvun pitää pysyä Emilin hyväksymässä arvossa.
   Jos tämä kaatuu, tuntuma on muuttunut. Älä korjaa lukua, vaan muutos. Lukuja muutetaan vain, kun Emil on pyytänyt uutta tuntumaa
   ja kokeillut sitä: node testit/vartio.cjs mittaa  tulostaa nykyiset luvut tähän taulukkoon.
   Kameran viive mitataan selaimessa (selain.cjs, osa kamera). */
const assert=require('node:assert/strict'),{Maa,Karku,pilot,quiet}=require('./lataa.cjs');
const {abs,hypot,atan2,PI,max,min}=Math,{wrap}=Maa,h=Karku.step,deg=180/PI;
// [luku, sallittu poikkeama]
const hyvaksytty={
  '0–50 km/h, s':[1.133,0.02],
  '0–100 km/h, s':[2.533,0.05],
  '0–150 km/h, s':[7.767,0.2],
  'huippu, km/h':[177.646,4],
  'jarrutus 80–0, s':[1.508,0.03],
  'kallistus 0,25 s, °':[10.443,0.2],
  'kallistus enintään, °':[26.197,0.5],
  'säde satasessa, m':[30.711,0.6],
  'sladi asfaltilla, °':[12.656,0.3],
  'jarrusladi asfaltilla, °':[7.943,0.2],
  'sladi pellolla, °':[19.166,0.4],
  'jarrusladi pellolla, °':[20.613,0.4],
  'kävely, m/s':[1.694,0.03],
  'juoksu, m/s':[5.7,0.1],
  'juoksuvauhtiin, s':[0.217,0.02],
  'juoksusta seis, s':[0.233,0.02],
  'isku oikea, s':[0.5,0.02],
  'isku vasen, s':[0.5,0.02],
  'isku nousu, s':[0.567,0.02],
  'isku lasku, s':[0.542,0.02],
  'isku pyorre, s':[1.008,0.02],
  'kolmen iskun sarja, s':[1.3,0.03],
  'mailan kärki eteen, m':[1.625,0.03],
  'mailan kärki ylös, m':[0.977,0.02],
  'lento 100 kallistus, °':[24.347,0.5],
  'lento 100 kaarto 2 s, °':[43.436,0.9],
  'lento 100 nokka, °':[28.742,0.6],
  'lento 275 kallistus, °':[20.556,0.4],
  'lento 275 kaarto 2 s, °':[30.295,0.6],
  'lento 275 nokka, °':[24.278,0.5],
  'lento 500 kallistus, °':[13.775,0.3],
  'lento 500 kaarto 2 s, °':[12.116,0.2],
  'lento 500 nokka, °':[16.427,0.3],
  'lento suoristuu, s':[1.15,0.02],
  'lennon huippu, km/h':[498.698,10]
};

const run=(g,s,c=quiet,each)=>{for(let i=0;i<Math.round(s/h);i++){Karku.advance(g,h,typeof c==='function'?c(g):c);if(each&&each(g)===false)break}return g};
function mittaa(alku){
  const m={},empty=()=>{Karku.reset();const g=Karku.fresh('vapaa',0,'alku',alku);g.zombies=[];return g};
  const put=(g,road,s,v=0,e=0)=>{const q=Maa.lineY(Maa.roads[road].line,s),b=g.bike;b.x=q.x+q.dz*e;b.z=q.z-q.dx*e;b.y=Maa.ground(b.x,b.z);b.yaw=atan2(q.dx,q.dz);b.v=v;Object.assign(g.boy,{x:b.x,y:b.y,z:b.z,yaw:b.yaw,look:b.yaw});return g};
  // Kiihtyvyys ja huippu
  {const g=put(empty(),0,Maa.main[Maa.nearest(Maa.main,Maa.start.x,Maa.start.z)].s+4);let t=0;const at={};
    run(g,12,x=>({...pilot(x,Maa.main,1,60),set:Karku.limits.road,brake:0}),x=>{t+=h;for(const k of [50,100,150])if(!at[k]&&x.bike.v*3.6>=k)at[k]=t;return !x.boy.fall});
    m['0–50 km/h, s']=at[50];m['0–100 km/h, s']=at[100];m['0–150 km/h, s']=at[150];m['huippu, km/h']=g.top*3.6}
  {const g=put(empty(),0,1390,22);let t=0;run(g,8,{...quiet,brake:1},x=>{t+=h;return x.bike.v>.4});m['jarrutus 80–0, s']=t}
  // Kallistus, kääntymisen säde ja sladi
  {const g=put(empty(),0,1392,20);run(g,.25,{...quiet,set:20,steer:1});m['kallistus 0,25 s, °']=abs(g.bike.lean)*deg;let peak=0;run(g,.85,{...quiet,set:20,steer:1},x=>{peak=max(peak,abs(x.bike.lean))});m['kallistus enintään, °']=peak*deg}
  {const g=put(empty(),0,1392,27.8);run(g,1,{...quiet,steer:1,set:27.8});m['säde satasessa, m']=g.bike.v/abs(g.bike.turn)}
  for(const [name,s,e] of [['asfaltilla',1392,0],['pellolla',300,14]]){
    let most=0,g=put(empty(),0,s,20,e);run(g,1.1,{...quiet,set:20,steer:e?-1:1},x=>{most=max(most,abs(x.bike.drift));return !x.boy.fall});m['sladi '+name+', °']=most*deg;
    most=0;g=put(empty(),0,s,20,e);run(g,1.1,{...quiet,brake:1,set:0},x=>{most=max(most,abs(x.bike.drift));return !x.boy.fall});m['jarrusladi '+name+', °']=most*deg}
  // Kävely ja juoksu
  const foot=(y,s)=>{const g=put(empty(),1,200);Karku.act(g);run(g,.6);let t=0,near=0;run(g,s,{...quiet,y},x=>{t+=h;if(!near&&x.boy.v>5)near=t});return [g.boy.v,near,g]};
  m['kävely, m/s']=foot(.5,2)[0];{const [v,near,g]=foot(1,2);m['juoksu, m/s']=v;m['juoksuvauhtiin, s']=near;let t=0;run(g,2,quiet,x=>{t+=h;return x.boy.v>.3});m['juoksusta seis, s']=t}
  // Mailan rytmi: koko liike, osumahetken alku ja loppu, sekä kolmen iskun sarja
  for(const k of ['oikea','vasen','nousu','lasku','pyorre']){const g=put(empty(),0,1392);Karku.act(g);run(g,.5);Karku.strike(g,k);let t=0;run(g,3,quiet,x=>{t+=h;return !!x.boy.strike});m['isku '+k+', s']=t}
  {const g=put(empty(),0,1392);Karku.act(g);run(g,.5);let t=0,n=0;run(g,6,quiet,x=>{const p=x.boy;t+=h;if(n<3&&(!p.strike||p.strike.t>.1&&!p.queue))Karku.strike(x,['oikea','vasen','lasku'][n++]);return n<3||!!p.strike});m['kolmen iskun sarja, s']=t}
  // Mailan kärjen rata: korkeus ja etäisyys iskun puolivälissä
  {const g=put(empty(),0,1392);Karku.act(g);run(g,.5);Karku.strike(g,'oikea');const l=Karku.batLine(g.boy,.16),L=Karku.batLong*(g.boy.kortti?.koko||1.2)/1.2;m['mailan kärki eteen, m']=hypot(l.o[0]+l.d[0]*L-g.boy.x,l.o[2]+l.d[2]*L-g.boy.z);m['mailan kärki ylös, m']=l.o[1]+l.d[1]*L-g.boy.y}
  // Lennon käyrät: sama ote kolmessa vauhdissa
  if(!alku||Karku.hahmot[alku.hahmo||'eka'].taidot.liidin){
    const sky=(up,v)=>{const g=empty(),b=g.bike;Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264),yaw:4.42,v,set:v});Object.assign(g.boy,{x:b.x,y:b.y,z:b.z,yaw:b.yaw});Karku.glide(g);run(g,1.5,{...quiet,set:v});Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264)+up,v});return g};
    for(const kmh of [100,275,500]){const v=kmh/3.6,c={...quiet,set:v};
      let k=sky(60,v),from=k.bike.yaw;run(k,1,{...c,steer:.6});m['lento '+kmh+' kallistus, °']=k.bike.roll*deg;run(k,1,{...c,steer:.6});m['lento '+kmh+' kaarto 2 s, °']=abs(wrap(k.bike.yaw-from))*deg;
      k=sky(60,v);run(k,1,{...c,pull:.6});m['lento '+kmh+' nokka, °']=k.bike.pitch*deg}
    const k=sky(45,42);run(k,1.6,{...quiet,set:42,steer:1});let t=0;run(k,6,{...quiet,set:42},x=>{t+=h;return abs(x.bike.roll)*deg>5});m['lento suoristuu, s']=t;
    const q=sky(60,60);let top=0;run(q,9,x=>({...quiet,set:200,pull:max(-.4,min(.4,(70-(x.bike.y-Maa.ground(x.bike.x,x.bike.z,x.bike.y+1)))*.01-x.bike.pitch*.5))}),x=>{top=max(top,x.bike.v);return !x.boy.fall&&hypot(x.bike.x,x.bike.z)<2600});m['lennon huippu, km/h']=top*3.6}
  return m;
}
const vertaa=(m,name)=>{const bad=[];for(const [k,[v,e]] of Object.entries(hyvaksytty))if(k in m&&!(abs(m[k]-v)<=e))bad.push('    '+k+': '+(m[k]??NaN).toFixed(3)+', hyväksytty '+v+' ± '+e);return bad.length?name+'\n'+bad.join('\n'):''};

if(process.argv[2]==='mittaa'){for(const [k,v] of Object.entries(mittaa()))console.log("  '"+k+"':["+Number(v.toFixed(3))+','+Math.max(k.includes(', s')?.02:.01,Number((abs(v)*.02).toPrecision(1)))+'],')}
else{
  let bad=0;const test=(name,f)=>{try{f();console.log('ok  '+name)}catch(e){bad++;console.log('VIRHE '+name+'\n'+String(e.message).split('\n').slice(0,14).join('\n'))}};
  const own=JSON.stringify;
  test('vartio: tuntuma on Emilin hyväksymä',()=>{const r=vertaa(mittaa(),'tuntuma muuttui');assert.ok(!r,r);assert.ok(Object.keys(hyvaksytty).length>30)});
  test('vartio: tulevaisuudessa pyörä, hahmo ja lento tuntuvat samalta',()=>{const r=vertaa(mittaa({aika:'tuleva'}),'tulevaisuus');assert.ok(!r,r)});
  test('vartio: toinen hahmo ajaa pyörää samalla tavalla',()=>{const m=mittaa({hahmo:'toka'}),ride=Object.fromEntries(Object.entries(m).filter(([k])=>!/kävely|juoksu|isku|mailan|lento|lennon/.test(k)));const r=vertaa(ride,'toinen hahmo');assert.ok(!r,r);for(const v of Object.values(m))assert.ok(Number.isFinite(v))});
  test('ajat: tiet, korkeudet, silta, tunneli ja sola ovat samat, vain erot saavat vaihtua',()=>{
    const look=()=>({line:Maa.roads.map(r=>r.line.map(q=>[q.x,q.y,q.z])),h:Array.from({length:900},(_,i)=>Maa.height(-560+i*37%1120,-760+i*53%1500)),fixed:[Maa.bridge,Maa.goal,Maa.start,Maa.tunnel].map(q=>[q.x,q.y,q.z]),rails:Maa.rails.map(q=>[q.x,q.y,q.z,q.size?.[2]]),blocks:Maa.blocks.map(b=>[b.x,b.z,b.hw,b.hd,b.r]),trees:Maa.trees.map(t=>[t.x,t.z,t.k,t.h]),poles:Maa.poles.map(p=>[p.x,p.z]),ramps:Maa.ramps.map(r=>[r.x,r.z,r.len,r.w])});
    Maa.vaihda('nyky');const a=look(),e=Maa.erot.tuleva;Maa.vaihda('tuleva');const b=look();
    for(const k of ['line','h','fixed','rails'])assert.equal(own(b[k]),own(a[k]),k+' muuttui');
    const news=e.uudet.length,gone=p=>e.pois.some(q=>hypot(p[0]-q.x,p[1]-q.z)<=q.r+.01);
    for(const k of ['blocks','trees','poles']){const now=new Set(b[k].map(own));for(const q of a[k])assert.ok(now.has(own(q))||gone(q),k+' katosi ilman merkintää: '+q);if(!news)assert.ok(b[k].length<=a[k].length,k+' lisääntyi')}
    Maa.vaihda('nyky');assert.equal(own(look()),own(a),'nykyaika ei palautunut');
  });
  test('ajat: oma luettelo lisää ja poistaa vain omassa ajassaan',()=>{
    const {maailma}=require('./lataa.cjs'),M=maailma(t=>t.replace(/(\n[ \t]*const lists=)/,"\n  Erot.koe={uudet:[{k:'lato',x:-120,z:-300,a:.4,savy:1},{k:'auto',tie:0,s:600,sivu:3},{k:'tynnyri',tie:0,s:610,sivu:-3},{k:'valo',tie:0,s:620,sivu:6}],pois:[{x:52,z:-139,r:26}]};Mitat.koe={korkeus:{talo:3}};$1"));
    const count=()=>[M.builds.length,M.props.length,M.lamps.length,M.trees.length],a=count(),roof=()=>M.blocks.find(b=>b.type==='talo')?.h,r=roof();
    M.vaihda('koe');const b=count();assert.equal(M.aika,'koe');assert.ok(M.builds.some(q=>q.x===-120&&q.z===-300),'lato puuttuu');assert.ok(M.around(-120,-300).some(o=>o.type==='lato'),'ladolla ei ole törmäystä');assert.ok(!M.builds.some(q=>hypot(q.x-52,q.z+139)<26),'talo jäi');assert.ok(!M.around(52,-139).some(o=>o.type&&hypot(o.x-52,o.z+139)<26));assert.equal(b[3],a[3],'puut lähtivät luvatta');assert.equal(roof(),3);
    M.vaihda('nyky');assert.deepEqual(count(),a);assert.equal(roof(),r);assert.ok(!M.around(-120,-300).some(o=>o.type==='lato'));
  });
  test('ajan vaihto kesken pelin säilyttää paikan, vauhdin ja lauman',()=>{
    const g=Karku.fresh('vapaa',2);run(g,2,{...quiet,set:15});const a=own([g.bike.x,g.bike.z,g.bike.v,g.zombies.length,g.hour]);Karku.aikaan(g,'tuleva');assert.equal(g.aika,'tuleva');assert.equal(Maa.aika,'tuleva');assert.equal(own([g.bike.x,g.bike.z,g.bike.v,g.zombies.length,g.hour]),a);run(g,1,{...quiet,set:15});
    assert.equal(Karku.fresh('vapaa',1).aika,'nyky');assert.equal(Maa.aika,'nyky');
  });
  test('hahmo on kortti: oletus on ensimmäinen, toinen perii puuttuvat tiedot',()=>{
    const {eka,toka}=Karku.hahmot;assert.equal(Karku.fresh('vapaa',1).boy.kortti,eka);assert.equal(Karku.fresh('vapaa',1,'alku',{hahmo:'toka'}).boy.kortti,toka);assert.equal(Karku.fresh('vapaa',1,'alku',{hahmo:'joku'}).boy.kortti,eka);
    const same=(a,b,p)=>{for(const k in a){assert.ok(k in b,p+k+' puuttuu');if(a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k]))same(a[k],b[k],p+k+'.')}};same(eka,toka,'');
    for(const c of [eka,toka]){assert.ok(c.koko>.9&&c.koko<1.5);for(const v of Object.values(c.varit))assert.ok(Number.isInteger(v)&&v>=0&&v<=0xffffff)}
  });
  console.log(bad?'vartio: '+bad+' virhettä':'vartio läpi');process.exit(bad?1:0);
}
