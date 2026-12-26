'use strict';
/* Ensin moottori pelaa laiturille saakka. Tuo varmuuskopio tavallisella Tuo tiedosto -napilla.
   Mitään tehtävää tai tavaramäärää ei muuteta suoraan. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {webkit,chromium}=require('playwright');
const {TJ,play}=require('./moottori.cjs');
(async()=>{
 const S=TJ.create();play(S,()=>S.D.job===2&&S.D.note===1);
 const bells=JSON.stringify(S.dump());play(S,()=>S.D.job===36&&!!S.action());
 const backup=JSON.stringify(S.dump());assert(TJ.okSave(JSON.parse(backup)));
 const browser=await (process.env.SELAIN==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}));
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
  p.setDefaultTimeout(120000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.join(__dirname,'../index.html'));
  await p.setViewportSize({width:390,height:664});
  await p.tap('#options');await p.tap('[data-do="backup"]');
  await p.fill('#code',bells);await p.tap('[data-do="check"]');await p.tap('[data-do="restore"]');
  await p.waitForFunction(()=>PILVI.mode==='play'&&PILVI.S.D.note===1);
  // Kellon 2 tumma numero keltaisella, muut keltaiset tummalla.
  // Tarkistetaan numeroiden ja taustan kontrasti suoraan tavallisesta HUD-piirrosta.
  const visible=()=>p.evaluate(()=>{
    const {Gfx,S}=PILVI,h=document.querySelector('#hud'),ctx=h.getContext('2d'),k=Gfx.size.scale;
    return S.bellSet(0).map(({x,z,j})=>{
      const [a,b]=Gfx.project(x,2.1,z),u=Math.round(h.width/2+a*k),v=Math.round(h.height/2+b*k);
      const data=ctx.getImageData(u-6,v-8,12,16).data;
      let ink=0,back=0;
      for(let i=0;i<data.length;i+=4){
        const dark=data[i]<72&&data[i+3]>245,light=data[i]>192&&data[i+3]>245;
        if(j===1?dark:light)ink++;if(j===1?light:dark)back++;
      }
      return ink>5&&back>20;
    });
  });
  for(let i=0;i<3;i++){
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done())));
    assert.deepEqual(await visible(),[true,true,true]);
  }
  if(process.env.PILVI_BELL_IMAGE)await p.screenshot({path:process.env.PILVI_BELL_IMAGE});
  console.log('Kellojen 1, 2 ja 3 numerot erottuvat korostuksesta');
  await p.tap('#pause');await p.tap('[data-do="settings"]');await p.tap('[data-do="backup"]');
  await p.setViewportSize({width:390,height:844});
  const [dialog]=await Promise.all([p.waitForEvent('filechooser'),p.tap('[data-do="file"]')]);
  await dialog.setFiles({name:'pilviposti.json',mimeType:'application/json',buffer:Buffer.from(backup)});
  await p.tap('[data-do="restore"]');
  assert.equal(await p.textContent('#act'),'Lähde lentoon');await p.tap('#act');
  await p.waitForFunction(()=>PILVI.S.D.won);
  assert.equal(await p.textContent('#where'),'Ensimmäinen lento');
  assert(!/postimer|jatko/i.test(await p.textContent('#hint')));
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await p.waitForFunction(()=>PILVI.page==='win');
  assert.equal(await p.textContent('#heading'),'Pilviposti lentää!');
  await p.tap('[data-do="resume"]');await p.tap('#book');await p.tap('[data-do="extra"]');await p.tap('[data-do="pick0"]');
  assert.equal(await p.textContent('#heading'),'Retkieväs');await p.tap('[data-do="resume"]');
  await p.tap('#pause');await p.tap('[data-do="settings"]');await p.tap('[data-do="backup"]');
  const [download]=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.tap('#download')]);
  assert.equal(download.suggestedFilename(),'pilviposti.json');
  const data=JSON.parse(fs.readFileSync(await download.path(),'utf8'));assert(TJ.okSave(data));assert(data.data.won&&data.data.extra===0);
  assert.deepEqual(errors,[]);console.log('Tiedostotuonti, ensilento, keskeytys, loppuratkaisu, jatkotilaus ja tiedostovienti OK');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
