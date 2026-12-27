// Nyrkit, potkut, horjahdukset ja kaatumiset oikeassa kaupunkimoottorissa.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const T=require('../botit/tappelu.js'),bots=require('../botit/botit.js'),play=require('../botit/toiminta.js'),gear=require('../harjoitus/valineet.js');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const read=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const {makeEngine,joinCity,CITIES}=Function(read('engine')+';return {makeEngine,joinCity,CITIES}')();
const TJ=makeEngine(joinCity('hki',CITIES.hki.parts.map(k=>require('../maailma/'+k+'/alue.json'))));
let world;
const free=(x,z,r)=>world.W.free(x,z,r);
const {hypot,PI,cos,sin,abs,max}=Math,d=(a,b)=>hypot(a.x-b.x,a.z-b.z);

// Asento: raaja on perillä osumassa, liike on jatkuva ja vasen peilaa oikean.
for(const name of Object.keys(T.moves))for(const flip of [false,true]){
 const g=T.start(name,{flip}),fast=[];
 let old=T.tip(g,0);
 for(let t=1/240;t<g.span;t+=1/240){
   const q=T.tip(g,t),v=hypot(...q.map((x,i)=>x-old[i]))*240;fast.push([v,t]);old=q;
   assert(T.vector(g,t).every(Number.isFinite),name);
   assert(v<60,name+' hyppää '+v)
 }
 const peak=fast.reduce((a,b)=>b[0]>a[0]?b:a);
 assert(peak[1]<=g.hit+.03&&peak[1]>g.hit*.35,name+' huippu '+peak[1]+' osuma '+g.hit);
 assert(T.tip(g,g.hit)[2]>.55,name+' ei yllä eteen');
 const a=T.tip(T.start(name),g.hit),b=T.tip(T.start(name,{flip:true}),g.hit);
 assert(abs(a[0]+b[0])<1e-9&&abs(a[1]-b[1])<1e-9&&abs(a[2]-b[2])<1e-9,name+' peilaus')
}
// Kesken katkaistu liike jatkuu samasta asennosta.
{const g=T.start('cross');const v=T.vector(g,.2),h=T.start('heijari',{from:v});T.vector(h,0).forEach((x,i)=>assert(abs(x-v[i])<1e-9))}
// Jokainen kaatunut nousee ja palaa suoraksi, askel kerrallaan ilman hyppyä.
for(const kind of ['stumble','fall'])for(const hz of [30,60,144]){
 const r=T.react(kind,0,1);let t=0,s=T.shape(r),top=0;
 while(T.advance(r,1/hz,false)){
   const q=T.shape(r);t+=1/hz;assert(abs(q.tilt-s.tilt)<14/hz,kind+' kallistus hyppää');s=q;top=max(top,abs(q.tilt));assert(t<4)
 }
 assert(abs(s.tilt)<.15&&abs(s.lift)<.05);assert(kind==='fall'?top>1.2&&t>1.2&&t<1.9:top<.9&&t<.9,kind+' '+top+' '+t)
}

const make=(gun)=>{
 const s=TJ.create();s.explore();s.pack=gear.city(s);s.emptyHands=!gun;s.gear=null;
 s.people=bots.create(s,'hki',undefined,{seed:2710});s.walkers=s.people.list();
 s.voima=play.create(s,{random:()=>.75});s.people.step(0);
 s.extra=s.foes.find(f=>f.t==='raato'&&!f.dead);s.foes=[];s.calm=false;s.waitForStart=false;return s
};
const zombie=(s,dist,a=0,hp=90)=>{
 const f=s.extra,P=s.P;s.foes=[f];
 Object.assign(f,{x:P.x+dist*cos(a),z:P.z+dist*sin(a),a:a+PI,rise:0,st:'rest',tm:99,seen:true,hp});P.a=P.ta=a;return f
};
// Sama järjestys kuin pelin ruudussa: syöte, mahdollinen väline ja moottori alle 17 ms askelin.
const run=(s,sec,I={},hz=60,each)=>{for(let i=0;i<sec*hz;i++){
 s.voima.input(I);const n=Math.ceil(1/hz/.017),shot=I.shot;
 if(s.gear)I.shot=null;
 for(let k=0;k<n;k++){s.step(1/hz/n,I);s.gear?.step(1/hz/n,{shot:k?null:shot,aim:null})}
 each?.(i/hz)
}};
// Avoin paikka: kaikkiin suuntiin on tilaa kolmen metrin päähän.
const open=(()=>{
 const s=make(),P=s.P;world=s;
 for(let r=0;r<30;r+=.5)for(let a=0;a<2*PI;a+=.3){
   const x=P.x+r*cos(a),z=P.z+r*sin(a);let ok=true;
   for(let b=0;b<2*PI&&ok;b+=.4)for(let l=0;l<=4;l+=.5)if(!free(x+l*cos(b),z+l*sin(b),.4)){ok=false;break}
   if(ok&&s.walkers.every(w=>hypot(w.x-x,w.z-z)>5))return {x,z}
 }
 throw Error('ei avointa paikkaa')
})();
const at=gun=>{const s=make(gun);Object.assign(s.P,open);return s};

// Kolme napautusta rytmissä: etusuora, takasuora ja kaatava heijari. Sama tulos eri ruutunopeuksilla.
for(const hz of [30,60,120]){
 const s=at(),f=zombie(s,1.4),I={},names=[],kinds=[],full=s.voima.get(f).value;
 const taps=[0,.2,.55];
 run(s,2.4,I,hz,t=>{
   if(taps.length&&t>=taps[0]){taps.shift();I.shot={move:'left'}}
   const m=s.voima.gesture?.move,k=s.voima.reacting(f);
   if(m&&m!==names.at(-1))names.push(m);if(k&&k!==kinds.at(-1))kinds.push(k)
 });
 assert.deepEqual(names,['jab','cross','heijari'],hz+' '+names);assert.deepEqual(kinds,['stumble','fall'],hz+' '+kinds);
 assert(!f.dead&&f.hp===90,'nyrkit eivät tapa');assert(abs(full-s.voima.get(f).value-(22*2.5))<12,'vahinko '+(full-s.voima.get(f).value))
}
// Hitaassa tahdissa sarja alkaa alusta.
{const s=at(),f=zombie(s,1.4),I={shot:{move:'left'}};run(s,1.4,I);I.shot={move:'left'};run(s,.05,I);assert.equal(s.voima.gesture.move,'jab')}
// Kaikki kolme potkua kaatavat, sivulle molempiin suuntiin. Maassa makaava ei iske.
for(const [shot,name] of [[{move:'up'},'hyppy'],[{move:'down'},'kirves'],[{move:'spin',spinDir:1},'kierto'],[{move:'spin',spinDir:-1},'kierto']]){
 const s=at(),f=zombie(s,1.5),I={shot};run(s,.03,I);
 assert.equal(s.voima.gesture.move,name);assert.equal(s.voima.gesture.kind,'kick');
 run(s,.95,I);assert(s.voima.fallen(f),name);assert.equal(f.st,'stagger');
 const types=s.voima.drain().map(e=>e.type);for(const k of ['swing','blow','peak','thud'])assert(types.includes(k),name+' '+k+' '+types);
 run(s,1.6,I);assert(!s.voima.fallen(f),name+' ei noussut')
}
// Ohi mennyt heijari horjuttaa lyöjää, ohi mennyt suora ei.
{const s=at(),I={shot:{move:'left'}};let shook=false,first=false;
 run(s,2,I,60,t=>{if(abs(t-.2)<.009||abs(t-.55)<.009)I.shot={move:'left'};if(!shook&&s.voima.reacting(s.P)){shook=true;first=s.voima.gesture?.move==='heijari'}});
 assert(shook&&first)}
// Askel ja hyppy pysähtyvät seinään. Jokainen kohta tarkistetaan joka askeleella.
{
 let walls=0;const s=make(),P=s.P,home={x:P.x,z:P.z};
 for(let k=0;k<4000&&walls<60;k++){
   const a=k*.77,r=1+k*.13%60;P.x=home.x+r*cos(a);P.z=home.z+r*sin(a);P.kx=P.kz=0;if(!free(P.x,P.z,P.r))continue;
   for(let b=0;b<2*PI;b+=PI/4){
     if(free(P.x+.9*cos(b),P.z+.9*sin(b),P.r))continue;
     const p0={x:P.x,z:P.z};walls++;P.a=P.ta=b;const I={shot:{move:'up',a:b}};
     run(s,.9,I,30,()=>assert(free(P.x,P.z,P.r-.03),'hyppy seinään '+[P.x,P.z]));
     assert(d(P,p0)<2.2);break
   }
 }
 assert(walls>20,'liian vähän seiniä '+walls)
}
// Väistämätön paluu: juuri noussutta ei kaadeta heti uudelleen.
{const s=at(),f=zombie(s,1.5),V=s.voima;
 assert.equal(V.react(f,'fall',0),'fall');assert.equal(V.react(f,'fall',0),'jolt');run(s,T.fallTime+.1);
 assert.equal(V.react(f,'fall',0),'stumble');run(s,3);assert.equal(V.react(f,'fall',0),'fall');
 f.dead=true;run(s,.05);assert.equal(V.reacting(f),'')}
// Muutkin ei-tappavat osumat näkyvät kehossa.
{const s=at(true),f=zombie(s,1.3),I={shot:{move:'left'}};let k='';run(s,.6,I,60,()=>k||=s.voima.reacting(f));assert.equal(k,'stumble','mailan Kaari')}
{const s=at(true),f=zombie(s,1.3),I={shot:{move:'spin',spinDir:1}};let k='';run(s,1.2,I,60,()=>k||=s.voima.reacting(f));assert.equal(k,'fall','mailan kierros')}
{const s=at(),f=zombie(s,.9),V=s.voima;f.st='wind';f.tm=.1;let k='';run(s,.7,{},60,()=>k||=V.reacting(s.P));assert.equal(k,'stumble','raapaisu')}
for(const [kit,shot] of [['linko',{move:'throw',a:0}],['puukko',{move:'throw',a:0}]]){
 const s=at(true);s.pack.select(kit);s.gear=s.pack.gear();const f=zombie(s,2.6),I={};let k='';
 I.shot=shot;run(s,1.4,I,60,()=>k||=s.voima.reacting(f));
 const V=s.voima;
 if(kit==='linko'){
   assert(k);assert.equal(f.hp,90);assert(!f.dead);assert.equal(V.get(f).value,40);
   assert.equal(f.st,'stagger');assert(f.tm>1.2);
   run(s,1.2,{shot:{...shot}});assert.equal(V.get(f).value,0);assert(!V.can(f));assert(!f.dead&&f.hp===90);
   s.calm=true;run(s,12);assert(V.can(f));assert(V.get(f).value<50)
 }else{
   assert(f.dead&&f.hp===0&&f.fall===1);assert.equal(V.get(f).value,0);
   assert.equal(s.gear.item().state,'ground');assert.equal(s.gear.item().targetId,null)
 }
 for(const q of [s.P,...s.walkers]){
   const before=V.get(q).value;assert.equal(V.gearHit(q,kit,0),false);assert.equal(V.get(q).value,before)
 }
}
{const s=at(true);s.pack.select('puukko');s.gear=s.pack.gear();
 const f=zombie(s,1.1);run(s,.65,{shot:{move:'left',a:0}});
 assert(f.dead&&f.hp===0);assert.equal(s.gear.item().state,'held')
}
console.log('Linko 100 → 40 → 0 ja palautuminen, puukko kädessä ja erillisenä esineenä, ihmishahmojen rajaus OK');
// Voimien loppuminen kaataa, istuttaa ja lopulta nostaa.
{const s=at(),V=s.voima,P=s.P;V.spend(P,85);run(s,.1);assert(V.fallen(P));
 run(s,3);assert(V.shape(P).sit>.8,'istuu');assert(V.can(P)||V.fallen(P));
 for(let i=0;i<40&&!V.can(P);i++)run(s,.5);assert(V.can(P));run(s,1.2);assert(!V.fallen(P));assert(V.shape(P).tilt===0)}
// Kulkijan isku tulee näkyvästi, osuu vain lähelle ja horjuttaa pelaajaa.
for(const away of [false,true]){
 const s=at(),V=s.voima,p=s.walkers[0],P=s.P;Object.assign(p,{x:P.x+1.5,z:P.z,a:PI});
 Object.assign(V.get(p),{mode:'conflict',until:60,clock:.1});let seen=false,shook=false;
 for(let i=0;i<72;i++){
   Object.assign(p,{x:open.x+1.5,z:open.z,a:PI});s.step(1/60,{});
   if(V.figure(p)&&!seen){seen=true;assert.equal(V.get(P).value,100,'isku ennen liikettä');if(away)P.z+=2.6}
   shook||=V.reacting(P)==='stumble'
 }
 assert(seen);assert.equal(shook,!away);assert.equal(V.get(P).value<100,!away)
}
// Piirto vain lukee: asentojen kysyminen ei muuta peliä.
{const s=at(),f=zombie(s,1.5),I={shot:{move:'spin',spinDir:1}};run(s,.4,I);
 const snap=()=>JSON.stringify([s.P,s.foes,s.voima.gesture,s.voima.get(f)]);
 const before=snap();for(let i=0;i<9;i++){s.voima.figure();s.voima.shape(f);s.voima.shape(s.P);s.voima.trail(.1);s.voima.figure(s.walkers[0])}
 assert.equal(snap(),before)}
console.log('OK · sarja, potkut, kaatumiset, seinät, horjahdukset kaikista osumista, kulkijan isku, voimien loppu');
