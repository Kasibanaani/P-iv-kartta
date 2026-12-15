const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {readFileSync} = require("node:fs");
const path = require("node:path");
const {chromium, webkit} = require("playwright");
const {etusivuFixture}=require("./etusivu-fixture.cjs");

const html = readFileSync(path.join(__dirname, "../index.html"), "utf8");
const kaava = readFileSync(path.join(__dirname, "../kaava-ydin.js"), "utf8");
const fixture = JSON.parse(readFileSync(path.join(__dirname, "demo-luovutus.ehdotukset.json"), "utf8"));
const appUrl = "https://kasibanaani.github.io/P-iv-kartta/projektipoyta/";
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
  let failCanvas=false,failRead=false;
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
      if(method==="GET"){
        if(failRead&&name.endsWith(".canvas")){failRead=false;return respond(503,{message:"Testiverkko poikki"});}
        return file?respond(200,{sha:file.sha,encoding:"base64",content:Buffer.from(file.text).toString("base64")}):respond(404,{});
      }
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
  return {request,externalWrite,read,writes,failNextCanvas:()=>{failCanvas=true;},failNextRead:()=>{failRead=true;}};
}
async function pageWith(browser,options={},setup=null,double=null) {
  const context=await browser.newContext(options);
  if(setup) await context.addInitScript(setup.fn,setup.data);
  await context.route("**/*",async route=>{
    const url=route.request().url();
    if(url===appUrl+"kaava-ydin.js") return route.fulfill({status:200,contentType:"text/javascript",body:kaava});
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
const menu = page => page.locator("#process-menu");
const control = (page,action) => board(page).locator('[data-process="'+action+'"]:visible');
const card = (page,id) => board(page).locator('[data-process-card="'+id+'"]');
const showPurpose = surface => surface.getByRole("button",{name:"Tarkoitus",exact:true}).click();
const showBody = surface => surface.getByRole("button",{name:"Sisältö",exact:true}).click();
const purposeField = surface => surface.locator('[data-process-edit="purpose"]');
const menuAction=(page,action,key)=>menu(page).locator('[data-process="'+action+'"]'+(key?'[data-key="'+key+'"]':''));
async function boardAction(page,action,touch=false){
  const trigger=control(page,["reload","save-vault"].includes(action)?"sync-menu":"board-menu");
  if(touch){await trigger.tap();await menuAction(page,action).tap();}
  else {await trigger.click();await menuAction(page,action).click();}
}
async function cardAction(page,id,action,key){
  await board(page).locator('[data-process="card-menu"][data-key="'+id+'"]:visible').click();
  await menuAction(page,action,key).click();
}
async function addWidget(page,kind){
  await control(page,"add").click();
  const id=await page.evaluate(()=>currentProcess().data.nodes.at(-1).id);
  await card(page,id).getByRole("button",{name:"Tyyppi · Tekstikortti",exact:true}).click();
  await menuAction(page,"set-card-type",kind).click();
  await overlay(page).waitFor();
  return id;
}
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
  const listAction=board(page).locator('[data-process="info"][data-key="'+id+'"]:visible');
  if(await listAction.isVisible()) await listAction.click();
  else await cardAction(page,id,"info");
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
  await showPurpose(overlay(page));
  await purposeField(overlay(page)).fill("Testaa tallennus.");
  await showBody(overlay(page));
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
async function holdCardOver(page,handle,target,{x=.5,y=.5,touch=false}={}){
  await handle.scrollIntoViewIfNeeded();
  const start=await handle.boundingBox(),end=await target.boundingBox();
  const from={x:Math.round(start.x+start.width/2),y:Math.round(start.y+start.height/2)};
  const to={x:Math.round(end.x+end.width*x),y:Math.round(end.y+end.height*y)};
  if(touch){
    const client=await page.context().newCDPSession(page);
    await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[from]});
    await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[to]});
    return async()=>{
      await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      await client.detach();
    };
  }
  await page.mouse.move(from.x,from.y);
  await page.mouse.down();
  await page.mouse.move(to.x,to.y,{steps:5});
  return ()=>page.mouse.up();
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
  await boardAction(page,"fit");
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
  await showPurpose(overlay(page));
  assert.match(await purposeField(overlay(page)).inputValue(),/Mihin kanavaan/);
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

  await boardAction(page,"settings");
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
  await showPurpose(overlay(page));
  await purposeField(overlay(page)).fill("Tallennetaan taustaklikkauksesta.");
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
  await boardAction(page,"settings");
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
  await card(page,id).getByRole("button",{name:"Tallenna vastaus"}).click();
  await card(page,"demo-kaava").locator("output").getByText("7",{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>state.responses.at(-1).results[0].value),7);
  assert.equal(await card(page,"demo-kuvaaja").locator("circle").count(),3);
  assert.equal(await card(page,"demo-edistyminen").locator("progress").getAttribute("value"),"70");
  await openCard(page,id);
  await overlay(page).locator('[name="q:Valmiit"]').fill("5");
  await overlay(page).locator('[name="q:Tarkistetut"]').fill("4");
  await overlay(page).getByRole("button",{name:"Tallenna vastaus"}).click();
  await overlay(page).getByText("Vastaus tallennettu mittarihistoriaan.").waitFor();
  assert.equal(await overlay(page).locator('[name="q:Valmiit"]').inputValue(),"");
  await overlay(page).getByLabel("Kortin tila").selectOption("read");
  assert.equal(await overlay(page).getByRole("button",{name:"Tallenna vastaus"}).count(),0);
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
    const widgetId=await addWidget(page,type);
    await overlay(page).getByLabel("Lisää korttiviite").selectOption("=[[demo-kysely]].Pisteet");
    assert(await overlay(page).locator("[data-process-viz] "+selector).count(),"Esitystapa päivittyy valitusta lähteestä: "+type);
    await closeCard(page);
    assert(await card(page,widgetId).locator("[data-process-viz] "+selector).count());
  }
  for(const [type,value] of [["number","12"],["choice","Valmis"]]){
    const widgetId=await addWidget(page,type);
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
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1440,height:900},acceptDownloads:true},{
    fn:()=>localStorage.setItem("projektipoyta.holvi.avain","test-only")
  },double);
  await page.goto(appUrl+"?tila=holvi");
  await page.waitForFunction(()=>state.projects.some(p=>p.id==="vanha")&&!holvi.busy);
  await navigation(page,"processes");
  const id=await newBoard(page,"Holvin testikartta");
  await page.waitForFunction(()=>!currentProcess().loading);
  const nodeId=await addCard(page,"Vastaanotto","Tarkista luovutus.");
  await cardAction(page,nodeId,"color-menu");
  await menu(page).getByLabel("Oma pohjaväri").fill("#1a3b50");
  await menuAction(page,"set-color","custom").click();
  const canvasPath="data/projektipoyta/prosessit/"+id+".canvas";
  const proposalPath=canvasPath.replace(".canvas",".ehdotukset.json");
  await control(page,"close").click();
  await page.waitForFunction(()=>!holvi.busy&&!holviHasLocalChanges());
  await page.waitForFunction(path=>JSON.parse(localStorage.getItem(canvasCacheKey(path)))?.dirty===false,canvasPath);
  assert.equal(double.read(canvasPath).nodes[0].color,"#1a3b50");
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
  await overlay(page).locator('[data-card-section="formula"]:not([open]) summary').click();
  await overlay(page).getByLabel("Kaava (valinnainen)").fill('=VAKIO("Asema"; "tavoite") + SUMMA(SARJA("Asema"; "pisteet"))');
  await closeCard(page);
  await card(page,nodeId).locator("output").getByText("19",{exact:true}).waitFor();
  const proposal={...fixture.proposals[0],nodeId};
  double.externalWrite(proposalPath,{version:1,canvasId:id,proposals:[proposal]});
  await page.waitForFunction(()=>!currentProcess().dirty&&!currentProcess().saving);
  await control(page,"sync-menu").click();
  await menu(page).getByText(/Viimeisin synkka · \d/).waitFor();
  assert(await menuAction(page,"save-vault").isDisabled());
  await menuAction(page,"reload").click();
  await page.waitForFunction(()=>!currentProcess().loading);
  await openCard(page,nodeId);
  await overlay(page).getByText(proposal.body,{exact:true}).waitFor();
  await closeCard(page);

  const writesBeforeRead=double.writes.length;
  const snapshot=await page.evaluate(()=>currentProcess().data);
  double.failNextRead();
  await boardAction(page,"reload");
  await board(page).locator('[data-process="sync-menu"][data-alert]').waitFor();
  await control(page,"sync-menu").click();
  await menu(page).getByText(/Kanvaksen haku epäonnistui/).waitFor();
  assert.deepEqual(await page.evaluate(()=>currentProcess().data),snapshot);
  await menuAction(page,"reload").click();
  await page.waitForFunction(()=>!currentProcess().loading&&!currentProcess().loadFailed);
  assert.equal(double.writes.length,writesBeforeRead);

  double.failNextCanvas();
  await card(page,nodeId).locator(".process-direct").fill("Verkkovirheessä säilyvä luonnos.");
  await board(page).locator("#process-title").click();
  await board(page).locator('[data-process="sync-menu"][data-alert]').waitFor();
  assert.match(await page.evaluate(path=>JSON.parse(localStorage.getItem(canvasCacheKey(path))).data.nodes[0].text,canvasPath),/Verkkovirheessä/);
  await control(page,"sync-menu").click();
  await menu(page).getByText(/Luonnos on laitteella/).waitFor();
  await menuAction(page,"save-vault").click();
  await page.waitForFunction(()=>!currentProcess().dirty&&!currentProcess().saving);
  assert.equal(double.read(canvasPath).nodes[0].color,"#1a3b50");
  assert.match(double.read(canvasPath).nodes[0].text,/Verkkovirheessä/);

  const other=double.read(canvasPath);
  other.nodes[0].x+=400;
  other.nodes[0].color="6";
  double.externalWrite(canvasPath,other);
  await card(page,nodeId).locator(".process-direct").fill("Ristiriidassa säilyvä luonnos.");
  await board(page).locator("#process-title").click();
  await board(page).locator('[data-process="sync-menu"][data-alert]').waitFor();
  assert.equal(double.read(canvasPath).nodes[0].x,other.nodes[0].x);
  assert.match(await page.evaluate(()=>currentProcess().data.nodes[0].text),/Ristiriidassa/);
  await control(page,"sync-menu").click();
  await menu(page).getByText(/Kanvaasi muuttui Holvissa/).waitFor();
  assert(await menuAction(page,"save-vault").isDisabled());
  assert(await menu(page).getByRole("button",{name:"Vie tämän laitteen luonnos"}).isVisible());
  const download=page.waitForEvent("download");
  await menu(page).getByRole("button",{name:"Avaa Holvin versio"}).click();
  assert.match((await download).suggestedFilename(),/-luonnos\.canvas$/);
  await page.waitForFunction(()=>!currentProcess().loading&&!currentProcess().conflict);
  assert.deepEqual(await page.evaluate(()=>currentProcess().data),other);
  assert.equal(await card(page,nodeId).evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(213, 186, 255)");
  const frameId=await addWidget(page,"frame");
  await closeCard(page);
  await cardAction(page,nodeId,"frame-menu");
  await menuAction(page,"set-card-frame",frameId).click();
  await page.waitForFunction(()=>!currentProcess().dirty&&!currentProcess().saving);
  assert.equal(double.read(canvasPath).nodes.find(node=>node.id===nodeId).projektipoyta.frameId,frameId);
  await page.reload();
  await card(page,frameId).locator('[data-process-card="'+nodeId+'"].process-block').waitFor();
  await card(page,nodeId).locator("output").getByText("19",{exact:true}).waitFor();
  await control(page,"close").click();
  await openOldProject(page,true);
  assert.deepEqual(double.read(oldPath),oldCanvas);
  assert.deepEqual(double.read(deskPath).tasks,[task]);
  assert(!double.writes.includes(proposalPath));
  assert(!double.writes.some(path=>path.startsWith("muistiinpanot/")||path==="data/sivut-vakiot.json"));
  assert.deepEqual(errors,[]);
  await context.close();
}
async function textReferenceFlow(browser){
  const fixture=JSON.parse(readFileSync(path.join(__dirname,"suunta-tarve.canvas"),"utf8"));
  const double=holviDouble(), canvasPath="data/projektipoyta/prosessit/suunta-tarve.canvas";
  const workspace=double.read(deskPath);
  workspace.processes=[{id:"suunta-tarve",name:"Suunta ja tarve",projectId:"",canvasPath}];
  double.externalWrite(deskPath,workspace);
  double.externalWrite(canvasPath,fixture);
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1440,height:900},acceptDownloads:true},{
    fn:()=>localStorage.setItem("projektipoyta.holvi.avain","test-only")
  },double);
  await page.goto(appUrl+"?tila=holvi&kanvas=suunta-tarve");
  const source=card(page,"suunta"), distant=card(page,"tarve-1");
  const ref=surface=>surface.locator(".process-text-mention");
  const panel=board(page).locator("#process-text-refs");
  const body=surface=>surface.locator('[data-process-edit="body"]');
  await source.waitFor();
  await page.waitForFunction(()=>!currentProcess().loading);
  assert.equal(await source.locator('output').textContent(),"7");
  assert.equal(await body(source).inputValue(),"Hae perustelu.");
  await showPurpose(source);
  assert.equal(await purposeField(source).inputValue(),
    "Mihin työ johtaa?\nMitä tarvitaan?\n\nKuka käyttää tulosta?\nMissä järjestyksessä?");
  assert.deepEqual(double.read(canvasPath),fixture,"Avaus ja lukupuolen vaihto ovat kirjoituksettomia.");
  await purposeField(source).fill("Mihin työ johtaa?\nKuka käyttää tulosta?");
  await showBody(source);
  assert.equal(await body(source).inputValue(),"Hae perustelu.");

  await body(source).fill("posti@Tar");
  assert.equal(await page.getByRole("listbox",{name:"Korttiviitteet"}).count(),0);
  await body(source).fill("Holvi [[@Tar");
  assert.equal(await page.getByRole("listbox",{name:"Korttiviitteet"}).count(),0);
  await body(source).fill('=JOS(true; "@Tar');
  assert.equal(await page.getByRole("listbox",{name:"Korttiviitteet"}).count(),0);
  await body(source).fill("Hae peruste @Tar");
  const options=page.getByRole("listbox",{name:"Korttiviitteet"}).getByRole("option");
  assert.deepEqual(await options.allTextContents(),["Tarve · tarve-1","Tarve · tarve-2"]);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  assert.equal(await body(source).inputValue(),"Hae peruste @Tarve ");
  await body(source).press("End");
  await page.keyboard.insertText("ennen päätöstä. posti@example.test @");
  await board(page).locator("#process-title").click();
  await ref(source).getByText("@Tarve",{exact:true}).waitFor();
  const added=(await storedNode(page,"suunta")).text;
  assert.match(added,/@\{kortti:tarve-1\} ennen päätöstä\. posti@example\.test @$/);
  await source.locator("[data-mention-text]").click({position:{x:8,y:4}});
  assert.equal(await body(source).evaluate(field=>document.activeElement===field),true);
  await board(page).locator("#process-title").click();
  await openCard(page,"suunta");
  await showPurpose(overlay(page));
  assert.equal(await purposeField(overlay(page)).inputValue(),"Mihin työ johtaa?\nKuka käyttää tulosta?");
  assert.equal(await overlay(page).getByLabel(/Ohjaavat kysymykset/).count(),0);
  await purposeField(overlay(page)).fill("Kenelle tulos on tarkoitettu?");
  await showBody(overlay(page));
  await ref(overlay(page)).getByText("@Tarve",{exact:true}).waitFor();
  await closeCard(page);

  await openCard(page,"tarve-1");
  await overlay(page).getByLabel("Otsikko",{exact:true}).fill("Toteutustarve");
  await showPurpose(overlay(page));
  await purposeField(overlay(page)).fill("Suunta löytyy kortilta @Suu");
  await page.getByRole("option",{name:"Suunta",exact:true}).click();
  await closeCard(page);
  await page.waitForFunction(()=>!currentProcess().dirty&&!currentProcess().saving);
  const saved=double.read(canvasPath);
  const sourceData=saved.nodes.find(node=>node.id==="suunta");
  const token=sourceData.text.match(/@\{kortti:([^{}]+)\}/)[1];
  const contextNode=saved.nodes.find(node=>node.id===decodeURIComponent(token));
  assert.match(contextNode.text,/^# Toteutustarve\n/,"Agentti löytää ja nimeää kohteen pelkän JSON Canvasin avulla.");
  assert.match(contextNode.projektipoyta.purpose,/@\{kortti:suunta\}/);
  assert.equal(sourceData.projektipoyta.purpose,"Kenelle tulos on tarkoitettu?");
  assert(!("questions" in sourceData.projektipoyta));
  assert.equal(sourceData.projektipoyta.decision,"Päätös säilyy.");
  assert.deepEqual(sourceData.projektipoyta.vieras,{säilyy:true});
  assert.deepEqual(saved.vierasKarttadata,fixture.vierasKarttadata);
  assert.deepEqual(saved.edges,fixture.edges);
  await page.reload();
  await page.waitForFunction(()=>currentProcess()&&!currentProcess().loading);
  await ref(source).getByText("@Toteutustarve",{exact:true}).waitFor();
  await control(page,"zoom-in").click();
  await control(page,"zoom-in").click();
  await board(page).locator(".process-scroller").evaluate(el=>{el.scrollLeft=0;el.scrollTop=0;});
  const before=await position(page,"tarve-1");
  const viewport=await board(page).locator(".process-scroller").boundingBox();
  assert((await distant.boundingBox()).x>viewport.x+viewport.width);
  await ref(source).click();
  assert.match(await distant.getAttribute("class"),/process-mention-related/);
  assert.deepEqual(await position(page,"tarve-1"),before);
  assert.equal(await board(page).locator(".process-mention-related").count(),1);
  assert.equal(await overlay(page).evaluate(el=>el.open),false);
  await page.waitForFunction(()=>processDialog.querySelector(".process-scroller").scrollLeft>300);
  assert.equal(await distant.evaluate(el=>document.activeElement===el),true);

  await cardAction(page,"suunta","text-refs");
  assert.match(await distant.getAttribute("class"),/process-mention-related/);
  assert.equal(await panel.getByRole("button",{name:"Toteutustarve",exact:true}).count(),2);
  assert.equal(await panel.getByText("← Saapuvat").count(),1);
  assert.equal(await panel.getByText("Lähtevät →").count(),1);
  assert.equal(await panel.getByText("Prosessivaihe").count(),0);
  assert.equal(await panel.getByText("Laskenta").count(),0);
  await panel.getByRole("button",{name:"Toteutustarve",exact:true}).last().click();
  assert.equal(await distant.evaluate(el=>document.activeElement===el),true);
  await panel.getByRole("button",{name:"Sulje tekstiviitteet"}).click();
  assert.equal(await board(page).locator(".process-mention-related").count(),0);

  await openCard(page,"suunta");
  await overlay(page).getByLabel("Kortin tila").selectOption("use");
  await showPurpose(overlay(page));
  assert.equal(await purposeField(overlay(page)).count(),0);
  await overlay(page).getByLabel("Kortin tila").selectOption("read");
  await showPurpose(overlay(page));
  await overlay(page).getByText("Kenelle tulos on tarkoitettu?",{exact:true}).waitFor();
  assert.equal(await purposeField(overlay(page)).count(),0);
  await closeCard(page);
  assert.equal(await purposeField(source).count(),0);
  await showBody(source);
  assert.equal(await body(source).count(),0);
  await ref(source).getByText("@Toteutustarve",{exact:true}).waitFor();
  await showPurpose(card(page,"vaihe"));
  await card(page,"vaihe").getByText(/Puuttuva kortti · kadonnut/).waitFor();
  assert.equal(await source.locator('output').textContent(),"7");
  assert.equal(await board(page).getByRole("button",{name:/Nuoli: Suunta → Prosessivaihe · Sovittu vaihe/}).count(),1);

  const fresh=await addCard(page,"Uusi testikortti","Uuden kortin sisältö.");
  const addedCard=card(page,fresh);
  await showPurpose(addedCard);
  assert.equal(await purposeField(addedCard).inputValue(),"Testaa tallennus.");
  await purposeField(addedCard).fill("Uuden kortin tarkoitus.");
  await openCard(page,fresh);
  assert.equal(await purposeField(overlay(page)).inputValue(),"Uuden kortin tarkoitus.");
  await showBody(overlay(page));
  assert.equal(await body(overlay(page)).inputValue(),"Uuden kortin sisältö.");
  await closeCard(page);
  assert(!double.writes.some(path=>path.startsWith("muistiinpanot/")));
  assert.deepEqual(errors,[]);
  await context.close();
}
async function workspaceCanvasFlow(browser){
  const data=etusivuFixture();
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1440,height:900}},{
    fn:fixture=>{const key="projektipoyta.kokeilu.data.v1";if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(fixture));},
    data
  });
  await page.goto(appUrl+"?kokeilu=1&kanvas=alfa");
  await board(page).getByRole("heading",{name:"Esitteen kanvas",exact:true}).waitFor();
  const tasks=card(page,"paivan-tehtavat"), progress=card(page,"edistyminen"), output=card(page,"ohje").locator("[data-process-result] output");
  assert.deepEqual(await output.allTextContents(),["10","24"]);
  await openCard(page,"ohje");
  await overlay(page).locator('[data-card-section="formula"]:not([open]) summary').click();
  await overlay(page).getByLabel("Lisää korttiviite").selectOption("=SUMMA([[lista]].arvo)");
  await overlay(page).locator("[data-process-result] output").getByText("24",{exact:true}).first().waitFor();
  await closeCard(page);
  await openCard(page,"lista");
  await overlay(page).getByLabel("Otsikko",{exact:true}).fill("Uusi luettelo");
  await closeCard(page);
  assert.equal(await output.first().textContent(),"24");
  assert.match((await storedNode(page,"ohje")).projektipoyta.formula,/\[\[lista\]\]/);
  await card(page,"projekti-b").getByRole("button",{name:"Toinen projekti",exact:true}).click();
  const dialog=page.locator("#detail");
  await dialog.getByRole("heading",{name:"Toinen projekti",exact:true}).waitFor();
  await dialog.getByRole("button",{name:"Sulje",exact:true}).click();
  await openCard(page,"paivan-tehtavat");
  await overlay(page).getByRole("button",{name:"Tarkista esite",exact:true}).click();
  await dialog.getByRole("heading",{name:"Tarkista esite",exact:true}).waitFor();
  await dialog.getByRole("button",{name:"Sulje",exact:true}).click();
  await closeCard(page);
  assert.equal(await progress.locator("progress").getAttribute("value"),"0");
  await tasks.getByRole("button",{name:"Kuittaa Tarkista esite",exact:true}).click();
  assert.equal(await progress.locator("progress").getAttribute("value"),"100");
  assert.deepEqual(await page.evaluate(()=>state.tasks.filter(task=>task.ruleId==="viikko").map(task=>task.done)),[true,false]);
  await control(page,"close").click();
  await navigation(page,"inbox");
  await page.locator('.inbox-panel.standalone [data-action="inbox-mode"][data-id="done"]').click();
  await page.locator(".inbox-panel.standalone").getByText("Tarkista esite",{exact:true}).click();
  await dialog.getByRole("button",{name:"Palauta avoimeksi",exact:true}).click();
  await dialog.getByRole("button",{name:"Sulje",exact:true}).click();

  await navigation(page,"surveys");
  await page.locator('[data-action="fill-free"][data-id="ktyo"]').click();
  await dialog.getByLabel("Projekti",{exact:true}).selectOption("esite");
  await dialog.getByLabel("Prosessi",{exact:true}).selectOption("alfa");
  await dialog.locator('[name="q:luku"]').fill("8");
  await dialog.getByRole("button",{name:"Tallenna vastaus"}).click();
  await dialog.getByRole("heading",{name:"Kierrosmittari"}).waitFor();
  await dialog.getByRole("button",{name:"Sulje",exact:true}).click();
  await navigation(page,"processes");
  await page.locator('[data-action="open-independent"][data-id="alfa"]').click();
  await board(page).getByRole("heading",{name:"Esitteen kanvas"}).waitFor();
  assert.equal(await progress.locator("progress").getAttribute("value"),"0");
  await tasks.getByRole("button",{name:"Kuittaa Tarkista esite",exact:true}).waitFor();
  assert.equal(await card(page,"kuvaaja").locator("circle").count(),2);
  assert.equal(await card(page,"kooste").locator("output").textContent(),"6");
  await openCard(page,"mittari");
  await overlay(page).getByRole("button",{name:"Avaa tavallinen kysely"}).click();
  assert.equal(await dialog.getByLabel("Prosessi",{exact:true}).inputValue(),"alfa");
  await dialog.locator('[name="q:luku"]').fill("12");
  await dialog.getByRole("button",{name:"Tallenna vastaus"}).click();
  await dialog.getByRole("button",{name:"Sulje",exact:true}).click();
  await closeCard(page);
  assert.equal(await card(page,"kuvaaja").locator("circle").count(),3);
  assert.equal(await card(page,"kooste").locator("output").textContent(),"8");
  assert.deepEqual(await page.evaluate(()=>state.responses.filter(row=>row.processId==="alfa").map(row=>row.results[0].value)),[4,8,12]);
  await openCard(page,"kuvaaja");
  await overlay(page).getByText("Mittari · Pisteet yhteensä · Esitteen julkaisu · Esitteen kanvas").waitFor();
  await overlay(page).getByLabel("Aikavälin loppu (VVVV-KK-PP)",{exact:true}).fill("2000-01-01");
  await closeCard(page);
  assert.equal(await card(page,"kuvaaja").locator("circle").count(),0);

  for(const id of ["beta","gamma"]){
    await control(page,"close").click();
    await page.locator('[data-action="open-independent"][data-id="'+id+'"]').click();
    assert.equal(await card(page,"kuvaaja").locator("circle").count(),1);
  }
  await boardAction(page,"home");
  await overlay(page).getByRole("button",{name:"Valitse aloituskanvakseksi"}).click();
  const direct=await overlay(page).getByRole("link",{name:"Suora linkki tähän kanvakseen"}).getAttribute("href");
  assert.equal(new URL(direct).searchParams.get("kanvas"),"gamma");
  await page.goto(appUrl+"?kokeilu=1");
  await board(page).getByRole("heading",{name:"Toisen projektin kanvas",exact:true}).waitFor();
  await board(page).getByRole("button",{name:"← Projektipöytään",exact:true}).click();
  await page.locator("#app").getByText("Viikkokalenteri",{exact:true}).first().waitFor();
  assert.deepEqual(errors,[]);
  await context.close();
}
async function frameFlow(browser){
  const title="Kuormituspisteet ja tavoitearvio ".repeat(9).trim();
  const node=(id,name,x,y,width,height,project={},body="")=>({id,type:"text",text:"# "+name+(body?"\n\n"+body:""),
    x,y,width,height,projektipoyta:{version:1,...project}});
  const registry={id:"kuormitus",name:title,canvasPath:"data/projektipoyta/prosessit/kuormitus.canvas",canvas:{nodes:[
    node("paneeli","Kuormituspisteet",0,0,530,490,{kind:"frame"}),
    node("selite","Miten lasketaan?",0,0,200,120,{frameId:"paneeli",frameOrder:0},"Arvioi tehtävän kuormitus."),
    node("paino","Kuormitus",560,0,255,169,{kind:"slider",value:2,min:0,max:10,vieras:{säilyy:true}}),
    node("kesto","Kesto",560,183,255,169,{kind:"slider",value:3,min:0,max:10}),
    node("pisteet","Yhteensä",0,0,200,120,{kind:"value",frameId:"paneeli",frameOrder:3,dataSources:["=[[paino]].arvo + [[kesto]].arvo"]}),
    node("ulkoinen","Tarkistus",827,45,255,213,{formula:"=[[pisteet]].arvo * 2"},"Näytä @{kortti:pisteet}.")
  ],edges:[{id:"pisteet-nuoli",fromNode:"ulkoinen",toNode:"pisteet",label:"Sama tulos"}],vieras:{säilyy:true}}};
  const data={...oldWorkspace(),processes:[registry]};
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1440,height:900},acceptDownloads:true},{
    fn:fixture=>{const key="projektipoyta.kokeilu.data.v1";if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(fixture));},data
  });
  await page.goto(appUrl+"?kokeilu=1&kanvas=kuormitus");
  await board(page).getByRole("heading",{name:title,exact:true}).waitFor();
  await assertToolbar(page);
  const frame=card(page,"paneeli"), grid=frame.locator(".process-frame-grid"), outside=card(page,"ulkoinen").locator("output");
  const frameTitles=()=>grid.locator(".process-block-heading .process-card-title").allTextContents();
  const columns=()=>grid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length);
  const blockIds=()=>grid.locator(".process-block").evaluateAll(items=>items.map(el=>el.dataset.processCard));
  assert.equal(await outside.textContent(),"10");
  assert.equal(await columns(),2);
  for(const id of ["paneeli","paino","ulkoinen"]){
    const bar=card(page,id).locator(":scope > .process-card-bar");
    assert.equal(await bar.locator('[data-process="card-menu"]').count(),1);
    assert(await bar.evaluate(el=>Math.max(...[...el.children].map(c=>c.getBoundingClientRect().bottom))<=el.getBoundingClientRect().bottom+1));
  }

  const button=frame.locator(':scope > .process-card-bar [data-process="card-menu"]');
  await button.focus();
  await button.press("Enter");
  await page.keyboard.press("ArrowDown");
  assert.equal(await menu(page).evaluate(el=>el.ownerDocument.activeElement.textContent),"Muokkaa");
  await page.keyboard.press("Escape");
  await menu(page).waitFor({state:"hidden"});
  assert(await button.evaluate(el=>el===el.ownerDocument.activeElement));

  await cardAction(page,"selite","type-menu");
  await menuAction(page,"set-card-type","slider").click();
  await menu(page).getByText(/tyhjennä kortin teksti/).waitFor();
  assert.match((await storedNode(page,"selite")).text,/Arvioi tehtävän kuormitus/);
  await page.keyboard.press("Escape");

  const release=await holdCardOver(page,card(page,"paino").locator(".process-card-title"),frame,{x:.8,y:.8});
  await frame.locator(".process-drop-after").waitFor();
  await board(page).getByText(/Vapauta kortti · Kuormituspisteet/).waitFor();
  await release();
  assert.equal((await storedNode(page,"paino")).projektipoyta.frameId,"paneeli");
  await cardAction(page,"kesto","frame-menu");
  await menuAction(page,"set-card-frame","paneeli").click();
  assert.deepEqual(await frameTitles(),["Miten lasketaan?","Yhteensä","Kuormitus","Kesto"]);
  assert.equal(await grid.locator(".process-card-bar").count(),0);
  await cardAction(page,"kesto","block-earlier");
  assert.deepEqual(await blockIds(),["selite","pisteet","kesto","paino"]);
  const placeFirst=await holdCardOver(page,card(page,"kesto").locator(".process-block-grip"),card(page,"selite"),{x:.15,y:.3});
  await board(page).getByText("Vapauta kortti · Kuormituspisteet · Sija 1",{exact:true}).waitFor();
  await placeFirst();
  assert.deepEqual(await blockIds(),["kesto","selite","pisteet","paino"]);
  await card(page,"kesto").locator(".process-block-grip").press("ArrowRight");
  assert.deepEqual(await blockIds(),["selite","kesto","pisteet","paino"]);

  for(const [id,name,value] of [["paino","Kuormitus","6"],["kesto","Kesto","4"]]){
    await card(page,id).getByRole("slider",{name,exact:true}).fill(value);
    await card(page,id).getByRole("button",{name:"Kirjaa kortin arvo"}).click();
    assert.equal(await card(page,id).locator(".process-block-heading output").textContent(),value);
  }
  assert.equal(await outside.textContent(),"20");
  const childBefore=await card(page,"pisteet").boundingBox();
  await drag(page,frame.locator(":scope > .process-card-bar .process-card-title"),48,34);
  const childAfter=await card(page,"pisteet").boundingBox();
  assert(childAfter.x>childBefore.x&&childAfter.y>childBefore.y);
  await drag(page,frame.locator(":scope > .process-size"),-265,0);
  assert.equal(await columns(),1);
  assert.equal(await outside.textContent(),"20");

  await cardAction(page,"paneeli","card-mode","use");
  assert.equal(await frame.locator(":scope > .process-size").count(),0);
  await card(page,"paino").getByRole("slider",{name:"Kuormitus",exact:true}).waitFor();
  await cardAction(page,"paneeli","card-mode","read");
  assert.equal(await frame.getByRole("slider").count(),0);
  assert.equal(await frame.locator(".process-block-grip").count(),0);
  assert((await frameTitles()).includes("Kuormitus")&&(await frameTitles()).includes("Kesto"));
  await openCard(page,"paino");
  assert.equal(await overlay(page).getByLabel("Kortin tila").count(),0);
  assert.equal(await overlay(page).getByRole("slider").count(),0);
  await closeCard(page);
  await cardAction(page,"paneeli","card-mode","edit");
  await cardAction(page,"kesto","detach-block");
  assert(!Object.hasOwn((await storedNode(page,"kesto")).projektipoyta,"frameId"));
  assert.equal(await outside.textContent(),"20");
  await page.reload();
  assert.deepEqual(await blockIds(),["selite","pisteet","paino"]);
  assert.equal(await outside.textContent(),"20");
  assert.deepEqual((await storedNode(page,"paino")).projektipoyta.vieras,{säilyy:true});
  await boardAction(page,"import");
  await overlay(page).getByLabel("Prosessi tekstinä").waitFor();
  await closeCard(page);
  await control(page,"board-menu").click();
  const exported=page.waitForEvent("download");
  await menuAction(page,"download").click();
  const canvas=JSON.parse(readFileSync(await (await exported).path(),"utf8"));
  assert.equal(canvas.nodes.find(node=>node.id==="paino").projektipoyta.frameId,"paneeli");
  assert.deepEqual(canvas.edges,registry.canvas.edges);
  await card(page,"ulkoinen").getByRole("button",{name:"@Yhteensä"}).click();
  assert.match(await card(page,"pisteet").getAttribute("class"),/process-mention-related/);
  await page.keyboard.press("Escape");
  await cardAction(page,"paneeli","remove-menu");
  await menu(page).getByText(/Blokit siirtyvät kanvakselle/).waitFor();
  await menuAction(page,"remove-card-now").click();
  assert.equal(await frame.count(),0);
  for(const id of ["pisteet","selite","paino","kesto"]) assert.equal(await card(page,id).count(),1);
  assert.equal(await outside.textContent(),"20");
  assert.deepEqual(await page.evaluate(()=>currentProcess().data.edges),registry.canvas.edges);
  assert.deepEqual(errors,[]);
  await context.close();
}
async function assertToolbar(page){
  assert(await board(page).locator(".process-toolbar").evaluate(bar=>{
    const rect=bar.getBoundingClientRect(), controls=[...bar.querySelectorAll("button")];
    return rect.height<=55&&bar.scrollWidth<=bar.clientWidth+1&&controls.every(button=>{
      const box=button.getBoundingClientRect();
      return box.width>=44&&box.height>=44&&box.top>=rect.top&&box.bottom<=rect.bottom;
    });
  }),"Yksi rivi, ei ylivuotoa ja vähintään 44 px kosketuskohteet.");
}
async function colorFlow(browser){
  for(const width of [320,390,1280,1440]){
    const touch=width<500;
    const nodes=["a","b"].map((id,i)=>({id,type:"text",text:"# "+id+"\nVaihe",x:i*250,y:0,width:230,height:150}));
    nodes[1].color="#083050";
    const data={...oldWorkspace(),processes:[{id:"varit",name:"Värit",canvasPath:"data/projektipoyta/prosessit/varit.canvas",canvas:{nodes,edges:[]}}]};
    const {page,context,errors}=await pageWith(browser,{viewport:{width,height:800},hasTouch:touch,isMobile:touch,
      colorScheme:[320,1280].includes(width)?"dark":"light"},{
      fn:data=>{const key="projektipoyta.kokeilu.data.v1";if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(data));},data
    });
    await page.goto(appUrl+"?kokeilu=1&kanvas=varit");
    if(touch) await boardAction(page,"fit",true);
    const bg=id=>card(page,id).evaluate(el=>getComputedStyle(el).backgroundColor);
    const ink=id=>card(page,id).locator(".process-direct").evaluate(el=>getComputedStyle(el).color);
    const original=await bg("a");
    assert.equal(await bg("b"),"rgb(8, 48, 80)");
    assert.equal(await ink("b"),"rgb(255, 255, 255)");
    await cardAction(page,"a","color-menu");
    assert(await menu(page).evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(touch) await menuAction(page,"set-color","4").tap();
    else await menuAction(page,"set-color","4").click();
    assert.equal(await bg("a"),"rgb(168, 229, 188)");
    assert.equal(await ink("a"),"rgb(0, 0, 0)");
    assert.equal(await bg("b"),"rgb(8, 48, 80)");
    await page.reload();
    assert.equal(await bg("a"),"rgb(168, 229, 188)");
    if(touch) await boardAction(page,"fit",true);
    await cardAction(page,"a","color-menu");
    await menuAction(page,"set-color","default").click();
    assert.equal(await bg("a"),original);
    assert.deepEqual(await page.evaluate(()=>currentProcess().data.nodes),nodes);
    assert.deepEqual(errors,[]);
    await context.close();
  }
}
async function cardAppearanceFlow(browser){
  const text=(id,x,width,body)=>({id,type:"text",text:body,x,y:0,width,height:150});
  const data={...oldWorkspace(),processes:[{id:"palkkitesti",name:"Korttien ulkoasu",canvasPath:"data/projektipoyta/prosessit/palkkitesti.canvas",
    canvas:{nodes:[text("tyhja",0,136,"# Uusi kortti"),text("teksti",166,230,"# Ohje\n\nTarkista luovutus.")],edges:[]}}]};
  for(const width of [1280,390]){
    const touch=width<500;
    const {page,context,errors}=await pageWith(browser,{viewport:{width,height:800},hasTouch:touch,isMobile:touch,colorScheme:"dark"},{
      fn:fixture=>{const key="projektipoyta.kokeilu.data.v1";if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(fixture));},data
    });
    await page.goto(appUrl+"?kokeilu=1&kanvas=palkkitesti");
    await board(page).getByRole("heading",{name:"Korttien ulkoasu"}).waitFor();
    if(touch) await boardAction(page,"fit",true);
    const empty=card(page,"tyhja"), type=empty.getByRole("button",{name:"Tyyppi · Tekstikortti",exact:true});
    const header=empty.locator(".process-card-bar");
    assert(await header.evaluate(bar=>{
      const bounds=bar.getBoundingClientRect();
      return bar.scrollWidth<=bar.clientWidth+1&&[...bar.children].every(element=>{
        const box=element.getBoundingClientRect();
        return box.width>0&&box.top>=bounds.top&&box.bottom<=bounds.bottom+1&&box.right<=bounds.right+1;
      });
    }),"136 px leveän kortin otsikkorivi mahtuu korttiin.");
    for(const [selector,min] of [[".process-port",touch?44:30],[".process-size",touch?44:32]]){
      assert(await empty.locator(selector).evaluate((el,min)=>el.offsetWidth>=min&&el.offsetHeight>=min&&
        el.textContent===""&&parseFloat(getComputedStyle(el,"::before").width)<el.offsetWidth,min));
    }
    const rect=await position(page,"tyhja");
    if(touch) await type.tap();
    else {
      await type.press("ArrowDown");
      assert.deepEqual(await position(page,"tyhja"),rect,"Valikkopainikkeen nuolinäppäin ei siirrä korttia.");
      await type.press("Enter");
    }
    await menu(page).getByRole("button",{name:"Luvut",exact:true}).waitFor();
    assert.equal(await type.getAttribute("aria-expanded"),"true");
    assert.equal(await menu(page).getByRole("button",{name:"Takaisin kortin toimintoihin"}).count(),0);
    if(touch){
      const add=await control(page,"add").boundingBox();
      await page.touchscreen.tap(add.x+add.width/2,add.y+add.height/2);
      assert.equal(await page.evaluate(()=>currentProcess().data.nodes.length),2);
    }else await page.keyboard.press("Escape");
    await menu(page).waitFor({state:"hidden"});
    assert.equal(await type.getAttribute("aria-expanded"),"false");
    if(!touch){
      assert(await type.evaluate(el=>el===document.activeElement));
      const resize=empty.locator(".process-size");
      await resize.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      assert.equal((await position(page,"tyhja")).width,rect.width+20);
      await connectCards(page,"tyhja","teksti");
      assert.deepEqual(await page.evaluate(()=>currentProcess().data.edges.map(edge=>[edge.fromNode,edge.toNode])),[["tyhja","teksti"]]);
    }
    await empty.getByRole("button",{name:/Kortin toiminnot/}).click();
    const modes=menu(page).getByRole("group",{name:"Kortin tila"});
    assert.equal(await modes.locator('button[aria-pressed="true"]').textContent(),"Muokkaa");
    assert(await modes.evaluate(group=>[...group.children].every(button=>button.offsetTop===group.firstElementChild.offsetTop)));
    if(touch) await modes.getByRole("button",{name:"Vain katso"}).tap();
    else {
      const first=modes.getByRole("button",{name:"Muokkaa"});
      await first.press("ArrowRight");
      assert(await modes.getByRole("button",{name:"Käytä"}).evaluate(el=>el===document.activeElement));
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
    }
    assert.equal(await empty.locator(".process-port,.process-size").count(),0);
    await type.click();
    await menuAction(page,"set-card-type","numbers").click();
    await menu(page).getByText(/Muokkaa-tilaan/).waitFor();
    assert.equal((await storedNode(page,"tyhja")).type,"text");
    await menu(page).getByRole("button",{name:"Sulje valikko"}).click();
    assert.deepEqual(errors,[]);
    await context.close();
  }
}
async function directNestingFlow(browser,engine){
  const text=(id,x,y,w,height,body,meta={})=>({id,type:"text",text:body,x,y,width:w,height,projektipoyta:{version:1,...meta}});
  const canvas={nodes:[text("kohde",0,0,330,240,"# Kohde",{purpose:"Arvioinnin ryhmä",vieras:true}),
    text("lahde",360,0,230,155,"# Lähde\n\n3 + 7"),text("suojattu",0,270,330,180,"# Suojattu\n\nSäilytä tämä teksti.\n3 + 7"),
    text("muisti",625,0,270,240,"# Muistio\n\nTässä on ohje kortille @{kortti:lahde}."),
    text("lukittu",360,260,230,200,"# Lukittu",{kind:"frame",mode:"read"})],
    edges:[{id:"sidos",fromNode:"lahde",toNode:"kohde",label:"Suhde"}]};
  const data={...oldWorkspace(),processes:[{id:"upotuskoe",name:"Suora upotus",canvasPath:"data/projektipoyta/prosessit/upotuskoe.canvas",canvas}]};
  const touch=engine==="chromium";
  const {page,context,errors}=await pageWith(browser,{viewport:{width:1280,height:800},hasTouch:touch},{
    fn:fixture=>{const key="projektipoyta.kokeilu.data.v1";if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(fixture));},data
  });
  await page.goto(appUrl+"?kokeilu=1&kanvas=upotuskoe");
  const source=card(page,"lahde"),handle=source.locator(".process-grip"),target=card(page,"kohde");
  await target.waitFor();
  const quick=await holdCardOver(page,handle,target,{x:.5,y:.6,touch});
  await quick();
  assert.equal((await storedNode(page,"kohde")).projektipoyta.kind,undefined,"Nopea päälle siirtäminen ei upota.");
  await boardAction(page,"undo");

  for(const [id,warning] of [["suojattu",/tyhjennä kortin teksti/],["lukittu",/pitää olla Muokkaa-tilassa/]]){
    const stop=await holdCardOver(page,handle,card(page,id),{touch});
    await board(page).locator("[data-process-drop-status]").getByText(warning).waitFor();
    assert.equal(await card(page,id).evaluate(el=>el.classList.contains("process-drop-armed")),false);
    await stop();
    assert.equal((await storedNode(page,"lahde")).projektipoyta.frameId,undefined);
    await boardAction(page,"undo");
  }
  const release=await holdCardOver(page,handle,target,{x:.2,y:.65,touch});
  await board(page).getByText("Vapauta kortti · Kohde · Sija 1",{exact:true}).waitFor();
  assert(await target.evaluate(el=>el.classList.contains("process-drop-empty")&&el.classList.contains("process-drop-armed")));
  await release();
  assert.deepEqual((await storedNode(page,"kohde")).projektipoyta,{version:1,purpose:"Arvioinnin ryhmä",vieras:true,kind:"frame"});
  assert.equal((await storedNode(page,"kohde")).text,"# Kohde");
  assert.equal((await storedNode(page,"lahde")).projektipoyta.frameId,"kohde");
  assert.equal(await source.locator("output").textContent(),"10");
  const prose=card(page,"muisti");
  const keepProse=await holdCardOver(page,source.locator(".process-block-grip"),prose,{x:.3,y:.7,touch});
  await board(page).getByText("Vapauta kortti · Muistio · Sija 1",{exact:true}).waitFor();
  await keepProse();
  assert.equal((await storedNode(page,"muisti")).projektipoyta.kind,"frame");
  await prose.getByRole("button",{name:"@Lähde",exact:true}).waitFor();
  await page.reload();
  await prose.locator('[data-process-card="lahde"]').waitFor();
  await prose.getByRole("button",{name:"@Lähde",exact:true}).waitFor();
  assert.deepEqual(await page.evaluate(()=>currentProcess().data.edges),canvas.edges);
  assert.equal((await storedNode(page,"muisti")).text,"# Muistio\n\nTässä on ohje kortille @{kortti:lahde}.");
  assert.equal((await storedNode(page,"suojattu")).text,"# Suojattu\n\nSäilytä tämä teksti.\n3 + 7");
  assert.deepEqual(errors,[]);
  await context.close();
}
async function narrowFlow(browser,engine){
  for(const width of [320,390,820]){
    const {page,context,errors}=await pageWith(browser,{viewport:{width,height:900},hasTouch:true,isMobile:true});
    await page.goto(appUrl+"?kokeilu=1&demo=luovutus");
    await assertToolbar(page);
    assert.equal(await control(page,"sync-menu").count(),0);
    if(width===320) assert(await board(page).getByRole("heading",{name:"Työn luovutus kahden tiimin välillä"}).evaluate(title=>title.scrollWidth>title.clientWidth));
    if(width<=540) await board(page).getByRole("heading",{name:"Yhteydet"}).waitFor();
    if(width<=540) await board(page).locator('[data-process="info"][data-key="vastaanottaja"]:visible').tap();
    else{
      await board(page).locator('[data-process="card-menu"][data-key="vastaanottaja"]:visible').tap();
      await menuAction(page,"info").tap();
    }
    await overlay(page).locator('[data-card-section="decision"] summary').tap();
    assert.match(await overlay(page).getByLabel("Aiemmat lähdemerkinnät").inputValue(),/tiimien yhteinen luovutusloki/i);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&
      processDialog.querySelector(".process-shell").scrollWidth<=processDialog.clientWidth+1));
    await overlay(page).locator('header [data-process="inspector-close"]').tap();
    if(width<=540){
      const before=await page.evaluate(()=>currentProcess().data.nodes.length);
      await control(page,"board-menu").tap();
      const add=await control(page,"add").boundingBox();
      await page.touchscreen.tap(add.x+add.width/2,add.y+add.height/2);
      await menu(page).waitFor({state:"hidden"});
      assert.equal(await page.evaluate(()=>currentProcess().data.nodes.length),before);
      await control(page,"zoom-in").tap();
      assert.equal(await page.evaluate(()=>currentProcess().list),false);
      const zoom=await page.evaluate(()=>currentProcess().scale);
      await control(page,"zoom-out").tap();
      assert(await page.evaluate(zoom=>currentProcess().scale<zoom,zoom));
      await boardAction(page,"fit",true);
    }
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
      await colorFlow(browser);
      console.log("PASS "+engine+": korttien pohjavärit, kontrasti ja palautus 320, 390, 1280 ja 1440 px");
      await cardAppearanceFlow(browser);
      console.log("PASS "+engine+": suora tyyppivalikko, kapea otsikko, näppäimistö, kosketus ja kahvat");
      await directNestingFlow(browser,engine);
      console.log("PASS "+engine+": suora upotus, tarkoituksellinen pudotus, kohteen sisältösuoja ja tallennus");
      await localFlow(browser);
      console.log("PASS "+engine+" "+browser.version()+": vanha kanvas, rinnakkaiset kartat, nimet, kortit, viivat ja viitteet");
      await dataFlow(browser);
      console.log("PASS "+engine+": sama vastaushistoria, kaava, kuvaaja, säädin ja lukitukset");
      await holviFlow(browser);
      console.log("PASS "+engine+": Holvi-testirajapinta, automaattisynkka, kirjoitusvirhe ja SHA-ristiriita");
      await textReferenceFlow(browser);
      console.log("PASS "+engine+": Suunta–Tarve, korttiviitteet, tarkoituksen siirto ja julkaisuformaatti");
      await workspaceCanvasFlow(browser);
      console.log("PASS "+engine+": kanvaksen työtila, 10 ja 24, kyselyeristys ja henkilökohtainen aloitus");
      await frameFlow(browser);
      console.log("PASS "+engine+": yksiriviset palkit, tyypinvaihto, sisäiset blokit, lukitus ja säilyvät suhteet");
      await narrowFlow(browser,engine);
    }finally{await browser.close();}
  }
}
if(require.main===module) main().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={holviDouble,pageWith,appUrl,deskPath,oldPath};
