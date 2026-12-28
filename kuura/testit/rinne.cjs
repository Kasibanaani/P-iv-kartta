'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const script=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const R=vm.runInThisContext(script('rinne')+';Rinne');
const bounce=vm.runInNewContext(script('kuva')+';jousto',{Rinne:R});
const deg=180/Math.PI;
function until(p,end,input=()=>({})){
  while(!end(p)&&!p.done&&p.time<260){
    const s=p.s;
    R.advance(p,R.step,input(p));
    assert.ok(Number.isFinite(p.y+p.x+p.v+p.pitch+p.track+p.s)&&Math.abs(p.x)<=R.edge);
    assert.ok(p.s>=s&&(p.crash||p.s>s)&&p.v>=0&&Math.abs(p.track)<1.05,'etenemä '+p.s);
    assert.ok(p.y>=R.snow(p.s,p.x)-.02,'lumen alla');
    assert.ok(Math.abs(Math.hypot(...p.rotation)-1)<1e-7);
  }
  assert.ok(end(p),'lasku jäi kesken kohdassa '+p.s);
  return p;
}
const at=(s,x,v=17)=>Object.assign(R.fresh(),{s,x,y:R.snow(s,x),v});
const fly=p=>until(p,p=>p.air);
const frames=(p,n,input={})=>{for(let i=0;i<n;i++)R.advance(p,R.step,input);return p};
const land=p=>until(p,p=>!p.air);
assert.ok(R.edge===720&&R.ramps.length>=100);
assert.ok(R.snow(0,0)-R.snow(R.end,0)>620);
assert.ok(R.ramps.every(r=>R.snow(r.s,r.x)>R.terrain(r.s,r.x)+2));
const lines=[];
for(const id of Object.keys(R.gear)){
  const p=R.fresh(id);assert.equal(p.v,0);
  fly(p);assert.equal(p.s,58);
  let high=0,duration=0;
  until(p,p=>p.done,p=>{
    high=Math.max(p.air?.height||0,high);duration=Math.max(p.air?.total||0,duration);return {};
  });
  assert.ok(!p.crash&&p.s>=R.end&&high>20&&p.jumps>=5&&p.maxSpeed*3.6>143);
  lines.push([id,p.jumps,p.time.toFixed(2),Math.round(p.maxSpeed*3.6),Math.round(high),duration.toFixed(2)]);
}
assert.equal(new Set(lines.map(l=>l[2])).size,3);
console.log('Väline, hyppyjä, aika, km/h, korkein ja pisin lento',lines);
const gradient=x=>until(at(276,x),p=>p.s>=315).v*3.6;
assert.ok(gradient(330)-gradient(-310)>46);
console.log('276–315 m länsi ja itä',gradient(-310).toFixed(1),gradient(330).toFixed(1),'km/h');
const routes=[];
for(const steer of [-1,-.54,0,.45,.77,1]){
  const input=p=>({steer:p.balance?.side||steer});
  const r=until(R.fresh(),r=>r.s>=400,input),x=r.x;
  until(r,r=>r.done,input);
  assert.ok(!r.crash&&r.s>=R.end);
  routes.push([steer,Math.round(x),Math.round(r.x),r.jumps]);
}
assert.ok(routes[0][1]< -400&&routes.at(-1)[1]>400&&routes.at(-1)[2]>600);
console.log('Ohjaus, x 400 m kohdalla ja maalissa, hyppyjä',routes);
function turn(steer,id='sled'){
  const r=until(R.fresh(id),r=>r.s>=100),start=r.v;
  frames(r,120,{steer});
  const {track,slip,v,x,yaw}=r;
  frames(r,24);
  const held=r.track,slide=r.slip;
  frames(r,216);
  return {start,v,x,track,slip,held,slide,end:r.track,yaw,finalX:r.x};
}
const tests=[0,.29,.54,.79,.94,1].map(s=>turn(s));
for(let i=1;i<tests.length;i++){
  assert.equal(tests[i].start,tests[0].start);
  assert.ok(tests[i].v<tests[i-1].v&&tests[i].track>tests[i-1].track);
}
const full=tests.at(-1);
assert.ok(tests[0].v-tests[1].v<.1&&tests[4].v-full.v>.25&&full.v>17);
assert.ok(full.slip>.96&&full.slide>.6&&full.yaw-full.track>.65);
assert.ok(full.held>.96*full.track&&full.end>.6*full.track&&full.end<full.track&&full.finalX-full.x>18);
assert.ok(turn(1,'skis').slide<full.slide&&turn(1,'board').slide>full.slide);
console.log('Vauhdit',tests.map(t=>(t.v*3.6).toFixed(1)),'suunta 0 / 0,2 / 2 s',...[full.track,full.held,full.end].map(t=>Math.round(t*deg)));
const skid=until(R.fresh(),p=>p.crash,()=>({steer:.94}));
assert.equal(skid.crash.why,'Kantti tarttui');
function pop(r,s){
  if(s){until(r,r=>r.s>=s);assert.ok(R.tap(r));assert.ok(!R.tap(r))}
  fly(r);const {total,timed}=r.air;
  land(r);
  return {total,timed,peak:r.last.peak};
}
const normal=pop(R.fresh()),early=pop(R.fresh(),33),good=pop(R.fresh(),56);
const hill=pop(at(203,4,16)),jump=pop(at(203,4,16),205);
assert.ok(!normal.timed&&!early.timed&&good.timed&&good.peak-normal.peak>5&&early.peak<1);
assert.ok(jump.timed&&jump.total-hill.total>.6);
console.log('Ponnistus, tavallinen, aikainen, ajoitettu, kumpu ilman ja kanssa',
  ...[normal,early,good,hill,jump].map(h=>[h.total.toFixed(2),h.peak.toFixed(2)]));
const stop=(p,input,n=6)=>frames(p,n,Object.fromEntries(Object.entries(input).map(([key,v])=>[key,-v])));
function attempt(steps,input={roll:1},dir=0,id='sled'){
  const p=fly(R.fresh(id));
  if(steps)stop(frames(p,steps,input),input);
  land(p);
  const side=p.balance?.side||0,initial=p.balance?.angle||0,t=p.time;
  if(!p.crash)until(p,r=>r.crash||r.time>t+1.4,r=>({steer:r.balance?dir*side:0}));
  return {p,side,initial,last:p.last};
}
const yaw={yaw:1};
for(const id of Object.keys(R.gear)){
  const pulse=()=>frames(fly(R.fresh(id)),36,yaw);
  const coast=pulse(),start=coast.air.omega[1],braked=pulse(),hold=pulse();
  frames(coast,24);stop(braked,yaw,24);stop(hold,yaw,24);
  const drift=coast.air.omega[1],rest=braked.air.omega[1];
  assert.ok(start>6.2&&drift>.72*start&&drift<start&&Math.abs(rest)<1e-6);
  assert.ok(coast.air.arc[1]>braked.air.arc[1]+.6);
  frames(coast,36);assert.ok(coast.air.omega[1]>3&&land(coast).crash);
  const angle=R.landingError(braked).angle;
  frames(braked,36);
  assert.ok(angle>1.8&&Math.abs(R.landingError(braked).angle-angle)<.0001);
  stop(hold,yaw,24);assert.ok(hold.air.omega[1]<-5); // jatkuva vastaveto vaihtaa suunnan
  const recover=frames(pulse(),24);
  stop(recover,yaw,81);frames(recover,6,yaw);
  land(recover);
  assert.ok(recover.last.grade===2&&!recover.crash&&recover.last.log.length===0);
  const clean=attempt(0,{},0,id),save=attempt(18,{roll:1},1,id),wrong=attempt(18,{roll:1},-1,id),fail=attempt(60,{roll:1},0,id);
  assert.ok(clean.last.grade===2&&!clean.p.crash&&clean.last.keep===1);
  assert.ok(save.side===-1&&save.initial>.7&&save.last.saved&&!save.p.crash&&!save.p.balance);
  assert.ok(wrong.p.crash&&wrong.p.score===0&&fail.p.crash&&fail.last.degrees>159);
  until(fail.p,p=>p.done);assert.ok(fail.p.crash.t>=1&&fail.p.v<1);
  assert.ok(save.last.after<clean.last.after&&fly(save.p).air.total<fly(clean.p).air.total);
  console.log(id,'0,30 s veto, 0,20 s irti tai vastaan (rad/s)',...[start,drift,rest].map(v=>v.toFixed(2)),
    'asteet puhdas / vastakierto / tasapaino',clean.last.degrees,recover.last.degrees,save.last.degrees,
    'väärin ja ylösalaisin',wrong.p.crash.why,fail.p.crash.why);
}
for(const [key,input] of [['up',{pitch:-1}],['down',{pitch:1}],['spin',{yaw:1}],['roll',{roll:-1}],
  ['diagonal',{roll:1,pitch:1}],['diagonal',{roll:-1,yaw:1,pitch:1}]]){
  const {p,last}=attempt(120,input);
  assert.ok(last.grade===2&&!p.crash);assert.equal(last.log[0].key,key);
  assert.equal(last.value,50+R.moves[key][1]);
}
const split=frames(fly(R.fresh()),36,{roll:1,pitch:1});
frames(split,24,{roll:-1});
assert.ok(Math.abs(split.air.omega[2])<1e-6&&split.air.omega[0]>3);
for(const id of Object.keys(R.gear)){
  // Jätä vastavedon pituudelle pelivaraa. Sama yhden kierroksen ajoitus.
  for(const ticks of [3,8,14,22,26]){
    const r=fly(R.fresh(id));
    stop(frames(r,120,yaw),yaw,ticks);
    land(r);assert.ok(!r.crash&&r.last.grade===2&&r.score===280);
  }
}
const chain=attempt(240,{yaw:1});
assert.deepEqual(chain.last.log.map(m=>m.reward),[230,150]);assert.equal(chain.last.value,430);
const eagle=fly(R.fresh());R.tap(eagle);frames(eagle,31);
assert.ok(eagle.pose>.95);assert.equal(land(eagle).score,200);
assert.ok(attempt(173,{roll:1}).p.crash);
const hit=(peak,skew,time=.06,reduced=false)=>bounce({time,last:{time:0,grade:0,peak,skew}},reduced);
assert.ok(hit(12,.6).shake<hit(4,.6).shake&&hit(12,.6).swing>.08);
assert.equal(hit(12,-.6).swing,-hit(12,.6).swing);
for(const b of [hit(16,.6,.32),hit(16,.6,.06,true)])assert.ok(!b.shake&&!b.swing);
const stress=process.env.STRESS?120:12;
let goals=0;
for(let k=0;k<stress;k++){
  const n=stress===120?k:[0,4,9,23,41,55,61,70,81,86,104,117][k];
  let seed=n*13579+2,t=-1,steer=0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const p=R.fresh(['sled','board','skis'][n%3]);
  until(p,r=>r.done,r=>{
    if(r.time>=t){
      t=r.time+random()**2*11+.23;steer=(random()-.5)*(n<60?1.15:2.1);
      if(!r.air&&random()<.13)R.tap(r);
    }
    return {steer:r.balance&&n%4?r.balance.side*.86:steer};
  });
  if(p.crash)assert.equal(p.score,0);
  else{assert.ok(p.s>=R.end);goals++}
}
assert.ok(goals>=stress*.75);
console.log('Laskuja',stress,'maaliin',goals,'hylättyjä',stress-goals,'OK');
