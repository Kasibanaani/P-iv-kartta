'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(require('node:path').join(__dirname, '../index.html'), 'utf8');
const parts = [...html.matchAll(/<script id="([^"]+)">([\s\S]*?)<\/script>/g)];
for (const [,name,source] of parts) new vm.Script(source, {filename:name});
const logic = parts.filter(([,name]) => ['engine','arena','animation'].includes(name));
const {Hockey:H,Animation:A} = vm.runInNewContext(logic.map(([,,src])=>src).join('\n')+'\n;({Hockey,Animation})');
const still = {x:0,z:0}, forward = {x:1,z:0};
const fresh = () => H.create(()=>.5);
const ticks = (g,n,input=still) => {for(let i=0;i<n;i++) H.step(g,input)};
const close = (x,y) => assert(Math.abs(x-y)<1e-6,`${x} ≠ ${y}`);

{
  const g=fresh(),p=g.players[0];
  assert.equal(g.players.length,6);
  assert.equal(g.keepers.length,2);
  assert.equal(g.owner,p);
  ticks(g,24,forward);
  const old=p.x,v=p.vx;
  ticks(g,8);
  assert(p.x>old&&p.vx>0&&p.vx<v,'Irtipäästö säilyttää liu’un');
  ticks(g,8,{x:0,z:1});
  assert(p.vx>0&&p.vz>0,'Kaarre säilyttää osan vanhasta nopeudesta');
  ticks(g,26,{x:-1,z:0});
  assert(p.vx<0,'Vastaliike jarruttaa ja kääntää');
  const corner={x:H.X,z:H.Z,vx:3,vz:3};
  H.boards(corner,.2,.79);
  assert(corner.vx<0&&corner.vz<0&&corner.x<H.X&&corner.z<H.Z);
}
{
  const g=fresh();
  ticks(g,25,forward);
  H.action(g,'tap',forward);
  const id=g.target.id;
  assert.equal(g.puck.flight,'pass');
  assert.equal(g.selected,id);
  assert.equal(g.owner,null);
  ticks(g,50,forward);
  assert.equal(g.owner?.id,id,'Liikkuva syötön vastaanottaja saa kiekon');
  H.action(g,'shot',{...forward,aim:-1});
  assert.equal(g.puck.flight,'shot');
  assert(H.speed(g.puck)>23);
  assert.equal(A.pose(g.players[id],g,false).state,'shot');
  assert.equal(A.pose(g.players[id],g,true).state,'shot');
}
{
  const g=fresh();
  H.faceoff(g,1);
  H.action(g,'tap',still);
  assert.notEqual(g.selected,0);
  assert.equal(g.players[g.selected].team,0);
  const p=g.players[g.selected];
  p.x=g.puck.x-1.42;p.z=g.puck.z;g.owner.protection=0;
  H.action(g,'shot',still);
  assert.equal(A.pose(p,g,false).state,'poke');
  H.step(g,still);
  assert.equal(g.owner,p,'Mailariisto vaihtaa kiekollista');
}
{
  const g=fresh(),q=g.keepers[1];
  g.owner=null;
  Object.assign(g.puck,{x:q.x-1.17,z:0,vx:19,vz:0,flight:'shot',age:0});
  ticks(g,5);
  assert(g.events.includes('save')&&g.puck.vx<0);
  assert.equal(A.pose(q,g,true).state,'save');
  Object.assign(g.puck,{x:H.NET+H.DEPTH+.2,z:.01,vx:-14,vz:0});
  ticks(g,3);
  assert.equal(g.score[0],0,'Maaliin ei pääse takaseinästä');
  assert(g.puck.vx>0);
}
for (const team of [0,1]){
  const g=fresh(),d=H.dir(team);
  g.owner=null;
  // Hidas laukaus viimeisten senttien läpi. Maaliverkon etupuoli on auki.
  Object.assign(g.puck,{x:(H.NET-.21)*d,z:1.55,vx:6*d,vz:0,team,flight:'shot'});
  ticks(g,7);
  assert.equal(g.phase,'goal');assert.equal(g.score[team],1);
  const atGoal=g.time;
  ticks(g,140);close(g.time,atGoal);
  assert.equal(A.pose(g.players[3*team],g,true).state,'cheer');
  ticks(g,60);assert.equal(g.owner.team,1-team);
  assert.equal(g.score[team],1);
}
{
  let seed=123, goals=0, passes=0, blocks=0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let n=0;n<6;n++){
    const g=H.create(rand);
    let elapsed=0;
    for(let i=0;i<18000&&g.phase!=='over';i++){
      const p=g.players[g.selected],k=g.puck,attacking=p===g.owner;
      const input=n<2?still:attacking?forward:{x:k.x-p.x,z:k.z-p.z};
      if(n>=2&&i%60===0&&attacking&&p.x>8)H.action(g,'shot',input);
      if(g.phase==='play')elapsed++;
      H.step(g,input);
      assert(g.players.every(p=>Number.isFinite(p.x+p.z)&&Math.abs(p.x)<H.X&&Math.abs(p.z)<H.Z));
      assert(Number.isFinite(k.x+k.z)&&Math.abs(k.x)<H.X&&Math.abs(k.z)<H.Z);
      if(g.owner?.team===0)assert.equal(g.owner.id,g.selected);
      if(!g.owner&&g.phase==='play')assert(k.age<8,'Irtokiekko jäi tavoittamattomiin');
    }
    assert.equal(g.phase,'over');close(elapsed*H.STEP,H.TIME);close(g.time,0);
    const t=g.t;H.action(g,'tap',still);ticks(g,5);close(g.t,t);
    goals+=g.score[1];passes+=g.events.filter(e=>e==='pass').length;
    blocks+=g.events.filter(e=>e==='save'||e==='block').length;
  }
  assert(goals>0&&passes>0&&blocks>0,'Vastustaja syöttää ja tekee maaleja, pelaajat torjuvat');
}
console.log('Lätkä • fysiikka, eleet, syötöt, vaihto, maalit, torjunnat, animaatiot ja kuusi ottelua OK');
