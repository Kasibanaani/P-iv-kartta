'use strict';
// Avaa saman sivun kuin pelaaja. Ohjaus tulee selaimen kosketus- ja näppäintapahtumista.
// Ruutukelloa tahdistetaan ja piirtokutsut ohitetaan, jotta testi ei riipu koneen nopeudesta. KUVAT=<kansio> tallentaa kuvat.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const entry=fs.readFileSync(process.env.PELI||path.resolve(__dirname,'../index.html')),shots=process.env.KUVAT;
const host=http.createServer((q,r)=>{if(q.url.split('?')[0]!=='/ajopeli/'){r.writeHead(404);r.end();return}r.setHeader('content-type','text/html;charset=utf-8');r.end(entry)});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function selain(tehtava){
  await new Promise(r=>host.listen(0,'127.0.0.1',r));
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{await tehtava(b)}finally{await b.close();host.close()}
}
// muisti: {avain: teksti} selaimen muistiin ennen sivun avausta.
// rata ja kone lisätään tallennukseen, ellei siinä jo ole niitä. rata null: sivu saa valita itse.
async function open(b,w,h,{mobile=true,muisti={},tarkkuus=mobile?2:1,rata='laakso',kone='pyora'}={}){
  if(rata)muisti={...muisti,'ajopeli:v1':JSON.stringify({rata,kone,...JSON.parse(muisti['ajopeli:v1']||'{"v":1}')})};
  const context=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:tarkkuus}),page=await context.newPage(),errors=[];
  page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))errors.push(m.text())});
  await page.addInitScript(value=>{
    if(!sessionStorage.alustettu){sessionStorage.alustettu=1;for(const k in value)localStorage.setItem(k,value[k])}
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='tick'?(window.paint=f,1):raf(f);
    window.stamp=1;window.quiet=!value.piirra;window.calls=0;window.tris=0;
    const G=WebGL2RenderingContext.prototype;
    for(const f of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const real=G[f];G[f]=function(...v){window.calls++;window.tris+=(f.startsWith('drawE')?v[1]:v[2])/3*(f.endsWith('Instanced')?v.at(-1):1);if(!window.quiet)real.apply(this,v)}}
    window.go=(n,each)=>{for(let i=0;i<n;i++){window.paint(window.stamp+=1000/60);if(each&&each(ajoTila())===false)break}};
    // Pelaaja ajaa botin ohjauksella kohtaan s tai kunnes kisa päättyy. Piirtoa ei tehdä.
    window.autolla=(s,botti='punainen')=>{const {k}=ajoTila(),q=k.pelaaja;q.botti=Kisa.tavat[botti];let n=0;while((q.s<s||!q.g.boy.on)&&q.aika===null&&n++<120*400){Kisa.advance(k,1/120,{});for(const e of k.kuskit)e.g.events.length=0;k.events.length=0}q.botti=null;q.g.bike.set=q.o.set};
    // Pelaaja paikalleen reitille: s metriä reittiä, vauhti ja sivuetäisyys.
    window.vie=(s,v=0,e=0)=>{const {k,view}=ajoTila(),q=k.pelaaja,g=q.g,b=g.bike,p=Kisa.piste(s);if(k.t<0){k.t=0;k.tila='ajo'}
      Object.assign(b,{x:p.x+p.dz*e,z:p.z-p.dx*e,yaw:Math.atan2(p.dx,p.dz),v,slide:0,drift:0,steer:0,lean:0,roll:0,vy:0,wobble:0,air:false,down:null});b.y=Maa.ground(b.x,b.z);Object.assign(g.boy,{on:true,fall:null,up:null,mount:0,x:b.x,y:b.y,z:b.z,yaw:b.yaw,look:b.yaw});
      q.i=p.i;q.s=s;q.ohi=false;q.ulkona=q.jumissa=0;q.portti=Maa.reitti.portit.filter(x=>x<s).length;view.reset()};
  },{...muisti,...(shots?{piirra:'1'}:{})});
  const osoite='http://127.0.0.1:'+host.address().port+'/ajopeli/';
  await page.goto(osoite);assert.equal(await page.isVisible('#problem'),false);
  const cdp=await context.newCDPSession(page),down={};
  const send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:Object.entries(down).map(([id,p])=>({id:Number(id),x:p[0],y:p[1]}))});
  const touch={press:(id,x,y)=>{down[id]=[x,y];return send('touchStart')},to:(id,x,y)=>{down[id]=[x,y];return send('touchMove')},lift:id=>{delete down[id];return send('touchEnd')}};
  // Tasainen veto annetussa ajassa.
  touch.slide=async(id,x,y,ms=160,n=8)=>{const [a,c]=down[id];for(let i=1;i<=n;i++){await touch.to(id,a+(x-a)*i/n,c+(y-c)*i/n);await wait(ms/n)}};
  const go=n=>page.evaluate(k=>window.go(k),n),state=f=>page.evaluate(src=>{const s=ajoTila();return new Function('s','k','g','b','p','return '+src)(s,s.k,s.g,s.g.bike,s.g.boy)},f);
  const vie=(...a)=>page.evaluate(a=>window.vie(...a),a),autolla=(...a)=>page.evaluate(a=>window.autolla(...a),a);
  // Paikka laakson tiellä (tien numero ja metrit) ilman reittiä: ohjain- ja lentotestit käyttävät samoja kohtia kuin Karku.
  const put=(road,at,v=0,e=0)=>page.evaluate(([road,at,v,e])=>{const s=ajoTila(),g=s.g,b=g.bike,q=Maa.lineY(Maa.roads[road].line,at);b.x=q.x+q.dz*e;b.z=q.z-q.dx*e;b.y=Maa.ground(b.x,b.z);b.yaw=Math.atan2(q.dx,q.dz);b.v=v;Object.assign(g.boy,{x:b.x,y:b.y,z:b.z,yaw:b.yaw,look:b.yaw});s.view.reset()},[road,at,v,e]);
  const shot=async n=>{if(!shots)return;await page.evaluate(()=>{window.quiet=false;window.go(1)});await page.screenshot({path:path.join(shots,n+'.png')});await page.evaluate(()=>{window.quiet=true})};
  // Kosketusalue vähintään 44 px (säätöruudukon rivi 42), napit ruudulla eivätkä toistensa päällä, tekstit mahtuvat.
  const layout=async label=>{
    const list=await page.evaluate(()=>[...document.querySelectorAll('button,input')].filter(e=>e.offsetParent&&!e.disabled).map(e=>{const r=e.getBoundingClientRect();return {id:e.id||e.textContent.trim().slice(0,14)||e.parentElement.dataset.k+e.dataset.n,x:r.x,y:r.y,w:r.width,h:r.height,panel:!!e.closest('.panel'),sticky:!!e.closest('.actions,.head'),ruutu:!!e.closest('.tr')}}));
    const [w,h]=await page.evaluate(()=>[innerWidth,innerHeight]);
    for(const r of list){assert.ok(r.h>=(r.ruutu?41.5:43.5)&&r.w>=43.5,label+': '+r.id+' '+r.w.toFixed(0)+'×'+r.h.toFixed(0));assert.ok(r.x>=-.5&&r.x+r.w<=w+.5,label+': '+r.id+' yli reunan');if(!r.panel||r.sticky)assert.ok(r.y>=-.5&&r.y+r.h<=h+.5,label+': '+r.id+' ruudun ulkopuolella')}
    for(const l of [list.filter(r=>!r.panel),list.filter(r=>r.panel&&!r.sticky)])for(const a of l)for(const c of l)if(a!==c)assert.ok(a.x+a.w<=c.x+.6||c.x+c.w<=a.x+.6||a.y+a.h<=c.y+.6||c.y+c.h<=a.y+.6,label+': '+a.id+' ja '+c.id+' päällekkäin');
    const cut=await page.evaluate(()=>[...document.querySelectorAll('.actions button,.head button,h2,#race,#speedBox,.choice,.tr>span,.results td')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim().slice(0,30)));assert.deepEqual(cut,[],label+': teksti ei mahdu');
    const r=await page.evaluate(()=>{const a=document.querySelector('#race').getBoundingClientRect(),b=document.querySelector('#rightBox').getBoundingClientRect();return a.width&&b.width?b.x-a.right:9});assert.ok(r>=4,label+': yläreunan tiedot päällekkäin '+r);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+': vaakavieritys');
  };
  await go(2);await page.evaluate(()=>{window.quiet=true});
  return {page,touch,go,state,vie,put,autolla,shot,layout,errors,w,h,osoite,close:async()=>{assert.deepEqual(errors,[]);await context.close()}};
}
module.exports={selain,open,wait,assert};
