'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function script(id){return html.split('<script id="'+id+'">')[1].split('</script>')[0]}
const {Snow:E,Animation,viewAt}=Function(script('engine')+script('animation')+script('gfx')+
  '\nreturn {Snow,Animation,viewAt}')();
const dt=1/60;
function frames(g,n){
  for(let i=0;i<n;i++)E.tick(g,dt);
}
function near(a,b,t=.00001){assert(Math.abs(a-b)<t,a+' ≠ '+b)}
function still(){
  const g=E.game(123);
  for(const p of g.players.slice(1)){p.wait=Infinity;p.think=Infinity;p.way={x:p.x,z:p.z}}
  return g;
}

// Kallistuksen korjaus ja kameran mukana kiertyvä peukalo.
for(const a of [-2,-.2,0,.4,1.8]){
  const v=viewAt(1,2,a,.91,32,390,844,490);
  for(const h of [-2.7,-1,0,1.56,2.4]){
    const [x,y]=v.point(1+Math.sin(h),0,2-Math.cos(h));
    near(E.wrap(v.angle(x-195,y-490)-h),0);
  }
}
{
  const g=still(),p=g.players[0];
  E.pushStick(g,.25,0);frames(g,20);near(p.x,0);near(p.dir,Math.PI/2);
  E.pushStick(g,.75,0);frames(g,48);
  assert(g.cam.a>.25);assert(p.x>2.9);near(p.z,3.55);
  E.releaseStick(g);frames(g,45);const x=p.x;frames(g,20);near(p.x,x);
  E.align(g);frames(g,60);near(g.cam.a,Math.PI/2);
  g.cam.auto=false;E.pushStick(g,1,0);frames(g,38);near(g.cam.a,Math.PI/2);
}
{
  const g=still(),p=g.players[0];
  p.x=2.7;p.z=3.55;E.pushStick(g,0,-1);frames(g,90);
  assert(p.z>1.62);assert(!E.clear(p,{x:2.7,z:-3}));
  E.releaseStick(g);E.request(g,0);frames(g,30);
  assert.equal(g.score[0],0);assert(g.events.some(e=>e.kind==='poof'));
}
{
  const g=still(),p=g.players[0];
  const a=E.aimAt(g,p.dir,true);
  E.request(g,a);frames(g,3);
  assert(p.wind>0);assert(Animation.pose(p,g.t).prepare>0);assert.equal(g.balls.length,0);
  frames(g,4);assert.equal(g.balls.length,1);assert(Animation.pose(p,g.t).pass>0);
  E.request(g,a);frames(g,27);assert.equal(g.score[0],1);assert.equal(p.hits,1);
  assert.equal(g.events.filter(e=>e.kind==='throw').length,1);
  const q=g.players[2];assert(q.coat>0);
  g.balls.push({by:0,team:0,x:q.x,z:q.z,y:1,vx:0,vz:0,age:0,duration:1});
  frames(g,1);assert.equal(g.score[0],1);
  frames(g,90);assert.equal(q.coat,0);
  g.score[0]=6;E.request(g,a);frames(g,35);
  assert.equal(g.score[0],7);assert.equal(g.over,true);
  const stop=g.t;frames(g,100);near(g.t,stop);
}
{
  const g=still();frames(g,3601);
  assert(g.over);assert.equal(g.left,0);assert.deepEqual(g.score,[0,0]);
}
let longest=0;
for(let seed=1;seed<=36;seed++){
  const g=E.game(seed),rnd=E.random(101+seed);
  for(let i=0;i<3602&&!g.over;i++){
    if(i%65===0){
      E.releaseStick(g);E.pushStick(g,rnd()*2-1,rnd()*2-1);
      E.request(g,E.aimAt(g,g.players[0].dir,true));
    }
    E.tick(g,dt);
    for(const p of g.players){
      assert(Number.isFinite(p.a));assert(Math.abs(p.x)<E.court.x&&Math.abs(p.z)<E.court.z);
      assert(!E.walls.some(w=>E.inside(p,w,.36)));
    }
    g.events.length=0;
  }
  assert(g.over);
  assert(Math.max(...g.score)<=E.goal);
  for(let i=0;i<2;i++)assert.equal(g.score[i],g.players[2*i].hits+g.players[2*i+1].hits);
  longest=Math.max(longest,g.t);
}
console.log('OK · Ohjaus, kamera, vallit, animaatiot, heitot, pisteet, aikaraja ja 36 kierrosta. Pisin '+longest.toFixed(1)+' s.');
