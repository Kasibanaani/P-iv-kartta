// 1.24: aito normaalin sisääntulon käyttöpolku, kokonaan eristetty synteettinen työtila.
const assert = require("node:assert/strict");
const {chromium,webkit}=require("playwright");
const {pageWith,appUrl,holviDouble,deskPath}=require("./prosessit.cjs");
const KEY="projektipoyta.data.v1";
const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Helsinki",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const tomorrow=new Date(Date.parse(today+"T12:00:00Z")+86400000).toISOString().slice(0,10);
const ref=(name,day=today)=>name+"@"+day;
function fixture() {
  const templates=[["sali","Sali"],["penkki","Penkki"],["linkki","Slotin tehtävä"]].map(([id,title])=>({id,title,description:"",duration:30,priority:3,unit:id==="linkki"?"once":"day",interval:1}));
  const rules=templates.map(t=>({id:t.id,templateId:t.id,projectId:"",start:today,unit:t.unit,interval:1,enabled:true,assignee:"owner",extras:[],editors:[],needs:[]}));
  const tasks=rules.flatMap(r=>(r.id==="linkki"?[today]:[today,tomorrow]).map(day=>({
    id:ref(r.id,day),ruleId:r.id,release:day,projectId:"",sessionId:"",done:false,manual:false
  })));
  Object.assign(tasks.find(t=>t.ruleId==="linkki"),{sessionId:"kehys",slotStart:120,slotEnd:140});
  return {version:1,people:[{id:"owner",name:"Synteettinen",handle:"testi",permission:"admin"}],projects:[],templates,rules,tasks,
    sessions:[{id:"kehys",title:"Aikakehys",day:today,start:540,duration:180,locked:true,assignees:["owner"],creator:"owner",projectId:"",notes:""}],notes:[]};
}
const detail=p=>p.locator("#detail");
const card=(p,id)=>p.locator('[data-calendar-task="'+id+'"]');
const data=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
const record=async(p,id)=>(await data(p)).tasks.find(t=>t.id===id);
const act=(l,touch)=>touch?l.tap():l.click();
const close=async(p,touch)=>{await act(detail(p).getByRole("button",{name:"Sulje",exact:true}),touch);await detail(p).waitFor({state:"hidden"});};
async function eventForm(p,touch,{title,id,day=today,start,end}) {
  const button=p.getByRole("button",{name:"Kalenteritapahtuma",exact:true});
  // Use an actual finite-duration tap after CDP drag gestures. Instant taps can be
  // swallowed by Chromium's synthetic gesture recognizer directly after a drag.
  if(touch&&p.context().browser().browserType().name()==="chromium"){
    await button.scrollIntoViewIfNeeded();
    const b=await button.boundingBox(), pos={x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)};
    const c=await p.context().newCDPSession(p);
    try{
      await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[pos]});
      await p.waitForTimeout(80);
      await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    }finally{await c.detach();}
  } else await act(button,touch);
  const form=detail(p).locator(id?'[data-form="existing-event"]':'[data-form="new-event"]');
  if(id) await form.locator('[name="task"]').selectOption(id);
  else await form.getByLabel("Otsikko").fill(title);
  await form.locator('[name="event-day"]').fill(day);
  await form.locator('[name="event-start"]').fill(start);
  await form.locator('[name="event-end"]').fill(end);
  await act(form.getByRole("button",{name:id?"Sijoita tehtävä":"Luo kalenteritapahtuma"}),touch);
  await detail(p).locator(".modal-title").getByText(title||({sali:"Sali",penkki:"Penkki"}[id.split("@")[0]]),{exact:true}).waitFor();
  const taskId=await p.evaluate(()=>activeModal.id);
  await close(p,touch);
  return taskId;
}
async function scrollMorning(p) {
  await p.locator(".calendar-scroll").evaluate(el=>el.scrollTop=7*72);
}
async function move(p,handle,minutes,touch) {
  await handle.scrollIntoViewIfNeeded();
  const rect=await handle.boundingBox();
  const column=await handle.locator("xpath=ancestor::*[@data-calendar-day]").boundingBox();
  const x=Math.round(rect.x+rect.width/2), y=Math.round(rect.y+rect.height/2), dy=Math.round(minutes*column.height/1440);
  if(touch) {
    const c=await p.context().newCDPSession(p);
    try {
      await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
      for(let i=1;i<=6;i++) await c.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x,y:Math.round(y+dy*i/6)}]});
      await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    } finally {await c.detach();}
  } else {
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y+dy,{steps:8});await p.mouse.up();
  }
  await p.waitForFunction(()=>!drag);
  await p.waitForTimeout(touch?420:130); // let the browser finish its touch gesture and suppress the release click
}
async function run(browser,width,engine) {
  const touch=width<=820, phone=width<=390;
  const {page:p,context,errors}=await pageWith(browser,{viewport:{width,height:850},hasTouch:touch,isMobile:touch},
    {fn:({key,fixture})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(fixture));},data:{key:KEY,fixture:fixture()}});
  try {
    await p.goto(appUrl);
    await p.locator(".calendar-scroll").waitFor();
    if(!phone) assert(await p.locator(".calendar-toolbar").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    const slot=p.locator('[data-locked-slot="kehys"]'), menu=p.getByRole("button",{name:"Slotin valikko: Aikakehys"});
    // The calendar contains neither an active slot card nor a hidden timed task duplicate.
    assert.equal(await slot.evaluate(el=>getComputedStyle(el).pointerEvents),"none");
    assert.equal(await slot.locator('[data-action="session"]').count(),0);
    assert.equal(await card(p,ref("linkki")).count(),1);
    if(!phone) {
      // Week view uses the same foreground card and preserves explicit slot linkage.
      if(!touch||engine==="chromium"){
        await scrollMorning(p);
        await move(p,card(p,ref("linkki")).locator('[data-drag="task"]'),15,touch);
        const linked=await record(p,ref("linkki"));
        assert.deepEqual([linked.sessionId,linked.slotStart,linked.slotEnd],["kehys",135,155]);
        await p.reload();await p.locator(".calendar-scroll").waitFor();
        assert.equal((await record(p,ref("linkki"))).slotStart,135);
      }
      await act(p.locator('[data-action="period"][data-id="day"]'),touch);
      assert.equal(await p.locator("[data-calendar-day]").count(),1);
    }
    await scrollMorning(p);
    await menu.scrollIntoViewIfNeeded();
    assert((await menu.boundingBox()).width>=(touch?44:30));
    if(!touch) {
      await menu.focus();await p.keyboard.press("Enter");
      await p.getByRole("button",{name:"Slotin tiedot",exact:true}).waitFor();
      await p.keyboard.press("Escape");
      assert(await menu.evaluate(el=>el===document.activeElement));
      await p.keyboard.press("Space");
    } else await menu.tap();
    await act(p.getByRole("button",{name:"Slotin tiedot",exact:true}),touch);
    await detail(p).locator(".modal-title").getByText("Aikakehys",{exact:true}).waitFor();
    await close(p,touch);
    assert.equal((await data(p)).sessions[0].locked,true);
    if(phone) {
      const nav=p.getByRole("navigation",{name:"Kalenterin toiminnot"});
      assert(await nav.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.children].every(c=>c.getBoundingClientRect().height>=44)));
    }
    // The locked background accepts normal scroll, including a phone swipe.
    await scrollMorning(p);
    const scroll=p.locator(".calendar-scroll"), before=await scroll.evaluate(el=>el.scrollTop), r=await slot.boundingBox();
    const free={x:Math.round(r.x+r.width*.4),y:Math.round(r.y+r.height*.45)};
    assert.equal(await p.evaluate(({x,y})=>document.elementFromPoint(x,y)?.className,free),"slot-hit");
    for(const point of [{x:Math.round(r.x+10),y:Math.round(r.y+6)},{x:Math.round(r.x+1),y:free.y}]){
      assert.equal(await p.evaluate(({x,y})=>document.elementFromPoint(x,y)?.className,point),"slot-hit");
      if(touch) await p.touchscreen.tap(point.x,point.y);
      assert.equal(await detail(p).isVisible(),false);
    }
    if(!touch) {await p.mouse.move(free.x,free.y);await p.mouse.wheel(0,100);}
    else if(engine==="chromium"){
      const c=await context.newCDPSession(p);
      try{
        await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[free]});
        for(let i=1;i<=4;i++) await c.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:free.x,y:free.y-i*16}]});
        await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      }finally{await c.detach();}
    }
    if(!touch||engine==="chromium"){
      await p.waitForFunction(before=>document.querySelector(".calendar-scroll").scrollTop>before,before);
      assert.equal((await data(p)).sessions.length,1);
      assert.equal(await detail(p).isVisible(),false);
      await p.waitForTimeout(500);
    }
    await scrollMorning(p);
    // Explicit creation follows the same path inside and outside the transparent frame.
    const outside=await eventForm(p,touch,{title:"Ulkona",start:"08:30",end:"09:00"});
    const inside=await eventForm(p,touch,{title:"Sisällä",start:"11:30",end:"12:00"});
    for(const [id,start,end] of [[outside,510,540],[inside,690,720]]) {
      const t=await record(p,id);
      assert.deepEqual([t.calendarDay,t.calendarStart,t.calendarEnd,t.sessionId],[today,start,end,""]);
      assert.equal(await card(p,id).count(),1);
    }
    assert.equal((await data(p)).sessions.length,1);
    await act(card(p,inside).locator(".task-hit"),touch);
    await detail(p).locator(".modal-title").getByText("Sisällä",{exact:true}).waitFor();
    await close(p,touch);
    // Real pointer dragging/resize in Chromium (WebKit supports taps and timing editor; CDP is Chromium-specific).
    if(!touch||engine==="chromium"){
      await scrollMorning(p);
      await move(p,card(p,outside).locator('[data-drag="task"]'),90,touch);
      assert.deepEqual([(await record(p,outside)).calendarStart,(await record(p,outside)).calendarEnd],[600,630]);
      await move(p,card(p,outside).locator('[data-drag="task-resize"]'),30,touch);
      assert.equal((await record(p,outside)).calendarEnd,660);
      await move(p,card(p,outside).locator('[data-drag="task"]'),150,touch);
      assert.deepEqual([(await record(p,outside)).calendarStart,(await record(p,outside)).calendarEnd],[750,810]);
      assert.equal((await record(p,outside)).sessionId,"");
      assert.equal((await data(p)).sessions.length,1);
      // Prove drag/resize durability, and reset the simulated Chromium touch sequence.
      await p.reload();await p.locator(".calendar-scroll").waitFor();
      assert.deepEqual([(await record(p,outside)).calendarStart,(await record(p,outside)).calendarEnd],[750,810]);
      if(!phone) await act(p.locator('[data-action="period"][data-id="day"]'),touch);
    } else {
      await act(card(p,outside).locator(".task-hit"),touch);
      await detail(p).locator('[name="event-start"]').fill("10:00");
      await detail(p).locator('[name="event-end"]').fill("11:00");
      await act(detail(p).getByRole("button",{name:"Tallenna kalenteriaika"}),touch);
      await close(p,touch);
      assert.equal((await record(p,outside)).calendarEnd,660);
    }
    // Sali and Penkki are ordinary repeated tasks. Select a specific occurrence, never clone it.
    assert.equal(await eventForm(p,touch,{id:ref("sali"),start:"09:00",end:"09:45"}),ref("sali"));
    assert.equal(await eventForm(p,touch,{id:ref("sali",tomorrow),day:tomorrow,start:"09:00",end:"09:45"}),ref("sali",tomorrow));
    assert.equal(await eventForm(p,touch,{id:ref("penkki",tomorrow),day:tomorrow,start:"10:00",end:"10:30"}),ref("penkki",tomorrow));
    await act(card(p,ref("sali")).locator(".task-hit"),touch);
    const attach=detail(p).locator('[data-form="attach-child"]');
    await attach.getByLabel("Valitse tehtävälistalta").selectOption(ref("penkki"));
    await act(attach.getByRole("button",{name:"Liitä alitehtäväksi"}),touch);
    for(const name of ["Mave","Jalkaprässi"]){
      const form=detail(p).locator('[data-form="new-child"]');
      await form.getByLabel("Uusi tehtävä").fill(name);
      await act(form.getByRole("button",{name:"Luo ja liitä alitehtäväksi"}),touch);
    }
    assert.equal((await record(p,ref("penkki"))).parentTaskId,ref("sali"));
    assert.equal((await record(p,ref("penkki",tomorrow))).calendarDay,tomorrow);
    assert.equal((await data(p)).tasks.filter(t=>t.ruleId==="penkki").length,2);
    assert.equal(await card(p,ref("penkki")).count(),0);
    await act(detail(p).getByRole("button",{name:"Kuittaa tehdyksi",exact:true}),touch);
    await detail(p).getByText("Kuittaa ensin kaikki alitehtävät.",{exact:true}).waitFor();
    for(const [i,name] of ["Penkki","Mave","Jalkaprässi"].entries()){
      await act(detail(p).getByRole("button",{name:"Kuittaa tehdyksi: "+name}),touch);
      const saved=await data(p);
      assert.equal(saved.tasks.filter(t=>t.parentTaskId===ref("sali")&&t.done).length,i+1);
      assert.equal(saved.tasks.find(t=>t.id===ref("sali")).done,false);
      assert.equal(saved.tasks.find(t=>t.id===ref("penkki",tomorrow)).done,false);
    }
    await act(detail(p).getByRole("button",{name:"Kuittaa tehdyksi",exact:true}),touch);
    assert.equal((await record(p,ref("sali"))).done,true);
    await close(p,touch);
    await p.reload();
    await p.locator(".calendar-scroll").waitFor();
    assert.equal((await record(p,ref("sali"))).done,true);
    assert.equal((await record(p,ref("sali",tomorrow))).done,false);
    assert.equal((await data(p)).tasks.filter(t=>t.parentTaskId===ref("sali",tomorrow)).length,0);
    await act(card(p,ref("sali")).locator(".task-hit"),touch);
    assert.equal(await detail(p).locator(".calendar-child-row").count(),3);
    await close(p,touch);
    // Same normal task list shows both Penkki occurrences while one is nested (also on mobile).
    if(phone) await act(p.getByRole("navigation",{name:"Kalenterin toiminnot"}).getByRole("button",{name:"Tehtävät",exact:true}),touch);
    else {
      await act(p.locator('summary[title="Päävalikko"]'),touch);
      await act(p.locator('.main-menu [data-action="view"][data-id="inbox"]'),touch);
    }
    const inbox=p.locator(".inbox-panel.standalone");
    await act(inbox.getByRole("button",{name:"Kaikki",exact:true}),touch);
    assert.match(await inbox.locator('[data-action="task"][data-id="'+ref("penkki")+'"]').innerText(),/Alitehtävänä: Sali/);
    assert.equal(await inbox.locator('[data-action="task"][data-id="'+ref("penkki",tomorrow)+'"]').count(),1);
    await act(p.locator('summary[title="Päävalikko"]'),touch);
    await act(p.locator('.main-menu [data-action="view"][data-id="calendar"]'),touch);
    // In week view the second Penkki is a separate event. On Sunday, advance a week first if needed.
    if(!phone) {
      await act(p.locator('[data-action="period"][data-id="week"]'),touch);
      if(await p.locator('[data-calendar-day="'+tomorrow+'"]').count()===0) await act(p.getByRole("button",{name:"Seuraava ajanjakso"}),touch);
      assert.equal(await card(p,ref("penkki",tomorrow)).count(),1);
      await act(p.getByRole("button",{name:"Tänään",exact:true}),touch);
      await act(p.locator('[data-action="period"][data-id="day"]'),touch);
    } else {
      await act(p.getByRole("button",{name:"Seuraava ajanjakso"}),touch);
      assert.equal(await card(p,ref("penkki",tomorrow)).count(),1);
      await act(p.getByRole("button",{name:"Tänään",exact:true}),touch);
    }
    // Detaching an occurrence preserves its identity and recorded completion.
    await act(card(p,ref("sali")).locator(".task-hit"),touch);
    await act(detail(p).getByRole("button",{name:"Palauta avoimeksi",exact:true}),touch);
    await act(detail(p).getByRole("button",{name:"Irrota alitehtävä: Penkki"}),touch);
    assert.equal((await record(p,ref("penkki"))).parentTaskId,undefined);
    assert.equal((await record(p,ref("penkki"))).done,true);
    await close(p,touch);
    // Clicking/tapping the bare frame reaches the same grid control as empty time, not slot details.
    await scrollMorning(p);
    await menu.scrollIntoViewIfNeeded();
    const box=await slot.boundingBox(), pt={x:Math.round(box.x+box.width*.35),y:Math.round(box.y+box.height*.29)};
    assert.equal(await p.evaluate(({x,y})=>document.elementFromPoint(x,y)?.className,pt),"slot-hit");
    if(touch) await p.touchscreen.tap(pt.x,pt.y); else await p.mouse.click(pt.x,pt.y);
    assert.equal(await detail(p).isVisible(),false);
    assert.equal((await data(p)).sessions.find(s=>s.id==="kehys").locked,true);
    await act(menu,touch);
    await act(p.getByRole("button",{name:"Poista lukitus",exact:true}),touch);
    assert.equal((await data(p)).sessions.find(s=>s.id==="kehys").locked,false);
    assert.equal(await card(p,ref("linkki")).count(),1);
    assert.equal(await detail(p).isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log("PASS "+engine+" "+width+" px: lukittu tausta, valikko, tapahtumat, toistokerrat, alitehtävät ja uudelleenlataus");
  } finally {await context.close();}
}
async function holviHierarchy(browser,engine) {
  const double=holviDouble(), seed=fixture();
  Object.assign(seed.tasks.find(t=>t.id===ref("sali")),{calendarDay:today,calendarStart:540,calendarEnd:600});
  seed.tasks.find(t=>t.id===ref("penkki")).parentTaskId=ref("sali");
  double.externalWrite(deskPath,seed);
  const {page:p,context,errors}=await pageWith(browser,{viewport:{width:1280,height:850}},
    {fn:()=>localStorage.setItem("projektipoyta.holvi.avain","test-only")},double);
  try{
    await p.goto(appUrl+"?tila=holvi");
    await card(p,ref("sali")).waitFor();
    assert.equal(await card(p,ref("penkki")).count(),0);
    await card(p,ref("sali")).locator(".task-hit").click();
    await detail(p).getByRole("button",{name:"Kuittaa tehdyksi: Penkki"}).click();
    await close(p,false);
    await p.evaluate(()=>holviSync({reason:"manual"}));
    const uploaded=double.read(deskPath);
    assert.equal(uploaded.tasks.find(t=>t.id===ref("penkki")).parentTaskId,ref("sali"));
    assert.equal(uploaded.tasks.find(t=>t.id===ref("penkki")).done,true);
    assert.equal(uploaded.tasks.find(t=>t.id===ref("penkki",tomorrow)).done,false);
    assert.equal(uploaded.tasks.find(t=>t.id===ref("sali")).calendarStart,540);
    await p.reload();
    await card(p,ref("sali")).waitFor();
    await card(p,ref("sali")).locator(".task-hit").click();
    await detail(p).getByRole("button",{name:"Palauta avoimeksi: Penkki"}).waitFor();
    assert.deepEqual(errors,[]);
    console.log("PASS "+engine+": synteettinen Holvi-tuonti, tehtäväkerran viite, kuittaus ja synkka");
  } finally {await context.close();}
}
async function main() {
  for(const [engine,r] of [["chromium",chromium],["webkit",webkit]]){
    if(process.argv[2]&&process.argv[2]!==engine) continue;
    const browser=await r.launch();
    try{for(const width of (process.argv[3]?[Number(process.argv[3])]:[320,390,820,1280,1440])) await run(browser,width,engine);if(!process.argv[3]) await holviHierarchy(browser,engine);}
    finally{await browser.close();}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
