// node testit/kokeilu5.cjs [edellinen/index.html]
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=path.resolve(__dirname,'../index.html');
function open(file){
 const code=fs.readFileSync(file,'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
 return Function(code+';return {makeEngine,joinCity,CITIES,TJ}')()
}
const current=open(html),old=process.argv[2]?open(process.argv[2]):current;
const game=(e,id,parts)=>e.makeEngine(e.joinCity(id,parts));
const story=current.TJ.create();story.explore();assert.equal(story.skill().at,0);assert(!story.dump().kokeilu);
assert.equal(story.foes.length,178);
for(const id of ['hki','tre','jyv']){
 const parts=current.CITIES[id].parts.map(k=>require('../maailma/'+k+'/alue.json'));
 const t=game(current,id,parts),prev=game(old,id,parts.filter(p=>old.CITIES[id].parts.includes(p.id))).create();
 prev.hits=5;prev.foes[2].hp=0;prev.foes[2].dead=true;
 const saved=prev.dump(),s=t.create(saved);
 const n=prev.foes.length,base=s.foes.length;s.explore();const added=s.foes.slice(base);
 assert.equal(s.hits,5);assert.equal(s.skill().at,22);assert(!s.drill);
 const d=s.dump();
 assert(t.okSave(d));assert.deepEqual(d.foeIds.slice(0,n),saved.foeIds);
 assert.deepEqual(d.foes.slice(0,n),t.create(saved).dump().foes.slice(0,n));
 assert(added.length>0&&added.length<=90&&added.length<=n*.35);
 assert.equal(new Set(d.foeIds).size,d.foeIds.length);
 assert(added.every(f=>s.W.free(f.x,f.z,.33)&&t.DIST(s.P,f)>9.99));
 const near=added.filter(f=>t.DIST(s.P,f)<23);
 assert(near.length&&near.length<=3);
 s.explore();assert.deepEqual(s.dump(),d);
 const again=t.create(d);again.explore();
 // Kulma normalisoidaan jokaisessa viennissä trigonometrian avulla.
 const comparable=v=>({...v,foes:v.foes.map(([x,z,a,...r])=>[x,z,a.toFixed(9),...r])});
 assert.deepEqual(comparable(again.dump()),comparable(d));
 const hit=added[0];hit.hp=0;hit.dead=true;
 const after=t.create(s.dump());after.explore();assert(after.foes.find(f=>f.uid===hit.uid).dead);
 s.step(1/60,{shot:{move:'spin',spinDir:-1}});assert.equal(s.P.move,'spin');
 const training=t.practice();training.explore();assert.equal(training.skill().at,0);assert.equal(training.foes.length,4);
 console.log('OK',id,base,'+',added.length,'=',s.foes.length,'lähellä',near.map(f=>t.DIST(s.P,f).toFixed(1)).join(', '),'m · V1, taito, Pyörre ja harjoittelun eristys')
}
