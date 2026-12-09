// Auditoinnin 9.12.2026 korjausten selaintestit (K01–K10, T01–T02, H01). Synteettinen data.
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const path = require("node:path");
const {chromium, webkit} = require("playwright");

const html = readFileSync(path.join(__dirname, "../index.html"), "utf8");
const kaava = readFileSync(path.join(__dirname, "../kaava-ydin.js"), "utf8");
const appUrl = "https://projektipoyta.test/";
const KEY = "projektipoyta.kokeilu.data.v1";
const text=(id,x,y,body,extra={})=>({id,type:"text",text:body,x,y,width:240,height:150,...extra});
function workspace(extra={}) {
  return {
    version:1,demo:false,accent:"coral",
    people:[{id:"owner",name:"Testikäyttäjä",handle:"testi",permission:"admin"}],
    projects:[{id:"p",name:"Testiprojekti",description:"",owner:"owner",color:"coral"}],
    templates:[],rules:[],tasks:[],sessions:[],notes:[],...extra
  };
}
const board = page => page.locator("main#process");
const overlay = page => page.locator("#process-detail");
const menu = page => page.locator("#process-menu");
const card = (page,id) => board(page).locator('[data-process-card="'+id+'"]');
const direct = (page,id) => card(page,id).locator(".process-direct");
async function newContext(browser,data,options={}) {
  const context=await browser.newContext({viewport:{width:1280,height:800},...options});
  await context.addInitScript(([key,fixture])=>{if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(fixture));},[KEY,data]);
  await context.route("**/*",route=>{
    const url=route.request().url();
    if(url===appUrl+"kaava-ydin.js") return route.fulfill({status:200,contentType:"text/javascript",body:kaava});
    if(url.startsWith(appUrl)) return route.fulfill({status:200,contentType:"text/html; charset=utf-8",body:html});
    return route.abort();
  });
  return context;
}
async function open(context,query) {
  const page=await context.newPage();
  page.setDefaultTimeout(7000);
  page.errors=[];
  page.on("pageerror",error=>page.errors.push(error.message));
  await page.goto(appUrl+"?kokeilu=1"+(query?"&"+query:""));
  return page;
}
const stored = page => page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
const storedCanvas = async (page,id) => (await stored(page)).processes.find(item=>item.id===id).canvas;
const nodeText = (canvas,id) => canvas.nodes.find(node=>node.id===id)?.text;

async function tabsFlow(browser) {
  const data=workspace({processes:[{id:"k01",name:"Kaksi välilehteä",canvasPath:"data/projektipoyta/prosessit/k01.canvas",
    canvas:{nodes:[text("yksi",0,0,"# Yksi\n\nAlku"),text("kaksi",320,0,"# Kaksi\n\nAlku")],edges:[]}}]});
  const context=await newContext(browser,data);
  const a=await open(context,"kanvas=k01"), b=await open(context,"kanvas=k01");
  for(const page of [a,b]) await board(page).getByRole("heading",{name:"Kaksi välilehteä"}).waitFor();
  // B has the other card's field open while A saves.
  await direct(b,"kaksi").focus();
  await direct(a,"yksi").fill("A:n teksti");
  await a.locator("#process-title").focus();
  await direct(b,"kaksi").fill("B:n teksti");
  await b.locator("#process-title").focus();
  let canvas=await storedCanvas(a,"k01");
  assert.match(nodeText(canvas,"yksi"),/A:n teksti/,"A:n muutos säilyy, kun B muokkaa toista korttia");
  assert.match(nodeText(canvas,"kaksi"),/B:n teksti/);
  // Unfocused B picks up A's later change and keeps it when editing.
  await direct(a,"yksi").fill("A toinen");
  await a.locator("#process-title").focus();
  await b.waitForFunction(()=>/A toinen/.test(find(currentProcess().data.nodes,"yksi").text));
  await direct(b,"kaksi").fill("B toinen");
  canvas=await storedCanvas(b,"k01");
  assert.match(nodeText(canvas,"yksi"),/A toinen/);
  assert.match(nodeText(canvas,"kaksi"),/B toinen/);
  // A focused field shows the other tab's newer text right away and keeps typing on top of it.
  await direct(b,"yksi").focus();
  await direct(a,"yksi").fill("A kolmas");
  await a.locator("#process-title").focus();
  await b.waitForFunction(()=>document.activeElement?.value?.includes("A kolmas"));
  await b.keyboard.press("End");
  await b.keyboard.type(" ja B");
  await b.locator("#process-title").focus();
  canvas=await storedCanvas(b,"k01");
  assert.match(nodeText(canvas,"yksi"),/A kolmas ja B/);
  // Simultaneous write before the other tab heard of it: both versions remain available.
  const local=await b.evaluate(()=>{const view=currentProcess();return view.data;});
  await a.evaluate(()=>{const view=currentProcess(),node=find(view.data.nodes,"yksi");
    persistProcess(view,{...view.data,nodes:view.data.nodes.map(item=>item===node?{...node,text:"# Yksi\n\nA samaan"}:item)});});
  await b.waitForFunction(()=>JSON.stringify(state.processes).includes("A samaan"));
  await b.evaluate(local=>{const view=currentProcess();view.data=local;view.base=local;
    persistProcess(view,{...local,nodes:local.nodes.map(item=>item.id==="yksi"?{...item,text:"# Yksi\n\nB samaan"}:item)});},local);
  canvas=await storedCanvas(b,"k01");
  assert.equal(nodeText(canvas,"yksi"),"# Yksi\n\nB samaan");
  assert.equal(nodeText(canvas,"yksi-toinen"),"# Yksi\n\nA samaan","Toisen välilehden versio säilyy kopiona");
  await a.reload();
  await board(a).getByRole("heading",{name:"Kaksi välilehteä"}).waitFor();
  assert.equal(await a.evaluate(()=>currentProcess().data.nodes.length),3);
  assert.deepEqual([...a.errors,...b.errors],[]);
  await context.close();
}

const slotData=(duration)=>workspace({
  templates:[{id:"pohja",title:"Ajastettu tehtävä",description:""}],
  rules:[{id:"r",templateId:"pohja",projectId:"p",assignee:"owner",start:"2026-12-01",enabled:false,unit:"once",interval:1,extras:[],editors:[],needs:[]}],
  sessions:[{id:"s",title:"Aamu",day:"2026-12-01",start:540,duration,assignees:["owner"],projectId:"",notes:"",creator:"owner",locked:false}],
  tasks:[{id:"r@2026-12-01",ruleId:"r",projectId:"p",release:"2026-12-01",done:false,sessionId:"s",slotStart:45,slotEnd:55}],
  processes:["a","b","c"].map(id=>({id,name:"Kartta "+id,canvasPath:"data/projektipoyta/prosessit/"+id+".canvas",canvas:{nodes:[text(id+"-kortti",0,0,"# Kortti "+id)],edges:[]}}))
});
async function seriesFlow(browser) {
  const context=await newContext(browser,slotData(60));
  const page=await open(context);
  await page.evaluate(()=>openModal("slot-series","s"));
  const dialog=page.locator("dialog[open]");
  await dialog.locator('[name="duration"]').fill("30");
  await dialog.getByRole("button",{name:"Aloita toisto"}).click();
  await page.locator("#toast.visible",{hasText:"vähintään 55 min"}).waitFor();
  let data=await stored(page);
  assert.equal(data.slotSeries?.length||0,0,"Liian lyhyttä sarjaa ei luotu");
  assert.equal(data.sessions[0].duration,60);
  // Even a direct invalid change is not written to the browser.
  await page.evaluate(()=>{state.sessions[0].duration=30;persist();});
  data=await stored(page);
  assert.equal(data.sessions[0].duration,60);
  await page.reload();
  assert.equal((await stored(page)).processes.length,3);
  assert.deepEqual(page.errors,[]);
  await context.close();
}
async function repairFlow(browser) {
  // A workspace saved by the old version with a too short slot opens and keeps every map.
  const context=await newContext(browser,slotData(30));
  const page=await open(context,"");
  await page.locator("#toast.visible",{hasText:"korjattiin"}).waitFor();
  const data=await stored(page);
  assert.equal(data.processes.length,3);
  assert.equal(data.sessions[0].duration,55);
  assert.equal(data.tasks[0].slotEnd,55);
  assert(await page.evaluate(key=>Boolean(localStorage.getItem(key+".ennen-korjausta")),KEY));
  await context.close();
}
async function rescueFlow(browser) {
  // Unrepairable data: the backup button hands out the untouched original instead of an empty workspace.
  const broken=slotData(60);
  broken.tasks[0].ruleId="puuttuu";
  const context=await newContext(browser,broken,{acceptDownloads:true});
  const page=await open(context,"");
  await page.evaluate(()=>openModal("settings"));
  const [download]=await Promise.all([page.waitForEvent("download"),page.locator("dialog[open]").getByRole("button",{name:"Tallenna JSON"}).click()]);
  // Chromium headless names blob downloads "download"; the name is checked via downloadBackup.
  const saved=JSON.parse(readFileSync(await download.path(),"utf8"));
  assert.equal(saved.processes.length,3,"Pelastustiedostossa on kaikki kolme karttaa");
  assert.equal(saved.tasks[0].ruleId,"puuttuu");
  assert.equal((await stored(page)).processes.length,3,"Alkuperäinen tallenne säilyy selaimessa");
  await context.close();
}

async function holviBackupFlow(browser) {
  const {holviDouble,pageWith,oldPath}=require("./prosessit.cjs");
  const double=holviDouble();
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1280,height:800},acceptDownloads:true},{
    fn:()=>{localStorage.setItem("projektipoyta.holvi.avain","test-only");window.showSaveFilePicker=undefined;}
  },double);
  await page.goto(appUrl+"?tila=holvi");
  await page.waitForFunction(()=>state.projects.some(p=>p.id==="vanha")&&!holvi.busy);
  await page.evaluate(()=>openModal("settings"));
  const [download]=await Promise.all([page.waitForEvent("download"),page.locator("dialog[open]").getByRole("button",{name:"Tallenna JSON"}).click()]);
  const saved=JSON.parse(readFileSync(await download.path(),"utf8"));
  const project=saved.projects.find(row=>row.id==="vanha");
  assert.equal(project.canvasPath,oldPath);
  assert.equal(project.canvas.nodes[0].id,"vanha-kortti","Holvi-kartan sisältö on varmuuskopiossa");
  await page.locator("#toast.visible",{hasText:"Mukana 1 kartan sisältö"}).waitFor();
  // Restoring the same file stages the map as a local draft of the same path.
  await page.evaluate(text=>{const backup=normalizeState(JSON.parse(text));stageImportedCanvases(backup);},JSON.stringify(saved));
  assert(await page.evaluate(path=>JSON.parse(localStorage.getItem(canvasCacheKey(path))).data.nodes[0].id==="vanha-kortti",oldPath));
  assert.deepEqual(errors,[]);
  await context.close();
}

const canvasData=(id,name,nodes,edges=[])=>workspace({processes:[{id,name,canvasPath:"data/projektipoyta/prosessit/"+id+".canvas",canvas:{nodes,edges}}]});
async function boardMenu(page,action){
  await board(page).locator('[data-process="board-menu"]:visible').click();
  await menu(page).locator('[data-process="'+action+'"]').click();
}
const visibleIn=(page,id)=>page.evaluate(id=>{
  const scroller=document.querySelector("main#process .process-scroller").getBoundingClientRect();
  const box=document.querySelector('[data-process-card="'+id+'"]').getBoundingClientRect();
  return box.width>0&&box.left>=scroller.left-1&&box.right<=scroller.right+1&&box.top>=scroller.top-1&&box.bottom<=scroller.bottom+1;
},id);
async function fitFlow(browser) {
  const cases=[
    ["kaukana",[text("a",12000,0,"# A"),text("b",12320,0,"# B")]],
    ["negatiivinen",[text("a",-9000,-7000,"# A"),text("b",-8700,-7000,"# B")]],
    ["hajallaan",[text("a",-20000,0,"# A"),text("b",20000,9000,"# B")]]
  ];
  for(const [name,nodes] of cases){
    const context=await newContext(browser,canvasData("k02","Sovitus",nodes));
    const page=await open(context,"kanvas=k02");
    await board(page).getByRole("heading",{name:"Sovitus"}).waitFor();
    await boardMenu(page,"fit");
    for(const id of ["a","b"]) assert(await visibleIn(page,id),name+": kortti "+id+" näkyy sovituksen jälkeen");
    assert.deepEqual(page.errors,[]);
    await context.close();
  }
}
async function phoneAddFlow(browser) {
  const nodes=[...Array(29)].map((_,i)=>text("k"+i,0,i*200,"# Kortti "+i));
  for(const width of [320,390]){
    const context=await newContext(browser,canvasData("k03","Pitkä",nodes),{viewport:{width,height:800},isMobile:true,hasTouch:true});
    const page=await open(context,"kanvas=k03");
    await board(page).getByRole("heading",{name:"Pitkä"}).waitFor();
    assert(await page.evaluate(()=>currentProcess().list),"Puhelin avaa korttilistan");
    await board(page).locator('[data-process="add"]:visible').tap();
    await page.keyboard.type("Ensimmäiset merkit");
    const last=await page.evaluate(()=>currentProcess().data.nodes.at(-1));
    assert.equal(await page.evaluate(()=>currentProcess().data.nodes.length),30,"Yksi napautus, yksi kortti");
    assert.match(last.text,/Ensimmäiset merkit/,width+" px: kirjoitus menee uuteen korttiin");
    assert(await page.evaluate(()=>processDetail.open&&processDetail.contains(document.activeElement)));
    await context.close();
  }
}
async function sizeFlow(browser) {
  const tiny={...text("vanha",300,0,"# Vanha pieni"),width:40,height:30};
  const context=await newContext(browser,canvasData("k06","Koko",[text("a",0,0,"# A"),tiny]));
  const page=await open(context,"kanvas=k06");
  await board(page).getByRole("heading",{name:"Koko"}).waitFor();
  await page.evaluate(()=>editProcess(currentProcess(),"info","a"));
  const form=overlay(page).locator('[data-canvas-form="position"]');
  await overlay(page).locator(".process-position summary").click();
  await form.locator('[name="width"]').fill("1");
  await form.locator('[name="height"]').fill("1");
  await form.getByRole("button",{name:"Aseta"}).click();
  assert.equal(await form.locator('[name="width"]').evaluate(input=>input.validity.rangeUnderflow),true,"Lomake kertoo rajan");
  await page.evaluate(()=>{const form=processDetail.querySelector('[data-canvas-form="position"]');form.noValidate=true;form.requestSubmit();});
  let node=await page.evaluate(()=>find(currentProcess().data.nodes,"a"));
  assert.deepEqual([node.width,node.height],[136,90],"Pienin koko on sama kuin vedossa");
  // An older small card keeps its size when only its place changes.
  await page.evaluate(()=>editProcess(currentProcess(),"info","vanha"));
  await overlay(page).locator(".process-position summary").click();
  await overlay(page).locator('[data-canvas-form="position"] [name="x"]').fill("400");
  await overlay(page).locator('[data-canvas-form="position"]').getByRole("button",{name:"Aseta"}).click();
  node=await page.evaluate(()=>find(currentProcess().data.nodes,"vanha"));
  assert.deepEqual([node.x,node.width,node.height],[400,40,30]);
  assert.deepEqual(page.errors,[]);
  await context.close();
}
async function removeFlow(browser) {
  const frame={...text("kehys",0,0,"# Kehys",{projektipoyta:{version:1,kind:"frame"}}),width:400,height:400};
  const child=text("lapsi",20,60,"# Lapsi",{projektipoyta:{version:1,frameId:"kehys",frameOrder:0}});
  const context=await newContext(browser,canvasData("k08","Irrotus",[frame,child,text("yksin",600,0,"# Yksin")],[{id:"n",fromNode:"lapsi",toNode:"yksin",toEnd:"arrow"}]));
  const page=await open(context,"kanvas=k08");
  await board(page).getByRole("heading",{name:"Irrotus"}).waitFor();
  await page.evaluate(()=>editProcess(currentProcess(),"info","lapsi"));
  assert.equal(await overlay(page).getByRole("button",{name:"Irrota kortti"}).count(),0,"Harhaanjohtava nimi poistui");
  await overlay(page).getByRole("button",{name:"Irrota kehyksestä"}).click();
  const node=await page.evaluate(()=>find(currentProcess().data.nodes,"lapsi"));
  assert(node&&!node.projektipoyta?.frameId,"Kortti irtosi kehyksestä ja säilyi");
  assert.equal(await page.evaluate(()=>currentProcess().data.edges.length),1,"Nuoli säilyi");
  await page.evaluate(()=>editProcess(currentProcess(),"info","yksin"));
  assert.equal(await overlay(page).getByRole("button",{name:"Irrota kehyksestä"}).count(),0);
  await overlay(page).getByRole("button",{name:"Poista kortti"}).click();
  await menu(page).getByRole("button",{name:"Poista kortti"}).click();
  assert.equal(await page.evaluate(()=>find(currentProcess().data.nodes,"yksin")),undefined);
  assert.deepEqual(page.errors,[]);
  await context.close();
}
async function arrowFlow(browser) {
  const context=await newContext(browser,canvasData("k09","Nuolet",[text("a",0,0,"# A"),text("b",320,0,"# B")]));
  const page=await open(context,"kanvas=k09");
  await board(page).getByRole("heading",{name:"Nuolet"}).waitFor();
  await page.evaluate(()=>editProcess(currentProcess(),"link","a"));
  const options=await overlay(page).locator('[name="target"] option').evaluateAll(list=>list.map(option=>option.value).filter(Boolean));
  assert.deepEqual(options,["b"],"Lähtökortti ei ole kohdevaihtoehto");
  await page.evaluate(()=>{const view=currentProcess();updateProcess(view,{...view.data,nodes:view.data.nodes.filter(node=>node.id==="a")});editProcess(view,"link","a");});
  await overlay(page).getByText("Nuoli tarvitsee toisen kortin").waitFor();
  assert.deepEqual(page.errors,[]);
  await context.close();
}

async function draftScopeFlow(browser) {
  const context=await newContext(browser,workspace());
  const page=await open(context,"demo=mittari");
  const id="demo-kysely";
  await page.evaluate(id=>{const view=currentProcess(),node=find(view.data.nodes,id);processReplaceNode(view,node,processPatch(node,"mode","edit"));},id);
  await card(page,id).locator('[name="q:Valmiit"]').fill("37");
  await page.evaluate(id=>editProcess(currentProcess(),"info",id),id);
  const scope=overlay(page).locator('select[data-process-edit="surveyScope"]');
  assert.equal(await overlay(page).locator('[name="q:Valmiit"]').inputValue(),"37");
  await scope.selectOption("process");
  assert.equal(await overlay(page).locator('[name="q:Valmiit"]').inputValue(),"","Toinen rajaus aloittaa oman luonnoksensa");
  await scope.selectOption("project");
  assert.equal(await overlay(page).locator('[name="q:Valmiit"]').inputValue(),"37","Alkuperäinen luonnos palautui");
  assert.equal(await page.evaluate(()=>state.responses.length),0,"Mitään ei arkistoitu");
  assert.deepEqual(page.errors,[]);
  await context.close();
}
async function deleteSurveyFlow(browser) {
  const context=await newContext(browser,workspace());
  const page=await open(context,"demo=mittari");
  const id="demo-kysely";
  await card(page,id).locator('[name="q:Valmiit"]').fill("3");
  await card(page,id).locator('[name="q:Tarkistetut"]').fill("4");
  await card(page,id).getByRole("button",{name:"Lähetä vastaus"}).click();
  await card(page,"demo-kaava").locator("output").getByText("7",{exact:true}).waitFor();
  await page.evaluate(()=>{closeProcess();openModal("confirm-delete-survey","kprosessidemomittari");});
  const dialog=page.locator("dialog[open]");
  await dialog.getByText("Käytössä kartoilla: Demo · luovutuksen mittari (1 kortti)",{exact:false}).waitFor();
  await dialog.getByText("Arkistoidut vastaukset (1) säilyvät",{exact:false}).waitFor();
  assert.equal(await dialog.getByText("mittarit säilyvät").count(),0,"Harhaanjohtava lupaus poistui");
  await dialog.getByRole("button",{name:"Poista silti"}).click();
  assert.equal(await page.evaluate(()=>state.responses.length),1);
  for(const mode of ["metrics","archive"])
    assert(await page.evaluate(mode=>{view="surveys";surveyMode=mode;render();return root.textContent.includes("Luovutuksen mittari");},mode),"Vastaus näkyy: "+mode);
  // K10: the formula card names the missing survey instead of blaming the formula.
  await page.evaluate(()=>openProcess(METRIC_DEMO,true));
  const error=card(page,"demo-kaava").locator(".result-error");
  await error.waitFor();
  assert.match(await error.textContent(),/kysely puuttuu/);
  assert.doesNotMatch(await error.textContent(),/kirjoitusasu/);
  // A broken formula still gets the spelling message.
  await page.evaluate(()=>{const view=currentProcess(),node=find(view.data.nodes,"demo-kaava");
    processReplaceNode(view,node,processPatch(node,"formula","=1 +"));});
  await card(page,"demo-kaava").locator(".result-error",{hasText:"kirjoitusasu"}).waitFor();
  assert.deepEqual(page.errors,[]);
  await context.close();
}

async function missingLinkFlow(browser) {
  const context=await newContext(browser,workspace());
  const page=await open(context,"kanvas=olematon");
  await page.locator("#toast.visible",{hasText:"Linkin karttaa ei löydy työtilasta Kokeilu"}).waitFor();
  assert.equal(await page.evaluate(()=>view),"processes","Karttaluettelo avautuu");
  assert.doesNotMatch(page.url(),/kanvas=/);
  assert.deepEqual(page.errors,[]);
  await context.close();
  // Holvi: wait for the sync, then report a map that really is missing.
  const {holviDouble,pageWith}=require("./prosessit.cjs");
  const double=holviDouble();
  const holviPage=await pageWith(browser,{viewport:{width:1280,height:800}},{fn:()=>localStorage.setItem("projektipoyta.holvi.avain","test-only")},double);
  await holviPage.page.goto(appUrl+"?tila=holvi&kanvas=olematon");
  await holviPage.page.locator("#toast.visible",{hasText:"Linkin karttaa ei löydy työtilasta Holvi"}).waitFor();
  assert.equal(await holviPage.page.evaluate(()=>state.projects.some(p=>p.id==="vanha")),true,"Ilmoitus tuli vasta Holvi-haun jälkeen");
  assert.deepEqual(holviPage.errors,[]);
  await holviPage.context.close();
}

async function remoteRefreshFlow(browser) {
  const {holviDouble,pageWith,oldPath}=require("./prosessit.cjs");
  const double=holviDouble();
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1280,height:800}},{fn:()=>localStorage.setItem("projektipoyta.holvi.avain","test-only")},double);
  await page.goto(appUrl+"?tila=holvi");
  await page.waitForFunction(()=>state.projects.some(p=>p.id==="vanha")&&!holvi.busy);
  await page.evaluate(()=>openProcess("vanha",false));
  await page.waitForFunction(()=>currentProcess()&&!currentProcess().loading&&currentProcess().data.nodes.length===1);
  const old=double.read(oldPath);
  // Nothing being edited: the map refreshes by itself and keeps the view.
  double.externalWrite(oldPath,{...old,nodes:[...old.nodes,text("toinen",320,0,"# Toiselta laitteelta")]});
  const scale=await page.evaluate(()=>currentProcess().scale);
  await page.evaluate(()=>checkRemoteCanvas(currentProcess()));
  await page.locator("#toast.visible",{hasText:"Kartta päivittyi Holvista"}).waitFor();
  assert.equal(await page.evaluate(()=>currentProcess().data.nodes.length),2);
  assert.equal(await page.evaluate(()=>currentProcess().scale),scale,"Näkymä ei hypännyt");
  // An edit under way: only a notice; the newer version is combined when the edit is done.
  await direct(page,"toinen").focus();
  const remote=double.read(oldPath);
  double.externalWrite(oldPath,{...remote,nodes:[...remote.nodes,text("kolmas",640,0,"# Kolmas")]});
  await page.evaluate(()=>checkRemoteCanvas(currentProcess()));
  await page.locator("#toast.visible",{hasText:"uudempi versio"}).waitFor();
  assert.equal(await page.evaluate(()=>currentProcess().data.nodes.length),2,"Keskeneräistä muokkausta ei häiritty");
  await direct(page,"toinen").fill("Oma lisäys");
  await page.locator("#process-title").focus();
  await page.waitForFunction(()=>currentProcess().data.nodes.length===3&&!currentProcess().dirty&&!currentProcess().saving);
  const saved=double.read(oldPath);
  assert.match(saved.nodes.find(node=>node.id==="toinen").text,/Oma lisäys/);
  assert(saved.nodes.some(node=>node.id==="kolmas"),"Holvin muutos ja oma muokkaus yhdistyivät");
  assert.deepEqual(errors,[]);
  await context.close();
}

const flows=[["K01 kaksi välilehteä",tabsFlow],["T01 toistosarja",seriesFlow],["T02 korjaus",repairFlow],["T02 pelastusvienti",rescueFlow],["H01 Holvi-varmuuskopio",holviBackupFlow],
  ["K02 Sovita",fitFlow],["K03 puhelimen Lisää kortti",phoneAddFlow],["K06 kortin koko",sizeFlow],["K08 irrotus ja poisto",removeFlow],["K09 nuolen kohde",arrowFlow],
  ["K04 luonnos ja rajaus",draftScopeFlow],["K05 K10 kyselyn poisto",deleteSurveyFlow],["K07 puuttuva kartta",missingLinkFlow],["Holvi-päivitys avoimeen karttaan",remoteRefreshFlow]];
async function main(){
  const only=process.argv.slice(2);
  const browser=await chromium.launch();
  try{
    for(const [name,flow] of flows){
      if(only.length&&!only.some(word=>name.toLowerCase().includes(word.toLowerCase()))) continue;
      await flow(browser);
      console.log("PASS chromium: "+name);
    }
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
