'use strict';
// PELI=koonti.html SELAIN=chromium node karku/testit/m1b-selain.cjs
// Näytteenotto kaukaa on paikanvaihto koetta varten. Fyysinen tieajo on m1b-matka.cjs:ssä.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {mittarit}=require('./m1a-selain.cjs');
const selain=process.env.SELAIN||'chromium';
assert.ok(['chromium','webkit'].includes(selain));
const sivu=fs.readFileSync(process.env.PELI||path.join(__dirname,'../index.html'));
const juuri='http://127.0.0.1/P-iv-kartta/karku/';
const tallenne=JSON.stringify({v:1,prefs:{distance:4},level:1,sound:false,best:{1:135},saved:{level:1,hour:.27,time:57}});
const virheet=[];

async function kartta(p) {
  await p.keyboard.down('w');
  const siirtyma=await p.evaluate(()=>{
    const {bike}=karkuTila().g,{x,z}=bike;
    tAskel(65);
    return Math.hypot(x-bike.x,z-bike.z);
  });
  await p.keyboard.up('w');
  assert.ok(siirtyma>1,'Ohjaus '+siirtyma);
  await p.tap('#pause');
  const aika=await p.evaluate(()=>karkuTila().g.time);
  const kartta=p.locator('#map');
  assert.match(await kartta.getAttribute('aria-label'),/^Lähikartta\. Punainen nuoli/);
  const pieni=await kartta.evaluate(c=>c.toDataURL());
  const ryhma=p.getByRole('group',{name:'Kartan laajuus'});
  await ryhma.getByRole('button',{name:'Koetie'}).tap();
  const suuri=await kartta.getAttribute('aria-label');
  assert.match(suuri,/^Koetien kartta\. Punainen nuoli/);
  assert.notEqual(await kartta.evaluate(c=>c.toDataURL()),pieni);
  if(process.env.KUVAT) await p.screenshot({path:path.join(process.env.KUVAT,selain+'-kartta.png')});
  await ryhma.getByRole('button',{name:'Lähialue'}).tap();
  assert.equal(await kartta.evaluate(c=>c.toDataURL())===pieni,true,'Lähikartan palautus');
  await p.locator('#t-distance').evaluate(e=>{e.value=3;e.dispatchEvent(new Event('input',{bubbles:true}))});
  await p.evaluate(()=>tAskel(5));
  assert.equal(await p.evaluate(()=>karkuTila().g.time),aika);
  assert.equal(await p.evaluate(()=>karkuTila().prefs.distance),3);
  console.log('Kartta',suuri);
  await p.tap('#actions button:nth-child(2)');
  await p.evaluate(()=>tAskel(2));
  assert.equal(await p.evaluate(()=>karkuTila().mode),'play');
}

// Sama valaistus, sama pelikello. Vain katsojan paikka vaihtuu.
// Lue aina tämän piirron pikselit ennen kuin selain vapauttaa piirtoalustan.
function piste({km,aika}) {
  const {view,g}=karkuTila(),gl=document.querySelector('#scene').getContext('webgl2');
  const x=km*600,z=km*800,y=Maa.ground(x,z),yaw=.34;
  Object.assign(g,Karku.fresh('vapaa',2,'alku',{aika}),{time:84,hour:.2});
  Object.assign(g.boy,{x,z,y,yaw,look:yaw});
  Object.assign(g.bike,{x,z,y,yaw});
  for(let i=0;i<60;i++) Maa.iso.paivita(x,z);
  view.reset();
  view.draw(g,false,0);
  const ruutu=()=>{
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const rgba=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR) throw Error('WebGL '+km);
    const data=new Uint32Array(rgba.buffer);
    if(!data.some(v=>v!==data[0])) throw Error('Tyhjä kuva '+km);
    return data;
  };
  const data=ruutu(),q=view.counts(),{eye,view:v}=view.cam;
  const t=view.project(eye[0]+v[2]*8,eye[1]+v[5]*8,eye[2]+v[8]*8);
  const u=view.project(eye[0]+v[2]*8+.05*v[0],eye[1]+v[5]*8+.05*v[3],eye[2]+v[8]*8+.05*v[6]);
  const avain=aika+'-'+km,nyt=[x,y,z,...eye,...v,t.x,t.y,t.d,u.x];
  const arkisto=window.tPaluu??=new Map(),vanha=arkisto.get(avain);
  let ero=null;
  if(vanha) {
    if(JSON.stringify(vanha.nyt)!==JSON.stringify(nyt)) throw Error('Kamera muuttui '+avain);
    ero=0;
    for(let i=0;i<data.length;i++) if(data[i]!==vanha.data[i]) ero++;
  } else arkisto.set(avain,{nyt,data});
  return {aika:view.aika,km,q,gl:tResurssit(),ero,keskivirhe:Math.hypot(t.x-.5,t.y-.5),siirtyma:u.x-t.x,
    kelpaa:nyt.every(Number.isFinite)&&Math.abs(t.d-8)<1e-7};
}

async function koe(b,aika) {
  const p=await b.newPage({viewport:{width:667,height:320},deviceScaleFactor:1,isMobile:true,hasTouch:true,
    storageState:{cookies:[],origins:[{origin:new URL(juuri).origin,localStorage:[{name:'karku:v1',value:tallenne}]}]}});
  p.setDefaultNavigationTimeout(90000);
  p.on('pageerror',e=>virheet.push(e.message));
  await p.addInitScript(mittarit);
  const osoite=juuri+'?maailma=iso'+(aika==='tuleva'?'&aika=tuleva':'');
  await p.route('**/*',r=>{
    const u=r.request().url();
    if(u===osoite||u===juuri) return r.fulfill({body:sivu,contentType:'text/html; charset=utf-8'});
    const nimi=['manifest.webmanifest','karku-180.png','karku-192.png','karku-512.png'].find(n=>u===juuri+n);
    if(nimi) return r.fulfill({path:path.resolve(__dirname,'..',nimi)});
    if(u!==new URL('/favicon.ico',juuri).href) virheet.push(u);
    return r.fulfill({status:404});
  });
  try {
    await p.goto(osoite);
    assert.deepEqual(virheet,[]);
    assert.equal(await p.isVisible('#problem'),false);
    assert.deepEqual(await p.evaluate(()=>{
      tAskel();tAskel();
      const {mode,g,prefs}=karkuTila();
      return [!!Maa.iso,mode,g.aika,g.mode,g.boy.on,prefs.distance];
    }),[true,'play',aika,'vapaa',true,4]);
    await kartta(p);
    const pisteet=[10,100,250,500,700,1000];
    const sarja=aika==='nyky'?[...pisteet,...pisteet,10]:[...pisteet,10];
    for(const km of sarja) {
      const r=await p.evaluate(piste,{km,aika}),q=r.q;
      console.log(aika,km,'paloja',q.palat,'laatat',q.tiles,'varalla',q.varalla,'nauhat',q.nauhat,
        'ruoho',q.heina,'GL',r.gl.join('/'),'pikseliero',r.ero);
      assert.ok(r.kelpaa&&r.keskivirhe<1e-7&&r.siirtyma>0);
      assert.equal(r.aika,aika);
      assert.deepEqual([q.ox,q.oz],[600,800].map(k=>256*Math.floor(km*k/256)));
      assert.equal(q.palat,49);
      assert.ok(q.varalla<=192&&q.heina<=9000&&q.tiles>0);
      if(km>=100) assert.equal(q.nauhat,0);
      if(process.env.KUVAT&&(km===10||km===1000))
        await p.screenshot({path:path.join(process.env.KUVAT,[selain,aika,km,r.ero===null?'meno':'paluu'].join('-')+'.png')});
      if(r.ero!==null&&r.ero!==0) virheet.push(aika+' '+km+' km pikseliero '+r.ero);
    }
    assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('karku:v1'),tKirjoitukset]),[tallenne,[]]);
    await p.tap('#pause');
    await Promise.all([p.waitForURL(juuri),p.tap('#actions button:nth-child(3)')]);
    assert.deepEqual(await p.evaluate(()=>[!!Maa.iso,karkuTila().mode,localStorage.getItem('karku:v1')]),[false,'home',tallenne]);
    console.log(aika,'tallennus ja valikko läpi');
  } finally {await p.close()}
}

(async()=>{
  const b=await require('playwright')[selain].launch(selain==='webkit'?{}:{
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
  });
  console.log(selain,b.version());
  try {
    for(const aika of ['nyky','tuleva']) await koe(b,aika);
    assert.deepEqual(virheet,[]);
    console.log('M1b-selainkoe läpi');
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
