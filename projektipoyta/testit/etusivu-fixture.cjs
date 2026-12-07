function etusivuFixture(now=new Date()){
  const day=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Helsinki",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
  const next=new Date(day+"T12:00:00Z");
  next.setUTCDate(next.getUTCDate()+7);
  const later=next.toISOString().slice(0,10);
  const occurrence=release=>({id:"viikko@"+release,ruleId:"viikko",projectId:"esite",release,done:false,sessionId:""});
  const survey={id:"ktyo",revision:1,title:"Kierrosmittari",intro:"",questions:[{id:"luku",title:"Pisteet",type:"number",required:true}],
    results:[{id:"pisteet",title:"Pisteet yhteensä",formula:"=luku",include:true,variable:"Pisteet"}]};
  const card=(id,title,x,y,kind,settings={},body="")=>({id,type:"text",x,y,width:290,height:193,text:"# "+title+"\n\n"+body,
    projektipoyta:{version:1,kind,...settings}});
  const process=(id,name,projectId,nodes)=>({id,name,projectId,canvasPath:"data/projektipoyta/prosessit/"+id+".canvas",canvas:{nodes,edges:[]}});
  const meter=card("mittari","Mittari",0,448,"survey",{surveyId:survey.id,surveyScope:"process",mode:"use"});
  const project=(id,name)=>({id,name,description:"Keinotekoinen projekti "+name,owner:"owner",color:"sky"});
  const response=(id,at,projectId,processId,value)=>({id,at:day+"T"+at,savedAt:day+"T"+at+":00Z",projectId,...(processId?{processId}:{}),
    surveyId:survey.id,surveyTitle:survey.title,revision:1,taskId:"",subId:"",sessionId:"",author:"owner",answers:[],
    results:[{id:"pisteet",title:"Pisteet yhteensä",value}]});
  return {version:1,accent:"coral",people:[{id:"owner",name:"Testikäyttäjä",handle:"testi",permission:"admin"}],
    projects:[project("esite","Esitteen julkaisu"),project("muu","Toinen projekti")],
    templates:[{id:"tarkistus",title:"Tarkista esite",description:"Viikon tarkistus"}],
    rules:[{id:"viikko",templateId:"tarkistus",projectId:"esite",assignee:"owner",start:day,
      unit:"week",interval:1,enabled:true,extras:[],editors:[],needs:[]}],
    tasks:[occurrence(day),occurrence(later)],sessions:[],notes:[],surveys:[survey],
    responses:[response("alfa-vanha","01:00","esite","alfa",4),response("beta-vanha","02:00","esite","beta",40),
      response("gamma-vanha","03:00","muu","gamma",80),response("vain-projekti","04:00","esite","",100)],
    processes:[
      process("alfa","Esitteen kanvas","esite",[
        card("paivan-tehtavat","Päivän tehtävät",0,0,"tasks",{taskProjectId:"esite",taskPersonId:"owner",mode:"use"}),
        card("edistyminen","Edistyminen",320,0,"progress",{dataSources:["=[[paivan-tehtavat]].edistyminen"]}),
        card("ohje","Laskuesimerkit",0,220,"text",{},"3 + 7\n2026-12-07\nNormaalia tekstiä 3 + 7.\n((Tavoite: =3 * 8))"),
        card("lista","Luvut",320,220,"numbers",{numbers:["3","5","7","9"]}),
        meter,
        card("kuvaaja","Kierrokset",320,448,"series",{dataSources:["=[[mittari]].pisteet"]}),
        card("kooste","Keskiarvo",640,448,"value",{dataSources:['=KESKIARVO([[mittari]]."historia:pisteet")']}),
        card("projekti-a","Mitä teemme",640,0,"project",{workspaceProjectId:"esite"}),
        card("projekti-b","Toinen kohde",640,220,"project",{workspaceProjectId:"muu"})
      ]),
      process("beta","Vaihtoehtoinen kanvas","esite",[meter,card("kuvaaja","Muutos",320,448,"series",{dataSources:["=[[mittari]].pisteet"]})]),
      process("gamma","Toisen projektin kanvas","muu",[meter,card("kuvaaja","Muutos",320,448,"series",{dataSources:["=[[mittari]].pisteet"]})])
    ]};
}
module.exports={etusivuFixture};
