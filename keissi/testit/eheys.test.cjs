'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const inspect=require('./tarkista-holvi.cjs');

test('Luettelo, irralliset osat ja taulukon solut',async t=>{
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'keissi-test-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const root=path.join(dir,'luotsi.json'),parts=path.join(dir,'keissi-v8','parts');
 fs.mkdirSync(parts,{recursive:true});
 function put(s){
  const sha=createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
  fs.writeFileSync(path.join(parts,sha+'.part'),s);
  return sha
 }
 const cell='maps/m/sheets/n/t/0';
 const row=(k,v)=>[k,[put(JSON.stringify(v))]];
 const layout=[['version'],['maps',['maps/m']],['people',['people/p']]];
 const list=[row('field/version',10),row('maps/m',{id:'m',nodes:[{id:'n',book:{tabs:[{id:'t',cellChunks:[cell]}]}}]}),
  row(cell,{A1:'Ää 😀'}),row('people/p',{id:'p'}),row('layout',layout)];
 const format='keissi-parts-1';
 const save=rows=>fs.writeFileSync(root,JSON.stringify({format,rows}));
 save(list);
 assert.deepEqual(await inspect(root),{rows:5,parts:5,unused:0});
 let content=JSON.stringify({format,rows:list});
 fs.writeFileSync(root,JSON.stringify({format,directory:[put(content.slice(0,20)),put(content.slice(20))]}));
 assert.equal((await inspect(root)).parts,7);
 for(let bad of [[...list,list[1]],list.filter(([k])=>k!==cell),
  [...list.slice(0,-1),row('layout',[...layout.slice(0,-1),['people',[]]])],
  [...list.slice(0,-2),row('people/p',{id:'q'}),list.at(-1)]]){
  save(bad);
  await assert.rejects(inspect(root))
 }
 save(list);
 assert.ok((await inspect(root)).unused>0);
 fs.appendFileSync(path.join(parts,list[2][1][0]+'.part'),' ');
 await assert.rejects(inspect(root))
});
