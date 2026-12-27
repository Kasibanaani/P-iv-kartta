'use strict';
// node testit/selain.cjs chromium|webkit [Pages URL]. Only a local fixture handles API calls.
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const kit=process.argv[2]||'chromium',pw=require('playwright');
let offline=false;
const server=http.createServer((req,res)=>{
  if(offline){req.socket.destroy();return}
  const file=path.basename(req.url.split('?')[0])||'index.html';
  const type={'index.html':'text/html; charset=utf-8','sw.js':'text/javascript','icon.svg':'image/svg+xml','manifest.webmanifest':'application/manifest+json'}[file];
  if(typeof type!=='string'){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',type);res.end(fs.readFileSync(path.join(__dirname,'..',file)))
});
let base,browser,errors=[];
const read=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('pelipohja.v1')));
const selected=async page=>{const d=await read(page);return d.list.find(e=>e.project.id===d.active).project};
async function setup(width,height,touch=true,sw='allow'){
  const ctx=await browser.newContext({hasTouch:touch,isMobile:touch,viewport:{width,height},serviceWorkers:sw,acceptDownloads:true});
  const p=await ctx.newPage();p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(base,{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#list button');return p
}
async function fit(p,sel){
  const issues=await p.evaluate(sel=>{
    const report=[];
    if(document.documentElement.scrollWidth>innerWidth+1)report.push('page overflow');
    for(const n of document.querySelectorAll(sel)){
      if(!n.getClientRects().length)continue;
      const r=n.getBoundingClientRect();
      if(r.left<-.5||r.right>innerWidth+.5||r.height<43.8||r.width<43.8)report.push(n.id+': '+JSON.stringify(r));
      if(n.closest('#hud')&&(!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||r.bottom>innerHeight))report.push('blocked '+n.id)
    }
    return report
  },sel);
  assert.deepEqual(issues,[])
}
const value=(p,key,v)=>p.locator('#'+key).evaluate((r,v)=>{
  r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))
},v);
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
const tap=(p,name)=>btn(p,name).tap();
async function observe(p){
  // Read motion from the engine started by the page. No test hooks in the deployed app.
  await p.evaluate(()=>{
    const create=Engine.create;
    Engine.create=(s,m)=>{
      const state=create(s,m),step=state.advance;
      state.advance=(...args)=>{window.observed=state;step(...args)};
      return state
    }
  })
}
async function pointer(p,type,id,x,y){
  await p.evaluate(([type,id,x,y])=>{
    document.querySelector('#world').dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:id,clientX:x,clientY:y}))
  },[type,id,x,y])
}
async function phones(){
  const p=await setup(844,390);
  await observe(p);
  assert.equal((await read(p)).list.length,4);
  await p.tap('#play');await p.touchscreen.tap(695,205);
  await p.waitForFunction(()=>window.observed?.score===1);
  await p.tap('#map');await p.waitForSelector('#chart');
  const t=await p.evaluate(()=>observed.time);await p.waitForTimeout(140);assert.equal(await p.evaluate(()=>observed.time),t);
  await p.touchscreen.tap(22,180);assert(!await p.locator('#panel').isVisible());
  if(kit==='chromium'){
    const cdp=await p.context().newCDPSession(p);
    const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],i)=>({x,y,id:i+1}))});
    await send('touchStart',[[132,245]]);
    await send('touchMove',[[191,245]]);
    await send('touchStart',[[191,245],[650,236]]);
    await send('touchMove',[[191,245],[650,161]]);
    await p.waitForFunction(()=>observed.aim!=null&&observed.P.x>.4);
    await p.waitForFunction(()=>observed.P.pose===null);
    await send('touchEnd',[]);
    await p.waitForFunction(()=>observed.game.shots.length>0||observed.P.pose?.kind==='pulse');
    console.log(kit,'kaksi samanaikaista kosketusta OK')
  }
  await pointer(p,'pointerdown',31,120,240);await pointer(p,'pointermove',31,179,240);
  await p.waitForFunction(()=>observed.C.a>-1.2&&observed.P.x>1);
  await pointer(p,'pointerup',31,179,240);await p.waitForFunction(()=>observed.G.k===0);
  await p.touchscreen.tap(135,180);
  await p.waitForFunction(()=>Math.abs(Engine.wrap(observed.C.a-observed.P.face))<.035);
  await p.tap('#cam');assert.equal(await p.innerText('#mode'),'M');
  assert.equal((await selected(p)).settings.auto,false);
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[932,430]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(90);
    await fit(p,'#hud button');await p.tap('#adjust');await fit(p,'dialog button');
    await tap(p,'Kamera');assert(!await p.locator('#response').count());
    await p.tap('#close');await p.tap('#back');
    await fit(p,'#home button');
    await p.tap('#play')
  }
  await p.tap('#back');await p.locator('#list button').nth(1).tap();await p.tap('#play');
  await p.waitForFunction(()=>!!observed.game.ball);await p.touchscreen.tap(738,224);
  await p.waitForFunction(()=>observed.game.ball.owner==='mate');
  await p.waitForFunction(()=>observed.game.ball.owner==='me');
  await pointer(p,'pointerdown',51,757,260);await pointer(p,'pointermove',51,757,186);await pointer(p,'pointerup',51,757,186);
  await p.waitForFunction(()=>window.observed?.score===1);
  assert.match(await p.innerText('#score'),/Maalit 1.*Syötöt 1/);
  console.log(kit,'5 puhelinkokoa, suunnan oikaisu, kartta, lyönti, syöttö, palautus ja veto OK');
  await p.context().close()
}
async function projects(){
  const p=await setup(390,844);await observe(p);
  await p.tap('#new');await p.fill('#name','Säde & Kuu');await tap(p,'Luo projekti');
  const id=(await selected(p)).id;
  await p.tap('#more');await tap(p,'Nimeä uudelleen');await p.fill('#name','Koe Ä');await tap(p,'Tallenna');
  await p.tap('#settings');await p.selectOption('#avatar','bot');await p.selectOption('#color','lime');
  await value(p,'speed',2);await value(p,'accel',25);
  await tap(p,'Kamera');await value(p,'pitch',75);await value(p,'zoom',18);
  await value(p,'response',5);await value(p,'cone',4);
  await tap(p,'Toiminnot');await value(p,'targets',4);await p.tap('#pulse');await p.tap('#strike');
  await tap(p,'Ilme');await p.selectOption('#light','dark');await p.selectOption('#themePick','plum');
  await p.locator('#foot .primary').tap();
  const measure=async()=>{
    await p.waitForFunction(()=>!!window.observed);
    await p.keyboard.down('KeyW');
    await p.waitForFunction(()=>observed.G.k>.99);
    const [z0,t0]=await p.evaluate(()=>[observed.P.z,observed.time]);
    await p.waitForFunction(t=>observed.time>=t+.27,t0);
    const [z1,t1]=await p.evaluate(()=>[observed.P.z,observed.time]);
    await p.keyboard.up('KeyW');return (z0-z1)/(t1-t0)
  };
  const slow=await measure();assert(Math.abs(slow-2)<.07);
  await p.tap('#adjust');await value(p,'speed',7);await p.tap('#close');
  const fast=await measure();assert(Math.abs(fast-7)<.12);
  await p.waitForFunction(()=>observed.score>=1);
  assert(await p.evaluate(()=>observed.cfg.avatar==='bot'&&observed.cfg.color==='lime'&&observed.game.targets.length===4));
  console.log(kit,'nopeus pelissä',slow.toFixed(2),fast.toFixed(2),'m/s');
  await p.tap('#back');assert.equal((await selected(p)).id,id);
  await p.tap('#more');await tap(p,'Tee kopio');await p.fill('#name','Kopio');await tap(p,'Kopioi');
  assert.notEqual((await selected(p)).id,id);
  await p.tap('#settings');await value(p,'speed',3);await tap(p,'Valmis');
  await p.reload();await p.waitForSelector('#list button');
  const d=await read(p);
  assert.equal(d.list.length,6);assert.equal(d.list[0].project.settings.speed,4.3);
  assert.equal(d.list[4].project.settings.speed,7);assert.equal(d.list[5].project.settings.speed,3);
  assert.equal(d.list[4].project.settings.pulse,false);assert.equal(d.list[4].project.settings.pitch,75);
  await p.tap('#more');await tap(p,'Vie JSON');
  const exportText=await p.locator('textarea').inputValue();
  const [download]=await Promise.all([p.waitForEvent('download'),tap(p,'Lataa')]);
  const buffer=fs.readFileSync(await download.path());
  assert.deepEqual(JSON.parse(buffer),JSON.parse(exportText));
  assert.equal(JSON.parse(buffer).name,'Kopio');
  await p.tap('#close');await p.tap('#import');
  await p.locator('input[type=file]').setInputFiles({name:'x.json',mimeType:'application/json',buffer});
  await p.waitForSelector('#panel',{state:'hidden'});assert.equal((await read(p)).list.length,6);
  await p.tap('#import');await p.fill('textarea','{"ver":500}');await tap(p,'Tuo teksti');
  assert((await p.innerText('#err')).length>0);
  await p.fill('textarea',JSON.stringify({...JSON.parse(exportText),name:'Toinen'}));await tap(p,'Tuo teksti');await tap(p,'Tuo kopiona');
  assert.equal((await read(p)).list.length,7);
  const target=await setup(320,568);
  await target.tap('#import');await target.locator('input[type=file]').setInputFiles({name:'x.json',mimeType:'application/json',buffer});
  await target.waitForSelector('#panel',{state:'hidden'});
  assert.deepEqual(await selected(target),JSON.parse(exportText));
  await target.context().close();
  await p.evaluate(async()=>{await navigator.serviceWorker.ready});
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  if(kit==='webkit'&&!process.argv[3])offline=true;
  else if(kit==='webkit')await p.evaluate(async()=>{
    if(!(await caches.match(new URL('./index.html',location.href))))throw Error('Ei offline-kuorta')
  });
  else await p.context().setOffline(true);
  try{await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('#list button')}finally{offline=false}
  assert.equal((await read(p)).list.length,7);
  await p.tap('#play');await p.tap('#adjust');await value(p,'accel',11);await p.tap('#close');
  assert.equal((await selected(p)).settings.accel,11);
  await p.tap('#back');await observe(p);
  for(const i of [2,3]){
    await p.locator('#list button').nth(i).tap();await p.tap('#play');await p.touchscreen.tap(282,459);
    await p.waitForFunction(i=>i===2?window.observed?.game.stats.received[0]===1:window.observed?.game.stats.sent===1,i);
    await p.tap('#back')
  }
  console.log(kit,'luo, nimeä, kopioi, säädä, vie, tuo tiedosto/teksti, versiorajat ja',kit==='webkit'&&process.argv[3]?'välimuisti OK':'offline-uudelleenavaus OK');
  await p.context().close()
}
async function desktop(){
  const p=await setup(1440,900,false);await observe(p);
  for(const [width,height] of [[1440,900],[1280,720]]){
    await p.setViewportSize({width,height});await fit(p,'#home button');
    await p.click('#play');await fit(p,'#hud button');
    await p.keyboard.press('Escape');await p.waitForSelector('#panel');await p.click('#close');await p.click('#back')
  }
  await p.click('#play');await p.mouse.move(812,510);await p.mouse.down();await p.mouse.move(812,416,{steps:5});await p.mouse.up();
  await p.waitForFunction(()=>window.observed?.score===1);
  await p.keyboard.press('m');await p.waitForSelector('#chart');await p.keyboard.press('Escape');
  await p.waitForSelector('#panel',{state:'hidden'});
  await p.click('#back');await p.click('#theme');await p.selectOption('#light','dark');await p.click('#close');
  assert.equal((await read(p)).mode,'dark');await p.context().close();
  console.log(kit,'1440 ja 1280, hiiri, näppäimistö, pulssiosuma ja tumma ilme OK')
}
async function matches(){
  const p=await setup(844,390);
  // Open the same storage shape a 1.0 client left behind with an unsent local change.
  const old=await read(p);
  old.list.length=2;old.active=old.list[1].project.id;old.list[1].project.name='Vanha piha';
  await p.evaluate(d=>localStorage.setItem('pelipohja.v1',JSON.stringify(d)),old);
  await p.reload();await p.waitForSelector('#list button');
  const upgraded=await read(p);assert.equal(upgraded.active,old.active);
  assert.deepEqual(upgraded.list.slice(0,2),old.list);assert.equal(upgraded.list.length,4);
  await observe(p);
  const choose=async i=>p.locator('#list button').nth(i).tap();
  const finish=async()=>{
    // Run the remaining clock on the next frame without modifying the match state.
    await p.evaluate(()=>{
      const s=observed,step=s.advance;
      s.advance=()=>{s.advance=step;for(let i=0;i<5700&&!s.finished;i++)step(1/60,{})}
    });
    await p.waitForSelector('#retry');assert((await p.innerText('#result')).length>0);
    await p.tap('#retry');await p.waitForFunction(()=>!observed.finished&&observed.time<1.5&&observed.score===0)
  };
  await choose(2);await p.tap('#play');await fit(p,'#hud button');
  await p.waitForFunction(()=>window.observed?.game.players?.length===6);
  assert(await p.evaluate(()=>observed.P===observed.game.holder&&observed.P.number===0));
  await p.touchscreen.tap(680,225);
  await p.waitForFunction(()=>observed.game.stats.received[0]===1&&observed.game.holder===observed.P&&observed.P.number!==0);
  await p.waitForFunction(()=>observed.game.timeLeft<88.96);
  const [x,y]=await p.evaluate(()=>{
    const s=observed,a=Engine.angle(s.game.ball,{x:0,z:-9})-s.C.a;
    return [680+Math.sin(a)*92,230-Math.cos(a)*Math.sin(s.cfg.pitch*Math.PI/180)*92]
  });
  await pointer(p,'pointerdown',43,680,230);await pointer(p,'pointermove',43,x,y);await pointer(p,'pointerup',43,x,y);
  await p.waitForFunction(()=>observed.game.goals[0]===1);
  await p.waitForFunction(()=>observed.game.holder?.team===1);await finish();
  await p.tap('#adjust');await tap(p,'Futis');
  await value(p,'level',1);await value(p,'kick',22);await value(p,'goal',4.5);await p.tap('#close');
  await p.waitForFunction(()=>observed.map.goal===4.5&&observed.cfg.kick===22&&observed.cfg.level===1);
  await p.setViewportSize({width:390,height:844});await fit(p,'#hud button');
  await p.touchscreen.tap(310,515);await p.waitForFunction(()=>observed.game.stats.received[0]===1);
  await p.tap('#back');await choose(3);await p.tap('#settings');await tap(p,'Toiminnot');
  await value(p,'level',3);await value(p,'energy',9);await value(p,'pulseSpeed',18);await tap(p,'Valmis');
  await p.tap('#play');await p.waitForFunction(()=>observed.game.bots?.length===3);
  assert(await p.evaluate(()=>observed.P.energy===9&&observed.cfg.level===3&&observed.cfg.pulseSpeed===18));
  await p.touchscreen.tap(291,498);
  await p.waitForFunction(()=>observed.game.bots.some(b=>b.energy<4));
  await p.setViewportSize({width:568,height:320});await fit(p,'#hud button');
  await p.waitForFunction(()=>observed.game.stats.botShots.every(n=>n>0));
  await pointer(p,'pointerdown',46,445,210);await pointer(p,'pointermove',46,415,125);await pointer(p,'pointerup',46,415,125);
  await p.waitForFunction(()=>observed.game.stats.sent===2&&observed.game.stats.received>0);
  await finish();assert.equal(await p.evaluate(()=>observed.P.energy),9);
  await p.tap('#back');await p.setViewportSize({width:390,height:844});
  for(const i of [2,3]){
    await choose(i);const source=await selected(p);
    await p.tap('#more');await tap(p,'Tee kopio');await p.fill('#name','Koe '+source.type);await tap(p,'Kopioi');
    const copy=await selected(p);assert.notEqual(source.id,copy.id);assert.deepEqual(source.settings,copy.settings);
    await p.tap('#more');await tap(p,'Nimeä uudelleen');await p.fill('#name',copy.name+' 2');await tap(p,'Tallenna');
    await p.tap('#more');await tap(p,'Vie JSON');const raw=await p.locator('textarea').inputValue();
    assert.deepEqual(JSON.parse(raw),await selected(p));
    await p.tap('#close');await p.tap('#import');await p.fill('textarea',raw);await tap(p,'Tuo teksti');
    await p.waitForSelector('#panel',{state:'hidden'});assert.equal((await selected(p)).id,copy.id);
    assert.deepEqual((await read(p)).list[i].project,source)
  }
  assert.equal((await read(p)).list.length,6);await p.context().close();
  const desk=await setup(1280,720,false);await observe(desk);
  for(const i of [2,3]){
    await desk.locator('#list button').nth(i).click();await desk.click('#play');await desk.keyboard.press('e');
    await desk.waitForFunction(i=>i===2?window.observed?.game.stats.received[0]===1:window.observed?.game.stats.sent===1,i);
    await desk.keyboard.down('KeyD');await desk.waitForFunction(()=>observed.G.k>.7);await desk.keyboard.up('KeyD');
    await desk.click('#back')
  }
  await desk.context().close();
  console.log(kit,'Kolmikko ja Areena vaaka/pysty ja työpöytä, vaihto, veto, maali, aloitus, botit, pulssit, uusinta, säädöt ja JSON OK')
}
async function syncUI(){
  const a=await setup(844,390,true,'block'),b=await setup(390,844,true,'block');
  const db=new Map(),key=crypto.randomUUID();
  let rev=0,missing=false;
  for(const p of [a,b]){
    await p.route('https://api.github.com/**',async route=>{
      const r=route.request(),u=new URL(r.url()),dir='/repos/Kasibanaani/vault123/contents/data/pelipohja';
      const reply=(json,status=200)=>route.fulfill({status,json,headers:{'Access-Control-Allow-Origin':'*'}});
      if(r.method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,PUT'}});
      if(r.headers().authorization!=='Bearer '+key)return reply({},401);
      if(u.pathname==='/repos/Kasibanaani/vault123')return reply({private:true,full_name:'Kasibanaani/vault123',default_branch:'main'});
      if(u.pathname===dir||u.pathname===dir+'/ottelut')return reply([...db.values()].filter(f=>f.folder===u.pathname));
      if(!u.pathname.startsWith(dir+'/'))return reply({},403);
      const name=u.pathname.split('/').pop(),file=db.get(name);
      const folder=u.pathname.slice(0,u.pathname.lastIndexOf('/'));
      if(missing&&name==='malli-valopulssiareena.json')return reply({},404);
      if(file&&file.folder!==folder)return reply({},404);
      if(r.method()==='GET')return reply(file||{},file?200:404);
      const body=r.postDataJSON();
      if(body.sha!==file?.sha)return reply({},409);
      const next={name,folder,type:'file',content:body.content,sha:String(++rev),encoding:'base64'};
      db.set(name,next);return reply({content:next})
    })
  }
  async function connect(p,conflict=false){
    await p.tap('#holvi');await p.fill('#access',key);await tap(p,'Synkronoi');
    await p.waitForFunction(()=>document.querySelector('#contents b').textContent.startsWith('Viety'));
    assert(!JSON.stringify(await read(p)).includes(key));
    assert(!await p.locator('#access').inputValue());
    if(!conflict)await p.tap('#close')
  }
  await a.tap('#new');await a.fill('#name','Kajo');await a.selectOption('#type','trio');await tap(a,'Luo projekti');
  const id=(await selected(a)).id;
  await connect(a);await connect(b);
  assert.equal(db.size,5);assert.equal((await read(b)).list.length,5);
  await b.locator('#list button').nth(4).tap();assert.equal((await selected(b)).id,id);
  for(const [p,n] of [[a,6],[b,3]]){
    await p.tap('#settings');await value(p,'speed',n);await tap(p,'Valmis')
  }
  missing=true;const before=rev;
  await a.tap('#holvi');await tap(a,'Synkronoi');
  await a.waitForFunction(()=>document.querySelector('#contents b').textContent==='Synkka keskeytyi');
  assert.match(await a.innerText('#err'),/Tiedostolista muuttui/);assert.equal(rev,before);
  assert.equal((await selected(a)).settings.speed,6);await a.tap('#close');
  assert.notEqual(await a.innerText('#save'),'Synkronoitu');
  missing=false;await connect(a);await connect(b,true);
  assert.equal((await selected(b)).settings.speed,3);assert.equal(db.size,5);
  await tap(b,'Säilytä molemmat');await b.tap('#close');await connect(b);await connect(a);
  assert.equal(db.size,6);assert.equal((await read(a)).list[5].project.settings.speed,3);
  assert.equal((await read(b)).list[4].project.settings.speed,6);
  await a.context().close();await b.context().close();
  console.log(kit,'Holvi-käyttöliittymä kahden selaintallennuksen ja eristetyn API-vastineen kanssa OK')
}
async function standalone(){
  const build=require('../irrota.cjs'),p=await setup(844,390);
  const entries=(await read(p)).list;
  await p.context().close();
  for(const {project} of entries){
    project.name='Testi </script> & Å';
    const html=build(JSON.stringify(project));
    assert(!html.includes('api.github.com')&&!html.includes('localStorage')&&!html.includes('serviceWorker'));
    const football=project.type==='football';
    for(const type of ['arcade','football','trio','arena']){
      const name=type[0].toUpperCase()+type.slice(1);
      assert.equal(html.includes('function '+name+'('),type===project.type)
    }
    const page=await browser.newPage({viewport:{width:844,height:390}});
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(String(e)));
    await page.setContent(html);
    assert.equal(await page.title(),project.name);
    await page.waitForTimeout(125);
    await page.keyboard.press(football?'Space':'e');
    if(project.type==='trio')await page.waitForFunction(()=>game.game.stats.received[0]===1&&game.P===game.game.holder);
    else if(project.type==='arena')await page.waitForFunction(()=>game.game.stats.sent===1&&game.game.bots.some(b=>b.energy<4));
    else await page.waitForFunction(()=>/^(Maali!|Osumat 1)/.test(document.querySelector('span').textContent));
    await page.close()
  }
  console.log(kit,'neljä irrotettua peliä ilman muita tiedostoja tai tallennusta OK')
}
(async()=>{
  if(process.argv[3])base=process.argv[3];
  else{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    base='http://127.0.0.1:'+server.address().port+'/'
  }
  browser=await pw[kit].launch(kit==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
  console.log(kit,browser.version(),base);
  for(const task of [matches,phones,projects,desktop,syncUI,standalone]){
    if(process.env.ONLY&&!process.env.ONLY.includes(task.name))continue;
    try{await task()}catch(e){
      console.error(kit,task.name,e.message,e.stack.split('\n').filter(l=>l.includes('.cjs:')).slice(-3));
      process.exitCode=1
    }
  }
  assert.deepEqual(errors,[])
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
