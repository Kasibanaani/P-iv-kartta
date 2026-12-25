'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium,webkit} = require('playwright');

async function run(browser) {
  const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror',err => errors.push(err));
  const html = fs.readFileSync(__dirname + '/../index.html','utf8');
  const url = 'http://localhost/sudoku/';
  await page.route(url, route => route.fulfill({contentType:'text/html',body:html}));
  await page.goto(url);
  const tap = selector => page.locator(selector).tap();
  const choice = text => page.locator('#content button').filter({hasText:text}).first().tap();
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('sudoku.v1')));
  const current = async () => (await state()).games[0];
  const cell = i => '[data-cell="' + i + '"]';
  const num = n => '[data-number="' + n + '"]';
  const text = sel => page.locator(sel).textContent();

  // Ruudut, numerot ja alapalkki mahtuvat näkyviin myös matalilla näytöillä.
  async function checkLayout(width,height) {
    await page.setViewportSize({width,height});
    const result = await page.evaluate(() => {
      const bounds = selector => document.querySelector(selector).getBoundingClientRect();
      const b = bounds('#board'), k = bounds('#keys'), f = bounds('#dock');
      const outside = Array.from(document.querySelectorAll('#app button,h1')).filter(el => {
        const r = el.getBoundingClientRect();
        return r.left < -1 || r.right > innerWidth+1 || r.top < -1 || r.bottom > innerHeight+1;
      });
      return {width:innerWidth,height:innerHeight,outside:outside.length,
        portrait:b.bottom < k.top && k.bottom < f.top,
        landscape:b.right < k.left && k.bottom < f.top,
        size:bounds('.cell').width,keyHeight:bounds('.key').height,
        header:bounds('h1').right <= bounds('#level').left && bounds('#score').right <= b.right+1};
    });
    const details = JSON.stringify(result);
    assert(result.width === width && result.height === height, details);
    assert.equal(result.outside,0,details);
    assert(result.size >= 24 && result.keyHeight >= 42,details);
    if (width < height) assert(result.portrait && result.header,details);
    else assert(result.landscape,details);
  }
  for (const [w,h] of [[320,480],[320,568],[375,667],[430,932],[768,1024],[844,390],[568,320],[480,320],[1280,720],[1440,900],[390,844]]) {
    await checkLayout(w,h);
  }
  assert.equal(await page.locator('.cell').count(),81);
  assert.equal(await page.locator('.key').count(),9);
  assert.equal(await page.locator('input,textarea,[contenteditable]').count(),0);
  const initial = await current();
  const answer = await page.evaluate(p => Sudoku.solve(p),initial.puzzle);
  const given = initial.puzzle.findIndex(Boolean), i = initial.puzzle.indexOf(0);
  const n = answer[i], other = n % 9 + 1;
  await tap(num(other));
  await tap(cell(given));
  await tap(num(other));
  assert.deepEqual(await current(),initial);
  await tap(cell(i));
  await tap(num(other));
  assert.equal(await page.locator('.cell.wrong').count(),1);
  await tap('#erase');
  assert.equal(await text(cell(i)),'');
  await tap('#pencil');
  await tap(num(n));
  await tap(num(other));
  assert.equal((await current()).notes[i],(1 << n) | (1 << other));
  await tap('#pencil');
  await tap('#erase');
  assert.equal((await current()).notes[i],0);
  await tap('#undo');
  assert.equal((await current()).notes[i],(1 << n) | (1 << other));
  await tap(num(n));
  assert.equal(await text(cell(i)),String(n));
  assert.equal((await current()).notes[i],0);
  assert.equal(await page.locator('.cell.wrong').count(),0);
  await tap('#undo');
  assert.equal((await current()).values[i],0);
  await tap('#menu');
  await choice('Tallenna peli');
  const saved = await current();
  assert(saved.savedAt);
  await page.reload();
  assert.deepEqual(await current(),saved);
  await tap('#menu');
  await choice('Uusi sudoku');
  await choice('Keskitaso');
  await checkLayout(320,568);
  await tap('#save');
  await tap('#menu');
  await choice('Tallennetut pelit');
  await choice('Helppo');
  assert.deepEqual(await current(),saved);
  assert.equal((await state()).games.length,2);
  await tap('#menu');
  await choice('Tallennetut pelit');
  await tap('#content .delete');
  await choice('Poista tallennus');
  assert.equal((await state()).games.length,1);
  await tap('#close');

  // Ratkaisu pelin painikkeilla ja lataus uudestaan eivät tuplaa pisteitä.
  for (const [level,name] of ['Helppo','Keskitaso','Vaikea'].entries()) {
    if (level) {
      await tap('#level');
      await choice(name);
    }
    const before = await current();
    assert.equal(before.level,level);
    await page.evaluate(puzzle => {
      const solution = Sudoku.solve(puzzle);
      puzzle.forEach((v,i) => {
        if (v) return;
        document.querySelector('[data-cell="' + i + '"]').click();
        document.querySelector('[data-number="' + solution[i] + '"]').click();
      });
    },before.puzzle);
    assert.equal(await text('#heading'),'Sudoku ratkaistu!');
    assert.equal(await text('#score'),[100,300,700][level] + ' p');
    assert.equal((await current()).savedAt,0);
    await choice('Katso ratkaisua');
    await page.reload();
    assert.equal(await text('#score'),[100,300,700][level] + ' p');
    assert.equal(await page.locator('#keys button:disabled').count(),9);
    assert.equal(await page.locator('#undo:disabled').count(),1);
  }
  assert.deepEqual((await state()).wins,[1,1,1]);
  await tap('#level');
  await choice('Vaikea');
  const open = await current();
  await tap(cell(open.puzzle.indexOf(0)));
  await tap(num(3));
  await tap('#level');
  await choice('Helppo');
  assert.equal((await state()).games.length,2);
  assert((await state()).games[1].savedAt);
  await tap('#menu');
  await choice('Ulkoasu');
  await choice('Vaalea');
  await page.reload();
  assert.equal(await page.locator('html.light').count(),1);
  await tap('#menu');
  await choice('Varmuuskopio');
  const download = page.waitForEvent('download');
  await choice('Vie tiedostona');
  const path = await (await download).path();
  const snapshot = await state();
  assert.deepEqual(JSON.parse(fs.readFileSync(path,'utf8')),snapshot);
  await choice('Vie tai tuo tekstinä');
  const backup = await page.locator('textarea').inputValue();
  assert.deepEqual(JSON.parse(backup),snapshot);
  const corrupted = JSON.parse(backup);
  corrupted.games[0].puzzle.fill(0);
  await page.locator('textarea').fill(JSON.stringify(corrupted));
  await choice('Tuo tekstistä');
  assert.equal(await text('#heading'),'Tuonti ei onnistunut');
  assert.deepEqual(await state(),snapshot);
  await tap('#close');
  await tap('#level');
  await choice('Keskitaso');
  await tap('#menu');
  await choice('Varmuuskopio');
  await page.locator('input[type=file]').setInputFiles(path);
  await choice('Palauta varmuuskopio');
  assert.deepEqual(await state(),snapshot);
  await tap('#menu');
  await choice('Varmuuskopio');
  await choice('Vie tai tuo tekstinä');
  await page.locator('textarea').fill(backup);
  await choice('Tuo tekstistä');
  await choice('Palauta varmuuskopio');
  assert.deepEqual(await state(),snapshot);
  assert.deepEqual(errors,[]);
  console.log('Selain · asettelu, napautukset, muistiinpanot, kumous, tallennukset, ratkaisut, pisteet, teema ja varmuuskopiot kunnossa');
}

(async () => {
  const browser = process.env.WEBKIT ? await webkit.launch() :
    await chromium.launch({executablePath:process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)});
  try { await run(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
