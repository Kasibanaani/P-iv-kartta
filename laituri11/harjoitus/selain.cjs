// Playwright. Käytetään pelin valikkoa ja sen omaa välinekytkentää. Testisovitin ohjaa vain ruutukelloa ja havaintoja.
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const pw = require('playwright');
const kit = process.env.WEBKIT === '1', shots = process.env.SHOTS;
let html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const bike = html.includes('./pyora/pyora.js');
function adapt(old, next) {
  assert(html.includes(old), 'Sovituskohta muuttui: ' + old);
  html = html.replace(old, () => next);
}
// Ensimmäinen kierros käyttää oikeaa ruutukelloa. Sitten näytteistetään yksittäisiä kuvia.
adapt('function tick(now){', `
 let live=true;
 window.demo={spot:(x,z,y)=>Gfx.project?Gfx.project(x,y,z):null,get tool(){return S.gear},get game(){return S},get mode(){return mode},
   freeze(){live=false},frame(ms=40){tick(last+ms,true)}};
 function tick(now,manual){if(!live&&!manual)return;`);
html = html.replaceAll('requestAnimationFrame(tick)', 'live&&requestAnimationFrame(tick)');

async function run() {
  const b = await (kit ? pw.webkit : pw.chromium).launch(kit ?
    {executablePath: pw.webkit.executablePath()} :
    {executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p = await b.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    p.setDefaultTimeout(250000);
    const errors = [];
    p.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    const scripts = ['harjoitus/valineet.js', 'retki.js', 'pyora/pyora.js'];
    await p.route('https://peli.test/**', r => {
      if (r.request().resourceType() === 'document') return r.fulfill({contentType:'text/html', body:html});
      const file = scripts.find(path => r.request().url().split('?')[0].endsWith('/' + path));
      return file ? r.fulfill({path:__dirname + '/../' + file}) : r.fulfill({status:204});
    });
    await p.goto('https://peli.test/laituri11/');
    const tap = name => p.getByRole('button', {name, exact:true}).first().tap();
    async function press(name) {
      if (name === 'Linko · Virta') {
        await tap('Heittolinko'); await p.locator('.rank').filter({hasText:'Virta'}).tap();
      } else if (['Linko','Puukko','Kehity alusta'].includes(name)) {
        await tap(name==='Linko'?'Heittolinko':name==='Puukko'?'Puukko':'Maila');
        await tap('Kehity alusta');
      } else await tap(name);
    }
    const saved = () => p.evaluate(() => JSON.stringify(localStorage));
    const frames = n => p.evaluate(n => { for (let i=0; i<n; i++) demo.frame(); }, n);
    const snap = label => shots && p.screenshot({path: shots + '-' + label + '.png'});
    const read = () => p.evaluate(() => {
      const s=demo.game, v=demo.tool, hud=document.querySelector('#hud');
      const pixels=hud.getContext('2d').getImageData(0,0,hud.width,hud.height).data;
      let red=0;
      for(let i=0;i<pixels.length;i+=4) if(pixels[i]>165 && pixels[i+1]<80 && pixels[i+2]<100 && pixels[i+3]>90) red++;
      return {face:v?.face(),own:v?.figure().own,id:v?.item().id,state:v?.item().state,phase:v?.targetState(0).phase,
        count:s.drill.contacts,hits:s.hits,bat:!!(s.P.cd||s.want||s.attack||s.aim),
        healthy:s.foes.every(f=>f.hp===3&&!f.dead),red,gl:document.querySelector('#c').getContext('webgl2').getError()};
    });
    // Sormen vaiheet erikseen: veto, tähtäys paikallaan ja irrotus.
    const finger = (type, dx=0, dy=0) => p.evaluate(([type,dx,dy]) => {
      document.querySelector('#pad').dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,pointerType:'touch',
        pointerId:21,button:0,clientX:innerWidth*.75+dx,clientY:innerHeight*.57+dy}));
    },[type,dx,dy]);
    const swipe = async (dx, dy) => { await finger('down'); await finger('move',dx,dy); await finger('up',dx,dy); };
    // Vedon suunta ruudulla samaan suuntaan, jossa taulu näkyy hahmosta katsottuna.
    const toward = i => p.evaluate(i => {
      const {P,foes}=demo.game,u=demo.spot(P.x,P.z,0),v=demo.spot(foes[i].x,foes[i].z,0),l=Math.hypot(v[0]-u[0],v[1]-u[1]);
      return [(v[0]-u[0])/l*44,(v[1]-u[1])/l*44];
    },i);

    await p.tap('#train');
    const before = await saved();
    await press('Linko');
    await p.touchscreen.tap(288,475);
    await p.waitForFunction(() => demo.game.drill.contacts === 1);
    await p.waitForFunction(() => demo.game.t > .7);
    await swipe(0,-44);
    await p.waitForFunction(() => demo.game.drill.contacts === 2);
    await p.evaluate(() => demo.freeze());
    assert.match(await p.locator('#goal').textContent(), /Askel/);
    assert.equal((await read()).bat, false);
    await p.tap('#pause');
    console.log('OK ·', b.browserType().name(), 'Harjoittele → Linko, oikea kello, täpäytys ja vetoheitto');

    if (bike) {
      await press('Puukko');
      await frames(1);
      await p.tap('#ride');
      await frames(1);
      assert(await p.evaluate(() => demo.game.trip.cycling()));
      await swipe(0,-44);
      await frames(10);
      await p.keyboard.press('e');
      await frames(5);
      const ride=await read();
      assert(!ride.bat && ride.count===0 && ride.state==='held');
      assert.deepEqual(await p.evaluate(() => demo.tool.drainEvents()),[]);
      await p.tap('#ride');
      await frames(1);
      assert(await p.evaluate(() => !demo.game.trip.cycling()));
      await p.keyboard.press('r');
      await frames(6);
      assert.equal((await read()).state,'flight');
      await p.tap('#pause');
      console.log('OK · ajossa ei syötettä mailalle eikä välineelle, jalan heitto toimii');
    }
    for (const [width, height] of (process.env.SMOKE?[[320,568]]:[[320,568],[390,844],[820,1180]])) {
      await p.setViewportSize({width,height});
      await press('Linko · Virta');
      // WebKit esittää koonvaihdon jälkeen uuden WebGL-pinnan seuraavalla ruudulla.
      await frames(1);
      await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      // Veto tähtää, paluu keskelle peruu eikä mitään lähde.
      await finger('down');
      await finger('move',30,-30);
      await frames(8);
      const aiming=await read();
      assert(aiming.own>.8 && aiming.face!=null && aiming.count===0);
      await snap(width+'-tahtays');
      await finger('move',2,-1);
      await finger('up',2,-1);
      await frames(12);
      const calm=await read();
      assert(calm.own<.1 && calm.face===null && calm.count===0);
      // Pitkäkin tähtäys on heitto vasta irrotettaessa.
      const front=await toward(0);
      await finger('down');
      await finger('move',...front);
      await frames(30);
      assert.equal((await read()).count,0);
      await snap(width+'-kierto');
      await finger('up',...front);
      let stop;
      for(let i=0;i<20&&!(stop?.phase==='stopped');i++){ await frames(1); stop=await read(); if(i===6)await snap(width+'-kivi'); }
      assert.equal(stop.phase,'stopped');
      assert(!stop.bat && stop.healthy && stop.hits===11 && stop.count===1 && stop.gl===0);
      await snap(width+'-pysaytys');
      // Kaikki neljä taulua osuvat, kun veto osoittaa ruudulla niitä kohti.
      for(const i of [1,2,3]){
        await frames(20);
        await swipe(...await toward(i));
        await frames(20);
        const phase=await p.evaluate(i=>demo.tool.targetState(demo.game.foes[i].id).phase,i);
        assert(phase!=='idle','taulu '+i);
        assert.equal((await read()).count,1+i);
      }
      await p.tap('#pause');
      await press('Puukko');
      await frames(1);
      const id=(await read()).id;
      await p.touchscreen.tap(Math.round(width*.75),Math.round(height*.57));
      await frames(12);
      // Lähiliike ei irrota puukkoa, eikä taulu ole käden ulottuvilla.
      const near=await read();
      assert(near.state==='held' && near.count===0);
      await swipe(...await toward(0));
      await frames(7);
      assert.equal((await read()).state,'flight');
      await snap(width+'-lento');
      let hit,red=0;
      for(let i=0;i<30&&hit?.phase!=='fall';i++){ await frames(1); hit=await read(); red=Math.max(red,hit.red); }
      await frames(2);
      red=Math.max(red,(await read()).red);
      await snap(width+'-osuma');
      assert(red>30 && hit.state==='attached' && hit.phase==='fall',JSON.stringify([red,hit]));
      assert(!hit.bat && hit.healthy && hit.hits===0 && hit.count===1 && hit.gl===0);
      await p.tap('#pause');
      const time=await p.evaluate(() => demo.game.t);
      await frames(2);
      assert.equal(await p.evaluate(() => demo.game.t), time);
      await press('Jatka harjoitusta');
      await frames(8);
      assert.equal((await read()).phase,'down');
      await snap(width+'-maassa');
      await frames(30);
      // Puukko jää tauluun, eikä nappi tuo sitä kaukaa.
      await p.keyboard.press('e');
      await frames(1);
      assert.equal((await read()).state,'attached');
      assert.match(await p.locator('#goal').textContent(),/kävele sen luo/);
      await snap(width+'-nouto');
      await p.keyboard.down('w');
      let got;
      for(let i=0;i<60&&got?.state!=='held';i++){ await frames(1); got=await read(); }
      await p.keyboard.up('w');
      await snap(width+'-napattu');
      assert(got.id===id && got.state==='held' && !got.bat && got.count===1);
      assert.doesNotMatch(await p.locator('#goal').textContent(),/kävele sen luo/);
      assert.equal(await saved(),before);
      await p.tap('#pause');
      console.log('OK ·',width,height,'tähtäys, peruutus, neljä suuntaa, pysäytys, lähi, heitto, punainen vana',red,'px, tauko, nouto kävelemällä');
    }
    await press('Kehity alusta');
    await p.keyboard.press('e');
    await frames(6);
    const bat=await read();
    assert(bat.bat && bat.count===1 && bat.hits===1 && !bat.id);
    await p.tap('#pause');
    await press('Palaa alkuun');
    assert.equal(await saved(),before);
    await p.tap('#go');
    await frames(1);
    await p.tap('#pause');
    const story = await saved();
    assert.notEqual(story,before);
    await press('Harjoittele');
    await press('Puukko');
    await swipe(0,-44);
    await frames(20);
    assert.equal((await read()).state,'attached');
    await p.tap('#pause');
    await press('Palaa tauolle');
    assert.equal(await saved(),story);
    assert(await p.evaluate(() => !demo.game.drill && !demo.tool && demo.mode==='menu'));
    assert.deepEqual(errors,[]);
    console.log('OK · maila palautui, paluu alkuun ja aiempaan matkaan, tallenne ennallaan');
  } finally { await b.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
