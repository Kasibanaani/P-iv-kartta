'use strict';
// Tavallinen aloitusvalikko. Selaimessa vain syötteitä, ruutukello ja tilan lukeminen.
// Ajetaan samat ohjaukset lopuksi erillisessä Node-simulaatiossa.
const assert=require('node:assert/strict');
module.exports=async function competition(b,url,open,thumbs,entry){
  const o=await open(b,url,true,844,390),{page:p,go,button,checkLayout,shot,errors,send}=o;
  const hand=thumbs(o);
  const rotate=async(width,height)=>{
    await p.setViewportSize({width,height});await go(2);await checkLayout();
    const a=await p.evaluate(()=>window.where());
    assert.ok(Math.abs(a.stretch-1)<.01);
  };
  await p.evaluate(()=>{
    localStorage.setItem('kuura:rattikelkka:ennatys:1','4821');
    const step=Kilpa.advance;
    window.traceInput=[];
    Kilpa.advance=(race,input)=>{
      if(!race.count&&!race.player.done)traceInput.push(input.steer);
      step(race,input);
    };
  });
  await button('start',null);await button('raceMode');
  assert.ok(await p.isVisible('#coursePick'));
  for(const [width,height] of [[320,568],[568,320],[844,390]]){
    await p.setViewportSize({width,height});await checkLayout();
  }
  const courses=new Set();
  for(let i=0;i<5;i++){
    courses.add(await p.innerText('#courseName'));await button('nextTrack');
  }
  assert.equal(courses.size,5);await button('prevTrack');await button('nextTrack');
  await p.evaluate(()=>{window.quiet=false;window.paint(window.stamp+=60)});
  await shot('rata');
  await button('sled');await go(2);
  assert.equal(await p.innerText('#count'),'3');
  assert.equal(await p.innerText('#left'),'1394 m');
  assert.deepEqual(await p.evaluate(()=>race.racers.map(r=>r.p.id)),['sled','board','skis']);
  await shot('lahto');await checkLayout();
  // Sama lähtöruutu yhden ja kolmen laskijan piirrolla. Kaikki kolme jatkavat simulaatiossa.
  const load=await p.evaluate(()=>{
    const others=Kilpa.opponents,gl=document.querySelector('canvas').getContext('webgl2');
    const records=[],pixel=new Uint8Array(4);
    try{
      window.quiet=false;
      for(const all of [true,false,false,true]){
        Kilpa.opponents=all?others:()=>[];
        window.calls=window.triangles=0;
        const t=performance.now();
        window.paint(window.stamp+=16);
        gl.readPixels(20,20,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        records.push([all?3:1,calls,Math.round(triangles),Math.round(performance.now()-t),gl.getError()]);
      }
    }finally{Kilpa.opponents=others;window.quiet=true}
    return records;
  });
  console.log('Piirto [laskijat, kutsut, kolmiot, ms lukupalautteineen, GL-virhe]',load);
  assert.ok(load.every(a=>a[4]===0&&a[2]>1000)&&load[3][2]>load[2][2]&&load[3][2]<load[2][2]*1.22);
  const drive=async(target)=>p.evaluate(target=>{
    function line(race){
     const {c,player:p}=race;
     if(p.crash||p.done||p.air||race.count)return 0;
     const v=p.v*Math.cos(p.track),d=10+v*.62;
     const lip=c.ramps.find(j=>j.s>=p.s&&j.s-p.s<d&&Math.abs(j.x-p.x)<j.w+5);
     const ahead=lip?Math.max(d,lip.s-p.s+v*1.9):d;
     const a=Math.atan((c.center(p.s+ahead)-p.x)/ahead);
     return Math.min(.78,Math.max(-.78,(a+.21*(a-p.track))*1.7));
    }
    const el=document.querySelector('canvas');
    const move=(type,x)=>el.dispatchEvent(new PointerEvent('pointer'+type,{
      pointerId:6,clientX:x,clientY:innerHeight*.66,pointerType:'touch',isPrimary:true,bubbles:true,cancelable:true}));
    const base=innerWidth*.24,radius=Math.min(67,Math.max(40,Math.min(innerWidth,innerHeight)*.136));
    let down=false;
    for(let i=0;i<950&&!race.done&&race.time<target;i++){
      const p=race.player;
      if(!race.count&&!p.air&&!p.crash&&!p.done){
        if(!down){move('down',base);down=true}
        const k=line(race);
        move('move',base+Math.sign(k)*(3+Math.abs(k)*(radius-3)));
      }else if(p.crash)down=false;
      window.quiet=true;window.paint(window.stamp+=115);
    }
    if(down)move('cancel',base);
    return {time:race.time,active:!!race.player.air,done:race.done,times:race.racers.map(r=>r.finish),error:el.getContext('webgl2').getError()};
  },target);
  const early=await drive(8.1);
  assert.ok(early.time>8&&!early.done&&!early.error);
  await rotate(390,844);await shot('pysty');
  await button('pause');const frozen=await p.evaluate(()=>race.time);
  await go(5);assert.equal(await p.evaluate(()=>race.time),frozen);
  await p.touchscreen.tap(3,250);assert.equal(await p.isVisible('#hud'),true);
  await rotate(844,390);console.log('Kisa jatkuu',frozen);
  const result=await drive(150);console.log('Maali',result);
  assert.ok(result.done&&!result.error);
  await checkLayout();await shot('tulos');
  assert.equal(await p.locator('.podium tr').count(),3);
  const order=await p.evaluate(()=>Kilpa.ranking(race).map(r=>r.i));
  assert.equal(order[0],0);assert.equal(await p.innerText('#heading'),'Voitto!');
  const data=await p.evaluate(()=>[traceInput,localStorage['kuura:kilpailu:aika:1:tunturitie:sled'],localStorage['kuura:rattikelkka:ennatys:1']]);
  assert.equal(Number(data[1]),result.times[0]);assert.equal(data[2],'4821');
  const script=id=>entry.toString().split('<script id="'+id+'">')[1].split('</script>')[0];
  const K=Function(script('rinne')+script('kilpa')+';return Kilpa')(),replay=K.start(0,'sled');
  for(let j=0;!replay.done&&j<20000;j++)K.advance(replay,{steer:data[0][replay.ticks]||0});
  console.log('Toisto',replay.racers.map(r=>r.finish));
  for(const r of replay.racers)assert.ok(Math.abs(r.finish-result.times[r.i])<.01);
  await button('again');await go(2);assert.equal(await p.innerText('#count'),'3');
  await go(120,'',100);
  const [L,R]=hand.home();
  await send('touchStart',L,R);await send('touchMove',{...L,x:L.x+40},{...R,x:R.x+34});
  const bend=await go(8,'',60);assert.ok(bend.lean>.53);
  await send('touchEnd');
  // Seuraa samaa liikettä jokaisella ruudulla. Testi ohjaa peukaloilla,
  // eikä vaihda sijaintia tai nopeutta testin aikana.
  const until=target=>p.evaluate(target=>{
    const q=race.player,c=race.c,r=race.racers[0];
    for(let i=0;i<420;i++){
      const s=q.s-c.start,w=q.wall;
      if(target==='maa'&&w&&!q.air||target==='pois'&&!w||target==='nokka'&&s>=204||
         target==='ilma'&&w&&q.air||target==='myöhään'&&q.air&&q.air.total-q.air.t<.36||q.crash)
        return {s,position:q.s,v:q.v,gap:c.width(q.s)-Math.abs(q.x-c.center(q.s)),track:q.track,wall:!!w,
          air:!!q.air,falls:r.falls,bonus:r.boosts,valid:r.valid.s-c.start};
      runFrames(1,'',target==='nokka'&&s>196||target==='myöhään'&&q.air?10:60);
    }
    throw Error('Puuttuva vaihe '+target);
  },target);
  const contact=await until('maa');
  await go(6);await shot('valli');
  const exit=await until('pois');
  assert.ok(contact.wall&&!contact.air&&!exit.falls&&!exit.wall&&exit.valid>contact.s);
  assert.ok(exit.v>contact.v*.75&&exit.v<contact.v&&exit.track<contact.track-.3);
  assert.ok((await go(12)).s>exit.position&&await p.isVisible('#hud'));
  console.log('Lumivalli, km/h',Math.round(contact.v*3.6),Math.round(exit.v*3.6));
  // Oikea virhe pysäyttää yhä etenemän ja siitä pääsee jatkamaan.
  await p.keyboard.press('r');await go(115,'air',100);await until('myöhään');
  await p.keyboard.down('ArrowDown');const fall=await go(40,'crash',20);await p.keyboard.up('ArrowDown');
  assert.equal(fall.crash?.why,'Väärä alastulo');
  assert.ok(!fall.done&&await p.isVisible('#hud'));
  const accepted=await p.evaluate(()=>race.racers[0].valid.meters);
  await go(11);await shot('kaatuminen');
  assert.ok(await p.evaluate(m=>race.player.crash.flips>.2&&!race.racers[0].boost&&
    race.racers[0].valid.meters===m,accepted));
  const returned=await go(42);
  assert.ok(returned.s>fall.s&&!returned.crash&&returned.v>0&&!returned.done);
  console.log('Vino alastulo ja jatko',fall.s,returned.s);
  await button('games');
  for(const id of ['skis','board']){
    await button('start',null);await button('raceMode');await button('nextTrack');await button(id);
    const v=await go(52,'',100);
    assert.ok(v.v>0&&v.id===id);await checkLayout();
    assert.equal(await p.evaluate(()=>new Set(race.racers.map(r=>r.p.id)).size),3);
    await shot(id+'-kisa');await button('games');
  }
  await button('start',null);
  await button('raceMode');await button('nextTrack');
  assert.match(await p.innerText('#courseName'),/Harjanne/);
  await button('sled');await until('nokka');
  await send('touchStart',L);await send('touchMove',{...L,x:L.x-54});
  const launch=await go(45,'air',10);await send('touchCancel');
  const above=await until('ilma');await go(6,'',25);await shot('paluu');
  const landing=await go(75,'land');
  const wallRun=await p.evaluate(()=>{
    const {c,player:q,racers:[r]}=race;
    return {s:q.s-c.start,gap:c.width(q.s)-Math.abs(q.x-c.center(q.s)),bonus:r.boosts,falls:r.falls};
  });
  console.log('Harjanne, poikittain',Math.round(launch.v*3.6),'km/h',above,wallRun);
  assert.ok(launch.flying&&launch.v>33&&launch.track<-.26&&above.air&&above.wall);
  assert.ok(landing.last.grade===2&&!landing.crash&&landing.track>launch.track+.7);
  assert.ok(!wallRun.falls&&wallRun.bonus===above.bonus&&wallRun.gap>5&&wallRun.s>above.s+25);
  await button('games');await button('start',null);
  assert.ok((await p.innerText('#sledBest')).replace(/\s/g,'').includes('4821'));
  await button('sled');
  const free=await go(10);
  assert.ok(free.s<5&&!await p.isVisible('#raceOrder')&&await p.evaluate(()=>Rinne.active()===null));
  await button('games');await p.goto(url+'#kilpailu');await p.waitForSelector('#coursePick');
  await button('kitBack');assert.equal(p.url(),url);
  assert.deepEqual(errors,[]);await p.close();
  console.log('Kilpailu, kosketukset, suunnanvaihdot, voitto, uusinta ja paluu vapaalaskuun OK');
};
