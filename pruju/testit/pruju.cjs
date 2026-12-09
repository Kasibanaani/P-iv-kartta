/* Pruju: selaintestit Chromiumilla (Playwright) ja GitHub-rajapinnan vastine muistissa. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function server() {
  return new Promise(res => {
    const s = http.createServer((q, r) => { r.writeHead(200, {'content-type': 'text/html; charset=utf-8'}); r.end(HTML); });
    s.listen(0, '127.0.0.1', () => res({url: 'http://127.0.0.1:' + s.address().port + '/', close: () => new Promise(c => s.close(c))}));
  });
}

/* Holvin vastine: polku -> sisältö, sha = sisällön tiiviste */
function fakeVault(initial = {}) {
  const files = new Map(Object.entries(initial)), blobs = new Map();
  let tv = 1, puts = 0, deletes = 0;
  const sha = t => { const s = crypto.createHash('sha1').update(t).digest('hex'); blobs.set(s, t); return s; };
  const shaOf = p => sha(files.get(p));
  return {
    files, get puts() { return puts; }, get deletes() { return deletes; },
    set(p, t) { files.set(p, t); tv++; },
    async route(route) {
      const req = route.request(), u = new URL(req.url()), m = req.method();
      const p = decodeURIComponent(u.pathname.replace(/^\/repos\/Kasibanaani\/vault123/, ''));
      const json = (o, status = 200) => route.fulfill({status, contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify(o)});
      if (m === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}});
      if (p === '/branches/main') return json({commit: {sha: 'c' + tv, commit: {tree: {sha: 't' + tv}}}});
      if (p.startsWith('/git/trees/')) return json({truncated: false, tree: [...files.keys()].map(k => ({path: k, type: 'blob', sha: shaOf(k)}))});
      if (p.startsWith('/git/blobs/')) { const s = p.split('/').pop(); return blobs.has(s) ? json({content: Buffer.from(blobs.get(s)).toString('base64')}) : json({message: 'Not Found'}, 404); }
      if (p.startsWith('/contents/')) {
        const fp = p.slice('/contents/'.length), body = JSON.parse(req.postData() || '{}');
        if (m === 'PUT') {
          if (files.has(fp) && !body.sha) return json({message: "Invalid request. \"sha\" wasn't supplied."}, 422);
          if (files.has(fp) && body.sha !== shaOf(fp)) return json({message: 'is at ' + shaOf(fp) + ' but expected ' + body.sha}, 409);
          files.set(fp, Buffer.from(body.content, 'base64').toString('utf8')); tv++; puts++;
          return json({content: {sha: shaOf(fp)}}, 201);
        }
        if (m === 'DELETE') {
          if (!files.has(fp)) return json({message: 'Not Found'}, 404);
          if (body.sha !== shaOf(fp)) return json({message: 'sha mismatch'}, 409);
          files.delete(fp); tv++; deletes++; return json({commit: {}});
        }
      }
      return json({message: 'unknown ' + m + ' ' + p}, 404);
    }
  };
}

let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require('/opt/node22/lib/node_modules/playwright'); }

async function open(browser, srv, vault, viewport, token = true) {
  const ctx = await browser.newContext({viewport, hasTouch: true, deviceScaleFactor: 1});
  await ctx.route('https://api.github.com/**', r => vault.route(r));
  if (token) await ctx.addInitScript(() => { if (!localStorage.getItem('pruju:gh')) localStorage.setItem('pruju:gh', JSON.stringify({token: 'testi'})); });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(srv.url);
  return {ctx, page, errors};
}
const md = (page, p) => page.evaluate(p => window.PRUJU.S.files[p] && window.PRUJU.S.files[p].md, p);
const sync = page => page.evaluate(() => window.PRUJU.syncNow());
async function noOverflow(page, label) {
  const o = await page.evaluate(() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth}));
  assert.ok(o.sw <= o.cw, label + ': vaakavieritys ' + JSON.stringify(o));
}
async function barFits(page, label) {
  const r = await page.evaluate(() => [...document.querySelectorAll('#bar button,#bar .bsp')].map(b => { const q = b.getBoundingClientRect(); return [q.left, q.right, q.height]; }));
  const w = await page.evaluate(() => innerWidth);
  const bh = await page.evaluate(() => document.getElementById('bar').getBoundingClientRect().height);
  assert.ok(bh <= 46, label + ': alapalkki liian korkea ' + bh);
  for (const [l, rr, hh] of r) { assert.ok(l >= 0 && rr <= w + 0.5, label + ': alapalkin nappi ulkona ' + l + '..' + rr); assert.ok(hh >= 36, label + ': nappi alle 36 px'); }
}

test('tiedostomuoto: jäsennys ja kirjoitus säilyvät', async () => {
  const browser = await playwright.chromium.launch();
  const srv = await server();
  try {
    const {ctx, page, errors} = await open(browser, srv, fakeVault(), {width: 390, height: 844}, false);
    const src = ['---', 'tyyppi: pruju', 'pruju: tyo', 'otsikko: Ensikäynti', 'aihesanat: [lomakkeet, "ensi käynti"]', 'oma: säilyy', '---', '# Ensikäynti', '',
      'Tavallinen kappale, jossa [[tyo-lomakkeet|lomakkeet]] ja **lihava**.', '',
      '::: laatikko {savy=3 id=ydin}', '## Ydin', '- yksi', '- kaksi', ':::', '',
      '::: nappi {linkki=tyo-lomakkeet}', 'Lomakkeisiin', ':::', '',
      '::: nappi {vieri linkki=tyo-a}', 'A', ':::', '',
      '::: upotus {lahde=tyo-muu#k1}', ':::', ''].join('\n');
    const r = await page.evaluate(s => { const d = window.PRUJU.parseDoc(s); return {d, out: window.PRUJU.serDoc(d)}; }, src);
    assert.equal(r.d.title, 'Ensikäynti');
    assert.deepEqual(r.d.blocks.map(b => b.t), ['teksti', 'laatikko', 'nappi', 'nappi', 'upotus']);
    assert.equal(r.d.blocks[1].a.savy, '3');
    assert.equal(r.d.blocks[3].a.vieri, true);
    assert.equal(r.out, src);
    const again = await page.evaluate(s => window.PRUJU.serDoc(window.PRUJU.parseDoc(s)), r.out);
    assert.equal(again, src);
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally { await srv.close(); await browser.close(); }
});

test('rakennus puhelimella, luku, linkit, suodatus ja Holvi-synkka', {timeout: 180000}, async () => {
  const browser = await playwright.chromium.launch();
  const srv = await server();
  const vault = fakeVault({'tieto/muu.md': '---\ntyyppi: tieto\n---\n# Muu\n'});
  try {
    for (const viewport of [{width: 390, height: 844}, {width: 320, height: 568}]) {
      const W = viewport.width, L = 'leveys ' + W;
      const {ctx, page, errors} = await open(browser, srv, vault, viewport);
      await page.waitForTimeout(400);
      if (W === 390) {
        /* uusi ohjekirja ja sivut */
        await page.click('[data-act=newK]');
        await page.fill('#newK', 'Työ');
        await page.press('#newK', 'Enter');
        await page.waitForSelector('#newP');
        await page.fill('#newP', 'Ensikäynti'); await page.press('#newP', 'Enter');
        await page.fill('#newP', 'Lomakkeet'); await page.press('#newP', 'Enter');
        await page.fill('#newP', 'Kolmas'); await page.press('#newP', 'Enter');
        const pages = await page.evaluate(() => window.PRUJU.ix().K['tyo'].pages);
        assert.deepEqual(pages, ['tyo-ensikaynti', 'tyo-lomakkeet', 'tyo-kolmas']);
        await noOverflow(page, L + ' sisällys'); await barFits(page, L + ' sisällys');
        /* järjestys raahaamalla kahvasta: Kolmas ylimmäksi */
        const g = await page.locator('.trow[data-n="tyo-kolmas"] .tgrip').boundingBox();
        const top = await page.locator('.trow[data-n="tyo-ensikaynti"]').boundingBox();
        await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down();
        for (let s = 1; s <= 8; s++) { await page.mouse.move(g.x + g.width / 2, g.y + (top.y + 4 - g.y) * s / 8); await page.waitForTimeout(30); }
        await page.mouse.up();
        assert.deepEqual(await page.evaluate(() => window.PRUJU.ix().K['tyo'].pages), ['tyo-kolmas', 'tyo-ensikaynti', 'tyo-lomakkeet']);
        await page.click('[data-act=edit]');
        /* sivun muokkaus */
        await page.click('[data-act=openP][data-n="tyo-ensikaynti"]');
        await page.click('[data-act=edit]');
        await page.click('.tail');
        await page.keyboard.type('Katso lomakkeet ennen käyntiä');
        await page.waitForSelector('#ebar:not([hidden])');
        /* sanan linkitys: kursori sanaan "lomakkeet" */
        await page.evaluate(() => { const ed = document.querySelector('.ed[data-i="0"]'); const t = ed.firstChild; const r = document.createRange(); r.setStart(t, 8); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
        await page.waitForTimeout(80);
        assert.match(await page.textContent('#elbl'), /lomakkeet/);
        await page.click('[data-act=elink]');
        await page.click('.pkd [data-act=pickP][data-n="tyo-lomakkeet"]');
        await page.waitForTimeout(100);
        let m = await md(page, 'pruju/tyo/tyo-ensikaynti.md');
        assert.match(m, /Katso \[\[tyo-lomakkeet\|lomakkeet\]\] ennen käyntiä/);
        /* laatikko ja kaksi nappia rinnakkain */
        await page.click('#ebar [data-act=add]'); await page.click('[data-act=addK][data-v=laatikko]');
        await page.keyboard.type('Ydinasia');
        await page.click('#ebar [data-act=ehide]');
        await page.click('#bar [data-act=add]'); await page.click('[data-act=addK][data-v=nappi]');
        await page.click('.pkd [data-act=pickP][data-n="tyo-lomakkeet"]');
        await page.click('#bar [data-act=add]'); await page.click('[data-act=addK][data-v=nappi]');
        await page.click('.pkd [data-act=pickP][data-n="tyo-kolmas"]');
        await page.click('[data-act=bmenu][data-i="3"]');
        await page.click('[data-act=bside]');
        await page.mouse.click(5, 60); /* ulkopuolinen napautus sulkee */
        assert.equal(await page.locator('.pkd').count(), 0);
        m = await md(page, 'pruju/tyo/tyo-ensikaynti.md');
        assert.match(m, /::: laatikko\nYdinasia\n:::/);
        assert.match(m, /::: nappi \{linkki=tyo-lomakkeet\}\nLomakkeet\n:::/);
        assert.match(m, /::: nappi \{vieri linkki=tyo-kolmas\}\nKolmas\n:::/);
        /* koko alakulman väkäsestä: vasen nappi leveämmäksi */
        const rs = await page.locator('.brs[data-i="2"]').boundingBox();
        await page.mouse.move(rs.x + 12, rs.y + 12); await page.mouse.down();
        for (let s = 1; s <= 6; s++) { await page.mouse.move(rs.x + 12 + s * 10, rs.y + 12); await page.waitForTimeout(20); }
        await page.mouse.up();
        m = await md(page, 'pruju/tyo/tyo-ensikaynti.md');
        assert.match(m, /::: nappi \{lev=1\.\d+ linkki=tyo-lomakkeet\}/);
        /* kumoa palauttaa tasaleveyden */
        await page.click('[data-act=undo]');
        assert.doesNotMatch(await md(page, 'pruju/tyo/tyo-ensikaynti.md'), /lev=/);
        /* aihesana */
        await page.click('[data-act=tagAdd]'); await page.fill('#tagIn', 'lomakkeet'); await page.press('#tagIn', 'Enter');
        assert.match(await md(page, 'pruju/tyo/tyo-ensikaynti.md'), /aihesanat: \[lomakkeet\]/);
        /* upotus: Kolmas-sivulle Ensikäynnin laatikko */
        await page.click('[data-act=edit]');
        await page.click('[data-act=next]');
        assert.equal(await page.evaluate(() => window.PRUJU.S.nav.n), 'tyo-lomakkeet');
        await page.click('[data-act=back]');
        assert.equal(await page.evaluate(() => window.PRUJU.S.nav.n), 'tyo-ensikaynti');
        await page.evaluate(() => window.PRUJU.go({v: 'sivu', k: 'tyo', n: 'tyo-kolmas'}));
        await page.click('[data-act=edit]');
        await page.click('#bar [data-act=add]'); await page.click('[data-act=addK][data-v=upotus]');
        await page.click('.pkd [data-act=pickP][data-n="tyo-ensikaynti"]');
        await page.click('.pkd [data-act=pickB][data-i="1"]');
        assert.match(await md(page, 'pruju/tyo/tyo-kolmas.md'), /::: upotus \{lahde=tyo-ensikaynti#k\w+\}/);
        await page.click('.ed[data-src]'); await page.keyboard.press('End'); await page.keyboard.type(' muuttui');
        await page.click('#ebar [data-act=ehide]');
        await page.click('[data-act=edit]');
        assert.match(await md(page, 'pruju/tyo/tyo-ensikaynti.md'), /Ydinasia muuttui/);
        assert.equal(await page.locator('.k-laatikko').first().textContent(), 'Ydinasia muuttui');
        /* lukutila: nappi vie sivulle, linkki toimii, takaisin */
        await page.evaluate(() => window.PRUJU.go({v: 'sivu', k: 'tyo', n: 'tyo-ensikaynti'}));
        await noOverflow(page, L + ' sivu'); await barFits(page, L + ' sivu');
        const b2 = await page.locator('.k-nappi').nth(0).boundingBox(), b3 = await page.locator('.k-nappi').nth(1).boundingBox();
        assert.ok(Math.abs(b2.y - b3.y) < 1 && Math.abs(b2.width - b3.width) < 2, L + ': napit rinnakkain tasan');
        await page.click('.k-nappi >> nth=1');
        assert.equal(await page.evaluate(() => window.PRUJU.S.nav.n), 'tyo-kolmas');
        await page.click('[data-act=back]');
        await page.click('.lk[data-go="tyo-lomakkeet"]');
        assert.equal(await page.evaluate(() => window.PRUJU.S.nav.n), 'tyo-lomakkeet');
        /* lukutilassa sivu ei vieri sisällön ohi */
        const sc = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        assert.ok(sc <= 2, L + ': lyhyt sivu vierii ' + sc);
        /* suodatus aihesanalla: vain Ensikäynti */
        await page.click('[data-act=toc]');
        await page.click('[data-act=ftag][data-t=lomakkeet]');
        assert.equal(await page.locator('.trow').count(), 1);
        await page.click('[data-act=openP]');
        assert.match(await page.textContent('#hd'), /1\/1 · suodatettu/);
        await page.click('[data-act=toc]');
        await page.click('[data-act=ftag][data-t=lomakkeet]');
        /* asetukset: paletti ja pohja tallentuvat ohjekirjaan */
        await page.click('[data-act=menu]'); await page.click('[data-act=sub][data-s=kirja]');
        await page.click('[data-act=kset][data-key=paletti][data-v=metsa]');
        await page.click('[data-act=kset][data-key=pohja][data-v=yo]');
        await page.mouse.click(5, 60);
        assert.match(await md(page, 'pruju/tyo/_kirja.md'), /paletti: metsa/);
        assert.match(await md(page, 'pruju/tyo/_kirja.md'), /pohja: yo/);
        /* synkka Holviin */
        await sync(page);
        assert.ok(vault.files.has('pruju/tyo/_kirja.md'));
        assert.equal(vault.files.get('pruju/tyo/tyo-ensikaynti.md'), await md(page, 'pruju/tyo/tyo-ensikaynti.md'));
        assert.equal(await page.evaluate(() => Object.values(window.PRUJU.S.files).filter(f => f.dirty).length), 0);
        /* tekoäly kirjoittaa Holviin uuden sivun ja muuttaa vanhaa */
        vault.set('pruju/tyo/tyo-tekoaly.md', '---\ntyyppi: pruju\npruju: tyo\notsikko: Tekoälyn sivu\naihesanat: [uusi]\nlahde: claude\n---\n# Tekoälyn sivu\n\n::: laatikko {savy=4}\nAI kirjoitti tämän.\n:::\n');
        vault.set('pruju/tyo/tyo-lomakkeet.md', vault.files.get('pruju/tyo/tyo-lomakkeet.md').replace('# Lomakkeet\n', '# Lomakkeet\n\nHolvissa muokattu.\n'));
        await sync(page);
        assert.ok(await page.evaluate(() => !!window.PRUJU.ix().P['tyo-tekoaly']));
        assert.match(await md(page, 'pruju/tyo/tyo-lomakkeet.md'), /Holvissa muokattu/);
        /* ristiriita: sama sivu muuttuu laitteella ja Holvissa */
        await page.evaluate(() => window.PRUJU.editDoc('pruju/tyo/tyo-lomakkeet.md', d => { d.blocks.push({t: 'teksti', text: 'Laitteella', a: {}}); }));
        vault.set('pruju/tyo/tyo-lomakkeet.md', vault.files.get('pruju/tyo/tyo-lomakkeet.md') + '\nHolvissa taas.\n');
        await sync(page);
        assert.ok([...vault.files.keys()].some(k => /tyo-lomakkeet-ristiriita-/.test(k)), 'ristiriitakopio puuttuu');
        assert.match(await md(page, 'pruju/tyo/tyo-lomakkeet.md'), /Holvissa taas/);
        assert.ok(await page.evaluate(() => !Object.keys(window.PRUJU.ix().P).some(n => /ristiriita/.test(n))));
        /* sivun poisto vie arkistoon */
        assert.equal(await page.evaluate(() => window.PRUJU.S.nav.v), 'sisallys');
        await page.click('[data-act=edit]');
        const row = await page.locator('.trow[data-n="tyo-tekoaly"] .tgo').boundingBox();
        await page.mouse.move(row.x + 40, row.y + 10); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
        await page.click('[data-act=tdelYes]');
        await sync(page);
        assert.ok(!vault.files.has('pruju/tyo/tyo-tekoaly.md'));
        assert.ok(vault.files.has('arkisto/pruju/tyo/tyo-tekoaly.md'));
        await page.click('[data-act=edit]');
        /* muualla Holvissa oleva sivu löytyy haulla */
        vault.set('tieto/ohje-x.md', '---\ntyyppi: tieto\npruju: tyo\n---\n# Muualla oleva sivu\n\nTeksti.\n');
        await page.evaluate(async () => { const n = window.PRUJU.net; window.PRUJU.S.prefs.scanned = false; });
        await page.click('[data-act=menu]'); await page.click('.pkd [data-act=holvi]'); await page.click('.pkd [data-act=scan]');
        await page.waitForFunction(() => !window.PRUJU.net.busy);
        assert.ok(await page.evaluate(() => !!window.PRUJU.ix().P['ohje-x']));
        await page.mouse.click(5, 60);
      } else {
        /* toinen laite (320 px): sama Holvi, kaikki tulee synkassa */
        await page.waitForFunction(() => window.PRUJU.ix().K['tyo'] && window.PRUJU.ix().K['tyo'].pages.length >= 3, null, {timeout: 5000});
        await noOverflow(page, L + ' hylly'); await barFits(page, L + ' hylly');
        await page.click('[data-act=openK]');
        await noOverflow(page, L + ' sisällys'); await barFits(page, L + ' sisällys');
        await page.click('[data-act=openP][data-n="tyo-ensikaynti"]');
        await noOverflow(page, L + ' sivu'); await barFits(page, L + ' sivu');
        await page.click('[data-act=edit]');
        await noOverflow(page, L + ' muokkaus'); await barFits(page, L + ' muokkaus');
        const tail = await page.evaluate(() => document.querySelector('.tail').getBoundingClientRect().height);
        assert.ok(tail >= 260, L + ': muokkaustilassa tilaa alaspäin');
        /* uudelleenavaus: tila säilyy laitteella */
        await page.reload(); await page.waitForTimeout(300);
        assert.equal(await page.evaluate(() => window.PRUJU.S.nav.n), 'tyo-ensikaynti');
      }
      assert.deepEqual(errors, [], L + ': sivun virheet');
      await ctx.close();
    }
  } finally { await srv.close(); await browser.close(); }
});
