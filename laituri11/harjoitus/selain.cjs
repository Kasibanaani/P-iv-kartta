// Playwright. Sovitin muuttaa vain tämän testin muistissa olevaa HTML-kopiota.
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
adapt('<script id="ui">', '<script src="harjoitus/valineet.js"></script><script id="ui">');
adapt('let parked=null;', 'let parked=null,tool=null,live=true;');
adapt("button('Kehity alusta'", `
 button('Linko',()=>startPractice(null,'linko'));
 button('Linko · Virta',()=>startPractice(TJ.ranks[3],'linko'));
 button('Puukko',()=>startPractice(null,'puukko'));
 button('Kehity alusta'`);
adapt('function startPractice(rank)', 'function startPractice(rank,kind)');
adapt('S=TJ.practice(rank);', 'S=TJ.practice(rank);tool=kind?LautturiValineet.create(kind,S):null;');
adapt('function leavePractice(){', 'function leavePractice(){tool=null;');
adapt('s.out,TJ.rankAt(S.hits).wide)', 's.out,!!tool||TJ.rankAt(S.hits).wide)');
adapt("if(mode==='play'&&S.stage&&TJ.rankAt(S.hits).wide)", "if(mode==='play'&&S.stage&&(tool||TJ.rankAt(S.hits).wide))");
adapt('if(I.fire&&!S.want', 'if(!tool&&I.fire&&!S.want');
adapt('for(let i=0;i<n;i++)S.step(dt/n,I);', `
       if(tool){
         const {shot,ready}=I;
         I.shot=null;I.ready=false;
         for(let i=0;i<n;i++){
           S.step(dt/n,I);
           if(!S.trip?.cycling())tool.step(dt/n,{shot:i===0?shot:null,ready})
         }
       }else for(let i=0;i<n;i++)S.step(dt/n,I);`);
adapt('ready=!!S.stage,run=', 'ready=!!S.stage&&!window.demo.tool,run=');
adapt('if(hypot(f.x-cx,f.z-cz)>far)continue;', 'if(tool||hypot(f.x-cx,f.z-cz)>far)continue;');
adapt("const label='Harjoitus · '", "if(tool&&!S.trip?.cycling()){$('goal').textContent=tool.status();$('beat').textContent=S.drill.contacts+(S.drill.contacts===1?' osuma · ':' osumaa · ')+(S.drill.result||'Napauta tai pyyhkäise');return} const label='Harjoitus · '");
adapt('const q=home.C;c.save();', 'if(tool&&!S.trip?.cycling())tool.draw(c,pos,T);const q=home.C;c.save();');
// Ensimmäinen kierros käyttää oikeaa ruutukelloa. Sitten näytteistetään yksittäisiä kuvia.
adapt('function tick(now){', `
 window.demo={get tool(){return tool},get game(){return S},get mode(){return mode},
   freeze(){live=false},frame(ms=40){tick(last+ms,true)}};
 function tick(now,manual){if(!live&&!manual)return;`);
html = html.replaceAll('requestAnimationFrame(tick)', 'live&&requestAnimationFrame(tick)');

async function run() {
  const b = await (kit ? pw.webkit : pw.chromium).launch(kit ?
    {executablePath: pw.webkit.executablePath()} :
    {executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p = await b.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    p.setDefaultTimeout(180000);
    const errors = [];
    p.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    const scripts = ['harjoitus/valineet.js', 'retki.js', 'pyora/pyora.js'];
    await p.route('https://peli.test/**', r => {
      if (r.request().resourceType() === 'document') return r.fulfill({contentType:'text/html', body:html});
      const file = scripts.find(path => r.request().url().endsWith('/' + path));
      return file ? r.fulfill({path:__dirname + '/../' + file}) : r.fulfill({status:204});
    });
    await p.goto('https://peli.test/laituri11/');
    const press = name => p.getByRole('button', {name, exact:true}).first().tap();
    const saved = () => p.evaluate(() => JSON.stringify(localStorage));
    const frames = n => p.evaluate(n => { for (let i=0; i<n; i++) demo.frame(); }, n);
    const snap = label => shots && p.screenshot({path: shots + '-' + label + '.png'});
    const read = () => p.evaluate(() => {
      const s=demo.game, v=demo.tool, hud=document.querySelector('#hud');
      const pixels=hud.getContext('2d').getImageData(0,0,hud.width,hud.height).data;
      let red=0;
      for(let i=0;i<pixels.length;i+=4) if(pixels[i]>165 && pixels[i+1]<80 && pixels[i+2]<100 && pixels[i+3]>90) red++;
      return {id:v?.item().id,state:v?.item().state,phase:v?.targetState(0).phase,
        count:s.drill.contacts,hits:s.hits,bat:!!(s.P.cd||s.want||s.attack||s.aim),
        healthy:s.foes.every(f=>f.hp===3&&!f.dead),red,gl:document.querySelector('#c').getContext('webgl2').getError()};
    });
    const swipe = dx => p.evaluate(dx => {
      const pad=document.querySelector('#pad'), x=innerWidth*.75, y=innerHeight*.57;
      for(const [type,offset] of [['down',0],['move',dx],['up',dx]]) {
        pad.dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,pointerType:'touch',
          pointerId:21,button:0,clientX:x+offset,clientY:y}));
      }
    },dx);

    await p.tap('#train');
    const before = await saved();
    await press('Linko');
    await p.touchscreen.tap(288,475);
    await p.waitForFunction(() => demo.game.drill.contacts === 1);
    await p.waitForFunction(() => demo.game.t > .7);
    await swipe(-42);
    await p.waitForFunction(() => demo.game.drill.contacts === 2);
    await p.evaluate(() => demo.freeze());
    assert.match(await p.locator('#goal').textContent(), /Askel/);
    assert.equal((await read()).bat, false);
    await p.tap('#pause');
    console.log('OK ·', b.browserType().name(), 'Harjoittele → Linko, oikea kello, täpäytys ja sivuveto');

    if (bike) {
      await press('Puukko');
      await frames(1);
      await p.tap('#ride');
      await frames(1);
      assert(await p.evaluate(() => demo.game.trip.cycling()));
      await swipe(42);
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
      await frames(4);
      assert.equal((await read()).state,'flight');
      await p.tap('#pause');
      console.log('OK · ajossa ei syötettä mailalle eikä välineelle, jalan heitto toimii');
    }
    for (const [width, height] of [[320,568],[390,844],[820,1180]]) {
      await p.setViewportSize({width,height});
      await press('Linko · Virta');
      // WebKit esittää koonvaihdon jälkeen uuden WebGL-pinnan seuraavalla ruudulla.
      await frames(1);
      await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await swipe(42);
      await frames(4);
      await snap(width+'-kierto');
      await frames(11);
      const stop=await read();
      assert.equal(stop.phase,'stopped');
      assert(!stop.bat && stop.healthy && stop.hits===11 && stop.count===1 && stop.gl===0);
      await snap(width+'-pysaytys');
      await p.tap('#pause');
      await press('Puukko');
      await frames(1);
      const id=(await read()).id;
      await p.touchscreen.tap(Math.round(width*.75),Math.round(height*.57));
      await frames(5);
      assert.equal((await read()).phase,'stagger');
      await frames(10);
      await swipe(-42);
      await frames(4);
      assert.equal((await read()).state,'flight');
      await snap(width+'-lento');
      await frames(8);
      const hit=await read();
      await snap(width+'-osuma');
      assert(hit.red>30 && hit.state==='attached' && hit.phase==='fall',JSON.stringify(hit));
      assert(!hit.bat && hit.healthy && hit.hits===0 && hit.count===2 && hit.gl===0);
      await p.tap('#pause');
      const time=await p.evaluate(() => demo.game.t);
      await frames(2);
      assert.equal(await p.evaluate(() => demo.game.t), time);
      await press('Jatka harjoitusta');
      await frames(10);
      assert.equal((await read()).phase,'down');
      await snap(width+'-maassa');
      await frames(24);
      await p.keyboard.press('e');
      await frames(1);
      assert.equal((await read()).state,'attached');
      await p.keyboard.down('w');
      await frames(4);
      await p.keyboard.up('w');
      assert.match(await p.locator('#goal').textContent(),/Nouda/);
      await snap(width+'-nouto');
      await p.keyboard.press('e');
      await frames(1);
      const got=await read();
      assert(got.id===id && got.state==='held' && !got.bat && got.count===2);
      assert.equal(await saved(),before);
      await p.tap('#pause');
      console.log('OK ·',width,height,'pysäytys, lähi, heitto, punainen vana',hit.red,'px, tauko, nouto');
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
    await swipe(42);
    await frames(9);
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
