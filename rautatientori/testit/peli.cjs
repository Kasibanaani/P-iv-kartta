const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
 try{
 for(const width of [390,320]){
 const p=await browser.newPage({viewport:{width,height:width===390?844:568},hasTouch:true,isMobile:true});
 p.setDefaultTimeout(4500);
 const errors=[];p.on('pageerror',err=>{errors.push(err.message);console.error(err)});
 await p.route('https://peli.test/**',r=>{let file=new URL(r.request().url()).pathname.slice(1)||'index.html';if(file.includes('..')||!fs.existsSync(file))return r.abort();return r.fulfill({path:path.resolve(file)})});
 const shot=async n=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+n+width+'.jpg',quality:90})};
 await p.goto('https://peli.test/');
 await shot('alku');await p.tap('#start');await p.waitForTimeout(300);await shot('torilla');
 assert(await p.evaluate(()=>document.body.scrollWidth===innerWidth));
 await p.tap('#menu');await shot('tauko');await p.tap('#back');
 await p.evaluate(()=>{player.x=4;player.y=0;yaw=Math.PI/2;display()});await p.waitForTimeout(180);await shot('kone');
 await p.evaluate(()=>{player.x=-7;player.y=-5;yaw=0;opts.pitch=15;display()});await p.waitForTimeout(130);await shot('matala');
 assert(await p.evaluate(()=>Math.abs(originY/H-.615)<.02));
 await p.evaluate(()=>{opts.pitch=34;create();display()});
 const session=await p.context().newCDPSession(p);
 const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
 const point=async(sel,id=1,dx=0,dy=0)=>{const b=await p.locator(sel).boundingBox();return {x:b.x+b.width*(.5+dx),y:b.y+b.height*(.5+dy),id}};
 const finger=await point('#stick',1,.48,0),ctr=await point('#cam',2);
 await send('touchStart',finger);await p.waitForTimeout(330);assert(await p.evaluate(()=>yaw===0&&strength>.8&&player.x>-6.7));
 await send('touchStart',finger,ctr);await send('touchEnd',ctr);await p.waitForTimeout(650);
 assert(await p.evaluate(()=>Math.abs(yaw-Math.PI/2)<.01&&strength>.7));await send('touchEnd');
 const startShot=await point('#fire',2);
 await send('touchStart',startShot);await send('touchMove',{...startShot,x:startShot.x-45});await p.waitForTimeout(100);
 assert(await p.evaluate(()=>shots.length>0&&shots.every(b=>Math.abs(b.a)<.01)));
 await send('touchEnd');
 await p.evaluate(()=>{create();player.x=-2.2;player.y=-9;display()});
 await p.tap('#use');assert(await p.evaluate(()=>story.tool&&!veil.hidden));await p.tap('#card button');
 await p.evaluate(()=>{player.x=4.5;player.y=-.75;yaw=Math.PI/2;display()});await p.waitForTimeout(250);await shotBoss();
 async function shotBoss(){if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/encounter'+width+'.jpg'})}
 assert(await p.evaluate(()=>{
   create();const e=enemies[0];hit(e,0);hit(e,0);hit(e,0);enemy(e,.8);
   if(e.hp!==0||e.fall!==1)return false;
   hit(boss,0);if(boss.hp!==10||boss.grounded)return false;
   story.tool=true;hit(boss,0);if(!boss.grounded)return false;
   for(let i=0;i<10;i++)hit(boss,0);
   const v=valid(snapshot());if(!v)return false;
   create(v);if(boss.hp!==0||enemies[0].hp!==0)return false;
   hurt(enemies[2],100);if(!dead)return false;
   respawn();return player.hp===100&&boss.hp===0&&story.tool
 }));
 await p.evaluate(()=>{player.x=17;player.y=4.5;display()});await p.tap('#use');
 assert(await p.evaluate(()=>story.fuse));
 await p.evaluate(()=>{player.x=-7;player.y=-16;display()});await p.tap('#use');
 await p.tap('#card button');await p.tap('#card button');await p.reload();await p.tap('#start');
 assert(await p.evaluate(()=>story.ending==='ovi'&&boss.hp===0&&enemies[0].hp===0));
 await p.evaluate(()=>{create();story.fuse=true;station()});
 await p.locator('#card button').nth(1).tap();assert(await p.evaluate(()=>story.ending==='aani'));
 console.log('render',width,errors);assert.equal(errors.length,0);
 await p.close()
 }
 }finally{await browser.close()}
})()
