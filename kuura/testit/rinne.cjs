'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const code=html.split('<script id="rinne">')[1].split('</script>')[0];
const R=vm.runInThisContext(code+';Rinne');
function until(p,end,input=()=>({steer:0})){
  while(!end(p)&&!p.done&&p.time<270){
    const s=p.s;
    R.advance(p,R.step,input(p));
    assert.ok(Number.isFinite(p.s+p.y+p.x+p.v+p.pitch+p.track)&&Math.abs(p.x)<=R.edge);
    assert.ok(p.s>s&&p.v>0&&Math.abs(p.track)<.92,'eteneminen '+p.s);
    assert.ok(p.y>=R.snow(p.s,p.x)-.03,'kelkka lumen alla');
  }
  assert.ok(end(p),'lasku jäi kesken kohdassa '+p.s);
}
const p=R.fresh();
assert.equal(p.v,0);
assert.ok(p.y-R.snow(R.end,0)>360);
assert.ok(R.ramps.every(r=>R.snow(r.s,r.x)>R.terrain(r.s,r.x)+2));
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
  for(let i=0;i<112;i++)R.advance(r,R.step,{steer:strength});
  assert.ok(!r.air);
  const {v,track,slip,yaw}=r;
  until(r,p=>p.air);
  const next=r.s;
  until(r,p=>p.done);
  return {strength,first,v,track,slip,yaw,next};
}
const turns=[0,.3,.54,.75,.85,1].map(turn);
const [straight,gentle,mediumTurn,drift,strong,tight]=turns;
assert.ok(turns.every(t=>t.first===straight.first&&t.next>135));
assert.ok(turns.every((t,i)=>!i||t.v<turns[i-1].v&&t.track>turns[i-1].track));
assert.ok(straight.v-gentle.v<.14&&strong.v-tight.v>6*(straight.v-mediumTurn.v));
assert.ok(tight.v/straight.v>.82&&tight.slip>.95&&drift.slip>.2&&mediumTurn.slip===0);
assert.ok(tight.yaw-tight.track>.24&&tight.track>gentle.track*4);
console.log('Ohjaus',turns.map(t=>[t.strength,Math.round(t.track*180/Math.PI),(3.6*t.v).toFixed(1)]));
function descent(x){
  const r=Object.assign(R.fresh(),{x,s:276,v:17,y:R.snow(276,x)});
  until(r,p=>p.s>=315);
  return 3.6*r.v;
}
const shallow=descent(-280),steep=descent(490);
assert.ok(steep-shallow>25);
console.log('276–315 m, Kallioselkä ja Itäseinä',shallow.toFixed(1),steep.toFixed(1),'km/h');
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
  assert.ok(Math.abs(shake(12,t,false,0))<.19);
  assert.ok(!shake(1,t)&&!shake(7,t,true));
  if(t>=.32)assert.equal(shake(12,t),0);
}
const swing=(skew,peak=8,time=.06,reduced=false)=>bounce({time,last:{skew,peak,time:0,grade:1}},reduced).swing;
assert.ok(swing(.68)>.07&&swing(.68)>swing(.32)&&swing(.68)>swing(.68,3));
assert.equal(swing(.68),-swing(-.68));
assert.ok(!swing(0)&&!swing(.68,8,.32)&&!swing(.68,8,.06,true));
console.log('OK · iskussa hypyn korkeus, voimakkuus, kesto ja vähennetty liike');
function line(steer){
  const r=R.fresh();
  const input=()=>({steer});
  until(r,p=>p.s>=400,input);
  const x=Math.round(r.x),degree=Math.round(r.track*180/Math.PI),district=R.district(r.s,r.x);
  until(r,p=>p.done,input);
  return {steer,x,degree,district,jumps:r.jumps,end:Math.round(r.x),t:r.time.toFixed(1)};
}
const lines=[-1,-.78,0,.5,.78,.92,1].map(line);
console.table(lines);
assert.ok(R.edge>=700&&R.ramps.length>=90);
assert.ok(lines[0].end< -650&&lines.at(-1).end>650&&lines.every(l=>Math.abs(l.end)<R.edge));
assert.ok(lines[3].x>95&&lines[4].x>215&&lines[5].x>350&&lines[1].x< -210);
assert.ok(new Set(lines.map(l=>l.jumps)).size>=4&&new Set(lines.map(l=>l.district)).size>=5);
const west=R.gully(400);
assert.ok(R.across(400,west-9)<-.45&&R.across(400,west+9)>.45);
const tube=R.fresh();
let inside=0;
until(tube,r=>r.done,r=>{
  if(R.district(r.s,r.x)==='Lumikuru')inside+=R.step;
  return {steer:R.clamp((R.gully(r.s+5)-r.x-.18*r.dx)*.095,-.75,.75)};
});
assert.ok(inside>25);
console.log('Lumikurussa',inside.toFixed(1),'s');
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
