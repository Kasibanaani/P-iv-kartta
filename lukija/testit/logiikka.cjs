'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
new vm.Script(code);
const books=JSON.parse(html.split('type="application/json">')[1].split('</script>')[0]);
const lib=code.split('// Kirjasto, lukupaikka')[0].split("'use strict';")[1];
const {validate,graph,capacity,score,swipe,mergePos,latest,exchange,recordPath,validBackup,fresh,esc,make}=new Function(lib+
 'let infos=[],graphs={},book,local=()=>({});function make(b){book=b;return b.sivut.flatMap(p=>p.sisalto.map(block))}return {validate,graph,capacity,score,swipe,mergePos,latest,exchange,recordPath,validBackup,fresh,esc,make}')();
validate(books);
for(const b of books)assert(make(b).every(x=>typeof x==='string'&&x.length));
const broken=structuredClone(books);
broken[0].sivut[0].sisalto.push('[[puuttuu|virhe]]');
assert.throws(()=>validate(broken),/Puuttuva sivu/);
assert.throws(()=>graph('flowchart TD\nA["A"]\nA --> A'));
assert.throws(()=>graph('flowchart TD\nA["A"]\nclick A "https://invalid"'));
assert.equal(esc('<img src=x>'),'&lt;img src=x&gt;');
for(const gap of [0,1])for(let t=0;t<=18;t++){
 let n=0;while(n*3+n*gap+3<=t)n++;
 assert.equal(capacity({kesto:3,pisteet:2,halukkaat:6},t,gap).seats,Math.min(2*n,6));
}
assert(score({oikeat:[1,3]},[3,1]));assert(!score({oikeat:[1,3]},[3]));
assert.equal(swipe(72,58,150),0);assert.equal(swipe(-100,14,310),1);
assert.equal(swipe(-80,2,1000),0);assert.equal(swipe(90,16,130),-1);
const record={id:'a'.repeat(24),laji:'kommentit',sivu:'yhteinen-ajattelu/kartta',teksti:'Miten?',aika:1200};
const note={...record,laji:'muistiinpanot',id:'b'.repeat(24),teksti:'Oma merkintä'};
const start=fresh();
start.pos[record.sivu]={at:100,y:19};start.local={'test':'ei-synkkaan'};
for(const r of [record,note]){start.entries[r.id]=r;start.queue.push(r.id)}
validBackup(start);
const remote=new Map(books.map(b=>['lukija/kirjat/'+b.id+'.json',b]));
const other='havainnot/vuorot';
remote.set('lukija/lukukohdat/toinen.json',{v:1,sivut:{[other]:{at:540,y:23}}});
let pending,writes=0,conflict=true;
async function git(p,method='GET',b){
 if(p==='ref/heads/main')return {object:{sha:'head'}};
 if(p==='commits/head')return {tree:{sha:'old'}};
 if(p==='trees/old?recursive=1')return {tree:[...remote.keys()].map((path,i)=>({path,type:'blob',sha:String(i)}))};
 if(p.startsWith('blobs/'))return {encoding:'base64',content:Buffer.from(JSON.stringify([...remote.values()][+p.slice(6)])).toString('base64')};
 if(p==='trees'){
  assert.equal(method,'POST');assert.equal(b.base_tree,'old');writes++;
  assert(!JSON.stringify(b).includes('ei-synkkaan'));pending=b.tree;
  assert(pending.every(f=>!f.path.startsWith('lukija/kirjat/')));return {sha:'new'};
 }
 if(p==='commits'){assert.equal(b.parents[0],'head');return {sha:'com'}}
 if(p==='refs/heads/main'){
  assert.equal(method,'PATCH');assert.equal(b.force,false);
  if(conflict)throw Error('ristiriita');
  pending.forEach(f=>remote.set(f.path,JSON.parse(f.content)));
  return {object:{sha:'com'}};
 }
 throw Error('Odottamaton '+p);
}
(async()=>{
 await assert.rejects(exchange(start,git),/ristiriita/);assert.equal(start.queue.length,2);
 conflict=false;const result=await exchange(start,git);
 assert(remote.has(recordPath(record)));assert(remote.has(recordPath(note)));
 assert.equal(latest(result.pos,Object.keys(result.pos)),other);
 const restored=await exchange(fresh(),git);
 assert.equal(restored.entries[note.id].teksti,note.teksti);
 assert.equal(restored.books.length,2);
 const prev=writes;await exchange({...start,...result,queue:[],dirty:false},git);assert.equal(prev,writes);
 await assert.rejects(exchange(start,async p=>p.startsWith('trees/')?{truncated:true}:git(p)),/vajaaksi/);
 console.log('OK · sivut, kaaviot, linkit, vuorot, pyyhkäisyt, koe, kahden laitteen synkka, ristiriita ja uusintayritys');
})().catch(e=>{console.error(e);process.exitCode=1});

