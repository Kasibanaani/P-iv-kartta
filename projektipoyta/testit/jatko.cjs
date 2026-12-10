// Auditoinnin 10.12.2026 hyväksyntäkokeet. Pagesin osoite ja Holvin pyynnöt on eristetty testiaineistoon.
const assert=require("node:assert/strict");
const {chromium,webkit}=require("playwright");
const {etusivuFixture}=require("./etusivu-fixture.cjs");
const {pageWith,holviDouble,appUrl,deskPath}=require("./prosessit.cjs");

const localKey="projektipoyta.data.v1";
const board=page=>page.locator("#process");
const detail=page=>page.locator("#process-detail");
const dialog=page=>page.locator("#detail");
const command=(page,action)=>board(page).locator('[data-process="'+action+'"]:visible');
const card=(page,id)=>board(page).locator('[data-process-card="'+id+'"]');
const stored=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),localKey);
const act=(target,touch)=>touch?target.tap():target.click();
const phone=width=>({viewport:{width,height:820},hasTouch:width<=820,isMobile:width<=820});
const seed=data=>({fn:({key,data})=>{
  if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(data));
},data:{key:localKey,data}});

async function start(browser,width,data=etusivuFixture(),double=null){
  const test=await pageWith(browser,phone(width),seed(data),double);
  await test.page.goto(appUrl);
  await test.page.locator(".calendar-scroll").waitFor();
  return test;
}
async function closeCard(page,touch){
  await act(detail(page).locator('header [data-process="inspector-close"]'),touch);
}
async function menuAction(page,action,touch){
  await act(command(page,"board-menu"),touch);
  await act(page.locator('#process-menu [data-process="'+action+'"]'),touch);
}
async function openMap(page,id,touch){
  await act(page.getByRole("button",{name:"Prosessit",exact:true}),touch);
  await act(page.locator('[data-action="open-independent"][data-id="'+id+'"]'),touch);
  await board(page).waitFor();
}
function plus(day,amount){
  const date=new Date(day+"T12:00:00Z");
  date.setUTCDate(date.getUTCDate()+amount);
  return date.toISOString().slice(0,10);
}

async function returnAndWrite(browser,width){
  const touch=width<=820;
  const {page,context,errors}=await start(browser,width);
  try{
    await openMap(page,"alfa",touch);
    await menuAction(page,"settings",touch);
    await detail(page).getByLabel("Kartan nimi").fill("Nimetty uudelleen");
    await act(detail(page).getByRole("button",{name:"Tallenna asetukset"}),touch);
    await board(page).getByRole("heading",{name:"Nimetty uudelleen"}).waitFor();
    await act(command(page,"close"),touch);
    await page.reload();
    const last=page.getByRole("button",{name:"Avaa viimeisin kanvas: Nimetty uudelleen"});
    await last.waitFor();
    assert.equal(page.url(),appUrl+"?tila=paikallinen","Kalenteri säilyy aloituksena");
    if(!touch) assert(await page.getByRole("button",{name:"Prosessit",exact:true}).isVisible());
    await act(last,touch);
    assert.equal(new URL(page.url()).searchParams.get("kanvas"),"alfa");
    if(width<=540){
      for(const body of ["Vaihe A","Vaihe B","Vaihe C"]){
        await act(command(page,"add"),true);
        const field=detail(page).locator('textarea[data-process-edit="body"]');
        assert.equal(await field.evaluate(el=>el===document.activeElement),true);
        await field.fill(body);
        await closeCard(page,true);
      }
      const list=board(page).locator(".process-list");
      const rows=list.locator(".process-list-title");
      assert.deepEqual((await rows.allTextContents()).slice(-3),["Vaihe A","Vaihe B","Vaihe C"]);
      await list.getByRole("button",{name:/^Vaihe B$/}).press("Enter");
      const field=detail(page).locator('textarea[data-process-edit="body"]');
      assert.equal(await field.evaluate(el=>el===document.activeElement),true);
      const formula=detail(page).locator('[data-card-section="formula"]');
      assert.equal(await formula.evaluate(el=>el.open),false);
      await formula.locator("summary").tap();
      await formula.getByLabel("Kaava (valinnainen)").fill("=3+4");
      await closeCard(page,true);
      const saved=(await stored(page)).processes.find(map=>map.id==="alfa").canvas.nodes.slice(-3);
      assert.equal(new Set(saved.map(node=>node.id)).size,3);
      assert.deepEqual(saved.map(node=>node.text),["# Uusi kortti\n\nVaihe A","# Uusi kortti\n\nVaihe B","# Uusi kortti\n\nVaihe C"]);
      assert.equal(saved[1].projektipoyta.formula,"=3+4");
    }
    await menuAction(page,"home",touch);
    await act(detail(page).getByRole("button",{name:"Valitse aloituskanvakseksi"}),touch);
    await page.goto(appUrl);
    await board(page).getByRole("heading",{name:"Nimetty uudelleen"}).waitFor();
    await act(command(page,"close"),touch);
    await act(page.locator(".main-menu summary"),touch);
    await act(page.locator('.main-menu [data-id="processes"]'),touch);
    await act(page.locator('[data-action="open-independent"][data-id="beta"]'),touch);
    await page.goto(appUrl);
    await board(page).getByRole("heading",{name:"Nimetty uudelleen"}).waitFor();
    assert.deepEqual(errors,[]);
  }finally{await context.close();}
}

async function separateWorkspaces(browser){
  const data=etusivuFixture(), double=holviDouble();
  const {page,context,errors}=await start(browser,390,data,double);
  try{
    await openMap(page,"alfa",true);
    await command(page,"close").tap();
    await page.getByLabel("Työtila: Paikallinen. Vaihda työtilaa").tap();
    await page.locator('[data-action="switch-mode"][data-id="holvi"]').tap();
    await page.waitForURL(appUrl+"?tila=holvi");
    await page.getByRole("button",{name:"Prosessit",exact:true}).tap();
    await page.getByRole("heading",{name:"Prosessit",exact:true}).waitFor();
    assert.equal(await page.locator('[data-action="open-independent"][data-id="alfa"]').count(),0);
    // Connect only to the synthetic Holvi API and open an old project canvas.
    await page.evaluate(()=>localStorage.setItem("projektipoyta.holvi.avain","test-only"));
    await page.reload();
    await page.waitForFunction(()=>state.projects.some(project=>project.id==="vanha")&&!holvi.busy);
    await page.getByRole("button",{name:"Prosessit",exact:true}).tap();
    await page.locator('[data-action="open-process"][data-id="vanha"]').tap();
    await board(page).getByRole("heading",{name:"Projektin prosessikanvas"}).waitFor();
    assert.equal(new URL(page.url()).searchParams.get("projektikanvas"),"vanha");
    await command(page,"close").tap();
    await page.getByRole("button",{name:/Avaa viimeisin kanvas: Projektin prosessikanvas/}).tap();
    await command(page,"close").tap();
    await page.getByLabel("Työtila: Holvi. Vaihda työtilaa").tap();
    await page.locator('[data-action="switch-mode"][data-id="paikallinen"]').tap();
    await page.getByRole("button",{name:/Avaa viimeisin kanvas: Esitteen kanvas/}).tap();
    await board(page).getByRole("heading",{name:"Esitteen kanvas"}).waitFor();
    assert.deepEqual(double.writes,[]);
    assert.deepEqual(errors,[]);
  }finally{await context.close();}
}

function schedulingData(){
  const data=etusivuFixture(), day=data.tasks[0].release;
  const slot=(id,title,day,locked=false)=>({id,title,day,locked,start:540,duration:60,
    assignees:["owner"],creator:"owner",projectIds:["esite"],projectId:"",notes:""});
  data.sessions=[slot("lukittu","Lukittu aika",day,true),slot("huominen","Aikavälin ulkopuolella",plus(day,1),true),
    {...slot("vieras","Toisen projektin aika",day,true),projectIds:["muu"]},{...slot("avoin","Avoin aika",day),start:660}];
  data.templates[0].subtasks=[{id:"pakollinen",kind:"survey",surveyId:"ktyo",required:true}];
  data.templates.push({id:"ikkunapohja",title:"Rajattu tehtävä",description:""});
  data.rules.push({...data.rules[0],id:"rajattu",templateId:"ikkunapohja",planMode:"windows",bufferDays:0,
    windows:[{id:"jakso",start:day,end:day}]});
  return data;
}

async function schedule(browser,width){
  const touch=width<=820;
  const {page,context,errors}=await start(browser,width,schedulingData());
  try{
    await openMap(page,"alfa",touch);
    const tasks=width<=540?detail(page):card(page,"paivan-tehtavat");
    if(width<=540) await board(page).locator('.process-list [data-key="paivan-tehtavat"][data-process="info"]').tap();
    const before=await stored(page);
    const action=tasks.getByRole("button",{name:"Aikatauluta Tarkista esite"});
    if(touch) await action.tap();
    else await action.press("Enter");
    const placement=dialog(page);
    await placement.getByRole("heading",{name:"Aikatauluta tehtävä"}).waitFor();
    const existing=placement.getByLabel("Olemassa oleva slotti");
    assert.equal(await existing.inputValue(),"lukittu");
    assert.match(await existing.locator('option[value="lukittu"]').textContent(),/Lukittu aika · .* klo 09:00–10:00/);
    assert.equal(await existing.locator('option[value="vieras"]').count(),0);
    assert.equal(await placement.getByRole("button",{name:"Luo slotti ja sijoita"}).isVisible(),false);
    await act(placement.getByRole("button",{name:"Sijoita tehtävä"}),touch);
    await placement.getByRole("heading",{name:"Lukittu aika"}).waitFor();
    const after=await stored(page);
    assert.deepEqual(after.sessions,before.sessions,"Lukitun slotin valinta ei luo eikä muuta slotteja");
    assert.deepEqual(after.tasks.map(task=>task.id),before.tasks.map(task=>task.id));
    assert.equal(after.tasks.find(task=>task.id===before.tasks[0].id).sessionId,"lukittu");
    await act(placement.getByRole("button",{name:"Sulje",exact:true}),touch);
    assert.equal(await action.evaluate(el=>el===document.activeElement),true);
    await act(tasks.getByRole("button",{name:"Kuittaa Tarkista esite",exact:true}),touch);
    await act(placement.getByRole("button",{name:"Tallenna vastaus"}),touch);
    await placement.getByText(/Vastaa pakolliseen kysymykseen/).waitFor();
    const checked=await stored(page);
    assert.equal(checked.tasks[0].done,false);
    assert.equal(checked.responses.length,before.responses.length);
    await placement.locator('[name="q:luku"]').fill("9");
    await act(placement.getByRole("button",{name:"Tallenna vastaus"}),touch);
    await placement.getByRole("heading",{name:"Tarkista esite"}).waitFor();
    assert.equal((await stored(page)).responses.at(-1).taskId,before.tasks[0].id);
    assert.equal((await stored(page)).tasks[0].done,false);
    await act(placement.getByRole("button",{name:"Sulje",exact:true}),touch);
    await act(tasks.getByRole("button",{name:"Kuittaa Tarkista esite",exact:true}),touch);
    assert.equal((await stored(page)).tasks[0].done,true);

    await act(tasks.getByRole("button",{name:"Aikatauluta Rajattu tehtävä"}),touch);
    assert.equal(await placement.getByLabel("Olemassa oleva slotti").locator('option[value="huominen"]').count(),0);
    await act(placement.getByText("Luo uusi slotti",{exact:true}),touch);
    const day=before.tasks[0].release;
    await placement.getByLabel("Päivä",{exact:true}).fill(plus(day,1));
    await act(placement.getByRole("button",{name:"Luo slotti ja sijoita"}),touch);
    await placement.getByText(/Slotin päivä on tehtävän aikavälin ulkopuolella/).waitFor();
    assert.deepEqual((await stored(page)).sessions,after.sessions);
    await placement.getByLabel("Päivä",{exact:true}).fill(day);
    await act(placement.getByRole("button",{name:"Luo slotti ja sijoita"}),touch);
    await placement.getByRole("heading",{name:"Rajattu tehtävä"}).waitFor();
    const newBooking=await stored(page);
    assert.equal(newBooking.sessions.length,after.sessions.length+1);
    assert.equal(newBooking.tasks.filter(task=>task.ruleId==="rajattu").length,1);
    assert.equal(newBooking.tasks.find(task=>task.ruleId==="rajattu").sessionId,newBooking.sessions.at(-1).id);
    await page.reload();
    assert.equal((await stored(page)).tasks.find(task=>task.ruleId==="viikko"&&task.release===day).sessionId,"lukittu");
    assert.deepEqual(errors,[]);
  }finally{await context.close();}
}

async function slotEditing(browser,width,engine){
  const data=etusivuFixture(), day=data.tasks[0].release, slotId="sarja@"+day;
  data.slotSeries=[{id:"sarja",title:"Sarjakerta",start:540,duration:60,unit:"week",interval:1,anchor:day,until:"",
    creator:"owner",assignees:["owner"],projectIds:["esite"],slotTemplateId:"",skipped:[]}];
  data.sessions=[{id:slotId,seriesId:"sarja",seriesDay:day,title:"Sarjakerta",day,start:540,duration:60,
    assignees:["owner"],creator:"owner",projectIds:["esite"],projectId:"",notes:"",locked:false}];
  Object.assign(data.tasks[0],{sessionId:slotId,slotStart:20,slotEnd:37});
  const {page,context,errors}=await start(browser,width,data);
  try{
    const nav=page.getByRole("navigation",{name:"Kalenterin toiminnot"});
    assert(await nav.evaluate(el=>{
      const controls=[...el.children].map(item=>item.getBoundingClientRect());
      return el.scrollWidth<=el.clientWidth+1&&controls.every(box=>box.height>=44&&box.top===controls[0].top);
    }));
    const session=page.locator('[data-drop-session="'+slotId+'"] .session-hit');
    await session.tap();
    const editor=dialog(page);
    await editor.getByRole("heading",{name:"Muokkaa vain tätä kertaa"}).waitFor();
    await editor.getByLabel("Alkaa").fill("09:13");
    await editor.getByLabel("Alkaa").press("Tab");
    await editor.getByLabel("Kesto (min)").fill("25");
    await editor.getByLabel("Kesto (min)").press("Tab");
    const error=editor.locator("#slot-edit-error");
    await error.getByText(/Tarkista esite.*vähintään 37 min/).waitFor();
    assert.equal((await stored(page)).sessions[0].duration,60);
    await editor.getByLabel("Kesto (min)").fill("52");
    await editor.getByLabel("Kesto (min)").press("Tab");
    await error.waitFor({state:"hidden"});
    await editor.getByLabel("Päivä",{exact:true}).fill(plus(day,1));
    await editor.getByLabel("Päivä",{exact:true}).press("Tab");
    await editor.getByRole("button",{name:"Muokkaa koko sarjaa"}).tap();
    await editor.getByRole("heading",{name:"Muokkaa sarjaa"}).waitFor();
    assert.equal(await editor.getByLabel("Alkaa").inputValue(),"09:00");
    assert.equal(await editor.getByLabel("Kesto (min)").inputValue(),"60");
    await editor.getByRole("button",{name:"Sulje",exact:true}).tap();
    await page.reload();
    const saved=await stored(page), occurrence=saved.sessions[0];
    assert.deepEqual([occurrence.id,occurrence.day,occurrence.start,occurrence.duration],[slotId,plus(day,1),553,52]);
    assert.deepEqual([saved.tasks[0].slotStart,saved.tasks[0].slotEnd],[20,37]);
    const later=await page.evaluate(day=>slotById(state,"sarja@"+day),plus(day,7));
    assert.deepEqual([later.day,later.start,later.duration],[plus(day,7),540,60]);
    assert.equal(await page.evaluate(day=>slotsOnDays(state,[day]).length,day),0);

    if(engine==="chromium"){
      const column=page.locator('.day-column[data-calendar-day="'+day+'"]');
      const box=await column.boundingBox(), region=await page.locator(".calendar-scroll").boundingBox();
      const start={x:Math.round(box.x+box.width/2),y:Math.round(region.y+65)};
      const client=await context.newCDPSession(page);
      const gesture=async(dx,dy,hold=false)=>{
        await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[start]});
        if(hold) await page.locator("body.dragging").waitFor();
        if(dx||dy) await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:start.x+dx,y:start.y+dy}]});
        await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      };
      await gesture(0,0);
      await gesture(0,-48);
      assert.equal((await stored(page)).sessions.length,1);
      await gesture(52,0,true);
      assert.equal((await stored(page)).sessions.length,1);
      await gesture(0,45,true);
      await page.waitForFunction(()=>state.sessions.length===2);
      await client.detach();
    }
    await nav.getByRole("button",{name:"Slotti",exact:true}).tap();
    await editor.getByRole("heading",{name:"Uusi slotti"}).waitFor();
    await editor.getByRole("button",{name:"Luo slotti"}).tap();
    const count=engine==="chromium"?3:2;
    await page.waitForFunction(count=>state.sessions.length===count,count);
    assert.deepEqual(errors,[]);
  }finally{await context.close();}
}

async function mapPosition(browser){
  const data=etusivuFixture();
  const map=data.processes[0].canvas;
  map.nodes=[{id:"lahto",type:"text",x:0,y:0,width:260,height:170,text:"# Lähtö\n\n@{kortti:kohde}"},
    {id:"kohde",type:"text",x:300,y:20,width:240,height:150,text:"# Uusi kortti\n\nTunniste säilyy"},
    {id:"kehys",type:"text",x:640,y:10,width:300,height:250,text:"# Kehys",projektipoyta:{version:1,kind:"frame"}},
    {id:"kaukana",type:"text",x:4500,y:1300,width:260,height:170,text:"# Etäinen"}];
  const {page,context,errors}=await start(browser,1280,data);
  try{
    await openMap(page,"alfa",false);
    await command(page,"fit").click();
    const scroller=board(page).locator(".process-scroller");
    const geometry=()=>scroller.evaluate(el=>[el.scrollLeft,el.scrollTop,currentProcess().scale]);
    const fit=await geometry();
    assert(fit[2]<0.4);
    // The source is at the left when fitted. Zoom in, then use the keyboard menu to frame the card.
    for(let i=0;i<5;i++) await command(page,"zoom-in").click();
    await menuAction(page,"list",false);
    const tools=board(page).locator('.process-list [data-process="card-menu"][data-key="kohde"]');
    await tools.press("Enter");
    const menu=page.locator("#process-menu");
    await menu.getByRole("button",{name:"Siirrä kehykseen"}).press("Enter");
    await menu.getByRole("button",{name:"Kehys",exact:true}).press("Enter");
    assert.equal((await stored(page)).processes[0].canvas.nodes[1].projektipoyta.frameId,"kehys");
    await card(page,"lahto").getByRole("button",{name:"@Uusi kortti"}).click();
    const target=scroller.locator('[data-process-card="kohde"]');
    await page.waitForFunction(()=>{
      const frame=document.querySelector(".process-scroller").getBoundingClientRect();
      const target=document.querySelector('[data-process-card="kohde"]').getBoundingClientRect();
      return target.left>=frame.left&&target.right<=frame.right&&target.top>=frame.top&&target.bottom<=frame.bottom;
    });
    await target.locator('[data-process="card-menu"]').click();
    await menu.getByRole("button",{name:"Avaa isona"}).click();
    const before=await geometry();
    await closeCard(page,false);
    assert.deepEqual(await geometry(),before);
    await menuAction(page,"list",false);
    await menuAction(page,"list",false);
    assert.deepEqual(await geometry(),before);
    assert.match((await stored(page)).processes[0].canvas.nodes[0].text,/@\{kortti:kohde\}/);
    assert.deepEqual(errors,[]);
  }finally{await context.close();}
}

async function main(){
  for(const [engine,runner] of [["chromium",chromium],["webkit",webkit]]){
    if(processArg&&engine!==processArg) continue;
    const browser=await runner.launch();
    try{
      for(const width of [320,390,1280]){
        await returnAndWrite(browser,width);
        console.log("PASS "+engine+" "+width+" px: viimeisin kanvas, aloitusvalinta ja korttilista");
      }
      await separateWorkspaces(browser);
      console.log("PASS "+engine+": paikallinen ja Holvi erillään, vanha projektikanvas");
      for(const width of [390,820,1280]){
        await schedule(browser,width);
        console.log("PASS "+engine+" "+width+" px: Aikatauluta, sama tehtäväkerta ja pakollinen vastaus");
      }
      for(const width of [320,390]){
        await slotEditing(browser,width,engine);
        console.log("PASS "+engine+" "+width+" px: päiväkalenteri ja toistuvan slotin poikkeus");
      }
      await mapPosition(browser);
      console.log("PASS "+engine+": Sovita, kehykseen upotus, vanha viite ja säilyvä näkymä");
    }finally{await browser.close();}
  }
}
const processArg=process.argv[2];
main().catch(error=>{console.error(error);process.exitCode=1;});
