'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const code=html.split('<script id="rinne">')[1].split('</script>')[0];
const R=vm.runInNewContext(code+';Rinne');
function until(p,end,input=()=>({steer:0})){
  while(!end(p)&&!p.done&&p.time<170){
    R.advance(p,R.step,input(p));
    assert.ok(Number.isFinite(p.s+p.y+p.x+p.v+p.pitch)&&Math.abs(p.x)<11.5);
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
until(p,p=>p.done);
assert.ok(p.jumps>=12&&p.perfect===p.jumps);
assert.ok(p.time>70&&p.time<100);
console.log('Rinne',R.end,'m, korkeusero',Math.round(R.snow(0,0)-R.snow(R.end,0)),
  'm, keskellä',p.jumps,'hyppyä,',p.time.toFixed(2),'s, ensimmäinen',h.toFixed(2),'m');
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
  until(r,p=>p.done,()=>({steer:direction}));
}
for(let n=0;n<24;n++){
  const r=R.fresh();
  until(r,p=>p.done,p=>({steer:Math.sin(p.time*(.08+n*.13)+n)*.95,trim:n%2}));
}
console.log('OK · peräkkäiset temput, kumpikin reuna ja 24 mutkittelevaa laskua');
