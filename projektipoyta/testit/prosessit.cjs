const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {readFileSync} = require("node:fs");
const path = require("node:path");
const {chromium, webkit} = require("playwright");

const html = readFileSync(path.join(__dirname, "../index.html"), "utf8");
const fixture = JSON.parse(readFileSync(path.join(__dirname, "demo-luovutus.ehdotukset.json"), "utf8"));
const appUrl = "https://projektipoyta.test/";
const holviUrl = "https://api.github.com/repos/Kasibanaani/vault123";
const deskPath = "data/projektipoyta.json";
const oldPath = "data/projektipoyta/kanvaasit/vanha.canvas";
const task = {id:"toisto@2026-12-01",ruleId:"toisto",projectId:"vanha",release:"2026-12-01",done:false,sessionId:""};
const oldCanvas = {
  nodes: [{id:"vanha-kortti",type:"file",file:"muistiinpanot/vanha.md",title:"Vanha Holvi-viite",x:-32,y:0,width:240,height:144}],
  edges: []
};
function oldWorkspace(projectCanvas) {
  return {
    version:1,demo:false,accent:"coral",
    people:[{id:"owner",name:"Testikäyttäjä",handle:"testi",permission:"admin"}],
    projects:[{id:"vanha",name:"Vanha projekti",description:"",owner:"owner",color:"coral",...projectCanvas}],
    templates:[{id:"pohja",title:"Olemassa oleva tehtävä",description:""}],
    rules:[{id:"toisto",templateId:"pohja",projectId:"vanha",assignee:"owner",start:"2026-12-01",
      enabled:false,unit:"once",interval:1,extras:[],editors:[],needs:[]}],
    tasks:[task],sessions:[],notes:[]
  };
}
const sha = text => createHash("sha1").update("blob "+Buffer.byteLength(text)+"\0").update(text).digest("hex");
function holviDouble() {
  const files = new Map(), trees = new Map(), commits = new Map(), writes = [];
  let counter = 0, head = "head-0", tree = "tree-0";
  const put = (target,name,text) => target.set(name,{text,sha:sha(text)});
  const externalWrite = (name,value) => {
    put(files,name,typeof value==="string"?value:JSON.stringify(value));
    head="head-"+(++counter); tree="tree-"+counter;
  };
  externalWrite(deskPath,oldWorkspace({canvasPath:oldPath}));
  externalWrite(oldPath,oldCanvas);
  externalWrite("muistiinpanot/vanha.md","# Vanha muistiinpano\n\nTämä on testiviite.");
  const read = name => JSON.parse(files.get(name).text);
  async function request(route) {
    const req=route.request(), method=req.method(), endpoint=decodeURIComponent(new URL(req.url()).pathname.slice("/repos/Kasibanaani/vault123".length));
    const body=req.postDataJSON();
    const respond=(status,json)=>route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    if(method==="GET"&&endpoint==="/branches/main") return respond(200,{commit:{sha:head,commit:{tree:{sha:tree}}}});
    if(endpoint.startsWith("/contents/")){
      const name=endpoint.slice("/contents/".length), file=files.get(name);
      if(method==="GET") return file?respond(200,{sha:file.sha,encoding:"base64",content:Buffer.from(file.text).toString("base64")}):respond(404,{});
      if(method==="PUT"){
        if((file?.sha||"")!==(body.sha||"")) return respond(409,{message:"SHA mismatch"});
        externalWrite(name,Buffer.from(body.content,"base64").toString("utf8"));
        writes.push(name);
        return respond(file?200:201,{content:{sha:files.get(name).sha}});
      }
    }
    if(method==="POST"&&endpoint==="/git/trees"){
      const next="tree-"+(++counter), changes=new Map(trees.get(body.base_tree));
      for(const item of body.tree) put(changes,item.path,item.content);
      trees.set(next,changes);
      return respond(201,{sha:next});
    }
    if(method==="POST"&&endpoint==="/git/commits"){
      const next="head-"+(++counter);
      commits.set(next,body);
      return respond(201,{sha:next});
    }
    if(method==="PATCH"&&endpoint==="/git/refs/heads/main"){
      const next=commits.get(body.sha);
      if(next.parents[0]!==head) return respond(409,{message:"Non-fast-forward"});
      for(const [name,file] of trees.get(next.tree)){
        writes.push(name);files.set(name,file);
      }
      tree=next.tree;head=body.sha;
      return respond(200,{});
    }
    throw Error("Odottamaton Holvi-pyyntö "+method+" "+endpoint);
  }
  return {request,externalWrite,read,writes};
}
async function pageWith(browser,options={},setup=null,double=null) {
  const context=await browser.newContext(options);
  if(setup) await context.addInitScript(setup.fn,setup.data);
  await context.route("**/*",async route=>{
    const url=route.request().url();
    if(url.startsWith(appUrl)) return route.fulfill({status:200,contentType:"text/html; charset=utf-8",body:html});
    if(double&&url.startsWith(holviUrl+"/")) return double.request(route);
    return route.abort();
  });
  const page=await context.newPage();
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  return {page,context,errors};
}
const board = page => page.locator("dialog#process");
const control = (page,action) => board(page).locator('[data-process="'+action+'"]:visible');
const card = (page,id) => board(page).locator('[data-process-card="'+id+'"]');
const position = (page,id) => page.evaluate(id=>{
  const {x,y}=find(currentProcess().data.nodes,id);
  return {x,y};
},id);
async function navigation(page,id){
  await page.locator('summary[title="Päävalikko"]').click();
  await page.locator('.main-menu [data-action="view"][data-id="'+id+'"]').click();
}
async function dragCard(page,id,touch=false) {
  const handle=card(page,id).locator('[data-process-gesture="move"]');
  await handle.scrollIntoViewIfNeeded();
  const rect=await handle.boundingBox();
  assert(rect&&rect.width>0&&rect.height>0,"Siirtokahva näkyy");
  const x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
  if(touch){
    const client=await page.context().newCDPSession(page);
    await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
    await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+26,y:y+12}]});
    await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+53,y:y+28}]});
    await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await client.detach();
  } else {
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+53,y+28,{steps:5});
    await page.mouse.up();
  }
  await page.waitForFunction(()=>!currentProcess()?.gesture);
}
async function openCard(page,id) {
  await board(page).locator('[data-process="info"][data-key="'+id+'"]:visible').click();
}
async function newBoard(page,title){
  await page.getByRole("button",{name:"Uusi kartta",exact:true}).click();
  await page.getByLabel("Kartan nimi").fill(title);
  assert.equal(await page.getByLabel("Projekti (valinnainen)").inputValue(),"");
  await page.getByRole("button",{name:"Luo kartta"}).click();
  await board(page).getByRole("heading",{name:title,exact:true}).waitFor();
  return page.evaluate(()=>currentProcess().id);
}
async function addCard(page,title,preview) {
  await control(page,"add").click();
  await board(page).getByLabel("Otsikko",{exact:true}).fill(title);
  await board(page).getByLabel("Lyhyt esikatselu").fill(preview);
  await board(page).getByLabel("Tarkoitus",{exact:true}).fill("Testaa tallennus.");
  await board(page).getByLabel("Lähteet (yksi rivillä)").fill("Demolähde A\nDemolähde B");
  await board(page).getByLabel("Avoimet kysymykset (yksi rivillä)").fill("Kuka kuittaa?");
  await board(page).getByLabel("Päätöksen ehto").fill("Kuittaus näkyy molemmille.");
  await board(page).getByRole("button",{name:"Tallenna",exact:true}).click();
  await board(page).getByRole("heading",{name:title,exact:true}).waitFor();
  return page.evaluate(()=>currentProcess().data.nodes.at(-1).id);
}
async function openOldProject(page,holvi=false){
  await navigation(page,"projects");
  await page.locator('.project-card [data-action="project"][data-id="vanha"]').click();
  await page.getByRole("button",{name:"Avaa prosessikanvas"}).click();
  await card(page,"vanha-kortti").waitFor();
  assert.equal((await position(page,"vanha-kortti")).x,-32);
  if(holvi){
    await card(page,"vanha-kortti").getByRole("button",{name:"Avaa muistiinpano"}).click();
    await page.locator("#vault-notes").getByText("Tämä on testiviite.",{exact:false}).waitFor();
  }
}
async function localFlow(browser) {
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1280,height:800}},{
    fn:fixture=>localStorage.setItem("projektipoyta.kokeilu.data.v1",JSON.stringify(fixture)),
    data:oldWorkspace({canvas:oldCanvas})
  });
  await page.goto(appUrl+"?kokeilu=1&demo=luovutus&tila=holvi");
  await board(page).getByRole("heading",{name:"Työn luovutus kahden tiimin välillä"}).waitFor();
  assert.equal(await page.evaluate(()=>HOLVI),false);
  assert.equal(await board(page).locator(".process-edge-label").count(),2);
  await board(page).getByRole("button",{name:/^Nuoli: Vastaanottava tiimi → Valmisteleva tiimi/}).click();
  await board(page).getByLabel("Nuolen selite").fill("Kuittaus yhteiseen lokiin");
  await board(page).getByRole("button",{name:"Tallenna",exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>currentProcess().data.edges.map(e=>[e.fromNode,e.toNode,e.label])),[
    ["lahettaja","vastaanottaja","Luovutuspaketti"],
    ["vastaanottaja","lahettaja","Kuittaus yhteiseen lokiin"]
  ]);
  const before=await position(page,"vastaanottaja");
  await dragCard(page,"vastaanottaja");
  const after=await position(page,"vastaanottaja");
  assert(after.x>before.x&&after.y>before.y);
  await openCard(page,"vastaanottaja");
  await board(page).getByText("Mihin kanavaan kuittaus kuuluu, jotta molemmat tiimit löytävät sen?").waitFor();
  await board(page).getByText("Vastuu siirtyy, kun vastaanottajan nimi ja kuittausaika näkyvät yhteisessä luovutuslokissa.").waitFor();
  await board(page).locator("[data-process-proposals]").setInputFiles(path.join(__dirname,"demo-luovutus.ehdotukset.json"));
  await board(page).getByText(fixture.proposals[0].body,{exact:true}).waitFor();
  await control(page,"close").click();
  await page.locator('[data-action="open-independent"][data-id="demo-luovutus"]').click();
  assert.deepEqual(await position(page,"vastaanottaja"),after);
  await openCard(page,"vastaanottaja");
  await board(page).getByText(fixture.proposals[0].body,{exact:true}).waitFor();
  await control(page,"close").click();
  const id=await newBoard(page,"Erillinen testikartta");
  await addCard(page,"Ensimmäinen kortti","Lyhyt esimerkki.");
  assert.equal(await page.evaluate(id=>find(state.processes,id).canvasPath,id),"data/projektipoyta/prosessit/"+id+".canvas");
  await control(page,"settings").click();
  await page.getByLabel("Projekti (valinnainen)").selectOption("vanha");
  await page.locator("#detail").getByRole("button",{name:"Tallenna",exact:true}).click();
  await page.locator('[data-action="open-independent"][data-id="'+id+'"]').getByText("Vanha projekti",{exact:true}).waitFor();
  await openOldProject(page);
  await page.locator('#detail [data-action="open-independent"][data-id="'+id+'"]').waitFor({state:"attached"});
  await control(page,"close").click();
  await page.locator('#detail [data-action="open-independent"][data-id="'+id+'"]').click();
  await board(page).getByRole("heading",{name:"Erillinen testikartta"}).waitFor();
  assert.deepEqual(await page.evaluate(()=>state.tasks),[task]);
  assert.deepEqual(errors,[]);
  await context.close();
}
async function holviFlow(browser) {
  const double=holviDouble();
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1440,height:900}},{
    fn:()=>localStorage.setItem("projektipoyta.holvi.avain","test-only")
  },double);
  await page.goto(appUrl+"?tila=holvi");
  await page.waitForFunction(()=>state.projects.some(p=>p.id==="vanha")&&!holvi.busy);
  await navigation(page,"processes");
  const id=await newBoard(page,"Holvin testikartta");
  await control(page,"save-vault").waitFor();
  await page.waitForFunction(()=>!currentProcess().loading);
  const nodeId=await addCard(page,"Vastaanotto","Tarkista luovutus.");
  const canvasPath="data/projektipoyta/prosessit/"+id+".canvas";
  const proposalPath=canvasPath.replace(".canvas",".ehdotukset.json");
  await control(page,"save-vault").click();
  await board(page).getByText("Kanvaasi synkattu Holviin.").waitFor();
  await page.waitForFunction(()=>!holvi.busy&&Boolean(holviMeta().head)&&!holviHasLocalChanges());
  assert(double.read(deskPath).processes.some(p=>p.id===id&&p.canvasPath===canvasPath&&!p.projectId));
  const before=await position(page,nodeId);
  await dragCard(page,nodeId);
  const after=await position(page,nodeId);
  assert(after.x>before.x&&after.y>before.y);
  assert.equal(double.read(canvasPath).nodes[0].x,before.x);
  const proposal={...fixture.proposals[0],nodeId};
  double.externalWrite(proposalPath,{version:1,canvasId:id,proposals:[proposal]});
  await control(page,"reload").click();
  await page.waitForFunction(()=>!currentProcess().loading);
  assert.deepEqual(await position(page,nodeId),after);
  await openCard(page,nodeId);
  await board(page).getByText(proposal.reason,{exact:false}).waitFor();
  await board(page).getByText("Kuittaus näkyy molemmille.",{exact:true}).waitFor();
  await control(page,"save-vault").click();
  await board(page).getByText("Kanvaasi synkattu Holviin.").waitFor();
  assert.equal(double.read(canvasPath).nodes[0].x,after.x);
  assert.deepEqual(double.read(proposalPath).proposals,[proposal]);
  await control(page,"close").click();
  await page.reload();
  await navigation(page,"processes");
  await page.locator('[data-action="open-independent"][data-id="'+id+'"]').click();
  await openCard(page,nodeId);
  await board(page).getByText(proposal.body,{exact:true}).waitFor();
  assert.deepEqual(await position(page,nodeId),after);
  await dragCard(page,nodeId);
  const draft=await position(page,nodeId);
  const other=double.read(canvasPath);
  other.nodes[0].x+=400;
  double.externalWrite(canvasPath,other);
  await control(page,"save-vault").click();
  await board(page).getByText(/Kanvaasi muuttui Holvissa/).waitFor();
  assert.deepEqual(await position(page,nodeId),draft);
  assert.equal(double.read(canvasPath).nodes[0].x,other.nodes[0].x);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(canvasCacheKey(currentProcess().path))).data.nodes[0].x),draft.x);
  await control(page,"close").click();
  await openOldProject(page,true);
  assert.deepEqual(double.read(oldPath),oldCanvas);
  assert.deepEqual(double.read(deskPath).tasks,[task]);
  assert(!double.writes.includes(proposalPath));
  assert.deepEqual(errors,[]);
  await context.close();
}
async function narrowFlow(browser,engine) {
  for(const width of [320,390,820]){
    const {page,context,errors}=await pageWith(browser,{viewport:{width,height:900},hasTouch:true,isMobile:true});
    await page.goto(appUrl+"?kokeilu=1&demo=luovutus");
    if(width<=540){
      await board(page).getByRole("heading",{name:"Yhteydet"}).waitFor();
      assert.equal(await board(page).locator(".process-list [data-process=edge]").count(),2);
    }
    const receiving=board(page).locator('[data-process="info"][data-key="vastaanottaja"]:visible');
    await receiving.tap();
    await board(page).getByText("Tiimien yhteinen luovutusloki",{exact:false}).waitFor();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&
      processDialog.querySelector(".process-shell").scrollWidth<=processDialog.clientWidth+1));
    await board(page).locator(".process-inspector [data-process=inspector-close]").tap();
    if(width<=540) await control(page,"list").tap();
    if(engine==="chromium"){
      const before=await position(page,"lahettaja");
      await dragCard(page,"lahettaja",true);
      const after=await position(page,"lahettaja");
      assert(after.x>before.x&&after.y>before.y,"Kosketusraahaus siirtää korttia leveydellä "+width);
    }
    assert.deepEqual(errors,[]);
    await context.close();
    console.log("PASS "+engine+" "+width+" px, kortit ja kosketus");
  }
}
async function main() {
  for(const [engine,runner] of [["chromium",chromium],["webkit",webkit]]){
    if(process.argv[2]&&process.argv[2]!==engine) continue;
    const executablePath=engine==="chromium"?process.env.CHROMIUM_PATH:undefined;
    const browser=await runner.launch({executablePath});
    try {
      await localFlow(browser);
      console.log("PASS "+engine+" "+browser.version()+", paikallinen demo, ehdotustiedosto, uusi kartta ja vanha kanvas");
      await holviFlow(browser);
      console.log("PASS "+engine+" "+browser.version()+", Holvi-testi, rinnakkaiset muutokset ja SHA-ristiriita");
      await narrowFlow(browser,engine);
    } finally { await browser.close(); }
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
