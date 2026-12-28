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
  const page=await b.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile});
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
    gl.uniformMatrix3fv=(l,t,v)=>{yaw=Math.atan2(v[2],v[8]);matrix(l,t,v)};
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
      return {yaw,back:p.s-eye[2],x:p.x,s:p.s,lean:p.lean,trim:p.trim,t:p.time,v:p.v,move:p.move?.id,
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
      const clipped=[...document.querySelectorAll('button,a,#brand,#tools,#air,#result,#cue,#path,.tune input,#scoreBox,#speedBox')].filter(el=>{
        const r=inner(el);
        return r.width&&(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1);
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
    assert.equal(await p.getAttribute('#fight','href'),'../lumisota/');
    assert.equal(await p.getAttribute('#hockey','href'),'../talvilatka/');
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
  await button('pause');await button('back');await go(1);await checkLayout();
  const record=await p.innerText('#best');assert.ok(record.includes(String(finish.score).slice(-3)));
  await button('guide');await button('settings');
  const sliders=['steer','camera','distance'];
  const values=()=>Promise.all(sliders.map(k=>p.inputValue('#'+k)));
  assert.deepEqual(await values(),['3','3','3']);
  for(const k of sliders)await p.locator('#'+k).press('End');
  await button('again');await button('start');const far=await go(20);
  assert.ok(far.back>start.back+1);
  await p.mouse.move(911,400);await p.mouse.down();await p.mouse.move(975,400);
  const look=await go(9);await p.mouse.up();
  assert.ok(look.yaw>far.yaw+.39&&Math.abs(look.lean)<.01);
  await p.mouse.move(110,290);await p.mouse.down();await p.mouse.move(142,290);
  const sensitive=await go(9);await p.mouse.up();
  await button('pause');await button('settings');
  assert.deepEqual(await values(),['5','5','5']);
  for(const k of sliders)await p.locator('#'+k).press('Home');
  await button('again');await button('secondary');const near=await go(20);
  assert.ok(near.back<start.back-1);
  await p.mouse.move(911,400);await p.mouse.down();await p.mouse.move(975,400);
  assert.ok((await go(9)).yaw<look.yaw-.16);await p.mouse.up();
  await p.mouse.move(110,290);await p.mouse.down();await p.mouse.move(142,290);
  assert.ok((await go(9)).lean<sensitive.lean-.24);await p.mouse.up();
  await p.reload();assert.equal(await p.innerText('#best'),record);
  await button('guide');await button('settings');
  assert.deepEqual(await values(),['1','1','1']);
  await button('settings');assert.deepEqual(await values(),['3','3','3']);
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
  await send('touchStart',a,z);await send('touchMove',{...a,x:172},{...z,x:558});
  const main=await go(24);assert.ok(main.x>.45&&main.lean>.75&&main.yaw<0);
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
  await p.setViewportSize({width:844,height:390});await go(5);
  await go(19);await send('touchStart',z);await send('touchMove',{...z,y:307});await send('touchEnd');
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
    else{await desktop(browser,url);await mobile(browser,url)}
  } finally {await browser?.close();host.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
