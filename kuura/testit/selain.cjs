'use strict';
// Avaa sama hakemisto-URL kuin pelaaja. Kellotetussa testissä vain ruutukelloa
// tahdistetaan. Kaikki liikkeet tulevat selaimen tapahtumista.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const kit=process.env.WEBKIT==='1', live=process.env.LIVE==='1',shots=process.env.SHOTS;
const entry=fs.readFileSync(path.resolve(__dirname,'../index.html'));
const host=http.createServer((req,res)=>{
  if(req.url==='/lumisota/'||req.url==='/talvilatka/'){res.setHeader('content-type','text/html');res.end('testi');return}
  if(req.url!=='/kuura/'){res.writeHead(404);res.end();return}
  res.setHeader('content-type','text/html;charset=utf-8');res.end(entry);
});
async function open(b,url,mobile,w,h){
  const page=await b.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
  page.setDefaultTimeout(25000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(!live)await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='tick'?(window.paint=f,1):raf(f);
    window.stamp=1;
  });
  const reply=await page.goto(url);
  assert.equal(reply.status(),200);
  assert.ok((await reply.body()).equals(entry),'palvelimella eri Kuura-versio');
  assert.equal(await page.isVisible('#problem'),false);
  if(!live)await page.evaluate(()=>{
    // Tarkkailu käyttää oikean uuden laskun viitettä. Testi ei kirjoita sijainteja, nopeuksia tai pisteitä.
    const factory=Rinne.fresh;
    Rinne.fresh=(...args)=>{const p=factory(...args);window.watch=()=>p;return p};
    window.paint(window.stamp);
    const gl=document.querySelector('canvas').getContext('webgl'),draw=gl.drawArrays.bind(gl);
    // Mittaa piirtäjälle annettu oikea kamera myös säädöillä ja kahden sormen eleillä.
    const matrix=gl.uniformMatrix3fv.bind(gl),vec=gl.uniform3fv.bind(gl);
    let yaw=0,eye;
    const lens2=gl.uniform2fv.bind(gl),send=gl.bufferData.bind(gl);
    let lens,view,mesh;
    gl.uniform2fv=(l,v)=>{lens=v;lens2(l,v)};
    gl.uniformMatrix3fv=(l,t,v)=>{view=v;yaw=Math.atan2(v[2],v[8]);matrix(l,t,v)};
    gl.bufferData=(kind,buf,use)=>{
      if(use===gl.DYNAMIC_DRAW&&buf.length>15000)mesh=buf.slice();
      send(kind,buf,use);
    };
    // Todelliset WebGL-verteksit ja saman ruudun kameramatriisi. Vertaa
    // CSS-pikseleihin projisoitua kuskia ja kameraan päin olevaa ympyrää.
    window.proportions=()=>{
      window.paint(window.stamp);
      const p=window.watch(),rect=gl.canvas.getBoundingClientRect();
      const {width:w,height:h}=rect;
      const dot=(i,x,y,z)=>x*view[i]+y*view[i+3]+z*view[i+6];
      function project(x,y,z){
        x-=eye[0];y-=eye[1];z-=eye[2];
        const d=dot(2,x,y,z);
        return [.5*w*lens[0]*dot(0,x,y,z)/d,.5*h*lens[1]*dot(1,x,y,z)/d];
      }
      const rider=[],circle=[];
      for(let i=0;i<mesh.length;i+=6){
        const x=mesh[i],y=mesh[i+1],z=mesh[i+2];
        if(Math.abs(x-p.x)<1&&Math.abs(y-p.y)<2&&Math.abs(z-p.s)<1.15)rider.push(project(x,y,z));
      }
      for(let i=0;i<64;i++){
        const a=i*Math.PI/32;
        const delta=j=>.3*(view[j]*Math.cos(a)+view[j+1]*Math.sin(a));
        circle.push(project(p.x+delta(0),p.y+.7+delta(3),p.s+delta(6)));
      }
      const extent=(list,k)=>Math.max(...list.map(a=>a[k]))-Math.min(...list.map(a=>a[k]));
      const aspect=list=>extent(list,0)/extent(list,1);
      return {w,h,pixels:[gl.drawingBufferWidth,gl.drawingBufferHeight],viewport:[...gl.getParameter(gl.VIEWPORT)],
        circle:aspect(circle),rider:aspect(rider),n:rider.length,dpr:devicePixelRatio,
        state:[p.time,p.s,p.x,p.score,yaw],scale:visualViewport.scale};
    };
    gl.uniform3fv=(l,v)=>{eye=v;vec(l,v)};
    window.runFrames=(n,stop)=>{
      // Väliruudut voi laskea myös ilman pikselien rasterointia hitaalla ohjelmistopiirrolla.
      gl.drawArrays=()=>{};
      try{
        for(let i=0;i<n;i++){
          if(i>=n-2)gl.drawArrays=draw;
          window.paint(window.stamp+=50);
          const p=window.watch?.();
          if((stop==='air'&&p?.air)||(stop==='land'&&!p?.air)||(stop==='end'&&p?.done))break;
        }
      }finally{gl.drawArrays=draw}
      window.paint(window.stamp+=4);
      const p=window.watch?.();
      if(!p)return {};
      return {yaw,roll:Math.atan2(view[3],view[4]),track:p.track,back:p.s-eye[2],x:p.x,s:p.s,lean:p.lean,t:p.time,v:p.v,
        id:p.id,rotation:p.rotation,arc:p.air?.arc,omega:p.air?.omega,log:p.air?.log,
        slip:p.slip,balance:p.balance,crash:p.crash,bonus:p.air?.bonus,timed:p.air?.timed,
        pose:p.pose,score:p.score,air:p.air?.total-p.air?.t,
        height:p.air?.height,done:p.done,last:p.last,err:gl.getError()};
    };
  });
  const advance=async(n=1,stop='')=>{
    const v=await page.evaluate(([n,s])=>runFrames(n,s),[n,stop]);
    assert.ok(!v.err,'WebGL-virhe '+v.err);
    assert.deepEqual(errors,[]);
    return v;
  };
  const button=async (id,gear='sled')=>{
    if(mobile)await page.tap('#'+id);else await page.click('#'+id);
    if(id==='start'&&gear)await button(gear);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done())));
  };
  const shot=async label=>{
    if(!shots)return;
    // Anna WebKitin vaihtaa kuvapuskuri myös käsin tahdistetun käännön jälkeen.
    if(!live)await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>{
      const delay=document.querySelector('#home').hidden?1:50;
      window.paint(window.stamp+=delay);
      requestAnimationFrame(()=>{window.paint(window.stamp+=delay);requestAnimationFrame(()=>done())});
    })));
    await page.screenshot({path:shots+'-'+label+'.png'});
  };
  async function checkLayout(){
    const layout=await page.evaluate(()=>{
      const body=document.scrollingElement,inner=el=>el.getBoundingClientRect();
      const clipped=[...document.querySelectorAll('button,a,#brand,#tools,#air,#result,#cue,#path,.panel,.tune input,#scoreBox,#speedBox')].filter(el=>{
        const r=inner(el);
        const panel=el.parentElement.closest('.panel');
        const scroll=panel&&panel.scrollHeight>panel.clientHeight&&getComputedStyle(panel).overflowY==='auto';
        return r.width&&(r.left<-1||r.right>innerWidth+1||!scroll&&(r.top<-1||r.bottom>innerHeight+1));
      }).map(el=>el.id||el.textContent);
      const taps=[...document.querySelectorAll('button,a[href]')].filter(el=>{
        const r=inner(el);return r.width&&(r.height<43.95||r.width<43.95);
      }).map(el=>el.id);
      return {scroll:[scrollX,scrollY,body.scrollWidth-innerWidth,body.scrollHeight-innerHeight],clipped,taps};
    });
    assert.deepEqual(layout,{scroll:[0,0,0,0],clipped:[],taps:[]},JSON.stringify(layout)+' '+JSON.stringify(page.viewportSize()));
  }
  return {page,advance,button,checkLayout,shot,errors};
}
async function desktop(b,url){
  const {page:p,advance:go,button,checkLayout,shot,errors}=await open(b,url,false,1440,900);
  await checkLayout();await shot('1440');
  if(!process.env.KUURA_URL){
    await p.waitForSelector('#fight[href]');
    assert.equal(await p.getAttribute('#fight','href'),'#lumisota');
    assert.equal(await p.getAttribute('#hockey','href'),'#talvilatka');
  }
  await p.setViewportSize({width:1280,height:720});await go();await checkLayout();await shot('1280');
  await button('guide');assert.match(await p.innerText('#info'),/W S/);await button('again');
  await button('start');const start=await go(20);await checkLayout();
  assert.equal(await p.locator('#hint').count(),0);
  await p.keyboard.down('j');assert.ok((await go(8)).yaw<start.yaw-.35);
  await p.keyboard.up('j');assert.ok(Math.abs((await go(12)).yaw-start.yaw)<.06);
  await p.keyboard.press('r');await go(20);
  await p.mouse.move(170,390);await p.mouse.down();await p.mouse.move(235,410);
  const right=await go(14);assert.ok(right.x>.5&&right.lean>.8);
  await p.mouse.move(110,410);const left=await go(13);
  assert.ok(left.lean<-.8&&left.x<right.x);
  await p.mouse.up();assert.ok(Math.abs((await go(9)).lean)<.02);
  await p.keyboard.press('Escape');await checkLayout();const paused=await go(20);
  assert.ok(await p.isVisible('#modal'));await button('helpPause');await button('again');await button('again');
  assert.ok((await go(10)).t>paused.t);
  await p.keyboard.press('r');
  const first=await go(220,'air');assert.ok(first.air>2);
  await p.mouse.move(953,320);await p.mouse.down();await p.mouse.move(953,406);
  const turn=await go(9);assert.ok(turn.omega[0]>6&&turn.height>1);
  await checkLayout();await shot('voltti');await go(11);await p.mouse.move(953,239);await go(2);await p.mouse.up();
  const clean=await go(55,'land');
  assert.equal(clean.last.value,390,JSON.stringify(clean.last));
  assert.match(await p.innerText('#result'),/Vauhti säilyi/);
  await go(130,'air');await p.keyboard.down('ArrowDown');await go(20);await p.keyboard.up('ArrowDown');
  await p.keyboard.down('ArrowUp');await go(2);await p.keyboard.up('ArrowUp');
  const repeat=await go(80,'land');
  assert.deepEqual([clean.last.log[0].reward,repeat.last.log[0].reward],[340,222]);
  await go(160,'air');await p.keyboard.press('Space');assert.ok((await go(6)).pose>.95);
  const eagle=await go(98,'land');assert.equal(eagle.last.log[0].key,'tap');
  const long=await go(190,'air');assert.ok(long.air>4);
  await p.keyboard.down('q');await go(30);
  const mid=await go(10);await p.keyboard.up('q');assert.ok(mid.log.length>=1&&mid.omega[1]<-6);
  await p.keyboard.down('e');await go(2);await p.keyboard.up('e');
  const double=await go(166,'land');assert.equal(double.last.log.length,2);
  assert.deepEqual(double.last.log.map(l=>l.reward),[230,150]);
  await shot('osuma');
  const finish=await go(2300,'end');
  assert.ok(finish.done&&!finish.crash&&finish.score>900,JSON.stringify(finish));
  await checkLayout();await shot('maali');assert.ok(await p.isVisible('#again'));
  await button('secondary');await button('again');assert.equal(await p.innerText('#heading'),'Uusi ennätys!');
  await button('again');const restart=await go(2);assert.ok(restart.s<.1&&restart.score===0);
  await p.keyboard.down('ArrowLeft');const key=await go(42);await p.keyboard.up('ArrowLeft');
  const drift=await go(5);assert.ok(key.x< -1&&drift.x<key.x&&drift.track<key.track*.75&&drift.slip<0);
  const rescue=async reduced=>{
    await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
    await p.keyboard.press('r');await go(220,'air');
    await p.keyboard.down('ArrowLeft');await go(3);await p.keyboard.up('ArrowLeft');
    await p.keyboard.down('ArrowRight');await go(2);await p.keyboard.up('ArrowRight');
    const hard=await go(58,'land');
    assert.equal(hard.balance?.side,-1,JSON.stringify(hard));
    assert.match(await p.innerText('#result'),/vasemmalle/);
    return go(1);
  };
  const tilted=await rescue(false);
  await p.keyboard.down('ArrowLeft');const saved=await go(11);await p.keyboard.up('ArrowLeft');
  assert.ok(!saved.balance&&saved.last.saved&&!saved.crash);
  assert.match(await p.innerText('#result'),/Pelastettu/);await shot('pelastus');
  const still=await rescue(true);
  assert.ok(Math.abs(tilted.roll)>.03&&Math.abs(still.roll)<.0001);
  assert.equal(still.last.after,tilted.last.after);
  await p.keyboard.down('ArrowRight');const failed=await go(46,'end');await p.keyboard.up('ArrowRight');
  assert.ok(failed.crash&&failed.score===0&&failed.done);
  assert.match(await p.innerText('#info'),/hylätty/);await shot('kaatuminen');
  await p.emulateMedia({reducedMotion:'no-preference'});await button('again');
  const retry=await go(4);assert.ok(!retry.crash&&retry.s<.2&&retry.id==='sled');
  console.log('Pelastettu ja kaaduttu samalla kulmalla',tilted.last.degrees,
    'keinahdus, normaali / vähennetty',Math.round(57.296*tilted.roll),Math.round(57.296*still.roll));
  await button('pause');await button('back');await go(1);await checkLayout();
  const record=await p.innerText('#best');assert.ok(record.includes(String(finish.score).slice(-3)));
  await button('guide');await button('settings');
  const sliders=['steer','camera','distance','follow'];
  const values=()=>Promise.all(sliders.map(k=>p.inputValue('#'+k)));
  assert.deepEqual(await values(),['3','3','3','4']);
  for(const k of sliders)await p.locator('#'+k).press('End');
  await button('again');await button('start');const far=await go(20);
  assert.ok(far.back>start.back+1);
  await p.mouse.move(911,400);await p.mouse.down();await p.mouse.move(975,400);
  const look=await go(9);await p.mouse.up();
  assert.ok(look.yaw>far.yaw+.39&&Math.abs(look.lean)<.01);
  await p.mouse.move(110,290);await p.mouse.down();await p.mouse.move(142,290);
  const sensitive=await go(9);await p.mouse.up();
  await button('pause');
  assert.deepEqual(await values(),['5','5','5','5']);
  for(const k of sliders)await p.locator('#'+k).press('Home');
  await button('secondary');const near=await go(20);
  assert.ok(near.back<start.back-.7);
  await p.mouse.move(911,400);await p.mouse.down();await p.mouse.move(975,400);
  assert.ok((await go(9)).yaw<look.yaw-.16);await p.mouse.up();
  await p.mouse.move(110,290);await p.mouse.down();await p.mouse.move(142,290);
  assert.ok((await go(9)).lean<sensitive.lean-.24);await p.mouse.up();
  await button('pause');await button('back');await button('guide');await button('settings');
  assert.deepEqual(await values(),['1','1','1','1']);
  await button('settings');
  await button('again');await button('start');
  for(const [dir,gentle,count] of [[1,true,505],[-1,false,960],[1,false,960]]){
    await p.keyboard.press('r');
    const key=dir>0?'ArrowRight':'ArrowLeft';
    if(gentle)await p.keyboard.down('Shift');
    await p.keyboard.down(key);
    const ride=await go(count);
    assert.ok(dir*ride.x>(gentle?95:310)&&dir*ride.yaw>(gentle?.14:.62),JSON.stringify(ride));
    assert.ok(Math.abs(ride.yaw-ride.track)<.14);
    console.log('Linja s, x, suunta, kamera',...[ride.s,ride.x,ride.track*57.296,ride.yaw*57.296].map(Math.round));
    await shot(gentle?'loiva':dir>0?'ita':'lansi');
    await p.keyboard.up(key);if(gentle)await p.keyboard.up('Shift');
  }
  for(const [setting,limit] of [['Home',.55],['End',.05]]){
    await button('pause');await p.locator('#follow').press(setting);await button('secondary');
    await p.keyboard.down('ArrowRight');const v=await go(70);await p.keyboard.up('ArrowRight');
    if(setting==='Home')assert.ok(v.yaw>0&&v.yaw<limit);
    else assert.ok(Math.abs(v.yaw-v.track)<limit);
  }
  await button('pause');
  for(const k of sliders)await p.locator('#'+k).press('Home');
  await p.reload();assert.equal(await p.innerText('#best'),record);
  await button('guide');await button('settings');
  assert.deepEqual(await values(),['1','1','1','1']);
  await button('settings');assert.deepEqual(await values(),['3','3','3','4']);
  console.log('Kameran etäisyys, sivukatselu, herkkyydet, tallennus ja palautus OK');
  assert.deepEqual(errors,[]);await p.close();
  console.log('Hiiri, näppäimistö, temput, tauko, maali, uusinta ja ennätys OK',finish.score,
    'p. Takavoltit alastuloineen',clean.last.value,repeat.last.value);
}
async function mobile(b,url){
  const {page:p,advance:go,button,checkLayout,shot,errors}=await open(b,url,true,844,390);
  for(const [width,height]of [[390,844],[320,568],[568,320],[844,390]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    await go(4);await checkLayout();
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>{
      window.paint(window.stamp+=60);
      requestAnimationFrame(()=>{window.paint(window.stamp+=60);requestAnimationFrame(()=>done())});
    })));
    await shot('alku-'+width);
    await button('guide');await checkLayout();await button('settings');await checkLayout();await shot('saadot-'+width);await button('again');
    await button('start');await go(20);await checkLayout();await shot('ajo-'+width);
    await button('pause');await checkLayout();await button('back');
  }
  const inset=await p.addStyleTag({content:':root{--left:59px;--right:59px;--bottom:21px}'});
  await checkLayout();await button('start');await go(10);await checkLayout();
  const bounds=await p.evaluate(()=>{
    const box=id=>document.getElementById(id).getBoundingClientRect();
    return [box('pause').right,box('scoreBox').left,box('path').bottom];
  });
  assert.ok(bounds[0]<=785&&bounds[1]>=59&&bounds[2]<=369);
  await inset.evaluate(el=>el.remove());
  const cdp=kit?null:await p.context().newCDPSession(p);
  const send=async(type,...points)=>{
    if(cdp)return cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    await p.evaluate(({type,points})=>{
      const c=document.querySelector('canvas'),old=window.held||{};
      const end=type==='touchEnd'||type==='touchCancel';
      if(end)points=Object.values(old);
      for(const pt of points){
        const {id,x,y}=pt,name=end?(type==='touchCancel'?'pointercancel':'pointerup'):old[id]?'pointermove':'pointerdown';
        c.dispatchEvent(new PointerEvent(name,{clientX:x,clientY:y,pointerId:id,
          isPrimary:id===1,pointerType:'touch',buttons:end?0:1,cancelable:true,bubbles:true}));
        old[id]=pt;
      }
      window.held=end?{}:old;
    },{type,points});
  };
  const a={id:1,x:106,y:240},z={id:2,x:680,y:213};
  // Sama lasku ja sama pysäytetty testihetki joka asennossa, ei pelitilan kirjoituksia.
  let base;
  const rotations=[];
  for(const [width,height] of [[844,390],[390,844],[568,320],[320,568],[844,390]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    const m=await p.evaluate(()=>window.proportions());
    if(!base)base=m;
    assert.deepEqual(m.state,base.state);
    assert.deepEqual([Math.round(m.w),Math.round(m.h)],[width,height]);assert.deepEqual(m.viewport,[0,0,...m.pixels]);
    assert.ok(m.n>500&&m.rider>.2&&m.rider<2,JSON.stringify(m));
    assert.ok(Math.abs(m.pixels[0]/m.pixels[1]*height/width-1)<.004);
    assert.ok(Math.abs(m.circle-1)<.001&&Math.abs(m.rider/base.rider-1)<.03,JSON.stringify(m));
    assert.ok(Math.abs(m.scale-1)<.001);
    rotations.push([width,height,+m.rider.toFixed(4),+m.circle.toFixed(5)]);
    await checkLayout();
  }
  console.log('Kesken laskun, DPR',base.dpr,'leveys, korkeus, kuski ja ympyrä',rotations);
  if(cdp){
    const sizes=[];
    for(const dpr of [1,3,2]){
      await cdp.send('Emulation.setDeviceMetricsOverride',{
        width:844,height:390,mobile:true,deviceScaleFactor:dpr,
        screenOrientation:{type:'landscapePrimary',angle:90}
      });
      await p.waitForFunction(d=>devicePixelRatio===d,dpr);
      const m=await p.evaluate(()=>window.proportions());
      assert.deepEqual(m.state,base.state);
      assert.ok(Math.abs(m.circle-1)<.001&&Math.abs(m.rider/base.rider-1)<.001);
      sizes.push(m.pixels);
    }
    assert.ok(sizes[0][0]<sizes[2][0]&&sizes[1][0]>=sizes[2][0]);
    assert.deepEqual(sizes[2],base.pixels);
    console.log('DPR 1 → 3 → 2, piirtopuskurit',sizes);
  }
  for(let i=0;i<3;i++)await p.touchscreen.tap(530,136);
  const stopped=await p.evaluate(()=>['gesturestart','gesturechange','gestureend','dblclick'].every(k=>
    !document.querySelector('canvas').dispatchEvent(new Event(k,{bubbles:true,cancelable:true}))));
  assert.ok(stopped);
  await send('touchStart',{...a,x:330},{...z,x:510});
  await send('touchMove',a,z);await send('touchEnd');
  assert.ok(await p.evaluate(()=>Math.abs(visualViewport.scale-1)<.001));
  await p.setViewportSize({width:568,height:320});await go(1);
  await button('pause');await checkLayout();await shot('tauko');
  await p.locator('#steer').press('End');
  const panel=p.locator('.panel');
  assert.ok(await panel.evaluate(el=>el.scrollHeight>el.clientHeight));
  if(cdp){
    const f={id:1,x:116,y:267};
    await send('touchStart',f);
    for(let i=1;i<=8;i++)await send('touchMove',{...f,y:f.y-i*25});
    await send('touchEnd');
  }else{
    // Mobiili-WebKitin Playwright ei tue hiiren rullaa eikä raahaavaa Touch API:a.
    assert.ok(await panel.evaluate(el=>getComputedStyle(el).touchAction.includes('pan-y')));
    await panel.evaluate(el=>el.scrollBy(0,180));
  }
  await p.waitForFunction(()=>document.querySelector('.panel').scrollTop>10);
  await panel.evaluate(el=>el.scrollTop=el.scrollHeight);
  await p.locator('#distance').press('End');
  await p.touchscreen.tap(10,145);
  assert.ok(await p.isHidden('#modal'));
  const dismissed=await go(6);
  assert.ok(!dismissed.pose&&Math.abs(dismissed.lean)<.02&&dismissed.t>base.state[0]);
  await button('pause');
  assert.deepEqual(await p.locator('.tune input').evaluateAll(list=>list.map(el=>el.value)),['5','3','4','5']);
  await p.setViewportSize({width:844,height:390});
  await button('settings');await button('secondary');await go(10);
  console.log('Vieritys, sulkeminen asetukset säilyttäen, kolmoisnapautus ja zoomin rajaus OK');
  await send('touchStart',a,z);await send('touchMove',{...a,x:172},{...z,x:558});
  const main=await go(24);assert.ok(main.x>.45&&main.lean>.75&&main.yaw<main.track-.55);
  await send('touchCancel');const coasting=await go(5);
  assert.ok(coasting.track>main.track*.7&&coasting.x>main.x);
  await button('pause');await button('secondary');
  await go(40);await send('touchStart',z);await send('touchMove',{...z,x:775});
  const glance=await go(180,'air');assert.ok(glance.yaw>.37&&glance.air>1.8);
  await send('touchMove',{...z,x:532});assert.ok((await go(6)).omega.every(v=>v===0));
  await send('touchCancel');await checkLayout();await button('pause');await button('secondary');
  const launch=await go(113);
  assert.ok(launch.s>54&&launch.s<58,'ponnistuspaikka '+launch.s);
  await p.touchscreen.tap(645,205);
  const pop=await go(15,'air');assert.ok(pop.timed&&pop.bonus>5&&pop.air>2.9);
  await send('touchStart',z);await send('touchMove',{...z,x:z.x+90});
  const spinning=await go(33);assert.equal(spinning.log.length,1);assert.ok(spinning.omega[1]>6);
  await go(7);await send('touchMove',{...z,x:z.x-90});await go(1);await send('touchEnd');
  const stop=await go(15);assert.ok(Math.abs(stop.omega[1])<.001);
  const two=await go(30,'land');
  assert.ok(!two.crash&&two.last.log.length===2&&two.last.peak>13);
  console.log('Ponnistus, kaksi kierrosta',two.last.peak.toFixed(2),two.last.log.map(m=>m.reward));
  await button('pause');await button('secondary');
  const twist=async dir=>{
    await send('touchStart',z);await send('touchMove',{...z,x:z.x+dir*87});
  };
  await go(210,'air');
  await twist(1);const pulse=await go(6);
  await send('touchMove',{...z,x:z.x-87});const braked=await go(4);await send('touchEnd');
  assert.ok(pulse.omega[1]>6.2&&Math.abs(braked.omega[1])<.001);
  // Pelkkä pysäytys jättää laskijan poikittain eikä oikaise alastuloon.
  const stuck=await go(52,'land');assert.ok(stuck.crash&&stuck.last.degrees>90);
  await go(32,'end');await button('again');
  for(const id of ['sled','board','skis']){
    await button('games');await button('start',id);
    await go(210,'air');await twist(1);const initial=await go(6);await send('touchEnd');
    const coast=await go(4);
    assert.ok(initial.omega[1]>6.2&&coast.omega[1]>.72*initial.omega[1]&&coast.arc[1]>braked.arc[1]+.6);
    await twist(-1);const reversed=await go(13);
    assert.ok(reversed.omega[1]<-5);
    await send('touchMove',{...z,x:z.x+87});await go(1);await send('touchEnd');
    const recovered=await go(56,'land');
    console.log(id,'vapaa / pysäytetty / korjattu',coast.omega[1].toFixed(2),braked.omega[1].toFixed(2),recovered.last.degrees+'°');
    assert.ok(recovered.last.grade===2&&!recovered.crash&&!recovered.last.log.length);
    await button('pause');await button('secondary');await go(210,'air');
    await send('touchStart',a);await send('touchMove',{...a,x:a.x-82});await go(3);
    await send('touchMove',{...a,x:a.x+82});await go(1);await send('touchEnd');
    const unsteady=await go(60,'land');assert.equal(unsteady.balance?.side,-1);
    await send('touchStart',a);await send('touchMove',{...a,x:a.x-75});
    const upright=await go(12);await send('touchEnd');
    assert.ok(upright.last.saved&&!upright.crash&&!upright.balance);
  }
  await button('pause');await button('secondary');await go(230,'air');
  await send('touchStart',z);await send('touchMove',{...z,y:z.y-81});
  await go(10);await send('touchMove',{...z,y:z.y+81});await go(1);await send('touchEnd');
  const failed=await go(55,'land');assert.ok(failed.crash&&failed.last.degrees>155);
  await go(8);await shot('ryna');await go(30,'end');await checkLayout();
  assert.equal(await p.innerText('#heading'),'Kaatuminen');
  await button('again');await go(6);await button('games');
  await button('start','');await checkLayout();await button('kitBack');
  const totals=[];
  for(const id of ['sled','board','skis']){
    await button('start','');await checkLayout();await shot('valinta-'+id);
    await button(id);const ride=await go(31);assert.equal(ride.id,id);
    await shot('lasku-'+id);
    const air=await go(200,'air');assert.ok(air.air>2);
    await p.setViewportSize({width:320,height:568});await go(2);await checkLayout();
    await button('pause');await p.touchscreen.tap(313,233);
    assert.ok(await p.isHidden('#modal'));
    const paused=await go(1);assert.ok(paused.air&&paused.pose===0&&paused.score===0);
    await shot('pysty-'+id);
    await p.setViewportSize({width:844,height:390});const same=await go(1);
    assert.ok(same.s>=paused.s&&same.id===id&&same.air>1.7);
    await send('touchStart',a,z);
    await send('touchMove',{...a,x:a.x-67},{...z,y:z.y+81});
    const diag=await go(8);
    assert.ok(diag.omega[0]>4&&diag.omega[2]>4&&Math.abs(diag.omega[1])<.01);
    await checkLayout();await shot('viisto-'+id);await go(12);
    await send('touchMove',{...a,x:a.x+67},{...z,y:z.y-81});await go(2);await send('touchEnd');
    const result=await go(59,'land');assert.equal(result.last.log[0]?.key,'diagonal',JSON.stringify(result));
    assert.equal(result.last.grade,2);assert.equal(result.score,460);
    await go(145,'air');await p.touchscreen.tap(z.x,z.y);
    const open=await go(6);assert.ok(open.pose>.93);
    const bird=await go(78,'land');assert.equal(bird.last.log[0]?.key,'tap');
    const finish=await go(2300,'end');
    assert.ok(finish.done&&!finish.crash&&finish.score>=460,JSON.stringify(finish));
    totals.push(finish.score);
    await checkLayout();await button('again');
    const next=await go(5);assert.ok(next.id===id&&next.score===0&&next.s<.4);
    await button('games');
  }
  await p.reload();await button('start','');
  const records=await p.locator('#kit small').evaluateAll(nodes=>nodes.map(n=>Number(n.innerText.replace(/\D/g,''))));
  assert.deepEqual(records,totals);
  console.log('Kolme välinettä maaliin, uusinta ja ennätykset',totals);
  for(const id of ['rattikelkka','lumilauta','minisukset']){
    await p.goto(url+'#'+id);await p.reload();
    assert.ok(await p.isVisible('#pause'));await button('games');
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log(kit?'WebKit PointerEvent':'Chromium CDP','kaksi sormea, suunnan säilyminen, vinovoltti, vastakierto, kaatuminen, kääntö ilmassa ja suorat linkit OK');
}
async function realtime(b,url){
  const {page:p,button,shot,errors}=await open(b,url,true,844,390);
  await button('start');
  const start=Date.now();
  await p.waitForSelector('#air:not([hidden])');
  await p.touchscreen.tap(695,245);await p.waitForSelector('#result:not([hidden])');
  assert.match(await p.innerText('#result'),/Kotka/);
  const fps=await p.evaluate(()=>new Promise(resolve=>{
    let n=0,t0=performance.now();
    requestAnimationFrame(function f(t){n++;if(t-t0>4000)resolve(Math.round(1000*n/(t-t0)));else requestAnimationFrame(f)});
  }));
  await p.waitForSelector('#again:visible',{timeout:240000});await shot('reaalimaali');
  const score=await p.innerText('#info');assert.match(score,/Huippunopeus/);
  await button('again');await p.waitForSelector('#pause:visible');
  assert.deepEqual(errors,[]);await p.close();
  console.log('Selaimen kellolla koko lasku ja uusinta',score,'todellinen aika',Math.round((Date.now()-start)/1000),'s, otos',fps,'rAF/s');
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
    console.log(browser.browserType().name(),url);
    if(live)await realtime(browser,url);
    else{await mobile(browser,url);await desktop(browser,url)}
  } finally {await browser?.close();host.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
