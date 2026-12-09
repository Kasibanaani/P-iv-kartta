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

const flows=[["K01 kaksi välilehteä",tabsFlow],["T01 toistosarja",seriesFlow],["T02 korjaus",repairFlow],["T02 pelastusvienti",rescueFlow],["H01 Holvi-varmuuskopio",holviBackupFlow]];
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
