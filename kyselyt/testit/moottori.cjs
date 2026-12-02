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
  this.api = {demo, defaults, instructions, snapshot, response, evaluate, compile, readMarkdown, readTemplate, pdf, setRows, allItems};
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
assert.throws(()=>readTemplate(result),/version 1 tai 2 pohja/);
const md = '# Koepohja\n((olotila: =LIUKUSÄÄDIN(min = 0; max = 10; askel = 1; tallenna = "ei")))\n((olotulos: =olotila * 2))';
const imported = readMarkdown(md);
assert.equal(imported.questions[0].id,'olotila');
assert.equal(imported.results[0].id,'olotulos');
assert.throws(()=>readMarkdown(md.replace('"ei"','"päivään"')),/tallennus/);
assert.throws(()=>readMarkdown(md+'\n![x](https://example.org/img.png)'),/kuvat/);
assert.equal(pdf(t,v,result).type,'application/pdf');
console.log('Kaavat, siirrot, vastaustilat ja suojausasetukset kunnossa.');

const dynamic=demo();
const start=dynamic.sections[0];
start.title='Alkuarvio';
dynamic.sections.push(
  {...start,id:'osio2',title:'Kokeilu',start:'auttoi',activate:'=Alkuarvio.pisteet >= 5'},
  {...start,id:'osio3',title:'Muistaminen',showTitle:false,start:'mieleen',activate:'=Alkuarvio.pisteet >= 5',exclude:'=kokeilu = false'},
  {...start,id:'osio4',title:'Lopetus',start:'palaute'}
);
dynamic.results[0].section='osio1';
dynamic.results[0].formula='=NIMETTY("Kuinka hyödyllinen harjoitus oli?")';
dynamic.results.push({id:'johdettu',section:'osio2',title:'Tuplattu piste',formula:'=Alkuarvio."Harjoituksen hyödyllisyys" * 2',include:true},
  {id:'kokonais',title:'Kokonaispisteet',formula:'=SUMMA(Kokeilu."Tuplattu piste"; osio1.pisteet)',include:true});
const model=readTemplate({muoto:'kyselypohja',versio:2,pohja:dynamic});
const route=instructions(model);
const filling={values:new Map([['hyoty',6],['kokeilu',true],['mieleen',['Kuva']]]),skipped:new Set()};
const activeIds = current => Array.from(current.active,group=>group.section.id);
let current=snapshot(model,filling,route);
assert.deepEqual(activeIds(current),['osio1','osio2','osio3','osio4']);
assert.equal(current.totals.get('kokonais'),18);
assert.equal(response(model,filling,current).tulokset[1].osio,'osio2');
filling.values.set('kokeilu',false);
current=snapshot(model,filling,route);
assert.deepEqual(activeIds(current),['osio1','osio2','osio4']);
assert.equal(filling.values.has('mieleen'),false);
filling.values.set('hyoty',3);
current=snapshot(model,filling,route);
assert.deepEqual(activeIds(current),['osio1','osio4']);
assert.equal(current.totals.has('johdettu'),false);
assert.equal(current.totals.get('kokonais'),3);
model.sections[1].activate='=osio2.johdettu >= 5';
assert.throws(()=>instructions(model),/Tuntematon tai moniselitteinen viite/);
console.log('Osiojono, poissulun etusija, nimiviitteet ja välitulokset kunnossa.');

// Matriisi: väittämät omina kenttinään, pisteet kaavoihin, tekstituonti ja vienti.
const {setRows, allItems} = sandbox.api;
const matrixText = ['# Mieliala',
  'Vastaa viime viikon perusteella.',
  '((Viime viikko: =MATRIISI("Ei koskaan"; "Joskus"; "Usein"; pisteet = 0)))',
  '- Nukuin hyvin',
  '- Jaksoin harrastaa',
  '',
  '((Yhteensä: =SUMMA(NIMETTY("Nukuin hyvin"); NIMETTY("Jaksoin harrastaa"))))'].join('\n');
const mm = readMarkdown(matrixText);
assert.equal(mm.questions.length,1);
const mq = mm.questions[0];
assert.equal(mq.type,'matrix');
assert.deepEqual(JSON.parse(JSON.stringify(mq.rows)),[{id:'k1_1',title:'Nukuin hyvin'},{id:'k1_2',title:'Jaksoin harrastaa'}]);
assert.equal(mq.score,0);
assert.equal(mq.view,'table');
assert.equal(mm.intro,'Vastaa viime viikon perusteella.');
const mp = instructions(mm);
const ms = {values:new Map([['k1_1','Usein'],['k1_2','Joskus']]),skipped:new Set()};
const mv = snapshot(mm,ms,mp);
assert.equal(mv.totals.get(mm.results[0].id),3);
const mr = response(mm,ms,mv);
assert.deepEqual(JSON.parse(JSON.stringify(mr.vastaukset)),[
  {tunnus:'k1_1',kysymys:'Nukuin hyvin',tyyppi:'Matriisi',tila:'vastattu',arvo:'Usein',matriisi:'Viime viikko',pisteet:2},
  {tunnus:'k1_2',kysymys:'Jaksoin harrastaa',tyyppi:'Matriisi',tila:'vastattu',arvo:'Joskus',matriisi:'Viime viikko',pisteet:1}]);
assert.equal(pdf(mm,mv,mr).type,'application/pdf');
assert.equal(pdf(mm,null).type,'application/pdf');
// Pohjan vienti ja tuonti säilyttää väittämät; päällekkäinen viite hylätään.
const again = readTemplate(JSON.parse(JSON.stringify({muoto:'kyselypohja',versio:2,pohja:mm})));
assert.deepEqual(JSON.parse(JSON.stringify(again.questions[0].rows)),JSON.parse(JSON.stringify(mq.rows)));
const clash = JSON.parse(JSON.stringify({muoto:'kyselypohja',versio:2,pohja:mm}));
clash.pohja.questions[0].rows[1].id='k1_1';
assert.throws(()=>readTemplate(clash),/väittämien viitteet/);
assert.throws(()=>readMarkdown('((Kysely: =MATRIISI("a"; "b")))'),/väittämät/);
assert.throws(()=>readMarkdown('((M: =MATRIISI("a"; "b"; pisteet = 3)))\n- x'),/pisteet/);
// Ilman pisteitä kaava näkee vaihtoehdon tekstin.
mq.score=null;
assert.equal(snapshot(mm,ms,instructions(mm)).errors.size,1);
// Väittämä pitää viitteensä, kun rivejä siirretään tai muokataan paikallaan. Poistetun viite ei siirry uudelle riville.
setRows(mq,['Jaksoin harrastaa','Uusi rivi'],allItems(mm));
assert.deepEqual(mq.rows.map(r=>r.id),['k1_2','k1_3']);
setRows(mq,['Jaksoin harrastaa!','Uusi rivi','Kolmas'],allItems(mm));
assert.deepEqual(mq.rows.map(r=>r.id),['k1_2','k1_3','k1_4']);
assert.throws(()=>instructions(mm),/Tuntematon tai moniselitteinen viite: Nukuin hyvin/);
// Piilotettu matriisi tyhjentää väittämien vastaukset.
mm.results=[];
mq.when='=false';
const hidden = {values:new Map([['k1_2','Usein']]),skipped:new Set(['k1_3'])};
snapshot(mm,hidden,instructions(mm));
assert.equal(hidden.values.size+hidden.skipped.size,0);
console.log('Matriisi: tuonti, pisteet, vienti, viitteet ja piilotus kunnossa.');
