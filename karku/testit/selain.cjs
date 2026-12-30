'use strict';
// Avaa saman sivun kuin pelaaja. Ohjaus tulee selaimen kosketus- ja näppäintapahtumista.
// Ruutukelloa tahdistetaan ja piirtokutsut ohitetaan, jotta testi ei riipu koneen nopeudesta.
// OSA=ajo | lento | jalan | ikkunat | tietokone | kamera | ajat | kuorma ajaa yhden osan. KUVAT=<kansio> tallentaa kuvat.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const entry=fs.readFileSync(process.env.PELI||path.resolve(__dirname,'../index.html')),shots=process.env.KUVAT;
const host=http.createServer((q,r)=>{if(q.url.split('?')[0]!=='/karku/'){r.writeHead(404);r.end();return}r.setHeader('content-type','text/html;charset=utf-8');r.end(entry)});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function open(b,w,h,mobile=true,store,query=''){
  const context=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1}),page=await context.newPage(),errors=[];
  page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))errors.push(m.text())});
  await page.addInitScript(value=>{
    if(value&&!localStorage.getItem('karku:v1'))localStorage.setItem('karku:v1',value);
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='tick'?(window.paint=f,1):raf(f);
    window.stamp=1;window.quiet=true;window.calls=0;window.tris=0;
    const G=WebGL2RenderingContext.prototype;
    for(const f of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const real=G[f];G[f]=function(...v){window.calls++;window.tris+=(f.startsWith('drawE')?v[1]:v[2])/3*(f.endsWith('Instanced')?v.at(-1):1);if(!window.quiet)real.apply(this,v)}}
    window.go=(n,each)=>{for(let i=0;i<n;i++){window.paint(window.stamp+=1000/60);if(each&&each(karkuTila().g)===false)break}};
  },store);
  await page.goto('http://127.0.0.1:'+host.address().port+'/karku/'+query);
  assert.equal(await page.isVisible('#problem'),false);
  const cdp=await context.newCDPSession(page),down={};
  const send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:Object.entries(down).map(([id,p])=>({id:Number(id),x:p[0],y:p[1]}))});
  const touch={press:(id,x,y)=>{down[id]=[x,y];return send('touchStart')},to:(id,x,y)=>{down[id]=[x,y];return send('touchMove')},lift:id=>{delete down[id];return send('touchEnd')}};
  // Tasainen veto annetussa ajassa.
  touch.slide=async(id,x,y,ms=160,n=8)=>{const [a,c]=down[id];for(let i=1;i<=n;i++){await touch.to(id,a+(x-a)*i/n,c+(y-c)*i/n);await wait(ms/n)}};
  touch.flick=async(id,x,y,dx,dy)=>{await touch.press(id,x,y);for(let i=1;i<=3;i++){await touch.to(id,x+dx*i/3,y+dy*i/3);await wait(8)}await touch.lift(id)};
  const go=n=>page.evaluate(k=>window.go(k),n),state=f=>page.evaluate(src=>{const s=karkuTila();return new Function('s','g','b','p','return '+src)(s,s.g,s.g.bike,s.g.boy)},f);
  const put=(road,at,v=0,e=0)=>page.evaluate(([road,at,v,e])=>{const s=karkuTila(),g=s.g,b=g.bike,q=Maa.lineY(Maa.roads[road].line,at);b.x=q.x+q.dz*e;b.z=q.z-q.dx*e;b.y=Maa.ground(b.x,b.z);b.yaw=Math.atan2(q.dx,q.dz);b.v=v;Object.assign(g.boy,{x:b.x,y:b.y,z:b.z,yaw:b.yaw,look:b.yaw});s.view.reset()},[road,at,v,e]);
  const shot=async n=>{if(!shots)return;await page.evaluate(()=>{window.quiet=false;window.go(1)});await page.screenshot({path:path.join(shots,n+'.png')});await page.evaluate(()=>{window.quiet=true})};
  // Kosketusalue vähintään 44 px, napit ruudulla eivätkä toistensa päällä.
  const layout=async label=>{
    const list=await page.evaluate(()=>[...document.querySelectorAll('button,input')].filter(e=>e.offsetParent&&!e.disabled&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect(),panel=!!e.closest('.panel');return {id:e.id||e.textContent.trim().slice(0,14),x:r.x,y:r.y,w:r.width,h:r.height,panel,sticky:!!e.closest('.actions')}}));
    const [w,h]=await page.evaluate(()=>[innerWidth,innerHeight]);
    for(const r of list){assert.ok(r.h>=43.5&&r.w>=43.5,label+': '+r.id+' '+r.w.toFixed(0)+'×'+r.h.toFixed(0));assert.ok(r.x>=-.5&&r.x+r.w<=w+.5,label+': '+r.id+' yli reunan');if(!r.panel||r.sticky)assert.ok(r.y>=-.5&&r.y+r.h<=h+.5,label+': '+r.id+' ruudun ulkopuolella')}
    const free=list.filter(r=>!r.panel);for(const a of free)for(const c of free)if(a!==c)assert.ok(a.x+a.w<=c.x+.6||c.x+c.w<=a.x+.6||a.y+a.h<=c.y+.6||c.y+c.h<=a.y+.6,label+': '+a.id+' ja '+c.id+' päällekkäin');
    const cut=await page.evaluate(()=>[...document.querySelectorAll('.seg button,.actions button,h2,#goalBox,.choice')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim().slice(0,30)));assert.deepEqual(cut,[],label+': teksti ei mahdu');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+': vaakavieritys');
  };
  await go(2);
  return {page,touch,go,state,put,shot,layout,errors,w,h,close:async()=>{assert.deepEqual(errors,[]);await context.close()}};
}
const parts={
  async ajo(b){
    const t=await open(b,844,390),{page,touch,go,state,put}=t,R=[680,250],L=[150,280];
    await t.layout('koti');await t.shot('koti');
    await page.tap('#free');await go(2);assert.equal(await state('s.mode'),'play');await page.evaluate(()=>{karkuTila().g.zombies=[]});await put(0,1392,0);await go(2);await t.layout('peli');
    // Pelkkä ote ei muuta mitään. Liuku ylös asettaa nopeuden, ja lukema näkyy peukalon vieressä.
    const aim=async()=>Math.round(await state('b.set*3.6')),gauge=()=>page.textContent('#gas b');
    await touch.press(1,...R);await go(5);assert.equal(await aim(),0);assert.equal(await page.isVisible('#gas'),true);
    await touch.slide(1,R[0],R[1]-60,300);await go(2);const g0=await aim();assert.ok(g0>=30&&g0<=50&&g0%5===0,'liuku ylös '+g0);assert.equal(await gauge(),String(g0));assert.equal(await page.textContent('#aim'),'→ '+g0);
    // Samalla otteella ei pääse yli sadan, ja suunnanvaihto vaikuttaa heti.
    await touch.slide(1,R[0],R[1]-215,400);await go(2);assert.equal(await aim(),100);await touch.slide(1,R[0],R[1]-195,150);await go(1);const g1=await aim();assert.ok(g1<100&&g1>=75,'takaisin alas '+g1);await touch.slide(1,R[0],R[1]-215,150);await go(1);assert.equal(await aim(),100);
    // Peukalo irti: asetettu nopeus pysyy ja vauhti asettuu siihen.
    await touch.lift(1);await put(0,1392,20);await go(200);assert.equal(await aim(),100);assert.ok(Math.abs(await state('b.v')*3.6-100)<4,'vauhti '+await state('b.v')*3.6);assert.equal(await page.isVisible('#gas'),false);
    // Uusi ote sadasta: 100–180. Yksi liuku alas vie mistä vain nollaan.
    await put(0,1392,27);await go(45);await touch.press(1,...R);await go(1);assert.equal(await aim(),100);await touch.slide(1,R[0],R[1]-74,300);await go(1);const g2=await aim();assert.ok(g2>=130&&g2<=150,'toinen liuku '+g2);await touch.slide(1,R[0],R[1]-200,400);await go(1);assert.equal(await aim(),180);await t.shot('saato');await touch.lift(1);
    await put(0,1392,27);await touch.press(1,680,120);await touch.slide(1,680,196,400);await go(1);const g3=await aim();assert.ok(g3>=70&&g3<=95,'puoli liukua alas '+g3);await touch.slide(1,680,262,400);await go(1);assert.equal(await aim(),0);assert.equal(await state('s.controls.brake'),0);await touch.lift(1);
    // Sivulle vetäminen ei käännä kameraa eikä muuta nopeutta. Kaarteessa vastakkain se irrottaa perän, suorassa se ei tee mitään.
    const sladi=async(lx,rx)=>{await put(0,1392,18);await page.evaluate(()=>{const b=karkuTila().g.bike;b.set=18;b.drift=b.steer=b.sladi=0});await touch.press(1,...R);if(lx){await touch.press(0,...L);await touch.slide(0,L[0]+lx,L[1],80)}await touch.slide(1,R[0]+rx,R[1]+14,120);await go(50);const m=[await state('b.drift'),await state('s.controls.slide'),await state('b.set*3.6'),await state('s.controls.look')];if(lx*rx<0)await t.shot(lx>0?'sladi-oikealle':'sladi-vasemmalle');await touch.lift(1);if(lx)await touch.lift(0);await go(40);return m};
    {const oik=await sladi(60,-110),vas=await sladi(-60,110),sama=await sladi(60,110),suora=await sladi(0,110);
      assert.ok(oik[0]>.5&&vas[0]<-.5,'ei sladia '+[oik[0],vas[0]]);assert.ok(Math.abs(sama[0])<.27&&Math.abs(suora[0])<.1,'sladi väärässä kohdassa '+[sama[0],suora[0]]);for(const m of [oik,vas,sama,suora]){assert.ok(Math.abs(m[1])>.9);assert.ok(Math.abs(m[2]-65)<1,'nopeus muuttui '+m[2]);assert.equal(m[3],0)}}
    // Nopea veto alas jarruttaa, irrotus jättää nopeuden nollaan. Jarrusta ylös jatketaan sen hetken vauhdista.
    await put(0,1392,25);await touch.press(1,680,130);await touch.slide(1,680,240,50,4);await go(2);assert.equal(await state('s.controls.brake'),1);const v1=await state('b.v');await go(30);const v2=await state('b.v');assert.ok(v2<v1-4,'jarru');assert.ok(await page.evaluate(()=>document.querySelector('#gas').classList.contains('stop')));
    await touch.slide(1,680,214,160);await go(1);const g4=await aim();assert.ok(Math.abs(g4-v2*3.6)<14,'jarrusta jatko '+g4+' / '+v2*3.6);assert.equal(await state('s.controls.brake'),0);
    await touch.slide(1,680,330,50,4);await go(1);await touch.lift(1);await go(2);assert.equal(await aim(),0);assert.equal(await state('s.controls.brake'),0);
    // Pellolla lukema kertoo, mihin vauhti oikeasti asettuu.
    await page.evaluate(()=>{const b=karkuTila().g.bike;b.set=50});await put(0,300,20,14);await go(40);const field=Number((await page.textContent('#aim')).slice(2));assert.ok(field>=95&&field<=125,'pelto '+field);
    // Vasen peukalo ohjaa molempiin suuntiin, ja keula nousee vetämällä.
    await touch.press(0,...L);await touch.slide(0,L[0]+45,L[1],100);const y0=await state('b.yaw');await go(25);assert.ok(await state('b.yaw')>y0+.05,'oikealle');
    await touch.slide(0,L[0]-60,L[1],100);const y1=await state('b.yaw');await go(40);assert.ok(await state('b.yaw')<y1-.05,'vasemmalle');
    await touch.lift(0);await put(0,1500,14);await page.evaluate(()=>{karkuTila().g.bike.set=20});await touch.press(0,...L);await touch.slide(0,L[0],L[1]+80,120);await go(35);assert.ok(await state('b.wheelie')>.3,'keula');
    await touch.lift(0);
    // Herkkyys vaikuttaa ohjaukseen.
    const turn=async n=>{await page.evaluate(k=>{karkuTila().prefs.steer=k},n);await put(0,1392,16);await touch.press(0,...L);await touch.slide(0,L[0]+26,L[1],80);await go(1);const q=await state('s.controls.steer');await touch.lift(0);return q};
    assert.ok(await turn(5)>await turn(1)+.2,'ohjausherkkyys');
    await t.close();
  },
  async lento(b){
    // Riippuliidin oikeilla kosketuksilla: vaaka ja pysty. Niitty 208, -264 on avoin 480 metriä.
    for(const [w,h] of [[844,390],[390,844]]){
      const t=await open(b,w,h),{page,touch,go,state}=t,R=[w*.72,h*.62],L=[w*.2,h*.7],label=w+'×'+h;
      const place=(up,v)=>page.evaluate(([up,v])=>{const s=karkuTila(),b=s.g.bike;Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264)+up,v,yaw:4.42});if(b.wing)b.wing.q=Karku.frame(4.42,0,0),b.wing.way=[Math.sin(4.42),0,Math.cos(4.42)];else b.set=0;Object.assign(s.g.boy,{x:b.x,y:b.y,z:b.z})},[up,v]);
      const paikka=id=>page.evaluate(id=>{const r=document.querySelector(id).getBoundingClientRect();return [r.x,r.y,r.width,r.height]},id);
      const mid=()=>page.evaluate(()=>{const r=document.querySelector('#sail').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}),aim=async()=>Math.round(await state('b.set*3.6')),up=()=>page.evaluate(()=>karkuTila().view.cam.view[4]);
      await page.tap('#escape');await go(2);assert.equal(await page.isVisible('#sail'),false,'liidin paossa');await page.tap('#pause');await go(1);await page.click('#actions button:last-child');await go(1);
      await page.tap('#free');await go(2);await page.evaluate(()=>{karkuTila().g.zombies=[]});await place(0,0);await go(40);assert.equal(await page.isVisible('#sail'),false,'liidin näkyy hiljaa');assert.equal(await page.isVisible('#deed'),true);const D=await paikka('#deed');await place(0,38);await go(1);assert.equal(await page.isVisible('#sail'),false,'liidin 137 km/h');await place(0,43);await go(1);assert.equal(await page.isVisible('#sail'),true);assert.equal(await page.isVisible('#deed'),false,'kaksi nappia');await t.layout(label+' vapaa ajo');
      // Pyörän ja liitimen kuva ovat täsmälleen samassa kohdassa oikeassa reunassa.
      assert.deepEqual(await paikka('#sail'),D);assert.ok(D[0]+D[2]>w-40&&D[1]>h*.3&&D[1]+D[3]<h*.72,'napin paikka '+D);
      // Liuku napin päältä on tavallinen kaasu eikä avaa liidintä. Napautus avaa.
      const S=await mid();await touch.press(1,...S);await touch.slide(1,S[0],S[1]-70,300);await go(2);assert.ok(await aim()>=30,'kaasu napin päältä '+await aim());await touch.lift(1);await go(2);assert.equal(await state('!!b.wing'),false);
      await place(0,43);await go(1);await touch.press(1,...S);await wait(40);await touch.lift(1);await go(2);assert.equal(await state('!!b.wing'),true,'napautus ei avannut');assert.equal(await page.getAttribute('#sail','aria-pressed'),'true');
      await go(100);const top=await state('b.y-Maa.ground(b.x,b.z)');assert.ok(top>2,'ei noussut '+top);assert.match(await page.textContent('#goal'),/^Korkeus \d+ m$/);await t.layout(label+' lento');await t.shot(label+'-lento');
      // Vasen peukalo alas nostaa nokan, ylös laskee. Irrotus palauttaa vaakaan.
      await place(35,42);await touch.press(0,...L);await touch.slide(0,L[0],L[1]+42,120);await go(45);assert.ok(await state('b.pitch')>.2,'nokka '+await state('b.pitch'));assert.ok(await page.evaluate(()=>Math.asin(karkuTila().view.cam.view[5]))<await state('b.pitch')*.65,'kamera nousee liikaa');await touch.lift(0);await go(150);assert.ok(Math.abs(await state('b.pitch'))<.09);
      await place(60,42);await touch.press(0,...L);await touch.slide(0,L[0],L[1]-42,120);await go(40);assert.ok(await state('b.pitch')<-.15);await touch.lift(0);await go(100);
      // Sivulle: renkaan sisällä kaarto, yli renkaan kierre. Kamera seuraa viiveellä ympäri asti.
      const r=await page.evaluate(()=>karkuTila().prefs.steer);await place(60,42);await touch.press(0,...L);await touch.slide(0,L[0]+38,L[1],120);await go(20);const early=[await state('b.roll'),await up()];await go(70);assert.ok(await state('b.roll')>.45,'kaarto '+await state('b.roll'));assert.ok(await state('Math.abs(b.wing.turn)<4'));assert.ok(Math.acos(Math.min(1,early[1]))<early[0],'kamera ei viivy');
      // Kuva kallistuu noin puolet pyörästä ja jyrkemmässä kaarrossa suhteessa enemmän, aina samalla pehmeällä käyrällä.
      const tilt=async()=>[await state('Math.abs(b.roll)'),Math.acos(Math.min(1,await up()))],mild=await tilt();assert.ok(mild[1]<mild[0]*.62&&mild[1]>mild[0]*.35,'kamera kallistuu väärin '+mild);await place(60,42);await touch.slide(0,L[0]+55,L[1],120);await go(130);const steep=await tilt();assert.ok(steep[0]>.95&&steep[1]/steep[0]>mild[1]/mild[0]+.03&&steep[1]<steep[0]*.75,'jyrkkä kaarto '+[steep,mild]);await touch.lift(0);await go(140);assert.ok(Math.abs(await state('b.roll'))<.12);assert.ok(await up()>.97,'kamera jäi vinoon '+await up());
      // Sulavuus: äkillinenkään peukalo ei saa heilauttaa kuvaa. Mitataan kuvan kiertonopeus (°/s) ja sen muutos (°/s²) ruutu ruudulta.
      for(const [dx,dy,top,jolt] of [[52,0,80,200],[34,0,80,200],[0,Math.min(h-8-L[1],78),240,420]]){await place(70,40);await go(20);await touch.press(0,...L);await touch.slide(0,L[0]+dx,L[1]+dy,40,3);
        const m=await page.evaluate(()=>{const s=karkuTila(),v=[],D=180/Math.PI*60;let a=null,w0=null,rate=0,jolt=0;const snap=()=>[...s.view.cam.view];window.go(230,()=>{const b=snap();if(a){const w=[0,1,2].map(i=>{const j=(i+1)%3,k=(i+2)%3;let e=0;for(let r=0;r<3;r++)e+=a[r*3+j]*b[r*3+k]-a[r*3+k]*b[r*3+j];return e/2*D}),n=Math.hypot(...w);rate=Math.max(rate,n);if(w0)jolt=Math.max(jolt,Math.hypot(...w.map((e,i)=>e-w0[i]))*60);w0=w}a=b});return [rate,jolt]});
        assert.ok(m[0]>8&&m[0]<top,'kuva kääntyy liian nopeasti '+[dx,dy,...m]);assert.ok(m[1]<jolt,'kuva nykäisee '+[dx,dy,...m]);await touch.lift(0);await go(150)}
      await place(80,45);await touch.press(0,...L);await touch.slide(0,L[0]+150,L[1],160,10);let head=1;for(let i=0;i<26;i++){await go(6);head=Math.min(head,await up())}assert.ok(head<-.8,'kamera ei käynyt ympäri '+head);await touch.lift(0);await go(170);assert.ok(await up()>.95,'kamera jäi ylösalaisin '+await up());
      await place(40,50);head=1;await touch.press(0,...L);await touch.slide(0,L[0],Math.min(h-4,L[1]+110),160,10);for(let i=0;i<30;i++){await go(6);head=Math.min(head,await up())}assert.ok(head<-.7,'silmukassa kamera '+head);await touch.lift(0);await go(150);assert.ok(await up()>.95);
      // Oikea peukalo: sama liuku, asteikko 150–500. Ensin 250, uusi liuku 500, nopea alas palauttaa 150:een.
      const drag=async(dy,ms=350)=>{await touch.press(1,...R);await touch.slide(1,R[0],R[1]+dy,ms);await go(2);await touch.lift(1);await go(2);return aim()},G=await(async()=>{await place(80,42);return drag(-Math.min(230,R[1]-6))})();assert.equal(G,250,'ensimmäinen liuku '+G);
      await place(80,69);assert.equal(await drag(-Math.min(230,R[1]-6)),500);await place(80,120);await touch.press(1,R[0],R[1]-90);await touch.slide(1,R[0],R[1]+20,50,5);await go(4);assert.equal(await page.textContent('#gas b'),'150');await touch.lift(1);await go(2);assert.equal(await aim(),150,'nopea alas');
      // Kädet irti 150:ssä: pyörä vajoaa ja laskeutuu, liidin taittuu, ajo jatkuu.
      await place(5,42);let n=0;for(;n<60&&await state('!!b.wing');n++)await go(10);assert.ok(n<60,'ei laskeutunut');assert.equal(await state('!!g.boy.fall'),false,'rysähti');assert.equal(await page.getAttribute('#sail','aria-pressed'),'false');await go(50);assert.ok(await state('b.sail')<.01);assert.equal(await page.textContent('#goal'),'Vapaa ajo');assert.ok(await up()>.97);assert.ok(await aim()<=155);
      await t.close();
    }
    const t=await open(b,320,568);await t.page.tap('#free');await t.go(2);await t.layout('320 vapaa ajo');await t.page.evaluate(()=>{const {g}=karkuTila();g.zombies=[];g.bike.v=g.bike.set=43});await t.go(1);await t.layout('320 liidin');await t.page.tap('#sail');await t.go(60);await t.layout('320 lento');assert.equal(await t.state('!!b.wing'),true);await t.close();
  },
  async jalan(b){
    const t=await open(b,844,390),{page,touch,go,state,put}=t,R=[680,230],L=[150,250];
    await page.tap('#free');await go(2);await page.evaluate(()=>{karkuTila().g.zombies=[]});await put(0,1392);await go(50);
    assert.equal(await page.getAttribute('#deed','aria-label'),'Pois kyydistä');assert.equal((await page.textContent('#deed')).trim(),'');await t.shot('nappi-pois');await page.tap('#deed');await go(3);assert.equal(await state('p.on'),false);
    await go(10);assert.equal(await page.getAttribute('#deed','aria-label'),'Pyörän selkään');await t.layout('jalan');await t.shot('nappi-selkaan');
    // Iskut samoilla eleillä kuin Lautturissa.
    const strike=async(dx,dy)=>{await go(90);await touch.flick(1,...R,dx,dy);await go(1);return state('p.strike&&p.strike.key+(p.strike.side<0?"-":"")')};
    assert.match(await strike(0,0),/^(oikea|vasen)/);assert.equal(await strike(0,-60),'nousu');assert.equal(await strike(0,60),'lasku');assert.equal(await strike(64,4),'pyorre');assert.equal(await strike(-64,4),'pyorre-');
    // Piirretty maila on siinä, missä osuma lasketaan.
    for(const key of ['kaari','kaari','nousu','lasku','pyorre']){
      await go(110);const gap=await page.evaluate(key=>{const {g,view}=karkuTila(),p=g.boy;Karku.strike(g,key);let most=0,seen=0;for(let i=0;i<60;i++){window.go(1);const s=p.strike,b=view.shown.bat;if(!s||!b)continue;const w=Karku.strikes[s.key];if(s.t<w.on||s.t>w.off)continue;seen++;const l=Karku.batLine(p,s.t),n=Math.hypot(...b.d);most=Math.max(most,Math.hypot(...[0,1,2].map(k=>b.o[k]+b.d[k]/n*Karku.batLong-l.o[k]-l.d[k]*Karku.batLong)))}return [most,seen]},key);
      assert.ok(gap[1]>2&&gap[0]<.32,key+': maila piirtyy eri paikkaan '+gap);
    }
    // Osuma pysäyttää kuvan hetkeksi, irrottaa kappaleita ja jättää jäljen. Oma osuma punaa reunat.
    await go(60);const feel=await page.evaluate(()=>{const {g}=karkuTila(),p=g.boy,q=Karku.fresh('vapaa',2).zombies[0];Object.assign(q,{x:p.x+Math.sin(p.look)*1.4,z:p.z+Math.cos(p.look)*1.4,y:p.y,yaw:p.look+Math.PI,hp:2,run:0,k:1.24,state:'chase',seen:9,wake:9,pace:.01});p.yaw=p.look;g.zombies=[q];Karku.strike(g,'lasku');const step=[];for(let i=0;i<40;i++){const t=g.time;window.go(1);step.push(g.time-t)}return {slow:step.filter(n=>n<.0012).length,mid:step.filter(n=>n>=.0012&&n<.012).length,lost:q.lost,alive:q.alive}});
    assert.ok(feel.slow>=3&&feel.slow<=9&&feel.mid>=5,'pysäytys '+JSON.stringify(feel));assert.equal(feel.alive,false);assert.equal(feel.lost.head,true);await t.shot('osuma');
    await page.evaluate(()=>{const {g}=karkuTila();g.zombies=[];Karku.hurt(g,.1,0,false,[0,1])});await go(2);assert.ok(Number(await page.evaluate(()=>getComputedStyle(document.querySelector('#hurt')).opacity))>.9,'reunat');await t.shot('kipu');await go(90);assert.ok(Number(await page.evaluate(()=>getComputedStyle(document.querySelector('#hurt')).opacity))<.05,'reunat jäävät');
    // Juoksu: käsi kulkee vastakkaisen jalan tahdissa, pysyy ääriasennoissaan eikä kyynärpää nouse siiveksi.
    const arms=await page.evaluate(()=>{const {g,view}=karkuTila(),p=g.boy,real=Karku.advance;g.zombies=[];Karku.advance=(g,h,c)=>real(g,h,{...c,x:0,y:1,chase:0});window.go(60);const rows=[];for(let i=0;i<132;i++){window.go(1);const f=view.shown.body,u=[Math.sin(p.yaw),Math.cos(p.yaw)],z=a=>(a[0]-p.x)*u[0]+(a[2]-p.z)*u[1];rows.push([z(f.arms[0].c),z(f.arms[1].c),z(f.legs[0].c),z(f.legs[1].c),Math.max(...f.arms.map(a=>a.b[1]-a.a[1]))])}Karku.advance=real;return {rows,v:p.v}});
    {const col=i=>arms.rows.map(r=>r[i]),mean=a=>a.reduce((s,n)=>s+n,0)/a.length,corr=(a,b)=>{const x=mean(a),y=mean(b);let u=0,v=0,w=0;a.forEach((n,i)=>{u+=(n-x)*(b[i]-y);v+=(n-x)**2;w+=(b[i]-y)**2});return u/Math.sqrt(v*w)},R=col(0),lo=Math.min(...R),hi=Math.max(...R);
      const held=R.filter(z=>(z-lo)/(hi-lo)<.22||(z-lo)/(hi-lo)>.78).length/R.length;
      assert.ok(arms.v>5,'ei juokse');assert.ok(hi-lo>.35,'käsi ei liiku '+(hi-lo));assert.ok(corr(R,col(3))>.6&&corr(col(1),col(2))>.6,'tahti '+corr(R,col(3))+' '+corr(col(1),col(2)));assert.ok(corr(R,col(1))<-.8,'kädet eivät vuorottele');assert.ok(held>.6,'pito '+held);assert.ok(Math.max(...col(4))<.03,'kyynärpää '+Math.max(...col(4)));}
    await go(30);
    // Oikean puolen yläosa kääntää vain kameraa, nopeastikin. Alaosa vain lyö, hitaastikaan kamera ei käänny.
    const Y=[680,110];await go(90);{const a=await state('p.look');await touch.press(1,...Y);await touch.slide(1,Y[0]+90,Y[1]+8,60,4);await go(1);await touch.lift(1);await go(1);assert.equal(await state('p.strike'),null,'kamera löi');assert.ok(Math.abs(await state('p.look')-a)>.35,'kamera ei käänny')}
    for(const [dx,dy] of [[0,0],[64,0],[-64,0],[0,60],[0,-60]]){await touch.flick(1,...Y,dx,dy);await go(1);assert.equal(await state('p.strike'),null,'yläosa löi '+[dx,dy])}
    {const a=await state('p.look');await touch.press(1,...R);await wait(320);await touch.slide(1,R[0]+90,R[1],300);await go(1);await touch.lift(1);await go(1);assert.equal(await state('p.look'),a,'alaosa käänsi kameraa');assert.equal(await state('p.strike'),null);
      await touch.press(1,...R);await touch.slide(1,R[0]+70,R[1]+6,200);await touch.lift(1);await go(1);assert.equal(await state('p.strike&&p.strike.key'),'pyorre','rauhallisempi pyyhkäisy');assert.equal(await state('p.look'),a)}
    // Puolikas = kävely, reuna = juoksu.
    await touch.press(0,...L);await touch.slide(0,L[0],L[1]-28,60);await go(50);const walk=await state('p.v');await touch.slide(0,L[0],L[1]-90,60);await go(50);const run=await state('p.v');
    assert.ok(walk>.6&&walk<2.4&&run>5,'kävely '+walk+' juoksu '+run);assert.ok(await page.evaluate(()=>!document.querySelector('#stick,#pop')),'ohjaustikku tai selostusteksti näkyy');await t.shot('juoksu');await touch.lift(0);await go(40);assert.ok(await state('p.v')<.1);
    // Aseen vaihto: nappi yläkulmassa, ei peukalon tiellä, eikä se vaihda mitään kesken iskun.
    assert.equal(await page.isVisible('#ase'),true);assert.equal(await page.getAttribute('#ase','aria-pressed'),'true');await page.tap('#ase');await go(30);assert.equal(await state('p.paljas'),true);assert.equal(await page.getAttribute('#ase','aria-pressed'),'false');await t.layout('ilman asetta');
    assert.equal(await strike(0,-60),'nousu');await page.tap('#ase');await go(1);assert.equal(await state('p.paljas'),true,'vaihtui kesken iskun');await go(90);await page.tap('#ase');await go(30);assert.equal(await state('p.paljas'),false);
    // Pyörän merkki näkyy, kun pyörä on kaukana kuvassa.
    await page.evaluate(()=>{const {g}=karkuTila();g.boy.look=Math.atan2(g.bike.x-g.boy.x,g.bike.z-g.boy.z)});await go(50);assert.equal(await page.isVisible('#bikeMark'),true);
    await t.close();
  },
  async taistelu(b){
    // Piirretty terä, nyrkki ja jalka ovat siinä, missä osuma lasketaan, ja nappi mahtuu kapeimmallekin näytölle.
    for(const [query,w,h] of [['',390,844],['?aika=tuleva&hahmo=toka',320,568]]){
      const t=await open(b,w,h,true,undefined,query),{page,go,state}=t;await page.tap('#free');await go(2);await page.evaluate(()=>{const {g}=karkuTila();g.zombies=[];if(g.boy.on)Karku.act(g)});await go(60);assert.equal(await state('p.on'),false);await t.layout(w+' jalan');await t.shot('ase-'+w);
      for(const paljas of [false,true]){
        if(await state('p.paljas')!==paljas){await page.tap('#ase');await go(40)}assert.equal(await state('p.paljas'),paljas);if(paljas)await t.shot('aseeton-'+w);
        const erot=await page.evaluate(()=>{const {g,view}=karkuTila(),p=g.boy,out=[],set=Karku.sarjaOf(p);
          for(const key of [...(set.sarja||['oikea','vasen']),'nousu','lasku','pyorre',...(set.sivupotku?['sivupotku']:[])]){
            go(150);const n=(set.sarja||['oikea','vasen']).indexOf(key);if(n>=0){p.chain=n-1;p.last=g.time;Karku.strike(g,'kaari')}else Karku.strike(g,key);
            let most=0,seen=0;for(let i=0;i<80&&p.strike;i++){go(1);const s=p.strike;if(!s||!s.w.liike)continue;const jaksot=s.w.osat||[[s.w.on,s.w.off]];if(s.t<s.w.on||s.t>s.w.off)continue;
              const f=view.shown.body,W=view.shown.aseet;Karku.viivat(p,s.t).forEach((l,j)=>{if(!l)return;const tip=l.o.map((v,k)=>v+l.d[k]*l.long),d=(a)=>Math.hypot(...a.map((v,k)=>v-tip[k]));
                const real=l.laji==='tera'?(()=>{const w=W&&W[l.kasi??j];if(!w)return null;const n=Math.hypot(...w.d);return w.o.map((v,k)=>v+w.d[k]/n*l.long)})():null;if(real){seen++;most=Math.max(most,d(real))}else if(l.laji!=='maila'){seen++;most=Math.max(most,Math.min(...[...f.arms,...f.legs].map(a=>d(a.c))))}})}
            out.push([key,+most.toFixed(3),seen,!!(set[key]&&set[key].liike)])}return out});
        for(const [key,ero,n,liike] of erot)if(liike)assert.ok(n>0&&ero<.34,[query,paljas,key,ero,n].join(' ')+': piirtyy eri paikkaan');
        if(process.env.PUHU)console.log(query,paljas,JSON.stringify(erot));
      }
      if(query){
        // Ladattu sivupotku: veto alas, hetki pohjassa, liuku ylös. Irrotus peruu, nopea nykäisy alas on kirvespotku.
        const {touch}=t,R=[240,380],potku=()=>state('p.strike&&p.strike.key'),lataus=()=>state('p.lataus'),ala=async()=>{await go(90);await touch.press(1,...R);await touch.slide(1,R[0],R[1]+60,120);await go(1)};
        await ala();assert.ok(await lataus()!==null,'ei lataa');const katse=await state('p.look');await go(20);await t.shot('lataus-kesken');await go(50);assert.equal(await page.getAttribute('#lataus','class'),'valmis');await t.layout('lataus');await t.shot('lataus-valmis');assert.equal(await state('p.look'),katse,'kamera kääntyi');
        await touch.slide(1,R[0],R[1]+10,60);await go(1);assert.equal(await potku(),'sivupotku');assert.equal(await page.isVisible('#lataus'),false);await touch.lift(1);await go(8);assert.equal(await potku(),'sivupotku','irrotus potkaisi uudelleen');
        await ala();await wait(300);await go(60);await touch.lift(1);await go(2);assert.equal(await potku(),null,'irrotus potkaisi');assert.equal(await lataus(),null);
        await go(60);await touch.flick(1,...R,0,60);await go(1);assert.equal(await potku(),'lasku');
        // Kävellessä: vasen peukalo ohjaa samalla.
        await go(90);await touch.press(0,80,400);await touch.slide(0,80,340,60);await go(30);await ala();await go(60);assert.ok(await state('p.v')>1.5&&await lataus()>.8,'lataus kävellessä');await touch.slide(1,R[0],R[1],60);await go(1);assert.equal(await potku(),'sivupotku');await touch.lift(1);await touch.lift(0);
        await go(90);await page.keyboard.down('Digit2');await go(60);await page.keyboard.up('Digit2');await go(1);assert.equal(await potku(),'sivupotku','näppäin');await go(90);await page.keyboard.press('Digit2');await go(1);assert.equal(await potku(),'lasku','lyhyt näppäin');
      }
      await t.close();
    }
  },
  async ikkunat(b){
    for(const [w,h] of [[844,390],[667,320],[390,844],[320,568]]){
      const t=await open(b,w,h),{page,go,state,touch}=t,label=w+'×'+h;
      await t.layout(label+' koti');await t.shot(label+'-koti');
      await page.tap('#crowd [data-n="3"]');assert.equal(await page.getAttribute('#crowd [data-n="3"]','aria-pressed'),'true');
      await page.tap('#guide');await go(1);await t.layout(label+' ohje');assert.match(await page.textContent('#info'),/Kaari/);await t.shot(label+'-ohje');
      await touch.press(0,4,h/2);await touch.lift(0);await wait(30);assert.equal(await state('s.mode'),'home','ulkopuolinen napautus');
      await page.tap('#tuneHome');await go(1);await t.layout(label+' säädöt');await page.evaluate(()=>{const e=document.querySelector('#t-distance');e.value=5;e.dispatchEvent(new Event('input',{bubbles:true}))});
      for(const [id,v] of [['flySteer',2],['flyFollow',5],['flyTilt',1]])await page.evaluate(([id,v])=>{const e=document.querySelector('#t-'+id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},[id,v]);assert.equal(await state('s.prefs.steer'),3,'maan herkkyys muuttui');assert.equal(await page.textContent('#tuneFly'),'Lentäminen');await page.tap('#flipSound');await page.tap('#actions button');
      await page.tap('#escape');await go(3);assert.equal(await state('g.level'),3);await t.layout(label+' peli');assert.equal(await page.textContent('#goal'),'Silta');assert.match(await page.textContent('#goalInfo'),/pimeään 3:3\d/);await t.shot(label+'-peli');
      await page.tap('#pause');await go(1);assert.equal(await state('s.mode'),'pause');await t.layout(label+' tauko');await t.shot(label+'-tauko');
      const top=await page.evaluate(()=>{const r=document.querySelector('#actions button').getBoundingClientRect();const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e.textContent});assert.equal(top,'Jatka');
      const time=await state('g.time');await go(20);assert.equal(await state('g.time'),time,'aika kulkee tauolla');
      await page.tap('#help');await go(1);await page.tap('#actions button');await go(1);assert.equal(await state('s.mode'),'pause');
      await touch.press(0,3,h-3);await touch.lift(0);await wait(30);assert.equal(await state('s.mode'),'play');
      await page.reload();await go(2);assert.deepEqual(await state('[s.prefs.distance,s.store.level,s.store.sound,s.prefs.flySteer,s.prefs.flyFollow,s.prefs.flyTilt]'),[5,3,false,2,5,1],'säädöt eivät säily');
      await t.close();
    }
    // Rikkinäinen tallenne ei estä avaamista.
    for(const bad of ['{','{"prefs":{"steer":99},"level":"x","saved":{"level":7},"best":null}','null']){const t=await open(b,844,390,true,bad);assert.equal(await t.state('s.prefs.steer'),3);assert.deepEqual(await t.state('[s.prefs.flySteer,s.prefs.flyFollow,s.prefs.flyTilt]'),[3,3,3]);assert.equal(await t.state('s.mode'),'home');await t.close()}
  },
  async tietokone(b){
    const t=await open(b,1440,900,false),{page,go,state,put}=t,key=async(k,n)=>{await page.keyboard.down(k);await go(n);await page.keyboard.up(k)};
    await t.layout('tietokone');await t.shot('tietokone');
    await page.click('#escape');await go(2);await page.evaluate(()=>{karkuTila().g.zombies=[]});await put(0,1392,0);
    await key('w',90);assert.ok(await state('b.v')>8);await page.keyboard.down('w');await key('d',20);await page.keyboard.up('w');await put(0,1392,18);await key('s',50);assert.ok(await state('b.v')<9);
    assert.equal(await page.isVisible('#sail'),false);await page.keyboard.press('r');await go(1);assert.equal(await state('!!b.wing'),false,'liidin paossa');await key('s',120);await put(0,1392,0);await go(2);await page.keyboard.press('f');await go(2);assert.equal(await state('p.on'),false);await page.keyboard.press('Space');await go(1);assert.ok(await state('!!p.strike'));await go(60);await page.keyboard.press('f');await go(60);assert.equal(await state('p.on'),true);
    // Liidin näppäimillä vapaassa ajossa: R avaa, K nostaa, Shift + D kiertää.
    {const f=await open(b,1280,800,false);await f.page.click('#free');await f.go(2);await f.page.evaluate(()=>{karkuTila().g.zombies=[]});await f.layout('tietokone vapaa');await f.page.keyboard.press('r');await f.go(1);assert.equal(await f.state('!!b.wing'),false,'nousi paikaltaan');await f.page.evaluate(()=>{const b=karkuTila().g.bike;Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264),yaw:4.42,v:43,set:43})});await f.go(1);await f.page.keyboard.press('r');await f.go(100);assert.equal(await f.state('!!b.wing'),true);await f.page.keyboard.down('k');await f.go(60);await f.page.keyboard.up('k');assert.ok(await f.state('b.y-Maa.ground(b.x,b.z)')>8);
    await f.page.evaluate(()=>{const b=karkuTila().g.bike;b.y=Maa.ground(b.x,b.z)+80});await f.page.keyboard.down('Shift');await f.page.keyboard.down('d');await f.go(30);assert.ok(await f.state('Math.abs(b.wing.steer)')>1.3);await f.page.keyboard.up('d');await f.page.keyboard.up('Shift');await f.page.click('#sail');await f.go(1);assert.equal(await f.state('!!b.wing'),false);await f.close()}
    // Tallennuspiste sillan jälkeen, sola, paras aika ja jatko.
    await page.evaluate(()=>{const s=karkuTila();window.bridge=Karku.checkpoint});await put(0,await page.evaluate(()=>window.bridge)-6,16);await go(90);assert.equal(await state('g.phase'),'sola');assert.equal(await state('s.store.saved.level'),2);await go(12);assert.equal(await page.textContent('#goal'),'Sola');
    await page.keyboard.press('Escape');assert.equal(await state('s.mode'),'pause');await page.click('#actions button:last-child');await go(1);assert.equal(await page.isVisible('#resumeSaved'),true);await t.layout('koti ja jatko');await t.shot('jatko');
    await page.click('#resumeSaved');await go(2);assert.ok(Math.abs(await page.evaluate(()=>Maa.main[Maa.nearest(Maa.main,karkuTila().g.bike.x,karkuTila().g.bike.z)].s-window.bridge))<14);
    await page.evaluate(()=>{karkuTila().g.zombies=[]});await put(0,await page.evaluate(()=>Maa.goal.s-8),14);await go(200);assert.equal(await state('s.mode'),'end');assert.equal(await page.textContent('#heading'),'Solan yli!');assert.ok(await state('s.store.best[2]>0'));assert.equal(await state('s.store.saved'),null);await t.layout('voitto');await t.shot('voitto');
    // Lauma sai kiinni.
    await page.click('#actions button');await go(2);await page.evaluate(()=>{Karku.hurt(karkuTila().g,2,0)});await go(200);assert.equal(await page.textContent('#heading'),'Lauma sai kiinni');await page.keyboard.press('Escape');await go(1);assert.equal(await state('s.mode'),'home');
    await t.close();
  },
  async kamera(b){
    // Vartioi kameran viivettä: kuinka monta astetta kamera on jäljessä, kun ohjaus on pohjassa, ja kuinka nopeasti se ottaa kiinni.
    // Luvut ovat Emilin hyväksymiä. Älä korjaa lukua, vaan muutos.
    const t=await open(b,844,390,false),{page,go,state,put}=t,deg=180/Math.PI,row={};
    await page.click('#free');await go(2);
    const lag=async who=>Math.abs(await page.evaluate(k=>{const s=karkuTila(),a=(k==='jalan'?s.g.boy.yaw:s.g.bike.yaw)-s.view.yaw;return Math.atan2(Math.sin(a),Math.cos(a))},who))*deg;
    const calm=()=>page.evaluate(()=>{const g=karkuTila().g;g.zombies=[];g.boy.hp=1});
    await calm();await put(0,1392,20);await page.evaluate(()=>{karkuTila().g.bike.set=20});await go(40);await put(0,1392,20);await page.evaluate(()=>karkuTila().view.reset());await go(4);
    await page.keyboard.down('ArrowRight');for(const n of [15,30,60]){await go(n===15?15:n/2);row['ajo '+n/60+' s']=await lag('ajo')}await page.keyboard.up('ArrowRight');await go(30);row['ajo irrotus 0.5 s']=await lag('ajo');
    await page.evaluate(()=>{const s=karkuTila(),g=s.g,q=g.bike;Object.assign(q,{x:208,z:-264,y:Maa.ground(208,-264),yaw:4.42,v:42,set:42,down:null});Object.assign(g.boy,{on:true,fall:null,x:q.x,y:q.y,z:q.z,yaw:q.yaw});Karku.glide(g)});await go(90);
    await page.evaluate(()=>{const q=karkuTila().g.bike;Object.assign(q,{x:208,z:-264,y:Maa.ground(208,-264)+60});karkuTila().view.reset()});await go(4);
    await page.keyboard.down('ArrowRight');for(const n of [30,60,120]){await go(n===30?30:n/2);row['lento '+n/60+' s']=await lag('lento')}await page.keyboard.up('ArrowRight');await go(60);row['lento irrotus 1 s']=await lag('lento');
    if(process.env.MITTAA)console.log(row);
    const good={'ajo 0.25 s':3.76,'ajo 0.5 s':9.92,'ajo 1 s':14.69,'ajo irrotus 0.5 s':4.70,'lento 0.5 s':3.05,'lento 1 s':11.94,'lento 2 s':17.79,'lento irrotus 1 s':7.07};
    for(const [k,v] of Object.entries(good))assert.ok(Math.abs(row[k]-v)<=Math.max(.6,v*.03),'kameran viive '+k+': '+row[k].toFixed(2)+'°, hyväksytty '+v+'°');
    await t.close();
  },
  async ajat(b){
    // Keskeneräinen aika ja hahmo avautuvat vain osoitteesta, eikä kokeilu koske tallennettuihin aikoihin.
    const kept=JSON.stringify({v:1,prefs:{steer:3},level:2,sound:false,best:{2:123.4},saved:null}),t=await open(b,844,390,true,kept,'?aika=tuleva&hahmo=toka'),{page,go,state,put}=t;
    assert.equal(await state('g.aika'),'tuleva');assert.equal(await state('p.kortti.tunnus'),'toka');assert.equal(await state('s.view.aika'),'tuleva');
    const heavy=async age=>{for(const [name,road,s] of [['kylä',0,1010],['metsäpolku',3,250],['serpentiini',0,1500]]){await put(road,s,12);await go(12);const [calls,tris]=await page.evaluate(()=>{const g=karkuTila().g;let c=0,n=0;for(let i=0;i<30;i++){g.boy.hp=1;window.calls=window.tris=0;window.go(1);c=Math.max(c,window.calls);n=Math.max(n,window.tris)}return [c,n]});
      console.log('    '+(age+' '+name).padEnd(20)+calls+' kutsua, '+Math.round(tris/1000)+' tuhatta kolmiota');assert.ok(calls<310&&tris<580000,age+' '+name+' '+calls+' '+tris);await page.evaluate(()=>{const g=karkuTila().g;if(!g.boy.on){Object.assign(g.boy,{on:true,fall:null,up:null,mount:0});g.bike.down=null}})}};
    await page.tap('#escape');await go(3);await t.layout('tulevaisuus');await t.shot('tulevaisuus');await heavy('tuleva');
    await page.evaluate(()=>{karkuTila().g.zombies=[]});await put(0,await page.evaluate(()=>Maa.goal.s-8),14);await go(200);assert.equal(await state('s.mode'),'end');assert.equal(await page.evaluate(()=>localStorage.getItem('karku:v1')),kept,'kokeilu muutti tallennusta');await t.close();
    // Ilman osoitteen lisää peli on nykyinen. Aika voi vaihtua kesken pelin: paikka ja vauhti säilyvät.
    const u=await open(b,844,390,true,null,'?aika=joku&hahmo=joku');assert.equal(await u.state('g.aika'),'nyky');assert.equal(await u.state('p.kortti.tunnus'),'eka');await u.close();
    const n=await open(b,844,390);assert.equal(await n.state('g.aika'),'nyky');await n.page.tap('#free');await n.go(2);await n.page.evaluate(()=>{karkuTila().g.zombies=[]});await n.put(0,1392,14);await n.go(5);const a=await n.state('[b.x,b.z]');
    await n.page.evaluate(()=>{karkuTila().view.valmistele('tuleva')});assert.equal(await n.page.evaluate(()=>Maa.aika),'nyky');await n.page.evaluate(()=>Karku.aikaan(karkuTila().g,'tuleva'));await n.go(1);assert.equal(await n.state('s.view.aika'),'tuleva');const c=await n.state('[b.x,b.z]');assert.ok(Math.hypot(a[0]-c[0],a[1]-c[1])<1);
    await n.page.evaluate(()=>Karku.aikaan(karkuTila().g,'nyky'));await n.go(1);assert.equal(await n.state('s.view.aika'),'nyky');await n.close();
  },
  async kuorma(b){
    // Ruudun oma laskenta ilman näytönohjainta ja piirron määrä reitin raskaimmissa kohdissa.
    const t=await open(b,844,390),{page,go,put}=t;await page.tap('#escape');await go(2);
    const rows=[];for(const [name,s,v] of [['lähtö',60,18],['pelto',560,24],['kylä',1010,14],['silta',1240,12],['serpentiini',1900,16]]){
      await put(0,s,v);await go(20);
      rows.push([name,...await page.evaluate(()=>{const g=karkuTila().g;g.boy.hp=1;const one=[];let calls=0,tris=0;for(let i=0;i<60;i++){window.calls=window.tris=0;const t=performance.now();window.go(1);one.push(performance.now()-t);calls=Math.max(calls,window.calls);tris=Math.max(tris,window.tris)}one.sort((a,b)=>a-b);return [one[30],one[56],calls,tris]})]);
      await page.evaluate(()=>{const g=karkuTila().g;if(!g.boy.on){Object.assign(g.boy,{on:true,fall:null,up:null,mount:0});g.bike.down=null}});
    }
    // Raskain hetki: kaukaisin kamera, iso lauma ja osumia jatkuvasti.
    await put(0,560,0);rows.push(['lauma',...await page.evaluate(()=>{const s=karkuTila(),g=s.g,P=g.boy;s.prefs.distance=5;g.zombies=g.zombies.filter(q=>q.alive).slice(0,34);g.zombies.forEach((q,i)=>{const a=P.look+((i*2.399)%2.2-1.1),d=4+i*.8;q.x=P.x+Math.sin(a)*d;q.z=P.z+Math.cos(a)*d;q.y=Maa.ground(q.x,q.z,900);q.state='chase';q.wake=99;q.pace=.02});window.go(20);const one=[];let calls=0,tris=0;for(let i=0;i<60;i++){P.hp=1;if(i%8===0)s.view.events([{k:'mailaosuma',q:g.zombies[i%30],x:P.x+1,y:P.y+1,z:P.z+1,dx:1,dz:0,power:1,why:'pyora',speed:20,kill:true}],g);window.calls=window.tris=0;const t=performance.now();window.go(1);one.push(performance.now()-t);calls=Math.max(calls,window.calls);tris=Math.max(tris,window.tris)}one.sort((a,b)=>a-b);return [one[30],one[56],calls,tris]})]);
    for(const [n,mid,high,calls,tris] of rows)console.log('    '+n.padEnd(12)+mid.toFixed(1)+' ms, 95 % '+high.toFixed(1)+' ms, '+calls+' kutsua, '+Math.round(tris/1000)+' tuhatta kolmiota');
    for(const [n,mid,,calls,tris] of rows){assert.ok(mid<8,n+' '+mid);assert.ok(calls<310,n+' kutsuja '+calls);assert.ok(tris<560000,n+' kolmioita '+tris)}
    await t.close();
  }
};
(async()=>{
  await new Promise(r=>host.listen(0,'127.0.0.1',r));
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{for(const [name,f] of Object.entries(parts))if(!process.env.OSA||process.env.OSA===name){await f(b);console.log('ok  selain: '+name)}}
  finally{await b.close();host.close()}
})().catch(e=>{console.error('VIRHE selain '+(process.env.OSA||'')+': '+(e.stack||e).toString().slice(0,900));process.exit(1)});
