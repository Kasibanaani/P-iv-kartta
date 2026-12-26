/* Lautturi · kolmen ohikulkijan kokeilu vapaissa kaupungeissa.
   Oman pelikellon pysäyttäminen riittää. Ei ajastimia, DOMia tai taistelutilaa. */
(function(root){
'use strict';
const {hypot,atan2,min,max,PI}=Math;
const cities={
 hki:[367.35,205.6,'Elli','Manu','Siru'],
 tre:[237.5,288.5,'Aino','Jalo','Taimi'],
 jyv:[376,319,'Isla','Leevi','Vieno']
};
// Kaksi työpistettä per ihminen. Reitit ovat lähtöaukiolla, myös vanhaan tallenteeseen palattaessa.
const jobs=[
 {id:'tori',color:'#eca55c',from:[-3.8,-1.2],to:[4.8,-1.7],start:.23,speed:.93,rest:4,open:5,load:3,
  task:'Vien laatikoita torille.',busy:'Vielä yksi laatikko.'},
 {id:'kahvi',color:'#63c6cc',from:[4.6,-2.7],to:[-3.8,-2.5],start:.32,speed:1.18,rest:3,open:8,load:0,
  task:'Keitän kahvit talkoisiin.',busy:'Kahvi on kohta valmista.'},
 {id:'kuoro',color:'#cd9eea',from:[-3.6,-3.7],to:[3.9,-3.75],start:.09,speed:.71,rest:6,open:2,load:1,
  task:'Harjoittelen uutta laulua.',busy:'Miten se sävel menikään?'}
];
const lines={
 hi:'Hei!',back:'Ai sinä! Kiva nähdä.',listen:'Jää hetkeksi seuraksi.',space:'Anna vähän tilaa, jooko?',
 stayed:'Kiitos, nyt jaksan taas.',moved:'Kiitos kun annoit tilaa.',later:'Palaan tähän myöhemmin.',
 recall:'Sinä jäit silloin seuraksi.',quiet:'Hei taas. Kuunteletko?',invite:'Tuletko kahville?',friend:'Hei taas! Kahvia?',
 tired:'Pidetäänkö pieni tauko?',yes:'Sopii. Jään tähän.',no:'En ehdi nyt.',peace:'Haluan olla hetken yksin.',
 again:'Joko pidetään tauko?',join:'Joo, kiva nähdä taas.',rest:'Hyvä idea. Hengähdetään.',
 offer:'Kaipaatko seuraa?',ok:'Kiitos, mielelläni.'
};
const hz=30,replyTime=2.4*hz,player=3,dist=(a,b)=>hypot(b.x-a.x,b.z-a.z),face=(a,b)=>atan2(b.z-a.z,b.x-a.x);
const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const within=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
function create(S,cityId,saved){
 if(!Object.hasOwn(cities,cityId)||S.drill)return null;
 const [x,z,...names]=cities[cityId],W=S.W;
 // Tampereella talkoolainen on jo levännyt. Jyväskylässä laulaja ehtii lähemmäs ensin.
 const fresh=cityId==='tre',early=cityId==='jyv';
 const routes=jobs.map(({from:[u,v],to:[p,q]})=>({x:x+u,z:z+v,dx:p-u,dz:q-v,len:hypot(p-u,q-v)}));
 const point=(i,t)=>{const r=routes[i];return {x:r.x+t*r.dx,z:r.z+t*r.dz}};
 const free=p=>W.free(p.x,p.z,.36);
 const sees=(a,b,d)=>dist(a,b)<=d&&W.sight(a,b);
 const street=()=>!S.P.dead&&!S.trip?.local?.();
 const initial=()=>jobs.map((job,i)=>({
   t:early&&i===2 ? .49 : job.start,dir:1,a:atan2(routes[i].dz,routes[i].dx),load:fresh&&i===0?1:job.load,
   trust:Array(4).fill(job.open),cool:[0,0,0,0],met:0,
   stop:0,reply:-1,request:'',requested:'',words:'',ttl:0,toPlayer:false,mv:0,ph:0
 }));
 // Tallenna reittiosuus, älä hyväksy tuodusta tiedostosta koordinaatteja tai vapaata repliikkiä.
 function valid(b,i){
   return b&&within(b.t,0,1)&&free(point(i,b.t))&&[1,-1].includes(b.dir)&&within(b.a,-PI,PI)&&
    typeof b.toPlayer==='boolean'&&within(b.mv,0,2)&&within(b.ph,0,2*PI)&&
    int(b.load,0,4)&&int(b.met,0,15)&&int(b.stop,0,8*hz)&&int(b.reply,-1,2)&&b.reply!==i&&
    int(b.ttl,0,6*hz)&&['','space','listen'].includes(b.request)&&['','space','listen'].includes(b.requested)&&typeof b.words==='string'&&
    (b.words===''||b.words==='task'||b.words==='busy'||Object.hasOwn(lines,b.words))&&
    Array.isArray(b.trust)&&b.trust.length===4&&b.trust.every(n=>int(n,1,10))&&
    Array.isArray(b.cool)&&b.cool.length===4&&b.cool.every(n=>int(n,0,30*hz))
 }
 const restore=saved?.v===1&&saved.city===cityId&&within(saved.part,0,1)&&int(saved.phase,0,5)&&
   Array.isArray(saved.actors)&&saved.actors.length===3&&saved.actors.every(valid);
 const actors=initial();
 if(restore)actors.forEach((b,i)=>{
   const old=saved.actors[i];
   for(const key of Object.keys(b))b[key]=Array.isArray(old[key])?old[key].slice():old[key]
 });
 let part=restore?saved.part:0,phase=restore?saved.phase:0;
 const people=actors.map((b,i)=>({id:cityId+'-'+jobs[i].id,name:names[i],color:jobs[i].color,
   ...point(i,b.t),a:b.a,line:'',mv:0,ph:0}));
 function speak(b,key,seconds=3,toPlayer=false){b.words=key;b.ttl=seconds*hz;b.toPlayer=toPlayer}
 function refresh(){
   actors.forEach((b,i)=>{
     const p=people[i];p.a=b.a;p.mv=b.stop?0:b.mv;p.ph=b.ph;
     p.line=b.ttl&&street()&&sees(S.P,p,9)?(lines[b.words]||jobs[i][b.words]||''):''
   })
 }
 const comfortable=(i,j)=>actors[i].trust[j]+jobs[i].open-actors[i].load;
 function remember(b,j,change){
   b.met|=1<<j;b.trust[j]=max(1,min(10,b.trust[j]+change))
 }
 // Kumpikin tuntee vain oman suhteensa. Vastaus edellyttää edelleen näköyhteyttä.
 function meet(i,j){
   const a=actors[i],b=actors[j];
   a.a=face(people[i],people[j]);b.a=face(people[j],people[i]);
   a.stop=b.stop=4*hz;a.cool[j]=b.cool[i]=22*hz;
   speak(a,a.load>=3?'tired':a.met&(1<<j)?'again':'offer',1.6);
   b.reply=i
 }
 function answer(j){
   const b=actors[j],i=b.reply,a=actors[i];b.reply=-1;
   if(!sees(people[j],people[i],2.1)||a.request||!a.stop)return;
   const warm=comfortable(j,i),again=b.met&(1<<i);
   if(warm>=6||b.load>=3&&warm>=4){
     speak(b,again?'join':a.load>=3?'yes':b.load>=3?'rest':'ok',2.4);
     remember(a,j,a.load>=3?2:1);remember(b,i,1);
     a.load=max(0,a.load-2);b.load=max(0,b.load-1)
   }else{
     speak(b,warm<4?'peace':'no',2.4);
     // Toisen rajan kunnioittaminen voi tehdä seuraavasta kohtaamisesta helpomman.
     remember(a,j,a.load>=3?-1:0);remember(b,i,1);a.stop=hz;b.stop=2*hz
   }
 }
 function decide(){
   for(let i=0;i<actors.length;i++){
     const a=actors[i],p=people[i];if(a.stop)continue;
     let target=-1,best=0;
     for(let j=0;j<actors.length;j++){
       if(j===i||actors[j].stop||a.cool[j]||!sees(p,people[j],1.95))continue;
       const score=comfortable(i,j)+(a.load>=3?4:0)-dist(p,people[j]);
       if(score>best&&score>4){best=score;target=j}
     }
     if(target>=0)meet(i,target);
     else if(!a.cool[player]&&!a.ttl&&street()&&sees(p,S.P,1.65)){
       if(comfortable(i,player)>5)speak(a,a.met&(1<<player)?'back':'hi',1.6);
       a.cool[player]=30*hz
     }
   }
 }
 function near(){
   if(!street()||S.trip?.cycling?.())return null;
   let found=null,d=2.55;
   for(const p of people)if(sees(S.P,p,d)){d=dist(S.P,p);found=p}
   return found
 }
 function talk(){
   const p=near();if(!p)return '';
   const i=people.indexOf(p),b=actors[i],known=b.met&(1<<player);
   if(b.toPlayer&&b.ttl)return p.line;
   // Anna kesken olevan vaihdon raueta, jos puhuja vaihtaa keskustelukumppania.
   for(const q of actors)if(q.reply===i)q.reply=-1;
   b.reply=-1;b.a=face(p,S.P);
   const comfort=comfortable(i,player);
   let key=comfort<5?'space':b.load>=2?'listen':comfort>=12?'invite':'task';
   if(known){
     if(b.requested==='space')key='quiet';
     else if(b.requested==='listen')key='recall';
     else if(b.load>=3)key='listen';
     else key=b.trust[player]>=9?'friend':'task'
   }
   b.request=key==='space'||key==='listen'?key:'';
   if(!b.request)remember(b,player,known?0:1);
   b.stop=(b.request==='space'?6:3)*hz;
   b.cool[player]=16*hz;speak(b,key,b.stop/hz,true);refresh();return p.line
 }
 function respond(b,p){
   const giving=b.request==='space',d=dist(S.P,p),visible=street()&&sees(p,S.P,5);
   if(visible)b.a=face(p,S.P);
   if(visible&&(giving?d>=3:!b.stop&&d<=2.65)){
     remember(b,player,2);b.load=max(0,b.load-2);b.requested=b.request;
     speak(b,giving?'moved':'stayed',2,true);b.request='';b.stop=2*hz
   }else if(!b.stop||!giving&&(!visible||d>2.65)){
     b.request='';b.stop=hz;speak(b,'later',2)
   }
 }
 function tick(){
   actors.forEach((b,i)=>{
     const p=people[i],r=routes[i],job=jobs[i];b.mv=0;
     for(let j=0;j<4;j++)if(b.cool[j])b.cool[j]--;
     if(b.ttl)b.ttl--;
     if(b.stop){
       b.stop--;
       if(b.request)respond(b,p);
       else if(b.reply>=0&&b.stop===replyTime)answer(i);
       return
     }
     const speed=job.speed*(1-b.load*.055),t=max(0,min(1,b.t+b.dir*speed/(hz*r.len))),next=point(i,t);
     if(!free(next)||street()&&dist(next,S.P)<.65&&dist(next,S.P)<dist(p,S.P)){
       b.dir*=-1;b.stop=hz;return
     }
     b.a=atan2(b.dir*r.dz,b.dir*r.dx);b.t=t;p.x=next.x;p.z=next.z;b.mv=speed;b.ph=(b.ph+speed*5/hz)%(2*PI);
     if(t===0||t===1){
       b.dir*=-1;b.stop=job.rest*hz;b.load=min(4,b.load+1);
       if(!b.ttl&&b.dir<0)speak(b,'busy',2)
     }
   });
   phase=(phase+1)%6;if(!phase)decide()
 }
 function step(dt){
   if(!Number.isFinite(dt)||dt<=0||!street())return;
   part+=min(1,dt)*hz;
   while(part>=1-1e-9){part=max(0,part-1);tick()}
   refresh()
 }
 function save(){
   return {v:1,city:cityId,phase,part,actors:actors.map(b=>({...b,cool:b.cool.slice(),trust:b.trust.slice()}))}
 }
 refresh();return {step,list:()=>people,near,talk,save}
}
const api={create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.LautturiBotit=api
})(globalThis);
