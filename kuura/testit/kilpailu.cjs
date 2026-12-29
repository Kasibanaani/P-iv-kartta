'use strict';
// Sama rinne ja koko kilpailun tilakone kuin selaimessa. Syötteet ovat ohjausta ja temppuja.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
const script=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const {R,K}=Function(script('rinne')+script('kilpa')+';return {R:Rinne,K:Kilpa}')();
const ids=Object.keys(R.gear),wins=new Set(),records=new Set(),signatures=new Set();
let maxOut=0,botFalls=0,total=0,boost=0,combo=0,botTricks=0;
const held=new WeakMap();
let botReturns=0;
const before=[R.snow(551,42),R.snow(1100,0),R.snow(2072,452)];
function check(r,c){
  const p=r.p;
  assert.ok([p.s,p.x,p.v,p.y,p.time].every(Number.isFinite));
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
    wins.add(place);times.push(id+' '+h.finish.toFixed(2)+' s #'+place);
    records.add(c.id+'-'+id);signatures.add(c.ramps.map(j=>j.s).join('/'));
  }
  console.log(c.name,c.distance+' m',c.ramps.length+' nokkaa',times.join(', '));
}
assert.equal(records.size,15);assert.equal(signatures.size,5);assert.equal(wins.size,3);
assert.ok(botFalls>0&&botTricks>0);assert.equal(botReturns,botFalls);
console.log(total+' maaliintuloa, boteilla '+botFalls+' kaatumista ja '+botTricks+' temppua');
// Myöhäinen pyörintä ensimmäiseen alastuloon ja väärä käännös ensimmäiseen vasempaan.
for(const id of ids)for(const outside of [true,false]){
  const race=K.start(0,id),r=race.racers[0],p=r.p,c=race.c;
  while(!r.pick&&race.time<25){
    const input=outside&&p.s-c.start>105?{steer:.76}:!outside&&R.flying(p)&&p.air.total-p.air.t<.36?{pitch:1}:{};
    K.advance(race,input);check(r,c);
  }
  assert.equal(p.crash?.why,outside?'Ulosajo':'Väärä alastulo');
  const {s,time}=p,v=p.crash.v,other=race.racers[1].p.s;
  assert.ok(v>18);if(outside)assert.ok(s-c.start>130&&s-c.start<200);
  let separated=false;
  while(r.pick&&p.time-time<3){
    K.advance(race);check(r,c);
    if(p.crash&&Math.abs(p.crash.kit.o[0]-p.x)>.9)separated=true;
  }
  assert.ok(separated&&!r.pick&&!p.crash&&p.s===s&&p.v>0&&p.time-time<2.1);
  assert.ok(Math.abs(p.x-c.center(s))<=c.width(s)-3.99&&race.racers[1].p.s>other+8);
  const delay=p.time-time;
  for(let j=0;j<120;j++)K.advance(race);
  assert.ok(p.s>s+5&&!p.crash&&!p.done);
  console.log(id,outside?'ulos':'vino',Math.round(v*3.6)+' km/h',Math.round(s-c.start)+' m',delay.toFixed(2)+' s',Math.round(p.s-s)+' m eteenpäin');
}
// Harjanteen ensimmäinen oikea. Liian aikainen käännös leikkaa sisäkaarteen.
// Sama vauhti ja ohjaus ensimmäiset 124 m ennen puhtaan ja virheellisen linjan eroa.
for(const id of ids){
  const times=[];
  for(const cut of [false,true]){
    const race=K.start(3,id,10),r=race.racers[0],p=r.p,c=race.c;
    let saved,roll=0,impact=0,back=false,delay=0;
    while(r.valid.s<c.start+200&&race.time<34){
      const {i,s,meters}=r.valid,n=r.boosts;
      const risk=cut&&s-c.start>=124&&!r.falls;
      K.advance(race,race.count||r.pick?{}:risk?{steer:.84}:K.pilot(c,r));
      check(r,c);
      if(r.pick&&!saved){
        saved={i,s,meters,n,time:p.time};
        assert.equal(p.crash.why,'Ulosajo');
        impact=p.crash.v*3.6;
        assert.ok(impact>95&&p.x>c.center(s)&&s-c.start>145&&s-c.start<165);
        assert.ok(c.center(s-12)+c.center(s+12)>2*c.center(s)); // reuna kaarteen sisällä
      }
      if(saved&&!back){
        assert.equal(r.valid.s,saved.s);assert.equal(r.valid.i,saved.i);
        assert.equal(r.valid.meters,saved.meters);assert.equal(r.boosts,saved.n);
        assert.ok(!r.boost&&!r.finish&&!p.done&&p.s===saved.s);
        if(p.crash){
          roll=Math.max(roll,p.crash.flips);
          if(p.crash.flips>.41&&p.crash.flips<.59)
            assert.ok(p.crash.now.flat().every(Number.isFinite));
        }else{
          back=true;delay=p.time-saved.time;
          assert.ok(roll>=.999&&p.v===9.5&&delay<2.1&&!p.last);
        }
      }
    }
    assert.ok(r.valid.s>=c.start+200);
    assert.equal(r.falls,+cut);assert.equal(back,cut);
    times.push(race.time);
    if(cut)console.log('Sisäkaarre',id,impact.toFixed(1)+' km/h',saved.meters.toFixed(2)+' m',
      'paluu '+delay.toFixed(2)+' s','ero puhtaaseen +'+(times[1]-times[0]).toFixed(2)+' s');
  }
  assert.ok(times[1]>times[0]+1.5);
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
