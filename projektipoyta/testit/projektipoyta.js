var stored = new Map();
const el = () => ({innerHTML:"",dataset:{},classList:{add(){},remove(){},toggle(){}},
  addEventListener(){},querySelectorAll(){return []},querySelector(){return null;}});
const app=el(), detail=el(), inputFile=el(), toastElement=el(), body=el();
globalThis.document = {body,activeElement:null,getElementById(id){return {app,detail,process:el(),"process-detail":el(),"process-menu":el(),"vault-notes":el(),"file-input":inputFile,toast:toastElement}[id]},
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
check(app.innerHTML.includes("Viikkokalenteri")&&app.innerHTML.includes("15:00")&&app.innerHTML.includes("Suodata työtilaa työntekijän mukaan"),"initial calendar, hour labels, and worker filter render");
state=d; actor="owner"; week="2026-11-30"; focusedDay=week;
const s1=find(d.sessions,"s-one"), testTask=find(d.tasks,"r-o@2026-11-30");
let denied=false;
try {transferTask(testTask.id,s1);}catch {denied=true;}
check(denied&&testTask.sessionId===""&&sessionTasks(d,s1).length===1,"explicit project rejects a foreign task without changing either record");
const mixed=makeSession("owner",{id:"mixed",day:week});
d.sessions.push(mixed);
transferTask(testTask.id,mixed);
const review=find(d.tasks,"d-r@2026-11-30");
transferTask(review.id,mixed);
check(sessionProjects(d,mixed).length===2&&explicitProjects(mixed).length===0,"automatic scope infers both task projects");
check(sessionTile(mixed,true).includes("session-warning")&&unreadWarnings(d,mixed).some(([id])=>id.startsWith("projects:")),"mixed project warning is inline");
mixed.acknowledged=unreadWarnings(d,mixed).map(([id])=>id);
check(!sessionTile(mixed,true).includes("session-warning"),"warning acknowledgement is reflected on the calendar");
check(sessionForm(mixed).body.includes("Slotin muistiinpano")&&sessionForm(mixed).body.includes("Kuittaa tehdyksi"),"session exposes notes and checklist");
check(sessionTile({...mixed,duration:30},true).includes("tiny-count"),"short calendar event keeps visible task count");
personFilter="aino";
check(bySession(find(d.sessions,"s-two"))&&!bySession(find(d.sessions,"s-four")),"workspace session filter includes matching assignments");
calendarPerson="owner";
check(calendar().includes("Suunnittelun työrauha")&&!calendar().includes("Julkaisun valmistelu"),"calendar and workspace filters are independent");
calendarPerson="";personFilter="";actor="aino";
denied=false;
try {transferTask(audit.id,find(d.sessions,"s-two"));}catch {denied=true;}
check(denied,"completed tasks cannot be moved without reopening");
actor="owner";
const solo=makeSession(actor);
d.sessions.push(solo);
const closing=find(d.tasks,"d-c@2026-11-30");
transferTask(closing.id,solo);
toggleDone(closing.id);
check(solo.locked&&closing.done&&closing.sessionId===solo.id,"last completion locks the session and preserves the checklist");
const newInLocked=find(d.tasks,"l-m@2026-11-30");
solo.day=week;
transferTask(newInLocked.id,solo,false,{start:20,end:40});
check(solo.locked&&newInLocked.sessionId===solo.id&&taskTimeLabel(newInLocked,solo)==="09:20–09:40","locked slot accepts an explicit task time range");
check(validTaskTiming(solo,0,60)&&validTaskTiming(solo,59)&&!validTaskTiming(solo,60)&&!validTaskTiming(solo,undefined,10),
  "timing includes midnight offset zero and excludes the ending slot boundary as a start");
check(slotFitsTaskTimes(d,solo,40)&&!slotFitsTaskTimes(d,solo,39),"slot cannot be shortened past a task range");
check(eq(slotDropTiming(newInLocked,solo,592),{start:40,end:60})&&eq(slotDropTiming(closing,solo,555),{start:15}),
  "drop keeps the range length, clamps at the edge, and assigns start only to an untimed task");
const visualTime=eventLayout([solo]);
check(visualTime.includes("locked-grid")&&visualTime.includes("calendar-task slot-task fixed-time")&&visualTime.includes(" range")&&visualTime.includes('data-drag="task-resize"')&&
  visualTime.indexOf("calendar-task slot-task fixed-time")>visualTime.indexOf("slot-untimed")&&visualTime.includes("locked-slot-menu")&&!visualTime.includes("locked-open")&&!visualTime.includes('data-tile-drag="session"'),
  "locked slot renders ranges on the grid with untimed tasks below and no slot drag");
const timedCopy=normalizeState(JSON.parse(JSON.stringify(d)));
check(find(timedCopy.tasks,newInLocked.id).slotEnd===40&&[...deskProjection(timedCopy).values()].some(text=>text.includes('"slotStart": 20')),
  "task times survive backup and are projected to Holvi");
const invalidTime=structuredClone(d);
find(invalidTime.tasks,newInLocked.id).slotEnd=61;
denied=false;
try {normalizeState(invalidTime);} catch {denied=true;}
check(denied,"out-of-slot task range is rejected on import");
transferTask(newInLocked.id,solo,false,{start:5});
check(newInLocked.slotStart===5&&newInLocked.slotEnd===undefined&&eventLayout([solo]).includes(" instant"),
  "start-only task uses an individual calendar row");
returnTask(newInLocked.id);
check(!newInLocked.sessionId&&newInLocked.slotStart===undefined,"returning to Inbox clears slot-specific times");
toggleDone(closing.id);
check(solo.locked&&!closing.done,"reopening a task keeps the slot geometry locked");
setSessionLock(solo.id);
const rule=find(d.rules,"d-c"), template=templateFor(d,rule);
template.duration=45;template.priority=2;template.unit="week";template.interval=2;
rule.inheritRhythm=true;
check(taskDuration(d,closing)===45&&taskPriority(d,closing)===2&&effectiveRule(d,rule).interval===2,"task inherits duration, priority and recurrence");
rule.duration=20;rule.priority=1;
check(taskDuration(d,closing)===20&&taskPriority(d,closing)===1&&taskDuration(d,review)===30,"project override and workspace duration fallback");
check(eq(geometryFor({type:"create",anchor:600},{start:575}),{start:575,duration:25})&&snapMinute(607)===605,"calendar creation snaps in five-minute steps in both directions");
const draft=makeSession(actor,{start:555,duration:5,projectIds:[]});
d.sessions.push(draft);
const selection=new FormData();
selection.append("templates","audit");
selection.append("templates","feedback");
addPickedTasks(draft,selection);
check(sessionTasks(d,draft).length===2&&sessionProjects(d,draft).length===0,"batch selection accepts multiple unscoped task types");
check(normalizeState(JSON.parse(JSON.stringify(d))).sessions.some(s=>s.id===draft.id&&s.duration===5),"new optional fields and five-minute sessions round-trip");
check(timelineList().includes("Katso avattavat tehtävät")&&timelineList().includes("Edellytykset valmiina"),"timeline renders key and opened lock");
check(table().includes("Tehtäväpohja")&&table().includes("Työntekijät"),"database modes render");
check(notesPage().includes("Tuotejulkaisu"),"linked project renders in notes");
check(placeModal(find(d.tasks,"d-r@2026-11-30")).body.includes('value="l-r"'),"same template can be scheduled in another project");
check(Object.keys(d).includes("accent"),"accent included in app state");
const planState=makeState();
const baseline="2026-11-30";
const moveDay=n=>dayPlus(baseline,n);
const bounded={id:"planning",name:"Suunnitteluprojekti",description:"",color:"mint",owner:"owner",start:baseline,end:moveDay(100)};
const blueprint={id:"checkin",title:"Palaveri",description:"Yhteinen ohje",unit:"week",interval:1,bufferDays:7};
const weekRule={id:"weekly",projectId:bounded.id,templateId:blueprint.id,start:moveDay(7),unit:"week",interval:1,
  enabled:true,inheritRhythm:true,planMode:"cadence",extras:[],editors:[],needs:[],assignee:"owner",description:"Paikallinen ohje"};
planState.projects.push(bounded);
planState.templates.push(blueprint);
planState.rules.push(weekRule);
check(plannedEntries(planState,weekRule,moveDay(-1))[0].status==="future"&&materialize(planState,moveDay(-1))===0,"weekly booking stays out of Inbox before the buffer opens");
check(materialize(planState,baseline)===1&&materialize(planState,baseline)===0,"weekly booking enters Inbox once on the buffer date");
const firstPlanTask=planState.tasks[0];
check(inboxReady(planState,firstPlanTask,baseline)&&firstPlanTask.release===moveDay(7),"buffer and required booking date are independent");
const planSession=makeSession("owner",{id:"weekly-booking",day:moveDay(5),notes:"Säilyvä muistiinpano"});
planState.sessions.push(planSession);
firstPlanTask.sessionId=planSession.id;
let entries=plannedEntries(planState,weekRule,baseline);
check(entries[0].status==="booked"&&entries[1].start===moveDay(12)&&entries[1].status==="future","an early booking fulfils the deadline and sets the next cadence from the booked date");
check(!inboxReady(planState,firstPlanTask,baseline),"booked recurrence is removed from Inbox");
planSession.day=moveDay(10);
entries=plannedEntries(planState,weekRule,moveDay(8));
check(entries[0].status==="missed"&&entries[1].booking.task.id===firstPlanTask.id&&materialize(planState,moveDay(8))===0,
  "moving the same occurrence past its deadline records a gap without producing a second Inbox copy");
check(plannedEntries(planState,weekRule,moveDay(11))[0].status==="missed","an elapsed gap between bookings stays visible as history");
const separateState=JSON.parse(JSON.stringify(planState));
const scheduledLater=find(separateState.tasks,firstPlanTask.id);
scheduledLater.planKey="cadence:"+moveDay(14);
scheduledLater.id=planId(weekRule,scheduledLater.planKey);
check(plannedEntries(separateState,weekRule,moveDay(8))[0].status==="late","a distinct uncovered cadence gap still needs a reservation");
planSession.day=moveDay(5);
state=planState;actor="owner";
planSession.locked=true;
denied=false;
try {deleteSession(planSession.id);}catch {denied=true;}
check(denied&&firstPlanTask.sessionId===planSession.id,"locked sessions reject deletion without detaching tasks");
planSession.locked=false;
deleteSession(planSession.id);
check(!firstPlanTask.sessionId&&inboxReady(planState,firstPlanTask,baseline)&&planState.notes.some(n=>n.body==="Säilyvä muistiinpano"&&n.projectLinks.includes(bounded.id)),
  "deletion returns the open occurrence according to its schedule and keeps the session note");
const completedSession=makeSession("owner",{id:"previously-booked",day:moveDay(7)});
planState.sessions.push(completedSession);
firstPlanTask.sessionId=completedSession.id;
firstPlanTask.done=true;
deleteSession(completedSession.id);
check(firstPlanTask.done&&!firstPlanTask.sessionId&&firstPlanTask.performedOn===moveDay(7)&&plannedEntries(planState,weekRule,baseline)[0].status==="booked",
  "deletion preserves completed occurrences and their booked date");
const windowRule={...weekRule,id:"windowed",planMode:"windows",bufferDays:14,windows:[
  {id:"jan",start:moveDay(20),end:moveDay(32)},{id:"may",start:moveDay(50),end:moveDay(55)},{id:"jun",start:moveDay(75),end:moveDay(84)}
]};
planState.rules.push(windowRule);
const intervalRows=plannedEntries(planState,windowRule,moveDay(6));
check(eq(intervalRows.map(e=>e.status),["reserve","future","future"])&&intervalRows[0].inboxAt===moveDay(6),
  "three windows activate independently from start date minus buffer");
const windowTask=planTask(windowRule,intervalRows[0]);
check(!fitsTaskDate(planState,windowTask,moveDay(19))&&fitsTaskDate(planState,windowTask,moveDay(20))&&fitsTaskDate(planState,windowTask,moveDay(32))&&
  !fitsTaskDate(planState,windowTask,moveDay(33)),"window dates include both boundary days");
const windowedSession=makeSession(actor,{id:"window-session",day:moveDay(22)});
planState.sessions.push(windowedSession);
transferTask(windowTask,windowedSession);
check(plannedEntries(planState,windowRule,moveDay(23))[0].status==="booked"&&!sessionFitsDate(planState,windowedSession,moveDay(33)),
  "a dated booking covers its range and prevents dragging the session outside it");
deleteSession(windowedSession.id);
check(inboxReady(planState,find(planState.tasks,windowTask.id),moveDay(23)),"window booking returns on deletion when the buffer is open");
const overlapRule={...windowRule,windows:[{id:"first",start:moveDay(20),end:moveDay(30)},{id:"second",start:moveDay(21),end:moveDay(33)}]};
const overlap=makeSession(actor,{id:"overlap",day:moveDay(22)});
planState.sessions.push(overlap);
planState.tasks.push({id:"windowed@"+moveDay(22),ruleId:windowRule.id,projectId:bounded.id,release:moveDay(22),sessionId:"overlap",done:false,manual:true});
check(plannedEntries(planState,overlapRule,moveDay(23)).filter(e=>e.status==="booked").length===1,"one booking fulfils at most one overlapping time window");
check(normalizeState(JSON.parse(JSON.stringify(planState))).tasks.some(t=>t.planKey===windowTask.planKey),"new booking fields round-trip with the old JSON version");
week=baseline;focusedDay=week;
check(projectTimeline().includes("Suunnitteluprojekti")&&projectTimeline().includes("Lisää tehtävän aikaväli"),"project timeline exposes its date lanes and window editor");
projectMode="weeks";
check(projectsPage().includes("Vko 49")&&projectsPage().includes("Palaveri"),"project weekly overview renders statuses in weekly columns");
projectMode="list";
check(detailTask(find(planState.tasks,windowTask.id)).body.includes("Yhteinen ohje")&&detailTask(find(planState.tasks,windowTask.id)).body.includes("Paikallinen ohje"),
  "shared permanent notes and project-specific notes are both available");
const priorRule=weekRule;
const priorId=priorRule.id;
const book=makeSession(actor,{id:"link-history",day:moveDay(10)});
planState.sessions.push(book);
const kept={id:occurrenceId(priorId,moveDay(10)),ruleId:priorId,projectId:bounded.id,release:moveDay(10),sessionId:book.id,manual:true,done:true,notes:"Istuntohistoria"};
planState.tasks.push(kept);
priorRule.duration=70;
setProjectLink(bounded.id,blueprint.id,false);
check(!rulesFor(planState,bounded.id).includes(priorRule)&&!materialize(planState,baseline)&&kept.sessionId===book.id&&kept.done,
  "unlinking stops scheduling while retaining saved sessions and task completion");
check(previewOccurrences(planState,priorRule).some(t=>t.id===kept.id)&&normalizeState(JSON.parse(JSON.stringify(planState))).rules.some(r=>r.detached),
  "detached task history remains readable after JSON reload");
const restoredLink=setProjectLink(bounded.id,blueprint.id,true);
check(restoredLink.id===priorId&&restoredLink.duration===70&&rulesFor(planState,bounded.id).includes(priorRule),"reattaching restores the existing link and overrides");
const extraProject=createCatalogItem("projects","Toinen projekti");
const sandboxLink=setProjectLink(extraProject.id,blueprint.id,true);
check(sandboxLink.inheritRhythm&&!sandboxLink.pending&&sandboxLink.assignee===actor&&bufferDays(planState,sandboxLink)===7,
  "quick linking immediately inherits task defaults and project owner");
const worker=createCatalogItem("people","Aino Malli");
const duplicateWorker=createCatalogItem("people","Aino Malli");
check(worker.handle==="aino-malli"&&duplicateWorker.handle==="aino-malli-2"&&worker.permission==="own","quick worker creation assigns a unique local handle");
check(!templateForm(blueprint).body.includes('name="interval"')&&rhythmOptions("week",13).includes('value="week:13" selected'),
  "single repeat selector keeps previously saved custom intervals");
check(!hasOverride(sandboxLink,"rhythm")&&hasOverride(priorRule,"duration")&&resetRuleFields(priorRule,["duration"]).duration===null,
  "only project overrides expose a reset action");
const exampleAlert={rule:windowRule,status:"reserve",start:moveDay(10),end:moveDay(15),inboxAt:moveDay(-4)};
check(weekAlerts(baseline,[{project:bounded,entries:[exampleAlert]}]).length===1&&weekAlertReason(exampleAlert).includes("Varauspuskuri alkoi"),
  "weekly alert carries the buffer date and applies to the reservation period");
check(projectTimeline().includes("Vko 49")&&projectTimeline().includes("(30.11.–6.12.)"),"timeline uses Finnish ISO weeks and displays both endpoints");
const quarterly=makeState();
const quarterlyProject={id:"quarterly-project",name:"Neljännesprojekti",description:"",color:"mint",owner:"owner"};
const quarterlyTemplate={id:"quarterly-task",title:"Neljännesvuosittainen yhteenveto",description:"",unit:"month",interval:3,bufferDays:30};
quarterly.projects.push(quarterlyProject);
quarterly.templates.push(quarterlyTemplate);
state=quarterly;
const quarterlyRule=setProjectLink(quarterlyProject.id,quarterlyTemplate.id,true);
quarterlyRule.start=baseline;
materialize(quarterly,baseline);
const moved=quarterly.tasks[0];
transferTask(moved,makeSession(actor,{day:moveDay(1)}),true);
const extraCopy=planTask(quarterlyRule,{key:moved.planKey+":1",start:baseline});
storeTask(quarterly,extraCopy);
check(!inboxReady(quarterly,moved,baseline)&&!inboxReady(quarterly,resolveTask(quarterly,extraCopy.id),baseline)&&!materialize(quarterly,baseline),
  "tomorrow's quarterly booking removes the task and hides an obsolete duplicate stored by the earlier app");
const nextQuarter=plannedEntries(quarterly,quarterlyRule,baseline).at(-1);
check(nextQuarter.start==="2027-03-01"&&nextQuarter.inboxAt==="2027-01-30"&&materialize(quarterly,"2027-01-29")===0&&
  materialize(quarterly,"2027-01-30")===1,"quarterly booking creates the next occurrence only when its 30-day buffer begins");
week=baseline;
projectMode="weeks";
check(projectsPage().includes('data-pane="project-weeks"')&&projectWeekStarts(12,1)[0]===moveDay(84),"weekly table supports later column batches");
timelineSpan=28;
check(projectTimeline().includes("labeled-time")&&projectTimeline().includes("<strong>Neljännesvuosittainen yhteenveto</strong>"),"four-week timeline shows the task title and date");
projectMode="list";
/* Kyselyt ja mittarit, alitehtävät, rupeamat ja ketjut (v1.5) */
const fakeNode={scrollTop:0,focus(){},scrollIntoView(){},classList:{add(){},remove(){},toggle(){}},replaceWith(){}};
detail.querySelector=()=>fakeNode; detail.showModal=()=>{detail.open=true;}; detail.close=()=>{detail.open=false;};
const sd=demoState("2026-11-30"); state=sd; actor="owner"; week="2026-11-30";
const demoSurvey=find(sd.surveys,"kviikko");
const demoView=snapshot(demoSurvey,{values:new Map([["eteneminen",4],["kuormitus",2]]),skipped:new Set()},instructions(demoSurvey));
check(demoView.totals.get("tilanne")===4&&demoView.shown.has("huomio"),"survey formula engine computes results like the Kyselyt app");
const imported=surveyFromText('# Uni\nArvioi yö.\n((Laatu: =LIUKUSÄÄDIN(min=0; max=10)))\n((Herätys: =KYTKIN("Heräsin yöllä")))\n((Pisteet: =Laatu * 2))');
check(imported.title==="Uni"&&imported.questions.length===2&&imported.results.length===1&&imported.intro.includes("Arvioi"),"survey text import reads Sivut Markdown");
const jsonCopy=surveyFromText(surveyExport(demoSurvey));
check(jsonCopy.id!==demoSurvey.id&&jsonCopy.questions.length===3&&jsonCopy.results[0].formula===demoSurvey.results[0].formula,"Kyselyt JSON template round-trips and gets a fresh id");
try {surveyFromText("((Rikki: =JOS(1))))");check(false,"broken survey text rejected");} catch(error) {check(error.message.length>0,"broken survey text is rejected with a message");}
const auditT=find(sd.templates,"audit"), auditTask=find(sd.tasks,"d-a@2026-11-30");
auditT.subtasks=[{id:"c1",kind:"check",title:"Tarkista lomakkeet"},{id:"sv1",kind:"survey",surveyId:"kviikko",required:true}];
let gate="";
try {toggleDone(auditTask.id);} catch(error) {gate=error.message;}
check(gate.includes("alitehtävät")&&!auditTask.done&&subtaskProgress(sd,auditTask)==="0/2","required subtasks block completing the task");
toggleCheck(auditTask.id+"|c1|s-one");
check(auditTask.checks.c1===true&&subtaskProgress(sd,auditTask)==="1/2","checking a subtask is stored on the task occurrence");
check(sessionForm(find(sd.sessions,"s-one")).body.includes('data-action="fill-survey"')&&detailTask(auditTask).body.includes("Pakollinen kysely"),"survey subtask is offered in the session and task views");
activeModal={kind:"fill",id:"",taskId:auditTask.id,subId:"sv1",sessionId:"s-one",previous:{kind:"task",id:auditTask.id,previous:null}};
const fillSpec=fillModal(activeModal);
check(fillSpec.body.includes("Tallenna vastaus")&&fillSpec.body.includes("Miten työ eteni?"),"fill view renders questions and the save button");
let missing="";
try {finishFill();} catch(error) {missing=error.message;}
check(missing.includes("Miten työ eteni"),"required survey question must be answered");
activeModal.fill.values.set("eteneminen",5);activeModal.fill.values.set("kuormitus",3);
const before=sd.responses.length;
finishFill();
const record=sd.responses.at(-1);
check(sd.responses.length===before+1&&record.at==="2026-11-30T09:00"&&record.projectId==="design"&&record.taskId===auditTask.id&&record.results[0].value===4,
  "OK archives the answers with the session start as timestamp");
check(observationLine(record).startsWith("((30.11.2026 klo 09.00; Designjärjestelmä: Tilannekuva = 4;"),"results are written as Kaikki/Sivut observation lines");
toggleDone(auditTask.id);
check(auditTask.done&&find(sd.sessions,"s-one").locked,"task completes once its subtasks are done");
activeModal=null;
const loaded=normalizeState(JSON.parse(JSON.stringify(sd)));
check(loaded.surveys.length===1&&loaded.responses.length===sd.responses.length&&find(loaded.templates,"audit").subtasks.length===2&&find(loaded.tasks,auditTask.id).checks.c1,
  "surveys, responses, subtasks and checks survive a JSON round-trip");
const badResponse=JSON.parse(JSON.stringify(sd));badResponse.responses[0].at="eilen";
try {normalizeState(badResponse);check(false,"invalid response rejected");} catch(error) {check(error.message.includes("vastaukset"),"invalid survey response is rejected");}
const legacy=JSON.parse(JSON.stringify(d));delete legacy.surveys;delete legacy.responses;delete legacy.chartPrefs;for(const t of legacy.templates) delete t.subtasks;legacy.sessions[0].title="Työskentelyistunto";
const legacyLoaded=normalizeState(legacy);
check(legacyLoaded.surveys.length===0&&legacyLoaded.responses.length===0&&legacyLoaded.sessions[0].title==="","older backups load and the old default name becomes untitled");
view="surveys";surveyMode="metrics";metricProject="design";metricSurvey="";
render();
check(app.innerHTML.includes("metric-card")&&app.innerHTML.includes("<svg")&&app.innerHTML.includes("Tilannekuva"),"metrics view charts results per project and survey");
const points=metricSeries(sd.responses.filter(r=>r.surveyId==="kviikko"),demoSurvey)[0].points;
check(CHART_TYPES.every(([type])=>metricChart(points,type).length>50),"every chart type renders");
surveyMode="surveys";render();
check(app.innerHTML.includes("Viikon tilannekuva")&&surveyEditor(demoSurvey).body.includes("Lopputulokset"),"survey list and builder render");
const itemForm=new FormData();
for(const [key,value] of [["id","tilanne"],["title","Tilannekuva"],["section",""],["formula","=puuttuva + 1"],["variable",""]]) itemForm.append(key,value);
let refError="";
try {saveSurveyItem("kviikko|r|tilanne",itemForm);} catch(error) {refError=error.message;}
check(refError.length>0&&demoSurvey.results[0].formula.includes("eteneminen"),"builder rejects a formula with an unknown reference and keeps the old one");
const mx=surveyFromText('# Mieliala\n((Viime viikko: =MATRIISI("Ei"; "Joskus"; "Usein"; pisteet = 0)))\n- Nukuin hyvin\n- Jaksoin\n\n((Summa: =SUMMA(k1_1; k1_2)))');
check(mx.questions[0].type==="matrix"&&eq(mx.questions[0].rows,[{id:"k1_1",title:"Nukuin hyvin"},{id:"k1_2",title:"Jaksoin"}])&&mx.results[0].formula.includes("k1_1"),
  "survey text import reads a matrix question with its statements");
sd.surveys.push(mx);
activeModal={kind:"fill",id:"",surveyId:mx.id,previous:null};
const mxSpec=fillModal(activeModal);
check(mxSpec.body.includes('class="matrix"')&&mxSpec.body.includes('name="q:k1_2"')&&mxSpec.body.includes("matrix-row next"),"matrix renders statements as rows with shared option columns");
activeModal.fill.values.set("k1_1","Usein");
mx.questions[0].required=true;
let mxMissing="";
try {finishFill();} catch(error) {mxMissing=error.message;}
check(mxMissing.includes("Viime viikko"),"a required matrix needs every statement answered");
activeModal.fill.values.set("k1_2","Joskus");
check(fillModal(activeModal).body.includes("matrix-row done"),"answered statements look different");
finishFill();
const mxRecord=sd.responses.at(-1);
check(mxRecord.results[0].value===3&&eq(mxRecord.answers.map(a=>[a.id,a.value,a.score,a.group]),[["k1_1","Usein",2,"Viime viikko"],["k1_2","Joskus",1,"Viime viikko"]]),
  "each matrix statement is archived as its own answer with points");
check(metricSeries([mxRecord],mx).some(s=>s.key==="q:k1_1"&&s.points[0].value===2),"scored matrix statements appear in metrics");
mx.questions[0].view="separate";
check(fillModal({kind:"fill",id:"",surveyId:mx.id}).body.includes("matrix-item"),"matrix can show its statements separately");
const mxForm=new FormData();
for(const [key,value] of [["id","k1"],["type","matrix"],["title","Viime viikko"],["hint",""],["options","Ei\nJoskus\nUsein"],["rows","Jaksoin\nNukuin hyvin\nUusi"],
  ["score","1"],["view","table"],["when",""],["min",""],["max",""],["step",""],["low",""],["high",""]]) mxForm.append(key,value);
saveSurveyItem(mx.id+"|q|k1",mxForm);
const mxSaved=find(sd.surveys,mx.id).questions[0];
check(eq(mxSaved.rows.map(r=>r.id),["k1_2","k1_1","k1_3"])&&mxSaved.score===1&&mxSaved.view==="table","builder keeps statement references when rows move");
check(surveyItemForm({id:mx.id+"|q|k1"}).body.includes("Väittämät (rivit)"),"builder shows the statements field for a matrix");
const mxLoaded=find(normalizeState(JSON.parse(JSON.stringify(sd))).surveys,mx.id).questions[0];
check(mxLoaded.type==="matrix"&&mxLoaded.rows.length===3&&mxLoaded.score===1,"matrix questions survive a JSON round-trip");
activeModal=null;
view="calendar";
const untitled=makeSession("owner",{day:"2026-12-01",start:600,duration:90});
const second=makeSession("owner",{day:"2026-12-02",start:600,duration:90});
sd.sessions.push(untitled,second);
const tile=sessionTile(untitled,true);
check(untitled.title===""&&!tile.includes("<strong>")&&tile.includes('data-tile-drag="session"')&&!tile.includes('data-drag="session"')&&tile.includes("tile-delete")&&!tile.includes("Työskentely"),
  "calendar tile has no grip or default name and is draggable as a whole");
check(sessionLabel(untitled)==="Slotti"&&sessionForm(untitled).eyebrow==="Slotti","sessions are called slots");
check(spreadDays("2026-12-01","2026-12-03").join()==="2026-12-02,2026-12-03"&&spreadDays("2026-12-03","2026-12-01").join()==="2026-12-01,2026-12-02","dragging the corner across days lists the new days");
const count=sd.sessions.length;
spreadSession(untitled,["2026-12-03","2026-12-04"]);
const spread=sd.sessions.slice(count);
check(spread.length===2&&spread.every(x=>x.start===600&&x.duration===90&&x.spread===untitled.spread&&!x.chainId),"spreading makes separate same-time sessions without linking them");
const tReview=find(sd.tasks,"d-r@2026-11-30"), tCopy=find(sd.tasks,"d-c@2026-11-30");
transferTask(tReview.id,untitled);transferTask(tCopy.id,second);
setChain(untitled,[second.id]);
check(untitled.chainId&&untitled.chainId===second.chainId&&chainTasks(sd,second).length===2&&sessionTile(second,true).includes("Ketju"),"linked sessions share one task list");
toggleDone(tCopy.id,untitled.id);
check(tCopy.done&&tCopy.sessionId===untitled.id&&sessionForm(second).body.includes("Tehty 1.12."),"a shared task done in one session shows as done in the other");
deleteSession(second.id);
check(!untitled.chainId&&!sd.sessions.includes(second),"removing a linked session dissolves a two-session chain");
setChain(untitled,[spread[0].id]);
toggleDone(tReview.id,untitled.id);
check(untitled.locked&&spread[0].locked,"finishing the shared list locks every linked session");
check(normalizeState(JSON.parse(JSON.stringify(sd))).sessions.filter(x=>x.chainId===untitled.chainId).length===2,"chains survive a JSON round-trip");
// 1.7: paikallinen ja Holvi-tila
check(MODE==="paikallinen"&&STORAGE==="projektipoyta.data.v1"&&FILE_NAME==="Projektipöytä.json","default mode is local and keeps the old storage key and file name");
check(stored.get("projektipoyta.tila")==="paikallinen","opened mode is remembered");
check(b64decode(b64encode("Äiti ö € 😀 "+"x".repeat(70000)))==="Äiti ö € 😀 "+"x".repeat(70000),"base64 round-trip keeps UTF-8 and long text");
check(textHash("a")!==textHash("b")&&textHash("abc")===textHash("abc"),"text hash is stable");
{
  const day0=dayPlus(TODAY(),-14), base=normalizeState(demoState(day0));
  const baseJson=JSON.stringify(base);
  stored.set(HOLVI_META_KEY,JSON.stringify({sha:"x",hash:textHash(baseJson),day:day0}));
  stored.set(HOLVI_BASE_KEY,baseJson);
  state=normalizeState(JSON.parse(baseJson));persisted=JSON.stringify(state);
  check(!holviLocalChanged(),"synced state is unchanged");
  materialize(state);persisted=JSON.stringify(state);
  check(!holviLocalChanged(),"new day's generated task copies are not local edits");
  state.projects[0].name+=" muutettu";persisted=JSON.stringify(state);
  check(holviLocalChanged(),"real edit counts as a local change");
  stored.delete(HOLVI_META_KEY);
  check(holviLocalChanged()&&!holviDirty(),"never synced: local side shows no Holvi marker");
}
check(holviSame(makeState(),makeState())&&!holviSame(makeState(),demoState("2026-11-30")),"empty workspace detection");
check(holviConflictModal({first:false}).body.includes("holvi-take-remote")&&holviConflictModal({first:false}).body.includes("holvi-keep-local"),"conflict offers both versions");
state=d;persisted=JSON.stringify(state);
check(header().includes('data-action="switch-mode"')&&header().includes("Paikallinen")&&header().includes('data-action="backup"')&&!header().includes("holvi-sync"),"local mode shows mode switch and quick export");
stored.delete(EXPORT_KEY);
check(exportButton().includes("xdot"),"export marker shows before first export");
markExported();
check(!exportButton().includes("xdot"),"export marker clears after export");
state=d;actor="owner";view="calendar";
for (const width of [320,390,820,1280,1440]) {
  window.innerWidth=width;
  view=width<700?"inbox":"calendar";
  render();
  check(app.innerHTML.includes(width<700?"inbox-page":"Viikkokalenteri"), "view renders at "+width+"px");
}
// Slot series use virtual occurrences and keep single-week exceptions.
state=makeState();
actor="owner";
const planningSeries={id:"planning",anchor:"2026-12-07",until:"",unit:"week",interval:1,start:540,duration:60,title:"",
  slotTemplateId:"routine",assignees:["owner"],projectIds:[],creator:"owner",skipped:[]};
state.slotTemplates.push({id:"routine",title:"Suunnittelu",description:"Rauhallinen aika suunnittelulle",duration:60});
state.slotSeries.push(planningSeries);
const slots=slotsOnDays(state,["2026-12-07","2026-12-14","2026-12-15"]);
check(slots.length===2&&slots[1].id==="planning@2026-12-14"&&state.sessions.length===0,"opening calendar dates does not materialize repeating slots");
const exception=slots[1];
applySlotChanges(exception,{day:"2026-12-15",start:600});
storeSlot(state,exception);
check(slotsOnDays(state,["2026-12-14","2026-12-15"])[0]===exception&&slotsOnDays(state,["2026-12-14"]).length===0,
  "moving one occurrence preserves the ID and suppresses the original calendar entry");
updateSlotSeries(state,planningSeries,{start:600,duration:45},"2026-12-10");
updateSlotSeries(state,planningSeries,{start:650,duration:50},"2026-12-10");
check(slotById(state,"planning@2026-12-07").start===540&&exception.start===600&&exception.duration===50&&slotById(state,"planning@2026-12-21").start===650,
  "series update preserves the past and explicit overrides even when equal to intermediate defaults");
deleteSession("planning@2026-12-21");
check(!slotById(state,"planning@2026-12-21")&&Boolean(slotById(state,"planning@2026-12-28")),
  "skipping one week does not end the slot series");
check(normalizeState(structuredClone(state)).slotSeries[0].history.length===1,"slot metadata and overrides survive an existing v1 backup");
check(slotSeriesDay({...planningSeries,anchor:"2028-01-31",unit:"month",history:[]},"2028-02-29"),"monthly slot uses the last available day");

const holviSurvey=readVaultSurvey("data/projektipoyta/mittarit/energia.md",
  '# Energia\n\n((Vire: =LIUKUSÄÄDIN(min=0; max=10; pakollinen=true)))\n((Tulos: =Vire*2))',"file-a");
check(holviSurvey.id==="holvi-energia"&&holviSurvey.questions[0].required&&holviSurvey.results[0].formula==="=Vire*2",
  "vault Markdown is compiled as a required question and result with a stable survey ID");
state.surveys.push(holviSurvey);
check(normalizeState(structuredClone(state)).surveys[0].vaultSource.sha==="file-a","Holvi survey file revision survives a reload");
const files=projectionChanges(state,{});
check(files.has(HOLVI_INDEX)&&[...files.keys()].some(path=>path.includes("/projektipoyta-slottisarja-"))&&
  projectionChanges(state,JSON.parse(files.get(HOLVI_PROJECTION))).size===0,"typed Holvi notes are generated idempotently");
const reply=new FormData();
reply.set("body","Seuraavalla kerralla rauhallista työtä.");
reply.set("scope","ongoing");
postAgentMessage(exception,reply);
const sent=state.messages[0];
check(sent.slotId===exception.id&&sent.slotTemplateId==="routine"&&sent.scope==="ongoing","slot message links to both occurrence and template when ongoing");
const suggestedTemplate={id:"proposal-task",title:"Suunnittele huomista",description:"",duration:80};
state.templates.push(suggestedTemplate);
const suggestedRule=makeRule(suggestedTemplate,"","owner");
state.rules.push(suggestedRule);
const suggestedTask=createOccurrence(state,suggestedRule,"2026-12-28",true);
state.messages.push({id:"agent-test",role:"agent",author:"Testiagentti",body:"Lisätäänkö tehtävä?",at:new Date().toISOString(),scope:"next",
  proposal:{slotId:"planning@2026-12-28",taskId:suggestedTask.id,status:"pending"}});
decideAgentProposal("agent-test",true);
const scheduled=slotById(state,"planning@2026-12-28");
check(suggestedTask.sessionId===scheduled.id&&state.messages.at(-1).proposal.status==="accepted"&&
  sessionWarnings(state,scheduled).some(([key])=>key.startsWith("overbooked")),"proposal attaches to the chosen slot and warns about overflow without removing task");
check(normalizeState(structuredClone(state)).messages.length===2,"agent messages and accepted proposal survive v1 export");

const recurringSpec=slotSeriesForm(scheduled,planningSeries.id,scheduled.seriesDay);
check(sessionForm(scheduled).body.includes('data-form="session" data-id="'+scheduled.id+'" data-slot-editor')&&
  !sessionForm(scheduled).body.includes("Tallenna tämä kerta"),"existing slots open in an automatic editor");
check(recurringSpec.body.includes('data-form="slot-series" data-id="planning" data-slot-editor')&&
  slotSeriesForm(null,planningSeries.id,scheduled.seriesDay).body.includes('data-slot-editor'),
  "the series editor remains tied to the series when a virtual occurrence disappears");
check(slotTemplateForm(state.slotTemplates[0]).body.includes('data-slot-editor')&&
  slotTemplateForm().body.includes("Luo slottipohja")&&!slotTemplateForm().body.includes('data-slot-editor'),
  "existing slot templates are editable without a save button and only creation has a submit action");
const syncBase=makeState();
const mergeSlot=makeSession("owner",{id:"same-slot",title:"Alkuperäinen",day:TODAY()});
syncBase.sessions.push(mergeSlot);
const here=structuredClone(syncBase), there=structuredClone(syncBase);
here.sessions[0].duration=75;
there.messages.push({id:"agent-reply",role:"agent",author:"Testi",at:new Date().toISOString(),body:"Uusi vastaus",scope:"next"});
const mergedDesk=holviMerge(syncBase,here,there);
check(mergedDesk?.sessions[0].duration===75&&mergedDesk?.messages[0].id==="agent-reply"&&syncBase.sessions[0].duration===60,
  "editing a slot and receiving an unrelated Holvi message merge without touching the common base");
const outgoing={id:"user-reply",role:"user",author:"owner",at:new Date().toISOString(),body:"Vastaus",scope:"next"};
here.messages.push(outgoing);
check(holviMerge(syncBase,here,there)?.messages.map(m=>m.id).join()==="agent-reply,user-reply",
  "independently appended user and agent messages sync into one conversation");
there.sessions[0].duration=90;
check(holviMerge(syncBase,here,there)===null,"two different changes to the same slot require an explicit choice");
there.sessions[0].duration=60;
there.messages=[];
there.people.push({id:"member",name:"Testihenkilö",handle:"testihenkilo",permission:"own"});
here.sessions[0].assignees=["owner"];
check(holviMerge(syncBase,here,there)?.people.length===2,"an independent new assignee profile is preserved");
check(HOLVI_SAVE_DELAY===1200&&HOLVI_POLL_DELAY===30000&&!holviAcceptsWork(),"foreground poll interval is bounded and local mode never syncs");
check(!calendarClickCreatesSlot(true,1)&&calendarClickCreatesSlot(true,0)&&calendarClickCreatesSlot(false,1),
  "a quick phone tap leaves the grid alone and desktop clicks and keyboard activation work");
const phonePress={type:"create",anchor:540,mobileCreate:true,ox:120};
check(eq(geometryFor(phonePress,{start:540}),{start:540,duration:30})&&
  eq(geometryFor({...phonePress,extending:true},{start:590}),{start:540,duration:50}),
  "holding places a default preview and dragging down extends it from the press time");
check(eq(geometryFor({...phonePress,extending:true},{start:500}),{start:540,duration:5})&&
  eq(geometryFor({...phonePress,anchor:1435},{start:1440}),{start:1435,duration:5}),
  "the mobile preview never moves its start or extends past midnight");
check(!mobileSlotCancelled(phonePress,155)&&mobileSlotCancelled(phonePress,156)&&mobileSlotCancelled(phonePress,84)&&
  !mobileSlotCancelled({...phonePress,mobileCreate:false},200),"side swipes cancel phone creation in either direction");
const processTextSample=[
  "aloitus: Kokoa havainnot → [[aloitus]]",
  "haara-a: Valitse pääviestit",
  "haara-b: Kerää palaute",
  "loppu: Valmistele esitys",
  "aloitus -> haara-a",
  "aloitus -> haara-b",
  "haara-a -> loppu : kun valmis",
  "loppu -> haara-a : jos palaa tarkistukseen",
].join("\n");
const processTestSourcePaths=["projektit/esimerkki/aloitus.md"];
const parsedProcess=parseProcessText(processTextSample,processTestSourcePaths);
check(parsedProcess.nodes[0].file===processTestSourcePaths[0]&&parsedProcess.warnings.length===0&&
  parsedProcess.edges.at(-1).fromNode==="loppu","process text resolves a wiki reference, directional labels and feedback loops");
const laidOutProcess=applyProcessText(EMPTY_CANVAS(),parsedProcess,false,"horizontal");
const [startCard,branchA,branchB]=laidOutProcess.nodes;
check(startCard.x<branchA.x&&branchA.x===branchB.x&&branchA.y!==branchB.y,
  "process layout places parallel steps in different lanes");
const verticalProcess=applyProcessText(EMPTY_CANVAS(),parsedProcess,false,"vertical");
check(verticalProcess.nodes[0].y<verticalProcess.nodes[1].y&&verticalProcess.nodes[1].y===verticalProcess.nodes[2].y,
  "process import supports a top-to-bottom layout");
startCard.x=-230;
branchA.height=210;
const editedProcess=applyProcessText(laidOutProcess,parseProcessText("haara-a: Uusi sisältö\nuusi: Lisävaihe\nhaara-a -> uusi",[]),false,"horizontal");
check(editedProcess.nodes[0].x===-230&&editedProcess.nodes[1].height===210&&editedProcess.nodes[1].text==="Uusi sisältö"&&
  editedProcess.nodes.length===5&&editedProcess.edges.length===5,"text update preserves card placement, ids and unrelated arrows");
const appendedProcess=applyProcessText(laidOutProcess,
  parseProcessText("uusi: Lisävaihe\nloppu -> uusi",[],laidOutProcess.nodes),false,"horizontal");
check(appendedProcess.edges.at(-1).fromNode==="loppu"&&appendedProcess.nodes[0].x===-230,
  "process patches can connect new steps to existing cards without restating them");
check(parseProcessText(processAsText(laidOutProcess),processTestSourcePaths).edges.at(-1).label==="jos palaa tarkistukseen",
  "process text export can be reimported");
const blankProcess=applyProcessText(EMPTY_CANVAS(),parseProcessText('t: ""',[]),false,"horizontal");
check(parseProcessText(processAsText(blankProcess),[]).nodes[0].text==="","blank text cards survive text round-trip");
for (const [source,paths,label] of [
  ["a: Alku\na -> b",[],"unknown edge endpoint"],
  ["a: Alku\na: Uusi",[],"duplicate step"],
  ["a: [[nimi]]",["kansio/nimi.md","toinen/nimi.md"],"ambiguous note reference"],
  ["a: [[../salainen.md]]",[],"unsafe note reference"],
]) {
  let rejected=false;
  try {parseProcessText(source,paths);} catch(error) {rejected=error.message.startsWith("Rivi ");}
  check(rejected,"process import rejects "+label+" with a line number");
}
check(parseProcessText("a: [[toinen/puuttuva.md]]",[]).warnings.length===1,
  "unavailable exact note path is reported in the preview and remains linkable");
const processBackup=demoState("2026-11-30");
processBackup.projects[0].canvas=laidOutProcess;
const normalizedProcess=normalizeState(JSON.parse(JSON.stringify(processBackup)));
check(normalizedProcess.projects[0].canvas.nodes[0].x===-230&&normalizedProcess.version===1,
  "the existing workspace backup carries a local canvas without changing its version");
delete processBackup.projects[0].canvas;
processBackup.projects[0].canvasPath=canvasFilePath(processBackup.projects[0].id);
check(normalizeState(processBackup).projects[0].canvasPath.endsWith(".canvas")&&
  !Object.hasOwn(processBackup.projects[0],"canvas"),"a Holvi project can store only the canvas file reference");
check(vaultNoteDisplay("---\notsikko: Åä\n---\n# Otsikko").title==="Åä"&&vaultNoteDisplay("Ilman alkutietoja").body==="Ilman alkutietoja",
  "the note viewer handles front matter and plain Markdown");
const independent=handoffDemo();
const independentBackup={...makeState(),processes:[independent]};
const restored=normalizeState(JSON.parse(JSON.stringify(independentBackup)));
check(restored.processes[0].canvasPath===independentCanvasPath(independent.id)&&
  restored.processes[0].canvas.nodes[1].projektipoyta.decision===independent.canvas.nodes[1].projektipoyta.decision,
  "independent map and versioned decision details survive the workspace backup");
const handoff=independent.canvas;
const sameCard=applyProcessText(handoff,parseProcessText("vastaanottaja: Uusi sisältö",[],handoff.nodes),false,"horizontal").nodes[1];
check(eq(sameCard.projektipoyta,handoff.nodes[1].projektipoyta)&&sameCard.x===handoff.nodes[1].x,
  "updating structured card text preserves its details and layout");
const handoffProposal={id:"ehdotus",nodeId:"vastaanottaja",author:"Demo",at:"2026-12-06T12:00:00Z",body:"Kuittaus lokiin",reason:"Yhteinen lähde"};
const proposed={version:1,canvasId:independent.id,proposals:[handoffProposal]};
const acceptedProposals=readProcessProposals(proposed,independent.id);
check(eq(mergeProcessProposals(acceptedProposals,acceptedProposals),acceptedProposals)&&
  eq(mergeProcessProposals(acceptedProposals,[]),acceptedProposals),"reading an append-only proposal file is idempotent");
for(const [change,label] of [
  [{canvasId:"vieras"},"another map"],
  [{version:2},"unsupported version"],
  [{proposals:[handoffProposal,handoffProposal]},"duplicate proposal id"],
]) {
  let rejected=false;
  try {readProcessProposals({...proposed,...change},independent.id);} catch {rejected=true;}
  check(rejected,"proposal import rejects "+label);
}
let changedProposalRejected=false;
try {mergeProcessProposals(acceptedProposals,[{...handoffProposal,reason:"Muuttunut perustelu"}]);}
catch {changedProposalRejected=true;}
check(changedProposalRejected&&acceptedProposals[0].reason==="Yhteinen lähde","a same-id revision preserves the prior proposal");
const independentIndex=deskProjection(independentBackup);
check(independentIndex.get(HOLVI_INDEX).includes("## Prosessit")&&
  independentIndex.get(HOLVI_DESK+"/projektipoyta-prosessi-"+independent.id+".md").includes(processProposalsPath(independent.canvasPath))&&
  !independentIndex.get(HOLVI_DESK+"/projektipoyta-prosessi-"+independent.id+".md").includes("Vastaanottava tiimi"),
  "Holvi search projection indexes map identity and both paths without duplicating card data");
const syntheticObservationNote='---\nluotu: 2026-12-03\n---\n'+
  '((ti 1.12.2026 klo 12.30; Asema: pisteet = 0; toimitettu = false; paino = 2,5 kg)) '+
  'ja ((2.12.2026; Asema: pisteet = 9; selite = "A; B = C"))\n'+
  '((Asema @2026-12-03 | pisteet: 5))\n((Asema: pisteet = 6,5))\n'+
  '!!eilen: Vire: 8!!\n((vk 48/2026; Asema: pisteet = 10))\n'+
  '```md\n((Asema: pisteet = 1000))\n```\n'+
  '`((Asema: pisteet = 1000))`';
const sourceNote=PROS_KAAVA.VAULT.noteOf("muistiinpanot/asema.md",syntheticObservationNote);
const observations=PROS_KAAVA.MUUTTUJA.observe(sourceNote);
check(eq(observations.filter(row=>row.nimi==="pisteet").map(row=>row.luku),[0,9,5,6.5,10])&&
  observations.find(row=>row.nimi==="toimitettu").totuus===false&&
  observations.find(row=>row.nimi==="paino (kg)").luku===2.5&&
  observations.find(row=>row.nimi==="selite").arvo==="A; B = C",
  "Holvi observation formats preserve amounts, units, quoted texts, zero and false");
check(observations.find(row=>row.nimi==="Vire").paivat[0]==="2026-12-02"&&
  observations.at(-1).viikko==="2026-W48",
  "observation dates use note creation for relative days and preserve week windows");
const processTestNode=(id,meta={},text="# "+id)=>({id,type:"text",text,x:0,y:0,width:180,height:120,
  projektipoyta:{version:1,...meta}});
const sourceNode=processTestNode("kortti-lahde",{value:3});
const calcNode=processTestNode("kortti-kaava",{formula:"=2 * [[kortti-lahde]].arvo"});
const cycleNode=processTestNode("kortti-sykli",{formula:"=[[kortti-sykli]].arvo"});
const processTestView={independent:true,id:"testi",constants:[["Asema","tavoite",4]],
  catalog:{subjects:[{id:"s-asema",name:"Asema",aliases:["Piste"]}]},
  vaultInputs:new Map([["muistiinpanot/asema.md",syntheticObservationNote]]),
  data:{nodes:[sourceNode,calcNode,cycleNode],edges:[]}};
check(evaluateProcess(processTestView,calcNode,"=VAKIO(\"Piste\"; \"tavoite\") * [[kortti-lahde]].arvo")===12&&
  evaluateProcess(processTestView,calcNode,"=HAVAINTO(\"Asema\"; \"pisteet\"; \"2026-12-01\")")===0&&
  evaluateProcess(processTestView,calcNode,"=SUMMA(Asema.pisteet)")===30.5&&
  evaluateProcess(processTestView,calcNode,"=[[muistiinpanot/asema.md]].toimitettu")===false,
  "canvas uses Sivut-compatible references, constants, aliases, observation series and dated selection");
check(evaluateProcess(processTestView,calcNode,"=JOSPUUTTUU(VAKIO(\"Asema\"; \"puuttuva\"); 0)")===0&&
  evaluateProcess(processTestView,calcNode,"=[[kortti-lahde]].arvo")===3,
  "missing values and exact stable card identifiers can be referenced without an edge");
for(const [formula,pattern] of [
  ["=[[kortti-sykli]].arvo",/KEHÄ/],["=[[puuttuva]].arvo",/PUUTTUU/],["=globalThis.fetch(\"x\")",/KAAVA/]
]){
  let error;
  try{evaluateProcess(processTestView,calcNode,formula);}catch(caught){error=caught;}
  check(pattern.test(error?.code||error?.message||""),"invalid canvas formula reports the problem: "+formula);
}
const renamedNode=processPatch(sourceNode,"title","Uusi otsikko");
processTestView.data.nodes[0]={...renamedNode,x:300,y:80};
check(evaluateProcess(processTestView,calcNode,"=[[kortti-lahde]].arvo")===3&&
  processFormulaLines(processTestNode("inline",{},"# Kaava\nRivin kaava {=1 + 2}\n((Tulos: =SUMMA(2; 3)))")).length===2,
  "renaming and repositioning a source preserve stable bindings, inline expressions are recognized");
const parityAllowed="## Omat kentät\n- **Sovitut kentät:** `taso`.";
const parityNote=syntheticObservationNote.replace("luotu: 2026-12-03","luotu: 2026-12-03\ntaso: 4")+
  '\n((Tavoite: =taso * 2))';
const parityBody='3 + 7\n2026-12-07\n2026 - 12 - 07\n3 + 7 tavallista tekstiä.\n((Paikallinen: =5))';
const parityNode=processTestNode("Vertailu",{},"# Vertailu\n"+parityBody);
const parityPath="muistiinpanot/vertailu.md";
const parityView={independent:true,id:"pariteetti",allowedFields:parityAllowed,
  vaultInputs:new Map([[parityPath,parityNote]]),data:{nodes:[parityNode],edges:[]}};
const upstreamCore=KAIKKI_TEST_CORE.KAAVA;
const upstream=upstreamCore.create([KAIKKI_TEST_CORE.VAULT.noteOf(parityPath,parityNote)],upstreamCore.allowedFields(parityAllowed),null,{today:TODAY()});
const parityOwner={vp:"",text:"# Vertailu\n"+parityBody};
check(eq(processFormulaLines(parityNode),["=3 + 7","=5"])&&evaluateProcess(parityView,parityNode,"=3 + 7")===10,
  "standalone arithmetic calculates while dates and prose stay plain");
for(const [formula,expected,cardRef] of [
  ['=SUMMA(Asema.pisteet; aika="2026-12")',{value:14}],
  ['=MEDIAANI(Asema.pisteet; alku="1.12.2026"; loppu="3.12.2026")',{value:5}],
  ['=VIIMEISIN(Asema.pisteet; aika="2026-12-01")',{value:0}],
  ['=TYHJÄ(VIIMEISIN(Asema.pisteet; aika="2026-12-01"))',{value:false}],
  ['=TYHJÄ(VIIMEISIN(Asema.pisteet; aika="2025-12"))',{value:true}],
  ['=JOS(EI(VIIMEISIN(Asema.toimitettu)); 10; 11)',{value:10}],
  ['=[[muistiinpanot/vertailu]].taso + [[muistiinpanot/vertailu]].Tavoite',{value:12}],
  ['=NIMETTY("Paikallinen") + [[Vertailu]].Paikallinen',{value:10},true],
  ['=SUMMA(Asema.pisteet; alku="3.12.2026"; loppu="1.12.2026")',{error:"#AIKA!"}]
]){
  const owner=cardRef?{...parityOwner,vp:"vertailu-kortti.md"}:parityOwner;
  const reference=cardRef?upstreamCore.create([owner],new Set()).run(formula.replace("[[Vertailu]]","[[vertailu-kortti]]"),owner):upstream.run(formula,owner);
  let actual;
  try {actual={value:evaluateProcess(parityView,parityNode,formula)};} catch(error){actual={error:error.code};}
  check(eq(reference,expected)&&eq(actual,reference),"Kaikki / canvas parity: "+formula+" ("+JSON.stringify([expected,reference,actual])+")");
}
const savedTestState=state;
const mixedSurvey={id:"k",results:[{id:"pisteet",title:"Pisteet"}],questions:[]};
const mixedRows=[{id:"a",projectId:"p",processId:"polku",value:4},{id:"b",projectId:"p",processId:"naapuri",value:100},
  {id:"c",projectId:"muu",processId:"polku",value:100},{id:"d",projectId:"p",value:100}];
state={...state,processes:[{id:"polku",projectId:"p"}],surveys:[mixedSurvey],
  responses:mixedRows.map(row=>({...row,surveyId:"k",at:"2026-12-01T12:00",answers:[],results:[{id:"pisteet",value:row.value}]}))};
const mixedCards=[parityNode,processTestNode("l",{kind:"numbers",numbers:["3","5","7","9"]},"# Luvut"),
  processTestNode("s",{kind:"survey",surveyId:"k",surveyScope:"process"}),processTestNode("l2",{value:9},"# Luvut")];
const mixedView={...parityView,id:"polku",data:{nodes:mixedCards,edges:[]}};
check(evaluateProcess(mixedView,parityNode,'=SUMMA([[l]].arvo)')===24&&
  evaluateProcess(mixedView,parityNode,'=SUMMA([[l]].arvo) + KESKIARVO([[s]]."historia:pisteet") + [[muistiinpanot/vertailu]].taso')===32,
  "typed numbers, scoped archive and selected Holvi field compose in one formula");
let ambiguous;
try {evaluateProcess(mixedView,parityNode,"=SUMMA([[Luvut]].arvo)");} catch(error){ambiguous=error.code;}
check(ambiguous==="#MONTA VIITETTÄ!","same-name sources are ambiguous until selected by stable ID");
check(surveyProcessMatches({taskId:"tehtava",projectId:""},"p","tehtava")&&
  !surveyProcessMatches({taskId:"tehtava",projectId:""},"p","toinen"),"a task-only process can scope responses from the same linked task");
state=savedTestState;
const namedIndependent={...independent,name:"Uusi kartan nimi",projectId:"design",taskId:"d-a@2026-11-30"};
const namedState=demoState("2026-11-30");
namedState.processes.push(namedIndependent);
const namedProjected=deskProjection(normalizeState(structuredClone(namedState)));
check(namedProjected.get(HOLVI_INDEX).includes("Uusi kartan nimi")&&
  namedProjected.get(HOLVI_DESK+"/projektipoyta-prosessi-"+independent.id+".md").includes(namedIndependent.taskId),
  "agent index includes renamed process by stable identifier with its task link");
const oldPurposeCard=processTestNode("suunta",{purpose:"Oma tarkoitus\n- Sama kysymys?",questions:["sama kysymys?","Toinen?","Kolmas?","Toinen?"],vieras:{ok:true}},
  "# Suunta\n\nKysy @{kortti:tarve%20%7D}.");
const matchingTarget=processTestNode("tarve }",{},"# Uusi tarve\n\n5");
const contextView={data:{nodes:[oldPurposeCard,matchingTarget],edges:[]}};
check(processPurpose(oldPurposeCard)==="Oma tarkoitus\n- Sama kysymys?\n\nToinen?\nKolmas?",
  "legacy questions join purpose in order and duplicate lines stay single");
const migratedPurpose=processPatch(oldPurposeCard,"purpose","Uusi tarkoitus");
check(processPurpose(migratedPurpose)==="Uusi tarkoitus"&&!Object.hasOwn(migratedPurpose.projektipoyta,"questions")&&
  migratedPurpose.projektipoyta.vieras.ok&&migratedPurpose.text===oldPurposeCard.text&&
  processPurpose(processPatch(migratedPurpose,"body","Uusi sisältö"))==="Uusi tarkoitus",
  "editing purpose consumes old questions and preserves body and unknown metadata");
const projection=processMentionProjection(contextView,processBody(oldPurposeCard));
const extended=processMentionEdit(projection,"Ensin "+projection.value,{start:0,end:0});
check(extended.value==="Ensin Kysy @Uusi tarve."&&processMentionSource(extended)==="Ensin Kysy @{kortti:tarve%20%7D}."&&
  processMentionSource(processMentionEdit(extended,"Ensin Kysy @Uusi suunta."))==="Ensin Kysy @Uusi suunta.",
  "editing around a mention preserves its encoded ID, editing its label leaves plain text");
check(eq(processMentionRelations(contextView.data,"tarve }"),{outgoing:[],incoming:["suunta"]})&&
  processMentionTokens('=JOS(true; "@{kortti:tarve}"; "")\n{=1 + "@{kortti:x}"}\n[[Holvi @{kortti:x}]]\nposti@tarve.fi').length===0,
  "backlinks come from prose tokens, not formulas, wiki links or ordinary @ signs");
const beforeFrameTest=state;
const frameRoot=processTestNode("paneeli",{kind:"frame",purpose:"Ohjaa arviointia."});
const frameChild=processTestNode("pisteet",{kind:"slider",frameId:"paneeli",frameOrder:7,value:0,vieras:{ok:true}});
const frameFormula=processTestNode("summa",{formula:"=[[pisteet]].arvo"});
const frameData={nodes:[frameRoot,frameChild,frameFormula],edges:[{id:"nuoli",fromNode:"summa",toNode:"pisteet"}],vieras:{ok:true}};
check(["1","2","3","4","5","6","#03aBf1"].every(value=>/^#[0-9a-f]{6}$/i.test(processCardColor(value)))&&
  [1,null,["2"],"constructor","red","#abc","#ffffff;opacity:0"].every(value=>processCardColor(value)===""),
  "only valid JSON Canvas color strings produce CSS values");
const coloredFrame={...frameData,nodes:[{...frameRoot,color:"2"},{...frameChild,color:"#123456"},frameFormula]};
const remoteColor=readProcessCanvas(JSON.parse(JSON.stringify(coloredFrame)));
const localMove={...frameData,nodes:[{...frameRoot,x:50},frameChild,frameFormula]};
const colorMerge=mergeProcessCanvas(frameData,localMove,remoteColor);
check(colorMerge.data.nodes[0].x===50&&eq(colorMerge.data.nodes[1],coloredFrame.nodes[1])&&colorMerge.data.nodes[0].color==="2",
  "moving a frame preserves concurrent Holvi colors of frame and block");
const framed=readProcessCanvas(JSON.parse(JSON.stringify(frameData)));
check(processRoots(framed.nodes).length===2&&processChildren(framed.nodes,"paneeli")[0].id==="pisteet"&&eq(framed.edges,frameData.edges)&&framed.vieras.ok,
  "JSON Canvas retains frame membership, stable endpoints and unknown data");
for(const parent of ["pisteet","summa","puuttuu"]){
  let rejected=false;
  try {readProcessCanvas({...frameData,nodes:[frameRoot,processPatch(frameChild,"frameId",parent),frameFormula]});}catch{rejected=true;}
  check(rejected,"invalid nested parent is rejected: "+parent);
}
state={...state,processes:[{id:"paneelikoe"}]};
const frameTest={id:"paneelikoe",independent:true,data:framed,allowed:true};
check(processTypeProblem(frameTest,frameChild,"text").includes("tallennettu arvo")&&
  processTypeProblem(frameTest,frameRoot,"text").includes("Irrota blokit")&&
  !processTypeProblem(frameTest,processTestNode("uusi",{purpose:"Ohje",vieras:{ok:true}}),"frame")&&
  !processTypeProblem(frameTest,frameChild,"number"),
  "type change protects saved zero and descendants, and allows purpose-only cards");
const detach=processDetachedBlock(frameChild,frameRoot,[frameRoot]);
check(detach.id===frameChild.id&&detach.projektipoyta.value===0&&detach.projektipoyta.vieras.ok&&!Object.hasOwn(detach.projektipoyta,"frameId"),
  "detaching preserves the same node and editable data");
const proseTarget=processTestNode("muistio",{},"# Muistio\n\nOhje kortille @{kortti:pisteet}.");
check(!processDropProblem(frameTest,frameChild,proseTarget)&&!processDropProblem(frameTest,frameChild,frameRoot),
  "a frame or a text card with reusable prose accepts a block without removing its contents");
check(Boolean(processDropProblem(frameTest,frameChild,frameFormula))&&
  Boolean(processDropProblem(frameTest,frameRoot,proseTarget)),"formula targets and nesting a frame are blocked");
frameTest.data={...framed,nodes:[processPatch(frameRoot,"mode","read"),frameChild,frameFormula]};
check(!processUse(frameTest,frameChild)&&!processCanSetMode(frameTest,frameChild)&&processMode(frameChild)==="edit",
  "read-only frame blocks child writes without modifying the child's stored mode");
state=beforeFrameTest;
// 1.24: slot-free calendar placement and occurrence-level hierarchy use the same task registry.
const beforeEvents=state, beforeActor=actor;
state=makeState();actor="owner";
const eventDay="2026-12-11", laterEventDay=dayPlus(eventDay,1);
const sali=createLightTask("Sali",eventDay), penkki=createLightTask("Penkki",eventDay), mave=createLightTask("Mave",eventDay);
const penkkiRule=find(state.rules,penkki.ruleId), penkki2=createOccurrence(state,penkkiRule,laterEventDay,true);
const frameSlot=makeSession(actor,{id:"event-frame",day:eventDay,start:540,duration:180,locked:true});
state.sessions.push(frameSlot);
placeCalendarTask(sali,{day:eventDay,start:540,end:600});
check(state.sessions.length===1&&!sali.sessionId&&taskBookingDay(state,sali)===eventDay&&
  eq(taskCalendarRange(state,sali),{day:eventDay,start:540,end:600}),"independent task event can overlap a locked frame without adding or linking a slot");
attachTaskChild(sali,penkki);
attachTaskChild(sali,mave);
placeCalendarTask(penkki2,{day:laterEventDay,start:600,end:630});
check(state.tasks.length===4&&penkki.parentTaskId===sali.id&&!taskCalendarRange(state,penkki)&&
  taskBookingDay(state,penkki)===eventDay&&taskCalendarRange(state,penkki2).day===laterEventDay,"same task rule has separate nested and standalone occurrences");
check(visibleTask(state,penkki)&&!inboxReady(state,penkki,eventDay)&&visibleTask(state,penkki2),"nested tasks stay ordinary list records, not independent Inbox or calendar duplicates");
let rejected=false;
try{attachTaskChild(sali,sali);}catch{rejected=true;}
check(rejected&&!sali.parentTaskId,"self-parenting is rejected without mutating the parent");
rejected=false;try{attachTaskChild(penkki,mave);}catch{rejected=true;}
check(rejected&&mave.parentTaskId===sali.id,"one-level hierarchy prevents nesting and cycles");
rejected=false;try{toggleDone(sali.id);}catch{rejected=true;}
check(rejected&&!sali.done&&!penkki.done,"parent cannot complete before its ordinary child tasks");
penkki.done=true;
check(!penkki2.done&&taskChildren(state,sali).filter(t=>t.done).length===1,"occurrence completion never affects another repeat");
const newFormat=normalizeState(structuredClone(state));
check(find(newFormat.tasks,penkki.id).done&&find(newFormat.tasks,penkki.id).parentTaskId===sali.id&&find(newFormat.tasks,penkki2.id).calendarDay===laterEventDay,
  "calendar and child links round-trip without changing v1 IDs");
const rejectedImport=(mutate)=>{
  const raw=structuredClone(state);
  mutate(raw);
  try{normalizeState(raw);return false;}catch{return true;}
};
check(rejectedImport(raw=>{find(raw.tasks,penkki.id).parentTaskId="missing";})&&
  rejectedImport(raw=>{find(raw.tasks,sali.id).parentTaskId=penkki.id;})&&
  rejectedImport(raw=>{find(raw.tasks,sali.id).done=true;})&&
  rejectedImport(raw=>{find(raw.tasks,penkki.id).calendarDay=eventDay;find(raw.tasks,penkki.id).calendarStart=500;}),
  "imports reject dangling, cyclic, completed-parent/open-child and double placement records");
check(rejectedImport(raw=>{find(raw.rules,mave.ruleId).needs=[sali.ruleId];}),"dependency on own parent cannot deadlock completion");
check([...deskProjection(newFormat).values()].some(text=>text.includes('"parentTaskId": "'+sali.id+'"'))&&
  [...deskProjection(newFormat).values()].some(text=>text.includes('"calendarDay": "'+laterEventDay+'"')),"Holvi projection retains absolute event time and occurrence relation");
transferTask(sali,frameSlot,false,{start:0,end:60});
placeCalendarTask(sali,{day:eventDay,start:570,end:630});
check(sali.sessionId===frameSlot.id&&sali.slotStart===30&&sali.slotEnd===90&&!sali.calendarDay,"moving a previously linked timed task inside the same locked frame keeps its link");
placeCalendarTask(sali,{day:eventDay,start:810,end:870});
check(!sali.sessionId&&sali.slotStart===undefined&&sali.calendarStart===810&&penkki.parentTaskId===sali.id,"moving outside detaches only the slot, not the child tasks");
placeCalendarTask(mave,{day:eventDay,start:900,end:930});
check(!mave.parentTaskId&&mave.calendarDay===eventDay&&state.tasks.length===4,"scheduling a child as independent event moves its same occurrence, not a duplicate");
const syncParentBase=normalizeState(structuredClone(state)), syncParentLocal=structuredClone(syncParentBase), syncParentRemote=structuredClone(syncParentBase);
find(syncParentLocal.tasks,mave.id).notes="Testimuistiinpano";
find(syncParentRemote.tasks,penkki2.id).calendarStart=605;
const newMerge=holviMerge(syncParentBase,syncParentLocal,syncParentRemote);
check(newMerge&&find(newMerge.tasks,mave.id).notes==="Testimuistiinpano"&&find(newMerge.tasks,penkki2.id).calendarStart===605&&find(newMerge.tasks,penkki.id).parentTaskId===sali.id,
  "Holvi merge preserves unrelated updates without dropping calendar hierarchy");
state=beforeEvents;actor=beforeActor;
print("Checks passed: "+passed);
