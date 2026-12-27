'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const parts=Object.fromEntries(Array.from(html.matchAll(/<script id="(.*?)">([\s\S]*?)<\/script>/g),m=>[m[1],m[2]]));
const code=['engine','arcade','football','projects','vault'].map(k=>parts[k]).join('\n');
const {Engine,Projects:P,Arcade,Football,Vault}=vm.runInNewContext(code+'\n;({Engine,Projects,Arcade,Football,Vault})',
  {crypto,atob,btoa,TextDecoder,TextEncoder,AbortController,setTimeout,clearTimeout});
const defaults=P.defaults();
if(process.argv.includes('--defaults')){console.log(JSON.stringify(defaults));process.exit(0)}
const game=(over={},football=false)=>{
  const s={...defaults[Number(football)].settings,...over};
  return Engine.create(s,football?Football(s):Arcade(s))
};
const play=(s,n,input={})=>{for(let i=0;i<n;i++)s.advance(1/60,input)};
const close=(a,b,delta=.00001)=>assert(Math.abs(a-b)<delta,JSON.stringify({a,b}));
const left=(x,y)=>({left:{x0:0,y0:0,x,y,seq:7}});
const tap={action:{long:false}},swipe={action:{long:true,a:-Math.PI/2}};
function physics(){
  const a=game(),b=game({},true);
  play(a,52,left(55,0));play(b,52,left(55,0));
  close(a.P.x,b.P.x);close(a.P.z,3.2);
  assert(a.C.a>-1.2);close(a.C.a,b.C.a);
  play(a,40);const stopped=a.C.a;play(a,80);close(a.C.a,stopped);
  a.align();play(a,60);close(a.C.a,0);
  const c=game({auto:false});play(c,52,left(55,0));close(c.C.a,-Math.PI/2);
  c.align();play(c,55,left(55,0));close(c.C.a,0);close(c.P.z,3.2);
  const south=game();play(south,35,left(0,40));close(south.C.a,-Math.PI/2);
  const small=game();play(small,20,left(12,0));close(small.P.x,0);close(small.P.face,0);
  const slow=game({speed:2}),fast=game({speed:8});
  play(slow,40,{y:-1});play(fast,40,{y:-1});close(3.2-fast.P.z,4*(3.2-slow.P.z));
  const gradual=game({accel:3}),snap=game({accel:30});
  play(gradual,8,{y:-1});play(snap,8,{y:-1});assert(snap.P.z<gradual.P.z-.23);
  const soft=game({response:1,cone:1}),quick=game({response:5,cone:5});
  play(soft,30,{x:1});play(quick,30,{x:1});assert(quick.C.a-soft.C.a>.5);
  const split=game();split.advance(1.7,{x:1});close(split.time,.058);
  const obstacle=game();obstacle.P.x=4;play(obstacle,200,{y:-1});close(obstacle.P.z,-2.255);
  const edge=game();play(edge,300,{x:1});assert(edge.P.x<=9.68);
  console.log('Liike, kiihtyvyys, aikaraja, sama peukalo kahdessa pelissä, kamerat ja törmäykset OK')
}
function mechanics(){
  const a=game();a.advance(.054,tap);assert.equal(a.score,1);assert.equal(a.P.pose.kind,'strike');
  const short=game({reach:1});short.advance(.05,tap);assert.equal(short.score,0);
  const b=game();b.advance(.054,swipe);assert.equal(b.game.shots.length,1);play(b,18);assert.equal(b.score,1);
  const collect=game({pulse:false,strike:false});collect.advance(.04,swipe);assert.equal(collect.game.shots.length,0);
  play(collect,25,{y:-1});assert.equal(collect.score,1);
  const f=game({},true);f.advance(.01,tap);play(f,35);assert.equal(f.game.ball.owner,'mate');
  play(f,68);assert.equal(f.game.ball.owner,'me');f.advance(.01,swipe);play(f,50);assert.equal(f.score,1);
  play(f,95);assert.equal(f.game.ball.owner,'me');
  assert(!f.game.shots&&!a.game.ball);
  const g=game({kick:8},true);g.advance(.01,swipe);play(g,42);assert.equal(g.score,0);
  const blocked=game({goal:2},true);blocked.P.x=2;play(blocked,2);blocked.advance(.01,swipe);play(blocked,40);
  assert.equal(blocked.score,0);assert(blocked.game.ball.vz>0);
  console.log('Lyönti, pulssi, keräily, syöttö, palautus, veto, maali ja kimpoaminen OK')
}
function files(){
  const p=P.fresh('arcade','Pallo 🎯 Å');
  assert(P.same(p,P.parse(JSON.stringify(p))));
  const q=P.copy(p);q.settings.speed=1;assert.notEqual(q.id,p.id);assert.equal(p.settings.speed,4.3);
  for(const bad of [{ver:2},{engine:2},{id:'../test'},{random:true},{name:''},{type:'constructor'},
    {settings:{...p.settings,speed:30}},{settings:{...p.settings,auto:1}},{settings:{...p.settings,extra:'a'}}]){
      assert.throws(()=>P.check({...p,...bad}))
  }
  assert.throws(()=>P.restore('{'));assert.throws(()=>P.restore(JSON.stringify({ver:2,list:[]})));
  assert.equal(P.decide(P.entry(p,'1'),null),'missing');
  assert.equal(P.decide(P.entry(p),P.entry({...p,name:'Ää'},'1')),'conflict');
  console.log('Tunnisteet, kopio, UTF-8 ja versiorajat OK')
}
async function vault(){
  const db=new Map(),repo='Kasibanaani/vault123',dir='/repos/'+repo+'/contents/data/pelipohja';
  const secret=crypto.randomUUID();
  let rev=0,mode='';
  const response=(body,status=200)=>({ok:status===200,status,json:async()=>body});
  async function fixture(uri,options){
    const u=new URL(uri);
    assert.equal(u.origin,'https://api.github.com');
    assert.equal(options.headers.Authorization,'Bearer '+secret);
    assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');
    if(u.pathname==='/repos/'+repo)return response({full_name:repo,default_branch:'main',private:mode!=='public'});
    assert(u.pathname.startsWith(dir));
    if(u.pathname===dir)return db.size?response([...db.values()]):response({},404);
    const name=u.pathname.split('/').pop(),file=db.get(name);
    if(options.method==='GET')return file?response(file):response({},404);
    const data=JSON.parse(options.body);assert(!JSON.stringify(data).includes(secret));
    assert(!atob(data.content).includes(secret));assert.equal(data.branch,'main');
    if(data.sha!==file?.sha||mode==='race')return response({},409);
    if(mode==='denied')return response({},403);
    const next={name,type:'file',content:data.content,encoding:'base64',sha:String(++rev)};
    db.set(name,next);
    if(mode==='lost')throw Error('offline');
    return response({content:next})
  }
  const a=defaults.map(p=>P.entry(p)),b=defaults.map(p=>P.entry(p));
  const sync=list=>Vault.sync(secret,list.slice(),(id,value)=>{
    const i=list.findIndex(e=>e.project.id===id);list[i<0?list.length:i]=value
  },()=>{},fixture);
  mode='public';await assert.rejects(sync(a),/yksityinen/);assert.equal(db.size,0);
  mode='';assert.equal((await sync(a)).sent,2);assert.equal((await sync(b)).sent,0);assert.equal(rev,2);
  const fresh=P.fresh('arcade','Räntä ⚽');a.push(P.entry(fresh));await sync(a);await sync(b);
  assert.equal(b.length,3);assert.equal(b[2].project.name,fresh.name);
  a[2].project={...fresh,name:'A'};b[2].project={...fresh,name:'B'};
  await sync(a);const r=await sync(b);
  assert.equal(r.conflicts.length,1);assert.equal(r.conflicts[0].remote.project.name,'A');
  assert.equal((await sync(b)).conflicts.length,1);assert.equal(db.size,3);assert.equal(b.length,3);
  P.keepBoth(b,fresh.id,r.conflicts[0].remote);await sync(b);await sync(a);await sync(b);
  assert.equal(a.length,4);assert.equal(b.length,4);assert.equal(db.size,4);
  assert.equal(a[3].project.name,'B · kopio');assert.equal(a[2].project.name,'A');
  a[0].project={...a[0].project,name:'Uusi'};
  mode='race';await assert.rejects(sync(a),/muuttui/);assert(P.dirty(a[0]));
  mode='denied';await assert.rejects(sync(a),/403/);
  mode='lost';await assert.rejects(sync(a),/katkesi/);
  const count=rev;mode='';await sync(a);assert.equal(count,rev);assert(!P.dirty(a[0]));
  const name=fresh.id+'.json';
  db.set(name,{...db.get(name),content:btoa('{"ver":500}')});
  await assert.rejects(sync(b),/muoto/);assert.equal(count,rev);
  assert(!JSON.stringify(a).includes(secret));
  console.log('Holvi (eristetty): 2 laitetta, samanaikaiset muokkaukset, eksplisiittinen kopio, 403/409, katkennut kuittaus ja vieras versio OK')
}
physics();mechanics();files();vault().catch(e=>{console.error(e);process.exitCode=1});
