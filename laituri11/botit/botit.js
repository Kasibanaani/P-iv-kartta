/* Lautturi · kolmen ohikulkijan paikallinen koe. Pelikello on ainoa ajastin. */
(function(root){
'use strict';
const {hypot,atan2,min,max,PI}=Math;
const cities={
 hki:[367.35,205.6,'Elli','Manu','Siru','Lyhtyilta'],
 tre:[237.5,288.5,'Aino','Jalo','Taimi','Pihakonsertti'],
 jyv:[376,319,'Isla','Leevi','Vieno','Varjoteatteri']
};
// Sama tuttu työ, asu, nimi ja reitti säilyvät, vaikka tarinasta paljastuu myöhemmin lisää.
const jobs=[
 {id:'tori',color:'#eca55c',from:[-3.8,-1.2],to:[4.8,-1.7],start:.23,speed:.93,rest:4,open:5,load:3,
  task:'Vien laatikoita torille.',help:'Auta laskemaan laatikot',doing:'Lasketaan yhdessä. Pysy hetki tässä.',done:'Laatikot on nyt laskettu.'},
 {id:'kahvi',color:'#63c6cc',from:[4.6,-2.7],to:[-3.8,-2.5],start:.32,speed:1.18,rest:3,open:8,load:0,
  task:'Keitän kahvit talkoisiin.',help:'Auta laskemaan kupit',doing:'Lasketaan kupit. Jää hetkeksi tähän.',done:'Kuppeja riittää kaikille.'},
 {id:'kuoro',color:'#cd9eea',from:[-3.6,-3.7],to:[3.9,-3.75],start:.09,speed:.71,rest:6,open:2,load:1,
  task:'Harjoittelen uutta laulua.',help:'Kuuntele harjoitus',doing:'Kuunteletko hetken? Jää tähän.',done:'Kiitos. Sain sävelestä kiinni.'}
];
const faces={neutral:'Neutraali',fear:'Pelokas',angry:'Haastava',happy:'Iloinen',sad:'Surullinen'};
const lines={
 listen:'Jää hetkeksi seuraksi.',space:'Anna vähän tilaa, jooko?',stayed:'Kiitos, nyt jaksan taas.',
 moved:'Kiitos kun annoit tilaa.',later:'Jatkan sitten itse.',recall:'Muistan, kun jäit seuraksi.',
 quiet:'Hei taas. Nyt voin kuunnella.',invite:'Tuletko kahville?',friend:'Hei taas! Kahvia?',
 wary:'Puhun mieluummin, kun kätesi ovat tyhjät.',firm:'Laske ensin väline pois.',stop:'En halua jutella nyt.',
 alone:'Tarvitsen hetken rauhaa.',pair:'Sopii. Pidetään yhteinen tauko. Jää tähän.',
 rested:'Kiitos tauosta. Nyt voidaan jatkaa.',refuse:'En tunne sinua vielä tarpeeksi.',
 checking:'Lupasin vielä tarkistaa ajan. Minun pitää ehtiä vuoroon.',
 posted:'Lupasin pitää ilmoituksen tallessa seuraavaa vuoroa varten.',
 leave:'Jätät hänet rauhaan.',thanks:'Kiitos vielä avusta.',ready:'Taas yhdessä töissä!'
};
const hz=30,replyTime=2.4*hz,player=3,dist=(a,b)=>hypot(b.x-a.x,b.z-a.z),face=(a,b)=>atan2(b.z-a.z,b.x-a.x);
const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const within=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
const roles=['notice','rumour','ordinary'],seenKey=['space','listen','help','team','company','declined'];
function create(S,cityId,saved,options={}){
 if(!Object.hasOwn(cities,cityId)||S.drill)return null;
 const [x,z,n0,n1,n2,event]=cities[cityId],names=[n0,n1,n2],W=S.W;
 const fresh=cityId==='tre',early=cityId==='jyv';
 const routes=jobs.map(({from:[u,v],to:[p,q]})=>({x:x+u,z:z+v,dx:p-u,dz:q-v,len:hypot(p-u,q-v)}));
 const point=(i,t)=>{const r=routes[i];return {x:r.x+t*r.dx,z:r.z+t*r.dz}};
 const free=p=>W.free(p.x,p.z,.36),sees=(a,b,d)=>dist(a,b)<=d&&W.sight(a,b);
 const street=()=>!S.P.dead&&!S.trip?.local?.();
 const walking=()=>street()&&!S.trip?.cycling?.()&&!S.car?.riding?.();
 const sources={
   notice:'Näyttää sinulle ilmoitusta. ”'+event+' on siirretty kello 19:ään.”',
   rumour:'”Kuulin aamulla, että '+event+' alkaa kuudelta. En ole tarkistanut.”'
 };
 const text=(key,i)=>sources[key]||lines[key]||jobs[i][key]||'';
 const actors=jobs.map((job,i)=>({
   id:cityId+'-'+job.id,t:early&&i===2 ? .49 : job.start,dir:1,a:atan2(routes[i].dz,routes[i].dx),
   load:fresh&&i===0?1:job.load,trust:Array(4).fill(job.open),cool:[0,0,0,0],met:0,
   stop:0,reply:-1,request:'',requested:'',words:'',ttl:0,toPlayer:false,mv:0,ph:0,
   role:'',mood:'neutral',moodTicks:0,uneasy:0,notes:{}
 }));
 // V1 käytti reittijärjestystä. V2 etsii vakaan tunnuksen perusteella.
 // Viallinen yksityiskohta ei tyhjennä edes saman ihmisen ehjiä muistoja.
 const old=saved?.city===cityId&&[1,2].includes(saved.v)&&Array.isArray(saved.actors)?saved:null;
 const bounded=(n,max,def=0)=>int(n,0,max)?n:def;
 let part=within(old?.part,0,1)?old.part:0,phase=bounded(old?.phase,5),ticks=bounded(old?.ticks,1e12),armed=false;
 const seed=int(old?.seed,0,0xffffffff)?old.seed:int(options?.seed,0,0xffffffff)?options.seed:
   old?Math.floor(1e6*part+phase+cityId.charCodeAt(0)):Math.floor(Math.random()*4294967296);
 const remaining=roles.slice();
 const rows=old?.actors.slice(0,16)||[];
 actors.forEach((a,i)=>{
   const b=rows.find(r=>r?.id===a.id)??(old?.v===1&&!rows[i]?.id?rows[i]:null);
   if(!b||typeof b!=='object')return;
   if(within(b.t,0,1)&&free(point(i,b.t)))a.t=b.t;
   if(b.dir===-1)a.dir=-1;
   for(const [k,lo,hi] of [['a',-PI,PI],['mv',0,2],['ph',0,2*PI]])if(within(b[k],lo,hi))a[k]=b[k];
   for(const [k,hi] of [['load',4],['met',15],['stop',8*hz],['ttl',6*hz],['moodTicks',6*hz],['uneasy',5*hz]])a[k]=bounded(b[k],hi,a[k]);
   for(let j=0;j<4;j++){
     if(int(b.trust?.[j],1,10))a.trust[j]=b.trust[j];
     a.cool[j]=bounded(b.cool?.[j],30*hz)
   }
   if(['space','listen','team','help'].includes(b.requested))a.requested=b.requested;
   if(a.stop&&['space','listen','team','help'].includes(b.request))a.request=b.request;
   else if(a.stop>replyTime&&int(b.reply,0,2)&&b.reply!==i)a.reply=b.reply;
   if(typeof b.mood==='string'&&Object.hasOwn(faces,b.mood))a.mood=b.mood;
   if(old.v===2&&remaining.includes(b.role)){
     a.role=b.role;remaining.splice(remaining.indexOf(b.role),1)
   }
   for(const k of [...seenKey,'notice','rumour']){
     const at=b.notes?.[k];
     if((seenKey.includes(k)||a.role===k)&&int(at,0,ticks))a.notes[k]=at
   }
   // Repliikit muodostetaan omasta sanastosta. V1:n oma-aloitteista puhetta ei näytetä.
   if(a.ttl&&b.toPlayer===true&&typeof b.words==='string'&&(Object.hasOwn(lines,b.words)||
     ['doing','task','done'].includes(b.words)||Object.hasOwn(a.notes,b.words)&&a.role===b.words)){
     a.words=b.words;a.toPlayer=true
   }else{a.ttl=0;a.words=''}
 });
 const people=actors.map((b,i)=>({id:b.id,name:names[i],color:jobs[i].color,
   ...point(i,b.t),a:b.a,line:'',mv:0,ph:0,face:'neutral',faceLabel:faces.neutral}));
 // Arvonta tehdään vain hyväksytyn kohtaamisen yhteydessä, ilman takaisinpanoa.
 // Oma siemen ei käytä piirron tai muiden pelitapahtumien satunnaissarjaa.
 function promote(b){
   if(b.role)return;
   const turn=roles.length-remaining.length;
   const pick=Math.floor(seed/[1,3,6][turn])%remaining.length;
   b.role=remaining.splice(pick,1)[0]
 }
 function note(b,k){if(!Object.hasOwn(b.notes,k))b.notes[k]=ticks}
 function journal(){
   const result=[];
   actors.forEach((b,i)=>{
     const name=names[i];
     const actions={space:'Annoin tilaa. Hän kiitti.',listen:'Jäin hetkeksi seuraksi.',help:jobs[i].done,
       team:'Pidimme yhdessä tauon.',company:'Kaksi kulkijaa pysähtyi yhdessä tauolle.',
       declined:'Kaksi kulkijaa pysähtyi. Toinen vaikutti alakuloiselta. Syytä en tiedä.'};
     for(const [k,at] of Object.entries(b.notes)){
       const heard=k==='rumour',unknown=k==='declined';
       result.push({id:b.id+':'+k,personId:b.id,name,time:at/hz,kind:heard?'said':unknown?'uncertain':'seen',
         source:heard?name+' · kuulopuhe':k==='notice'?'Näin ilmoituksen · '+name:'Oma havainto · '+name,
         text:k==='notice'?event+' on siirretty kello 19:ään.':heard?sources.rumour:actions[k],
         uncertain:heard||unknown,certainty:heard?'reported':unknown?'uncertain':'direct'})
     }
   });
   return result.sort((a,b)=>b.time-a.time)
 }
 function mood(b,key,seconds=3){b.mood=key;b.moodTicks=seconds*hz}
 const comfortable=(i,j)=>actors[i].trust[j]+jobs[i].open-actors[i].load;
 // Pelihahmo tietää oman aiemman kokemuksensa. Kuulopuheen varassa oleva
 // haluaa vielä tarkistaa ajan, joten häntä on vaikeampi saada tauolle.
 const hurry=b=>b.role==='rumour'&&b.notes.team===undefined?2:0;
 function remember(b,j,change){
   b.met|=1<<j;b.trust[j]=max(1,min(10,b.trust[j]+change))
 }
 function speak(b,key,seconds=3){
   b.words=key;b.ttl=b.stop=seconds*hz;b.toPlayer=true;b.cool[player]=16*hz
 }
 function observes(p){return walking()&&sees(p,S.P,4.5)}
 // Näkyvä vaikutelma riippuu tilanteesta ja omasta kokemuksesta.
 // Piirto ei saa tietolähteen roolia, luottamuslukua tai ryhmäleimaa.
 function expression(i,p){
   const b=actors[i];
   if(armed&&observes(p)){
     if(comfortable(i,player)>=14&&b.notes.team!==undefined)return 'neutral';
     return jobs[i].open>=7?'angry':'fear'
   }
   if(b.moodTicks)return b.mood;
   if(b.uneasy)return 'sad';
   return 'neutral'
 }
 function refresh(){
   actors.forEach((b,i)=>{
     const p=people[i];p.a=b.a;p.mv=b.stop?0:b.mv;p.ph=b.ph;
     p.face=expression(i,p);p.faceLabel=faces[p.face];p.symbol='';S.voima?.decorate(p);
     p.line=b.toPlayer&&b.ttl&&street()&&sees(S.P,p,6)?text(b.words,i):''
   })
 }
 function setArmed(value){armed=value===true;refresh()}
 function near(){
   if(!walking())return null;
   let found=null,d=2.55;
   for(const p of people)if(sees(S.P,p,d)){d=dist(S.P,p);found=p}
   return found
 }
 // Kulkijat tekevät päätöksensä myös ilman pelaajaa. Ehdotukseen vastataan
 // vasta hetken päästä, jos kumpikin on yhä paikalla ja näkee toisen.
 function meet(i,j){
   const a=actors[i],b=actors[j];
   a.a=face(people[i],people[j]);b.a=face(people[j],people[i]);
   a.stop=b.stop=4*hz;a.cool[j]=b.cool[i]=22*hz;b.reply=i
 }
 function answer(j){
   const b=actors[j],i=b.reply,a=actors[i];b.reply=-1;
   if(!sees(people[j],people[i],2.1)||a.request||!a.stop)return;
   const warm=comfortable(j,i)-(b.uneasy?3:0)-hurry(b),accepted=warm>=6||b.load>=3&&warm>=4;
   if(accepted){
     remember(a,j,a.load>=3?2:1);remember(b,i,1);
     a.load=max(0,a.load-2);b.load=max(0,b.load-1);
     mood(a,'happy',2);mood(b,'happy',2)
   }else{
     remember(a,j,a.load>=3?-1:0);remember(b,i,1);
     a.stop=hz;b.stop=2*hz;mood(a,'sad',2);mood(b,'neutral',2)
   }
   if(street()&&sees(S.P,people[i],6)&&sees(S.P,people[j],6))note(a,accepted?'company':'declined')
 }
 function restricted(p){
   if(!S.voima)return false;
   const o=S.voima.detail(p);return o.locked||o.retreat
 }
 function interrupt(p){
   const i=people.indexOf(p),b=actors[i];
   for(const a of actors)if(a.reply===i)a.reply=-1;
   b.request='';b.stop=b.ttl=0;b.toPlayer=false;b.words='';b.reply=-1
 }
 function trust(p){return actors[people.indexOf(p)].trust[player]/10}
 function support(p){
   const b=actors[people.indexOf(p)];
   remember(b,player,2);mood(b,'happy')
 }
 function decide(){
   for(let i=0;i<actors.length;i++){
     const a=actors[i],p=people[i];if(a.stop||restricted(p))continue;
     let target=-1,best=4;
     for(let j=0;j<actors.length;j++){
       if(j===i||actors[j].stop||restricted(people[j])||a.cool[j]||!sees(p,people[j],1.95))continue;
       const score=comfortable(i,j)+(a.load>=3?4:0)-(a.uneasy?3:0)-dist(p,people[j]);
       if(score>best){best=score;target=j}
     }
     if(target>=0)meet(i,target);
     else if(!a.cool[player]&&observes(p)&&dist(p,S.P)<1.65){
       if(!armed&&a.trust[player]>=6&&a.met&(1<<player))mood(a,'happy',2);
       a.cool[player]=30*hz
     }
   }
 }
 function choices(){
   const p=near();if(!p)return [];
   const i=people.indexOf(p),a=actors[i];
   const out=[{id:'talk',label:'Juttele'},{id:'space',label:'Anna tilaa'}];
   if(!armed&&!a.request){
     if(a.notes.help===undefined)out.push({id:'help',label:jobs[i].help});
     if(a.notes.team===undefined)out.push({id:'team',label:'Pyydä yhteistä taukoa'})
   }
   out.push({id:'leave',label:'Jätä rauhaan'});return out
 }
 function act(id,personId){
   const p=near();
   if(!p||personId!==undefined&&personId!==p.id||!choices().some(o=>o.id===id))return '';
   const i=people.indexOf(p),b=actors[i];
   if(id==='leave'){
     if(b.toPlayer){b.request='';b.ttl=0;b.stop=0;b.toPlayer=false;b.words=''}
     refresh();return lines.leave
   }
   if(id==='talk'&&b.toPlayer&&b.ttl&&armed===['firm','wary','stop'].includes(b.words))return text(b.words,i);
   // Uusi puhuteltava keskeyttää vanhan tarjouksen. Menneitä tapahtumia ei peruta.
   for(const q of actors)if(q.reply===i)q.reply=-1;
   b.reply=-1;b.a=face(p,S.P);b.request='';
   const comfort=comfortable(i,player)-(b.uneasy?2:0);
   if(id==='space'||!armed&&comfort<5&&b.notes.space===undefined&&b.requested!=='space'){
     b.request='space';speak(b,'space',6)
   }else if(armed){
     b.uneasy=4*hz;
     speak(b,jobs[i].open>=7?'firm':jobs[i].open<=2?'stop':'wary')
   }else if(id==='team'&&(b.trust[player]<6+hurry(b)||!(b.met&(1<<player)))){
     speak(b,hurry(b)?'checking':'refuse');mood(b,'neutral')
   }else if(id==='help'||id==='team'){
     b.request=id;speak(b,id==='help'?'doing':'pair')
   }else{
     promote(b);
     if(b.role!=='ordinary'&&b.notes[b.role]===undefined){
       // Kulkija näyttää itse lukemansa lapun tai kertoo vain kuulemansa.
       note(b,b.role);remember(b,player,0);speak(b,b.role,5)
     }else if(b.requested==='space')speak(b,'quiet');
     else if(b.requested==='listen')speak(b,'recall');
     else if(b.requested==='team')speak(b,'ready');
     else if(b.requested==='help')speak(b,'thanks');
     else if(b.role==='notice')speak(b,'posted');
     else if(b.role==='rumour')speak(b,'checking');
     else if(b.load>=2){b.request='listen';speak(b,'listen')}
     else{
       const met=b.met&(1<<player);
       speak(b,comfort>=12?(met?'friend':'invite'):'task');remember(b,player,met?0:1)
     }
   }
   refresh();return p.line
 }
 const talk=()=>act('talk');
 function respond(b,p){
   const key=b.request,giving=key==='space',d=dist(S.P,p),visible=walking()&&sees(p,S.P,5);
   if(visible)b.a=face(p,S.P);
   if(!visible||!giving&&(d>2.65||armed)||giving&&!b.stop&&d<3){
     b.request='';speak(b,'later',2);mood(b,'sad',2);return
   }
   if(giving?d<3:b.stop>0)return;
   const repeated=b.requested===key;
   b.request='';b.requested=key;
   if(b.notes[key]===undefined){
     const gain=key==='help'?3:2;
     // Vanha V1 muistaa jo pyynnön, vaikka erillistä päiväkirjaa ei ollut.
     remember(b,player,repeated?0:gain);note(b,key);if(!armed)promote(b)
   }
   b.load=max(0,b.load-2);b.uneasy=0;mood(b,'happy');
   speak(b,{space:'moved',listen:'stayed',help:'done',team:'rested'}[key],2)
 }
 function tick(){
   ticks++;
   actors.forEach((b,i)=>{
     const p=people[i],r=routes[i],job=jobs[i];b.mv=0;
     for(let j=0;j<4;j++)if(b.cool[j])b.cool[j]--;
     if(b.ttl>0){b.ttl--;if(!b.ttl){b.toPlayer=false;b.words=''}}
     if(b.moodTicks)b.moodTicks--;
     const info=S.voima?.detail(p);
     if(info?.locked||info?.retreat){
       interrupt(p);
       if(info.locked){
         if(info.mode==='conflict'&&sees(p,S.P,3.8))b.a=face(p,S.P);
         return
       }
       // Sama kulkukelpoinen työreitti, suunta poispäin viimeksi koetusta vaarasta.
       if(info.escape)b.dir=((p.x-info.escape.x)*r.dx+(p.z-info.escape.z)*r.dz)>=0?1:-1;
       if(b.t===0&&b.dir===-1||b.t===1&&b.dir===1)return
     }
     if(armed&&observes(p))b.uneasy=4*hz;
     else if(b.uneasy)b.uneasy--;
     if(b.stop){
       b.stop--;
       if(b.request)respond(b,p);
       else if(b.reply>=0&&b.stop===replyTime)answer(i);
       return
     }
     const speed=(info?.retreat?2.16:job.speed*(1-b.load*.055))*(info?.factor??1),t=max(0,min(1,b.t+b.dir*speed/(hz*r.len))),next=point(i,t);
     if(!free(next)||dist(next,S.P)<.65&&dist(next,S.P)<dist(p,S.P)&&W.sight(p,S.P)){
       b.dir*=-1;b.stop=hz;return
     }
     b.a=atan2(b.dir*r.dz,b.dir*r.dx);b.t=t;p.x=next.x;p.z=next.z;b.mv=speed;b.ph=(b.ph+speed*5/hz)%(2*PI);
     if(t===0||t===1){b.dir*=-1;b.stop=job.rest*hz;b.load=min(4,b.load+1)}
   });
   phase=(phase+1)%6;if(!phase)decide()
 }
 function step(dt,context){
   if(context&&['none','bat','sling','knife'].includes(context.gear))armed=context.gear!=='none';
   if(Number.isFinite(dt)&&dt>0&&street()){
     part+=min(1,dt)*hz;
     while(part>=1-1e-9){part=max(0,part-1);tick()}
   }
   refresh()
 }
 function save(){
   return {v:2,city:cityId,seed,ticks,phase,part,
     actors:actors.map(b=>({...b,cool:b.cool.slice(),trust:b.trust.slice(),notes:{...b.notes}}))}
 }
 refresh();return {step,list:()=>people,near,talk,save,setArmed,choices,act,journal,trust,support,interrupt}
}
const api={create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.LautturiBotit=api
})(globalThis);
