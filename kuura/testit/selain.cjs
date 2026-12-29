'use strict';
// Avaa saman sivun kuin pelaaja. Ruutukelloa tahdistetaan ja piirtokutsuja harvennetaan,
// mutta kaikki ohjaus tulee selaimen kosketus-, hiiri- ja näppäintapahtumista.
// OSA=puhelin | temput | tietokone | kilpailu ajaa yhden osan, muuten ajetaan kaikki.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const kit=process.env.WEBKIT==='1',live=process.env.LIVE==='1',shots=process.env.SHOTS;
const entry=fs.readFileSync(path.resolve(__dirname,'../index.html'));
const host=http.createServer((req,res)=>{
  if(req.url==='/lumisota/'||req.url==='/talvilatka/'){res.setHeader('content-type','text/html');res.end('testi');return}
  if(req.url!=='/kuura/'){res.writeHead(404);res.end();return}
  res.setHeader('content-type','text/html;charset=utf-8');res.end(entry);
});
async function open(b,url,mobile,w,h){
  const page=await b.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
  page.setDefaultTimeout(Number(process.env.KUURA_TIMEOUT)||25000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(!live)await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='tick'?(window.paint=f,1):raf(f);
    window.stamp=1;
    // Kamera luetaan piirtäjälle annetuista arvoista, uniformin nimen mukaan.
    const G=WebGL2RenderingContext.prototype,names=new WeakMap(),find=G.getUniformLocation;
    window.lensState={};
    G.getUniformLocation=function(p,n){const l=find.call(this,p,n);if(l)names.set(l,n);return l};
    for(const f of ['uniform2fv','uniform3fv','uniformMatrix3fv']){
      const real=G[f];
      G[f]=function(l,...v){const n=l&&names.get(l);if(n==='lens'||n==='eye'||n==='view')window.lensState[n]=Array.from(v.at(-1));return real.call(this,l,...v)};
    }
    window.quiet=false;
    for(const f of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const real=G[f];
      G[f]=function(...v){
        window.calls=(window.calls||0)+1;
        if(v[0]===this.TRIANGLES)window.triangles=(window.triangles||0)+v[f.includes('Arrays')?2:1]*(f.endsWith('Instanced')?v.at(-1):1)/3;
        if(!window.quiet)real.apply(this,v);
      };
    }
  });
  const reply=await page.goto(url);
  assert.equal(reply.status(),200);
  assert.ok((await reply.body()).equals(entry),'palvelimella eri Kuura-versio');
  assert.equal(await page.isVisible('#problem'),false);
  if(!live)await page.evaluate(()=>{
    // Tarkkailu käyttää oikean laskun viitettä. Testi ei kirjoita sijainteja, nopeuksia tai pisteitä.
    const factory=Rinne.fresh;
    Rinne.fresh=(...args)=>{const p=factory(...args);window.watch=()=>Rinne.active()&&window.race?race.player:p;return p};
    const start=Kilpa.start;
    Kilpa.start=(...args)=>window.race=start(...args);
    window.quiet=true;window.paint(window.stamp);
    const gl=document.querySelector('canvas').getContext('webgl2');
    window.where=()=>{
      // Laskijan paikka ruudulla (−1…1) ja kameran korkeus lumesta.
      const {eye,view,lens}=window.lensState,p=window.watch(),q=[p.x-eye[0],p.y+.6-eye[1],p.s-eye[2]];
      const c=[0,1,2].map(i=>q[0]*view[i]+q[1]*view[i+3]+q[2]*view[i+6]);
      return {x:c[0]*lens[0]/c[2],y:c[1]*lens[1]/c[2],z:c[2],over:eye[1]-Rinne.snow(eye[2],eye[0]),stretch:lens[0]*innerWidth/(lens[1]*innerHeight),
        yaw:Math.atan2(view[2],view[8]),tilt:Math.atan2(view[3],view[4])};
    };
    window.runFrames=(n,stop,step=50,draw=false)=>{
      const box={x:0,top:-9,low:9,near:99,over:99};let p;
      window.quiet=true;
      try{
        for(let i=0;i<n;i++){
          window.paint(window.stamp+=step);p=window.watch?.();if(!p)continue;
          const w=window.where();
          if(!p.done){box.x=Math.max(box.x,Math.abs(w.x));box.top=Math.max(box.top,w.y);box.low=Math.min(box.low,w.y);box.near=Math.min(box.near,w.z);box.over=Math.min(box.over,w.over)}
          if(stop==='air'&&Rinne.flying(p)||stop==='big'&&Rinne.flying(p)&&p.air.total>3.2||stop==='land'&&!p.air||stop==='crash'&&p.crash||stop==='end'&&p.done)break;
        }
      }finally{window.quiet=!draw}
      // Ohjelmistopiirto on hidas: kuva piirretään oikeasti vain, kun sitä tarkistetaan.
      window.paint(window.stamp+=4);
      p=window.watch?.();if(!p)return {};
      const w=window.where(),a=p.air;
      return {...w,box,track:p.track,px:p.x,s:p.s,lean:p.lean,t:p.time,v:p.v,id:p.id,crash:p.crash&&{why:p.crash.why,t:p.crash.t,flips:p.crash.flips},
        flying:Rinne.flying(p),left:a?a.total-a.t:0,total:a?.total,timed:a?.timed,omega:a?.omega,arc:a?.arc,log:a?.log,open:p.open?.key,hold:p.open?.hold,
        off:Rinne.flying(p)?Rinne.landingError(p).angle*57.296:0,score:p.score,carve:p.carve,done:p.done,last:p.last,err:gl.getError()};
    };
  });
  const go=async(n=1,stop='',step=50,draw=false)=>{
    const v=await page.evaluate(a=>runFrames(...a),[n,stop,step,draw]);
    assert.ok(!v.err,'WebGL-virhe '+v.err);assert.deepEqual(errors,[]);
    return v;
  };
  const button=async(id,gear='sled')=>{
    if(mobile)await page.tap('#'+id);else await page.click('#'+id);
    if(id==='start'&&gear)await button(gear);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done())));
  };
  const shot=async label=>{
    // Piirrä kuva aina loppuun asti, jotta WebGL-virheet tulevat esiin.
    if(!live)await go(1,'',4,true);
    if(!shots)return;
    await page.screenshot({path:shots+'-'+label+'.png'});
  };
  async function checkLayout(){
    const layout=await page.evaluate(()=>{
      const body=document.scrollingElement,inner=el=>el.getBoundingClientRect();
      const clipped=[...document.querySelectorAll('button,a,#brand,#tools,#air,#result,#pop,#path,.panel,.tune input,.moves dt,.moves dd,#scoreBox,#speedBox')].filter(el=>{
        const r=inner(el),panel=el.parentElement.closest('.panel');
        const scroll=panel&&panel.scrollHeight>panel.clientHeight&&getComputedStyle(panel).overflowY==='auto';
        return r.width&&(r.left<-1||r.right>innerWidth+1||el.scrollWidth>el.clientWidth+1&&el.matches('dt,dd')||!scroll&&(r.top<-1||r.bottom>innerHeight+1));
      }).map(el=>el.id||el.textContent);
      const taps=[...document.querySelectorAll('button,a[href]')].filter(el=>{
        const r=inner(el);return r.width&&(r.height<43.95||r.width<43.95);
      }).map(el=>el.id);
      return {scroll:[scrollX,scrollY,body.scrollWidth-innerWidth,body.scrollHeight-innerHeight],clipped,taps};
    });
    assert.deepEqual(layout,{scroll:[0,0,0,0],clipped:[],taps:[]},JSON.stringify(layout)+' '+JSON.stringify(page.viewportSize()));
  }
  const visible=(v,what)=>assert.ok(v.box.x<.86&&v.box.top<.86&&v.box.low>-.9&&v.box.near>1.1&&v.box.over>.25,what+' '+JSON.stringify(v.box));
  /* Kosketus. Chromium saa oikeat kosketukset, WebKit samat osoitintapahtumina. */
  const cdp=mobile&&!kit?await page.context().newCDPSession(page):null,down=new Map();
  const point=(name,{id,x,y})=>page.evaluate(([name,id,x,y])=>document.querySelector('canvas').dispatchEvent(new PointerEvent(name,
    {clientX:x,clientY:y,pointerId:id,isPrimary:id===1,pointerType:'touch',cancelable:true,bubbles:true})),[name,id,x,y]);
  // Eleen kesto tulee aikaleimoista, joten koneen kuorma ei muuta nopeaa pyyhkäisyä vedoksi.
  let pace=0;
  const quick=async run=>{pace=Date.now()/1000;try{await run()}finally{pace=0}};
  const send=async(type,...points)=>{
    if(cdp)return cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points,...pace&&{timestamp:pace+=.025}});
    if(type==='touchEnd'||type==='touchCancel'){for(const q of down.values())await point(type==='touchEnd'?'pointerup':'pointercancel',q);down.clear();return}
    for(const q of points){await point(down.has(q.id)?'pointermove':'pointerdown',q);down.set(q.id,q)}
  };
  const wait=ms=>page.waitForTimeout(ms);
    // Sama ele osoitintapahtumina yhdellä kertaa: [nimi, sormi, tauko ms ennen tapahtumaa].
  const play=list=>page.evaluate(async list=>{
    for(const [name,{id,x,y},rest] of list){
      if(rest){window.quiet=true;window.paint(window.stamp+=16);const from=performance.now();while(performance.now()-from<rest);}
      document.querySelector('canvas').dispatchEvent(new PointerEvent('pointer'+name,{clientX:x,clientY:y,pointerId:id,isPrimary:id===1,pointerType:'touch',cancelable:true,bubbles:true}));
    }
  },list);
  return {page,go,button,checkLayout,shot,errors,visible,send,wait,point,quick,play};
}
const way={'':[0,0],'↑':[0,-1],'↓':[0,1],'←':[-1,0],'→':[1,0]};
function thumbs({page,send,quick}){
  const home=()=>{const {width:w,height:h}=page.viewportSize();return [{id:1,x:Math.round(w*.2),y:Math.round(h*.68)},{id:2,x:Math.round(w*.8),y:Math.round(h*.66)}]};
  const shift=(q,dir,d)=>({...q,x:q.x+way[dir][0]*d,y:q.y+way[dir][1]*d});
  // Nopea pyyhkäisy: {L:'↑',R:''} liikuttaa vasenta ylös ja napauttaa oikealla.
  const flick=async(hands,d=54)=>{
    const [L,R]=home(),set=[];
    if('L' in hands)set.push([L,hands.L]);if('R' in hands)set.push([R,hands.R]);
    await quick(async()=>{
      await send('touchStart',...set.map(([q])=>q));
      if(set.some(([,dir])=>dir))for(const k of [.5,1])await send('touchMove',...set.map(([q,dir])=>shift(q,dir,d*k)));
      await send('touchEnd');
    });
  };
  const pull=async(hand,dir,d=70)=>{const q=home()[hand==='L'?0:1];await send('touchStart',q);await send('touchMove',shift(q,dir,d))};
  const change=(hand,dir,d=70)=>send('touchMove',shift(home()[hand==='L'?0:1],dir,d));
  return {home,shift,flick,pull,change};
}

/* ---- Puhelin: näkymät, kameran rajaus, ohjaus ja koko lasku ---- */
async function phone(b,url){
  const o=await open(b,url,true,844,390),{page:p,go,button,checkLayout,shot,errors,visible,send,wait}=o,hand=thumbs(o);
  const resize=async(width,height)=>{
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  };
  for(const [width,height] of [[390,844],[320,568],[568,320],[844,390]]){
    await resize(width,height);await go(3);await checkLayout();await shot('alku-'+width);
    await button('guide');await checkLayout();
    assert.match(await p.innerText('#info'),/Kelkkaheitto[^]*Molemmat peukalot[^]*Pokaali/);await shot('ohje-'+width);
    await button('settings');await checkLayout();await shot('saadot-'+width);await button('again');
    await button('start');const ride=await go(20);await checkLayout();await shot('ajo-'+width);
    assert.ok(Math.abs(ride.stretch-1)<.002,'kuva venyy '+ride.stretch);visible(ride,'alku '+width);
    const air=await go(200,'air');await go(6);await checkLayout();await shot('ilma-'+width);
    const land=await go(80,'land');visible(land,'hyppy '+width);assert.ok(air.flying&&!land.crash);await checkLayout();
    await button('pause');await checkLayout();assert.match(await p.innerText('#info'),/m maaliin/);await button('back');
  }
  const inset=await p.addStyleTag({content:':root{--left:59px;--right:59px;--bottom:21px}'});
  await checkLayout();await button('start');await go(10);await checkLayout();
  const bounds=await p.evaluate(()=>{const box=id=>document.getElementById(id).getBoundingClientRect();return [box('pause').right,box('scoreBox').left,box('path').bottom]});
  assert.ok(bounds[0]<=785&&bounds[1]>=59&&bounds[2]<=369);
  await inset.evaluate(el=>el.remove());
  // Zoomaus ja kaksoisnapautus eivät siirrä sivua.
  for(let i=0;i<3;i++)await p.touchscreen.tap(530,136);
  assert.ok(await p.evaluate(()=>['gesturestart','gesturechange','gestureend','dblclick'].every(k=>
    !document.querySelector('canvas').dispatchEvent(new Event(k,{bubbles:true,cancelable:true})))));
  assert.ok(await p.evaluate(()=>Math.abs(visualViewport.scale-1)<.001));
  // Asetusikkuna vierii, tallentaa heti ja sulkeutuu ulkopuolelta.
  await resize(568,320);await go(1);await button('pause');await checkLayout();await shot('tauko');
  await p.locator('#steer').press('End');
  await p.locator('.panel').evaluate(el=>el.scrollTop=el.scrollHeight);await p.locator('#distance').press('End');
  await p.touchscreen.tap(10,145);assert.ok(await p.isHidden('#modal'));
  await button('pause');
  assert.deepEqual(await p.locator('.tune input').evaluateAll(list=>list.map(el=>el.value)),['5','3','4','5']);
  await resize(844,390);await button('settings');await button('secondary');
  // Vasen peukalo ohjaa, oikea kääntää katsetta, ja hyppyyn asti pidetty katse ei muutu tempuksi.
  await go(40);const [L,R]=hand.home();
  await send('touchStart',L,R);await send('touchMove',{...L,x:L.x+60},{...R,x:R.x-120});
  const turn=await go(18);assert.ok(turn.lean>.7&&turn.track>.1&&turn.yaw<turn.track-.4,JSON.stringify(turn));
  await send('touchMove',{...L,x:L.x-60},R);const back=await go(18);
  assert.ok(back.lean<-.7&&back.track<turn.track-.2);await send('touchEnd');
  assert.ok(Math.abs((await go(16)).lean)<.05);
  await button('pause');await button('secondary');await go(90);
  await send('touchStart',R);await send('touchMove',{...R,x:R.x+95});
  const glance=await go(200,'air');assert.ok(glance.yaw>glance.track+.3&&glance.flying);
  await send('touchMove',{...R,x:R.x-95});const quiet=await go(5);
  assert.ok(quiet.omega.every(v=>v===0)&&!quiet.open);await send('touchEnd');
  // Ponnistus juuri ennen nokkaa.
  await button('pause');await button('secondary');
  let near=await go(1);while(near.s<55.4)near=await go(1);
  assert.ok(near.s<58);await p.touchscreen.tap(645,205);
  const pop=await go(15,'air');assert.ok(pop.timed&&pop.total>2.2,JSON.stringify(pop));
  await button('games');
  const totals=[];
  for(const id of ['sled','board','skis']){
    await button('start','');await checkLayout();await button(id);
    // Pelaaja napauttaa Kotkan jokaisessa isossa hypyssä. Kamera pitää pojan kuvassa koko ajan.
    let ride=await go(1),tricks=0,side=0;
    while(!ride.done&&ride.t<200){
      ride=await go(ride.flying?6:2);visible(ride,id+' '+ride.s);
      if(ride.flying&&ride.left>1.5&&!ride.open&&!ride.log.length){await p.touchscreen.tap(R.x,R.y);tricks+=(await go(1)).open==='kotka'?1:0}
      const want=await p.evaluate(()=>{const q=window.watch();if(q.air&&!q.air.hop||q.crash)return 0;
        const s=q.balance?q.balance.side:Rinne.clamp((Rinne.lane(q.s+30)[0]-q.x)*.12-q.track*1.4,-1,1);return Math.abs(s)<.18?0:s});
      const next=Math.round(want*3)/3;
      if(next!==side){
        if(side)await send('touchEnd');side=next;
        if(side){await send('touchStart',L);await send('touchMove',{...L,x:L.x+side*56})}
      }
    }
    if(side)await send('touchEnd');
    assert.ok(!ride.crash&&ride.s>=2400&&tricks>=6&&ride.score>1000,id+' '+JSON.stringify([ride.s,ride.crash,tricks,ride.score]));
    totals.push(ride.score);await checkLayout();await shot('maali-'+id);
    await button('again');const next=await go(4);assert.ok(next.id===id&&next.score===0&&next.s<1);
    await button('games');
  }
  await p.reload();await button('start','');
  assert.deepEqual(await p.locator('#kit small').evaluateAll(n=>n.map(e=>Number(e.innerText.replace(/\D/g,'')))),totals);
  for(const id of ['rattikelkka','lumilauta','minisukset']){
    await p.goto(url+'#'+id);await p.reload();assert.ok(await p.isVisible('#pause'));await button('games');
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log('Puhelin: näkymät, kosketusohjaus, katselu, kamera koko laskun, ennätykset ja suorat linkit OK',totals);
}

/* ---- Temput peukaloilla ---- */
async function tricks(b,url){
  const o=await open(b,url,true,844,390),{page:p,go,button,shot,errors,visible,send,wait,point,play}=o,hand=thumbs(o);
  await button('start');
  const fresh=async()=>{await button('pause');await button('secondary');const v=await go(600,'big');assert.ok(v.flying&&v.total>3.2,JSON.stringify(v));return v};
  const list=[[{R:''},'kotka'],[{L:''},'moikka'],[{R:'↑'},'lento'],[{R:'↓'},'kanuuna'],[{R:'→'},'salkku'],[{R:'←'},'salkku'],
    [{L:'↑'},'heitto'],[{L:'↓'},'flippi'],[{L:'←'},'vispila'],[{L:'→'},'vispila'],
    [{L:'↑',R:'↑'},'pokaali'],[{L:'↓',R:'↓'},'surffi'],[{L:'←',R:'→'},'orava'],[{L:'→',R:'←'},'syli'],[{L:'↑',R:'↓'},'kynttila'],[{L:'↓',R:'↑'},'kynttila']];
  const done=[];
  for(let i=0;i<list.length;){
    await fresh();const chain=[];
    // Kaksi eri temppua samaan hyppyyn, kun aika riittää.
    for(let k=0;k<2&&i<list.length;k++,i++){
      const [hands,key]=list[i];await hand.flick(hands);
      const v=await go(3);assert.equal(v.open,key,JSON.stringify(hands)+' '+v.open);
      assert.ok(v.omega.every(w=>Math.abs(w)<.4),'pyyhkäisy pyöräytti '+v.omega);
      if(k===0)await shot('temppu-'+key);
      chain.push(key);await go(22);
    }
    const land=await go(100,'land');visible(land,chain.join());
    assert.ok(!land.crash&&land.last.log.length===chain.length&&land.last.grade===2,JSON.stringify(land.last));
    assert.match(await p.innerText('#pop'),/^\+\d/);
    done.push(...chain);
  }
  console.log('Eleet',done.length,'tunnistettu:',[...new Set(done)].join(', '));
  // Peukalot eivät nouse aivan yhtä aikaa: silti yksi yhteistemppu.
  await fresh();const [L,R]=hand.home();
  const top=hand.shift(L,'↑',50),high=hand.shift(R,'↑',50);
  await play([['down',L],['down',R,40],['move',top,30],['move',high],['up',top,20],['up',high,45]]);
  assert.equal((await go(2)).open,'pokaali');
  // Yksi napautus toimii, vaikka toinen peukalo lepää ruudulla.
  await fresh();await point('pointerdown',L);await wait(240);await go(2);await play([['down',R],['up',R,40]]);
  const rest=await go(3);assert.ok(['kotka','moikka'].includes(rest.open),rest.open);await point('pointerup',L);
  // Pito venyttää temppua, veto pyörittää, irrotus vie kierroksen loppuun.
  await fresh();await hand.flick({R:'↑'});await go(5);await hand.pull('L','',0);await wait(240);await go(4);
  assert.ok((await go(12)).open==='lento');await send('touchEnd');assert.ok(!(await go(80,'land')).crash);
  for(const [side,dir,axis,sign,key] of [['R','→',1,1,'spin'],['R','←',1,-1,'spin'],['R','↓',0,1,'down'],['R','↑',0,-1,'up'],['L','→',2,-1,'roll'],['L','←',2,1,'roll']]){
    await fresh();await hand.pull(side,dir);await wait(240);
    const v=await go(9);assert.ok(v.omega[axis]*sign>4.5&&!v.open,[side,dir,v.omega].join(' '));
    if(axis!==1)await shot('pyorii-'+key);
    await send('touchEnd');await go(20);
    const land=await go(100,'land');assert.ok(!land.crash&&land.last.log.every(l=>l.key===key)&&land.last.log.length>0,JSON.stringify(land.last));
    // Sama veto ja lyhyt vastaveto samalla sormella: takaisin menosuuntaan ilman kierrosta.
    await fresh();await hand.pull(side,dir);await wait(240);const far=await go(9);
    await hand.change(side,dir,-20);await go(3);await send('touchEnd');const home=await go(14);
    assert.ok(far.off>60&&home.off<16,[side,dir,far.off,home.off].join(' '));
    assert.ok(!(await go(100,'land')).crash);
  }
  // Vastapyyhkäisy oikaisee eikä aloita temppua. Kahden peukalon napautus samoin.
  for(const stop of [{R:'←'},{L:'',R:''}]){
    await fresh();await hand.pull('R','→');await wait(240);await go(8);await send('touchEnd');
    const spin=await go(1);await hand.flick(stop);const v=await go(20);
    assert.ok(spin.off>50&&v.off<16&&!v.open,JSON.stringify([stop,spin.off,v.off,v.open]));
  }
  console.log('Pito, pyöritys kuuteen suuntaan, vastaveto ja oikaisu OK');
  // Temppu pyörähdyksen aikana toisella peukalolla.
  await fresh();await hand.pull('R','↓');await wait(240);await go(8);
  await play([['down',{...L,id:9}],['move',{...top,id:9},30],['up',{...top,id:9},30]]);
  const both=await go(3);assert.ok(both.open==='heitto'&&both.omega[0]>4,JSON.stringify(both));await send('touchEnd');
  const combo=await go(100,'land');assert.ok(combo.last.combo>1,JSON.stringify(combo.last));
  // Rynnäkkö: kierii, kamera pitää pojan kuvassa, ikkuna kertoo kuperkeikat.
  await fresh();await go(200,'',20);
  for(let i=0;i<3;i++){
    await button('pause');await button('secondary');await go(600,'big');
    let v=await go(1);while(v.left>.42)v=await go(1,'',20);
    await hand.pull('R','↓');await wait(240);v=await go(60,'crash',20);await send('touchEnd');
    assert.ok(v.crash,'ei kaatunut');await go(14);await shot('ryna-'+i);
    const end=await go(300,'end');visible(end,'kierintä');
    assert.ok(end.crash.flips>2&&end.score===0);break;
  }
  assert.equal(await p.innerText('#heading'),'Kaatuminen');assert.match(await p.innerText('#info'),/kuperkeikkaa[^]*hylätty/);
  await shot('kaatuminen');await button('again');assert.ok(!(await go(4)).crash);
  // Muilla välineillä samat eleet, omat nimet.
  for(const [id,name] of [['board','Lautaheitto'],['skis','Suksiheitto']]){
    await button('games');await button('start',id);await go(600,'big');await hand.flick({L:'↑'});
    assert.equal((await go(3)).open,'heitto');assert.match(await p.innerText('#move'),new RegExp(name));await shot('heitto-'+id);
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log('Temput: yhteiseleet, rynnäkkö ja välineiden nimet OK');
}

/* ---- Tietokone ---- */
async function desktop(b,url){
  const {page:p,go,button,checkLayout,shot,errors,visible}=await open(b,url,false,1440,900);
  await checkLayout();await shot('1440');
  if(!process.env.KUURA_URL){
    await p.waitForSelector('#fight[href]');
    assert.equal(await p.getAttribute('#fight','href'),'#lumisota');
    assert.equal(await p.getAttribute('#hockey','href'),'#talvilatka');
  }
  await p.setViewportSize({width:1280,height:720});await go();await checkLayout();await shot('1280');
  await button('guide');await checkLayout();assert.match(await p.innerText('#info'),/Shift[^]*Välilyönti\s*Kotka/);await button('again');
  await button('start');const first=await go(60);await checkLayout();
  await p.keyboard.down('j');assert.ok((await go(8)).yaw<first.yaw-.3);await p.keyboard.up('j');
  await p.keyboard.press('r');await go(60);
  await p.keyboard.down('ArrowRight');const right=await go(14);assert.ok(right.lean>.8&&right.track>.05);
  await p.keyboard.up('ArrowRight');await p.keyboard.down('ArrowLeft');const left=await go(16);await p.keyboard.up('ArrowLeft');
  assert.ok(left.lean<-.8&&left.track<right.track);
  await p.keyboard.press('Escape');await checkLayout();const paused=await go(20);
  await button('helpPause');await button('again');await button('again');assert.ok((await go(10)).t>paused.t);
  const fresh=async()=>{await p.keyboard.press('r');const v=await go(600,'big');assert.ok(v.flying);return v};
  // Kaikki temppunäppäimet.
  const keys={Space:'kotka',Digit1:'moikka',Digit2:'lento',Digit3:'kanuuna',Digit4:'salkku',Digit5:'heitto',Digit6:'flippi',Digit7:'vispila',Digit8:'pokaali',Digit9:'surffi',Digit0:'orava',KeyF:'syli',KeyG:'kynttila'};
  const all=Object.entries(keys);
  for(let i=0;i<all.length;i+=2){
    await fresh();
    for(const [code,key] of all.slice(i,i+2)){await p.keyboard.press(code);const v=await go(3);assert.equal(v.open,key);await go(24)}
    assert.ok(!(await go(100,'land')).crash);
  }
  for(const [code,back,axis,key] of [['ArrowDown','ArrowUp',0,'down'],['ArrowUp','ArrowDown',0,'up'],['KeyE','KeyQ',1,'spin'],['ArrowRight','ArrowLeft',2,'roll']]){
    await fresh();await p.keyboard.down(code);const v=await go(10);await p.keyboard.up(code);assert.ok(Math.abs(v.omega[axis])>5);
    if(key==='down')await shot('voltti');
    const land=await go(120,'land');assert.ok(!land.crash&&land.last.log[0].key===key);
    assert.match(await p.innerText('#result'),/Vauhti/);
    await fresh();await p.keyboard.down(code);await go(9);await p.keyboard.up(code);
    await p.keyboard.down(back);await go(3);await p.keyboard.up(back);assert.ok((await go(14)).off<16,key);
  }
  await fresh();await p.keyboard.down('KeyE');await go(9);await p.keyboard.up('KeyE');await p.keyboard.press('KeyX');assert.ok((await go(20)).off<16);
  // Vähennetty liike: ei tärähdystä eikä hidastusta.
  const pace=async reduced=>{
    await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});await fresh();
    let v=await go(1);while(v.left>.35)v=await go(1,'',20);
    const from=v.t;return (await go(5,'',20)).t-from;
  };
  const slow=await pace(false),even=await pace(true);assert.ok(slow<even*.92&&Math.abs(even-.104)<.012,[slow,even].join());
  await p.emulateMedia({reducedMotion:'no-preference'});
  // Säädöt vaikuttavat, tallentuvat ja palautuvat.
  await button('pause');const sliders=['steer','camera','distance','follow'];
  const values=()=>Promise.all(sliders.map(k=>p.inputValue('#'+k)));
  assert.deepEqual(await values(),['3','3','3','4']);
  const depth=async key=>{for(const k of sliders)await p.locator('#'+k).press(key);await button('secondary');const z=(await go(40)).z;await button('pause');return z};
  const near=await depth('Home'),far=await depth('End');assert.ok(far>near+2,[near,far].join());
  await p.reload();await button('guide');await button('settings');assert.deepEqual(await values(),['5','5','5','5']);
  await button('settings');assert.deepEqual(await values(),['3','3','3','4']);await button('again');
  assert.deepEqual(errors,[]);await p.close();
  console.log('Tietokone: näppäimet, kaikki temput, voltit, oikaisu, vähennetty liike ja säädöt OK. Alastulon hidastus',(slow/even).toFixed(2));
}
async function realtime(b,url){
  const {page:p,button,shot,errors}=await open(b,url,true,844,390);
  await button('start');await p.waitForSelector('#air:not([hidden])',{timeout:120000});
  await p.touchscreen.tap(695,245);
  const fps=await p.evaluate(()=>new Promise(resolve=>{
    let n=0,t0=performance.now();
    requestAnimationFrame(function f(t){n++;if(t-t0>4000)resolve(Math.round(1000*n/(t-t0)));else requestAnimationFrame(f)});
  }));
  await shot('reaali');assert.deepEqual(errors,[]);await p.close();
  console.log('Selaimen omalla kellolla',fps,'rAF/s');
}
(async()=>{
  let browser;
  try{
    await new Promise(resolve=>host.listen(0,'127.0.0.1',resolve));
    const url=process.env.KUURA_URL||'http://127.0.0.1:'+host.address().port+'/kuura/';
    const opts=kit?{executablePath:webkit.executablePath()}:{executablePath:process.env.CHROMIUM,
      args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']};
    if(process.env.KUURA_URL&&process.env.HTTPS_PROXY)opts.proxy={server:process.env.HTTPS_PROXY};
    browser=await (kit?webkit:chromium).launch(opts);
    const parts={puhelin:phone,temput:tricks,tietokone:desktop,
      kilpailu:(b,url)=>require('./kilpaselain.cjs')(b,url,open,thumbs,entry)},only=process.env.OSA;
    if(live)await realtime(browser,url);
    else for(const [name,run] of Object.entries(parts))if(!only||only===name){console.log(name+' alkaa');await run(browser,url)}
  }finally{await browser?.close();host.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
