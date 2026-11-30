var stored = new Map();
const el = () => ({innerHTML:"",dataset:{},classList:{add(){},remove(){},toggle(){}},
  addEventListener(){},querySelectorAll(){return []},querySelector(){return null;}});
const app=el(), detail=el(), inputFile=el(), toastElement=el(), body=el();
globalThis.document = {body,activeElement:null,getElementById(id){return {app,detail,"file-input":inputFile,toast:toastElement}[id]},
  addEventListener(){},querySelector(){return null;}};
globalThis.localStorage={getItem(id){return stored.get(id)??null},setItem(id,value){stored.set(id,value)}};
globalThis.window={innerWidth:1440,addEventListener(){}};
globalThis.matchMedia=query=>({matches:window.innerWidth<=Number(query.match(/\d+/)?.[0]||0)});
globalThis.setInterval=()=>0; globalThis.setTimeout=()=>0; globalThis.clearTimeout=()=>{};

/* APP_SCRIPT */
let passed=0;
function check(condition,label){
  if(!condition) throw new Error("Failed: "+label);
  ++passed;
  print("PASS "+label);
}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
check(validDay("2028-02-29")&&!validDay("2027-02-29"),"valid calendar dates");
check(monday("2026-11-30")==="2026-11-30"&&monday("2026-12-06")==="2026-11-30","Monday week boundary");
const base={start:"2026-11-30",unit:"week",interval:2,extras:["2026-12-10"]};
check(eq(releaseDates(base,"2027-01-08"),["2026-11-30","2026-12-10","2026-12-24","2027-01-07"]),"extra day resets weekly cadence");
check(eq(releaseDates({...base,extras:["2026-11-29"]},"2026-12-20"),["2026-11-29","2026-12-13"]),"extra day before the original anchor");
check(eq(releaseDates({...base,unit:"once"},"2027-01-08"),["2026-11-30","2026-12-10"]),"single date and extra date");
check(eq(releaseDates({start:"2028-01-31",unit:"month",interval:1,extras:[]},"2028-04-30"),["2028-01-31","2028-02-29","2028-03-31","2028-04-30"]),"monthly end-of-month clamp uses original anchor");
let d=demoState("2026-11-30");
check(d.tasks.length===9&&materialize(d,"2026-11-30")===0,"same-day materialization is idempotent");
check(materialize(d,"2026-12-14")>0&&d.tasks.filter(t=>t.ruleId==="d-a").length===2,"missed periods generate separate copies on reopen");
const audit=find(d.tasks,"d-a@2026-11-30"),draw=find(d.tasks,"d-d@2026-11-30");
check(blocked(d,draw)&&requirements(d,draw)[0].task===audit&&unlocks(d,audit)[0].task===draw,"dependency links match the appropriate occurrence");
audit.done=true;
check(!blocked(d,draw)&&hasCycle(d,"d-a",["d-d"]),"completion unlocks successor and cycles are rejected");
check(canEditTask(d,"aino",find(d.tasks,"r-f@2026-11-30"))&&!canEditTask(d,"aino",audit)&&canEditTask(d,"owner",audit),"own task permission and admin override");
find(d.rules,"d-a").editors.push("aino");
check(canEditTask(d,"aino",audit)&&!canEditProject(d,"aino","design"),"per-task grants don't give project editing");
check(canEditProject(d,"mika","library")&&!canEditProject(d,"mika","design"),"project scope only for responsible member");
check(mentionedProjects(d,"MATERIAALIPANKKI, sitten Designjärjestelmä.").length===2&&mentionedProjects(d,"eidesignjärjestelmä").length===0,"exact project name autolinks");
check(mentionedPeople(d,"@AINO ja a@emil.test").map(x=>x.id).join(",")==="aino","case-insensitive @ mention, not an email address");
check(normalizeState(JSON.parse(JSON.stringify(d))).tasks.length===d.tasks.length,"JSON state round-trip");
let corrupt=JSON.parse(JSON.stringify(d));corrupt.tasks[0].sessionId="missing";
try {normalizeState(corrupt);check(false,"invalid JSON data rejected");}catch(error){check(error.message.includes("viittaus"),"invalid links rejected");}
check(!state.demo && state.projects.length===0 && state.people[0].handle==="paakayttaja","new online workspace is empty");
check(app.innerHTML.includes("Viikkokalenteri")&&app.innerHTML.includes("15:00")&&app.innerHTML.includes("Suodata työntekijän mukaan"),"initial calendar, hour labels, and worker filter render");
state=d; actor="owner"; week="2026-11-30"; focusedDay=week;
const s1=find(d.sessions,"s-one"), testTask=find(d.tasks,"r-o@2026-11-30");
check(transferTask(testTask.id,s1).startsWith("Huomio")&&sessionProjects(d,s1).length===2,"mixed project session is detected when a task is transferred");
check(sessionTile(s1,true).includes("mixed")&&sessionForm(s1).body.includes("Usean projektin istunto"),"mixed session visible warning and detail");
check(sessionForm(s1).body.includes("Istuntomuistiinpano")&&sessionForm(s1).body.includes("Kuittaa tehdyksi"),"session exposes notes and checklist");
const sessionCopy=JSON.parse(JSON.stringify(s1));sessionCopy.duration=30;
check(sessionTile(sessionCopy,true).includes("tiny-count"),"short calendar event keeps visible task count");
personFilter="aino";
check(bySession(find(d.sessions,"s-two"))&&!bySession(find(d.sessions,"s-four")),"calendar session filter includes matching assignments");
personFilter="owner";
const mixedHtml=sessionTile(find(d.sessions,"s-two"),true);
check(mixedHtml.includes("0/2")&&!mixedHtml.includes("Kerää käyttäjäpalaute"),"card preview hides others' tasks under person filter");
personFilter=""; actor="aino";
let denied=false;
try {transferTask(audit.id,find(d.sessions,"s-two"));}catch {denied=true;}
check(denied,"completed tasks cannot be moved without reopening");
actor="owner";
check(timeline().includes("Katso avattavat tehtävät")&&timeline().includes("Edellytykset valmiina"),"timeline renders key and opened lock");
check(table().includes("Tehtäväpohja")&&table().includes("Työntekijät"),"database modes render");
check(notesPage().includes("Tuotejulkaisu"),"linked project renders in notes");
check(placeModal(find(d.tasks,"d-r@2026-11-30")).body.includes('value="l-r"'),"same template can be scheduled in another project");
check(Object.keys(d).includes("accent"),"accent included in app state");
for (const width of [320,390,820,1280,1440]) {
  window.innerWidth=width;
  view=width<700?"inbox":"calendar";
  render();
  check(app.innerHTML.includes(width<700?"Tehtävät, jotka odottavat":"Viikkokalenteri"), "view renders at "+width+"px");
}
print("Checks passed: "+passed);
