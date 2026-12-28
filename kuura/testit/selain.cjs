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
    Rinne.fresh=()=>{const p=factory();window.watch=()=>p;return p};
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
      return {yaw,roll:Math.atan2(view[3],view[4]),track:p.track,back:p.s-eye[2],x:p.x,s:p.s,lean:p.lean,trim:p.trim,t:p.time,v:p.v,move:p.move?.id,
        spin:p.spin,flip:p.flip,pose:p.pose,score:p.score,air:p.air?.total-p.air?.t,
        height:p.air?.height,done:p.done,last:p.last,err:gl.getError()};
    };
  });
  const advance=async(n=1,stop='')=>{
    const v=await page.evaluate(([n,s])=>runFrames(n,s),[n,stop]);
    assert.ok(!v.err,'WebGL-virhe '+v.err);
    assert.deepEqual(errors,[]);
    return v;
  };
  const button=async id=>{
    if(mobile)await page.tap('#'+id);else await page.click('#'+id);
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
  const first=await go(220,'air');assert.ok(first.air>1.8);
  await p.mouse.move(953,320);await p.mouse.down();await p.mouse.move(966,404);await p.mouse.up();
  const turn=await go(9);assert.equal(turn.move,'down');assert.ok(turn.flip>2&&turn.height>1);
  await checkLayout();await shot('voltti');
  const clean=await go(55,'land');assert.equal(clean.last.value,390);assert.match(await p.innerText('#result'),/Vauhti säilyi/);
  await go(130,'air');await p.keyboard.press('ArrowDown');const repeat=await go(70,'land');
  assert.ok(repeat.last.value>50&&repeat.last.value<390);
  await go(110,'air');await p.keyboard.press('Space');assert.ok((await go(6)).pose>.95);
  assert.equal((await go(48,'land')).last.value,200);
  const long=await go(170,'air');assert.ok(long.air>2);
  await p.keyboard.press('q');assert.ok((await go(8)).spin< -2);
  await go(8);await p.keyboard.press('e');assert.ok((await go(7)).spin>2);
  const double=await go(80,'land');assert.equal(double.last.log.length,2);
  await go(200,'air');await p.keyboard.press('ArrowUp');assert.ok((await go(6)).flip<0);
  await go(60,'land');
  const finish=await go(2200,'end');
  assert.equal(finish.done,true);assert.ok(finish.score>1300);
  await checkLayout();await shot('maali');assert.ok(await p.isVisible('#again'));
  await button('secondary');await button('again');assert.equal(await p.innerText('#heading'),'Uusi ennätys!');
  await button('again');const restart=await go(2);assert.ok(restart.s<.1&&restart.score===0);
  await p.keyboard.down('ArrowLeft');const key=await go(42);await p.keyboard.up('ArrowLeft');assert.ok(key.x< -1);
  await p.keyboard.press('r');await go(210,'air');
  await p.keyboard.down('s');await go(33);const hard=await go(30,'land');await p.keyboard.up('s');
  assert.equal(hard.last.grade,0);assert.ok(hard.v<clean.v*.7);
  assert.match(await p.innerText('#result'),/42 %/);await shot('kova');
  const swing=await go(1);
  assert.ok(Math.abs(swing.roll)>.018&&Math.abs(swing.last.skew)>.3);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.keyboard.press('r');await go(210,'air');await p.keyboard.down('s');
  await go(33);await go(30,'land');await p.keyboard.up('s');
  const still=await go(1);
  assert.equal(still.last.grade,0);assert.ok(Math.abs(still.roll)<.0001);
  assert.equal(still.last.after,hard.last.after);
  await p.emulateMedia({reducedMotion:'no-preference'});
  console.log('Kameran kallistus alastulossa ja vähennetyllä liikkeellä',
    (swing.roll*57.296).toFixed(1),(still.roll*57.296).toFixed(1));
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
    'p. Kaksi takavolttia eri hypyissä',clean.last.value,repeat.last.value);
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
  assert.ok(!dismissed.move&&Math.abs(dismissed.lean)<.02&&dismissed.t>base.state[0]);
  await button('pause');
  assert.deepEqual(await p.locator('.tune input').evaluateAll(list=>list.map(el=>el.value)),['5','3','4','5']);
  await p.setViewportSize({width:844,height:390});
  await button('settings');await button('secondary');await go(10);
  console.log('Vieritys, sulkeminen asetukset säilyttäen, kolmoisnapautus ja zoomin rajaus OK');
  await send('touchStart',a,z);await send('touchMove',{...a,x:172},{...z,x:558});
  const main=await go(24);assert.ok(main.x>.45&&main.lean>.75&&main.yaw<main.track-.55);
  await send('touchCancel');await button('pause');await button('secondary');
  await go(40);await send('touchStart',z);await send('touchMove',{...z,x:775});
  const glance=await go(180,'air');assert.ok(glance.yaw>.37&&glance.air>1.8);
  await send('touchMove',{...z,x:532});assert.ok(!(await go(6)).move);
  await send('touchCancel');assert.ok(Math.abs((await go(11)).lean)<.05);
  await checkLayout();await button('pause');await button('secondary');
  for(const [id,dx,dy]of [['up',0,-88],['down',0,84],['left',-93,0],['right',83,0],['tap',0,0]]){
    const air=await go(220,'air');assert.ok(air.air>1.8);
    await send('touchStart',a,z);
    if(dx||dy){
      await send('touchMove',{...a,y:279},{...z,x:z.x+dx,y:z.y+dy});
      const v=await go(4);assert.ok(v.trim>.32,'vasemman sormen kallistus');assert.equal(v.move,id);
      await send('touchMove',a,{...z,x:z.x+dx,y:z.y+dy});
    }
    await send('touchEnd');
    const v=await go(4);assert.equal(v.move,id);await checkLayout();await shot('ilma-'+id);
    const land=await go(60,'land');assert.equal(land.last.log[0].id,id);assert.equal(land.last.grade,2);
    await checkLayout();await button('pause');await button('secondary');
  }
  await p.setViewportSize({width:320,height:568});await go(6);await checkLayout();
  const air=await go(200,'air');assert.ok(air.air>1.75);
  await go(12);await checkLayout();await shot('pysty-ilma');
  await button('pause');await p.touchscreen.tap(313,233);
  assert.ok(await p.isHidden('#modal'));
  const afterTap=await go(1);
  assert.ok(afterTap.air&&!afterTap.move&&afterTap.score===0);
  await p.setViewportSize({width:844,height:390});await go(5);
  await go(18);await send('touchStart',z);await send('touchMove',{...z,y:307});await send('touchEnd');
  const late=await go(30,'land');assert.equal(late.last.missed,true);assert.equal(late.score,0);
  assert.match(await p.innerText('#result'),/kesken/);await checkLayout();
  await button('pause');await button('back');
  await p.goto(url+'#rattikelkka');await p.reload();
  assert.ok(await p.isVisible('#pause'));assert.deepEqual(errors,[]);
  await p.close();console.log(kit?'WebKit PointerEvent':'Chromium CDP','kaksi sormea, peruutus, neljä pyyhkäisyä, kotka, myöhäinen temppu, kääntö ja suora pelilinkki OK');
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
