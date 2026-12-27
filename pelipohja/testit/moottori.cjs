'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const parts=Object.fromEntries(Array.from(html.matchAll(/<script id="(.*?)">([\s\S]*?)<\/script>/g),m=>[m[1],m[2]]));
const code=['engine','arcade','football','trio','arena','projects','vault'].map(k=>parts[k]).join('\n');
const {Engine,Projects:P,Arcade,Football,Trio,Arena,Vault}=vm.runInNewContext(code+'\n;({Engine,Projects,Arcade,Football,Trio,Arena,Vault})',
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
function matches(){
  const create=(type,extra={})=>{
    const cfg={...defaults.find(p=>p.type===type).settings,...extra};
    return Engine.create(cfg,(type==='trio'?Trio:Arena)(cfg))
  };
  const t=create('trio'),g=t.game,first=t.P;
  assert.equal(g.players.length,6);assert.equal(g.holder,first);assert.equal(g.players.filter(p=>p.team===1).length,3);
  const positions=g.players.map(p=>({x:p.x,z:p.z}));
  t.advance(1/60,tap);const receiver=g.receiver;
  assert(receiver&&receiver!==first&&receiver.team===0);
  let transfers=0;
  for(let i=1;i<5700&&!t.finished;i++){
    const prev=t.P,cam={x:t.C.x,z:t.C.z};
    t.advance(1/60);
    if(g.holder?.team===0)assert.equal(t.P,g.holder);
    assert.equal(t.P.team,0);
    if(t.P!==prev){
      if(!transfers){assert.equal(t.P,receiver);assert(Engine.distance(cam,t.C)<.65)}
      transfers++
    }
    if(i===60)for(let j=1;j<6;j++)assert(Engine.distance(g.players[j],positions[j])>.1)
  }
  assert(transfers>1&&g.stats.received[0]&&g.stats.received[1]&&g.stats.passes[1]>1);
  assert(g.stats.steals.every(n=>n>0)&&g.stats.shots[1]>=3);
  assert.equal(g.goals[1],3);assert.equal(t.finished,'Tappio');
  const end=t.time;play(t,30,left(40,0));close(t.time,end);
  const win=create('trio');win.advance(1/60,tap);
  for(let i=1;i<5700&&!win.finished;i++){
    const shot={action:{long:true,a:Engine.angle(win.game.ball,{x:0,z:-9})}};
    win.advance(1/60,win.game.holder===win.P&&i%75===0?shot:{})
  }
  assert.equal(win.finished,'Voitto!');assert.equal(win.score,3);
  const soft=create('trio',{level:1,kick:8}),hard=create('trio',{level:3,kick:24});
  for(const s of [soft,hard])s.advance(1/60,swipe);
  close(hard.game.ball.vz,soft.game.ball.vz*3);
  assert(hard.game.players[3].speed>soft.game.players[3].speed);
  const a=create('arena'),b=a.game.bots,origin=b.map(p=>({x:p.x,z:p.z}));
  play(a,50);assert.equal(a.P.energy,7);assert.equal(a.game.stats.sent,0);
  a.advance(1/60,tap);play(a,170);
  assert(b.every((p,i)=>Engine.distance(p,origin[i])>.4));assert(b.some(p=>p.energy<4));
  play(a,4500);assert.equal(a.finished,'Energia loppui');assert.equal(a.game.stats.received,7);
  assert(a.game.stats.botShots.every(n=>n>0));
  const clear=create('arena');
  for(let i=0;i<4500&&!clear.finished;i++)clear.advance(1/60,i%18===0?tap:{});
  assert.equal(clear.score,3);assert.equal(clear.finished,'Voitto!');
  const easy=create('arena',{level:1,pulseSpeed:6,energy:12}),fast=create('arena',{level:3,pulseSpeed:21,energy:12});
  for(const s of [easy,fast]){
    s.advance(1/60,swipe);assert.equal(s.game.shots[0].speed,s.cfg.pulseSpeed);assert.equal(s.P.energy,12);play(s,270)
  }
  assert(fast.game.stats.botShots.reduce((a,b)=>a+b)>easy.game.stats.botShots.reduce((a,b)=>a+b));
  console.log('Kolmikko – syöttö, ohjaus, kamera, riistot, vastustajan peli, maalit ja ottelutulos OK');
  console.log('Areena – kaikki kolme liikkuvat ja pulssittavat, osumat, voitto, häviö ja säädöt OK')
}
// Default files from Pelipohja 1.0 (6fad7a5), before the two new project types existed.
const legacy=[{"app":"pelipohja","ver":1,"engine":1,"id":"malli-koealue","name":"Koealue","type":"arcade","settings":{"speed":4.3,"accel":14,"auto":true,"theme":"lake","pitch":62,"zoom":14,"response":3,"cone":3,"avatar":"beanie","color":"sun","light":"auto","pulse":true,"strike":true,"pulseSpeed":13,"reach":1.8,"targets":6}},{"app":"pelipohja","ver":1,"engine":1,"id":"malli-pihafutis","name":"Pihafutis","type":"football","settings":{"speed":4.3,"accel":14,"auto":true,"theme":"lake","pitch":62,"zoom":14,"response":3,"cone":3,"avatar":"cap","color":"coral","light":"auto","kick":17,"goal":3.5}}];
function upgrade(){
  const list=legacy.map((p,i)=>P.entry(P.parse(JSON.stringify(p)),'base'+i));
  list[1].project={...list[1].project,name:'Oma kenttä'};
  const old={ver:1,active:list[1].project.id,theme:'rose',mode:'dark',list};
  const one=P.restore(JSON.stringify(old)),two=P.restore(JSON.stringify(one));
  assert.equal(one.active,old.active);assert.equal(one.list.length,4);assert(P.dirty(one.list[1]));
  assert.equal(JSON.stringify(one.list.slice(0,2)),JSON.stringify(list));
  assert.equal(JSON.stringify(one),JSON.stringify(two));
  assert.equal(JSON.stringify(legacy),JSON.stringify(defaults.slice(0,2)));
  for(const p of defaults.slice(2)){
    assert(P.same(p,P.parse(JSON.stringify(p))));
    assert.throws(()=>P.check({...p,settings:{...p.settings,level:1.5}}))
  }
  console.log('1.0 → 1.1 – vanhat JSONit, muokkaus, aktiivinen projekti, SHA ja uusinta-avaus OK')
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
    if(u.pathname===dir||u.pathname===dir+'/ottelut'){
      const files=[...db.values()].filter(f=>f.folder===u.pathname);
      if(u.pathname===dir&&db.size>files.length)files.push({type:'dir',name:'ottelut'});
      return files.length?response(files):response({},404)
    }
    const name=u.pathname.split('/').pop(),file=db.get(name);
    const folder=u.pathname.slice(0,u.pathname.lastIndexOf('/'));
    if(file)assert.equal(file.folder,folder);
    if(mode==='missing'&&name==='malli-pihafutis.json')return response({},404);
    if(options.method==='GET')return file?response(file):response({},404);
    const data=JSON.parse(options.body);assert(!JSON.stringify(data).includes(secret));
    assert(!atob(data.content).includes(secret));assert.equal(data.branch,'main');
    if(data.sha!==file?.sha||mode==='race')return response({},409);
    if(mode==='denied')return response({},403);
    const next={name,folder,type:'file',content:data.content,encoding:'base64',sha:String(++rev)};
    db.set(name,next);
    if(mode==='lost')throw Error('offline');
    return response({content:next})
  }
  const a=legacy.map(p=>P.entry(p)),b=legacy.map(p=>P.entry(p));
  const sync=list=>Vault.sync(secret,list.slice(),(id,value)=>{
    const i=list.findIndex(e=>e.project.id===id);list[i<0?list.length:i]=value
  },()=>{},fixture);
  mode='public';await assert.rejects(sync(a),/yksityinen/);assert.equal(db.size,0);
  mode='';assert.equal((await sync(a)).sent,2);assert.equal((await sync(b)).sent,0);assert.equal(rev,2);
  const original=a[0].project;
  a[0].project={...original,name:'Lähettämätön'};
  mode='missing';await assert.rejects(sync(a),/Tiedostolista muuttui/);
  assert.equal(rev,2);assert.equal(a[0].project.name,'Lähettämätön');assert(P.dirty(a[0]));
  assert.equal(a[1].project.id,legacy[1].id);
  mode='';assert.equal((await sync(a)).sent,1);await sync(b);
  assert.equal(b[0].project.name,'Lähettämätön');assert.equal(db.size,2);
  assert.equal(JSON.stringify(a.map(e=>e.project.id)),JSON.stringify(legacy.map(p=>p.id)));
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
  assert.equal((await sync(b)).received,1);assert.equal(b[0].project.name,'Uusi');
  const upgraded=P.restore(JSON.stringify({ver:1,active:a[0].project.id,list:a})).list;
  assert.equal((await sync(upgraded)).sent,2);assert.equal(db.size,6);
  assert.equal((await sync(b)).received,2);assert.equal((await sync(b)).sent,0);
  assert.equal(b.length,6);assert.equal(new Set(b.map(e=>e.project.id)).size,6);
  for(const p of defaults.slice(2))assert.equal(db.get(p.id+'.json').folder,dir+'/ottelut');
  const before=rev;
  const name=fresh.id+'.json';
  db.set(name,{...db.get(name),content:btoa('{"ver":500}')});
  await assert.rejects(sync(b),/muoto/);assert.equal(before,rev);
  assert(!JSON.stringify(a).includes(secret));
  console.log('Holvi (eristetty): 2 laitetta, samanaikaiset muokkaukset, eksplisiittinen kopio, 403/404/409, erillinen ottelukansio, katkennut kuittaus ja vieras versio OK')
}
physics();mechanics();matches();upgrade();files();vault().catch(e=>{console.error(e);process.exitCode=1});
