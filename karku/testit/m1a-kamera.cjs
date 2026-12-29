'use strict';
// Kevyt Node-koe. --selain lisää yhden selainavauksen ja tallentaa kuvat KUVAT-hakemistoon.
// M1A=<commit> [SELAIN=chromium|webkit] node karku/testit/m1a-kamera.cjs [--selain]
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const {kokoa,ref}=require('./m1a-protokolla.cjs');
const haku='?sarja=malli&malli=sivu';
const virheet=[];
function arvioi(nimi,r) {
  console.log(nimi,'hahmo',r.x.toFixed(3),'kamera',r.silma.toFixed(3),
    'pahin |x|',r.pahin.toFixed(3),'seinässä tai sen takana',r.ylitykset,'ruutua');
  assert.ok(Math.abs(Math.abs(r.x)-5.9)<1e-5,'Hahmo ei pysähtynyt 30 cm päähän');
  if(!(r.pahin<6.2&&r.ylitykset===0)) virheet.push(nimi);
}

function mittaa(html) {
  // Sama kamera kuin koonnissa. Ei WebGL-alustusta eikä muutoksia Maa.clear- tai camera-funktioihin.
  const src=execFileSync('git',['show',ref+':karku/osat/ydin/kuva/17-kamera.js'],
    {cwd:path.resolve(__dirname,'../..'),encoding:'utf8'});
  assert.ok(html.includes(src.trim()));
  const ctx=vm.createContext({console,Math,performance,location:{search:haku},URLSearchParams});
  const osat=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  for(const o of osat.slice(0,2)) vm.runInContext(o,ctx);
  const {Maa,Karku,kuvaa}=vm.runInContext(
    'const {min,max,sin,cos,sqrt,abs,hypot,atan,atan2,floor,pow,exp,sign}=Math;\n'+
    'const {clamp,sat,smooth,follow,lerp,wrap,PI,TAU,height,ground:floorAt,slope,surface,maps,water}=Maa;\n'+
    'const reduced={matches:false},prefs={distance:3,camera:3,follow:3,flyFollow:3,flyTilt:3};\n'+
    'let kick=0,jolt=0,punch=0,shove=[0,0],blink=0;\n'+src+
    '\nratio=390/844; ({Maa,Karku,kuvaa(g,d,alku){if(alku)cam=null;prefs.distance=d;return camera(g,false,1/60,0)}})',ctx);
  for(const aika of ['nyky','tuleva']) for(const puoli of [-1,1]) for(const d of [1,3,5]) {
    const g=Karku.fresh('vapaa',2,'alku',{aika});
    assert.equal(Maa.builds[0].type,'malli/sivu');
    Object.assign(g.boy,{x:0,z:0,look:-puoli*Math.PI/2,yaw:-puoli*Math.PI/2});
    kuvaa(g,d,true);
    let silma,pahin=0,ylitykset=0;
    for(let i=0;i<180;i++) {
      for(let j=0;j<2;j++) Karku.advance(g,Karku.step,{x:0,y:i<150?-1:0,steer:0,pull:0,brake:0});
      silma=kuvaa(g,d).eye[0];
      pahin=Math.max(pahin,Math.abs(silma));
      if(Math.abs(silma)>=6.2) ylitykset++;
    }
    arvioi([aika,puoli,d].join(' '),{x:g.boy.x,silma,pahin,ylitykset});
    // Seinän pään takana saman kameran pitää yltää seinälinjan ohi.
    Object.assign(g.boy,{x:puoli*5.9,z:12});
    assert.ok(kuvaa(g,d,true).eye[0]*puoli>6.8,'Vapaa näkymä rajautui');
  }
}

async function selainkoe(html) {
  const selain=process.env.SELAIN||'chromium';
  assert.ok(['chromium','webkit'].includes(selain));
  const b=await require('playwright')[selain].launch(selain==='webkit'?{}:{
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
  });
  const url='http://127.0.0.1/P-iv-kartta/karku/'+haku,viat=[];
  try {
    const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    p.on('pageerror',e=>viat.push(e.message));
    await p.route('**/*',r=>r.request().url()===url?
      r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404}));
    await p.addInitScript(require('./m1a-selain.cjs').mittarit);
    await p.goto(url);
    assert.deepEqual(viat,[]);
    assert.equal(await p.isVisible('#problem'),false);
    const kuva=async nimi=>{
      if(process.env.KUVAT) await p.screenshot({path:path.join(process.env.KUVAT,selain+'-sivu-'+nimi+'.png')});
    };
    for(const aika of ['nyky','tuleva']) {
      assert.deepEqual(await p.evaluate(aika=>{
        const {g,view,prefs,mode}=karkuTila();
        Karku.aikaan(g,aika);
        Object.assign(g.boy,{x:0,z:0,vx:0,vz:0,look:Math.PI/2,yaw:Math.PI/2});
        prefs.distance=3;
        view.reset();
        tAskel();tAskel();
        window.tX=[];
        window.mittaaX=()=>tX.push(view.cam.eye[0]);
        return [mode,view.aika,Maa.builds[0].type,g.boy.on];
      },aika),['play',aika,'malli/sivu',false]);
      await kuva(aika+'-alku');
      await p.keyboard.down('Shift');
      await p.keyboard.down('s');
      await p.evaluate(()=>tAskel(150,mittaaX));
      await p.keyboard.up('s');
      await p.keyboard.up('Shift');
      await p.evaluate(()=>tAskel(30,mittaaX));
      await kuva(aika+'-seina');
      arvioi(selain+' '+aika,await p.evaluate(()=>({
        x:karkuTila().g.boy.x,silma:tX.at(-1),pahin:Math.max(...tX.map(Math.abs)),
        ylitykset:tX.filter(x=>Math.abs(x)>=6.2).length
      })));
    }
    assert.deepEqual(viat,[]);
    assert.equal(await p.evaluate(()=>document.querySelector('#scene').getContext('webgl2').isContextLost()),false);
  } finally {await b.close()}
}

(async()=>{
  assert.ok(!process.argv[2]||process.argv[2]==='--selain');
  const html=kokoa();
  mittaa(html);
  if(process.argv[2]) await selainkoe(html);
  assert.deepEqual(virheet,[],'Kamera leikkaa sivuseinän');
  console.log('Sivuseinän kamera läpi');
})().catch(e=>{console.error(e);process.exitCode=1});
