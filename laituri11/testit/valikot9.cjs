// WEBKIT=1 SHOTS=/tmp/valikot node testit/valikot9.cjs
// Käytä LIVE=1 julkaistun pelin kokeeseen. Pelikello etenee ruutu kerrallaan.
// Avaa peli tavallisesta aloitusvalikosta. Ei muutoksia pelin tallennustietoihin testin ulkopuolelta.
'use strict';
const assert=require('node:assert/strict'),pw=require('playwright'),path=require('node:path');
const {WEBKIT,CHROMIUM,SHOTS,LIVE,SIZES='320x568,390x844,430x932,844x390,932x430,820x1180,1280x800',CITY='hki'}=process.env;
const url=LIVE?'https://kasibanaani.github.io/P-iv-kartta/laituri11/':'https://peli.test/laituri11/';
const city={hki:'Helsinki',tre:'Tampere',jyv:'Jyväskylä'}[CITY],key='laituri11:koe:'+CITY+':v1';
const sizes=SIZES.split(',').map(s=>{const [width,height]=s.split('x').map(Number);return {width,height}});
(async()=>{
 const kit=WEBKIT==='1',b=await (kit?pw.webkit:pw.chromium).launch(kit?{executablePath:pw.webkit.executablePath()}:{executablePath:CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']});
 const p=await b.newPage({viewport:sizes[0],hasTouch:true,isMobile:true});
 p.setDefaultTimeout(195000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 let screen='start',mouse=false;
 const tap=async loc=>mouse?loc.click():loc.tap();
 const id=q=>tap(p.locator(q)),button=name=>tap(p.getByRole('button',{name,exact:true}).first());
 const at=(x,y)=>mouse?p.mouse.click(x,y):p.touchscreen.tap(x,y);
 const shot=async name=>{if(SHOTS&&(!process.env.FEW||['fail','bar','pause','pack'].includes(name)))await p.screenshot({path:SHOTS+'-'+screen+'-'+name+'.png'})};
 const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lautturi:ohjaus:1')));
 const story=()=>p.evaluate(()=>localStorage.getItem('laituri11:v1'));
 const frame=()=>p.evaluate(()=>{nextFrame(window.tm=(window.tm||performance.now()+90)+45)});
 const turn=async sz=>{
   if(p.viewportSize().width===sz.width&&p.viewportSize().height===sz.height)return;
   await p.setViewportSize(sz);
   await p.waitForFunction(s=>innerWidth===s.width&&innerHeight===s.height,sz);
   // Anna selaimen viimeistellä koonvaihto ennen kuin otat kuvan WebGL-pinnasta.
   await p.evaluate(async()=>{
     for(let i=0;i<3;i++)await new Promise(done=>requestAnimationFrame(()=>{
       nextFrame(window.tm+=12);done()
     }))
   })
 };
 const outside=async (sel='#veil',x=6,y=p.viewportSize().height-42)=>{
   const n=await p.evaluate(()=>window.padEvents);
   await at(x,y);await p.locator(sel).waitFor({state:'hidden',timeout:30000});
   assert.equal(await p.evaluate(()=>window.padEvents),n,'taustatapahtuma pääsi peliin')
 };
 const fit=async q=>{
   const status=await p.locator(q).evaluate(e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]);
   assert(status[0]>0&&status[1]<=status[0]+1,q+' ylittää leveyden '+status);return status
 };
 const controls=async(atStart=true)=>{
   const boxes=await p.evaluate(()=>[...document.querySelectorAll('#bar button')].filter(e=>e.offsetWidth).map(e=>{
     const {left:x,top:y,width:w,height:h}=e.getBoundingClientRect();return {id:e.id,x,y,w,h,hit:e.contains(document.elementFromPoint(x+w/2,y+h/2))}
   }));
   const {width,height}=p.viewportSize(),bag=boxes.find(a=>a.id==='bag');
   const required=['bag','drive','ride','pause','mini','turn'];
   if(atStart)required.push('talk');
   for(const name of required)assert(boxes.some(x=>x.id===name),name);
   for(const [i,a] of boxes.entries()){
     assert(a.x>=-1&&a.y>=-1&&a.x+a.w<=width+1&&a.y+a.h<=height+1&&a.hit&&a.h>=42,JSON.stringify(a));
     for(const c of boxes.slice(i+1))assert(a.x+a.w<=c.x||c.x+c.w<=a.x||a.y+a.h<=c.y||c.y+c.h<=a.y,JSON.stringify([a,c]))
   }
   if(width<=height){assert(bag.x>35&&bag.x+bag.w<width/2);assert(height-bag.y-bag.h<=45)}
   else{assert(width-bag.x-bag.w<=70);assert(bag.y+bag.h/2<height*.59)}
   const corners=await p.evaluate(()=>[14,innerWidth-14].map(x=>document.elementFromPoint(x,innerHeight-36)?.id));
   assert.deepEqual(corners,['pad','pad'],'Alakulmat kuuluvat pelieleille');
   return boxes
 };
 try{
   if(!LIVE)await p.route(url+'**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname.slice('/laituri11/'.length)||'index.html')}));
   await p.addInitScript(()=>{
     const raf=window.requestAnimationFrame.bind(window);
     window.requestAnimationFrame=f=>f.name==='tick'?(window.nextFrame=f,0):raf(f);
     window.padEvents=0;
     document.addEventListener('DOMContentLoaded',()=>{
       for(const ev of ['pointerdown','pointerup','click'])document.getElementById('pad').addEventListener(ev,()=>padEvents++,true);
       const mod=globalThis.LautturiBotit,create=mod.create;
       mod.create=(s,...args)=>{window.sim=s;return create(s,...args)}
     })
   });
   await p.goto(url);await p.waitForSelector('#free:enabled');
   await id('#free');await fit('#picker');await shot('areas');await outside('#picker');
   await id('#write');await outside('#picker');await p.waitForSelector('#title:visible');
   const prior=await story();await id('#free');await button(city);await id('#pickStart');
   await p.waitForSelector('#bag:visible');await p.waitForFunction(()=>window.sim&&window.nextFrame);await frame();await frame();
   console.log('OK aloitus, Tarina ja Vapaa',p.url());
   for(const sz of sizes){
     screen=sz.width+'x'+sz.height;mouse=sz.width>=1100;
     await turn(sz);
     await shot('bar');const boxes=await controls();
     // Varataan tila myös tilanteelle, jossa neljäs toiminto on tarjolla.
     const original=await p.evaluate(()=>{const e=document.querySelector('#use'),o=[e.hidden,e.textContent];e.textContent='Sisään · Kahvila';e.hidden=false;return o});
     await controls();await p.evaluate(([hidden,text])=>{const e=document.querySelector('#use');e.hidden=hidden;e.textContent=text},original);
     console.log('OK',screen,mouse?'hiiri':'kosketus',boxes.map(a=>a.id+' '+[a.x,a.y,a.w,a.h].map(Math.round).join('/')).join(' '));
     await id('#bag');await fit('#pack');await shot('pack');
     const car=boxes.find(x=>x.id==='drive');
     const [outX,outY]=await p.evaluate(({x,y,w,h})=>{for(let dx=2;dx<w;dx+=5)for(let dy=2;dy<h;dy+=5)if(x+dx>=innerWidth/2&&document.elementFromPoint(x+dx,y+dy)?.id==='packShade')return [x+dx,y+dy];return [innerWidth-5,innerHeight-10]},car);
     await outside('#pack',outX,outY);
     assert(!await p.isVisible('#speed'));
     await id('#bag');await outside('#pack',sz.width-6,sz.height-32);
     await id('#pause');const menu=await fit('#panel');await shot('pause');await outside();
     await id('#pause');await button('Ohjaus ja asetukset');await fit('#panel');await shot('settings');
     const opt=p.locator('#body .row button').nth(1),was=(await data())?.shake??await p.evaluate(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
     await tap(opt);assert.equal((await data()).shake,!was);
     await outside('#veil',sz.width-7,sz.height-40);assert.equal((await data()).shake,!was);
     await id('#mini');await fit('#panel');await shot('map');await outside();
     await id('#talk');await fit('#panel');assert(await p.isVisible('.visage'));await shot('meeting');await outside();
     console.log('OK',screen,'reppu, tauko',menu,'asetukset, kartta, kohtaaminen');
     if(sz===sizes.at(-1)){
       mouse=false;screen='first';await turn(sizes[0]);
       await controls();
       await id('#pause');await button('Päiväkirja');await outside();
       await id('#mini');await button('Ovet ja kulku');await outside();
       await id('#bag');await id('[data-kit="linko"]');await frame();
       const xy=await p.evaluate(()=>[sim.P.x,sim.P.z,sim.P.cd,sim.gear.item().kind]);
       await id('#bag');await outside('#pack',sizes[0].width-6,sizes[0].height-20);
       await id('#pause');await outside();await frame();
       assert.deepEqual(await p.evaluate(()=>[sim.P.x,sim.P.z,sim.P.cd,sim.gear.item().kind]),xy);
       assert.equal(xy[3],'linko');assert(await p.evaluate(()=>!sim.attack&&!sim.want&&!sim.aim&&!sim.P.cd));
       await id('#bag');await id('[data-kit="maila"]');await frame();
       await id('#ride');await frame();assert(await p.evaluate(()=>sim.trip.cycling()));await id('#ride');await frame();
       assert(await p.evaluate(()=>!sim.trip.cycling()));
       // Pyörältä jäädään sen luo. Kävele takaisin auton painikkeen ulottuville.
       if(!await p.isVisible('#drive')){
         await p.keyboard.down('a');
         for(let i=0;i<14&&!await p.isVisible('#drive');i++)await frame();
         await p.keyboard.up('a');
       }
       assert(await p.isVisible('#drive'),'Nouse autoon');await controls(false);
       await id('#drive');await frame();assert(await p.isVisible('#speed'));await id('#drive');await frame();
       assert(!await p.isVisible('#speed'));await p.reload();await p.waitForSelector('#bag:visible');await frame();
       assert.equal((await data()).shake,!was);assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);assert.equal(await story(),prior);
       console.log('OK pyörä, auto, heittoesto, asetukset latauksen jälkeen, V1 ja tarinan eristys')
     }
   }
   assert.deepEqual(errors,[]);console.log('OK',b.browserType().name(),sizes.length)
 }catch(e){await shot('fail').catch(()=>{});throw e}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
