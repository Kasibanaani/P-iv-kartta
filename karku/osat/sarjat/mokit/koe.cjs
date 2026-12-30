'use strict';
// Aja kootulla pelillä: node karku/osat/sarjat/mokit/koe.cjs /tmp/koe.html
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const peli=fs.readFileSync(process.argv[2]||process.env.PELI);
const tallenne=JSON.stringify({v:1,prefs:{distance:4},sound:false,level:2,best:{2:107},saved:{level:2,hour:.2,time:42}});

async function koe(selain,aika,leveys){
  const sivu=await selain.newPage({viewport:{width:leveys,height:740},isMobile:true,hasTouch:true});
  const virheet=[];
  sivu.on('pageerror',e=>virheet.push(e.message));
  try{
    await sivu.route('**/*',r=>r.fulfill({body:peli,contentType:'text/html; charset=utf-8'}));
    await sivu.addInitScript(data=>{
      localStorage.setItem('karku:v1',data);
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=f=>f.name==='tick'?1:raf(f);
    },tallenne);
    const osoite='http://127.0.0.1/karku/?sarja=mokit'+(aika==='nyky'?'':'&aika=tuleva');
    await sivu.goto(osoite);
    const koe=await sivu.evaluate(()=>{
      const {g,mode,view,prefs}=karkuTila();
      const tila=()=>view.counts().sarjat;
      const piirra=z=>{
        g.boy.z=z;
        view.reset();
        view.draw(g,false,1/60);
        return tila();
      };
      const talot=Maa.builds.map(t=>t.type),mitat=Maa.sizes[talot[0]];
      const esteet=Maa.blocks.filter(o=>o.malli===talot[0]);
      const {hw,hd,h}=esteet[0];
      return {aika:Maa.aika,mode,talot,mitat,laatikko:[hw,hd,h],esteita:esteet.length,
        sisalla:Maa.gap(esteet[0],0,0)[0],asetus:prefs.distance,
        vaiheet:[tila(),piirra(12),piirra(230),piirra(1500),piirra(12)]};
    });
    const id=aika+':mokit/kesamokki:';
    assert.equal(koe.aika,aika);
    assert.equal(koe.mode,'play');
    assert.deepEqual(koe.talot,['mokit/kesamokki','talo']);
    assert.equal(koe.esteita,1);
    assert.ok(koe.sisalla<0);
    assert.deepEqual(koe.laatikko,koe.mitat);
    assert.equal(koe.asetus,4);
    assert.deepEqual(koe.vaiheet,[[],[id+'lähi'],[id+'kauko'],[],[id+'lähi']]);
    await sivu.keyboard.press('Escape');
    await sivu.click('#defaults');
    assert.equal(await sivu.evaluate(()=>karkuTila().prefs.distance),3);
    await sivu.getByRole('button',{name:'Alusta'}).click();
    assert.equal(await sivu.evaluate(()=>localStorage.getItem('karku:v1')),tallenne);
    assert.deepEqual(virheet,[]);
    console.log('ok',aika,leveys,'px, umpinainen mökki, lähi, kauko, vapautus, paluu ja tallennus');
  }finally{await sivu.close()}
}
(async()=>{
  const selain=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    for(const aika of ['nyky','tuleva'])for(const leveys of [390,320])await koe(selain,aika,leveys);
  }finally{await selain.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
