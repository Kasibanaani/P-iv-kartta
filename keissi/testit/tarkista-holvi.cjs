#!/usr/bin/env node
// Read-only preflight for writers of Keissi's split format. Uses the same
// directory and row checks as the app. Input is JSON, never executable code.
// Usage: node keissi/testit/tarkista-holvi.cjs /path/to/data/luotsi.json
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function section(start,end){
 const i=source.indexOf(start),j=source.indexOf(end,i+start.length);
 if(i<0||j<0)throw Error('Tarkistimen rajaus on vanhentunut.');
 return source.slice(i,j)
}
const checks=[
 section('const seriesFields=', 'function freezeData('),
 section('const partFormat=', 'function decoded('),
 section('function validHashes(', '// Verified parts'),
 section('function validateRows(', 'async function unpackParts(')
].join('\n');
const runtime=new Function('getBlob',checks+'\nreturn {readDirectory,validateRows,partFormat}');
const decode=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
async function inspect(file){
 const dir=path.join(path.dirname(file),'keissi-v8','parts'),used=new Set();
 const getBlob=sha=>{
  const part=path.join(dir,sha+'.part');
  if(!fs.lstatSync(part).isFile())throw Error('Osan pitää olla tiedosto.');
  const bytes=fs.readFileSync(part);
  if(bytes.length>600000)throw Error('Liian suuri osa.');
  const id=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(id!==sha)throw Error('Osan sisältö on muuttunut.');
  used.add(sha);
  return decode(bytes)
 };
 const {readDirectory,validateRows,partFormat}=runtime(getBlob);
 const root=JSON.parse(decode(fs.readFileSync(file)));
 if(root.format!==partFormat||root.directory&&root.rows)throw Error('Odotettiin yhtä osahakemistoa.');
 const entries=await readDirectory(root),rows=new Map();
 for(const [key,ids] of entries){
  const value=ids.map(getBlob).join('');
  JSON.parse(value);
  rows.set(key,value)
 }
 validateRows(rows);
 const extra=fs.readdirSync(dir).filter(n=>n.endsWith('.part')&&!used.has(n.slice(0,-5)));
 return {rows:rows.size,parts:used.size,unused:extra.length}
}
if(require.main===module){
 inspect(process.argv[2]).then(({rows,parts,unused})=>{
  console.log('Osahakemisto kunnossa. Rivejä',rows,'· osia',parts,'· luettelon ulkopuolisia tiedostoja',unused)
 }).catch(()=>{
  // Parse errors may quote private bytes. Never echo the exception or input.
  console.error('Tarkistus epäonnistui. Tarkista polku, osien sisältö ja luettelon kaikki rivit. Älä julkaise.');
  process.exitCode=1
 })
}
module.exports=inspect;
