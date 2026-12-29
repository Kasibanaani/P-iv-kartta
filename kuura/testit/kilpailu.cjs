'use strict';
// Sama rinne ja koko kilpailun tilakone kuin selaimessa. Syötteet ovat ohjausta ja temppuja.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
const script=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const {R,K}=Function(script('rinne')+script('kilpa')+';return {R:Rinne,K:Kilpa}')();
const ids=Object.keys(R.gear),wins=new Set(),records=new Set(),signatures=new Set();
let maxOut=0,botFalls=0,total=0,boost=0,combo=0,botTricks=0;
const held=new WeakMap(),progress=new WeakMap(),timesByGear=new Map();
let botReturns=0;
const before=[R.snow(551,42),R.snow(1100,0),R.snow(2072,452)];
function check(r,c){
  const p=r.p;
  assert.ok([p.s,p.x,p.v,p.y,p.time].every(Number.isFinite));
  const prev=progress.get(r);
  if(prev){
    assert.ok(r.valid.i>=prev.i&&r.valid.i<=prev.i+1&&r.valid.s>=prev.s);
    if(!r.pick&&!prev.pick)assert.ok(Math.hypot(p.x-prev.x,p.s-prev.z)<.35);
  }
  assert.equal(r.valid.meters,c.meters(r.valid.s));
  progress.set(r,{i:r.valid.i,s:r.valid.s,x:p.x,z:p.s,pick:!!r.pick});
  if(r.boost)assert.ok(!p.air&&!p.crash&&p.time-r.boost.at<1.601&&r.boost.extra<=2.8);
  const out=Math.abs(p.x-c.center(p.s))-c.width(p.s);
  maxOut=Math.max(maxOut,out);
  assert.ok(r.pick?out<.6:out<=0);
  assert.ok(r.valid.s>=c.start&&r.valid.s<=c.finish&&Math.abs(p.s-r.valid.s)<.5);
  if(r.pick){
    const initial=held.get(r);
    if(!initial)held.set(r,{s:r.valid.s,n:r.boosts,gate:r.valid.i});
    else assert.deepEqual([r.valid.s,r.boosts,r.valid.i],[initial.s,initial.n,initial.gate]);
    assert.ok(!r.boost&&!r.finish);
    assert.equal(p.s,r.pick.s);assert.ok(p.crash&&!p.done);
    assert.ok(r.pick.duration<=2.08&&Math.abs(r.pick.to.x-r.pick.x)<4.6);
  }else if(held.has(r)){
    const initial=held.get(r);
    assert.deepEqual([r.valid.s,r.boosts,r.valid.i],[initial.s,initial.n,initial.gate]);
    assert.ok(!r.boost&&!p.crash&&p.v===9.5);
    held.delete(r);if(r.i)botReturns++;
  }
}
assert.equal(K.routes.length,5);
for(let i=0;i<5;i++){
  const c=K.course(i);
  assert.ok(c.ramps.length>=8&&c.distance>c.len*1.05);
  const deflections=c.nodes.slice(1).map(([s,x],j)=>Math.sign(x-c.nodes[j][1]));
  assert.ok(deflections.filter((n,j)=>j&&n!==deflections[j-1]).length>=7);
  const times=[];
  for(const id of ids){
    const race=K.start(i,id,10),h=race.racers[0],p=race.player;
    assert.equal(new Set(race.racers.map(r=>r.p.id)).size,3);
    for(let n=0;n<360;n++)K.advance(race,{steer:.9});
    assert.ok(!race.time&&!race.count&&race.racers.every(r=>r.p.s===c.start&&!r.p.v));
    let air=0,top=0;
    while(!race.done&&race.time<240){
      K.advance(race,p.done||h.pick?{}:K.pilot(c,h));
      for(const r of race.racers)check(r,c);
      air=Math.max(air,p.air?.height||0);top=Math.max(top,p.v);
    }
    assert.ok(race.done&&air>2&&top>24,c.name+' '+id);
    for(const r of race.racers){
      assert.equal(r.valid.i,c.len*2);
      assert.ok(r.p.s>=c.finish&&r.finish>30&&r.finish<=race.time&&r.p.done);
      assert.ok(r.p.jumps>=5&&r.boosts>0&&r.falls<6);
      if(r.i){botFalls+=r.falls;botTricks+=r.p.tricks}
      total++;
    }
    const rank=K.ranking(race),place=1+rank.indexOf(h);
    assert.ok(rank[0].finish<=rank[1].finish&&rank[1].finish<=rank[2].finish);
    timesByGear.set(c.id+id,h.finish);
    wins.add(place);times.push(id+' '+h.finish.toFixed(2)+' s #'+place);
    records.add(c.id+'-'+id);signatures.add(c.ramps.map(j=>j.s).join('/'));
  }
  console.log(c.name,c.distance+' m',c.ramps.length+' nokkaa',times.join(', '));
}
assert.equal(records.size,15);assert.equal(signatures.size,5);assert.equal(wins.size,3);
assert.ok(botTricks>0);assert.equal(botReturns,botFalls);
console.log(total+' maaliintuloa, boteilla '+botFalls+' kaatumista ja '+botTricks+' temppua');
// Takaisin reitille ilman ohjausta. Valli ei saa oikaista, auttaa voittoon,
// pysäyttää etenemistä eikä antaa lisävauhtia. Tarkista myös molemmat botit.
let slowest=0,fastest=Infinity,walls=0;
for(let i=0;i<5;i++)for(const id of ids){
  const race=K.start(i,id,10),r=race.racers[0],p=r.p,c=race.c;
  const contacts=new Set();
  while(!race.done&&race.time<160){
    const a=p.air,prev=p.track,count=r.boosts;
    K.advance(race);
    for(const q of race.racers){
      check(q,c);
      if(q.p.wall){
        assert.ok(!q.p.wall.hold);
        contacts.add(q.i);
      }
    }
    if(a?.guided){
      assert.equal(r.boosts,count);
      assert.ok(Math.abs(p.track-prev)<.065);
    }
  }
  assert.ok(race.done&&!r.falls&&contacts.has(0)&&contacts.size>1);
  assert.equal(r.valid.i,c.len*2);
  const loss=r.finish-timesByGear.get(c.id+id);
  assert.ok(loss>0);
  slowest=Math.max(slowest,loss);fastest=Math.min(fastest,loss);walls++;
}
console.log(walls+' ohjaamatonta laskua, ero ohjattuun +'+fastest.toFixed(2)+'…'+slowest.toFixed(2)+' s');

// Myöhäinen pyörintä ensimmäiseen alastuloon. Sama syöte myös Aavalle ja Pyrylle.
for(const [id,i] of [...ids.map(id=>[id,0]),['sled',1],['sled',2]]){
  const race=K.start(0,id,10),r=race.racers[i],p=r.p,c=race.c,advance=R.advance;
  R.advance=(q,dt,input)=>advance(q,dt,q===p&&R.flying(q)&&q.air.total-q.air.t<.36?{pitch:1}:input);
  while(!r.pick&&race.time<25){K.advance(race);check(r,c)}
  R.advance=advance;
  assert.equal(p.crash?.why,'Väärä alastulo');
  const {s,time}=p,v=p.crash.v,other=race.racers[(i+1)%3].p,from=other.s;
  assert.ok(v>18);
  let separated=false;
  while(r.pick&&p.time-time<3){
    K.advance(race);check(r,c);
    if(p.crash&&Math.abs(p.crash.kit.o[0]-p.x)>.9)separated=true;
  }
  assert.ok(separated&&!r.pick&&!p.crash&&p.s===s&&p.v>0&&p.time-time<2.1);
  assert.ok(Math.abs(p.x-c.center(s))<=c.width(s)-3.99&&other.s>from+8);
  const delay=p.time-time;
  for(let j=0;j<120;j++)K.advance(race);
  assert.ok(p.s>s+5&&!p.crash&&!p.done);
  console.log(r.name,p.id,'vino',Math.round(v*3.6)+' km/h',delay.toFixed(2)+' s',Math.round(p.s-s)+' m eteenpäin');
}
assert.equal(botReturns,botFalls+2);

// Harjanteen sisäreunan leikkaus saman ensimmäisen 124 metrin jälkeen.
for(const id of ids){
  const times=[];
  for(const cut of [false,true]){
    const race=K.start(3,id,10),r=race.racers[0],p=r.p,c=race.c;
    let hit=0,clear=false;
    while(r.valid.s<c.start+200&&race.time<34){
      const risk=cut&&p.s-c.start>=124&&p.s-c.start<180;
      K.advance(race,race.count?{}:risk?{steer:.84}:K.pilot(c,r));
      check(r,c);
      if(p.wall&&!hit){
        hit=p.v*3.6;
        assert.ok(hit>95&&p.x>c.center(p.s)&&p.s-c.start>140&&p.s-c.start<165);
        assert.ok(c.center(p.s-12)+c.center(p.s+12)>2*c.center(p.s));
      }
      if(hit&&!p.wall&&c.width(p.s)-Math.abs(p.x-c.center(p.s))>7)clear=true;
    }
    assert.ok(!r.falls&&r.valid.s>=c.start+200);
    assert.equal(clear,cut);times.push(race.time);
    if(cut)console.log('Sisäkaarre',id,hit.toFixed(1)+' km/h','ero puhtaaseen +'+(times[1]-times[0]).toFixed(2)+' s');
  }
  assert.ok(times[1]>times[0]+.1);
}

// Sama nokka, suoraan mutkan suuntaan ja jyrkästi reunan yli.
// Älä nollaa volttia. Virheellinen alastulo saa edelleen kaataa.
for(const id of ids)for(const mode of ['suora','poikki','voltti','vino']){
  const race=K.start(3,id),r=race.racers[0],p=r.p,c=race.c;
  let jump,bonus,score,v,angle,miss=0,spin=0,bend=0,guidance=0;
  while(race.time<26){
    const prev=p.track,s=p.s-c.start;
    const input=jump?{pitch:+(mode==='voltti'&&jump.t<.23||mode==='vino'&&jump.total-jump.t<.36)}:
      s>=204?{steer:mode==='suora'?.95:-.97}:{};
    K.advance(race,input);check(r,c);
    if(jump){
      const a=jump,u=(1-Math.exp(-.064*a.t))/.064,z=a.s+a.vz*u;
      miss=Math.max(miss,Math.abs(a.x+a.side*u-c.center(z))-c.width(z));
      bend=Math.max(bend,Math.abs(prev-p.track));
      if(p.wall){guidance++;spin=Math.max(spin,Math.hypot(...p.rotation.slice(0,3)))}
      if(p.air!==jump||r.pick)break;
    }else if(p.air&&p.s-c.start>=211){
      jump=p.air;bonus=r.boosts;score=p.score;v=p.v*3.6;
      angle=p.track-Math.atan((c.center(p.s+1)-c.center(p.s-1))*.5);
    }
  }
  assert.ok(jump&&v>124&&jump.total>1.9&&bend<.065);
  if(mode==='suora')assert.ok(Math.abs(angle)<.15&&!jump.guided&&!guidance&&r.boosts===bonus+1);
  else{
    assert.ok(angle<-.85&&miss>50&&guidance>60&&jump.guided&&r.boosts===bonus);
    assert.ok(jump.path(jump.total,'k')<1&&c.width(p.s)-Math.abs(p.x-c.center(p.s))>12);
    if(mode==='voltti')assert.ok(spin>.95&&p.score>score+100&&p.last.log.length);
  }
  if(mode==='vino'){
    assert.equal(p.crash?.why,'Väärä alastulo');
    for(let n=0;n<240;n++){K.advance(race);check(r,c)}
    assert.ok(!p.crash&&!r.pick&&r.falls===1&&p.v>8);
  }else{
    assert.ok(!r.pick&&!r.falls&&p.last.grade===2);
    assert.ok(Math.abs(p.y-R.snow(p.s,p.x))<.001);
    assert.ok(Math.abs(p.last.s-jump.pos(jump.total))<.001);
  }
  if(mode==='poikki')console.log('Poikittain',id,v.toFixed(1)+' km/h',Math.round(angle*180/Math.PI)+'°',
    'ohjaus '+(guidance/120).toFixed(2)+' s, ilman ohjausta '+Math.round(miss)+' m ulos');
}

// Maavalli hidastaa maltillisesti ja on ajettavissa irti.
for(const id of ids){
  const race=K.start(0,id),r=race.racers[0],p=r.p,c=race.c;
  let start;
  while(race.time<24){
    K.advance(race);check(r,c);
    if(!start&&!p.air&&p.wall)start={v:p.v,t:p.time,s:p.s};
    if(start&&!p.wall)break;
  }
  assert.ok(start&&!p.air&&!p.crash&&p.time-start.t<1.4&&p.s>start.s+12);
  assert.ok(p.v<start.v*.96&&p.v>start.v*.8);
  console.log('Lumivalli',id,Math.round(start.v*3.6),'→',Math.round(p.v*3.6),'km/h');
}

// Myös valmiiksi viivan ulkopuolelle sijoitettu lähtötila palaa.
// Mittaa etenemä, kunnes x on viimeisellä hyväksytyllä osuudella.
for(const side of [-1,1]){
  const race=K.start(1,'skis'),r=race.racers[0],p=r.p,c=race.c;
  p.x=c.center(p.s)+side*(c.width(p.s)+1.6);p.y=R.snow(p.s,p.x);p.v=31;
  p.yaw=p.track=side*.45;
  const first=p.s;
  while(race.time<1.2){
    const prev=p.x;
    K.advance(race);
    assert.ok(!r.falls&&!r.boost&&Math.abs(p.x-prev)<.35);
    if(Math.abs(p.x-c.center(p.s))>c.width(p.s))assert.equal(r.valid.s,first);
  }
  assert.ok(r.valid.s>first+15&&Math.abs(p.x-c.center(p.s))<c.width(p.s)-3);
}
// Jo alkanut pitkä sladi tarttuu samalla hetkellä keskellä ja vallilla.
// Aseta vain alkutila. Kaatuminen ja paluu tapahtuvat tavallisessa ajossa.
for(const id of ids){
  let time;
  for(const edge of [false,true]){
    const race=K.start(0,id),r=race.racers[0],p=r.p,c=race.c;
    if(edge){p.x=c.center(p.s)+c.width(p.s)-2.5;p.y=R.snow(p.s,p.x);r.valid.x=p.x}
    Object.assign(p,{v:20.7,track:.8,yaw:1.58,slip:.91,skid:2.1,lean:1});
    let wall=false;
    while(race.time<1&&!r.pick){K.advance(race,{steer:1});check(r,c);wall||=!!p.wall}
    assert.equal(wall,edge);assert.equal(p.crash?.why,'Kantti tarttui');
    if(!edge)time=p.time;
    else assert.equal(p.time,time);
    for(let n=0;n<240;n++){K.advance(race);check(r,c)}
    assert.ok(!p.crash&&!r.pick&&r.falls===1&&p.v>8);
  }
}
// Ensimmäinen puhdas hyppy ilman temppua ja kotkalla. Bonus ei jää päälle.
for(const trick of [false,true]){
  const race=K.start(0,'sled'),r=race.racers[0],p=r.p;
  let done=false,peak=0;
  while(race.time<14&&!r.pick){
    if(trick&&!done&&R.flying(p))done=R.trick(p,'kotka',1);
    K.advance(race);
    if(r.boost){peak=Math.max(peak,r.boost.extra);assert.ok(p.time-r.boost.at<1.61)}
    else if(peak)break;
  }
  assert.ok(peak>1&&!r.boost&&peak<=2.81);
  if(trick)combo=peak;else boost=peak;
}
assert.ok(combo>boost);
console.log('Vauhtilisät',boost,combo,'m/s. Suurin ylitys',maxOut.toFixed(3),'m');
R.use(null);
assert.deepEqual([R.snow(551,42),R.snow(1100,0),R.snow(2072,452)],before);
