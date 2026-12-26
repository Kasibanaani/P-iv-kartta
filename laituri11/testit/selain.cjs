// Playwright + Chromium. Testisovitin pysäyttää ainoastaan ruutukellon.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../index.html','utf8');
const adapted=src.replaceAll('requestAnimationFrame(tick)','window.testTick=tick')
 .replace('requestAnimationFrame(()=>requestAnimationFrame(init))',
 'window.tst={get s(){return S},get mode(){return mode},get gibs(){return gibs.length},get stop(){return stop},get cam(){return Gfx.cam},get opts(){return set},get error(){return Gfx.gl.getError()},frame(dt=34){window.testTick(last+dt)}, input,events,fxStep,stat};init()');
async function phone(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:width===320?1:2});
 page.setDefaultTimeout(Number(process.env.PW_TIMEOUT)||40000);
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 await page.route('https://peli.test/**',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:adapted}):r.request().url().split('?')[0].endsWith('/retki.js')?r.fulfill({path:__dirname+'/../retki.js'}):r.request().url().split('?')[0].endsWith('/pyora/pyora.js')?r.fulfill({path:__dirname+'/../pyora/pyora.js'}):r.request().url().split('?')[0].endsWith('/harjoitus/valineet.js')?r.fulfill({path:__dirname+'/../harjoitus/valineet.js'}):r.fulfill({status:204}));
 await page.goto('https://peli.test/');const client=await page.context().newCDPSession(page);
 // Aseta nopean vedon tapahtuma-ajat ennalta myös kuormitetulla ohjelmistopiirtimellä.
 let stamp;
 const touch=(type,touchPoints=[])=>{
   if(type==='touchStart')stamp=Date.now()/1000;
   else stamp+=.052;
   return client.send('Input.dispatchTouchEvent',{type,touchPoints,timestamp:stamp})
 };
 const press=text=>page.getByRole('button',{name:text,exact:true}).first().tap();
 const test=fn=>page.evaluate(fn);
 const frame=()=>test(()=>tst.frame());
 const screen=()=>test(()=>document.documentElement.scrollWidth<=innerWidth&&Array.from(document.querySelectorAll('button')).filter(b=>b.offsetWidth).every(b=>b.getBoundingClientRect().right<=innerWidth+1&&b.getBoundingClientRect().left>=0));
 await page.waitForSelector('#go:enabled');await frame();assert(await screen());
 await page.tap('#go');await frame();
 assert.equal(await test(()=>tst.s.stage),0);
 await touch('touchStart',[{x:80,y:height-92,id:0}]);
 await touch('touchMove',[{x:49,y:height-132,id:0}]);
 await test(()=>{for(let k=0;k<16;k++)tst.frame(56)});
 await touch('touchEnd');await frame();
 assert(await page.locator('#use').isVisible());assert(await screen());
 assert(await test(()=>{const b=tst.s.robots[0];return !b.courier&&TJ.DIST(b,b.home)>.25&&b.wheels[0]!==0}));
 await page.tap('#use');
 assert.equal(await test(()=>tst.mode),'story');assert(await screen());
 assert(await test(()=>{const b=tst.s.robots[0],x=b.x;tst.frame();return x===b.x}));
 await press('Ota kahdella kädellä kiinni');await frame();
 // Sormet samanaikaisesti, palautus keskelle peruu vedon.
 const l={x:70,y:height-85,id:0},r={x:width-70,y:height-85,id:1};
 await touch('touchStart',[l,r]);await touch('touchMove',[l,{...r,y:r.y-45}]);await frame();
 assert(await test(()=>Math.abs(tst.s.aim.a-tst.s.P.ta)<.01));
 await touch('touchMove',[l,r]);await touch('touchEnd');await frame();
 assert(await test(()=>tst.s.P.cd===0));
 // Sijoita vastustajat torin avoimeen kohtaan. Osuma, ehjä kaatuminen ja osat
 // piirretään oikean käyttöliittymän, WebGL:n ja äänien kautta.
 await test(()=>{
   const {P,C,foes}=tst.s;Object.assign(P,{x:368,z:212,a:-Math.PI/2,ta:-Math.PI/2,inv:0});Object.assign(C,{x:P.x,z:P.z});
   Object.assign(foes[0],{x:P.x,z:P.z-1.25,a:Math.PI/2});
   Object.assign(foes[1],{x:P.x,z:P.z+1.25,a:-Math.PI/2});tst.frame()
 });
 await touch('touchStart',[r]);await touch('touchMove',[{...r,y:r.y-43}]);await touch('touchEnd');
 await test(()=>{for(let k=0;k<6;k++)tst.frame(52)});
 assert(await test(()=>tst.s.foes[0].dead&&tst.gibs>=10&&tst.stop>0&&!tst.s.foes[1].dead));
 // Käänny kohti toista vastusta. Napautus ei enää käännä pelaajaa.
 await test(()=>tst.s.step(1/60,{ly:-1}));
 for(let k=0;k<3;k++){
   await test(()=>{const s=tst.s;for(let j=0;j<52;j++)s.step(1/60,{});tst.events();tst.fxStep(.03);tst.frame()});
   await page.touchscreen.tap(r.x,r.y);
   await test(()=>{for(let j=0;j<7;j++)tst.frame(55)})
 }
 await test(()=>{for(let j=0;j<55;j++){tst.s.step(1/60,{});tst.fxStep(1/60)}tst.frame()});
 assert(await test(()=>tst.s.foes[1].dead&&tst.s.foes[1].fall===1&&tst.s.hits===4));
 await page.tap('#turn');await frame();
 assert(await test(()=>tst.s.C.t<1));
 await page.tap('#map');assert(await screen());
 assert(await page.locator('#mapView').isVisible());
 await page.locator('#body button').last().tap();await press('Takaisin peliin');
 await page.tap('#pause');await press('Ohjaus ja asetukset');
 await page.locator('[type=range]').first().fill('90');await frame();
 assert(await test(()=>tst.opts.pitch===90));await press('Takaisin');
 await press('Tallennus ja uusi peli');assert(await screen());
 const data=await page.locator('textarea').inputValue();assert.equal(JSON.parse(data).game.hits,4);
 assert(await page.evaluate(data=>TJ.okSave(JSON.parse(data).game),data),'Viedyn tiedoston pitää kelvata takaisin tuotavaksi');
 await page.locator('textarea').fill('{}');await press('Tuo teksti');
 assert(await page.getByText('Tallennus ei kelpaa.').isVisible());
 assert.equal(await test(()=>tst.error),0);
 if(width===390){
   const download=page.waitForEvent('download');await press('Vie tiedosto');
   const file=await download;assert.equal(JSON.parse(fs.readFileSync(await file.path(),'utf8')).game.hits,4);
   page.once('dialog',d=>d.accept());
   await Promise.all([page.waitForEvent('load'),page.locator('input[type=file]').setInputFiles({name:'matka.json',mimeType:'application/json',buffer:Buffer.from(data)})])
 }else await page.reload();
 await page.waitForSelector('#go:enabled');assert.equal(await page.locator('#go').textContent(),'Jatka matkaa');await page.tap('#go');await frame();
 assert(await test(()=>tst.s.hits===4&&tst.opts.pitch===90&&tst.s.foes[0].dead&&tst.s.foes[1].dead));
 assert.equal(await test(()=>tst.error),0);assert.deepEqual(errors,[]);
 await page.close();
 console.log('OK  Chromium '+width+' × '+height+' • kahden peukalon ohjaus, osumien piirto, kamera, kartta, tallennus')
}
(async()=>{
 const options={args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']};
 if(process.env.CHROMIUM)options.executablePath=process.env.CHROMIUM;
 else if(fs.existsSync('/usr/bin/chromium'))options.executablePath='/usr/bin/chromium';
 const browser=await chromium.launch(options);
 try{await phone(browser,390,844);await phone(browser,320,568)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
