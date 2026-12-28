'use strict';
// Aja sivu sen normaalista hakemisto-osoitteesta. Testi käyttää näkyviä painikkeita,
// osoitineleitä ja näppäimistöä. Peliin ei ole lisätty testitilaa tai ohituksia.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const pw=require('playwright');
const sizes=[[320,568],[390,844],[568,320],[844,390],[1280,720],[1440,900]];
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const route='/P-iv-kartta/lumisota/';
const server=http.createServer((req,res)=>{
  if(req.url===route){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)}
  else{res.writeHead(404);res.end()}
});
async function check(browser,type,url,width,height){
  const mobile=width<1000;
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'fi-FI'});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  page.setDefaultTimeout(25000);
  const el=sel=>page.locator(sel);
  async function checkTarget(sel){
    await el(sel).waitFor({state:'visible'});
    assert(await el(sel).evaluate(b=>{
      const r=b.getBoundingClientRect();
      return r.width>=44&&r.height>=44&&r.x>=-.5&&r.y>=-.5&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5
        &&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),sel+' on liian pieni, peitossa tai ruudun ulkopuolella');
  }
  async function press(sel){
    await checkTarget(sel);
    if(mobile)await el(sel).tap();else await el(sel).click();
  }
  async function back(container){
    const sel=container+' a[href="../kuura/"]';
    await checkTarget(sel);
    assert.equal(await el(sel).evaluate(a=>a.href),new URL('../kuura/',url).href);
  }
  try{
    assert((await page.goto(url)).ok());
    await back('#menu');
    await page.evaluate(()=>localStorage.setItem('testi:toinen','tallessa'));
    if(width===320){
      await page.setViewportSize({width,height:480});await back('#menu');await checkTarget('#roam');
      assert(await el('#title h1').evaluate(h=>h.getBoundingClientRect().top>=document.querySelector('.back').getBoundingClientRect().bottom));
      await page.setViewportSize({width,height});
    }
    await press('#help');await press('#go');
    await press('#start');await back('#hud');await checkTarget('#pause');
    assert.equal(await el('#clock').innerText(),'1:00');
    await press('#camera');assert.equal(await el('#camera span').innerText(),'M');
    await press('#camera');assert.equal(await el('#camera span').innerText(),'A');
    if(type==='chromium'&&width===844){
      const session=await page.context().newCDPSession(page);
      const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
      const L={id:1,x:167,y:273},R={id:2,x:675,y:277};
      // Paluu vedon lähtöön ja irrotus ei aloita peliä.
      await send('touchStart',R);await send('touchMove',{...R,y:207});
      await send('touchMove',R);await send('touchEnd');
      await page.waitForTimeout(1200);assert.equal(await el('#clock').innerText(),'1:00');
      await send('touchStart',L);await send('touchMove',{...L,y:219});
      await send('touchStart',{...L,y:219},R);
      await send('touchMove',{...L,y:219},{...R,y:206});
      await send('touchEnd',{...L,y:219});await send('touchEnd');
    }else if(mobile)await page.touchscreen.tap(Math.round(width*.78),Math.round(height*.63));
    else{
      await page.keyboard.down('w');await page.waitForTimeout(250);await page.keyboard.up('w');
      await page.mouse.click(width*.51,height*.28);await page.keyboard.press('Space');
    }
    await page.waitForFunction(()=>document.querySelector('#clock').innerText!=='1:00');
    await press('#pause');await back('#overlay');
    const before=await el('#clock').textContent();
    await press('#guide');await press('#go');
    assert.equal(await el('#clock').textContent(),before);
    await press('#go');
    if(width===390){
      await page.setViewportSize({width:844,height:390});await checkTarget('#pause');await back('#hud');
      await page.setViewportSize({width,height});await checkTarget('#pause');await back('#hud');
    }
    if(width===568&&type==='webkit'){
      await el('#heading').waitFor({state:'visible',timeout:120000});
      assert.equal(await el('#go').innerText(),'Uusi peli');
      assert.match(await el('#summary').innerText(),/Omia osumia/);
      await press('#go');
      assert.equal(await el('#clock').innerText(),'1:00');
      assert.equal(await el('#blue').innerText(),'0');assert.equal(await el('#red').innerText(),'0');
    }
    await press('#pause');await press('#home');await back('#menu');
    if(type==='chromium'&&width===844){
      // Katso normaalin käynnistyksen tilaa muuttamatta peliä tai sen kelloa.
      await page.evaluate(()=>{
        const create=Snow.game;
        Snow.game=(...args)=>{
          Snow.game=create;
          const g=create(...args);window.observe=()=>g;
          return g;
        };
      });
      await press('#roam');await press('#pause');await press('#settings');
      await press('#camMode');
      await el('#split').press('End');await el('#steer').press('End');
      await press('#go');await press('#go');
      // Alueen laajennus 65 prosenttiin. Liike alkaa oletusrajan oikealta puolelta.
      const session=await page.context().newCDPSession(page);
      const move=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
      await move('touchStart',{id:1,x:470,y:267});await move('touchMove',{id:1,x:490,y:267});
      await page.waitForFunction(()=>observe().players[0].x>.41);
      const walk=await page.evaluate(()=>[observe().cam.a,observe().players[0].pace]);
      await move('touchEnd');
      assert.equal(walk[0],0);
      assert(walk[1]>3.25&&walk[1]<3.5);
      await page.touchscreen.tap(470,246);
      await page.waitForFunction(()=>Math.abs(observe().cam.a-Math.PI/2)<.001);
      await press('#pause');await press('#settings');await press('#defaults');
      await press('#go');await press('#home');
    }
    if(width===390||width===320||width===568){
      if(width===320)await page.setViewportSize({width,height:480});
      await press('#roam');
      assert.equal(await el('#clock').innerText(),'Vapaa');
      assert.equal(await el('#map').getAttribute('data-area'),'Kivitori');
      await press('#pause');await press('#settings');
      for(const button of ['#camMode','#mapMode','#defaults','#go'])await checkTarget(button);
      if(width===390){
        await press('#camMode');await press('#mapMode');
        const settings={pitch:45,zoom:18,rate:4,cone:0,steer:4,split:65};
        for(const [key,v] of Object.entries(settings)){
          const input=el('#'+key);
          await input.press(v===Number(await input.getAttribute('min'))?'Home':'End');
          assert.equal(Number(await input.inputValue()),v);
        }
        const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lumisota:ohjaus:1')));
        assert.deepEqual(await saved(),{...settings,manual:true,mini:2});
        await page.reload();
        await press('#roam');await checkTarget('#camera');
        assert.equal(await el('#camera span').innerText(),'M');
        assert(await el('#map.large').isVisible());
        if(type==='webkit'){
          await page.keyboard.down('s');
          try{await el('#map[data-area="Kauppakuja"]').waitFor({state:'visible',timeout:55000})}
          finally{await page.keyboard.up('s')}
          assert.equal(await el('#clock').innerText(),'Vapaa');
        }
        await press('#pause');await press('#settings');
        for(const [key,v] of Object.entries(settings))assert.equal(Number(await el('#'+key).inputValue()),v);
        await press('#mapMode');await press('#go');await press('#go');
        assert(await el('#map').isHidden());
        await press('#pause');await press('#settings');
        await press('#defaults');
        assert.deepEqual(await saved(),{pitch:62,zoom:14,rate:2,cone:2,steer:2,split:50,manual:false,mini:1});
      }
      await press('#go');await press('#go');
      assert.equal(await el('#camera span').innerText(),'A');await back('#hud');
      assert(await el('#map').isVisible());
    }
    assert.equal(await page.evaluate(()=>localStorage.getItem('testi:toinen')),'tallessa');
    assert.deepEqual(errors,[]);
    console.log('OK · '+type+' '+width+'×'+height);
  }finally{
    if(errors.length)console.error(errors);
    await page.close();
  }
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const url=process.env.LAUNCH_URL||'http://127.0.0.1:'+server.address().port+route;
    for(const type of process.env.BROWSER?[process.env.BROWSER]:['chromium','webkit']){
      const opts=type==='chromium'?{executablePath:process.env.CHROMIUM_BIN||process.env.CHROMIUM,
        args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']}:{};
      const browser=await pw[type].launch(opts);
      try{
        for(const [w,h] of sizes){
          if(process.env.WIDTH&&Number(process.env.WIDTH)!==w)continue;
          await check(browser,type,url,w,h);
        }
      }finally{await browser.close()}
    }
  }finally{server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
