const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {createServer} = require('node:http');
const {resolve, extname} = require('node:path');
const read = require('node:fs').readFileSync;
const {chromium, webkit} = require(process.env.KYSELYT_PLAYWRIGHT || 'playwright');

const contentTypes = {'.html':'text/html;charset=UTF-8','.js':'text/javascript;charset=UTF-8','.webmanifest':'application/manifest+json','.png':'image/png'};
let unreachable = false;
const server = createServer(async (req,res)=>{
  if (unreachable) {res.destroy();return;}
  const path = new URL(req.url,'http://localhost').pathname;
  const file = path === '/kyselyt/' ? 'index.html' : path.split('/').pop();
  try {
    const resource = await fs.readFile(resolve(file));
    res.writeHead(200,{'Content-Type':contentTypes[extname(file)]||'text/plain'});
    res.end(file === 'index.html' ? resource.toString().replace(
      'https://kasibanaani.github.io/P-iv-kartta/kyselyt/appi.html',
      'http://127.0.0.1:'+server.address().port+'/kyselyt/appi.html'
    ) : resource);
  } catch (_) {res.writeHead(404);res.end();}
});
const button = (frame,name)=>frame.getByRole('button',{name,exact:true});
async function download(page,frame,label) {
  const [file]=await Promise.all([page.waitForEvent('download'),button(frame,label).click()]);
  const path=await file.path();
  return [file.suggestedFilename(),read(path)];
}
async function flow(browser,base,save,engine) {
  const context=await browser.newContext({viewport:{width:820,height:1180},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true});
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  const failures = [];
  page.on('pageerror',error=>failures.push(error.message));
  await page.goto(base);
  const app=page.frameLocator('#kysely');
  const ready=app.getByText('Valmis offline-käyttöön',{exact:true});
  await ready.waitFor();
  const frame = frameFor(page);
  assert.equal(await frame.evaluate(()=>self.origin),'null');
  assert.equal(await frame.evaluate(()=>{try {return !!localStorage;}catch {return false;}}),false);
  assert.equal(await frame.evaluate(()=>fetch(location.href).then(()=>false,()=>true)),true);
  const requests=[];
  page.on('request',req=>requests.push(req.url()));
  await button(app,'Avaa esimerkkikysely').click();
  if (save) await page.screenshot({path:'/tmp/kysely-rakentaja.png'});
  await button(app,'Esikatsele').click();
  await button(app,'Valmis').click();
  assert.equal(await button(app,'Vie JSON').count(),0);
  await button(app,'Palaa rakentajaan').click();
  await button(app,'Aloita täyttö').click();
  if (save) await page.screenshot({path:'/tmp/kysely-taytto.png'});
  await app.locator('.scale .choice').filter({hasText:/^0$/}).tap();
  assert.equal(await app.getByRole('radio',{name:'0',exact:true}).isChecked(),true);
  await app.getByRole('radio',{name:'Kyllä',exact:true}).check();
  const hidden=app.getByRole('textbox',{name:'Mikä auttoi sinua kokeilemaan?'});
  await hidden.fill('Ei saa jäädä vientiin');
  await app.getByRole('radio',{name:'Ei',exact:true}).check();
  assert.equal(await hidden.count(),0);
  await app.getByRole('radio',{name:'Kyllä',exact:true}).check();
  assert.equal(await hidden.inputValue(),'');
  await app.getByRole('radio',{name:'Ei',exact:true}).check();
  await app.getByRole('checkbox',{name:'Kuva',exact:true}).check();
  await app.getByRole('textbox',{name:'Mitä haluaisit tehdä seuraavalla kerralla?'}).fill('Aloitetaan lisää yhdessä.');
  await button(app,'Valmis').click();
  if (save) await page.screenshot({path:'/tmp/kysely-vastaukset.png'});
  const [name,body]=await download(page,app,'Vie JSON');
  const data=JSON.parse(body);
  assert.match(name,/^kyselyvastaus-[0-9a-f]+\.json$/);
  assert.deepEqual(data.vastaukset.map(x=>[x.tila,x.arvo]),[
    ['vastattu',0],['vastattu',false],['piilotettu',null],['vastattu',['Kuva']],['vastattu','Aloitetaan lisää yhdessä.']
  ]);
  assert.equal(data.tulokset[0].arvo,0);
  const [pdfName,pdf]=await download(page,app,'Lataa A4-PDF');
  assert.match(pdfName,/\.pdf$/);
  assert.ok(pdf.toString().includes('/MediaBox [0 0 595.28 841.89]'));
  if (save) await fs.writeFile('/tmp/kysely-kooste.pdf',pdf);
  await button(app,'Uusi vastaus').click();
  await button(app,'Peruuta').click();
  assert.equal(await app.getByText('Aloitetaan lisää yhdessä.').count(),1);
  await button(app,'Uusi vastaus').click();
  await button(app,'Aloita uusi').click();
  assert.equal(await app.getByRole('radio',{name:'Ei',exact:true}).isChecked(),false);
  assert.equal(await app.getByRole('textbox',{name:'Mitä haluaisit tehdä seuraavalla kerralla?'}).inputValue(),'');
  assert.deepEqual(requests,[]);
  await page.setViewportSize({width:1180,height:820});
  assert.equal(await frameFor(page).evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  // WebKit's automation offline flag aborts before service worker interception.
  if (engine==='Chromium') await context.setOffline(true);
  unreachable=true;
  await page.goto('about:blank');
  await page.goto(base);
  try {await ready.waitFor({timeout:4000});} catch (error) {
    console.error(await page.evaluate(async()=>({controller:!!navigator.serviceWorker.controller, keys:await caches.keys(), title:document.title})));
    console.error(page.frames().map(f=>f.url()), requests);throw error;
  }
  await button(app,'Avaa esimerkkikysely').click();
  await button(app,'Kyselyn asetukset').click();
  await app.getByLabel('Vastausnäkymä').selectOption('step');
  await button(app,'Valmis').click();
  await button(app,'Aloita täyttö').click();
  await button(app,'Seuraava').click();
  await app.getByRole('radio',{name:'Ei',exact:true}).check();
  await button(app,'Seuraava').click();
  await button(app,'Seuraava').click();
  await button(app,'Valmis').click();
  const [,offlineJson]=await download(page,app,'Vie JSON');
  assert.equal(JSON.parse(offlineJson).vastaukset[1].arvo,false);
  await page.setViewportSize({width:390,height:640});
  assert.equal(await frameFor(page).evaluate(()=>document.documentElement.scrollWidth<=innerWidth), true);
  assert.deepEqual(failures,[]);
  unreachable=false;
  await context.close();
}
const frameFor = page => page.frames().find(f=>f!==page.mainFrame());
async function builder(browser,base) {
  const page=await browser.newPage({viewport:{width:390,height:560},acceptDownloads:true});
  await page.goto(base);
  const app=page.frameLocator('#kysely');
  await button(app,'Lisää kysymys').click();
  await button(app,'Kyllä / ei').click();
  await app.getByLabel('Kysymys tai otsikko').fill('Pitäisikö jatkaa?');
  await app.getByText('Pakollinen vastaus',{exact:true}).click();
  await button(app,'Valmis').click();
  await button(app,'Lisää kysymys').click();
  await button(app,'Lyhyt teksti').click();
  await app.getByLabel('Kysymys tai otsikko').fill('Mitä muuttaisit?');
  await app.getByText('Ehto ja kaavaviite',{exact:true}).click();
  await app.getByLabel('Näytä vain, kun ehto täyttyy').fill('=k1 = true');
  await button(app,'Valmis').click();
  await button(app,'Aloita täyttö').click();
  await button(app,'Valmis').click();
  await app.getByText('Vastaa tähän kysymykseen.',{exact:true}).waitFor();
  await app.getByRole('radio',{name:'Kyllä',exact:true}).check();
  await button(app,'Ohita').click();
  await button(app,'Valmis').click();
  const [,raw]=await download(page,app,'Vie JSON');
  assert.equal(JSON.parse(raw).vastaukset[1].tila,'ohitettu');
  await page.close();
}
(async()=>{
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const base='http://127.0.0.1:'+server.address().port+'/kyselyt/';
  const custom=process.env.KYSELYT_CHROMIUM_MODULE && require(process.env.KYSELYT_CHROMIUM_MODULE);
  const use=custom?.default||custom;
  for(const [name,type] of (process.env.KYSELYT_ENGINE==='webkit' ? [['WebKit',webkit]] : [['Chromium',chromium]])) {
    const browser=await type.launch(use ? {executablePath:await use.executablePath(),args:use.args} : {});
    try {await flow(browser,base,process.env.KYSELYT_SCREENSHOTS==='1',name);await builder(browser,base);}
    finally {await browser.close();}
    console.log(name+' — rakentaminen, ehdot, JSON/PDF, offline, leveydet ja verkkoliikenne OK.');
  }
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
