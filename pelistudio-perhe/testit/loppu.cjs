'use strict';
/* Ensin moottori pelaa laiturille saakka. Tuo varmuuskopio tavallisella Tuo tiedosto -napilla.
   Mitään tehtävää tai tavaramäärää ei muuteta suoraan. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {webkit,chromium}=require('playwright');
const {TJ,play}=require('./moottori.cjs');
(async()=>{
 const S=TJ.create();play(S,()=>S.D.job===36&&!!S.action());
 const backup=JSON.stringify(S.dump());assert(TJ.okSave(JSON.parse(backup)));
 const browser=await (process.env.SELAIN==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}));
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
  p.setDefaultTimeout(120000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.join(__dirname,'../index.html'));
  await p.tap('#options');await p.tap('[data-do="backup"]');
  const [dialog]=await Promise.all([p.waitForEvent('filechooser'),p.tap('[data-do="file"]')]);
  await dialog.setFiles({name:'pilviposti.json',mimeType:'application/json',buffer:Buffer.from(backup)});
  await p.tap('[data-do="restore"]');
  assert.equal(await p.textContent('#act'),'Lähde lentoon');await p.tap('#act');
  await p.waitForFunction(()=>PILVI.S.D.won);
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
