'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const TJ=Function(html.split('<script id="engine">')[1].split('</script>')[0]+';return TJ;')();
const idle=()=>({lx:0,ly:0,rx:0,ry:0,go:0,steer:0});
let n=0;
function test(name,run){if(require.main!==module)return;run();console.log(++n+' · '+name);}
function tick(S,t=1,c={}){for(let i=0;i<t;i++)S.step(1/45,{...idle(),...c});}
test('96 kasvupaikkaa, 30 merkkiä, kuusi postireittiä',()=>{
 const S=TJ.create();assert.equal(S.W.flowers.length,96);assert.equal(S.W.marks.length,30);assert.equal(S.W.trails.length,6);
 assert.equal(S.zone().name,'Apilaniemi');assert.equal(S.action(),'');assert(S.freeAt(S.P.x,S.P.z,.32));
});
test('Automaatti pysyy paikallaan ja pitää etelän kaikilla 25 säädöllä',()=>{
 for(let a=0;a<5;a++)for(let b=0;b<5;b++){
  const S=TJ.create();S.setCam(1,[a,b]);const c=S.C.c;
  tick(S,70,{L:{x:10,y:0,x0:0,y0:0}});assert.equal(S.C.c,c);
  tick(S,35,{go:-1});assert(S.P.z>110);assert.equal(S.C.c,c);
  tick(S,20);assert.equal(S.C.c,c);S.align();tick(S,45);assert(Math.abs(TJ.wrap(S.C.c-c))>3);
 }
});
test('Sivulle liike kiertää, käsikamera vaatii painalluksen',()=>{
 for(const auto of [0,1]){
  const S=TJ.create();S.setCam(auto);const a=S.C.c;tick(S,40,{steer:1,lx:1});
  assert.equal(S.C.c===a,!auto);if(!auto){S.align();tick(S,45);assert.notEqual(S.C.c,a);}
 }
});
test('Ensipisara, satolaskuri, sitominen ja palautus',()=>{
 const S=TJ.create();tick(S,1,{shot:{auto:true}});tick(S,18);
 assert.equal(S.D.bag[0],1);assert.equal(S.action(),'Sido paketti');assert(S.interact());assert(!S.interact());
 assert.equal(S.D.bag[0],0);const copy=TJ.create(S.dump());assert(copy.D.packed);assert(!copy.extra(1));assert(copy.W.flowers[0].ready>0);
});
test('Virheellinen tuonti ja vieras peli hylätään',()=>{
 const save=TJ.create().dump();assert(TJ.okSave(save));
 for(const k of [null,{},[],{...save,app:'muu'},{...save,ver:2},{...save,x:NaN},{...save,ready:[5]}])assert(!TJ.okSave(k));
 for(const x of [{job:37},{job:-1},{up:[1]},{trail:999},{best:[]},{album:[1,1]},{beds:[77]},{packed:4},{friends:9},{extra:19}])assert(!TJ.okSave({...save,data:{...save.data,...x}}));
});
test('Ostaminen ja istutus veloittavat täsmälleen kerran',()=>{
 const S=TJ.create();assert(!S.buy(2));assert(!S.plant(1,2));
 S.D.coins=12;S.D.bag[2]=1;assert(S.buy(0));assert.equal(S.P.mmax,5);
 assert(S.plant(1,2));assert.equal(S.D.coins,0);assert(!S.plant(1,2));
 const n=TJ.create(S.dump());assert.equal(n.W.beds[1].i,2);assert.equal(n.P.mmax,5);
});
test('Väärä kellosävel nollaa vain sarjan',()=>{
 const S=TJ.create();S.D.job=2;const b=S.bellSet(0)[0];S.P.x=b.x;S.P.z=b.z+1;
 tick(S,1,{shot:{auto:true}});tick(S,20);assert.equal(S.D.note,1);
 tick(S,1,{shot:{x:0,y:1}});tick(S,20);assert.equal(S.D.note,0);assert.equal(S.D.job,2);
});
test('Ensimmäisen tarkistuspisteen tallennus ja etenemisen eheys',()=>{
 const S=TJ.create();tick(S,1,{shot:{auto:true}});tick(S,18);assert(S.interact());
 const a=S.dump();delete a.data.winds;delete a.data.pipe;
 assert(TJ.okSave(a));const b=TJ.create(a);
 assert(b.D.packed);assert.deepEqual(b.D.winds,[0,0,0,0,0,0]);assert.equal(b.D.pipe,null);
 assert(!TJ.okSave({...a,data:{...a.data,job:36,won:true}}));
 b.pipes(1);const c=b.dump();c.data.pipe.cells[0]=0;assert(!TJ.okSave(c));
});
/* Kuljetaan oikeilla liike- ja laukaisusyötteillä. Etsitään vapaa kiertosuunta puiden ja talojen ympäriltä. */
function play(S,stop,max=120000){
 const dt=1/30,free=(a,r)=>S.freeAt(S.P.x+Math.cos(a)*r,S.P.z+Math.sin(a)*r,.33);
 let prev=0,lastD=Infinity,stuck=0;
 for(let i=0;i<max;i++){
   if(stop())return;
   const d=S.details(),p=S.P,g=S.goal(d),m=TJ.dist(g,p),a=Math.atan2(g.z-p.z,g.x-p.x);
   const shooting=d.kind==='bells'||(d.kind==='rescue'&&S.D.friends!==7)||(d.mail&&!S.D.packed&&d.missing>=0);
   const input=idle();
   if(S.action(d)){assert(S.interact());lastD=Infinity;continue;}
   if(shooting&&m<4.2){
     if(p.cd<=0&&p.mana>=1)input.shot={auto:true};
   }else{
     let b=a;
     if(!free(a,.41)||!free(a,.86)){
       for(let j=1;j<=16;j++){
         let opt=[a+j*.21,a-j*.21].filter(k=>free(k,.33)&&free(k,.79));
         if(opt.length){b=opt.sort((x,y)=>Math.abs(TJ.wrap(x-prev))-Math.abs(TJ.wrap(y-prev)))[0];break;}
       }
     }
     if(m>=lastD-.008)stuck++;else stuck=0;
     if(stuck>20)b=a+Math.PI*.56;
     input.lx=Math.cos(b);input.ly=-Math.sin(b);prev=b;lastD=m;
   }
   S.step(dt,input);S.ev.length=0;
   if(i%180===0)assert(TJ.okSave(S.dump()),'Tallennus ei kelpaa '+S.D.job);
 }
 throw Error('Aikaraja '+JSON.stringify([S.D,S.P,S.goal(),S.details().kind]));
}
test('Koko tarina ilman oikaisuja, 36 tehtävää sekä lento',()=>{
 const S=TJ.create();play(S,()=>S.D.won);assert.equal(S.parts(),6);assert(S.D.best.every(t=>t>0));assert(TJ.okSave(S.dump()));
 console.log('  Simulaatio '+Math.round(S.t)+' s, kasteluja '+S.D.harvest);
 const A=TJ.create(S.dump());assert(A.D.won);assert(A.extra(0));play(A,()=>A.D.extra<0);assert.equal(A.D.orders[0],1);
});
test('48 eri lisätilausta, uusi kierros, puutarha ja lisärata',()=>{
 const S=TJ.create();S.D.job=36;S.D.won=true;S.D.harvest=100;S.D.best.fill(20);
 for(let k=0;k<8;k++)for(let i=0;i<6;i++){
   assert(S.extra(i));const d=S.details();S.D.bag=d.need.slice();assert(S.interact());assert(S.D.packed);
   Object.assign(S.P,S.goal());assert(S.interact());assert.equal(S.D.orders[i],k+1);assert(TJ.okSave(S.dump()));
 }
 assert.equal(S.D.lap,1);assert(S.extra(6));assert.equal(S.details().kind,'race');assert(S.extra(-1));
 assert.equal(S.details().kind,'free');
});
test('30 merkkiä kerätään vain kerran',()=>{
 const S=TJ.create();assert(S.extra(12));
 for(const m of S.W.marks){S.P.x=m.x;S.P.z=m.z;tick(S,3);}
 assert.equal(S.D.extra,-1);assert.equal(S.D.album.length,30);assert(!S.extra(12));assert(TJ.okSave(S.dump()));
});
test('Tuuliputket · kaikki 36 rataa voi ratkaista kääntämällä, myös tallennuksen jälkeen',()=>{
 let S=TJ.create();
 for(let i=0;i<6;i++)for(let level=0;level<6;level++){
   const b=S.pipes(i);
   assert(!b.solved);assert(TJ.signal(b,b.solution).solved);
   assert(TJ.okSave(S.dump()));S=TJ.create(S.dump());
   for(let j=0;j<b.cells.length&&S.D.pipe;j++){
      for(let r=0;r<3&&S.D.pipe&&S.D.pipe.cells[j]!==b.solution[j];r++)S.spin(j);
   }
   assert.equal(S.D.winds[i],level+1);assert.equal(S.D.pipe,null);
 }
 assert.equal(S.D.coins,396);assert.equal(S.pipes(1),null);
});
if(require.main===module)console.log(n+' moottoritestiä läpi');
module.exports={TJ,play};
