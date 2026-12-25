/* Pelimoottori ilman selainta: S-käyrä, kamera, reitit, iskut, portti, pomo, tallennus */
const fs=require('fs'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const TJ=new Function(html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]+';return TJ')();
const Z={lx:0,ly:0,rx:0,ry:0,fire:false},N=TJ.N;let n=0;const t=(k,f)=>{f();n++;console.log('ok  '+k);};
const calm=s=>{const S=TJ.create(s);S.spawnT=1e9;return S;};
t('S-käyrä alkaa ja loppuu pehmeästi',()=>{const s=TJ.sCurve;assert.equal(s(0),0);assert.equal(s(1),1);assert(Math.abs(s(.5)-.5)<1e-9);assert(s(.05)<.01&&s(.95)>.99);for(let i=1;i<=50;i++)assert(s(i/50)>s((i-1)/50));});
t('kamera pysyy paikallaan ilman nappia',()=>{const S=calm(),c=S.C.c;for(let i=0;i<120;i++)S.step(1/60,{...Z,lx:1});assert.equal(S.C.c,c);assert(S.P.x>66);});
t('napista kamera kääntyy katseen suuntaan S-käyrällä',()=>{const S=calm();for(let i=0;i<20;i++)S.step(1/60,{...Z,lx:1});S.align();const v=[];let p=S.C.c;for(let i=0;i<60;i++){S.step(1/60,Z);v.push(Math.abs(TJ.wrap(S.C.c-p)));p=S.C.c;}
  assert(Math.abs(TJ.wrap(S.C.c-S.P.ta))<1e-6);const m=Math.max(...v),i=v.indexOf(m);assert(v[0]<m*.1,'pehmeä lähtö');assert(i>8&&i<30,'nopein keskellä '+i);});
t('käännös ei vaihda kävelysuuntaa, kun tatti on pohjassa',()=>{const S=calm();S.P.x=S.C.x=62;S.P.z=S.C.z=64.5;const I={...Z,lx:1};for(let i=0;i<10;i++)S.step(1/60,I);S.align();const z=S.P.z,x=S.P.x;for(let i=0;i<70;i++)S.step(1/60,I);assert(Math.abs(S.P.z-z)<.3);assert(S.P.x>x+3);
  for(let i=0;i<40;i++)S.step(1/60,{...Z,ly:1});assert(Math.abs(S.P.z-z)<.8,'ylös on nyt eteenpäin');});
t('kaikki roihut ja portti ovat saavutettavissa, hautausmaa kiinni',()=>{const W=TJ.create().W,s=new Uint8Array(N*N),q=[(W.start.z|0)*N+(W.start.x|0)];s[q[0]]=1;while(q.length){const c=q.pop();for(const k of[1,-1,N,-N])if(!s[c+k]&&!W.H[c+k]){s[c+k]=1;q.push(c+k);}}for(const b of W.beacons)assert(s[(b.z|0)*N+(b.x|0)],b.name);assert(s[57*N+98]);assert(!s[50*N+98]);});
t('isku kaataa raadon ja kuluttaa voimaa',()=>{const S=calm();S.foe('raato',S.P.x,S.P.z-3,{st:'rest',tm:99,seen:true});let kill=0;for(let i=0;i<90;i++){S.step(1/60,{...Z,ry:1});kill+=S.ev.filter(e=>e.e==='kill').length;S.ev.length=0;}assert.equal(kill,1);assert.equal(S.kills,1);assert(S.P.mana<6);});
t('isku ei mene seinän läpi',()=>{const S=calm();S.P.x=30;S.P.z=101;S.foe('raato',18,110,{st:'rest',tm:99});S.strike(Math.PI*.75);for(let i=0;i<60;i++)S.step(1/60,Z);assert.equal(S.foes[0].hp,3);});
t('roihu syttyy iskusta, parantaa ja kutsuu lauman',()=>{const S=calm(),b=S.W.beacons[0];S.P.x=b.x;S.P.z=b.z+3;S.P.hp=1;for(let i=0;i<150;i++)S.step(1/60,{...Z,ry:i<30?1:0});assert(b.lit);assert(S.foes.length>=4);});
t('kolme roihua avaa portin ja herättää pomon',()=>{const S=calm();for(const b of S.W.beacons)S.light(b,true);assert.equal(S.W.H[55*N+98],0);const f=S.foes.find(f=>f.t==='kello');assert(f);S.hurtFoe(f,999,0);assert(!f.dead,'nukkuva ei kuole');S.P.x=98;S.P.z=46;S.P.inv=99;for(let i=0;i<150;i++)S.step(1/60,Z);assert.equal(S.boss,1);S.hurtFoe(f,999,0);assert.equal(S.boss,2);assert.equal(S.target(),null);});
t('tynnyri räjähtää ja vie naapurin mukanaan',()=>{const S=calm(),g=S.W.props.find(p=>p.gas);S.foe('raato',g.x+1.5,g.z,{st:'rest',tm:99});S.P.x=5;S.pop(g);assert(g.gone&&g.c.off);assert.equal(S.kills,1);});
t('kuolema, herätys roihulta ja tallennus',()=>{const S=calm();S.light(S.W.beacons[1],true);S.P.inv=0;S.P.hp=1;S.hurtMe(1,0);assert(S.P.dead);let d=S.dump();assert(d.dead);S.respawn();assert.equal(S.P.hp,5);assert(Math.hypot(S.P.x-104.5,S.P.z-102.5)<3);
  S.C.c=1;S.kills=7;d=JSON.parse(JSON.stringify(S.dump()));const R=TJ.create(d);assert(R.W.beacons[1].lit&&!R.W.beacons[0].lit);assert.equal(R.kills,7);assert.equal(R.C.c,1);assert.equal(TJ.create({roska:1}).kills,0);assert.equal(TJ.create({app:'tuhkajaba',ver:1,lit:'x'}).kills,0);});
t('10 minuuttia satunnaista peliä: ei seinän sisään, ei virheitä',()=>{const S=TJ.create(),r=TJ.rng(3);let I={...Z};for(let i=0;i<36000;i++){if(i%40===0)I={lx:r()*2-1,ly:r()*2-1,rx:r()<.5?r()*2-1:0,ry:r()<.5?r()*2-1:0,fire:r()<.1};if(i%300===0)S.align();if(S.P.dead>1)S.respawn();S.step(1/60,I);S.ev.length=0;assert(Number.isFinite(S.P.x+S.P.z+S.C.c));assert(S.W.H[(S.P.z|0)*N+(S.P.x|0)]===0,'seinässä '+i);assert(S.foes.length<60);}});
console.log(n+' moottoritestiä läpi');
