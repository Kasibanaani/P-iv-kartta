'use strict';
// Laskun fysiikka ilman selainta: maasto, ohjaus, ilmalento, temput, alastulot ja kieriminen.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const script=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const R=vm.runInThisContext(script('rinne')+';Rinne');
const [bounce,between]=vm.runInNewContext(script('kuva')+';[jousto,valikuva()]',{Rinne:R});
const deg=180/Math.PI,kits=Object.keys(R.gear),neg=i=>Object.fromEntries(Object.entries(i).map(([k,v])=>[k,-v]));
function check(p,s){
  assert.ok(Number.isFinite(p.y+p.x+p.v+p.pitch+p.track+p.s+p.score)&&Math.abs(p.x)<=R.edge+1e-6,'luvut '+p.s);
  assert.ok(p.v>=0&&p.v<=R.top+1e-6&&Math.abs(p.track)<1.05);
  if(!p.crash){
    assert.ok(p.s>=s,'peruutti '+p.s);
    assert.ok(p.y>=R.snow(p.s,p.x)-.02,'lumen alla '+p.s);
    assert.ok(Math.abs(Math.hypot(...p.rotation)-1)<1e-7);
  }
}
function until(p,stop,input=()=>({})){
  while(!stop(p)&&!p.done&&p.time<260){const s=p.s;R.advance(p,R.step,input(p));check(p,s)}
  return p;
}
const go=(p,n,i={})=>{for(let k=0;k<n&&!p.done;k++){const s=p.s;R.advance(p,R.step,i);check(p,s)}return p};
// Kuski, joka katsoo 30 metriä eteenpäin ja ohjaa puiden väliin.
const lane=p=>{
  if(p.balance)return {steer:p.balance.side};
  if(R.flying(p))return {};
  const steer=R.clamp((R.lane(p.s+30)[0]-p.x)*.12-p.track*1.4,-.8,.8);
  return {steer:Math.abs(steer)<.1?0:steer};
};
const jump=(from,id='sled')=>{
  const p=until(R.fresh(id),p=>R.flying(p)&&p.air.s>=from-6,lane);
  assert.ok(R.flying(p)&&!p.crash,'ei hyppyä kohdassa '+from);return p;
};
const land=(p,input)=>until(p,p=>!p.air,input&&(()=>input));
const off=p=>R.landingError(p).angle*deg;

/* Maasto: pituus, jyrkänteet, vaihtelu ja esteetön linja */
const drop=R.snow(0,0)-R.snow(R.end,0),names=new Set();
let steep=0,gentle=9;
for(let s=20;s<R.end-60;s+=4){
  names.add(R.district(s,0));
  const m=(R.terrain(s-12,0)-R.terrain(s+12,0))/24;
  steep=Math.max(steep,m);gentle=Math.min(gentle,m);
}
assert.ok(drop>900&&steep>.95&&gentle<.2,[drop,steep,gentle].join());
assert.ok(names.size>=8,[...names].join());
assert.ok(R.ramps.length>150&&R.things.length>3000);
for(const [x,s] of [[-300,900],[0,420],[260,1500],[600,1200]])assert.ok(Math.abs(R.snow(s,x)-R.snow(s+.01,x))<.6,'reikä maastossa');
console.log('Pudotus',Math.round(drop),'m, jyrkin ja loivin 24 m',...[steep,gentle].map(m=>Math.round(Math.atan(m)*deg)+'°'),'paikat',[...names].join(', '));

/* Koko lasku kaikilla välineillä */
for(const id of kits){
  let flights=0,longest=0,high=0,air=0,seen=null;
  const p=until(R.fresh(id),p=>p.done,p=>{
    if(R.flying(p)){air+=R.step;high=Math.max(high,p.air.height);if(seen!==p.air){seen=p.air;flights++;longest=Math.max(longest,p.air.total)}}
    return lane(p);
  });
  assert.ok(!p.crash&&p.s>=R.end,id+' ei päässyt maaliin '+p.s+' '+p.crash?.why);
  assert.ok(p.maxSpeed*3.6>146&&p.maxSpeed*3.6<=150.01&&flights>=12&&longest>4&&high>18);
  console.log(id,'aika',p.time.toFixed(1),'huippu',Math.round(p.maxSpeed*3.6),'km/h, lentoja',flights,'pisin',longest.toFixed(1),'s, korkein',Math.round(high),'m, ilmassa',Math.round(air),'s');
}

/* Ohjaus ja kaarteet. Kokeillaan samasta kohdasta ja vauhdista. */
const start=(id='sled')=>Object.assign(R.fresh(id),{s:1300,x:-10,y:R.snow(1300,-10),v:26});
const turned=[.3,.55,.8,1].map(steer=>go(start(),70,{steer}));
for(let i=1;i<4;i++)assert.ok(turned[i].track>turned[i-1].track&&turned[i].x>turned[i-1].x);
const both=[-1,1].map(steer=>go(start(),70,{steer}).x+10);
assert.ok(both[0]<-2&&both[1]>2);
const swing=(n,m,steer=.9)=>{const p=start();for(let i=0;i<n;i++)go(p,m,{steer:i%2?-steer:steer});return p};
const slalom=swing(4,78);
assert.ok(slalom.carve.chain>=2&&slalom.score>0,JSON.stringify(slalom.carve));
assert.ok(swing(8,14).carve.chain<2,'nykiminen ei ole kaarre');
console.log('Ohjaus 0,58 s, suunta',turned.map(p=>Math.round(p.track*deg)+'°').join(' '),'kaarreketju',slalom.carve.chain,'pisteet',slalom.score);

/* Ponnistus */
const lift=(tap,id)=>{const p=until(R.fresh(id),p=>p.s>=55);if(tap)assert.ok(R.tap(p));return until(p,R.flying).air};
for(const id of kits)assert.ok(lift(true,id).timed&&lift(true,id).total>lift(false,id).total+.3);

/* Ilman hallinta: irti päästäminen vie kierroksen loppuun ja vastaveto palauttaa menosuuntaan */
const turns=[['kierre',{yaw:1}],['voltti',{pitch:1}],['etusaltti',{pitch:-1}],['sivusaltti',{roll:1}],['viisto',{pitch:1,roll:1}]];
for(const id of kits)for(const [name,input] of turns){
  for(const n of [24,60,96,160]){
    const p=land(go(jump(264,id),n,input));
    assert.ok(!p.crash&&p.last.grade===2,[id,name,n,p.last?.degrees].join(' '));
    assert.ok(p.last.log.length>=(n>90?2:1)-0&&p.last.log.every(l=>l.key===p.last.log[0].key));
  }
  for(const n of [36,48,60]){
    // Lyhyt vastaveto ennen puolta kierrosta: takaisin, ei uutta kierrosta.
    const p=go(jump(264,id),n,input);
    go(p,14,neg(input));go(p,75);
    assert.ok(off(p)<14,[id,name,n,Math.round(off(p))].join(' '));
    assert.ok(Math.hypot(...p.air.omega)<1.4);
  }
  const back=go(go(jump(264,id),30,input),60,neg(input)),axis=Object.keys(input)[0]==='yaw'?1:Object.keys(input)[0]==='pitch'?0:2;
  const first=go(jump(264,id),30,input);
  assert.ok(back.air.omega[axis]*first.air.omega[axis]<0,'pitkä vastaveto kääntää suunnan');
}
const calm=go(jump(264),40,{yaw:1});assert.ok(R.steady(calm));go(calm,90);assert.ok(off(calm)<14);
const late=jump(264);until(late,p=>p.air.total-p.air.t<.42);land(late,{pitch:1});assert.ok(late.crash,'liian myöhäinen voltti kaataa');

/* Temput */
const tricks=Object.keys(R.moves).filter(k=>R.moves[k][2]);
assert.equal(tricks.length,13);
assert.deepEqual([...new Set(Object.values(R.gestures))].sort(),[...tricks].sort());
for(const id of kits)for(const key of tricks){
  const p=jump(264,id);assert.ok(R.trick(p,key));go(p,12);assert.equal(p.open.key,key);
  land(p);assert.ok(!p.crash&&p.last.log.length===1&&p.last.log[0].name===R.label(id,key),id+' '+key);
}
assert.equal(new Set(kits.map(id=>R.label(id,'heitto'))).size,3);
{
  const p=jump(264);for(const k of ['salkku','heitto','kotka']){R.trick(p,k);go(p,125)}
  land(p);assert.ok(p.last.log.length===3&&p.last.combo>1.3&&p.last.value>1200,JSON.stringify(p.last));
  const same=jump(264);for(let i=0;i<3;i++){R.trick(same,'moikka');go(same,125)}
  land(same);assert.ok(same.last.log[1].reward<same.last.log[0].reward&&same.last.combo===1,JSON.stringify(same.last));
  const long=jump(264);R.trick(long,'kotka');go(long,190,{hold:1});land(long);
  const brief=jump(264);R.trick(brief,'kotka');land(brief);assert.ok(long.last.value>brief.last.value+20);
  const mixed=go(jump(264),40,{pitch:1});R.trick(mixed,'salkku',1,true);land(mixed);
  assert.deepEqual(mixed.last.log.map(l=>l.key).sort(),['down','salkku']);
  const loose=jump(264);until(loose,p=>p.air.total-p.air.t<.8);R.trick(loose,'salkku');land(loose,{hold:1});
  assert.match(loose.crash.why,/ilmaan/);assert.equal(loose.score,0);
  console.log('Ketju',p.last.log.map(l=>l.name).join(' + '),'×'+p.last.combo,p.last.value,'p');
}

/* Kaatuminen: ruumiinosat pysyvät koossa ja lumen päällä, poika pyörii ja lopulta pysähtyy */
for(const id of kits)for(const from of [58,264,886,2098]){
  const p=jump(from,id);until(p,p=>p.air.total-p.air.t<.35);land(p,{pitch:1,roll:.5});
  assert.ok(p.crash,'ei kaatunut '+from);
  const s=p.s,v=p.v,arm=Math.hypot(...[0,1,2].map(i=>p.crash.now[4][i]-p.crash.now[10][i]));let stretch=0;
  while(!p.done){
    R.advance(p,R.step);assert.ok(p.crash.t<12);
    for(const n of p.crash.now)assert.ok(Number.isFinite(n[0]+n[1]+n[2])&&n[1]>R.snow(n[2],n[0])-.05);
    stretch=Math.max(stretch,Math.abs(Math.hypot(...[0,1,2].map(i=>p.crash.now[4][i]-p.crash.now[10][i]))-arm));
  }
  assert.ok(p.crash.flips>=2.4&&p.crash.hits>=4&&p.s-s>20&&stretch<.14&&p.score===0,[id,from,p.crash.flips,p.s-s,stretch].join());
  if(id==='sled')console.log('Kierintä',Math.round(v*3.6),'km/h →',Math.round(p.s-s),'m,',p.crash.flips.toFixed(1),'kuperkeikkaa,',p.crash.t.toFixed(1),'s');
}
const wood=R.things.find(t=>t.k<4&&t.s>700&&Math.abs(t.x)<300);
const bang=Object.assign(R.fresh(),{s:wood.s-6,x:wood.x,y:R.snow(wood.s-6,wood.x),v:25});
until(bang,p=>p.crash||p.s>wood.s+4);assert.match(bang.crash.why,/ei väistänyt/);

/* Iskun tuntu ja kellon hidastus */
const hit=(impact,skew,time=.06,reduced=false)=>bounce({time,air:null,last:{time:0,impact,skew}},reduced);
assert.ok(hit(12,.6).shake<hit(4,.6).shake&&Math.abs(hit(12,.6).swing)>.05&&hit(12,-.6).swing===-hit(12,.6).swing);
const plain=hit(16,.6,.06,true);assert.ok(!plain.shake&&!plain.swing&&plain.tempo===1);
for(let t=0;t<1.2;t+=.02)assert.ok(bounce({time:1,crash:{t}},false).tempo>=.6);
// Iso alastulo hidastuu pehmeästi: kello ei pysähdy eikä hyppää iskun yli. Pieni alastulo ei hidasta lainkaan.
for(const [peak,low] of [[14,.7],[4,1]]){
  let last=1,least=1;
  for(let t=-1.2;t<1;t+=1/120){
    const v=bounce(t<0?{time:t,air:{peak,total:1.2,t:1.2+t}}:{time:t,air:null,last:{time:0,impact:12,skew:0,peak}},false).tempo;
    assert.ok(v>=.69&&v<=1&&Math.abs(v-last)<.02,[peak,t,v].join());last=v;least=Math.min(least,v);
  }
  assert.ok(last===1&&Math.abs(least-low)<.02,[peak,least].join());
}

/* Välikuva: piirretty liike on tasaista, vaikka ruutu osuu fysiikan askelten väliin, eikä lasku muutu piirtämisestä */
for(const pace of [1/60,1/90,1/120,.7/60,.62/120])for(const crash of [false,true]){
  const p=jump(58),q=jump(58);let need=0,old=null,step=0,frames=0;
  if(crash){for(const w of [p,q]){until(w,w=>w.air.total-w.air.t<.35);land(w,{pitch:1,roll:.5})}}
  for(let i=0;i<120;i++){
    need+=pace;
    while(need>=R.step){need-=R.step;between.before(p);R.advance(p,R.step);R.advance(q,R.step)}
    const g=between.show(p,need/R.step),at=crash?g.crash.now[0]:[g.x,g.y,g.s];
    assert.ok(at.every(Number.isFinite)&&Math.abs(Math.hypot(...g.q)-1)<1e-6&&g.score===p.score);
    if(old&&i>3){
      const d=Math.hypot(...at.map((v,k)=>v-old[k]));
      if(frames++&&!crash)assert.ok(Math.abs(d-step)<step*.12,['nykäys',pace,i,d,step].join());
      assert.ok(d>0||p.done);step=d;
    }
    old=at.slice();
  }
  assert.equal(JSON.stringify([p.s,p.x,p.y,p.v,p.rotation]),JSON.stringify([q.s,q.x,q.y,q.v,q.rotation]),'piirto muutti laskua');
}

/* Satunnaisia laskuja */
const stress=process.env.STRESS?120:12;let goals=0;
for(let n=0;n<stress;n++){
  let seed=n*13579+2,t=-1,steer=0,input={};
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const p=until(R.fresh(kits[n%3]),p=>p.done||p.crash,p=>{
    if(p.time>=t){
      t=p.time+random()**2*3+.2;steer=(random()-.5)*(n%2?.5:2.1);input={};
      if(R.flying(p)){
        if(random()<.5)R.trick(p,tricks[Math.floor(random()*13)],random()<.5?-1:1);
        else input={yaw:random()*2-1,pitch:random()*2-1};
      }else if(random()<.13)R.tap(p);
    }
    if(R.flying(p))return p.air.total-p.air.t<.9?{}:input;
    return n%2?{steer:R.clamp(lane(p).steer+steer*.3,-1,1)}:{steer:p.balance?p.balance.side:steer};
  });
  if(p.crash)assert.equal(p.score,0);else{assert.ok(p.s>=R.end);goals++}
}
assert.ok(goals>=1);
console.log('Laskuja',stress,'maaliin',goals,'OK');
