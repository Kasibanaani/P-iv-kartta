/* Selain: 390 ja 320 px pystyssä, 844 x 390 vaakana. Kosketus osoitintapahtumina. */
const {chromium}=require('playwright'),assert=require('assert'),path=require('path');
const TJ_wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const url='file://'+path.join(__dirname,'../index.html');
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const koot=process.argv[2]?[process.argv[2].split('x').map(Number)]:[[390,844],[320,568],[844,390]];
  await Promise.all(koot.map(async([width,height])=>{
    const cx=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1}),p=await cx.newPage(),err=[];
    p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|INVALID_OPERATION/.test(m.text()))err.push(m.text());});
    await p.goto(url);await p.waitForFunction(()=>window.TJ_APP&&!document.getElementById('title').hidden&&document.getElementById('load').hidden);
    const inside=async()=>{const o=await p.$$eval('button',l=>l.filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return[e.id,r.left,r.top,r.right,r.bottom];}));for(const [i,l,t,r,m] of o)assert(l>=0&&t>=0&&r<=width+.5&&m<=height+.5,`${i} ruudun ulkona ${width}: ${[l,t,r,m]}`);for(const [i,l,t,r,m] of o)assert(r-l>=43.5&&m-t>=43.5,i+' liian pieni');};
    await inside();await p.tap('#go');assert.equal(await p.evaluate(()=>TJ_APP.mode),'play');await inside();
    /* tyyli: sileä oletuksena, tarkempi kuva kuin pikselityylissä */
    const g=await p.evaluate(()=>({s:TJ_APP.Gfx.sm,w:document.getElementById('c').width}));assert(g.s&&g.w>200,'sileä '+g.w);
    const h=await p.evaluate(()=>{TJ_APP.S.spawnT=1e9;return TJ_APP.home();});
    assert(Math.hypot(h.C.x-h.R.x,h.C.y-h.R.y)>32+42,'kameranappi ei saa olla tatin päällä');assert(h.R.x-h.L.x>92,'tatit erillään');
    const ev=(type,id,x,y,sel='#pad')=>p.evaluate(([type,id,x,y,sel])=>{document.querySelector(sel).dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}));},[type,id,x,y,sel]);
    const get=()=>p.evaluate(()=>{const S=TJ_APP.S;return{x:S.P.x,z:S.P.z,c:S.C.c,ta:S.P.ta,t:S.C.t};});
    /* tapa 1 on oletus: kosketus ei liikuta, liuku ylös vie eteen, liuku sivulle kääntää kameran kulun taakse */
    const wait=(f,a)=>p.waitForFunction(f,a,{timeout:15000}),K=()=>p.evaluate(()=>[TJ_APP.S.cam,TJ_APP.set.kam,document.getElementById('tapa').textContent]);
    assert.deepEqual(await K(),[1,1,'1 Matka']);const s0=await get();await ev('pointerdown',1,h.L.x,h.L.y);await p.waitForTimeout(250);let g1=await get();assert(g1.x===s0.x&&g1.z===s0.z,'kosketus ei liikuta');
    await ev('pointermove',1,h.L.x,h.L.y-40);await wait(z=>TJ_APP.S.P.z<z-.6,s0.z);assert.equal((await get()).c,s0.c,'suoraan');
    await ev('pointermove',1,h.L.x+30,h.L.y-40);await wait(c=>Math.abs(TJ_APP.TJ.wrap(TJ_APP.S.C.c-c))>.3,s0.c);
    /* pito = käsin, matka jatkuu samaan suuntaan, toinen pito palauttaa */
    const pito=async n=>{await ev('pointerdown',2,h.C.x,h.C.y,'#turn');await wait(n=>TJ_APP.S.cam===n,n);await ev('pointerup',2,h.C.x,h.C.y,'#turn');};
    g1=await get();await pito(0);assert.match(await p.textContent('#say'),/Käsin/);const g2=await get();await p.waitForTimeout(250);const g3=await get();assert(Math.abs(TJ_wrap(g3.ta-g2.ta))<.02&&g3.c===g2.c,'matka jatkuu, kamera pysyy');await pito(1);await pito(0);await ev('pointerup',1,h.L.x,h.L.y);
    await p.evaluate(()=>{const S=TJ_APP.S;S.P.x=S.C.x=64;S.P.z=S.C.z=106;S.C.c=S.C.ref=S.P.a=S.P.ta=-Math.PI/2;});await p.waitForTimeout(400);
    /* kävele oikealle, kamera pysyy */
    const a=await get();await ev('pointerdown',1,h.L.x,h.L.y);await ev('pointermove',1,h.L.x+46,h.L.y);const sl=await p.evaluate(async()=>{const f=()=>new Promise(r=>requestAnimationFrame(r)),o=[];let last=null,n=0,sw=0;for(let i=0;i<30;i++){await f();const F=TJ_APP.Rig.state.f.map(q=>({x:q.x,z:q.z,on:q.on}));if(last)F.forEach((q,k)=>{if(q.on)sw++;else if(!last[k].on){n++;o.push(Math.hypot(q.x-last[k].x,q.z-last[k].z));}});last=F;}return{n,sw,max:Math.max(...o)};});
    assert(sl.n>5&&sl.sw>5&&sl.max<1e-6,'tukijalka luistaa '+JSON.stringify(sl));const m=await get();assert(m.x>a.x+.3,'liikkuu');assert.equal(m.c,a.c);
    /* kameranappi toisella sormella samalla kun tatti on pohjassa */
    await ev('pointerdown',2,h.C.x,h.C.y,'#turn');await ev('pointerup',2,h.C.x,h.C.y,'#turn');await p.waitForFunction(()=>TJ_APP.S.C.t>=1&&Math.abs(TJ_APP.S.C.c)<.01,null,{timeout:9000});await ev('pointerup',1,h.L.x,h.L.y);
    /* oikea tatti iskee, raadosta jää jälki */
    await p.evaluate(()=>{const S=TJ_APP.S;S.P.x=S.C.x=64;S.P.z=S.C.z=104;S.P.inv=99;S.foe('raato',67,104,{st:'rest',tm:99,seen:true});});
    await ev('pointerdown',3,h.R.x,h.R.y);await ev('pointermove',3,h.R.x,h.R.y-40);await p.waitForFunction(()=>TJ_APP.S.aim,null,{timeout:5000});
    const mana=()=>p.evaluate(()=>TJ_APP.S.P.mana);assert.equal(await mana(),4,'venytys ei vielä ammu');
    await ev('pointermove',3,h.R.x,h.R.y-2);await p.waitForFunction(()=>!TJ_APP.S.aim,null,{timeout:5000});await ev('pointerup',3,h.R.x,h.R.y-2);await p.waitForTimeout(300);assert.equal(await mana(),4,'veto keskelle peruu');
    await ev('pointerdown',4,h.R.x,h.R.y);await ev('pointermove',4,h.R.x,h.R.y-40);await p.waitForFunction(()=>TJ_APP.S.aim);await ev('pointerup',4,h.R.x,h.R.y-40);await p.waitForFunction(()=>TJ_APP.S.foes.every(f=>f.hp<4),null,{timeout:9000});
    await p.waitForTimeout(400);await ev('pointerdown',5,h.R.x,h.R.y);await ev('pointerup',5,h.R.x,h.R.y);await p.waitForFunction(()=>TJ_APP.S.kills>=1,null,{timeout:9000});await p.waitForTimeout(700);
    assert(await p.evaluate(()=>TJ_APP.gibs.length>8),'irto-osia');
    /* tauko: ulkopuolinen napautus sulkee; tallennus säilyy */
    await p.tap('#pause');assert.equal(await p.evaluate(()=>TJ_APP.mode),'pause');await inside();await p.tap('#sty');await p.waitForFunction(()=>!TJ_APP.Gfx.sm&&/pikseli/.test(document.getElementById('sty').textContent),null,{timeout:15000});assert(await p.evaluate(()=>document.getElementById('c').width)<g.w);await inside();
    await p.tap('#sty');await p.waitForFunction(()=>TJ_APP.Gfx.sm&&/sileä/.test(document.getElementById('sty').textContent),null,{timeout:15000});await inside();await p.tap('#snd');assert.match(await p.textContent('#snd'),/pois/);await p.touchscreen.tap(8,height-8);assert.equal(await p.evaluate(()=>TJ_APP.mode),'play');
    /* vertailuikkuna: valinta heti, napit eivät liiku, säädöt muistetaan tapaa kohti, ulkopuolinen napautus palaa peliin */
    const chip=await p.locator('#tapa').boundingBox(),hearts=await p.evaluate(()=>{const S=TJ_APP.S;return TJ_APP.view.s*(7+S.P.max*9);});assert(chip.x>hearts,'nappi ei peitä sydämiä');
    await p.tap('#tapa');assert.equal(await p.evaluate(()=>TJ_APP.mode),'pause');const koe=async()=>{const o=await p.$$eval('#kam button',l=>l.map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom];}));for(const [l,t,r,m] of o)assert(l>=0&&t>=0&&r<=width+.5&&m<=height+.5&&m-t>=43.5&&r-l>=36.5,'vertailuikkunan nappi '+[l,t,r,m]);return JSON.stringify(o);};const pos=await koe();
    for(let n=1;n<6;n++){await p.tap(`.tv[data-n="${n}"]`);assert.equal(await p.evaluate(()=>TJ_APP.S.cam),n);await p.tap(`#kn [data-k="0"][data-v="${5-n}"]`);assert.deepEqual(await p.evaluate(()=>TJ_APP.S.knob),[5-n,2]);assert.equal(await koe(),pos,'ei pompi');}
    await p.tap('.tv[data-n="2"]');assert.deepEqual(await p.evaluate(()=>TJ_APP.S.knob),[3,2]);await p.touchscreen.tap(5,height-5);assert.equal(await p.evaluate(()=>TJ_APP.mode),'play');assert.equal((await K())[2],'2 Kaarre');
    await p.evaluate(()=>{TJ_APP.S.light(TJ_APP.S.W.beacons[0]);});await p.waitForTimeout(400);
    /* kuolema ja nousu */
    await p.evaluate(()=>{const S=TJ_APP.S;S.P.inv=0;S.P.hp=1;S.hurtMe(1,0);});await p.waitForSelector('#dead:not([hidden])',{timeout:9000});await inside();await p.tap('#again');assert.equal(await p.evaluate(()=>TJ_APP.S.P.hp),5);assert(await p.evaluate(()=>TJ_APP.S.cam===2&&TJ_APP.S.G.st==='idle'),'herätessä seisoo');
    await p.reload();await p.waitForFunction(()=>window.TJ_APP&&document.getElementById('load').hidden);assert.equal(await p.textContent('#go'),'Jatka');await inside();await p.tap('#go');const s=await p.evaluate(()=>({l:TJ_APP.S.W.beacons[0].lit,k:TJ_APP.S.kills,snd:TJ_APP.set.snd,a:TJ_APP.set.kam,b:TJ_APP.S.cam,c:TJ_APP.S.knob}));assert(s.l&&s.k>=1&&!s.snd&&s.a===2&&s.b===2&&s.c[0]===3,'tallennus palautuu');
    /* kuva ei ole musta */
    const lum=await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.drawImage(document.getElementById('c'),0,0,32,32);const d=x.getImageData(0,0,32,32).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];r(s/3072);})));assert(lum>12,'kuva musta '+lum);
    /* uusi peli kysyy varmistuksen eri kohdasta */
    await p.tap('#pause');const r1=await p.locator('#reset').boundingBox();await p.tap('#reset');const r2=await p.locator('#yes').boundingBox();assert(r2.x>r1.x+r1.width*.45);await inside();await p.tap('#yes');assert.equal(await p.evaluate(()=>TJ_APP.S.litCount()),0);
    assert.deepEqual(err,[]);console.log(`ok  selain ${width} x ${height}`);await cx.close();
  }));
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
