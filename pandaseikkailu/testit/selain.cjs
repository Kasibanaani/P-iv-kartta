'use strict';
const fs=require('node:fs'),path=require('node:path'),pw=require('playwright'),assert=require('node:assert/strict');
const env=process.env,kit=!!env.WEBKIT,live=!!env.LIVE;
const type=kit?pw.webkit:pw.chromium,html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const url=live?'https://kasibanaani.github.io/P-iv-kartta/pandaseikkailu/':'https://saari.test/pandaseikkailu/';
async function test(browser,w,h){
 const phone=w<1100,errors=[];
 const page=await browser.newPage({viewport:{width:w,height:h},isMobile:phone,hasTouch:phone});
 page.setDefaultTimeout(90000);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 if(!live)await page.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
 const response=await page.goto(url);
 assert.ok(response.ok());assert.ok(html.equals(await response.body()),'Julkaisu poikkeaa testatusta versiosta');
 const $=s=>page.locator(s),click=s=>phone?$(s).tap():$(s).click();
 const visible=async s=>$(s).waitFor({state:'visible'});
 const box=async s=>{
  const b=await $(s).boundingBox();assert.ok(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,s)
 };
 await visible('#play');assert.equal(await $('#playText').innerText(),'Pelaa');
 await box('#play');await box('#title');
 if(env.SHOTS)await page.screenshot({path:env.SHOTS+w+'title.png'});
 await click('#play');await visible('#hud');await box('#mapBtn');await box('#turn');await box('#pause');
 assert.equal(await $('#flowers').innerText(),'0/3');
 if(env.SHOTS)await page.screenshot({path:env.SHOTS+w+'game.png'});
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pandaseikkailu.kajokoski.v1')));
 let before=await state();
 assert.ok(before&&before.z>11);
 if(!env.QUICK){
  if(phone&&!kit){
   const c=await page.context().newCDPSession(page);
   const p={x:57,y:Math.round(h*.7),id:1};
   const send=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
   await send('touchStart',p);p.y-=65;await send('touchMove',p);
   const right={x:w-68,y:Math.round(h*.66),id:2};
   await send('touchStart',p,right);
   await page.waitForTimeout(540);await send('touchEnd')
  }else if(phone){
   // Playwrightin WebKit ei vedä sormea. Tapahtumat pelin omalle kosketuspinnalle.
   await $('#game').dispatchEvent('pointerdown',{pointerId:6,pointerType:'touch',clientX:61,clientY:312});
   await $('#game').dispatchEvent('pointermove',{pointerId:6,pointerType:'touch',clientX:61,clientY:233});
   await page.waitForTimeout(535);
   await $('#game').dispatchEvent('pointerup',{pointerId:6,pointerType:'touch',clientX:61,clientY:233});
   await page.touchscreen.tap(w-51,Math.round(h*.66))
  }else{
   await page.keyboard.down('w');await page.waitForTimeout(590);await page.keyboard.up('w');
   await page.mouse.click(w*.72,h*.42);await page.keyboard.press('ArrowDown')
  }
  await page.waitForTimeout(480);await click('#pause');await visible('#heading');
  const moved=await state();assert.ok(moved.z<before.z-.12,'Liike '+JSON.stringify(moved));
  await click('#panel .main');await visible('#hud');
  const dt=await page.evaluate(async()=>{
   const ts=[];for(let i=0;i<16;i++)ts.push(await new Promise(r=>requestAnimationFrame(r)));
   return Math.round((ts.at(-1)-ts[0])/15)
  });
  console.log(w,'ruutukutsujen väli',dt,'ms');
 }
 await click('#mapBtn');await visible('#large');await box('#large');
 await click('#panel .main');await visible('#hud');
 await click('#pause');await visible('#heading');
 const auto=await state();
 await page.reload();await visible('#play');
 assert.equal(await $('#playText').innerText(),'Jatka');await click('#play');await visible('#hud');
 const after=await state();
 assert.ok(Math.abs(after.z-auto.z)<.01&&Math.abs(after.x-auto.x)<.01);
 assert.equal(after.found,auto.found);
 assert.deepEqual(errors,[]);
 console.log('OK',live?'Pages':'paikallinen',type.name(),w,h,'aloitus, kartta, tauko, palautus');
 await page.close()
}
(async()=>{
 const options=kit?{executablePath:type.executablePath()}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']};
 if(!kit&&env.CHROMIUM)options.executablePath=env.CHROMIUM;
 const b=await type.launch(options);
 try{for(const dims of (env.SIZES||'390x844,320x568,1280x800,1440x900').split(','))await test(b,...dims.split('x').map(Number))}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
