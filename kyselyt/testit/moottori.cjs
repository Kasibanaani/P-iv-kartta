const assert = require('node:assert/strict');
const {createHash, webcrypto} = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('appi.html','utf8');
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
assert.ok(html.includes('sha256-' + createHash('sha256').update(code).digest('base64')),'CSP hash');
assert.ok(fs.readFileSync('index.html','utf8').includes('sha256-' + createHash('sha256').update(code).digest('base64')),'Kuoren CSP hash');
const sandbox = {crypto:webcrypto, Blob, document:{createElement:()=>({getContext:()=>null})}};
vm.runInNewContext(code.split("if (window.parent === window")[0] + `
  this.api = {demo, defaults, instructions, snapshot, response, evaluate, compile, readMarkdown, readTemplate, pdf};
`, sandbox);
const {demo, instructions, snapshot, response, evaluate, compile, readMarkdown, readTemplate, pdf} = sandbox.api;
const t = demo(), p = instructions(t);
const s = {values:new Map([['hyoty',0],['kokeilu',true],['auttoi','hetkellinen'],['palaute','vastaus']]),skipped:new Set(['mieleen'])};
assert.equal(snapshot(t,s,p).shown.has('auttoi'),true);
s.values.set('kokeilu',false);
const v = snapshot(t,s,p);
assert.equal(v.shown.has('auttoi'),false);
assert.equal(s.values.has('auttoi'),false);
const result = response(t,s,v);
assert.deepEqual(JSON.parse(JSON.stringify(result.vastaukset.map(item=>[item.tila,item.arvo]))),[
  ['vastattu',0],['vastattu',false],['piilotettu',null],['ohitettu',null],['vastattu','vastaus']
]);
assert.equal(result.tulokset[0].arvo,0);
assert.equal(evaluate(compile('=SUMMA(hyoty; 2,5)',new Set(['hyoty'])),new Map([['hyoty',3]])),5.5);
assert.equal(evaluate(compile('JOS hyoty > 6: "jatka"\nMUUTEN: "tauko"',new Set(['hyoty'])),new Map([['hyoty',0]])),'tauko');
assert.throws(()=>compile('=JOS(false; KIRJAA("x"); 3)',new Set()),/paikallisessa/);
assert.throws(()=>compile('=[[holvi]].tulos',new Set()),/omia arvoja/);
assert.throws(()=>readTemplate(result),/version 1 pohja/);
const md = '# Koepohja\n((olotila: =LIUKUSÄÄDIN(min = 0; max = 10; askel = 1; tallenna = "ei")))\n((olotulos: =olotila * 2))';
const imported = readMarkdown(md);
assert.equal(imported.questions[0].id,'olotila');
assert.equal(imported.results[0].id,'olotulos');
assert.throws(()=>readMarkdown(md.replace('"ei"','"päivään"')),/tallennus/);
assert.throws(()=>readMarkdown(md+'\n![x](https://example.org/img.png)'),/kuvat/);
assert.equal(pdf(t,v,result).type,'application/pdf');
console.log('Kaavat, siirrot, vastaustilat ja suojausasetukset kunnossa.');
