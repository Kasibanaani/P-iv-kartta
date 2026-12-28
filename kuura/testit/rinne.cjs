'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const code=html.split('<script id="rinne">')[1].split('</script>')[0];
const R=vm.runInNewContext(code+';Rinne');
function until(p,end,input=()=>({steer:0})){
  while(!end(p)&&!p.done&&p.time<170){
    R.advance(p,R.step,input(p));
    assert.ok(Number.isFinite(p.s+p.y+p.x+p.v+p.pitch)&&Math.abs(p.x)<=R.edge);
    assert.ok(p.y>=R.snow(p.s,p.x)-.03,'kelkka lumen alla');
  }
  assert.ok(end(p),'lasku jäi kesken kohdassa '+p.s);
}
const p=R.fresh();
assert.equal(p.v,0);
assert.ok(p.y-R.snow(R.end,0)>360);
assert.ok(R.ramps.every(r=>R.snow(r.s,r.x)>R.base(r.s)+2));
assert.equal(R.trick(p,'up'),false);
until(p,p=>p.time>4);
assert.ok(p.v>10&&p.s>22);
const first=p.v;
until(p,p=>p.air);
assert.equal(p.s,58);
assert.ok(p.air.total>1.75&&p.air.landing<0);
assert.ok(p.v<first+4);
let h=0;
until(p,p=>!p.air,p=>{h=Math.max(h,p.air.height);return {steer:0}});
assert.ok(h>5&&p.last.grade===2);
assert.equal(p.last.peak,h);
until(p,p=>p.done);
assert.ok(p.jumps>=12&&p.perfect===p.jumps);
assert.ok(p.time>70&&p.time<100);
console.log('Rinne',R.end,'m, korkeusero',Math.round(R.snow(0,0)-R.snow(R.end,0)),
  'm, keskellä',p.jumps,'hyppyä,',p.time.toFixed(2),'s, ensimmäinen',h.toFixed(2),'m');
function turn(strength){
  const r=R.fresh();
  until(r,p=>p.s>=100);
  const first=r.v;
  until(r,p=>p.s>=136,p=>({steer:strength*(p.s<107?1:p.s<121?-1:p.s<128?1:0)}));
  const v=r.v,x=r.x;
  until(r,p=>p.air);
  const next=r.s,duration=r.air.total;
  until(r,p=>p.done);
  return {strength,first,v,x,next,duration,time:r.time};
}
const [straight,gentle,tight]=[0,.5,1].map(turn);
assert.equal(straight.first,tight.first);
assert.ok(straight.v>gentle.v&&gentle.v>tight.v&&tight.v/straight.v>.92);
for(const t of [straight,gentle,tight]){
  assert.equal(t.next,156);
  assert.ok(Math.abs(t.x)<1&&t.duration>2&&t.time<90);
}
assert.ok(straight.duration>tight.duration);
console.log('S-mutka, 136 m',...[straight,gentle,tight].map(t=>
  (3.6*t.v).toFixed(1)+' km/h → '+t.duration.toFixed(2)+' s'));
const visuals=html.split('<script id="kuva">')[1].split('</script>')[0];
const bounce=vm.runInNewContext(visuals+';jousto',{Rinne:R});
function shake(peak,time,reduced=false,grade=2){
  return bounce({time,last:{peak,time:0,grade}},reduced).shake;
}
assert.equal(shake(7,0),0);
assert.ok(shake(7,.05)<shake(4,.05)&&shake(4,.05)<0);
assert.ok(shake(7,.05,false,0)<shake(7,.05));
for(let i=0;i<=60;i++){
  const t=i/120;
  assert.ok(Math.abs(shake(12,t,false,0))<.10);
  assert.ok(!shake(1,t)&&!shake(7,t,true));
  if(t>=.235)assert.equal(shake(12,t),0);
}
console.log('OK · iskussa hypyn korkeus, voimakkuus, kesto ja vähennetty liike');
function line(side){
  const p=R.fresh(),targets=R.ramps.filter(r=>r.x*side>10);
  let index=0,maxX=0,maxH=0,total=0,marked=0,peak=0;
  until(p,p=>p.done,p=>{
    if(p.air&&p.air.t===0){
      total+=p.air.total;
      marked+=targets.some(r=>r.s===p.s)?1:0;
    }
    peak=Math.max(peak,p.v);
    maxX=Math.max(maxX,p.x*side);
    maxH=Math.max(maxH,p.air?.height||0);
    while(index<targets.length&&p.s>=targets[index].s)index++;
    const x=targets[index]?.x??side*23;
    return {steer:Math.min(1,Math.max(-1,(x-p.x-.28*p.dx)*.25))};
  });
  assert.ok(maxX>28&&marked===targets.length&&p.time<100);
  return {side,maxX,maxH,total,peak,jumps:p.jumps,marked,time:p.time};
}

const west=line(-1),east=line(1);
assert.ok(R.edge>=38&&west.jumps!==east.jumps&&west.jumps!==p.jumps&&east.jumps!==p.jumps);
assert.ok(east.total-west.total>5&&Math.abs(west.peak-east.peak)>.1);
for(const run of [west,east])console.log(run.side<0?'Tuulenpuoli':'Hissinpuoli',
  run.jumps,'hyppyä,',run.marked,'liputettua, ilmassa',run.total.toFixed(1),'s, huippu',
  (run.peak*3.6).toFixed(1),'km/h, maali',run.time.toFixed(1),'s');
function experiment(id,trim=0,late=false){
  const r=R.fresh();
  until(r,p=>p.air&&(late?p.air.total-p.air.t<.37:p.air.t>.19));
  if(id)assert.ok(R.trick(r,id));
  until(r,p=>!p.air,()=>({steer:0,trim}));
  const last=r.last;
  assert.ok(!r.done&&r.v>0);
  until(r,p=>p.air);
  return {...last,next:r.air.total};
}
for(const id of Object.keys(R.moves)){
  const landing=experiment(id);
  assert.equal(landing.log[0].id,id);
  assert.equal(landing.grade,2);
  assert.equal(landing.value,50+R.moves[id].points);
}
const best=experiment('up'),medium=experiment('up',.4),hard=experiment('up',1),late=experiment('down',0,true);
assert.deepEqual([best.grade,medium.grade,hard.grade,late.grade],[2,1,0,0]);
assert.ok(best.after>medium.after&&medium.after>hard.after&&best.next>hard.next);
assert.ok(late.missed&&late.value===0&&late.after<hard.before);
console.log('Puhdas, vino, kova ja myöhäinen',...[best,medium,hard,late].map(l=>
  (l.after*3.6).toFixed(1)+' km/h → '+l.next.toFixed(2)+' s'));
const run=R.fresh(),rewards=[];
for(const id of ['left','right','tap','left','up']){
  until(run,p=>p.air);
  assert.ok(R.trick(run,id));
  until(run,p=>!p.air);
  rewards.push(run.last.log[0].reward);
}
assert.ok(rewards[0]>rewards[1]&&rewards[1]>rewards[3]);
assert.equal(rewards[2],150);assert.equal(rewards[4],320);
assert.equal(R.fresh().counts.spin,undefined);
console.log('Kierre, vastakierre, kotka, kierre, etusaltti',rewards);
const chain=R.fresh();until(chain,p=>p.air);
assert.ok(R.trick(chain,'down'));assert.equal(R.trick(chain,'left'),false);
until(chain,p=>p.air.t>.72);assert.ok(R.trick(chain,'left'));
until(chain,p=>!p.air);assert.equal(chain.last.log.length,2);
assert.equal(chain.score,620);
for(const direction of [-1,1]){
  const r=R.fresh();until(r,p=>p.time>3,()=>({steer:direction}));
  assert.ok(direction*r.x>4);
  until(r,p=>direction*p.x>35,()=>({steer:direction}));
  until(r,p=>p.done,()=>({steer:direction}));
}
// Täydet suunnanvaihdot ja toistuvat kovat alastulot myös loivalla osuudella.
const slow=R.fresh();
until(slow,p=>p.done,p=>({steer:Math.sin(p.time*.225+155)>0?1:-1,trim:1}));
for(let n=0;n<24;n++){
  const r=R.fresh();
  until(r,p=>p.done,p=>({steer:Math.sin(p.time*(.08+n*.13)+n)*.95,trim:n%2}));
}
console.log('OK · peräkkäiset temput, kumpikin reuna ja 24 mutkittelevaa laskua');
