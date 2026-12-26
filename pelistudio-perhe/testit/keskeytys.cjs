'use strict';
/* Normaalipiirto ja oikea WEBGL_lose_context. Avaa paikallinen pelisivu samasta
   alkuperästä joka kerta, jotta testi kohtaa myös oikean uudelleenlatauksen. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {webkit,chromium}=require('playwright'),{TJ,play}=require('./moottori.cjs');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const url='http://127.0.0.1/P-iv-kartta/pelistudio-perhe/';
(async()=>{
 const browser=await (process.env.SELAIN==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}));
 try{
  const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  const errors=[];
  p.setDefaultTimeout(180000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION|INVALID_VALUE|INVALID_ENUM/.test(m.text()))errors.push(m.text());});
  await p.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  const wait=fn=>p.waitForFunction(fn),tap=selector=>p.tap(selector),cmd=id=>tap('[data-do="'+id+'"]');
  const start=async data=>{
    await tap('#pause');await cmd('settings');await cmd('backup');
    await p.fill('#code',JSON.stringify(data));await cmd('check');await cmd('restore');
  };
  async function interrupt(label){
    await p.evaluate(()=>{
      const gl=PILVI.Gfx.gl;
      window.ext=gl.getExtension('WEBGL_lose_context');
      if(!window.ext)throw Error('WEBGL_lose_context ei ole käytössä');
      window.draws=0;
      for(const name of ['frame','resize']){
        const run=PILVI.Gfx[name];PILVI.Gfx[name]=(...args)=>{if(PILVI.mode==='lost')window.draws++;return run(...args);};
      }
      window.ext.loseContext();
    });
    await wait(()=>PILVI.mode==='lost'&&!document.getElementById('load').hidden);
    const state=()=>p.evaluate(()=>[PILVI.S.t,PILVI.S.P.x,PILVI.S.P.z,PILVI.S.D.elapsed,PILVI.S.flight,PILVI.S.D.trail]);
    const before=await state();
    await p.keyboard.press('Escape');await p.keyboard.press('w');
    await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
    await p.waitForTimeout(540);assert.deepEqual(await state(),before);
    assert(await p.evaluate(()=>PILVI.mode==='lost'&&!PILVI.I.L&&!PILVI.I.go&&!PILVI.S.aim&&window.draws===0));
    const game=await p.evaluate(()=>JSON.parse(localStorage.getItem('pilviposti:v1')).game);
    assert(TJ.okSave(game));assert.deepEqual([game.time,game.x,game.z,game.data.elapsed],before.slice(0,4));
    await Promise.all([p.waitForEvent('load'),p.evaluate(()=>window.ext.restoreContext())]);
    await wait(()=>window.PILVI&&PILVI.mode==='title');
    assert.equal(await p.textContent('#go'),'Jatka');
    const restored=await p.evaluate(()=>[PILVI.S.t,PILVI.S.P.x,PILVI.S.P.z,PILVI.S.D.elapsed,PILVI.S.D.trail,PILVI.Gfx.gl.getError()]);
    assert.deepEqual(restored,[...before.slice(0,4),before[5],0]);
    await tap('#go');assert.deepEqual(errors,[]);
    console.log('Piirto pysähtyi ja palautui · '+label);
  }
  await p.goto(url);await wait(()=>window.PILVI&&PILVI.mode==='title');await tap('#go');await cmd('resume');
  await p.keyboard.down('w');await wait(()=>PILVI.S.P.z<107.6);await interrupt('liike');await p.keyboard.up('w');
  const route=TJ.create();assert(route.extra(6));await start(route.dump());
  await wait(()=>PILVI.S.D.trail===1&&PILVI.S.D.elapsed>.1);await interrupt('lisärata');
  assert(await p.evaluate(()=>PILVI.S.D.extra===6&&PILVI.S.D.trail===1));
  const dock=TJ.create();play(dock,()=>dock.D.job===36&&!!dock.action());
  await start(dock.dump());await tap('#act');await wait(()=>PILVI.S.flight>0);
  await interrupt('ensilento');await wait(()=>PILVI.page==='win');
  await cmd('resume');await wait(()=>PILVI.mode==='play'&&PILVI.S.D.won);
  assert.deepEqual(errors,[]);console.log('Ei WebGL-virheitä. Loppukirje ja jatkaminen OK.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});