'use strict';
/* Pelaajan näkökulma: oikeat kosketukset samalla sivulla. OSA=ajo | lento | lento2 | kisa | kisa2 | saadot | tietokone | kuorma ajaa yhden osan.
   Osat ajo ja lento ovat Karkun omat ohjaintestit (commit d4c9bcf) tämän pelin nappien nimillä. */
const {selain,open,wait,assert}=require('./sivu.cjs');
const parts={
  async ajo(b){
    const t=await open(b,844,390),{page,touch,go,state,put}=t,R=[680,250],L=[150,280];
    await t.layout('koti');
    await page.tap('#practice');await go(80);assert.equal(await state('s.mode'),'play');assert.equal(await state('k.kuskit.length'),1);await put(0,1392,0);await go(2);await t.layout('peli');
    // Pelkkä ote ei muuta mitään. Liuku ylös asettaa nopeuden, ja lukema näkyy peukalon vieressä.
    const aim=async()=>Math.round(await state('b.set*3.6')),gauge=()=>page.textContent('#gas b');
    await touch.press(1,...R);await go(5);assert.equal(await aim(),0);assert.equal(await page.isVisible('#gas'),true);
    await touch.slide(1,R[0],R[1]-60,300);await go(2);const g0=await aim();assert.ok(g0>=30&&g0<=50&&g0%5===0,'liuku ylös '+g0);assert.equal(await gauge(),String(g0));assert.equal(await page.textContent('#aim'),'→ '+g0);
    // Samalla otteella ei pääse yli sadan, ja suunnanvaihto vaikuttaa heti.
    await touch.slide(1,R[0],R[1]-215,400);await go(2);assert.equal(await aim(),100);await touch.slide(1,R[0],R[1]-195,150);await go(1);const g1=await aim();assert.ok(g1<100&&g1>=75,'takaisin alas '+g1);await touch.slide(1,R[0],R[1]-215,150);await go(1);assert.equal(await aim(),100);
    // Peukalo irti: asetettu nopeus pysyy ja vauhti asettuu siihen.
    await touch.lift(1);await put(0,1392,20);await go(140);assert.equal(await aim(),100);assert.ok(Math.abs(await state('b.v')*3.6-100)<4,'vauhti '+await state('b.v')*3.6);assert.equal(await page.isVisible('#gas'),false);
    // Uusi ote sadasta: 100–180. Yksi liuku alas vie mistä vain nollaan.
    await put(0,1392,27);await go(45);await touch.press(1,...R);await go(1);assert.equal(await aim(),100);await touch.slide(1,R[0],R[1]-74,300);await go(1);const g2=await aim();assert.ok(g2>=130&&g2<=150,'toinen liuku '+g2);await touch.slide(1,R[0],R[1]-200,400);await go(1);assert.equal(await aim(),180);await t.shot('saato');await touch.lift(1);
    await put(0,1392,27);await touch.press(1,680,120);await touch.slide(1,680,196,400);await go(1);const g3=await aim();assert.ok(g3>=70&&g3<=95,'puoli liukua alas '+g3);await touch.slide(1,680,262,400);await go(1);assert.equal(await aim(),0);assert.equal(await state('s.controls.brake'),0);await touch.lift(1);
    // Sivulle vetäminen ei käännä kameraa eikä muuta nopeutta. Kaarteessa vastakkain se irrottaa perän, suorassa se ei tee mitään.
    const sladi=async(lx,rx)=>{await put(0,1392,18);await page.evaluate(()=>{const b=ajoTila().g.bike;b.set=18;b.drift=b.steer=b.sladi=0});await touch.press(1,...R);if(lx){await touch.press(0,...L);await touch.slide(0,L[0]+lx,L[1],80)}await touch.slide(1,R[0]+rx,R[1]+14,120);await go(50);const m=[await state('b.drift'),await state('s.controls.slide'),await state('b.set*3.6'),await state('s.controls.look')];if(lx*rx<0)await t.shot(lx>0?'sladi-oikealle':'sladi-vasemmalle');await touch.lift(1);if(lx)await touch.lift(0);await go(40);return m};
    {const oik=await sladi(60,-110),vas=await sladi(-60,110),sama=await sladi(60,110),suora=await sladi(0,110);
      assert.ok(oik[0]>.5&&vas[0]<-.5,'ei sladia '+[oik[0],vas[0]]);assert.ok(Math.abs(sama[0])<.27&&Math.abs(suora[0])<.1,'sladi väärässä kohdassa '+[sama[0],suora[0]]);for(const m of [oik,vas,sama,suora]){assert.ok(Math.abs(m[1])>.9);assert.ok(Math.abs(m[2]-65)<1,'nopeus muuttui '+m[2]);assert.equal(m[3],0)}}
    // Nopea veto alas jarruttaa, irrotus jättää nopeuden nollaan. Jarrusta ylös jatketaan sen hetken vauhdista.
    await put(0,1392,25);await touch.press(1,680,130);await touch.slide(1,680,240,50,4);await go(2);assert.equal(await state('s.controls.brake'),1);const v1=await state('b.v');await go(30);const v2=await state('b.v');assert.ok(v2<v1-4,'jarru');assert.ok(await page.evaluate(()=>document.querySelector('#gas').classList.contains('stop')));
    await touch.slide(1,680,214,160);await go(1);const g4=await aim();assert.ok(Math.abs(g4-v2*3.6)<14,'jarrusta jatko '+g4+' / '+v2*3.6);assert.equal(await state('s.controls.brake'),0);
    await touch.slide(1,680,330,50,4);await go(1);await touch.lift(1);await go(2);assert.equal(await aim(),0);assert.equal(await state('s.controls.brake'),0);
    // Pellolla lukema kertoo, mihin vauhti oikeasti asettuu.
    await page.evaluate(()=>{const b=ajoTila().g.bike;b.set=50});await put(0,300,20,14);await go(40);const field=Number((await page.textContent('#aim')).slice(2));assert.ok(field>=95&&field<=125,'pelto '+field);
    // Vasen peukalo ohjaa molempiin suuntiin, ja keula nousee vetämällä.
    await touch.press(0,...L);await touch.slide(0,L[0]+45,L[1],100);const y0=await state('b.yaw');await go(25);assert.ok(await state('b.yaw')>y0+.05,'oikealle');
    await touch.slide(0,L[0]-60,L[1],100);const y1=await state('b.yaw');await go(40);assert.ok(await state('b.yaw')<y1-.05,'vasemmalle');
    await touch.lift(0);await put(0,1500,14);await page.evaluate(()=>{ajoTila().g.bike.set=20});await touch.press(0,...L);await touch.slide(0,L[0],L[1]+80,120);await go(35);assert.ok(await state('b.wheelie')>.3,'keula');
    await touch.lift(0);
    // Herkkyys vaikuttaa ohjaukseen.
    const turn=async n=>{await page.evaluate(k=>{ajoTila().prefs.steer=k},n);await put(0,1392,16);await touch.press(0,...L);await touch.slide(0,L[0]+26,L[1],80);await go(1);const q=await state('s.controls.steer');await touch.lift(0);return q};
    assert.ok(await turn(5)>await turn(1)+.2,'ohjausherkkyys');
    await t.close();
  },
  async lento(b,KOOT=[[844,390]]){
    // Riippuliidin oikeilla kosketuksilla: vaaka ja pysty. Niitty 208, -264 on avoin 480 metriä.
    for(const [w,h] of KOOT){
      const t=await open(b,w,h),{page,touch,go,state}=t,R=[w*.72,h*.62],L=[w*.2,h*.7],label=w+'×'+h;
      const place=(up,v)=>page.evaluate(([up,v])=>{const s=ajoTila(),b=s.g.bike;Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264)+up,v,yaw:4.42});if(b.wing)b.wing.q=Ajo.frame(4.42,0,0),b.wing.way=[Math.sin(4.42),0,Math.cos(4.42)];else b.set=0;Object.assign(s.g.boy,{x:b.x,y:b.y,z:b.z})},[up,v]);
      const paikka=id=>page.evaluate(id=>{const r=document.querySelector(id).getBoundingClientRect();return [r.x,r.y,r.width,r.height]},id);
      const mid=()=>page.evaluate(()=>{const r=document.querySelector('#sail').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}),aim=async()=>Math.round(await state('b.set*3.6')),up=()=>page.evaluate(()=>ajoTila().view.cam.view[4]);
      await page.tap('#race0');await go(230);await place(0,45);await go(1);assert.equal(await page.isVisible('#sail'),false,'liidin kisassa');await page.tap('#pause');await go(1);await page.click('#actions button:last-child');await go(1);
      await page.tap('#practice');await go(80);await place(0,0);await go(40);assert.equal(await page.isVisible('#sail'),false,'liidin näkyy hiljaa');await place(0,38);await go(1);assert.equal(await page.isVisible('#sail'),false,'liidin 137 km/h');await place(0,43);await go(1);assert.equal(await page.isVisible('#sail'),true);assert.equal(await page.isVisible('#palaa'),false,'kaksi nappia');const D=await paikka('#sail');await t.layout(label+' vapaa ajo');
      // Kuvanappi on oikeassa reunassa keskellä, samassa kohdassa kuin Karkussa.
      assert.ok(D[0]+D[2]>w-40&&D[1]>h*.3&&D[1]+D[3]<h*.72,'napin paikka '+D);
      // Liuku napin päältä on tavallinen kaasu eikä avaa liidintä. Napautus avaa.
      const S=await mid();await touch.press(1,...S);await touch.slide(1,S[0],S[1]-70,300);await go(2);assert.ok(await aim()>=30,'kaasu napin päältä '+await aim());await touch.lift(1);await go(2);assert.equal(await state('!!b.wing'),false);
      await place(0,43);await go(1);await touch.press(1,...S);await wait(40);await touch.lift(1);await go(2);assert.equal(await state('!!b.wing'),true,'napautus ei avannut');assert.equal(await page.getAttribute('#sail','aria-pressed'),'true');
      await go(100);const top=await state('b.y-Maa.ground(b.x,b.z)');assert.ok(top>2,'ei noussut '+top);assert.match(await page.textContent('#left'),/^↑ \d+ m$/);await t.layout(label+' lento');await t.shot(label+'-lento');
      // Vasen peukalo alas nostaa nokan, ylös laskee. Irrotus palauttaa vaakaan.
      await place(35,42);await touch.press(0,...L);await touch.slide(0,L[0],L[1]+42,120);await go(45);assert.ok(await state('b.pitch')>.2,'nokka '+await state('b.pitch'));assert.ok(await page.evaluate(()=>Math.asin(ajoTila().view.cam.view[5]))<await state('b.pitch')*.65,'kamera nousee liikaa');await touch.lift(0);await go(150);assert.ok(Math.abs(await state('b.pitch'))<.09);
      await place(60,42);await touch.press(0,...L);await touch.slide(0,L[0],L[1]-42,120);await go(40);assert.ok(await state('b.pitch')<-.15);await touch.lift(0);await go(100);
      // Sivulle: renkaan sisällä kaarto, yli renkaan kierre. Kamera seuraa viiveellä ympäri asti.
      const r=await page.evaluate(()=>ajoTila().prefs.steer);await place(60,42);await touch.press(0,...L);await touch.slide(0,L[0]+38,L[1],120);await go(20);const early=[await state('b.roll'),await up()];await go(70);assert.ok(await state('b.roll')>.45,'kaarto '+await state('b.roll'));assert.ok(await state('Math.abs(b.wing.turn)<4'));assert.ok(Math.acos(Math.min(1,early[1]))<early[0],'kamera ei viivy');
      // Kuva kallistuu noin puolet pyörästä ja jyrkemmässä kaarrossa suhteessa enemmän, aina samalla pehmeällä käyrällä.
      const tilt=async()=>[await state('Math.abs(b.roll)'),Math.acos(Math.min(1,await up()))],mild=await tilt();assert.ok(mild[1]<mild[0]*.62&&mild[1]>mild[0]*.35,'kamera kallistuu väärin '+mild);await place(60,42);await touch.slide(0,L[0]+55,L[1],120);await go(130);const steep=await tilt();assert.ok(steep[0]>.95&&steep[1]/steep[0]>mild[1]/mild[0]+.03&&steep[1]<steep[0]*.75,'jyrkkä kaarto '+[steep,mild]);await touch.lift(0);await go(140);assert.ok(Math.abs(await state('b.roll'))<.12);assert.ok(await up()>.97,'kamera jäi vinoon '+await up());
      // Sulavuus: äkillinenkään peukalo ei saa heilauttaa kuvaa. Mitataan kuvan kiertonopeus (°/s) ja sen muutos (°/s²) ruutu ruudulta.
      for(const [dx,dy,top,jolt] of [[52,0,80,200],[34,0,80,200],[0,Math.min(h-8-L[1],78),240,420]]){await place(70,40);await go(20);await touch.press(0,...L);await touch.slide(0,L[0]+dx,L[1]+dy,40,3);
        const m=await page.evaluate(()=>{const s=ajoTila(),v=[],D=180/Math.PI*60;let a=null,w0=null,rate=0,jolt=0;const snap=()=>[...s.view.cam.view];window.go(230,()=>{const b=snap();if(a){const w=[0,1,2].map(i=>{const j=(i+1)%3,k=(i+2)%3;let e=0;for(let r=0;r<3;r++)e+=a[r*3+j]*b[r*3+k]-a[r*3+k]*b[r*3+j];return e/2*D}),n=Math.hypot(...w);rate=Math.max(rate,n);if(w0)jolt=Math.max(jolt,Math.hypot(...w.map((e,i)=>e-w0[i]))*60);w0=w}a=b});return [rate,jolt]});
        assert.ok(m[0]>8&&m[0]<top,'kuva kääntyy liian nopeasti '+[dx,dy,...m]);assert.ok(m[1]<jolt,'kuva nykäisee '+[dx,dy,...m]);await touch.lift(0);await go(150)}
      await place(80,45);await touch.press(0,...L);await touch.slide(0,L[0]+150,L[1],160,10);let head=1;for(let i=0;i<26;i++){await go(6);head=Math.min(head,await up())}assert.ok(head<-.8,'kamera ei käynyt ympäri '+head);await touch.lift(0);await go(170);assert.ok(await up()>.95,'kamera jäi ylösalaisin '+await up());
      await place(40,50);head=1;await touch.press(0,...L);await touch.slide(0,L[0],Math.min(h-4,L[1]+110),160,10);for(let i=0;i<30;i++){await go(6);head=Math.min(head,await up())}assert.ok(head<-.7,'silmukassa kamera '+head);await touch.lift(0);await go(150);assert.ok(await up()>.95);
      // Oikea peukalo: sama liuku, asteikko 150–500. Ensin 250, uusi liuku 500, nopea alas palauttaa 150:een.
      const drag=async(dy,ms=350)=>{await touch.press(1,...R);await touch.slide(1,R[0],R[1]+dy,ms);await go(2);await touch.lift(1);await go(2);return aim()},G=await(async()=>{await place(80,42);return drag(-Math.min(230,R[1]-6))})();assert.equal(G,250,'ensimmäinen liuku '+G);
      await place(80,69);assert.equal(await drag(-Math.min(230,R[1]-6)),500);await place(80,120);await touch.press(1,R[0],R[1]-90);await touch.slide(1,R[0],R[1]+20,50,5);await go(4);assert.equal(await page.textContent('#gas b'),'150');await touch.lift(1);await go(2);assert.equal(await aim(),150,'nopea alas');
      // Kädet irti 150:ssä: pyörä vajoaa ja laskeutuu, liidin taittuu, ajo jatkuu.
      await place(5,42);let n=0;for(;n<60&&await state('!!b.wing');n++)await go(10);assert.ok(n<60,'ei laskeutunut');assert.equal(await state('!!g.boy.fall'),false,'rysähti');assert.equal(await page.getAttribute('#sail','aria-pressed'),'false');await go(50);assert.ok(await state('b.sail')<.01);assert.match(await page.textContent('#left'),/ k?m$/);assert.ok(await up()>.97);assert.ok(await aim()<=155);
      await t.close();
    }
    if(KOOT[0][0]===667){const t=await open(b,390,844);await t.page.tap('#practice');await t.go(80);await t.layout('pysty');await t.page.evaluate(()=>{const {g}=ajoTila();g.bike.v=g.bike.set=43});await t.go(1);await t.layout('pysty liidin');await t.close()}
  },
  lento2(b){return parts.lento(b,[[667,320]])},
  // Kisa alusta loppuun: laskenta, sijoitus, matka, tauko, palautus, maali, tulokset, paras aika ja uusinta.
  async kisa(b,w=844,h=390){
    const vanha=JSON.stringify({v:1,prefs:{steer:5},best:{2:99}}),t=await open(b,w,h,{muisti:{'karku:v1':vanha}}),{page,go,state,touch,vie,autolla,layout}=t,L=w+'×'+h+' ';
    await layout(L+'koti');assert.equal(await page.isVisible('#bestInfo'),false);await t.shot('koti');
    await page.tap('#race0');await go(20);assert.equal(await state('s.mode'),'play');assert.equal(await state('k.kuskit.length'),4);await layout(L+'laskenta');
    const luvut=await page.evaluate(()=>{const l=[];window.go(230,()=>{const e=document.querySelector('#count');const v=e.hidden?'':e.textContent;if(l.at(-1)!==v)l.push(v);return ajoTila().k.t<.2});return l});assert.deepEqual(luvut,['','3','2','1','']);
    // Lähtö peukalolla: liuku ylös antaa vauhdin.
    await touch.press(1,w*.8,h*.7);await touch.slide(1,w*.8,h*.7-150,200);await go(100);await touch.lift(1);assert.ok(await state('b.v')>8,'ei lähtenyt');assert.match(await page.textContent('#place'),/^[1-4]\/4$/);assert.match(await page.textContent('#time'),/^0\.0\d,\d$/);assert.match(await page.textContent('#left'),/^3,\d km$/);
    // Tauko pysäyttää kisan ja kellon.
    await page.tap('#pause');await go(2);assert.equal(await state('s.mode'),'pause');await layout(L+'tauko');const t0=await state('k.t');await go(60);assert.equal(await state('k.t'),t0);assert.deepEqual(await page.$$eval('#actions button',l=>l.map(e=>e.textContent)),['Jatka','Alusta','Valikko']);await page.click('#actions button');await go(1);assert.equal(await state('s.mode'),'play');
    // Reitiltä eksynyt saa napin, joka palauttaa tielle.
    await vie(900,0);assert.equal(await (await go(2),page.isVisible('#palaa')),false);await page.evaluate(()=>{const {g}=ajoTila(),b=g.bike;b.x+=45;b.y=Maa.ground(b.x,b.z);b.set=b.v=0;Object.assign(g.boy,{x:b.x,y:b.y,z:b.z})});await go(12);assert.equal(await page.isVisible('#palaa'),true,'paluunappi');await layout(L+'eksynyt');await page.tap('#palaa');await go(12);assert.equal(await page.isVisible('#palaa'),false);assert.ok(await state('k.pelaaja.etaisyys')<4,'ei palannut');
    // Loppuun asti. Tulokset täyttyvät, kun muut tulevat maaliin, eikä mikään nappi liiku.
    await autolla(1e9);await go(1);assert.equal(await page.isVisible('#palaa'),false);await go(100);assert.equal(await state('s.mode'),'end');await layout(L+'tulokset');await t.shot('tulos'+w);
    const aika=await state('s.store.paras["laakso/pyora"]');/* Testi hyppäsi alusta 900 metriin, joten aika on tavallista lyhyempi. */assert.ok(aika>70&&aika<260,'aika '+aika);assert.match(await page.textContent('#heading'),/^[1-4]\. sija$/);assert.equal(await page.textContent('#best'),'Uusi paras aika');assert.equal(await page.locator('.results tr').count(),4);assert.equal(await page.locator('.results tr.me').count(),1);
    const paikat=()=>page.$$eval('#actions button,.results tr',l=>l.map(e=>Math.round(e.getBoundingClientRect().top))),P=await paikat();await page.evaluate(()=>{for(let i=0;i<60;i++)window.go(60)});assert.deepEqual(await paikat(),P);assert.ok(await state('k.kuskit.every(q=>q.aika!==null)'),'joku jäi matkalle');assert.equal((await page.$$eval('.results td:last-child',l=>l.map(e=>e.textContent))).filter(x=>/^\d\.\d\d,\d\d$/.test(x)).length,4);
    // Uusinta yhdellä napautuksella.
    await page.tap('#actions button');await go(2);assert.equal(await state('s.mode'),'play');assert.equal(await state('k.tila'),'lahto');assert.ok(await state('k.t')<-3);
    await page.keyboard.press('Escape');await page.click('#actions button:last-child');await go(1);assert.equal(await page.isVisible('#bestInfo'),true);await layout(L+'koti ja paras aika');
    // Huonompi aika ei korvaa parasta. Aika säilyy, ja Karkun muisti on koskematon.
    await page.reload();await page.evaluate(()=>window.go(2));assert.equal(await state('s.store.paras["laakso/pyora"]'),aika);await page.tap('#race0');await go(1);await page.evaluate(()=>{const {k}=ajoTila();k.t=60;k.tila='ajo'});await autolla(1e9,'valkoinen');await go(100);assert.equal(await state('s.store.paras["laakso/pyora"]'),aika);assert.match(await page.textContent('#best'),/^Paras aika \d\.\d\d,\d\d$/);
    assert.equal(await page.evaluate(()=>localStorage.getItem('karku:v1')),vanha);assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).sort()),['ajopeli:v1','karku:v1']);
    await t.close();
  },
  kisa2(b){return parts.kisa(b,667,320)},
  // Jokainen säätö muuttuu napautuksesta, vaikuttaa heti kesken ajon ja säilyy.
  async saadot(b){
    const nimet={kulma:'Sladin kulma',herkkyys:'Sladin herkkyys',kaanto:'Kääntöapu',suora:'Suoristuminen',palautus:'Vauhdin palautus',steer:'Ohjausherkkyys',camera:'Kameran herkkyys',follow:'Suunnan seuranta',distance:'Kameran etäisyys',flySteer:'Ohjausherkkyys',flyFollow:'Kameran nopeus',flyTilt:'Kameran kallistus'};
    const t=await open(b,844,390),{page,go,state,touch,vie,layout}=t,oletus={kulma:3,herkkyys:3,kaanto:3,suora:3,palautus:3,steer:3,camera:3,follow:4,distance:3,flySteer:3,flyFollow:3,flyTilt:3};
    assert.deepEqual(await state('s.prefs'),oletus);
    await page.tap('#practice');await go(80);await page.tap('#pause');await go(1);
    assert.deepEqual(await page.$$eval('#tune .tr[data-k]',l=>Object.fromEntries(l.map(e=>[e.dataset.k,e.firstElementChild.textContent]))),nimet);assert.deepEqual(await page.$$eval('#tune .th b',l=>l.map(e=>e.textContent)),['Sladi','Ajaminen','Lentäminen']);
    const napauta=(k,n)=>page.locator('.tr[data-k="'+k+'"] button[data-n="'+n+'"]').tap(),valittu=k=>page.$$eval('.tr[data-k="'+k+'"] button[aria-pressed=true]',l=>l.map(e=>e.dataset.n).join());
    const kohdat=()=>page.$$eval('.panel button',l=>l.map(e=>Math.round(e.getBoundingClientRect().left)+','+Math.round(e.getBoundingClientRect().width)));
    const K=await kohdat();for(const k in nimet){const n=oletus[k]===5?1:5;await napauta(k,n);assert.equal(await valittu(k),String(n));assert.equal(await state('s.prefs.'+k),n);assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('ajopeli:v1'))).saadot[k],n)}
    assert.deepEqual(await kohdat(),K,'napit liikkuivat');
    // Palauta oletukset, ja sama nappi kumoaa.
    await page.tap('#defaults');assert.deepEqual(await state('s.prefs'),oletus);assert.equal(await page.textContent('#defaults'),'Kumoa');assert.deepEqual(await kohdat(),K);await page.tap('#defaults');assert.equal(await state('s.prefs.kulma'),5);await page.tap('#defaults');await napauta('steer',2);assert.equal(await page.textContent('#defaults'),'Palauta oletukset');await napauta('steer',3);
    // Kopioi säädöt: kaikki arvot tekstinä, myös kun leike on estetty.
    await napauta('kulma',4);await page.evaluate(()=>{window.leike=null;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.leike=t}}})});await page.tap('#copy');await page.waitForFunction(()=>document.querySelector('#copy').textContent==='Kopioitu');assert.deepEqual(await kohdat(),K);
    const teksti=await page.evaluate(()=>window.leike);assert.match(teksti,/^Ajopelin säädöt\nSladi: Sladin kulma 4, Sladin herkkyys 3, Kääntöapu 3, Suoristuminen 3, Vauhdin palautus 3\nAjaminen: Ohjausherkkyys 3, Kameran herkkyys 3, Suunnan seuranta 4, Kameran etäisyys 3\nLentäminen: Ohjausherkkyys 3, Kameran nopeus 3, Kameran kallistus 3$/);
    await page.evaluate(()=>{window.kopio=null;document.addEventListener('copy',()=>{window.kopio=document.activeElement.value});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('ei')}}})});await page.tap('#copy');await page.waitForFunction(()=>window.kopio);assert.equal(await page.evaluate(()=>window.kopio),teksti);await napauta('kulma',3);
    await page.click('#actions button');await go(1);
    // Vaikutus ajoon. Mitataan sama liike arvoilla 1 ja 5, vaihto tehdään tauolla.
    const aseta=async(k,n)=>{await page.tap('#pause');await go(1);await napauta(k,n);await page.click('#actions button');await go(1)};
    const put=t.put,mitat={
      async kulma(){return sladi('Math.abs(b.drift)')},async kaanto(){return sladi('Math.abs(b.yaw-window.yaw0)')},
      async herkkyys(){await put(0,1392,18);await touch.press(1,680,250);await touch.slide(1,680-42,250,80);await go(1);const v=await state('Math.abs(s.controls.slide)');await touch.lift(1);return v},
      async suora(){await sladi('0',true);await go(14);const v=-await state('Math.abs(b.drift)');await loppu();return v},
      async palautus(){await sladi('0',true);await touch.slide(0,150,280,20,2);const v0=await state('b.v');await go(36);const v=await state('b.v')-v0;await loppu();return v},
      async steer(){await put(0,1392,16);await touch.press(0,150,280);await touch.slide(0,176,280,80);await go(1);const v=await state('s.controls.steer');await touch.lift(0);return v},
      async follow(){await put(0,1392,18);await go(30);await touch.press(0,150,280);await touch.slide(0,210,280,60);await go(14);const v=-await state('Math.abs(Math.atan2(Math.sin(s.view.yaw-b.yaw),Math.cos(s.view.yaw-b.yaw)))');await touch.lift(0);return v},
      async distance(){await put(0,1392,0);await go(60);return state('Math.hypot(s.view.cam.eye[0]-b.x,s.view.cam.eye[2]-b.z)')},
      // Kuten Karkussa: katse sivulle liitimellä.
      async camera(){await ilmaan();await touch.press(1,600,250);await touch.slide(1,660,250,60);await go(14);const v=await state('Math.abs(Math.atan2(Math.sin(s.view.yaw-b.yaw),Math.cos(s.view.yaw-b.yaw)))');await touch.lift(1);return v},
      async flySteer(){await ilmaan();await touch.press(0,150,280);await touch.slide(0,176,280,80);await go(2);const v=await state('s.controls.steer');await touch.lift(0);return v},
      async flyFollow(){await ilmaan();await touch.press(0,150,280);await touch.slide(0,195,280,80);await go(40);const v=-await state('Math.abs(Math.atan2(Math.sin(s.view.yaw-b.yaw),Math.cos(s.view.yaw-b.yaw)))');await touch.lift(0);return v},
      async flyTilt(){await ilmaan();await touch.press(0,150,280);await touch.slide(0,195,280,80);await go(90);const v=await state('Math.acos(Math.min(1,s.view.cam.view[4]))/Math.abs(b.roll)');await touch.lift(0);return v}
    };
    const loppu=async()=>{await touch.lift(0);await touch.lift(1);await go(2)};
    const sladi=async(f,auki)=>{await put(0,1392,18);await page.evaluate(()=>{const b=ajoTila().g.bike;b.set=18;window.yaw0=b.yaw});await touch.press(1,680,250);await touch.press(0,150,280);await touch.slide(0,210,280,40,3);await touch.slide(1,560,250,40,3);await go(40);const v=await state(f);if(auki)await touch.slide(1,680,250,20,2);else await loppu();return v};
    const ilmaan=()=>page.evaluate(()=>{const {g,view}=ajoTila(),b=g.bike;Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264)+70,v:43,set:43,yaw:4.42});Object.assign(g.boy,{x:b.x,y:b.y,z:b.z});if(!b.wing)Ajo.glide(g);window.go(60);Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264)+70,yaw:4.42});if(b.wing)b.wing.q=Ajo.frame(4.42,0,0),b.wing.way=[Math.sin(4.42),0,Math.cos(4.42)];view.reset();window.go(2)});
    for(const k in mitat){const l=[];for(const n of [1,5]){await aseta(k,n);l.push(await mitat[k]())}await page.evaluate(()=>{const {g}=ajoTila();if(g.bike.wing)Ajo.glide(g)});await aseta(k,oletus[k]);assert.ok(l[1]>l[0]*1.08+.004||l[0]<0&&l[1]>l[0]*.93+.001,'säätö ei vaikuta: '+nimet[k]+' '+l);console.log('    '+nimet[k].padEnd(20)+l.map(v=>v.toFixed(3)).join(' → '))}
    // Säätö säilyy sivun uudelleenlatauksen yli. Rikkinäinen muisti ei kaada peliä.
    await aseta('palautus',1);await page.reload();await page.evaluate(()=>window.go(2));assert.equal(await state('s.prefs.palautus'),1);await page.tap('#tuneHome');await go(1);await layout('säädöt');assert.equal(await valittu('palautus'),'1');await page.tap('#modal',{position:{x:6,y:6}});await go(1);assert.equal(await state('s.mode'),'home');await t.close();
    for(const m of ['{rikki','{"saadot":{"kulma":9,"suora":"x","kaanto":2},"paras":-4}']){const q=await open(b,667,320,{rata:null,muisti:{'ajopeli:v1':m}});assert.deepEqual(await q.state('s.prefs'),{...oletus,kaanto:m[1]==='r'?3:2});assert.deepEqual(await q.state('s.store.paras'),{});await q.page.tap('#tuneHome');await q.go(1);await q.layout('säädöt pieni');await q.close()}
    // Kisassa säädöt koskevat vain pelaajaa.
    const q=await open(b,844,390);await q.page.tap('#race0');await q.go(2);await q.page.tap('#pause');await q.page.locator('.tr[data-k="kulma"] button[data-n="5"]').tap();assert.deepEqual(await q.state('k.kuskit.map(q=>q.g.tuntuma.kulma===Ajo.tuntuma().kulma)'),[true,true,true,false]);await q.page.tap('#help');await q.go(1);await q.layout('ohjeet');await q.page.click('#actions button');await q.go(1);assert.equal(await q.state('s.mode'),'pause');await q.close();
  },
  // Radan ja kulkuneuvon valinta: tausta vaihtuu, valinta säilyy, parhaat ajat ovat erikseen ja vanha tallennus luetaan.
  async valinta(b){
    const t=await open(b,844,390,{rata:null}),{page,go,state,layout}=t,koot=()=>page.$$eval('#home button',l=>l.map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round).join()}));
    const valittu=id=>page.$$eval('#'+id+' [aria-pressed=true]',l=>l.map(e=>e.textContent).join()),valmis=()=>page.waitForFunction(()=>{const s=ajoTila();return s.view&&document.querySelector('#lataa').hidden});
    // Näytönohjaimen muisti: vaihdossa edellinen maailma vapautetaan.
    const gl=()=>page.evaluate(()=>window.elossa);await page.evaluate(()=>{window.elossa=0;const elavat=new Set();const G=WebGL2RenderingContext.prototype;for(const k of ['Buffer','Texture','VertexArray','Program','Framebuffer','Shader','Renderbuffer']){const c=G['create'+k],d=G['delete'+k];G['create'+k]=function(...v){const o=c.apply(this,v);elavat.add(o);window.elossa=elavat.size;return o};G['delete'+k]=function(o){elavat.delete(o);window.elossa=elavat.size;return d.call(this,o)}}});
    assert.equal(await valittu('rata'),'Kanjoni');assert.equal(await valittu('kone'),'Moottoripyörä');await layout('valinta');const K=await koot(),maara={};
    const vaihda=async v=>{await page.tap('[data-v='+v+']');assert.equal(await page.getAttribute('[data-v='+v+']','aria-pressed'),'true');assert.deepEqual(await koot(),K,'napit liikkuivat');await valmis();await go(2)};
    let alku=null;for(const v of ['tunturi','laakso','kanjoni','tunturi','laakso','kanjoni']){await vaihda(v);assert.equal(await state('Maa.id'),v);assert.equal(await state('k.kuskit.length'),4);const n=await gl();if(maara[v]!==undefined)assert.ok(Math.abs(n-maara[v])<=2,v+': muistiin jäi '+(n-maara[v])+' osaa');maara[v]=n;await t.shot('koti-'+v)}
    for(const v of ['karting','skuutti']){await vaihda(v);await page.waitForFunction(v=>ajoTila().g.ajoneuvo.id===v,v);assert.ok(await state('k.kuskit.every(q=>q.g.ajoneuvo.id==="'+v+'")'))}
    // Nopea naputus: viimeinen jää voimaan, ja kisan voi aloittaa kesken latauksen.
    await page.evaluate(()=>{for(const v of ['tunturi','laakso','tunturi'])document.querySelector('[data-v='+v+']').click();document.querySelector('#race0').click()});await go(2);assert.equal(await state('s.mode'),'play');assert.equal(await state('Maa.id'),'tunturi');assert.equal(await page.isVisible('#lataa'),false);assert.equal(await state('g.ajoneuvo.id'),'skuutti');
    await page.tap('#pause');await go(1);await page.tap('#help');await go(1);const ohje=await page.textContent('.panel');assert.match(ohje,/Sähköskuutti/);assert.match(ohje,/60–110 km\/h/);assert.doesNotMatch(ohje,/Riippuliidin/);await layout('ohje skuutti');
    await page.reload();await page.evaluate(()=>window.go(2));assert.equal(await valittu('rata'),'Tunturi');assert.equal(await valittu('kone'),'Sähköskuutti');await t.close();
    // Ensimmäisen version tallennus: paras aika on laakson ja moottoripyörän, säädöt säilyvät.
    const q=await open(b,667,320,{rata:null,muisti:{'ajopeli:v1':JSON.stringify({v:1,saadot:{kulma:4},aani:false,paras:123.45})}});await q.layout('valinta pieni');assert.equal(await q.page.isVisible('#bestInfo'),false);
    await q.page.tap('[data-v=laakso]');await q.page.waitForFunction(()=>document.querySelector('#lataa').hidden);await q.go(2);assert.equal(await q.page.textContent('#bestInfo'),'Paras aika 2.03,4');assert.equal(await q.state('s.prefs.kulma'),4);await q.layout('valinta pieni, paras aika');
    await q.page.tap('[data-v=karting]');await q.go(1);assert.equal(await q.page.isVisible('#bestInfo'),false);assert.deepEqual(JSON.parse(await q.page.evaluate(()=>localStorage['ajopeli:v1'])).paras,{'laakso/pyora':123.45});await q.close();
  },
  // Kierrosrata peukaloilla: kierrokset, oma nopeusasteikko, tulokset ja harjoittelun kierrosaika.
  async kierros(b){
    const t=await open(b,844,390,{rata:'kanjoni',kone:'karting'}),{page,go,state,touch,autolla,layout}=t;
    await page.tap('#race0');await go(235);const veto=async(dy,ms=300)=>{await touch.press(1,700,340);await touch.slide(1,700,340+dy,ms);await go(2);await touch.lift(1);await go(2);return Math.round(await state('b.set*3.6'))};
    assert.equal(await veto(-230),80);assert.equal(await veto(-230),150);assert.equal(await page.textContent('#lap'),'1/3');await go(90);assert.ok(await state('b.v')>9);await layout('kisa karting');
    const C=await state('Maa.reitti.kierros.matka');await autolla(C+120);await go(12);assert.equal(await page.textContent('#lap'),'2/3');await autolla(1e9);await go(110);assert.equal(await state('s.mode'),'end');await layout('tulokset karting');assert.ok(await state('s.store.paras["kanjoni/karting"]')>90);assert.equal(await state('s.store.paras["kanjoni/pyora"]'),undefined);
    await page.click('#actions button:last-child');await go(1);await page.tap('#practice');await go(2);assert.equal(await page.isVisible('#lap'),false);await autolla(C-150);await page.evaluate(()=>{ajoTila().k.pelaaja.botti=Kisa.tavat.punainen});
    const nahty=await page.evaluate(()=>{const l=[];window.go(700,()=>{const e=document.querySelector('#time'),v=e.classList.contains('pysyy')?e.textContent:'';if(l.at(-1)!==v)l.push(v)});return l});assert.equal(nahty.length,3,'kierrosaika '+nahty);assert.match(nahty[1],/^0\.\d\d,\d$/);assert.match(await page.textContent('#time'),/^0\.0\d,\d$/,'kello ei alkanut alusta');await layout('harjoittelu karting');await t.close();
  },
  async tietokone(b){
    const t=await open(b,1440,900,{mobile:false}),{page,go,state,put,vie}=t;
    await t.layout('tietokone');await page.click('#practice');await go(80);
    await page.keyboard.down('w');await go(90);assert.ok(await state('b.v')>8);await page.keyboard.up('w');await put(0,1392,18);await page.keyboard.down('d');await page.keyboard.down('j');await go(35);assert.ok(await state('Math.abs(b.drift)')>.4,'sladi näppäimillä');await page.keyboard.up('d');await page.keyboard.up('j');
    await put(0,1392,18);await page.keyboard.down('s');await go(50);await page.keyboard.up('s');assert.ok(await state('b.v')<9);
    await page.keyboard.press('r');await go(1);assert.equal(await state('!!b.wing'),false);await page.evaluate(()=>{const b=ajoTila().g.bike;Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264),yaw:4.42,v:43,set:43})});await go(1);await page.keyboard.press('r');await go(100);assert.equal(await state('!!b.wing'),true);
    await page.keyboard.press('Escape');assert.equal(await state('s.mode'),'pause');await t.layout('tietokone tauko');await page.keyboard.press('Escape');assert.equal(await state('s.mode'),'play');await t.close();
    const q=await open(b,1280,800,{mobile:false});await q.page.click('#race0');await q.go(230);await q.vie(900,0);await q.page.evaluate(()=>{const b=ajoTila().g.bike;b.x+=45;b.y=Maa.ground(b.x,b.z);b.set=0});await q.go(12);await q.page.keyboard.press('t');await q.go(10);assert.ok(await q.state('k.pelaaja.etaisyys')<4);await q.layout('tietokone kisa');await q.close();
  },
  kuorma(b){return kuorma(b,'laakso','pyora')},kuorma2(b){return kuorma(b,'kanjoni','karting')},kuorma3(b){return kuorma(b,'tunturi','skuutti')},kuorma4(b){return kuorma(b,'laakso','karting')}
};
// Piirron määrä, kun kaikki neljä kuskia ovat kuvassa ja kamera kaukana. Aika on ruudun oma laskenta ilman näytönohjainta.
async function kuorma(b,rata,kone){
    const t=await open(b,844,390,{rata,kone}),{page}=t;console.log('    '+rata+', '+kone);await page.tap('#race0');await t.go(2);
    const rows=await page.evaluate(()=>{const {k,prefs}=ajoTila(),l=[];prefs.distance=5;const mittaa=(nimi,n)=>{const a=[];let calls=0,tris=0;for(let i=0;i<n;i++){window.calls=window.tris=0;const t=performance.now();window.go(1);a.push(performance.now()-t);calls=Math.max(calls,window.calls);tris=Math.max(tris,window.tris)}a.sort((x,y)=>x-y);l.push([nimi,a[n>>1],a[Math.floor(n*.95)],calls,tris])};
      window.go(4);mittaa('lähtö',30);
      for(let s=200;s<(Maa.reitti.kierros?.matka||Maa.reitti.maali);s+=45){window.vie(s,20);k.kuskit.forEach((q,i)=>{if(q===k.pelaaja)return;const p=Kisa.piste(s+[9,16,40][i]),e=[-1.6,1.6,0][i],b=q.g.bike;Object.assign(b,{x:p.x+p.dz*e,z:p.z-p.dx*e,yaw:Math.atan2(p.dx,p.dz),v:20,slide:0,down:null,air:false});b.y=Maa.ground(b.x,b.z);Object.assign(q.g.boy,{on:true,fall:null,up:null,mount:0,x:b.x,y:b.y,z:b.z,yaw:b.yaw});q.i=p.i;q.s=s+9;q.aika=null;q.portti=k.pelaaja.portti});window.go(6);mittaa(String(s),5)}
      return l});
    rows.sort((a,b)=>b[4]-a[4]);const kutsut=[...rows].sort((a,b)=>b[3]-a[3]);for(const [n,mid,high,calls,tris] of [...rows.slice(0,3),...kutsut.slice(0,3)])console.log('    '+n.padEnd(8)+mid.toFixed(1)+' ms, 95 % '+high.toFixed(1)+' ms, '+calls+' kutsua, '+Math.round(tris/1000)+' tuhatta kolmiota');
    for(const [n,mid,,calls,tris] of rows){assert.ok(mid<8,n+' '+mid);assert.ok(calls<310,n+' kutsuja '+calls);assert.ok(tris<560000,n+' kolmioita '+tris)}
    await t.close();
}
selain(async b=>{for(const [name,f] of Object.entries(parts))if(!process.env.OSA||process.env.OSA===name){await f(b);console.log('ok  selain: '+name)}})
  .catch(e=>{console.error('VIRHE selain '+(process.env.OSA||'')+': '+(e.stack||e).toString().slice(0,900));process.exit(1)});
