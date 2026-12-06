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
  let failCanvas=false;
  let counter = 0, head = "head-0", tree = "tree-0";
  const put = (target,name,text) => target.set(name,{text,sha:sha(text)});
  const externalWrite = (name,value) => {
    put(files,name,typeof value==="string"?value:JSON.stringify(value));
    head="head-"+(++counter); tree="tree-"+counter;
  };
  externalWrite(deskPath,oldWorkspace({canvasPath:oldPath}));
  externalWrite(oldPath,oldCanvas);
  externalWrite("data/sivut-vakiot.json",{version:1,subjects:["Asema"],variables:["tavoite"],values:[["Asema","tavoite",10]]});
  externalWrite("muistiinpanot/vanha.md","# Vanha muistiinpano\n\nTämä on testiviite.\n"+
    "((1.12.2026 klo 09.00; Asema: pisteet = 4))\n((2.12.2026; Asema: pisteet = 5))");
  const read = name => JSON.parse(files.get(name).text);
  async function request(route) {
    const req=route.request(), method=req.method(), endpoint=decodeURIComponent(new URL(req.url()).pathname.slice("/repos/Kasibanaani/vault123".length));
    const body=req.postDataJSON();
    const respond=(status,json)=>route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    if(method==="GET"&&endpoint==="/branches/main") return respond(200,{commit:{sha:head,commit:{tree:{sha:tree}}}});
    if(method==="GET"&&endpoint.startsWith("/git/trees/")) return respond(200,{tree:[...files].map(([path,file])=>({path,sha:file.sha,type:"blob"}))});
    if(endpoint.startsWith("/contents/")){
      const name=endpoint.slice("/contents/".length), file=files.get(name);
      if(method==="GET") return file?respond(200,{sha:file.sha,encoding:"base64",content:Buffer.from(file.text).toString("base64")}):respond(404,{});
      if(method==="PUT"){
        if(failCanvas&&name.endsWith(".canvas")){failCanvas=false;return respond(503,{message:"Testiverkko poikki"});}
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
  return {request,externalWrite,read,writes,failNextCanvas:()=>{failCanvas=true;}};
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
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  return {page,context,errors};
}
const board = page => page.locator("main#process");
const overlay = page => page.locator("#process-detail");
const control = (page,action) => board(page).locator('[data-process="'+action+'"]:visible');
const card = (page,id) => board(page).locator('[data-process-card="'+id+'"]');
const storedNode = (page,id) => page.evaluate(id=>find(currentProcess().data.nodes,id),id);
const position = async (page,id) => {
  const {x,y,width,height}=await storedNode(page,id);
  return {x,y,width,height};
};
async function navigation(page,id){
  await page.locator('summary[title="Päävalikko"]').click();
  await page.locator('.main-menu [data-action="view"][data-id="'+id+'"]').click();
}
async function drag(page,handle,xOffset,yOffset,touch=false){
  await handle.scrollIntoViewIfNeeded();
  const rect=await handle.boundingBox();
  assert(rect&&rect.width>0&&rect.height>0,"Raahauskohta näkyy");
  const x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
  if(touch){
    const client=await page.context().newCDPSession(page);
    await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
    await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+xOffset/2,y:y+yOffset/2}]});
    await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+xOffset,y:y+yOffset}]});
    await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await client.detach();
  }else{
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+xOffset,y+yOffset,{steps:5});
    await page.mouse.up();
  }
  await page.waitForFunction(()=>!currentProcess()?.gesture);
}
async function openCard(page,id){
  await board(page).locator('[data-process="info"][data-key="'+id+'"]:visible').click();
  await overlay(page).waitFor();
}
async function closeCard(page){
  await overlay(page).locator('header [data-process="inspector-close"]').click();
  await overlay(page).waitFor({state:"hidden"});
}
async function newBoard(page,title,projectId="",taskId=""){
  await page.getByRole("button",{name:"Uusi kartta",exact:true}).click();
  await page.getByLabel("Kartan nimi").fill(title);
  await page.getByLabel("Projekti (valinnainen)").selectOption(projectId);
  await page.getByLabel("Tehtävä (valinnainen)").selectOption(taskId);
  await page.getByRole("button",{name:"Luo kartta"}).click();
  await board(page).getByRole("heading",{name:title,exact:true}).waitFor();
  return page.evaluate(()=>currentProcess().id);
}
async function addCard(page,title,text){
  await control(page,"add").click();
  const id=await page.evaluate(()=>currentProcess().data.nodes.at(-1).id);
  const input=card(page,id).locator(".process-direct");
  await input.click();
  assert(await input.evaluate(el=>document.activeElement===el),"Yksi klikkaus asettaa kursorin.");
  await input.fill(text);
  await board(page).locator("#process-title").click();
  await openCard(page,id);
  await overlay(page).getByLabel("Otsikko",{exact:true}).fill(title);
  await overlay(page).getByLabel("Taustakuvaus tai tarkoitus").fill("Testaa tallennus.");
  await closeCard(page);
  return id;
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
    await page.locator('#vault-notes [data-vault-note="close"]').click();
  }
}
async function connectCards(page,from,to){
  const start=await card(page,from).locator(".process-port").boundingBox();
  const end=await card(page,to).locator(".process-card-title").boundingBox();
  await page.mouse.move(start.x+start.width/2,start.y+start.height/2);
  await page.mouse.down();
  await page.mouse.move(end.x+end.width/2,end.y+end.height/2,{steps:8});
  await page.mouse.up();
  await overlay(page).waitFor({state:"hidden"});
}
async function localFlow(browser){
  const data=oldWorkspace({canvas:oldCanvas});
  data.messages=[{id:"agent-testi-1",author:"Testiagentti",role:"agent",body:"Testivastaus",at:"2026-12-01T09:00:00Z",scope:"next"}];
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1280,height:800}},{
    fn:fixture=>{const key="projektipoyta.kokeilu.data.v1";if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(fixture));},
    data
  });
  await page.goto(appUrl+"?kokeilu=1&demo=luovutus&tila=holvi");
  await board(page).getByRole("heading",{name:"Työn luovutus kahden tiimin välillä"}).waitFor();
  assert.equal(await page.evaluate(()=>HOLVI),false);
  assert.deepEqual(await board(page).boundingBox(),{x:0,y:0,width:1280,height:800});
  const scroller=board(page).locator(".process-scroller");
  await page.mouse.move(1110,650);
  await page.mouse.down();
  await page.mouse.move(960,570,{steps:5});
  await page.mouse.up();
  assert(await scroller.evaluate(el=>el.scrollLeft>0&&el.scrollTop>0),"Tyhjä pinta panoroi molemmilla akseleilla.");
  const scale=await page.evaluate(()=>currentProcess().scale);
  await control(page,"zoom-in").click();
  assert(await page.evaluate(scale=>currentProcess().scale>scale,scale),"Zoomaus muuttaa mittakaavaa.");
  await control(page,"fit").click();
  await board(page).getByRole("button",{name:/^Nuoli: Vastaanottava tiimi → Valmisteleva tiimi/}).click();
  await overlay(page).getByLabel("Nuolen selite").fill("Kuittaus yhteiseen lokiin");
  await overlay(page).getByRole("button",{name:"Tallenna",exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>currentProcess().data.edges.map(e=>[e.fromNode,e.toNode,e.label])),[
    ["lahettaja","vastaanottaja","Luovutuspaketti"],["vastaanottaja","lahettaja","Kuittaus yhteiseen lokiin"]
  ]);
  const before=await position(page,"vastaanottaja");
  await drag(page,card(page,"vastaanottaja").locator(".process-card-title"),53,28);
  const after=await position(page,"vastaanottaja");
  assert(after.x>before.x&&after.y>before.y);
  await drag(page,card(page,"vastaanottaja").locator(".process-size"),75,48);
  const resized=await position(page,"vastaanottaja");
  assert(resized.width>after.width&&resized.height>after.height);
  const head=await card(page,"vastaanottaja").locator(".process-card-title").boundingBox();
  await page.mouse.move(head.x+head.width/2,head.y+head.height/2);
  await page.mouse.down();
  await page.mouse.move(head.x+head.width/2,head.y+head.height/2-28,{steps:7});
  await board(page).locator(".process-guide-h").waitFor({state:"attached"});
  await page.mouse.up();
  await openCard(page,"vastaanottaja");
  assert.match(await overlay(page).getByLabel("Ohjaavat kysymykset (yksi rivillä)").inputValue(),/Mihin kanavaan/);
  await closeCard(page);
  await board(page).locator("[data-process-proposals]").setInputFiles(path.join(__dirname,"demo-luovutus.ehdotukset.json"));
  await openCard(page,"vastaanottaja");
  await overlay(page).getByText(fixture.proposals[0].body,{exact:true}).waitFor();
  await closeCard(page);
  await control(page,"close").click();

  const first=await newBoard(page,"Sama nimi","vanha",task.id);
  const firstCard=await addCard(page,"Ensimmäinen kortti","Ensimmäisen oma teksti.");
  const secondCard=await addCard(page,"Toinen kortti","Vain ensimmäisellä kartalla.");
  await connectCards(page,firstCard,secondCard);
  await connectCards(page,secondCard,firstCard);
  assert.deepEqual(await page.evaluate(()=>currentProcess().data.edges.map(edge=>edge.label)),["",""]);
  assert.deepEqual(await page.evaluate(()=>currentProcess().data.edges.map(edge=>[edge.fromNode,edge.toNode])),[[firstCard,secondCard],[secondCard,firstCard]]);
  await openCard(page,firstCard);
  const select=overlay(page).getByLabel("Viitattava kohde");
  for(const [type,id] of [["project","vanha"],["task",task.id],["person","owner"],["agent","Testiagentti"]]){
    await select.selectOption(JSON.stringify([type,id]));
    await overlay(page).getByRole("button",{name:"Lisää viite",exact:true}).click();
  }
  await overlay(page).locator(".process-ref-list").getByText("AI-agentti · Testiagentti",{exact:true}).waitFor();
  await overlay(page).getByLabel("Kortin tila").selectOption("use");
  await closeCard(page);
  assert.equal(await card(page,firstCard).locator("[data-process-gesture]").count(),0);
  const locked=await position(page,firstCard);
  await drag(page,card(page,firstCard).locator(".process-card-title"),40,26);
  assert.deepEqual(await position(page,firstCard),locked);

  await control(page,"settings").click();
  await overlay(page).getByLabel("Kartan nimi").fill("Nimetty uudelleen");
  await overlay(page).getByRole("button",{name:"Tallenna asetukset"}).click();
  await board(page).getByRole("heading",{name:"Nimetty uudelleen"}).waitFor();
  assert.equal(new URL(page.url()).searchParams.get("kanvas"),first);
  await control(page,"close").click();
  const second=await newBoard(page,"Sama nimi","vanha",task.id);
  const another=await addCard(page,"Eri kartan kortti","Tämän kartan oma teksti.");
  assert.notEqual(first,second);
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>currentProcess().data.nodes.map(node=>node.id)),[another]);
  assert.equal(await card(page,another).locator("textarea").inputValue(),"Tämän kartan oma teksti.");

  await openCard(page,another);
  await overlay(page).getByLabel("Taustakuvaus tai tarkoitus").fill("Tallennetaan taustaklikkauksesta.");
  const target=await control(page,"add").boundingBox();
  await page.mouse.click(target.x+target.width/2,target.y+target.height/2);
  await overlay(page).waitFor({state:"hidden"});
  assert.equal(await board(page).locator("[data-process-card]").count(),1,"Taustapainike ei aktivoidu.");
  await page.reload();
  assert.equal((await storedNode(page,another)).projektipoyta.purpose,"Tallennetaan taustaklikkauksesta.");
  await control(page,"close").click();

  await page.getByRole("searchbox",{name:"Hae nimellä"}).fill("nimetty uudelleen");
  await page.locator('[data-action="open-independent"][data-id="'+first+'"]').waitFor();
  await page.locator('[data-action="open-independent"][data-id="'+second+'"]').waitFor({state:"hidden"});
  await openOldProject(page);
  await control(page,"close").click();
  for(const id of [first,second]) await page.locator('#detail [data-action="open-independent"][data-id="'+id+'"]').waitFor();
  await page.locator('#detail [data-action="open-independent"][data-id="'+first+'"]').click();
  await board(page).getByRole("heading",{name:"Nimetty uudelleen"}).waitFor();
  assert.deepEqual(await page.evaluate(()=>currentProcess().data.nodes.length),2);
  assert.equal(await page.evaluate(()=>currentProcess().data.edges.length),2);
  assert.match((await storedNode(page,firstCard)).text,/Ensimmäisen oma teksti/);
  assert.deepEqual((await storedNode(page,firstCard)).projektipoyta.refs.map(item=>item.type),["project","task","person","agent"]);
  await control(page,"close").click();

  await page.locator('#detail [data-action="task"][data-id="'+task.id+'"]').first().click();
  await page.locator('#detail [data-action="open-independent"][data-id="'+first+'"]').click();
  await board(page).getByRole("heading",{name:"Nimetty uudelleen"}).waitFor();
  await control(page,"settings").click();
  await overlay(page).getByLabel("Tehtävä (valinnainen)").selectOption("");
  await overlay(page).getByRole("button",{name:"Tallenna asetukset"}).click();
  await control(page,"close").click();
  assert.equal(await page.locator('#detail [data-action="open-independent"][data-id="'+first+'"]').count(),0);
  await page.locator('#detail [data-action="open-independent"][data-id="'+second+'"]').waitFor();
  assert.deepEqual(await page.evaluate(()=>state.tasks),[task]);
  assert.deepEqual(errors,[]);
  await context.close();
}
async function dataFlow(browser){
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1440,height:900}});
  await page.goto(appUrl+"?kokeilu=1&demo=mittari");
  const id="demo-kysely";
  await card(page,id).locator('[name="q:Valmiit"]').fill("3");
  await openCard(page,id);
  await overlay(page).locator('[name="q:Tarkistetut"]').fill("4");
  await page.mouse.click(28,25);
  await overlay(page).waitFor({state:"hidden"});
  assert.equal(await page.evaluate(()=>state.responses.length),0);
  assert.equal(await card(page,id).locator('[name="q:Tarkistetut"]').inputValue(),"4");
  await card(page,id).getByRole("button",{name:"Lähetä vastaus"}).click();
  await card(page,"demo-kaava").locator("output").getByText("7",{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>state.responses.at(-1).results[0].value),7);
  assert.equal(await card(page,"demo-kuvaaja").locator("circle").count(),3);
  assert.equal(await card(page,"demo-edistyminen").locator("progress").getAttribute("value"),"70");
  await openCard(page,id);
  await overlay(page).locator('[name="q:Valmiit"]').fill("5");
  await overlay(page).locator('[name="q:Tarkistetut"]').fill("4");
  await overlay(page).getByRole("button",{name:"Lähetä vastaus"}).click();
  await overlay(page).getByText("Vastaus tallennettu mittarihistoriaan.").waitFor();
  assert.equal(await overlay(page).locator('[name="q:Valmiit"]').inputValue(),"");
  await overlay(page).getByLabel("Kortin tila").selectOption("read");
  assert.equal(await overlay(page).getByRole("button",{name:"Lähetä vastaus"}).count(),0);
  await closeCard(page);
  await card(page,"demo-kaava").locator("output").getByText("9",{exact:true}).waitFor();
  assert.equal(await card(page,"demo-kuvaaja").locator("circle").count(),6);
  await card(page,"demo-tavoite").locator('input[type="range"]').fill("15");
  await card(page,"demo-tavoite").getByRole("button",{name:"Kirjaa kortin arvo"}).click();
  assert.equal(await card(page,"demo-edistyminen").locator("progress").getAttribute("value"),"60");
  await page.reload();
  assert.equal(await page.evaluate(()=>state.responses.length),2);
  assert.equal(await card(page,"demo-edistyminen").locator("progress").getAttribute("value"),"60");
  for(const [type,selector] of [["value","output"],["bars","rect"],["table","tbody tr"]]){
    await board(page).locator("summary").filter({hasText:"Lisää kortti"}).click();
    await board(page).locator('[data-process="add-widget"][data-key="'+type+'"]').click();
    const widgetId=await page.evaluate(()=>currentProcess().data.nodes.at(-1).id);
    await overlay(page).getByLabel("Lisää korttiviite").selectOption("=[[demo-kysely]].Pisteet");
    assert(await overlay(page).locator("[data-process-viz] "+selector).count(),"Esitystapa päivittyy valitusta lähteestä: "+type);
    await closeCard(page);
    assert(await card(page,widgetId).locator("[data-process-viz] "+selector).count());
  }
  for(const [type,value] of [["number","12"],["choice","Valmis"]]){
    await board(page).locator("summary").filter({hasText:"Lisää kortti"}).click();
    await board(page).locator('[data-process="add-widget"][data-key="'+type+'"]').click();
    const widgetId=await page.evaluate(()=>currentProcess().data.nodes.at(-1).id);
    if(type==="choice") await overlay(page).getByLabel("Vaihtoehdot (yksi rivillä)").fill("Kesken\nValmis");
    await overlay(page).getByLabel("Kortin tila").selectOption("use");
    const field=overlay(page).locator("[data-process-value]");
    if(type==="choice") await field.selectOption(value);
    else await field.fill(value);
    await overlay(page).getByRole("button",{name:"Kirjaa kortin arvo"}).click();
    assert.equal((await storedNode(page,widgetId)).projektipoyta.value,type==="number"?12:value);
    await closeCard(page);
  }
  assert.deepEqual(errors,[]);
  await context.close();
}
async function holviFlow(browser){
  const double=holviDouble();
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1440,height:900}},{
    fn:()=>localStorage.setItem("projektipoyta.holvi.avain","test-only")
  },double);
  await page.goto(appUrl+"?tila=holvi");
  await page.waitForFunction(()=>state.projects.some(p=>p.id==="vanha")&&!holvi.busy);
  await navigation(page,"processes");
  const id=await newBoard(page,"Holvin testikartta");
  await page.waitForFunction(()=>!currentProcess().loading);
  const nodeId=await addCard(page,"Vastaanotto","Tarkista luovutus.");
  const canvasPath="data/projektipoyta/prosessit/"+id+".canvas";
  const proposalPath=canvasPath.replace(".canvas",".ehdotukset.json");
  await control(page,"close").click();
  await page.waitForFunction(()=>!holvi.busy&&!holviHasLocalChanges());
  await page.waitForFunction(path=>JSON.parse(localStorage.getItem(canvasCacheKey(path)))?.dirty===false,canvasPath);
  assert.match(double.read(canvasPath).nodes[0].text,/Tarkista luovutus/);
  assert(double.read(deskPath).processes.some(row=>row.id===id&&row.canvasPath===canvasPath));
  await page.locator('[data-action="open-independent"][data-id="'+id+'"]').click();
  await page.waitForFunction(()=>!currentProcess().loading);
  await openCard(page,nodeId);
  await overlay(page).getByRole("button",{name:"Hae Holvi-muistiinpano"}).click();
  const notes=page.locator("#vault-notes");
  await notes.getByRole("searchbox").fill("vanha");
  await notes.locator('[data-vault-note="pick"][data-path="muistiinpanot/vanha.md"]').click();
  await overlay(page).getByRole("button",{name:/^Holvi-muistiinpano · muistiinpanot/}).waitFor();
  await overlay(page).getByLabel("Kaava (valinnainen)").fill('=VAKIO("Asema"; "tavoite") + SUMMA(SARJA("Asema"; "pisteet"))');
  await closeCard(page);
  await card(page,nodeId).locator("output").getByText("19",{exact:true}).waitFor();
  const proposal={...fixture.proposals[0],nodeId};
  double.externalWrite(proposalPath,{version:1,canvasId:id,proposals:[proposal]});
  await page.waitForFunction(()=>!currentProcess().dirty&&!currentProcess().saving);
  await control(page,"reload").click();
  await page.waitForFunction(()=>!currentProcess().loading);
  await openCard(page,nodeId);
  await overlay(page).getByText(proposal.body,{exact:true}).waitFor();
  await closeCard(page);

  double.failNextCanvas();
  await card(page,nodeId).locator(".process-direct").fill("Verkkovirheessä säilyvä luonnos.");
  await board(page).locator("#process-title").click();
  await board(page).getByText(/Luonnos on laitteella/).waitFor();
  assert.match(await page.evaluate(path=>JSON.parse(localStorage.getItem(canvasCacheKey(path))).data.nodes[0].text,canvasPath),/Verkkovirheessä/);
  await control(page,"save-vault").click();
  await page.waitForFunction(()=>!currentProcess().dirty&&!currentProcess().saving);
  assert.match(double.read(canvasPath).nodes[0].text,/Verkkovirheessä/);

  const other=double.read(canvasPath);
  other.nodes[0].x+=400;
  double.externalWrite(canvasPath,other);
  await card(page,nodeId).locator(".process-direct").fill("Ristiriidassa säilyvä luonnos.");
  await board(page).locator("#process-title").click();
  await board(page).getByText(/Kanvaasi muuttui Holvissa/).waitFor();
  assert.equal(double.read(canvasPath).nodes[0].x,other.nodes[0].x);
  assert.match(await page.evaluate(()=>currentProcess().data.nodes[0].text),/Ristiriidassa/);
  await control(page,"close").click();
  await openOldProject(page,true);
  assert.deepEqual(double.read(oldPath),oldCanvas);
  assert.deepEqual(double.read(deskPath).tasks,[task]);
  assert(!double.writes.includes(proposalPath));
  assert(!double.writes.some(path=>path.startsWith("muistiinpanot/")||path==="data/sivut-vakiot.json"));
  assert.deepEqual(errors,[]);
  await context.close();
}
async function narrowFlow(browser,engine){
  for(const width of [320,390,820]){
    const {page,context,errors}=await pageWith(browser,{viewport:{width,height:900},hasTouch:true,isMobile:true});
    await page.goto(appUrl+"?kokeilu=1&demo=luovutus");
    if(width<=540) await board(page).getByRole("heading",{name:"Yhteydet"}).waitFor();
    const receiving=board(page).locator('[data-process="info"][data-key="vastaanottaja"]:visible');
    await receiving.tap();
    assert.match(await overlay(page).getByLabel("Aiemmat lähdemerkinnät").inputValue(),/tiimien yhteinen luovutusloki/i);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&
      processDialog.querySelector(".process-shell").scrollWidth<=processDialog.clientWidth+1));
    await overlay(page).locator('header [data-process="inspector-close"]').tap();
    if(width<=540) await control(page,"list").tap();
    const handle=card(page,"lahettaja").locator(".process-grip");
    if(engine==="chromium"){
      const before=await position(page,"lahettaja");
      await drag(page,handle,53,28,true);
      const after=await position(page,"lahettaja");
      assert(after.x>before.x&&after.y>before.y,"Kosketusraahaus siirtää korttia leveydellä "+width);
    }
    await handle.focus();
    const before=await position(page,"lahettaja");
    await page.keyboard.press("ArrowRight");
    assert.equal((await position(page,"lahettaja")).x,before.x+10);
    assert.deepEqual(errors,[]);
    await context.close();
    console.log("PASS "+engine+" "+width+" px, kortit ja näppäimistö");
  }
}
async function main(){
  for(const [engine,runner] of [["chromium",chromium],["webkit",webkit]]){
    if(process.argv[2]&&process.argv[2]!==engine) continue;
    const executablePath=engine==="chromium"?process.env.CHROMIUM_PATH:undefined;
    const browser=await runner.launch({executablePath});
    try{
      await localFlow(browser);
      console.log("PASS "+engine+" "+browser.version()+": vanha kanvas, rinnakkaiset kartat, nimet, kortit, viivat ja viitteet");
      await dataFlow(browser);
      console.log("PASS "+engine+": sama vastaushistoria, kaava, kuvaaja, säädin ja lukitukset");
      await holviFlow(browser);
      console.log("PASS "+engine+": Holvi-testirajapinta, automaattisynkka, kirjoitusvirhe ja SHA-ristiriita");
      await narrowFlow(browser,engine);
    }finally{await browser.close();}
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
