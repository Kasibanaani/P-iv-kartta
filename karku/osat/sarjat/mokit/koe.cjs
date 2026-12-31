'use strict';
// Aja kootulla pelillä: node karku/osat/sarjat/mokit/koe.cjs /tmp/koe.html
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const peli=fs.readFileSync(process.argv[2]||process.env.PELI);
const tallenne=JSON.stringify({v:1,prefs:{distance:4},sound:false,level:2,best:{2:107},saved:{level:2,hour:.2,time:42}});

// Koko leveys, syvyys ja korkeus metreinä. Viimeinen luku on muuttunut korkeus.
const mitat={
  kesamokki:[6.70,5.10,5.23,4.78],
  sauna:[5.70,4.40,4.72,4.31],
  pulpettimokki:[7.90,5.00,4.22],
  huvila:[7.80,6.40,6.68,6.40],
  pariaitta:[8.80,4.80,4.08],
  pesutupa:[9.60,5.80,4.40,4.06],
  vastaanotto:[8.60,6.20,4.92],
  kausivaunu:[6.40,2.70,2.94,2.78]
};

async function koe(selain,aika,leveys,yksi){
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
    const osoite='http://127.0.0.1/karku/?sarja=mokit'+(yksi?'&malli=kesamokki':'')+(aika==='nyky'?'':'&aika=tuleva');
    await sivu.goto(osoite);
    const koe=await sivu.evaluate(()=>{
      const {g,mode,view,prefs}=karkuTila();
      const tila=()=>view.counts().sarjat;
      function piirra(x,z){
        Object.assign(g.boy,{x,z,yaw:Math.PI,look:Math.PI});
        view.reset();
        view.draw(g,false,1/60);
        return tila();
      }
      const alussa=tila(),kohteet=[];
      for(const {x,z,type} of Maa.builds){
        if(type==='talo')continue;
        const esteet=Maa.blocks.filter(o=>o.malli===type);
        const o=esteet[0],{hw,hd,h}=o;
        const vali=(u,v)=>Maa.gap(o,x+u,z+v)[0];
        const rajat=[];
        for(const e of [-1,1])for(const r of [-.01,.01]){
          rajat.push(vali(e*(hw+r),0),vali(0,e*(hd+r)));
        }
        kohteet.push({type,mitat:Maa.sizes[type],laatikko:[hw,hd,h],esteita:esteet.length,
          haussa:Maa.around(x,z).includes(o),sisalla:vali(0,0),rajat,
          vaiheet:[tila(),piirra(x,12),piirra(x,230),piirra(x,1500),piirra(x,12)]});
        if(kohteet.length<Maa.builds.length-1)piirra(x,1500);
      }
      return {aika:Maa.aika,mode,asetus:prefs.distance,alussa,talot:Maa.builds.map(t=>t.type),kohteet};
    });
    assert.equal(koe.aika,aika);
    assert.equal(koe.mode,'play');
    assert.equal(koe.asetus,4);
    assert.deepEqual(koe.alussa,[]);
    const nimet=yksi?['kesamokki']:Object.keys(mitat);
    assert.deepEqual(koe.talot,[...nimet.map(n=>'mokit/'+n),'talo']);
    assert.equal(koe.kohteet.length,nimet.length);
    for(const o of koe.kohteet){
      const [w,d,h,t=h]=mitat[o.type.split('/')[1]];
      const id=aika+':'+o.type+':';
      assert.deepEqual(o.mitat,[w/2,d/2,aika==='nyky'?h:t]);
      assert.deepEqual(o.laatikko,o.mitat);
      assert.equal(o.esteita,1);
      assert.ok(o.haussa&&o.sisalla<0);
      assert.deepEqual(o.rajat.map(Math.sign),[-1,-1,1,1,-1,-1,1,1]);
      const [alku,lahi,kauko,pois,paluu]=o.vaiheet;
      assert.deepEqual(alku,[]);
      assert.deepEqual(pois,[]);
      for(const [lista,taso] of [[lahi,'lähi'],[kauko,'kauko'],[paluu,'lähi']]){
        assert.ok(lista.includes(id+taso),id+taso);
        assert.ok(lista.every(k=>k.startsWith(aika+':mokit/')&&k.endsWith(':'+taso)));
      }
      if(yksi)assert.deepEqual(o.vaiheet,[[],[id+'lähi'],[id+'kauko'],[],[id+'lähi']]);
    }
    await sivu.keyboard.press('Escape');
    await sivu.click('#defaults');
    assert.equal(await sivu.evaluate(()=>karkuTila().prefs.distance),3);
    await sivu.getByRole('button',{name:'Alusta'}).click();
    assert.equal(await sivu.evaluate(()=>localStorage.getItem('karku:v1')),tallenne);
    assert.deepEqual(virheet,[]);
    console.log('ok',aika,leveys,'px, kohteita',nimet.length,'– mitat, törmäys, lähi, kauko, vapautus, paluu ja tallennus');
  }finally{await sivu.close()}
}
(async()=>{
  const selain=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    for(const aika of ['nyky','tuleva'])for(const leveys of [390,320])for(const yksi of [false,true])await koe(selain,aika,leveys,yksi);
  }finally{await selain.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
