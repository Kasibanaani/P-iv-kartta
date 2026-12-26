const {chromium,webkit}=require('playwright'),fs=require('fs'),http=require('http');
const assert=require('node:assert/strict');
const addr='/pelistudio-kauhu/';
const srv=http.createServer((req,res)=>{
 if(req.url!==addr){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(require('node:path').join(__dirname,'../index.html')));
});
(async()=>{
 await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+srv.address().port+addr;
 const wk=process.env.BROWSER==='webkit';
 const browser=await (wk?webkit:chromium).launch({executablePath:process.env.BROWSER_PATH||undefined,
  args:wk?[]:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 const errors=[];
 function watch(p){
   p.setDefaultTimeout(90000);p.on('pageerror',e=>{errors.push(e.message);console.log(String(e),e.stack)});
   p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){errors.push(m.text()); console.log(m.text().slice(0,800))}});
 }
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});watch(p);
 // Ohjataan vain kuvakelloa. Peli etenee oikeilla syötteillä ja WebGL piirtää.
 await p.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window);
   let draw,time;
   window.requestAnimationFrame=f=>{if(f.name==='loop'){draw=f;return 0}return raf(f)};
   window.nextFrame=()=>{time=(time||performance.now())+50;draw(time)};
 });
 await p.goto(url);
 const key='pelistudio-kauhu:vastaaja:v1';
 const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const click=id=>p.locator('#'+id).click();
 const mode=()=>p.locator('body').getAttribute('data-mode');
 const fits=async label=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   Array.from(document.querySelectorAll('button:not([hidden]),.btn')).filter(b=>b.offsetWidth).every(b=>{
    const r=b.getBoundingClientRect();return r.left>=-.1&&r.right<=innerWidth+.1&&r.height>=43.9})),true,label);
 assert.equal(await mode(),'title');
 for(const [width,height] of [[320,568],[844,390],[1280,720],[1440,900],[390,844]]){
   await p.setViewportSize({width,height});await fits('aloitus '+width);await click('options');await fits('valinnat '+width);await click('back');
 }
 console.log('Aloitus ja asetukset OK · 320, 390, 844, 1280, 1440');
 await click('options');await click('snd');await click('cam');await click('cam');await click('back');
 assert.equal((await read()).set.snd,false);assert.equal((await read()).game,null);
 await p.setViewportSize({width:320,height:568});
 await p.tap('#go');await click('learn');await fits('opastus');await click('ok');
 const gl=await p.evaluate(()=>{
   nextFrame();
   const c=document.querySelector('#c'),g=c.getContext('webgl2'),w=c.width,h=c.height,b=new Uint8Array(w*h*4);
   g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);
   return [g.getError(),b.filter((a,i)=>i%4!==3&&a>25).length/(w*h*3)];
 });
 assert.equal(gl[0],0);assert.ok(gl[1]>.05,'Musta kuva: '+gl[1]);
 console.log('WebGL 2 OK · värillisiä kanavia',Math.round(gl[1]*100)+' %');
 // Paluu lähtöpisteeseen ei saa kuluttaa varausta edes leikatun rinkulan reunassa.
 const cdp=wk?null:await p.context().newCDPSession(p);
 for(const [width,height,x,y] of [[390,844,372,760],[320,568,309,475],[320,568,240,475]]){
   await p.setViewportSize({width,height});
   if(cdp){
     for(const [type,dy] of [['touchStart',0],['touchMove',-60],['touchMove',0],['touchEnd',0]]){
       await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{id:3,x,y:y+dy}]});
     }
   }else await p.evaluate(([x,y])=>{
     for(const [type,dy] of [['down',0],['move',-60],['move',0],['up',0]]){
       document.querySelector('#pad').dispatchEvent(new PointerEvent('pointer'+type,{pointerType:'touch',pointerId:3,clientX:x,clientY:y+dy,bubbles:true,cancelable:true}));
     }
   },[x,y]);
   const energy=await p.evaluate(()=>{nextFrame();return document.querySelector('#energy').innerText});
   assert.equal(energy,'▰▰','peruutus kohdassa '+x+','+y);
 }
 console.log('Reunaperuutukset OK · 372,760 ja 309,475 sekä vertailu 240,475');
 await p.tap('#act');await fits('puhelu');await click('silent');
 assert.equal((await read()).game.heard,1);
 await click('chart');await fits('kartta');await click('closeMap');
 await p.evaluate(()=>{
   window.finger=(type,id,x,y)=>document.querySelector('#pad').dispatchEvent(new PointerEvent('pointer'+type,{pointerType:'touch',pointerId:id,clientX:x,clientY:y,bubbles:true,cancelable:true}));
   finger('down',1,73,415);finger('move',1,119,415);
   finger('down',2,235,415);finger('move',2,235,365);
   nextFrame();finger('move',2,235,415);finger('up',2,235,415);nextFrame();
 });
 assert.equal(await p.locator('#energy').innerText(),'▰▱');
 await p.evaluate(()=>{
   finger('down',2,235,415);finger('move',2,235,365);nextFrame();finger('up',2,235,365);finger('up',1,119,415);nextFrame();
   window.dispatchEvent(new Event('blur'));
 });
 assert.equal(await mode(),'pause');assert.ok((await read()).game.x>32.52);
 await click('back');assert.equal(await p.locator('#energy').innerText(),'▱▱');
 await p.keyboard.press('Escape');await click('reset');await click('no');
 const old=(await read()).game;assert.equal(old.heard,1);
 await click('transfer');await fits('tuonti');
 const href=await p.locator('#download').getAttribute('href');
 const copy=decodeURIComponent(href.split(',')[1]);assert.deepEqual(JSON.parse(copy),old);
 await p.fill('#data',JSON.stringify({...old,app:'vieras'}));await click('read');
 assert.equal(await mode(),'transfer');assert.deepEqual((await read()).game,old);
 await p.fill('#data',copy);await click('read');await click('cancel');await click('back');
 await click('reset');await click('yes');await click('skip');assert.equal((await read()).game.heard,0);
 await click('pause');await click('transfer');
 await p.setInputFiles('#file',{name:'vastaaja.json',mimeType:'application/json',buffer:Buffer.from(copy)});await click('accept');
 assert.equal((await read()).game.heard,1);assert.equal((await read()).set.snd,false);
 assert.deepEqual((await read()).game.chase,old.chase);
 await p.keyboard.down('s');await p.mouse.move(240,260);await p.mouse.down();await p.evaluate(()=>nextFrame());await p.mouse.up();await p.keyboard.up('s');await p.evaluate(()=>nextFrame());
 await p.keyboard.press('m');assert.equal(await mode(),'journal');await p.keyboard.press('Escape');await p.keyboard.press('p');
 assert.ok((await read()).game.z>old.z);
 assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage)),[key]);
 console.log('Syötteet, mykistys, puhelu, kartta, tauko, taustalle siirtyminen, reset sekä tiedosto ja teksti OK');
await finishNight(p);
assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>srv.close());
async function finishNight(p){
 const result=await p.evaluate(()=>{
   const click=id=>{const el=document.querySelector(id);if(!el)throw Error(id+' puuttuu '+document.body.innerText.slice(0,200));el.click()};
   const key=(kind,code)=>window.dispatchEvent(new KeyboardEvent(kind,{code:'Key'+code,bubbles:true,cancelable:true}));
   click('#settings');click('#cam');click('#back');click('#reset');click('#yes');click('#skip');
   const stage=()=>JSON.parse(localStorage.getItem('pelistudio-kauhu:vastaaja:v1'));
   if(stage().set.snd||stage().set.kam!==0)throw Error('vikatila');

   const planning=function makePlan(tj,seed,ending){
 const commands=[],assert={ok(v,msg){if(!v)throw Error(msg)},equal(a,b,msg){if(a!==b)throw Error(msg)}};const TJ=tj;
 const idle=()=>({lx:0,ly:0,rx:0,ry:0,fire:false});
 function stepFrame(keys,fire){
   const I=idle();I.lx=+keys.includes('D')-keys.includes('A');I.ly=+keys.includes('W')-keys.includes('S');I.hold=!!keys.length;if(fire)I.shot={auto:true};
   s.step(.025,I);s.step(.025,I);commands.push(keys+(fire?'F':''));
 }

 const s=TJ.create(null,seed),p=s.P;let frames=0,flashes=0,alarms=0;
 s.setCam(0);
 function walk(o){
   const wing=s.wing(),size=90,n=size*size;
   const point=k=>({x:wing.x+(k%size)/2,z:wing.z+(k/size|0)/2});
   const start=Math.round((p.z-wing.z)*2)*size+Math.round((p.x-wing.x)*2);
   const from=new Int32Array(n).fill(-1),q=[start];from[start]=start;
   let end;
   for(const c of q){
     const u=point(c);
     if(TJ.dist(u,o)<1.76&&!wing.nodes.some(n=>n!==o&&TJ.dist(n,u)<TJ.dist(o,u)+.2)&&s.los(u.x,u.z,o.x,o.z)){end=c;break}
     for(const i of [1,-1,size,-size]){
       const k=c+i,w=point(k);
       if(from[k]!==-1||!s.freeAt(w.x,w.z,.394))continue;
       from[k]=c;q.push(k);
     }
   }
   assert.ok(end,'reitti puuttuu '+o.name);const trail=[];
   while(end!==start){trail.unshift(point(end));end=from[end]}
   for(const t of trail){
     for(let j=0;TJ.dist(p,t)>.166;j++){
       if(j>430)throw Error('reittijumi '+o.name+' '+JSON.stringify([p.x,p.z,t]));
       const x=t.x-p.x,z=t.z-p.z,angle=Math.atan2(z,x)-s.C.c;
       const I={...idle(),lx:Math.sin(angle),ly:Math.cos(angle),hold:true};
       if(s.surge()===2||s.surge()===1&&s.cycle> (s.final?11.51:14.51)){I.lx=I.ly=0;alarms++}
       const f=s.foes[0];
       if(f&&TJ.dist(f,p)<4.4&&s.visible(f)&&p.mana>=1&&p.cd<=0){
          const a=Math.atan2(f.z-p.z,f.x-p.x)-s.C.c;
          I.shot={x:Math.sin(a),y:Math.cos(a)};flashes++;
       }
       stepFrame((I.lx>.39?'D':I.lx<-.39?'A':'')+(I.ly>.39?'W':I.ly<-.39?'S':''),!!I.shot);frames++;
       if(p.dead){commands.push("#retry");s.respawn();assert.ok(s.deaths<5,'liian vaikea');return walk(o)}
     }
   }
   assert.equal(s.near(),o,o.name);
 }
 function press(o,v){
  assert.ok(s.transact(s.near(),v),o.name);commands.push("E");
  if(o.kind==='phone'&&!s.won)commands.push(v?"#reply":"#silent");
  if(['tape','line','echo'].includes(o.kind))commands.push('#back');
  if(o.kind==='lift'){
    if(o.id===0)for(const d of v)commands.push('#k'+d);
    commands.push(o.id<3?'#next':['','#cut','#stay','#loop'][v]);
  }
 }
 function use(o,v){walk(o);press(o,v)}
 for(let i=0;i<4;i++){
   use(s.node('phone'),ending===1?1:0);
   if(ending===3)for(const o of s.wing().nodes.filter(o=>o.kind==='tape'))use(o);
   while(!s.ready()){
     const o=s.targets()[0];walk(o);
     if(o.kind==='optic'){
       for(let j=0;!s.seen(o)&&j<600;j++){
         const a=Math.atan2(o.z-p.z,o.x-p.x)-s.C.c;
         stepFrame('',p.cd<=0&&p.mana>=1);
       }
       assert.ok(s.seen(o),'prisma');
     }else press(o);
   }
   use(s.node('lift'),i?ending:s.pass());
 }
 use(s.node('phone'));
 assert.ok(s.won&&s.final===ending);assert.ok(alarms>0&&flashes>0);
 return commands;
}
;

   // Ohitetaan raskain GL-piirto väliruuduilla. Kaikki peliaskeleet ja tapahtumat kulkevat käyttöliittymän kautta.
   const render=Gfx.frame;let painted=0,ticks=0;
   Gfx.frame=o=>{if(ticks++%650===0){painted++;return render(o)}return {ex:0,ey:0}};
   try{
    click('#act');click('#silent');key('keydown','S');
    // Siirrä tekstitallennus ensimmäisen ilmestymisen aikana, yksi varaus käytettynä.
    while(ticks<243)nextFrame();
    key('keydown','F');nextFrame();key('keyup','F');
    while(ticks<265)nextFrame();
    key('keyup','S');click('#pause');click('#transfer');
    const savedGame=stage().game;
    if(!savedGame.chase.foe||savedGame.chase.mana>=2)throw Error('Kohtaaminen puuttuu');
    document.querySelector('#data').value=decodeURIComponent(document.querySelector('#download').href.split(',')[1]);
    click('#read');click('#accept');
    if(JSON.stringify(stage().game.chase)!==JSON.stringify(savedGame.chase))throw Error('Takaa-ajo muuttui');
    key('keydown','S');
    while(document.body.dataset.mode==='play'&&ticks<1000)nextFrame();
    key('keyup','S');key('keydown','P');window.dispatchEvent(new Event('blur'));
    if(document.body.dataset.mode!=='dead'||!document.querySelector('#retry'))throw Error('Paluu puuttuu');
    click('#retry');if(stage().game.deaths!==1||stage().game.hp!==3||!stage().game.heard)throw Error('Paluu epäonnistui');
    click('#pause');click('#reset');click('#yes');click('#skip');
    const plan=planning(TJ,stage().game.seed,2);
    for(const c of plan){
     if(c.startsWith('#')){click(c);continue}
     for(const a of c)key('keydown',a);
     if(c!=='E')nextFrame();
     for(const a of c)key('keyup',a);
    }
    return {g:stage().game,m:document.body.dataset.mode,painted,ticks};
   }finally{Gfx.frame=render}
 });
 assert.equal(result.m,'ending');assert.equal(result.g.final,2);assert.equal(result.g.won,true);
 console.log('Katkos, paluu ja koko selainyö mykistettynä OK · WASD, E ja F, '+result.ticks+' ruutua, '+result.painted+' piirrettyä WebGL-kuvaa.');
}