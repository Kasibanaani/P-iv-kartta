'use strict';
// node karku/testit/m1a-laakso.cjs [--kaynnistys | --otos]  (SELAIN=chromium tai webkit)
// VERTAA=commit tai HTML, PELI=koottu HTML. Oletus on ennen M1a:ta julkaistu peli ja uusi koonti.
// Vertaa kummassakin ajassa ensimmäistä hahmoa. koekentta.cjs tarkistaa myös toisen.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const pw = require('playwright');

const root = path.resolve(__dirname, '../..');
const hakemisto = fs.mkdtempSync(path.join(process.env.KUVAT || require('node:os').tmpdir(),'t1-'));
const ref = process.env.VERTAA || '4110cb3f1aaa617dafa5d91de437cf8d7889b06b';
const vanha = fs.existsSync(ref) ? fs.readFileSync(ref) :
  execFileSync('git',['-C',root,'show',ref+':karku/index.html'],{maxBuffer:16*1024*1024});
const peli = process.env.PELI || path.join(hakemisto,'koe.html');
if (!process.env.PELI) execFileSync('python3',[path.join(root,'karku/kokoa.py'),peli]);
const versiot = {ennen:vanha, nyt:fs.readFileSync(peli)};
const selain = process.env.SELAIN || 'chromium';
const osoite = 'http://127.0.0.1/P-iv-kartta/karku/';
const ajat = {nyky:'', tuleva:'?aika=tuleva'};
const koe = process.argv[2] || '';
assert.ok(['','--kaynnistys','--otos'].includes(koe) && ['chromium','webkit'].includes(selain));
const virheet = [];

// Kahdeksan maisemaa, kolme muuta valaistusta ja yhdeksän vanhaa talotyyppiä.
// Ei johdeta tyyppejä tutkittavan version luettelosta. Uuden mallin ei pidä muuttaa otoksia.
const kaikki = [
  [0,560],[0,975],['kirkko',28],['silta'],[2,330],[1,380,5,62],[3,250],[0,1500],
  [0,975,0,0,0],[0,975,0,0,.5],[0,975,0,0,1],
  ['talo',28],['kerros',28],['kauppa',0],['kirkko',-18],['kioski',28],
  ['lato',28],['siilo',0],['torni',28],['vaja',28]
];
// Nopea tarkistus kahdelle asetelmalle. Varsinaisen liitoksen yhteydessä ajetaan aina kaikki.
const kohdat = koe==='--otos' ? [kaikki[1],kaikki[11]] : kaikki;

// Tahdistus vain kuva-ajossa. Piirtolistat valmistuvat joka askeleella.
// Viimeiset kaksi ruutua piirtävät myös taivaan ja varjot. PNG tulee selaimen ruudulta.
function kuvauskello() {
  const raf = requestAnimationFrame.bind(window);
  let tick, t=1, piirra=true;
  window.requestAnimationFrame = f => f.name==='tick' ? (tick=f,1) : raf(f);
  const gl=WebGL2RenderingContext.prototype;
  for (const nimi of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
    const draw=gl[nimi];
    gl[nimi]=function(...args) { if (piirra) return draw.apply(this,args) };
  }
  window.askel = (nayta=true) => { piirra=nayta; tick(t+=1000/60); piirra=true };
}

function sijoita([kohde,s,sivu=0,kulma=0,valo=.06]) {
  const {g,view,prefs}=karkuTila();
  const rad=Math.PI/180;
  let x,z,yaw;
  const aja=typeof kohde==='number' && sivu===0;
  if (typeof kohde==='number') {
    const p=Maa.lineY(Maa.roads[kohde].line,s);
    x=p.x+p.dz*sivu;
    z=p.z-p.dx*sivu;
    yaw=Math.atan2(p.dx,p.dz)+kulma*rad;
  } else if (kohde==='silta') {
    x=70; z=196; yaw=52*rad;
  } else {
    // Ensimmäisen talon edessä on toinen rakennus. Käytä kuvaustyökalun taloa.
    const talo=Maa.builds.filter(b=>b.type===kohde)[kohde==='talo'?25:0];
    const [w,d,h]=Maa.sizes[kohde];
    const a=talo.a+s*rad, r=1.5*Math.max(w,d)+1.7*(kohde==='kirkko'?29:h)+2;
    x=talo.x+Math.sin(a)*r; z=talo.z+Math.cos(a)*r; yaw=a+Math.PI;
  }
  g.zombies=[];
  const paikka={x,z,y:Maa.ground(x,z),yaw};
  Object.assign(g.bike,paikka,{v:0,set:0,vx:0,vz:0});
  Object.assign(g.boy,paikka,{look:yaw});
  if (!!g.boy.on!==aja) Karku.act(g);
  if (!aja) {
    Object.assign(g.boy,paikka,{look:yaw,mount:0});
    g.bike.x+=1.8*Math.cos(yaw);
    g.bike.z-=1.8*Math.sin(yaw);
    g.bike.y=Maa.ground(g.bike.x,g.bike.z);
  }
  prefs.distance=aja?3:typeof kohde==='string' && kohde!=='silta'?1:2;
  g.time0=0;
  view.reset();
  for(let i=0;i<32;i++) {
    g.hour=valo; g.time=420*valo; g.boy.hp=1;
    if (!aja) Object.assign(g.boy,{x,z});
    askel(i>=30);
  }
  if (karkuTila().mode!=='play' || !!g.boy.on!==aja) throw Error('Asetelma muuttui '+kohde);
  const pose=[g.boy.x,g.boy.y,g.boy.z,...view.cam.eye,...view.cam.view];
  if (!pose.every(Number.isFinite)) throw Error('Kamera '+kohde);
  return pose;
}

async function avaa(b,versio,aika) {
  const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  p.setDefaultTimeout(120000);
  p.on('pageerror',e=>virheet.push(e.message));
  await p.route('**/*', r=>{
    const url=r.request().url();
    if (url===osoite+ajat[aika]) return r.fulfill({body:versiot[versio],contentType:'text/html; charset=utf-8'});
    // Kotinäytön tiedostot kuuluvat myös lähtöversion HTML:ään.
    const tiedosto=['manifest.webmanifest','karku-180.png','karku-192.png','karku-512.png'].find(n=>url===osoite+n);
    if (tiedosto) return r.fulfill({path:path.join(root,'karku',tiedosto)});
    if (url!==new URL('/favicon.ico',osoite).href) virheet.push('Ylimääräinen pyyntö '+url);
    return r.fulfill({status:404});
  });
  if (koe!=='--kaynnistys') await p.addInitScript(kuvauskello);
  else await p.addInitScript(()=>{
    // Mitataan selaimen navigaation alusta ensimmäiseen peliruutuun. readPixels odottaa myös GPU:ta.
    const raf=requestAnimationFrame.bind(window);
    let eka=true;
    window.requestAnimationFrame=f=>{
      if(f.name!=='tick') return raf(f);
      if(!eka) return 1;
      eka=false;
      window.valmis=performance.now();
      return raf(t=>{
        f(t);
        const gl=document.querySelector('#scene').getContext('webgl2');
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
        if (gl.isContextLost() || gl.getError()!==gl.NO_ERROR) throw Error('Ensimmäinen piirto epäonnistui');
        window.ruutu=performance.now();
      });
    };
  });
  await p.goto(osoite+ajat[aika]);
  assert.equal(await p.isVisible('#problem'),false);
  assert.ok(await p.isVisible('#free'));
  assert.deepEqual(await p.evaluate(()=>{
    const {mode,g,view}=karkuTila();
    const gl=document.querySelector('#scene').getContext('webgl2');
    return [mode,g.aika,Maa.aika,view.aika,g.boy.kortti.tunnus,!!gl&&!gl.isContextLost()];
  }),['home',aika,aika,aika,'eka',true]);
  return p;
}

async function kuvaa(b,versio,aika) {
  const p=await avaa(b,versio,aika);
  await p.evaluate(()=>{askel();askel()});
  await p.tap('#free');
  const kuvat=[];
  for (const piste of kohdat) {
    const paikka=await p.evaluate(sijoita,piste);
    const nimi=versio+'-'+aika+'-'+piste.join('-')+'.png';
    const png=await p.screenshot({path:path.join(hakemisto,nimi),animations:'disabled'});
    kuvat.push({paikka,nimi,png});
  }
  assert.equal(await p.evaluate(()=>document.querySelector('#scene').getContext('webgl2').isContextLost()),false);
  await p.close();
  return kuvat;
}

async function vertaa(b,aika) {
  const vanhat=await kuvaa(b,'ennen',aika);
  const uudet=await kuvaa(b,'nyt',aika);
  const p=await b.newPage();
  let ero=0;
  for (const [i,u] of uudet.entries()) {
    const v=vanhat[i];
    assert.deepEqual(u.paikka,v.paikka,u.nimi+' sijainti tai kamera');
    const n=await p.evaluate(async pari=>{
      const [a,b]=await Promise.all(pari.map(async x=>{
        const img=new Image();
        img.src='data:image/png;base64,'+x;
        await img.decode();
        const c=document.createElement('canvas');
        c.width=img.width; c.height=img.height;
        if(c.width!==1688||c.height!==780) throw Error('Väärä kuvakoko');
        const ctx=c.getContext('2d');
        ctx.drawImage(img,0,0);
        const rgba=new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer);
        if (!rgba.some(v=>v!==rgba[0])) throw Error('Tyhjä kuva');
        return rgba;
      }));
      let n=0;
      for(let j=0;j<a.length;j++) if(a[j]!==b[j]) n++;
      return n;
    },[v,u].map(k=>k.png.toString('base64')));
    console.log(u.nimi,n);
    ero+=n;
  }
  console.log(aika,kohdat.length,'kuvaparia, muuttuneita pikseleitä',ero);
  if (ero) virheet.push(aika+' muuttui '+ero+' pikseliä');
  await p.close();
}

async function kaynnistys(b,aika) {
  const samat=versiot.ennen.equals(versiot.nyt);
  const ajat=samat ? {nyt:[]} : {ennen:[],nyt:[]};
  // Vaihda järjestystä lämmön ja muun samanaikaisen kuorman takia. Ei päätetä kohinasta rajaa.
  for(let i=0;i<3;i++) {
    const jarjestys=Object.keys(ajat);
    if (i%2) jarjestys.reverse();
    for(const v of jarjestys) {
      const p=await avaa(b,v,aika);
      await p.waitForFunction(()=>window.ruutu>0);
      const ms=await p.evaluate(()=>[window.valmis,window.ruutu].map(Math.round));
      assert.ok(ms[0]>0 && ms[1]>=ms[0]);
      ajat[v].push(ms);
      console.log(aika,v,'valmistelu ja ensimmäinen kuva ms',...ms);
      await p.close();
    }
  }
  for(const [v,rivit] of Object.entries(ajat)) {
    const mediaanit=[0,1].map(k=>rivit.map(r=>r[k]).sort((a,b)=>a-b)[1]);
    console.log(aika,v,'mediaanit ms',...mediaanit);
  }
}

(async()=>{
  const b=await pw[selain].launch(selain==='webkit'?{}:{
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
  });
  console.log(selain,b.version(),hakemisto);
  if (versiot.ennen.equals(versiot.nyt)) console.log('Sama HTML, mitataan lähtötilaa');
  try {
    for (const aika of Object.keys(ajat)) {
      if (koe==='--kaynnistys') await kaynnistys(b,aika);
      else await vertaa(b,aika);
    }
    assert.deepEqual(virheet,[]);
    console.log(koe==='--kaynnistys'?'Käynnistys mitattu':koe==='--otos'?'Kahden kuvan otos läpi':'Laakson kuvavertailu läpi');
  } finally { await b.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
