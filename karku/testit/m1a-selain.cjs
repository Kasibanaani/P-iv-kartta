'use strict';
// SELAIN=chromium node karku/testit/m1a-selain.cjs (myös webkit, valinnainen KUVAT=hakemisto)
const assert=require('node:assert/strict');
const path=require('node:path');
const {kokoa}=require('./m1a-protokolla.cjs');
const selain=process.env.SELAIN||'chromium';
assert.ok(['chromium','webkit'].includes(selain));
const l1=process.argv[2]==='--l1';
if(require.main===module) assert.ok(l1||!process.argv[2]);
const url='http://127.0.0.1/P-iv-kartta/karku/';
const tallenne=JSON.stringify({v:1,prefs:{distance:4},level:2,sound:false,best:{2:111},saved:{level:1,hour:.27,time:57.5}});

function mittarit() {
  window.tKirjoitukset=[];
  for(const k of ['setItem','removeItem','clear']) {
    const f=Storage.prototype[k];
    Storage.prototype[k]=function(...args){
      if(this===localStorage) tKirjoitukset.push([k,args[0]]);
      return f.apply(this,args);
    };
  }
  // Tahdista pelin oma silmukka. Ohita vain kävelyn väliruudut.
  const raf=requestAnimationFrame.bind(window),G=WebGL2RenderingContext.prototype;
  let tick,t=1,piirra=true;
  window.requestAnimationFrame=f=>f.name==='tick'?(tick=f,1):raf(f);
  window.tAskel=(n=1,jalkeen)=>{
    for(let i=0;i<n;i++) {
      piirra=i===n-1;
      tick(t+=1000/60);
      jalkeen?.(i);
    }
  };
  window.tPiirto={taivas:0,ulkopinta:0,hiutaleet:0,malli:0};
  for(const nimi of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
    const f=G[nimi];
    G[nimi]=function(...a){
      if(!piirra) return;
      if(nimi==='drawArrays'&&a[1]===4&&a[2]===3) tPiirto.taivas++;
      if(nimi==='drawElements') tPiirto.ulkopinta++;
      if(nimi==='drawArraysInstanced'&&a[3]===130) tPiirto.hiutaleet++;
      if(nimi==='drawElementsInstanced') tPiirto.malli++;
      return f.apply(this,a);
    };
  }
  const elossa={Buffer:new Map(),VertexArray:new Map(),Texture:new Map()};
  for(const [laji,joukko] of Object.entries(elossa)) {
    const luo=G['create'+laji],poista=G['delete'+laji];
    G['create'+laji]=function(){
      const o=luo.call(this);
      if(o) joukko.set(o,0);
      return o;
    };
    G['delete'+laji]=function(o){
      joukko.delete(o);
      return poista.call(this,o);
    };
  }
  const sidotut=new Map(),sido=G.bindBuffer,muisti=G.bufferData;
  G.bindBuffer=function(k,o){sidotut.set(k,o);return sido.call(this,k,o)};
  G.bufferData=function(k,data,...args){
    const o=sidotut.get(k);
    if(elossa.Buffer.has(o)) elossa.Buffer.set(o,typeof data==='number'?data:data.byteLength);
    return muisti.call(this,k,data,...args);
  };
  window.tResurssit=()=>[...Object.values(elossa).map(q=>q.size),
    [...elossa.Buffer.values()].reduce((s,v)=>s+v,0),karkuTila().view.counts().trees];
}

async function resurssit(p) {
  // Alussa tulevaisuus. Lisää testidataan vain nykyajan piirtolistaa varten toinen
  // samantyyppinen kohde. Sen paikka on ensimmäisen takana 60 metrin päässä.
  const r=await p.evaluate(()=>{
    const {g,view}=karkuTila(),gl=document.querySelector('#scene').getContext('webgl2');
    const vaadi=(ok,nimi)=>{if(!ok)throw Error(nimi+' '+JSON.stringify(view.counts()))};
    const elossa=({m})=>[gl.isBuffer(m.vertices),gl.isBuffer(m.indices),gl.isVertexArray(m.vao)];
    const terve=()=>tMallit.every(q=>elossa(q).every(x=>!x));
    function katso(z,odota) {
      Object.assign(g.boy,{x:0,z,look:Math.PI,yaw:Math.PI,on:false});
      view.reset();
      tAskel();
      const lista=view.counts().sarjat.sort();
      const tavoite=odota.map(t=>g.aika+':malli/lato:'+t).sort();
      vaadi(JSON.stringify(lista)===JSON.stringify(tavoite),g.aika+' z='+z+' odotus '+tavoite);
      vaadi(view.aika===g.aika&&Maa.aika===g.aika,'Aika');
      for(const q of tMallit) {
        vaadi(q.id==='malli/lato','Väärä resepti');
        const k=q.lahikuva?'lähi':'kauko';
        if(elossa(q).some(Boolean)) vaadi(q.aika===g.aika&&odota.includes(k)&&elossa(q).every(Boolean),'Vanha kahva');
      }
      for(const t of odota) vaadi(tMallit.filter(q=>q.aika===g.aika&&q.lahikuva===(t==='lähi')&&elossa(q).every(Boolean)).length===1,'Kahdennus '+t);
    }
    g.zombies.length=0;
    katso(20,['lähi']);
    const eka=tMallit.at(-1);
    Karku.aikaan(g,'nyky');
    Maa.builds.push({...Maa.builds[0],z:-60});
    katso(20,['lähi']);
    vaadi(elossa(eka).every(x=>!x),'Vanhan ajan kahvat');
    vaadi(tMallit.at(-1).m.count===2,'Yhteiskäyttö');
    katso(135,['lähi','kauko']);
    katso(250,['kauko']);
    katso(1700,[]);
    vaadi(terve(),'Vapautus');
    const alku=tResurssit(),n=tMallit.length;
    for(let i=0;i<10;i++) {
      Karku.aikaan(g,i%2?'nyky':'tuleva');
      katso(20,['lähi']);
      katso(250,['kauko']);
      katso(1700,[]);
      vaadi(terve(),'Kierros '+i);
      vaadi(JSON.stringify(alku)===JSON.stringify(tResurssit()),'Resurssit '+alku+' -> '+tResurssit());
    }
    vaadi(tMallit.length===n+20,'Reseptikerrat');
    return [alku,tMallit.length-n];
  });
  console.log('10 kierrosta, puskurit, VAO, tekstuurit, puskuritavut ja mallit',r[0],'uudet reseptikutsut',r[1]);
}

async function kohtaus(p,pyynnot) {
  assert.equal(await p.isVisible('#deed'),false);
  await p.keyboard.down('w');
  await p.evaluate(()=>tAskel(100));
  await p.keyboard.up('w');
  assert.equal(await p.isVisible('#deed'),true);
  assert.equal(pyynnot.length,0);
  assert.equal(await p.evaluate(()=>{
    const {boy}=karkuTila().g;
    boy.on=true;
    document.querySelector('#deed').click();
    boy.on=false;
    return karkuTila().mode;
  }),'play');
  const paikka=()=>p.evaluate(()=>{
    const {g}=karkuTila(),{x,y,z,yaw,look}=g.boy;
    return [g.time,x,y,z,yaw,look];
  });
  for(const k of [1,2]) {
    const ennen=await paikka();
    await p.tap('#deed');
    await p.waitForSelector('dialog[open] #testipaluu');
    assert.deepEqual(await p.evaluate(()=>{
      tAskel(60);
      const {width,height}=document.querySelector('dialog>div').getBoundingClientRect();
      return [karkuTila().mode,...tAvattu,Math.round(width),Math.round(height)];
    }),['kohtaus','nyky','eka',390,844]);
    assert.deepEqual(await paikka(),ennen);
    await p.waitForFunction(()=>document.querySelector('dialog img').complete);
    assert.equal(await p.evaluate(()=>document.querySelector('dialog img').naturalWidth),k===1?1:0);
    if(k===1) await p.tap('#testipaluu');
    else await p.keyboard.press('Escape');
    await p.waitForSelector('dialog',{state:'detached'});
    assert.deepEqual(await paikka(),ennen);
    assert.deepEqual(await p.evaluate(()=>{
      const {mode,controls}=karkuTila();
      return [mode,tSiivous,controls.x,controls.y];
    }),['play',k,0,0]);
  }
  assert.deepEqual(pyynnot,[url+'kuvat/tupa.webp',url+'kuvat/tupa.webp?puuttuu=1']);
  await p.evaluate(()=>tAskel(3));
  assert.equal(await p.isVisible('#hud'),true);
}

async function laitos(p) {
  const kuva=async nimi=>{
    if(process.env.KUVAT) await p.screenshot({path:path.join(process.env.KUVAT,selain+'-laitos-'+nimi+'.png')});
  };
  await kuva('alku');
  const alku=await p.evaluate(()=>{
    const {g}=karkuTila();
    return [g.boy.x,g.boy.z,g.boy.look];
  });
  assert.deepEqual(alku,[0,0,0]);
  const koukku=await p.evaluate(()=>{
    const {view}=karkuTila();
    const vapaa=view.cam.gap;
    window.tOhitus={back:2,pitch:.1};
    view.reset();tAskel();
    const lyhyt=view.cam.gap;
    delete window.tOhitus;
    view.reset();tAskel();
    return [vapaa,lyhyt,view.cam.gap];
  });
  assert.ok(koukku[0]>5&&Math.abs(koukku[1]-2)<.01&&koukku[0]===koukku[2],'Kamerakoukku '+koukku);
  await p.keyboard.down('Shift');
  await p.keyboard.down('s');
  await p.evaluate(()=>tAskel(160));
  await p.keyboard.up('s');
  await p.keyboard.up('Shift');
  await p.evaluate(()=>tAskel(20));
  await kuva('seina');
  const r=await p.evaluate(()=>{
    const {g,prefs,view}=karkuTila();
    const sala=()=>[Maa.blocks.length,Maa.builds.length,Maa.trees.length,Maa.props.length,Maa.lamps.length,
      view.counts().tiles,view.counts().sarjat.length,(window.tMallit||[]).length];
    const havaittu=[],ulkona=[];
    const tarkista=nimi=>{
      const [x,y,z]=view.cam.eye;
      if(!(Math.abs(x)<9.8&&Math.abs(z)<9.8&&y>0&&y<6))
        ulkona.push([nimi,g.boy.x,g.boy.z,...view.cam.eye]);
    };
    const peruutus=g.boy.z;
    tarkista('Shift+S');
    for(const d of [1,5]) {
      prefs.distance=d;
      for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
        Object.assign(g.boy,{x:9.3,z:9.3,look:a,yaw:a});
        view.reset();tAskel();
        tarkista('kulma '+d+' '+a);
      }
      havaittu.push(tKamera);
    }
    Object.assign(g.boy,{x:0,z:0,look:0,yaw:0});
    for(let i=0;i<300;i++) Karku.advance(g,Karku.step,{x:0,y:1,steer:0,pull:0,brake:0});
    tAskel();
    return {peruutus,havaittu,ulkona,maailma:sala(),piirto:tPiirto,seina:g.boy.z,debug:view.debug()};
  });
  assert.ok(r.peruutus>=-9.5&&r.peruutus< -9.4,'Peruutus '+r.peruutus);
  assert.deepEqual(r.havaittu,[1,5]);
  assert.deepEqual(r.maailma,[4,0,0,0,1,0,0,0]);
  assert.ok(r.seina>9.4&&r.seina<=9.5);
  assert.ok(r.piirto.malli>0);
  assert.deepEqual([r.piirto.taivas,r.piirto.ulkopinta,r.piirto.hiutaleet],[0,0,0]);
  assert.doesNotMatch(r.debug,/tree|grove|house|talokauk|car|bike|tuft|misc/);
  console.log('Laitos',r.piirto,'seinä',r.seina,'peruutus',r.peruutus,'kamera ulkona',r.ulkona);
  return r.ulkona;
}

async function kierros(b,html,q) {
  const pyynnot=[],virheet=[];
  const koe=(q.startsWith('?sarja=malli')&&!q.includes('puuttuu'))||q.startsWith('?kohtaus')||q.startsWith('?paikka');
  let ulkona=[];
  const p=await b.newPage({
    viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,
    storageState:{cookies:[],origins:[{origin:new URL(url).origin,localStorage:[{name:'karku:v1',value:tallenne}]}]}
  });
  p.setDefaultNavigationTimeout(90000);
  p.on('pageerror',e=>virheet.push(e.message));
  try {
    await p.addInitScript(mittarit);
    await p.route('**/*',r=>{
      const u=r.request().url();
      if(u===url+q||u===url) return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
      if(u===url+'kuvat/tupa.webp'||u===url+'kuvat/tupa.webp?puuttuu=1') {
        pyynnot.push(u);
        // Yhden pikselin koetiedosto. Toisella avauksella testataan puuttuvaa kuvaa.
        if(u.endsWith('?puuttuu=1')) return r.fulfill({status:404});
        return r.fulfill({headers:{'cache-control':'no-store'},body:Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64'),contentType:'image/webp'});
      }
      const nimi=['manifest.webmanifest','karku-180.png','karku-192.png','karku-512.png'].find(n=>u===url+n);
      if(nimi) return r.fulfill({path:path.resolve(__dirname,'..',nimi)});
      if(u!==new URL('/favicon.ico',url).href) virheet.push(u);
      return r.fulfill({status:404});
    });
    await p.goto(url+q);
    assert.deepEqual(virheet,[]);
    assert.equal(await p.isVisible('#problem'),false);
    assert.deepEqual(await p.evaluate(()=>{
      tAskel();tAskel();
      const {g,mode,prefs,view}=karkuTila();
      return [mode,prefs.distance,!!Maa.koe,g.aika,Maa.aika,view.aika];
    }),[koe?'play':'home',4,koe,...Array(3).fill(q.includes('tuleva')?'tuleva':'nyky')]);
    if(q==='?sarja=malli') {
      assert.deepEqual(await p.evaluate(()=>Maa.builds.map(b=>b.type)),['malli/lato','malli/sivu','malli/umpi','malli/auki','malli/kaanto','talo']);
      assert.ok(await p.evaluate(()=>tPiirto.taivas>0&&tPiirto.hiutaleet>0&&tMallit.some(q=>q.id==='malli/lato')));
    } else if(q.includes('&ajo=1')) {
      assert.deepEqual(await p.evaluate(()=>{
        const {g}=karkuTila();
        return [g.boy.on,g.zombies.length,...Maa.builds.map(b=>b.type)];
      }),[true,2,'malli/lato','talo']);
      await resurssit(p);
    } else if(q==='?kohtaus=tupa') await kohtaus(p,pyynnot);
    else if(q==='?paikka=laitos') ulkona=await laitos(p);
    else {
      assert.ok(!koe);
      assert.ok(await p.isVisible('#resumeSaved'));
      assert.ok(await p.evaluate(()=>Maa.builds.length===69&&!window.tMallit&&tPiirto.ulkopinta>0));
      await p.tap('#escape');
      await p.evaluate(()=>tAskel(3));
    }
    if(!q.startsWith('?paikka')) assert.equal(await p.evaluate(()=>window.tKamera),undefined);
    if(!q.startsWith('?kohtaus')) assert.deepEqual(pyynnot,[]);
    assert.ok(await p.evaluate(()=>{
      const gl=document.querySelector('#scene').getContext('webgl2');
      return !gl.isContextLost()&&gl.getError()===gl.NO_ERROR;
    }));
    await p.tap('#pause');
    await p.locator('#t-distance').evaluate(e=>{e.value=2;e.dispatchEvent(new Event('input',{bubbles:true}))});
    assert.equal(await p.evaluate(()=>karkuTila().prefs.distance),2);
    await p.tap('#actions button:nth-child(2)');
    await p.evaluate(()=>tAskel(2));
    const [arvo,kirjoitukset]=await p.evaluate(()=>[localStorage.getItem('karku:v1'),tKirjoitukset]);
    if(q) {
      assert.deepEqual(kirjoitukset,[]);
      assert.equal(arvo,tallenne);
    } else {
      assert.ok(kirjoitukset.length>=2);
      assert.equal(JSON.parse(arvo).prefs.distance,2);
      assert.equal(JSON.parse(arvo).saved,null);
    }
    if(q==='?paikka=laitos') {
      await p.tap('#pause');
      await Promise.all([p.waitForURL(url),p.tap('#actions button:nth-child(3)')]);
      assert.deepEqual(await p.evaluate(()=>{
        tAskel();
        return [karkuTila().mode,karkuTila().prefs.distance,localStorage.getItem('karku:v1'),!!Maa.koe,!!window.tMallit];
      }),['home',4,tallenne,false,false]);
    }
    assert.deepEqual(virheet,[]);
    console.log('Tallennus ok',q||'oletus','kirjoituksia',kirjoitukset.length);
    // L1:n kuoren koe käyttää neutraalia koukkua. Oma ajokomento ja oma tulos.
    if(l1) assert.equal(ulkona.length,0,'Kamera seinässä tai kuoren ulkopuolella');
    else if(ulkona.length) console.warn('L1: kamera poistui koetilasta. Toista valinnalla --l1.');
  } catch(e) {
    console.error(q,virheet);
    throw e;
  } finally {await p.close()}
}

module.exports={mittarit};
if(require.main===module) (async()=>{
  const html=kokoa();
  const b=await require('playwright')[selain].launch(selain==='webkit'?{}:{
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
  });
  console.log(selain,b.version());
  const osoitteet=l1?['?paikka=laitos']:['?sarja=malli','?sarja=malli&malli=lato&aika=tuleva&ajo=1&zombit=1','?kohtaus=tupa','?paikka=laitos',
    '?sarja=puuttuu','?sarja=malli&malli=puuttuu',''];
  let virheita=0;
  try {
    for(const q of osoitteet) try {await kierros(b,html,q)} catch(e) {console.error(e);virheita++}
    assert.equal(virheita,0,'Hylättyjä osoitteita');
    console.log(l1?'L1-kamerakoe läpi':'M1a-selainkoe läpi');
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
