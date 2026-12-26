'use strict';
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const server=require('node:http').createServer((req,res)=>{
 if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return;}
 if(req.url!=='/pelistudio-perhe/'){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(require('node:fs').readFileSync(path.join(__dirname,'../index.html')));
});
const wk=process.env.SELAIN==='webkit';
(async()=>{
  const browser=await (wk?webkit:chromium).launch(wk?{}:{executablePath:process.env.CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  if(!process.env.PILVI_URL)await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url=process.env.PILVI_URL||'http://127.0.0.1:'+server.address().port+'/pelistudio-perhe/';
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors=[];
    p.setDefaultTimeout(90000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|INVALID_OPERATION/.test(m.text()))errors.push(m.text());});
    await p.goto(url,{timeout:120000});
    const get=fn=>p.evaluate(fn),wait=fn=>p.waitForFunction(fn),tap=id=>p.tap(id[0]==='#'?id:'[data-do="'+id+'"]');
    const pad=(type,id,x,y)=>p.evaluate(([type,id,x,y])=>document.querySelector('#pad').dispatchEvent(new PointerEvent('pointer'+type,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true})),[type,id,x,y]);
    const inside=async()=>{
      const issues=await get(()=>[...document.querySelectorAll('button,a')].filter(e=>e.offsetParent||e.getClientRects().length).flatMap(e=>{
        const {left,right,top,bottom,width,height}=e.getBoundingClientRect();
        return left<-.5||right>innerWidth+.5||width<43.5||height<43.5||(!e.closest('#sheet')&&(top<-.5||bottom>innerHeight+.5))?[e.id+' '+e.textContent+' '+[left,right,top,bottom]]:[];
      }));
      assert.deepEqual(issues,[]);
      assert(await get(()=>document.documentElement.scrollWidth<=innerWidth&&!document.querySelector('#sheet').scrollLeft));
    };
    await wait(()=>window.PILVI&&PILVI.mode==='title');
    assert(await get(()=>PILVI.Gfx.sm&&PILVI.Gfx.gl.getError()===0));
    await inside();await tap('#go');await inside();await tap('resume');
    await wait(()=>PILVI.S.t>.03);await inside();
    console.log('Sileä piirto, aloitus ja opastus');
    await p.touchscreen.tap(302,727);await wait(()=>PILVI.S.D.harvest===1);
    await p.focus('#book');await p.keyboard.press('Enter');await wait(()=>PILVI.page==='book');
    assert(!await get(()=>PILVI.S.D.packed));
    await tap('resume');await p.focus('#pause');await p.keyboard.press('Space');await wait(()=>PILVI.page==='pause');
    await tap('resume');await tap('#act');await wait(()=>PILVI.S.D.packed);
    console.log('Enter avasi postikirjan sitomatta pakettia, välilyönti avasi tauon');
    await tap('#pause');await tap('settings');await tap('sound');assert(!await get(()=>PILVI.set.snd));
    await tap('cam');assert.equal(await get(()=>PILVI.S.cam),0);await tap('cam');
    await tap('backup');const saved=await p.inputValue('#code');
    assert.equal(JSON.parse(saved).app,'pilviposti');
    await p.fill('#code','{"app":"toinen"}');await tap('check');assert(await p.textContent('#info'));
    const bad=JSON.parse(saved);bad.data.harvest=0;
    await p.fill('#code',JSON.stringify(bad));await tap('check');
    assert.equal(await get(()=>PILVI.page),'backup');assert.equal(await p.locator('[data-do="restore"]').count(),0);
    assert(await get(()=>PILVI.S.D.harvest===1&&PILVI.S.D.packed&&JSON.parse(localStorage.getItem('pilviposti:v1')).game.data.harvest===1));
    await p.fill('#code',saved);await tap('check');assert.equal(await get(()=>PILVI.page),'confirm');await tap('restore');await wait(()=>PILVI.S.D.packed);
    console.log('Kastelu, paketti, tauko, ääni, kamera, virheellinen ja oikea palautus');
    await pad('down',21,65,424);await pad('move',21,65,380);await wait(()=>PILVI.S.P.z<107.75);
    const z=await get(()=>{
      const send=(type,y)=>document.querySelector('#pad').dispatchEvent(new PointerEvent('pointer'+type,{pointerId:21,pointerType:'touch',clientX:65,clientY:y,bubbles:true,cancelable:true}));
      send('up',380);send('down',526);send('move',482);return PILVI.S.P.z;
    });
    await p.waitForFunction(last=>PILVI.S.P.z<last-.55,z);await pad('up',21,65,482);await p.keyboard.press('p');await tap('resume');
    console.log('Kaksi ylöspäin vetoa saman päivityksen molemmin puolin');
    await pad('down',15,74,690);await pad('move',15,74,638);await pad('down',16,301,683);await pad('move',16,331,640);
    await wait(()=>PILVI.S.aim&&PILVI.S.P.z<107.78);
    const before=await get(()=>PILVI.S.lastShot??-1);
    await pad('move',16,301,683);await pad('up',16,301,683);await pad('up',15,74,638);await wait(()=>!PILVI.S.aim);
    assert.equal(await get(()=>PILVI.S.lastShot??-1),before);
    await pad('down',17,304,710);await pad('move',17,304,650);await pad('up',17,304,650);
    await wait(()=>PILVI.S.lastShot>0);await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await wait(()=>PILVI.mode==='pause');
    console.log('Kaksoiskosketus, tähtäyksen peruutus ja vapautus, sovelluksen vaihto');
    await tap('book');
    for(const [width,height] of [[320,568],[390,664],[844,390],[390,844],[1280,720],[1440,900]]){
      await p.setViewportSize({width,height});await inside();
      for(const id of ['map','market','extra','garden','album']){
        await tap(id);await inside();await tap('book');
      }
      if(width===320){
        await tap('pipes');await tap('pipe0');await inside();await tap('clue');await tap('spin0');await inside();
        await tap('pipes');await tap('book');
      }
      console.log(width+' × '+height+' · postikirjan sivut ja kosketuskoot');
    }
    await p.setViewportSize({width:390,height:844});await tap('resume');
    const previousZ=await get(()=>PILVI.S.P.z);await p.keyboard.down('s');await p.waitForFunction(z=>PILVI.S.P.z>z+.15,previousZ);await p.keyboard.up('s');
    await p.keyboard.press('p');await wait(()=>PILVI.mode==='pause');
    await tap('settings');await tap('reset');await tap('settings');assert(await get(()=>PILVI.S.D.packed));
    await tap('reset');await tap('erase');await tap('resume');assert(!await get(()=>PILVI.S.D.packed));
    assert.deepEqual(await get(()=>Object.keys(localStorage)),['pilviposti:v1']);
    await p.mouse.click(195,382);await wait(()=>PILVI.S.D.harvest===1);await tap('#pause');
    assert(await get(()=>PILVI.TJ.okSave(JSON.parse(localStorage.getItem('pilviposti:v1')).game)));
    await p.reload({timeout:120000});await wait(()=>window.PILVI&&PILVI.mode==='title');assert.equal(await p.textContent('#go'),'Jatka');await tap('#go');
    assert.equal(await get(()=>PILVI.S.D.harvest),1);
    assert.deepEqual(errors,[]);console.log('WASD, hiiri, vahvistettu nollaus, oma tallennus ja uudelleenavaus OK');
  }finally{server.close();await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
