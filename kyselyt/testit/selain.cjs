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
  await page.evaluate(()=>{
    const vv=window.visualViewport;
    Object.defineProperty(vv,'height',{configurable:true,value:780});
    Object.defineProperty(vv,'offsetTop',{configurable:true,value:90});
    vv.dispatchEvent(new Event('resize'));
  });
  await page.waitForFunction(()=>getComputedStyle(document.getElementById('viewport')).transform!=='none');
  assert.equal(await page.locator('#viewport').evaluate(el=>Math.round(el.getBoundingClientRect().height)),780);
  await app.locator('[data-keyboard]').waitFor({state:'attached'});
  assert.equal(await frame.evaluate(()=>document.querySelector('header').getBoundingClientRect().top),0);
  await page.evaluate(()=>{
    const vv=window.visualViewport;
    delete vv.height;
    delete vv.offsetTop;
    vv.dispatchEvent(new Event('resize'));
  });
  await app.locator('[data-keyboard]').waitFor({state:'detached'});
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
async function sectionsAndLock(browser,base) {
  const page=await browser.newPage({viewport:{width:320,height:680},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true});
  const failures=[];
  page.setDefaultTimeout(9000);
  page.on('pageerror',error=>failures.push(error.message));
  await page.goto(base);
  const app=page.frameLocator('#kysely');
  const dialog=app.getByRole('dialog');
  await button(app,'Avaa esimerkkikysely').click();
  await button(app,'Lisää välitulos').click();
  await app.getByLabel('Tuloksen otsikko').fill('Pisteet testissä');
  await app.getByLabel('Lisää funktio',{exact:true}).selectOption('KESKIARVO');
  await app.getByLabel('Lisää viite',{exact:true}).selectOption('hyoty');
  assert.equal(await app.getByLabel('Sivut-kaava').inputValue(),'=KESKIARVO(hyoty)');
  await button(app,'Valmis').click();
  await button(app,'Lisää osio').click();
  await app.getByLabel('Aloita ennen kysymystä').selectOption('mieleen');
  await button(app,'Lisää jakoviiva').click();
  await app.getByLabel('Osion nimi').fill('Jatko');
  await app.getByLabel('Avaa osio, kun').fill('=osio1.tulos1 >= 5');
  await app.getByLabel('Ohita osio, kun').fill('=kokeilu = false');
  await button(dialog,'Valmis').click();

  await button(app,'Lisää osio').click();
  await app.getByLabel('Aloita ennen kysymystä').selectOption('palaute');
  await button(app,'Lisää jakoviiva').click();
  await app.getByLabel('Osion nimi').fill('Lopetus');
  await button(dialog,'Valmis').click();
  const divider=app.locator('.survey-section').filter({hasText:'Jatko'});
  const grip=button(divider,'Siirrä osion jakoviivaa');
  for (const before of ['auttoi','mieleen']) {
    const target=app.locator('[data-before="'+before+'"]');
    await target.evaluate(row=>{
      const main=document.getElementById('main');
      main.scrollTop+=row.getBoundingClientRect().top-main.getBoundingClientRect().top-218;
    });
    const from=await grip.boundingBox(), to=await target.boundingBox();
    assert.ok(from && to);
    await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
    await page.mouse.down();
    await page.mouse.move(to.x+20,to.y,{steps:10});
    if (await divider.evaluate(row=>row.nextElementSibling.dataset.before)!==before) {
      await app.locator('[data-before="'+before+'"].divider-target').waitFor({state:'attached'});
    }
    await page.mouse.up();
    assert.equal(await divider.evaluate(row=>row.nextElementSibling.dataset.before),before);
  }
  await button(app,'Lisää tulos').click();
  await app.getByLabel('Tuloksen otsikko').fill('Kaikki pisteet');
  await app.getByLabel('Sivut-kaava').fill('=osio1."Pisteet testissä" + hyoty');
  await button(app,'Valmis').click();

  await button(app,'Kyselyt').click();
  await button(dialog,'Tallenna tähän selaimeen').click();
  await dialog.getByText('Kyselypohja tallennettu tähän selaimeen.').waitFor();
  await button(dialog,'Uusi kysely').click();
  await app.getByRole('heading',{name:'Uusi kysely',exact:true}).waitFor();
  await page.reload();
  await button(app,'Kyselyt').click();
  await button(dialog,'Harjoituksen palaute').click();
  // Lopetuskoodi on oletuksena pois päältä, ja se asetetaan appin omilla numeronapeilla.
  assert.equal(await button(app,'Lukittu täyttö').count(),0);
  await button(app,'Kyselyt').click();
  await button(dialog,'Lopetuskoodi · ei käytössä').click();
  assert.equal(await dialog.locator('input,textarea').count(),0);
  await button(dialog,'OK').click();
  await dialog.getByText('Anna 1–4 numeroa.').waitFor();
  for (const digit of ['4','2','7']) await button(dialog,digit).click();
  await button(dialog,'Poista numero').click();
  assert.equal(await dialog.locator('.pad-display').textContent(),'42');
  await button(dialog,'OK').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('kyselyt-asetukset-v1')),'{"koodi":"42"}');
  await page.reload();
  await button(app,'Kyselyt').click();
  await button(dialog,'Harjoituksen palaute').click();
  await button(app,'Lukittu täyttö').click();
  assert.equal(await button(app,'Kyselyt').count(),0);
  assert.equal(await button(app,'Sulje täyttö').count(),0);
  assert.equal(await button(app,'Seuraava osio').isDisabled(),true);
  assert.equal(await app.getByText('Pisteet testissä:',{exact:true}).count(),0);
  await app.locator('.scale .choice').filter({hasText:/^6$/}).tap();
  await app.getByRole('radio',{name:'Kyllä',exact:true}).check();
  const branch=app.getByRole('textbox',{name:'Mikä auttoi sinua kokeilemaan?'});
  await branch.fill('Pohjakirjastoon ei kuulu tämä vastaus');
  await button(app,'Seuraava osio').click();
  await app.getByRole('heading',{name:'Jatko',exact:true}).waitFor();
  await app.getByRole('checkbox',{name:'Kuva',exact:true}).check();
  await button(app,'Edellinen').click();
  await app.getByRole('radio',{name:'Ei',exact:true}).check();
  await button(app,'Seuraava osio').click();
  await app.getByRole('heading',{name:'Lopetus',exact:true}).waitFor();
  assert.equal(await app.getByRole('heading',{name:'Jatko',exact:true}).count(),0);
  await app.getByRole('textbox',{name:'Mitä haluaisit tehdä seuraavalla kerralla?'}).fill('Vain vientiin');
  if (process.env.KYSELYT_SCREENSHOTS==='1') await page.screenshot({path:'/tmp/kysely-puhelin.png'});
  await button(app,'Valmis').click();
  await app.getByText('Pisteet testissä:',{exact:true}).waitFor();
  assert.equal(await app.getByText('Kaikki pisteet:',{exact:true}).locator('..').getByText('12',{exact:true}).count(),1);
  assert.equal(await button(app,'Vie JSON').count(),0);
  await button(app,'Avaa lukitus').click();
  assert.equal(await dialog.locator('input,textarea').count(),0);
  const padBox=await button(dialog,'5').boundingBox();
  assert.ok(padBox.height>=60 && padBox.width>=60);
  await button(dialog,'4').click();
  await button(dialog,'1').click();
  await button(dialog,'OK').click();
  await dialog.getByText('Väärä koodi. Kokeile uudelleen.').waitFor();
  await button(dialog,'4').click();
  if (process.env.KYSELYT_SCREENSHOTS==='1') await page.screenshot({path:'/tmp/kysely-koodi.png'});
  await button(dialog,'Poista numero').click();
  assert.equal(await dialog.locator('.pad-display').textContent(),' ');
  await button(dialog,'4').click();
  await button(dialog,'2').click();
  await dialog.waitFor({state:'hidden'});
  const [,raw]=await download(page,app,'Vie JSON');
  const record=JSON.parse(raw);
  assert.deepEqual(record.tulokset.map(r=>[r.tunnus,r.arvo]),[['tulos1',6],['pisteet',6],['tulos2',12]]);
  assert.equal(record.vastaukset.find(q=>q.tunnus==='mieleen').tila,'piilotettu');
  assert.equal(record.vastaukset.find(q=>q.tunnus==='auttoi').arvo,null);
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('Vain vientiin')),false);
  assert.equal(await frameFor(page).evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.setViewportSize({width:390,height:720});
  assert.equal(await frameFor(page).evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(failures,[]);
  await page.close();
}
async function matrix(browser,base,width) {
  const page=await browser.newPage({viewport:{width,height:700},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true});
  const failures=[];
  page.setDefaultTimeout(9000);
  page.on('pageerror',error=>failures.push(error.message));
  await page.goto(base);
  const app=page.frameLocator('#kysely');
  await button(app,'Lisää kysymys').click();
  await button(app,'Matriisi').click();
  await app.getByLabel('Kysymys tai otsikko').fill('Viime viikko');
  await app.getByLabel('Väittämät (rivit), yksi per rivi').fill('Nukuin hyvin\nJaksoin harrastaa\nSöin säännöllisesti');
  await app.getByLabel('Vaihtoehdot (sarakkeet), yksi per rivi').fill('Ei koskaan\nJoskus\nUsein\nAina');
  await app.getByLabel('Pisteet kaavoihin').selectOption('0');
  await button(app,'Valmis').click();
  await button(app,'Lisää tulos').click();
  await app.getByLabel('Tuloksen otsikko').fill('Summa');
  await app.getByLabel('Lisää funktio',{exact:true}).selectOption('SUMMA');
  for (const ref of ['k1_1','k1_2','k1_3']) {
    await app.getByLabel('Lisää viite',{exact:true}).selectOption(ref);
    if (ref!=='k1_3') await app.getByLabel('Laskumerkki tai ehto',{exact:true}).selectOption('; ');
  }
  await button(app,'Valmis').click();
  await button(app,'Aloita täyttö').click();
  const rows=app.locator('.matrix-row');
  assert.equal(await rows.count(),3);
  assert.equal(await rows.nth(0).evaluate(r=>r.classList.contains('next')),true);
  const cell=(row,name)=>rows.nth(row).getByRole('radio',{name,exact:true});
  await cell(0,'Usein').scrollIntoViewIfNeeded();
  const before=await cell(1,'Joskus').boundingBox();
  await cell(0,'Usein').tap();
  assert.equal(await cell(0,'Usein').getAttribute('aria-checked'),'true');
  assert.equal(await rows.nth(0).evaluate(r=>r.classList.contains('done')),true);
  assert.equal(await rows.nth(1).evaluate(r=>r.classList.contains('next')),true);
  const after=await cell(1,'Joskus').boundingBox();
  assert.deepEqual([before.x,before.y],[after.x,after.y]);
  await cell(1,'Joskus').tap();
  await cell(1,'Joskus').tap();
  assert.equal(await cell(1,'Joskus').getAttribute('aria-checked'),'false');
  await cell(1,'Aina').tap();
  await app.getByText('2 / 3 käsitelty',{exact:true}).waitFor();
  assert.equal(await page.frames()[1].evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  // Sarakkeet vierivät sivuttain yhdessä otsikoiden kanssa; väittämät pysyvät paikallaan.
  const body=app.locator('.matrix-body');
  const scrolls=await body.evaluate(b=>b.scrollWidth>b.clientWidth);
  if (width<=320) assert.equal(scrolls,true);
  if (scrolls) {
    await body.evaluate(b=>{b.scrollLeft=60;b.dispatchEvent(new Event('scroll'));});
    const moved=await body.evaluate(b=>b.scrollLeft);
    assert.ok(moved>0);
    assert.equal(await app.locator('.matrix-headwrap').evaluate(h=>h.scrollLeft),moved);
    const name=await rows.nth(0).locator('.matrix-name').boundingBox(), frameBox=await body.boundingBox();
    assert.ok(Math.abs(name.x-frameBox.x)<1);
  }
  if (process.env.KYSELYT_SCREENSHOTS==='1') await page.screenshot({path:'/tmp/kysely-matriisi-'+width+'.png'});
  await cell(2,'Ei koskaan').tap();
  await button(app,'Valmis').click();
  await app.getByText('Summa:',{exact:true}).locator('..').getByText('5',{exact:true}).waitFor();
  const [,raw]=await download(page,app,'Vie JSON');
  const record=JSON.parse(raw);
  assert.deepEqual(record.vastaukset.map(x=>[x.tunnus,x.arvo,x.pisteet]),[['k1_1','Usein',2],['k1_2','Aina',3],['k1_3','Ei koskaan',0]]);
  assert.equal(record.tulokset[0].arvo,5);
  // Väittämät erikseen: jokainen väittämä omana korttinaan, vastaukset samoihin kenttiin.
  await button(app,'Uusi vastaus').click();
  await button(app,'Aloita uusi').click();
  await button(app,'Sulje täyttö').click();
  await app.getByText('Viime viikko',{exact:true}).click();
  await app.getByLabel('Täyttäjälle').selectOption('separate');
  await button(app,'Valmis').click();
  await button(app,'Aloita täyttö').click();
  assert.equal(await app.locator('.question').count(),3);
  await app.locator('.question').nth(1).getByRole('radio',{name:'Usein',exact:true}).check();
  await app.getByText('1 / 3 käsitelty',{exact:true}).waitFor();
  assert.equal(await page.frames()[1].evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if (process.env.KYSELYT_SCREENSHOTS==='1') await page.screenshot({path:'/tmp/kysely-matriisi-erikseen-'+width+'.png'});
  assert.deepEqual(failures,[]);
  await page.close();
}
(async()=>{
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const base='http://127.0.0.1:'+server.address().port+'/kyselyt/';
  const custom=process.env.KYSELYT_CHROMIUM_MODULE && require(process.env.KYSELYT_CHROMIUM_MODULE);
  const use=custom?.default||custom;
  for(const [name,type] of (process.env.KYSELYT_ENGINE==='webkit' ? [['WebKit',webkit]] : [['Chromium',chromium]])) {
    const browser=await type.launch(use ? {executablePath:await use.executablePath(),args:use.args} : {});
    try {await flow(browser,base,process.env.KYSELYT_SCREENSHOTS==='1',name);await builder(browser,base);await sectionsAndLock(browser,base);
      await matrix(browser,base,390);await matrix(browser,base,320);}
    finally {await browser.close();}
    console.log(name+' — rakentaminen, osiot, lukitus, matriisi, JSON/PDF, offline, leveydet ja verkkoliikenne OK.');
  }
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
