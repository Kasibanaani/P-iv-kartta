'use strict';

const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {createServer} = require('node:http');
const {join} = require('node:path');
const test = require('node:test');
const {runInNewContext} = require('node:vm');

const html = readFileSync(join(__dirname, '../index.html'), 'utf8');
const model = html.match(/<script id="model">([\s\S]*?)<\/script>/)[1];
const Kaiku = runInNewContext(model + '\nKaiku;', {atob,btoa,TextEncoder,TextDecoder,Uint8Array,setTimeout});
const batchName = 'kaiku-2026-11-29-a1b2c3d4';
const path = Kaiku.ROOT + batchName + '.md';
const one = batchName + '-001';
const two = batchName + '-002';
const thoughts = [
  'Hyvä järjestelmä vähentää niiden tilanteiden määrää, joissa tarvitset itsekuria.',
  'Kaikki ymmärrys ei edellytä lisää ajattelua. Osa ymmärryksestä syntyy vasta toiminnassa.'
];
const session = '845e60af-ff06-4a2d-8f99-1160ff1e69ac';
const legacyFields = {lens:'resonanssi-v1', question:'Tuntuuko tämä minulle henkilökohtaisesti merkitykselliseltä?'};
const md = [
  '---','tyyppi: tieto','otsikko: Kaiku – ajatuserä 1','kuvaus: Ajatuksia ihmisestä ja elämästä.',
  'tagit: [kaiku-kortit, kaiku-v1]','luotu: 2026-11-29','lahde: chatgpt','---','',
  '# Kaiku – ajatuserä 1','','## ' + one,'','Hyvä järjestelmä vähentää niiden tilanteiden',
  'määrää, joissa tarvitset itsekuria.','','## ' + two,'','Kaikki ymmärrys ei edellytä lisää ajattelua.',
  'Osa ymmärryksestä syntyy vasta toiminnassa.','','## Vastaukset',''
].join('\n');

function sha(value) {
  return createHash('sha1').update(value).digest('hex');
}

function file(raw) {
  return {type:'file', sha:sha(raw), encoding:'base64', content:Buffer.from(raw).toString('base64')};
}

function event(id, type, card, data, at = '2026-11-29T21:40:00Z') {
  return {id:'70a07eaf-a006-42f4-85e0-8eff621ff4c' + id, type, card, at, session, ...data};
}

function answer(id, card, value, at) {
  return event(id, 'answer', card, {value}, at);
}

function append(raw, ...events) {
  return Kaiku.appendEvents(path, raw, Kaiku.parseBatch(path, raw), events);
}

test('sopimuksen tyhjä ja täytetty esimerkki, pitkät rivit, UTF-8 ja CRLF', () => {
  assert.equal(Kaiku.parseBatch(path, md).events.length, 0);
  const raw = md.replace(/\n/g, '\r\n');
  const response = [answer(1, one, 'kylla'), answer(2, two, 'ei', '2026-11-29T21:40:15Z')];
  const withResponses = append(raw, ...response);
  const parsed = Kaiku.parseBatch(path, withResponses);
  assert.equal(parsed.cards[0].text, thoughts[0]);
  assert.equal(parsed.cards[1].text, thoughts[1]);
  assert.equal(parsed.events.length, 2);
  assert.ok(withResponses.startsWith(raw));
  assert.ok(!/(?<!\r)\n/.test(withResponses));
  assert.equal(append(withResponses, ...response), withResponses);
});

test('koko erä ohitetaan rikkinäisestä tagista, sisällöstä, ID:stä tai JSONL:stä', () => {
  for (const damaged of [
    md.replace(', kaiku-v1',''), md.replace(two, one), md.replace(two, two.replace('002','000')),
    md.replace(two,'eri-002'), md.replace('määrää','\nmäärää'), md.replace('määrää','**määrää**'),
    md.replace('## Vastaukset','## Muu'), md + '## Vastaukset\n',
    append(md, answer(1, one, 'kylla')).replace('"kylla"', '"huono"'),
    append(md, answer(1, one, 'kylla')).replace('21:40','99:40')
  ]) assert.throws(() => Kaiku.parseBatch(path, damaged));
  assert.throws(() => append(md, event(2, 'undo', one, {target:answer(1, one, 'ei').id})), /viittaa/);
  const confirmed = append(md, answer(1, one, 'ei'));
  assert.throws(() => append(confirmed, answer(1, one, 'kylla')), /kaksi eri sisältöä/);
});

test('viimeisin vastaus kortille, neutraali, peruminen ja kirjanmerkki', () => {
  const initial = answer(1, one, 'ei');
  const newer = answer(2, one, 'kylla');
  const neutral = answer(3, two, 'neutraali');
  const undo = event(4, 'undo', one, {target:newer.id});
  const saved = event(5, 'bookmark', two, {value:true});
  const unsaved = event(6, 'bookmark', two, {value:false}, '2026-11-29T21:40:00.100Z');
  const parsed = Kaiku.parseBatch(path, append(md, unsaved, undo, neutral, saved, newer, initial));
  const view = Kaiku.project(parsed.events);
  assert.equal(Kaiku.project([newer, initial]).active.get(one).value, 'kylla');
  assert.equal(view.active.get(one).value, 'ei');
  assert.equal(view.active.get(two).value, 'neutraali');
  assert.equal(view.bookmarks.get(two), false);
  assert.equal(view.seen.has(one), true);
});

test('vanhat vastausrivit ja varmuuskopiot luetaan ja yhdistetään saman tapahtumatunnuksen perusteella', () => {
  const oldAnswer = {...answer(1, one, 'ohitettu'), ...legacyFields};
  const currentAnswer = answer(1, one, 'neutraali');
  const undo = event(2, 'undo', one, {target:oldAnswer.id});
  const oldVault = append(md, currentAnswer).replace(JSON.stringify(currentAnswer), JSON.stringify(oldAnswer));
  const parsed = Kaiku.parseBatch(path, oldVault);
  assert.equal(Kaiku.project([oldAnswer]).active.get(one).value, 'neutraali');
  assert.equal(parsed.events[0].id, currentAnswer.id);
  assert.ok(!('lens' in parsed.events[0]));
  assert.equal(append(oldVault, currentAnswer), oldVault);
  const merged = append(md, oldAnswer, currentAnswer, undo);
  assert.ok(!merged.includes('ohitettu'));
  assert.ok(!merged.includes('question'));
  assert.equal(Kaiku.project(Kaiku.parseBatch(path, merged).events).active.has(one), false);
  const legacyBackup = JSON.stringify({app:'kaiku', version:1, pending:[{path,event:oldAnswer}]});
  assert.equal(Kaiku.backupItems(legacyBackup)[0].event.value, 'neutraali');
  assert.equal(JSON.parse(Kaiku.backupText([{path,event:oldAnswer}])).version, 2);
  assert.equal(Kaiku.backupItems(Kaiku.backupText([{path,event:oldAnswer}]))[0].event.value, 'neutraali');
});

test('kahden laitteen SHA-konflikti, idempotentti uusintayritys ja muuttumaton korttiosa', async () => {
  let remote = md;
  let puts = 0;
  const deviceA = answer(1, one, 'kylla');
  const deviceB = answer(2, two, 'ei');
  const request = async (url, method, body) => {
    if (!method) return file(remote);
    assert.equal(body.sha, sha(remote));
    if (++puts === 1) {
      remote = append(remote, deviceB);
      throw Object.assign(new Error('Konflikti'), {status:409});
    }
    remote = Buffer.from(body.content, 'base64').toString('utf8');
    return {content:{sha:sha(remote)}};
  };
  let merged = await Kaiku.pushBatch(request, 'main', path, [deviceA], Kaiku.parseBatch(path, md));
  assert.equal(merged.events.length, 2);
  merged = await Kaiku.pushBatch(request, 'main', path, [deviceA], merged);
  assert.equal(merged.events.length, 2);
  assert.equal(puts, 2);
  assert.ok(remote.startsWith(md));
  const changed = remote.replace('Hyvä järjestelmä', 'Uusi järjestelmä');
  await assert.rejects(Kaiku.pushBatch(async () => file(changed), 'main', path, [deviceA], merged), /kortit muuttuivat/);
});

test('selainkierros, katkaistu verkkoyhteys ja synkronointi Chromiumilla ja WebKitillä', {timeout:150000}, async t => {
  const playwright = require(process.env.KAIKU_PLAYWRIGHT || 'playwright');
  for (const name of (process.env.KAIKU_BROWSERS || 'chromium,webkit').split(',')) {
    await t.test(name, async () => {
      const executablePath = name === 'chromium' ? process.env.KAIKU_CHROMIUM : undefined;
      const browser = await playwright[name].launch({executablePath});
      try {
        for (const viewport of [{width:320,height:568},{width:390,height:844},{width:820,height:1180},{width:1280,height:900},{width:1440,height:900}]) {
          const context = await browser.newContext({viewport, colorScheme: viewport.width === 320 ? 'dark' : 'light'});
          const fixture = await fixtureServers();
          try {
            await browserFlow(context, fixture, viewport, name);
          } finally {
            await context.close();
            await fixture.close();
          }
        }
      } finally { await browser.close(); }
    });
  }
});

async function listen(server) {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return 'http://127.0.0.1:' + server.address().port;
}

async function fixtureServers() {
  const fixture = {remote:md, writes:0, failWrites:false};
  const api = createServer(async (request, response) => {
    if (fixture.unreachable) return request.socket.destroy();
    const headers = {'access-control-allow-origin':'*',
      'access-control-allow-methods':'GET, PUT, OPTIONS',
      'access-control-allow-headers':'Authorization, Content-Type, X-GitHub-Api-Version',
      'content-type':'application/json'};
    const send = (status, data) => response.writeHead(status, headers).end(JSON.stringify(data));
    if (request.method === 'OPTIONS') return send(200, {});
    if (request.headers.authorization !== 'Bearer fixture-only') return send(401, {});
    const prefix = '/repos/Kasibanaani/vault123';
    const apiPath = new URL(request.url, 'http://localhost').pathname.slice(prefix.length);
    const {remote} = fixture;
    const directory = (path, key) => ({tree:[{path,type:'tree',sha:sha(key)}]});
    const data = {
      '':{full_name:'Kasibanaani/vault123',default_branch:'main'},
      '/git/trees/main':directory('data','data'),
      ['/git/trees/' + sha('data')]:directory('kaiku','kaiku'),
      ['/git/trees/' + sha('kaiku')]:directory('kortit','kortit'),
      ['/git/trees/' + sha('kortit')]:{tree:[
        {path:batchName + '.md',mode:'100644',type:'blob',sha:sha(remote)},
        {path:'README.md',mode:'100644',type:'blob',sha:sha('ignore')}
      ]},
      ['/git/blobs/' + sha(remote)]:file(remote)
    };
    if (apiPath === '/contents/' + path) {
      if (request.method !== 'PUT') return send(200, file(remote));
      if (fixture.failWrites) return send(403, {});
      const bytes = [];
      for await (const chunk of request) bytes.push(chunk);
      const content = JSON.parse(Buffer.concat(bytes).toString('utf8'));
      if (content.sha !== sha(fixture.remote)) return send(409, {});
      fixture.remote = Buffer.from(content.content,'base64').toString('utf8');
      fixture.writes++;
      return send(200, {content:{sha:sha(fixture.remote)}});
    }
    return Object.hasOwn(data, apiPath) ? send(200, data[apiPath]) : send(404, {});
  });
  const origin = await listen(api);
  // Only the API address differs in the browser fixture; requests use native fetch and CORS.
  const modelFixture = model.replace('https://api.github.com', origin);
  const fingerprint = code => createHash('sha256').update(code).digest('base64');
  assert.ok(html.includes(fingerprint(model)), 'Tuotannon CSP-tiiviste ei vastaa koodia');
  const testHtml = html.replace(model, modelFixture).replace(fingerprint(model), fingerprint(modelFixture))
    .replace('connect-src https://api.github.com', 'connect-src ' + origin);
  const assets = {'/kaiku/':['text/html; charset=utf-8',testHtml], '/kaiku/index.html':['text/html; charset=utf-8',testHtml],
    '/kaiku/offline.js':['text/javascript',readFileSync(join(__dirname,'../offline.js'))]};
  const app = createServer((request, response) => {
    if (fixture.unreachable) return request.socket.destroy();
    const asset = assets[new URL(request.url, 'http://localhost').pathname];
    if (!asset) { response.writeHead(404).end(); return; }
    response.writeHead(200, {'Content-Type':asset[0]}).end(asset[1]);
  });
  fixture.url = await listen(app) + '/kaiku/';
  fixture.close = () => Promise.all([api,app].map(server => new Promise(resolve => server.close(resolve))));
  return fixture;
}

async function browserFlow(context, fixture, viewport, browserName) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto(fixture.url);
  const enabled = (id, value = true) => page.waitForFunction(
    ({id,value}) => document.getElementById(id).disabled === !value, {id,value});
  const text = (id, expected) => page.waitForFunction(({id,expected}) => document.getElementById(id).textContent === expected, {id,expected});
  const visible = id => page.locator('#' + id).waitFor({state:'visible'});
  await visible('welcome-action');
  await enabled('start', false);
  await page.locator('#welcome-action').click();
  await page.locator('#token').fill('fixture-only');
  await page.locator('#connect-button').click();
  await page.locator('#holvi').waitFor({state:'hidden'});
  await enabled('start');
  assert.equal(await page.locator('#order').inputValue(), 'shuffle');
  await page.locator('#order').selectOption('batch');
  await page.locator('#start').click();
  await visible('round');
  await text('claim', thoughts[0]);
  await text('question', Kaiku.QUESTION);
  assert.equal(await page.getByText(thoughts[1], {exact:true}).count(), 0);
  assert.equal(await page.locator('input[name="lens"], #library-lens, #skip').count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'ei vaakavieritystä ' + viewport.width);
  const buttons = await Promise.all(['answer-no','answer-neutral','answer-yes'].map(id => page.locator('#' + id).boundingBox()));
  assert.ok(buttons.every(button => button.y === buttons[0].y && button.height >= 44 && Math.abs(button.width - buttons[0].width) < 1));
  assert.ok(buttons[0].x < buttons[1].x && buttons[1].x < buttons[2].x);
  if (process.env.KAIKU_SCREENSHOTS && browserName === 'chromium' && [390,1440].includes(viewport.width)) {
    await page.screenshot({path:process.env.KAIKU_SCREENSHOTS + '/kaiku-' + viewport.width + '.png'});
  }

  // At the narrow mobile size exercise a real offline navigation and IndexedDB restore.
  if (viewport.width === 320) {
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    if (browserName === 'webkit') {
      // WebKit's offline emulation blocks navigation before reaching the service worker.
      fixture.unreachable = true;
    } else {
      await context.setOffline(true);
      await page.waitForFunction(() => !navigator.onLine);
    }
  }
  await page.keyboard.press('ArrowLeft');
  await text('claim', thoughts[1]);
  if (viewport.width === 320) {
    // Reopen a snapshot and unsent answer left by Kaiku 0.1.
    await page.evaluate(fields => new Promise((resolve, reject) => {
      const request = indexedDB.open('p-iv-kartta.kaiku.v1');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction('kaiku', 'readwrite');
        const store = transaction.objectStore('kaiku');
        const read = store.get('state');
        read.onsuccess = () => {
          const state = read.result;
          state.round.lens = fields.lens;
          Object.assign(state.pending[0].event, fields);
          store.put(state, 'state');
        };
        transaction.oncomplete = () => { db.close(); resolve(); };
        transaction.onabort = () => { db.close(); reject(transaction.error); };
      };
    }), legacyFields);
    await page.reload();
    await visible('round');
    await text('claim', thoughts[1]);
    assert.equal(fixture.writes, 0);
    assert.equal(await page.locator('#sync-label').textContent(), '1 odottaa');
    fixture.unreachable = false;
    if (browserName !== 'webkit') {
      await context.setOffline(false);
      await page.waitForFunction(() => navigator.onLine);
    }
  }
  await page.locator('#undo').click();
  await text('claim', thoughts[0]);
  await page.locator('#bookmark').click();
  await page.waitForFunction(() => document.getElementById('bookmark').getAttribute('aria-pressed') === 'true');
  await page.locator('#answer-yes').click();
  await text('claim', thoughts[1]);
  await text('question', Kaiku.QUESTION);
  if (viewport.width === 320) await page.keyboard.press('ArrowDown');
  else await page.locator('#answer-neutral').click();
  await visible('finish');
  await text('finish-summary', 'Kyllä 1 · Neutraali 1');
  await page.locator('#library-nav').click();
  await page.locator('#filter').selectOption('bookmarked');
  await text('lib-count','1 kortti');
  await page.locator('.lib-item').click();
  await text('detail-value', 'Kyllä');
  await page.keyboard.press('Escape');
  await page.locator('#filter').selectOption('neutraali');
  await text('lib-count','1 kortti');
  await page.locator('.lib-item').click();
  await text('detail-value', 'Neutraali');
  await page.keyboard.press('Escape');
  await page.locator('#holvi-nav').click();
  if (viewport.width === 320) {
    fixture.failWrites = true;
    await page.locator('#token').fill('fixture-only');
    await page.locator('#connect-button').click();
    await page.waitForFunction(() => document.getElementById('problem-list').textContent.includes('Kirjoitus estyi'));
    assert.equal(fixture.writes, 0);
    await page.locator('#holvi summary').last().click();
    await page.locator('#export-text').click();
    const backup = await page.locator('#backup').inputValue();
    assert.equal(JSON.parse(backup).pending.length, 5);
    await page.locator('#import-text').click();
    await text('backup-status','0 tapahtumaa lisätty jonoon.');
    fixture.failWrites = false;
  }
  await page.locator('#sync').click();
  await text('sync-label','Synkronoitu');
  assert.ok(fixture.writes >= 1);
  const persisted = Kaiku.parseBatch(path, fixture.remote).events;
  assert.equal(persisted.length, 5);
  assert.ok(persisted.some(event => event.type === 'undo'));
  assert.ok(persisted.some(event => event.type === 'answer' && event.value === 'neutraali'));
  assert.ok(!/fixture-only|"lens"|"question"/.test(fixture.remote));
  assert.deepEqual(errors, []);
}
