'use strict';
// node karku/testit/koekentta.cjs          ennen + nyky + tuleva, kuorma ja tallennus
// --kuorma tai --muisti                    vain kuormamittaus tai tallennuksen koe
// SELAIN=webkit node karku/testit/koekentta.cjs --kierros     pako ja lento pysty- ja vaakaruudulla
// PELI ja VERTAA voivat osoittaa valmiisiin HTML-tiedostoihin. KUVAT on tuloskansio.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const pw = require('playwright');

const root = path.resolve(__dirname, '../..');
const out = process.env.KUVAT || fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'karku-'));
fs.mkdirSync(out, {recursive:true});
console.log('Kuvat', out);
if (!process.env.PELI) {
  process.env.PELI = path.join(out, 'koe.html');
  execFileSync('python3', [path.join(root, 'karku/kokoa.py'), process.env.PELI]);
}
const peli = fs.readFileSync(process.env.PELI);
const {Maa, maailma, pilot} = require('./lataa.cjs');
const nyky = 'http://127.0.0.1/P-iv-kartta/karku/';
const koe = '?aika=tuleva&hahmo=toka';
const koot = [[390,844],[844,390]];
const selain = process.env.SELAIN || 'chromium';
const osa = process.argv[2] || '';
assert.ok(['','--kierros','--kuorma','--muisti'].includes(osa), 'Tuntematon valinta '+osa);
const virheet = [];
function tarkista(ok, teksti) {
  if (!ok) {
    console.error('VIRHE', teksti);
    virheet.push(teksti);
  }
}

// Vertailukohta on ajalta ennen ensimmäistäkään koekenttähaaraa. Ei seuraa liikkuvaa mainia.
function vertailu() {
  const ref = process.env.VERTAA || '72e5d2cfb3016c0506f17be4e5ca75cc48f0b5c0';
  if (fs.existsSync(ref)) return fs.readFileSync(ref);
  return execFileSync('git', ['-C',root,'show',ref+':karku/index.html']);
}

function paikat(ennen) {
  const koodi = ennen.toString().match(/<script>([\s\S]*?)<\/script>/)[1];
  const alku = maailma(() => koodi);
  // Lukitaan koko ruudukko ja tieviivat, ei pelkkiä näytteitä. Raunion korkeus saa muuttua.
  const tiiviste = data => createHash('sha256').update(data).digest('hex');
  function kartta(m) {
    const tiedot = {
      tiet:m.roads.map(tie=>tie.line.map(({r,...p})=>[r.id,p])), joki:m.river, kiinteat:[m.bridge,m.tunnel,m.start,m.goal,m.station,m.town],
      talot:m.builds, pohjat:m.blocks.map(({type,x,y,z,a,hw,hd,r}) => [type,x,y,z,a,hw,hd,r]),
      puut:m.trees.map(({x,z}) => [x,z]), kaiteet:m.rails, rampit:m.ramps
    };
    const summa = {};
    for (const [k,v] of Object.entries(tiedot)) summa[k] = tiiviste(JSON.stringify(v));
    for (const [k,v] of Object.entries(m.maps)) summa[k] = ArrayBuffer.isView(v) ?
      tiiviste(Buffer.from(v.buffer,v.byteOffset,v.byteLength)) : v;
    return summa;
  }
  const pohja = kartta(alku);
  const katot = m => m.blocks.filter(b=>b.type).map(b=>b.h);
  for (const aika of ['nyky','tuleva','nyky']) {
    Maa.vaihda(aika);
    const nyt = kartta(Maa);
    for (const k in pohja) assert.equal(nyt[k], pohja[k], aika+' siirsi kohdetta '+k);
    if (aika === 'nyky') assert.equal(JSON.stringify(katot(Maa)), JSON.stringify(katot(alku)), 'Katot eivät palanneet');
    for (const b of Maa.blocks.filter(b=>b.type)) {
      const h = Maa.korkeudet?.[b.type] ?? alku.sizes[b.type][2];
      assert.ok(h > 0 && b.h === h, aika+' törmäyskorkeus '+b.type);
    }
  }
  console.log('ok  molemmat ajat ja paluu, tiet',Maa.roads.length,'rakennukset',Maa.builds.length,'ruutuja',Maa.maps.H.length);
}

// Vain pelin tick-kello pysäytetään. Kuvissa kaikki WebGL-kutsut suoritetaan.
// Kuormaa mitattaessa lasketaan myös varjot ja instanssit, väliruudut voi jättää piirtämättä.
function mittari() {
  const raf = requestAnimationFrame.bind(window);
  let tick, aika = 1, piirra = true, kutsut = 0, kolmiot = 0;
  window.requestAnimationFrame = f => f.name === 'tick' ? (tick = f, 1) : raf(f);
  const proto = WebGL2RenderingContext.prototype;
  for (const nimi of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
    const piirto = proto[nimi];
    proto[nimi] = function(...v) {
      const n = v[nimi.startsWith('drawE') ? 1 : 2];
      const kpl = nimi.endsWith('Instanced') ? v.at(-1) : 1;
      if (v[0] !== this.TRIANGLES && v[0] !== this.TRIANGLE_STRIP) throw Error('Tuntematon piirto '+nimi);
      kolmiot += kpl * (v[0] === this.TRIANGLES ? Math.floor(n/3) : Math.max(0,n-2));
      kutsut++;
      if (piirra) return piirto.apply(this,v);
    };
  }
  window.askeleet = (n,kuva=false) => {
    piirra = kuva;
    for (let i=0;i<n;i++) {
      kutsut = kolmiot = 0;
      tick(aika += 1000/60);
    }
    piirra = true;
    return [kutsut,kolmiot];
  };
}

async function sivu(b, tiedosto, [width,height], tallenne) {
  const storageState = tallenne && {cookies:[],origins:[{origin:new URL(nyky).origin,
    localStorage:[{name:'karku:v1',value:tallenne}]}]};
  const p = await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,storageState});
  // Ohjelmistopiirto voi joutua jonoon. Tämä ei ole käynnistysnopeuden mittaus.
  p.setDefaultTimeout(120000);
  await p.route('**/*', r => r.request().url().split('?')[0] === nyky ?
    r.fulfill({body:tiedosto,contentType:'text/html; charset=utf-8'}) : r.fulfill({status:404}));
  p.on('pageerror', e => tarkista(false,e.message));
  p.on('console', m => {
    if (m.type()==='error' && !/favicon|404/.test(m.text())) tarkista(false,m.text());
    if (/Laaksoa ei voitu piirtää/.test(m.text())) tarkista(false,m.text());
  });
  await p.addInitScript(mittari);
  return p;
}

async function valinta(p,aika,hahmo,tila) {
  const tilaNyt = await p.evaluate(() => {
    const {g,mode,view} = karkuTila();
    return [mode,g.aika,Maa.aika,view.aika,g.boy.kortti.tunnus];
  });
  assert.deepEqual(tilaNyt,[tila,aika,aika,aika,hahmo]);
}

async function avaa(p,query='',uudelleen=false) {
  if (uudelleen) await p.reload();
  else await p.goto(nyky+query);
  assert.equal(await p.isVisible('#problem'),false,'WebGL 2 puuttuu tai pelin piirto epäonnistui');
  assert.equal(await p.isVisible('#escape'),true);
  assert.ok(await p.evaluate(() => {
    const gl = document.querySelector('#scene').getContext('webgl2');
    return gl && !gl.isContextLost() && askeleet(3)[0]>0;
  }), 'WebGL 2 ei piirtänyt peliä');
}

async function napauta(p,id) {
  await p.tap(id);
  await p.evaluate(()=>askeleet(2));
}

const kuva = (p,nimi) => p.screenshot({path:path.join(out,nimi+'.png'),animations:'disabled'});

async function sailyvyys(b) {
  const tiedot = {v:1,prefs:{steer:2,camera:4,follow:5,distance:2,flySteer:1,flyFollow:4,flyTilt:5},
    level:2,sound:false,best:{1:141.8,2:127.9},saved:{level:1,hour:.27,time:57.5}};
  const raakadata = JSON.stringify(tiedot);
  const p = await sivu(b,peli,koot[0],raakadata);
  async function tarkistaMuisti() {
    assert.equal(await p.evaluate(()=>localStorage.getItem('karku:v1')),raakadata,'Tallenne muuttui');
  }
  async function tarkistaLataus() {
    await tarkistaMuisti();
    assert.deepEqual(await p.evaluate(()=>{const {prefs,store}=karkuTila();return {v:1,prefs,...store}}),tiedot);
    assert.ok(await p.isVisible('#resumeSaved'));
    assert.match(await p.textContent('#escapeInfo'),/Paras aika/);
  }
  await avaa(p);
  await valinta(p,'nyky','eka','home');
  await tarkistaLataus();
  const valikko = () => p.locator('#home button:visible').allTextContents();
  const napit = await valikko();
  await avaa(p,koe);
  await valinta(p,'tuleva','toka','home');
  assert.deepEqual(await valikko(),napit,'Kokeilu muutti valikkoa');
  await tarkistaLataus();
  await napauta(p,'#resumeSaved');
  await valinta(p,'tuleva','toka','play');
  assert.deepEqual(await p.evaluate(()=>{const {g}=karkuTila();return [g.phase,g.level,g.saved,g.time>=57.5]}),['sola',1,true,true]);
  await napauta(p,'#pause');
  await napauta(p,'#actions button:last-child');
  await napauta(p,'#crowd [data-n="3"]');
  await napauta(p,'#tools .sound');
  await napauta(p,'#escape');
  await valinta(p,'tuleva','toka','play');
  assert.deepEqual(await p.evaluate(()=>{const {g,store}=karkuTila();return [g.level,store.sound,store.saved]}),[3,true,null]);
  await tarkistaMuisti();
  await avaa(p,koe,true);
  await tarkistaLataus();
  await valinta(p,'tuleva','toka','home');
  await avaa(p);
  await valinta(p,'nyky','eka','home');
  await tarkistaLataus();
  await napauta(p,'#resumeSaved');
  await valinta(p,'nyky','eka','play');
  assert.equal(await p.textContent('#goal'),'Sola');
  await tarkistaMuisti();
  await avaa(p,'?aika=outo&hahmo=outo');
  await valinta(p,'nyky','eka','home');
  await tarkistaMuisti();
  console.log('ok  valikko, kokeilu, lataus, muisti ja jatko sillalta');
  // Ydin lukee jo lähtöversiossa parametrit erikseen. Kerro mitä yksittäinen parametri avaa.
  for (const q of ['?aika=tuleva','?hahmo=toka']) {
    await avaa(p,q);
    const pari = await p.evaluate(()=>{const {g}=karkuTila();return [g.aika,g.boy.kortti.tunnus]});
    console.log('Yksi parametri',q,...pari);
    await tarkistaMuisti();
  }
  await p.close();
}

// Samat kuusi raskasta kohtaa kuin työkalussa kuvaa.cjs ja lisäksi Rantatie.
const kohdat = [[0,560],[0,760],[0,975],[0,1500],[2,330],[3,250],[1,380]];
// Pelto, kylä, silta, metsäpolku, hämärä ja yö.
const otokset = [[0,560,0],[0,975,.06],[0,1240,.06],[3,250,.06],[0,975,.5],[0,975,1]];

function sijoita([tie,s,valo=.06,kamera=3]) {
  const {g,view,prefs} = karkuTila();
  const q = Maa.lineY(Maa.roads[tie].line,s);
  const paikka = {x:q.x,z:q.z,y:Maa.ground(q.x,q.z),yaw:Math.atan2(q.dx,q.dz)};
  Object.assign(g.bike,paikka,{v:0,set:0,vx:0,vz:0});
  Object.assign(g.boy,paikka,{look:paikka.yaw});
  prefs.distance = kamera;
  view.reset();
  for (let i=0;i<32;i++) {
    g.time = 420*valo;
    g.hour = valo;
    g.boy.hp = 1;
    askeleet(1,kamera!==5 && i>=30);
  }
  return [g.boy.x,g.boy.y,g.boy.z,...view.cam.eye,...view.cam.view];
}

async function kuorma(p,nimi) {
  for (const [tie,s] of kohdat) {
    await p.evaluate(sijoita,[tie,s,.06,5]);
    const [kutsut,kolmiot] = await p.evaluate(()=>{
      const {g} = karkuTila(), p = g.boy;
      g.zombies = g.zombies.filter(z=>z.alive);
      const lauma = g.zombies.slice(0,34);
      if (lauma.length!==34 || !p.on) throw Error('Kuorman asetelma ei vastaa ohjetta');
      lauma.forEach((q,i)=>{
        const a=p.look+((i*2.399)%2.2-1.1), d=4+i*.8;
        q.x=p.x+Math.sin(a)*d;
        q.z=p.z+Math.cos(a)*d;
        q.y=Maa.ground(q.x,q.z,900);
        Object.assign(q,{limp:null,state:'chase',wake:99,seen:9,pace:.02});
      });
      let kutsut=0, kolmiot=0;
      for(let i=0;i<30;i++) {
        p.hp=1;
        const [k,t] = askeleet(1);
        if (i>=10) {
          if (!k || !t || !p.on) throw Error('Peli ei piirtänyt kuormaruutua');
          kutsut=Math.max(kutsut,k);
          kolmiot=Math.max(kolmiot,t);
        }
      }
      return [kutsut,kolmiot];
    });
    const rivi = [nimi,'tie:'+tie+':'+s,kutsut,'kutsua',kolmiot,'kolmiota'].join(' ');
    console.log(rivi);
    tarkista(kutsut<=310 && kolmiot<=(tie===3 ? 580000 : 560000),rivi);
  }
}

async function vapaaAjo(b,tiedosto,query) {
  const p = await sivu(b,tiedosto,koot[1]);
  await avaa(p,query);
  await napauta(p,'#free');
  await valinta(p,query?'tuleva':'nyky',query?'toka':'eka','play');
  return p;
}

// Aina puhdas aloitus. Myös kuvauksen jälkeen meneillään ollut animaatio vaikuttaisi laskureihin.
async function mittaukset(b) {
  for (const [nimi,query] of [['nyky',''],['tuleva',koe]]) {
    console.log('Kuorma',nimi);
    const p = await vapaaAjo(b,peli,query);
    await kuorma(p,nimi);
    await p.close();
  }
}

async function maisemat(b,tiedosto,nimi,query) {
  console.log('Kuvaus',nimi);
  const p = await vapaaAjo(b,tiedosto,query);
  const kuvat=[];
  await p.evaluate(()=>{karkuTila().g.zombies=[]});
  // Vertailu koskee maisemaa. Pyörän ja liitimen nappi siirtyivät Emilin pyynnöstä 30.12.2026, joten ne piilotetaan molemmista versioista.
  await p.addStyleTag({content:'#deed,#sail{visibility:hidden!important}'});
  for (const piste of otokset) {
    const paikka = await p.evaluate(sijoita,piste);
    const id = nimi+'-'+piste.join('-');
    const png = await kuva(p,id);
    kuvat.push({paikka,png});
  }
  await p.close();
  return kuvat;
}

async function vertaa(b,ennen,nyt,tuleva) {
  const p=await b.newPage();
  let vaihtui=0;
  for (let i=0;i<otokset.length;i++) {
    const kohta = otokset[i].join('/');
    const kuvat = [ennen[i],nyt[i],tuleva[i]];
    for (const {paikka} of kuvat) assert.deepEqual(paikka,ennen[i].paikka,'Paikka tai kamera muuttui '+kohta);
    const [nykyero,aikaero,maisemaero] = await p.evaluate(async data=>{
      const pikselit=await Promise.all(data.map(async png=>{
        const img=new Image();
        img.src='data:image/png;base64,'+png;
        await img.decode();
        const c=document.createElement('canvas');
        c.width=img.width;
        c.height=img.height;
        const ctx=c.getContext('2d');
        ctx.drawImage(img,0,0);
        return new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer);
      }));
      const [a,b,c]=pikselit;
      let ennen=0,tuleva=0,maisema=0;
      // Kuljettaja jää kuvan alapuoliskoon. Vaatteiden eri väri ei saa riittää maiseman eroksi.
      for (let i=0;i<a.length;i++) {
        if (a[i]!==b[i]) ennen++;
        if (b[i]!==c[i]) { tuleva++; if (i<a.length/2) maisema++ }
      }
      return [ennen,tuleva,maisema];
    },kuvat.map(k=>k.png.toString('base64')));
    console.log(kohta,'muuttuneita pikseleitä, nykyajan vertailu',nykyero,'aikojen ero',aikaero);
    tarkista(nykyero===0,'Nykykuva muuttui '+kohta+' '+nykyero+' pikseliä');
    vaihtui += maisemaero;
  }
  tarkista(vaihtui>0,'Kokeiluosoitteen maisema ei vaihtunut');
  await p.close();
}

// Pelin oman valikon napautukset ja automaattiohjaus. Ei siirtoja sillalle, maaliin tai ilmassa.
// Pitkän ajon välissä päivitetään aina fysiikka ja käyttöliittymä, piirtolistat vain kerran sekunnissa.
async function kierros(b,koko) {
  const nimi = selain+'-'+koko.join('x');
  const p = await sivu(b,peli,koko);
  await avaa(p);
  await napauta(p,'#escape');
  await valinta(p,'nyky','eka','play');
  assert.equal(await p.isVisible('#sail'),false);
  assert.equal(await p.textContent('#goal'),'Silta');
  const tulos = await p.evaluate(kuljettaja => {
    // Sama apukuski kuin peli.cjs:ssä. Sen käyttämät nimet sidotaan sivun maailmaan.
    const ohjaa = new Function('Maa', 'const {clamp,wrap}=Maa,{abs,max,min,sqrt,atan2,hypot,round}=Math;return ('+kuljettaja+')')(Maa);
    const {g,view,store} = karkuTila();
    const askel=Karku.advance, kuva=view.draw;
    let silta=null;
    try {
      Karku.advance=(g,h)=>askel(g,h,ohjaa(g,Maa.main,1,22));
      for (let i=0;i<60*290 && karkuTila().mode==='play';i++) {
        view.draw=i%60===0 ? kuva : ()=>{};
        askeleet(1);
        if (!silta && store.saved) silta={...store.saved};
        if (!g.boy.on) throw Error('Automaattikuski kaatui '+g.boy.fall?.why);
      }
    } finally {
      view.draw=kuva;
      Karku.advance=askel;
    }
    return {silta,aika:g.time,maali:g.over?.why,muisti:JSON.parse(localStorage.getItem('karku:v1'))};
  },pilot.toString());
  assert.equal(tulos.maali,'sola');
  assert.equal(await p.textContent('#heading'),'Solan yli!');
  assert.ok(tulos.silta?.time>0 && tulos.silta.time<tulos.aika);
  assert.equal(tulos.muisti.saved,null);
  assert.ok(tulos.muisti.best[2]>0);
  console.log(nimi,'silta',tulos.silta.time.toFixed(1),'s, maali',tulos.aika.toFixed(1),'s');
  await avaa(p,'',true);
  assert.match(await p.textContent('#escapeInfo'),/Paras aika/);
  await napauta(p,'#free');
  // Liidin aukeaa vasta 150:ssä. Avoin niitty, sama kuin selain.cjs:n lentotestissä.
  await p.evaluate(()=>{const {g}=karkuTila(),b=g.bike;Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264),yaw:4.42,v:43,set:43});Object.assign(g.boy,{x:b.x,y:b.y,z:b.z});askeleet(1)});
  await napauta(p,'#sail');
  await p.evaluate(()=>{askeleet(98);askeleet(2,true)});
  assert.equal(await p.getAttribute('#sail','aria-pressed'),'true');
  assert.match(await p.textContent('#goal'),/^Korkeus \d+ m$/);
  await kuva(p,nimi+'-lento');
  const lento = await p.evaluate(()=>{
    const {g}=karkuTila(), b=g.bike, askel=Karku.advance;
    const alku=b.y-Maa.ground(b.x,b.z);
    let i=0;
    try {
      Karku.advance=(g,h,c)=>askel(g,h,{...c,set:150/3.6,pull:-.32,brake:i<2 ? 1 : 0});
      for (;i<600 && b.wing;i++) askeleet(1);
    } finally { Karku.advance=askel }
    askeleet(30);
    askeleet(2,true);
    return {alku,lasku:b.landed?.time,kyydissa:g.boy.on,siipi:!!b.wing};
  });
  assert.ok(lento.alku>2 && lento.lasku>0 && lento.kyydissa && !lento.siipi, JSON.stringify(lento));
  assert.equal(await p.textContent('#goal'),'Vapaa ajo');
  assert.equal(await p.getAttribute('#sail','aria-pressed'),'false');
  await kuva(p,nimi+'-lasku');
  console.log(nimi,'lento',lento.alku.toFixed(1),'m, lasku',lento.lasku.toFixed(1),'s');
  await p.close();
}

(async()=>{
  assert.ok(['chromium','webkit'].includes(selain));
  const b = await pw[selain].launch(selain==='webkit' ? {} : {
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
  });
  console.log(selain,b.version());
  try {
    if (osa==='--kierros') {
      for (const koko of koot) await kierros(b,koko);
    } else if (osa==='--kuorma') {
      await mittaukset(b);
    } else if (osa==='--muisti') {
      await sailyvyys(b);
    } else {
      const alku = vertailu();
      paikat(alku);
      await mittaukset(b);
      const ennen = await maisemat(b,alku,'ennen','');
      const nyt = await maisemat(b,peli,'nyky','');
      const tuleva = await maisemat(b,peli,'tuleva',koe);
      await vertaa(b,ennen,nyt,tuleva);
      await sailyvyys(b);
    }
    assert.equal(virheet.length,0,virheet.join('\n'));
    console.log('Koekenttä läpi');
  } finally { await b.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
