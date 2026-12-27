/* Lautturi · Vapaan kolme kokeiluhenkilöä. Yksi paikallinen kello, ei tallennusta. */
(function(root){
'use strict';
const {hypot,atan2,cos,sin,abs,min,max,round}=Math;
const clamp=n=>min(1,max(0,n)),dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const point=({x,z})=>({x,z}),angle=(a,b)=>atan2(b.z-a.z,b.x-a.x);
const side=(a,b)=>abs(a.x-b.x)<1.25?(b.z>a.z?'etelässä':'pohjoisessa'):(b.x>a.x?'idässä':'lännessä');
const plans={
 arki:{name:'Tavallinen päivä',intro:'Juttele ja auta. Kokeile sitten pamausta. Päätät itse, milloin tapahtuu.',events:[]},
 palo:{name:'Sama tulipalo',intro:'Tuli syttyy 3 s kohdalla ja voimistuu 13 s kohdalla. Kuka huomaa muutoksen?',events:[[3,'fire'],[13,'grow']]},
 risti:{name:'Kaksi suuntaa',intro:'Lännessä syttyy tuli 3 s kohdalla. Idästä kuuluu pamaus 8 s kohdalla. Ketä kukin seuraa?',events:[[3,'fire'],[8,'east']]}
};
// Taipumukset, lähtömuistot ja keskinäiset suhteet kulkevat henkilön mukana.
// Tehtävät ja paikat jäävät aukiolle, kun henkilöiden paikkoja vaihdetaan.
const people=[
 {name:'Iiris',color:'#f9ad55',trait:'Säpsähtää herkästi. Hakee seuraa.',past:'Sain viimeksi apua katoksella.',risk:.9,freeze:.72,social:.88,confidence:.35,home:.92,trust:[1,.85,.23,.26]},
 {name:'Onni',color:'#56dcca',trait:'Pysyy usein rauhallisena. Tarkistaa tilanteen itse.',past:'Edellinen pamaus oli harmiton.',risk:.32,freeze:.15,social:.46,confidence:.83,home:.65,trust:[.58,1,.34,.45]},
 {name:'Kajo',color:'#de9ce5',trait:'Epäröi paineessa. Vierastaa väkijoukkoa.',past:'Katoksella oli viimeksi ahdasta.',risk:.74,freeze:.96,social:.17,confidence:.48,home:.36,trust:[.25,.78,1,.15]}
];
const jobs=[
 {name:'Laske torikassit',start:[-.95,-1.34],end:[4.35,-1.35],help:'Auta laskemaan kassit'},
 {name:'Tarkista ilmoitukset',start:[2.55,-2.62],end:[-3.85,-2.62],help:'Auta tarkistamaan laput'},
 {name:'Järjestä myyntipöydät',start:[-2.85,-3.22],end:[3.83,-3.17],help:'Auta järjestelyissä'}
];
const Hz=20,player=3,clip=(a,x,n=8)=>{a.unshift(x);if(a.length>n)a.pop()};
const tsec=tick=>round(10*tick/Hz)/10;
function create(S,{koe,seat=0}){
 const plan=plans[koe],{W,P}=S,origin=point(P);
 const place=(x,z)=>({x:origin.x+x,z:origin.z+z});
 const refuge=place(4.65,-2.3),burn=place(-3.85,-1.25);
 const events=plan.events.slice(),log=[],notes=[];
 let tick=0,debt=0,fire=0,episode=0,pulse=null,serial=0,gear='none';
 const stamp=text=>({time:tsec(tick),text});
 const record=text=>clip(log,stamp(text),20);
 const actors=people.map((profile,i)=>{
   const lane=(i+seat)%3,job=jobs[lane],start=place(...job.start);
   return {...start,id:'koe-'+i,name:profile.name,color:profile.color,i,a:lane===1?Math.PI:0,
     line:'',face:'neutral',symbol:'',profile,job,route:[start,place(...job.end)],next:1,rest:1.6+lane*.8,
     trust:profile.trust.slice(),friends:[],fire:null,noise:null,notice:[],memory:[stamp(profile.past)],
     history:[],surprise:0,fear:0,doubt:0,freeze:0,action:null,since:0,help:0,helped:false,
     talk:0,known:i===1 ? .36:0,playerSeen:false,speed:0,turn:0};
 });
 const clear=(p,q,range)=>dist(p,q)<=range&&W.sight(p,q);
 const sees=(p,q)=>clear(p,q,8.4)&&(dist(p,q)<1.85||cos(angle(p,q)-p.a)>.22);
 const street=()=>!S.trip?.local()&&!S.trip?.cycling()&&!S.car?.riding()&&!P.dead;
 function near(){
   if(street())return actors.filter(p=>clear(p,P,2.55)).sort((a,b)=>dist(a,P)-dist(b,P))[0]||null;
   return null
 }
 const recall=(p,text)=>clip(p.memory,stamp(text));
 function note(p,kind,text){
   clip(notes,{id:++serial+':'+kind,personId:p.id,kind:kind==='talk'?'said':'seen',
     text,source:p.name+' · '+tsec(tick)+' s',time:tsec(tick)},24)
 }
 function signal(kind,manual=true){
   if(['fire','grow','out'].includes(kind)){
     const next={fire:1,grow:2,out:0}[kind];
     if(next===fire||(!fire&&next===2))return false;
     if(!fire)episode++;
     fire=next;
     if(manual)for(let k=events.length-1;k>=0;k--)if(events[k][1]==='fire'||events[k][1]==='grow')events.splice(k,1);
     record(['Tuli sammui','Tuli syttyi lännessä','Tuli voimistui'][fire]);
   }else if(kind==='west'||kind==='east'){
     if(pulse&&tick-pulse.tick<Hz/2)return false;
     const east=kind==='east';
     pulse={...place(east?5.3:-5.3,-1.15),tick};
     record('Pamaus '+(east?'idässä':'lännessä'));
   }else return false;
   think();
   return true
 }
 function surprise(p,amount,text){
   p.surprise=max(p.surprise,amount);
   if(amount*p.profile.freeze>.62)p.freeze=max(p.freeze,.45+.95*p.profile.freeze);
   recall(p,text)
 }
 // Vain havainnointi lukee toisten tämänhetkisiä liikkeitä ja maailman tapahtumia.
 // Ääni antaa suunnan ja summittaisen etäisyyden. Näköyhteyttä ei päätellä äänestä.
 function observe(p){
   const f=p.fire,b=p.profile;
   p.notice=[];
   if(pulse&&pulse.tick===tick&&p.heard!==tick&&dist(p,pulse)<=9.3){
     p.heard=tick;
     const d=dist(p,pulse),dir=side(p,pulse),power=clamp(1.05-d/13);
     const where=angle(p,pulse)+(p.i-1)*.18;
     const at={x:p.x+cos(where)*4,z:p.z+sin(where)*4};
     p.noise={at,dir,power,time:tick};
     surprise(p,(.62+.38*power)*(1-.32*p.known),'Kuulin pamauksen '+dir+'. Syy jäi auki.');
   }
   if(p.noise&&tick-p.noise.time<Hz*1.1)p.notice.push('Pamaus '+p.noise.dir);
   if(sees(p,burn)){
     if(fire){
       const first=!f||f.id!==episode;
       if(first||fire>f.level)surprise(p,first ? .97:.7,first?'Huomasin tulen.':'Tuttu tuli kasvoi.');
       p.fire={...burn,id:episode,level:fire,time:tick};
       p.notice.push((first?'Uusi':fire===2?'Voimakas':'Tuttu')+' tuli '+side(p,burn));
     }else if(f){
       recall(p,'Paikassa ei enää näy tulta.');p.fire=null
     }
   }
   for(const q of actors){
     if(p===q||!sees(p,q))continue;
     const hurried=q.speed>1.65;
     p.friends[q.i]={...point(q),time:tick,hurried};
     p.notice.push(q.name+(hurried?' kiirehtii ':' on ')+side(p,q));
   }
   p.playerSeen=street()&&(p.talk>0||p.help>0?clear(p,P,2.7):sees(p,P));
   if(p.playerSeen){
     p.friends[player]={...point(P),time:tick,hurried:false};
     p.notice.push('Pelaaja '+side(p,P)+(gear==='none'?'':' · väline esillä'));
   }
 }
 // Eri havainnot voivat jäädä yhtä aikaa voimaan. Usko vanhaan sijaintiin hiipuu.
 function appraise(p){
   const b=p.profile,age=item=>(tick-item.time)/Hz,info=S.voima?.detail(p);
   const f=p.fire,fireSeen=f&&f.time===tick;
   const heat=f?clamp(1.2-dist(p,f)/11)*(f.level===2?1.18:.81)*clamp(1-age(f)/19):0;
   const noise=p.noise?p.noise.power*clamp(1-age(p.noise)/6)*(1-p.known*.45):0;
   const peers=p.friends.map((q,i)=>q&&({...q,i,trust:p.trust[i],name:people[i]?.name||'Pelaaja',recent:clamp(1-age(q)/5)})).filter(q=>q?.recent);
   const worried=peers.find(q=>q.hurried&&q.recent>.65);
   const friend=peers.filter(q=>q.trust>.51).sort((a,b)=>b.trust*b.recent-a.trust*a.recent)[0];
   const backed=friend&&dist(p,friend)<2.4?friend.trust*friend.recent:0;
   const uneasy=p.playerSeen&&gear!=='none'&&p.trust[player]<.6;
   p.threat=clamp(max(heat,noise,info?.alarm||0)+.36*min(heat,noise)+(worried ? .16:0)+(uneasy ? .21:0));
   p.doubt=clamp(noise*.84+(worried ? .23:0)+(heat&&!fireSeen ? .32:0)+p.surprise*.24);
   p.capacity=clamp(b.confidence+backed*.25+(p.helped ? .14:0)-p.doubt*.25)*(info?.factor??1);
   p.targetFear=clamp(p.threat*(.52+.71*b.risk)+p.doubt*.22-p.capacity*.17);
   p.beliefs=[];
   if(info?.danger){
     if(info.seen)p.notice.push('Zombi '+side(p,info.danger));
     p.beliefs.push(info.seen?'Zombi on lähellä.':'Missä äskeinen zombi on?')
   }
   if(info&&info.mode!=='calm')p.beliefs.push(info.reason);
   if(heat)p.beliefs.push(fireSeen?'Tuolla on vaarallista.':'Viimeksi näin tulta '+side(p,f)+'. Palaako siellä yhä?');
   if(noise)p.beliefs.push('Jokin rysähti '+p.noise.dir+'. En tiedä mikä.');
   if(worried)p.beliefs.push(worried.name+' kiirehtii. Onko jokin vialla?');
   if(uneasy)p.beliefs.push('Pelaajan väline arveluttaa.');
   if(friend)p.beliefs.push(friend.name+(friend.time===tick?' on tuttu tuki.':' oli äsken '+side(p,friend)+'.'));
   if(!p.beliefs.length)p.beliefs.push('Voin jatkaa tehtävääni.');
   const fear=max(p.targetFear,p.fear),urgency=max(fear,p.threat*.85);
   const source=info?.escape||((noise>heat)?p.noise.at:heat?f:noise?p.noise.at:null);
   const dangerAt=q=>max(info?.escape?clamp(1-dist(q,info.escape)/5.5):0,heat?clamp(1-dist(q,f)/5.5):0,noise?noise*clamp(1-dist(q,p.noise.at)/5):0);
   const options=[];
   function add(id,name,score,why,target,range=.25,speed=1.02){
     options.push({id,name,score:round(100*max(0,score)),why,target,range,speed})
   }
   const job=p.route[p.next],flight=1.88+fear*.73;
   add('job',p.job.name,.65+p.capacity*.18-urgency*.87-p.surprise*.34-dangerAt(job)*.3,
     p.rest>0?'Tauko omalla reitillä':'Oma tehtävä ja tuttu reitti',p.rest>0?null:job);
   if(p.surprise>.12||p.doubt>.08||source)add('watch','Pysähdy katsomaan',.18+.41*p.surprise+.28*p.doubt+.22*p.capacity-.24*fear,
     'Tilanteen syy on epäselvä',source,0,0);
   if(p.freeze>0)add('freeze','Jähmety',.86+b.freeze*.45,'Yllätys ylitti oman sietokyvyn',source,0,0);
   if(urgency>.08){
     const risk=dangerAt(refuge);
     add('shelter','Suuntaa katokselle',.05+urgency*(.67+.55*b.home)-risk*.78,
       risk>.18?'Tuttu paikka voi olla vaarassa':b.home>.6?'Katos on tuttu suojapaikka':'Katoksesta on huono muisto',refuge,1.04,flight);
     const exits=[place(-5.4,-2.3),place(.15,-3.45),place(5.2,-.68)];
     const safety=q=>-dangerAt(q)-.032*dist(p,q)+(source ? .08*min(7,dist(q,source)):0);
     const away=exits.sort((a,b)=>safety(b)-safety(a))[0];
     add('away','Ota etäisyyttä',.02+urgency*(.88+.23*(1-b.social))-.36*dangerAt(away),
       'Etäisyys koettuun uhkaan',away,.55,flight);
     if(friend)add('friend','Hakeudu seuraan · '+friend.name,
       .04+urgency*(.36+.56*b.social)+.31*friend.trust*friend.recent*b.social-.76*dangerAt(friend),
       friend.time===tick?'Luotan häneen':'Muistan viimeisen sijainnin',friend,1.18,flight);
   }
   if(info?.locked||info?.mode==='retreat'){
     const q=info.locked?null:[place(-5,-1.7),place(4.7,-2.3)].sort((a,b)=>dist(b,info.escape)-dist(a,info.escape))[0];
     options.length=0;add('state',info.label,1,info.reason,q,.85,flight)
   }else if(p.talk>0||p.help>0)add('stay',p.help>0?'Tee yhdessä':'Kuuntele pelaajaa',
     .93+.18*p.trust[player]-fear*.42,'Pelaaja jäi seuraksi',p.friends[player],0,0);
   // Pieni etumatka edelliselle päätökselle vähentää edestakaista vaihtamista.
   for(const o of options)if(p.action?.id===o.id)o.score+=tick-p.since<Hz?9:3;
   options.sort((a,b)=>b.score-a.score);
   const best=options[0];
   if(p.action?.name!==best.name){
     p.since=tick;
     clip(p.history,{...stamp(best.name),why:best.why,seen:p.notice.join(' · '),belief:p.beliefs.join(' '),
       fear:round(fear*100),surprise:round(p.surprise*100),next:options[1]?.name},12)
   }
   p.options=options;p.action=best;
   p.symbol=p.freeze>0?'?':p.surprise>.36||p.doubt>.54?'?':'';
   p.face=fear>.39?'fear':p.help>0||backed>.56||p.playerSeen&&p.helped?'happy':'neutral';S.voima?.decorate(p)
 }
 function think(){
   for(const p of actors)observe(p);
   for(const p of actors)appraise(p)
 }

 function move(p){
   const {target:q,id,range}=p.action;
   const speed=p.action.speed*(S.voima?.pace(p)??1);
   p.speed=0;
   if(!q||S.voima?.detail(p).locked||id==='freeze'||(id==='job'&&p.rest>0))return;
   const d=dist(p,q),a=angle(p,q);
   if(d<range){
     if(id==='job'&&!p.rest){p.next=1-p.next;p.rest=2.2+p.i*.58}
     return
   }
   if(!speed){p.a=a;return}
   // Lyhyet paikallisreitit pysyvät lähtöaukion kulkukelpoisella kaistalla.
   const by=S.car?.pose(),others=[...actors,P];
   const allowed=n=>{
     if(abs(n.x-origin.x)>5.85||n.z<origin.z-3.57||n.z>origin.z+.2||!W.free(n.x,n.z,.36))return false;
     if(others.some(r=>r!==p&&dist(n,r)<.77&&dist(n,r)<dist(p,r)))return false;
     if(by&&dist(n,by)<1.36&&dist(n,by)<dist(p,by))return false;
     const f=p.fire;
     return !f||tick-f.time>Hz*19||dist(n,f)>1.1||dist(n,f)>dist(p,f)
   };
   const lead=p.turn||1;
   for(const off of [0,.48,-.48,.93,-.93,1.42,-1.42,1.68,-1.68]){
     const dir=a+lead*off,len=min(d,speed/Hz);
     const n={x:p.x+cos(dir)*len,z:p.z+sin(dir)*len};
     if(!allowed(n))continue;
     p.turn=off?Math.sign(off)*lead:0;
     Object.assign(p,n,{a:dir,speed});return
   }
 }
 function closeHelp(p,done){
   p.help=0;p.talk=0;
   if(done){
     p.helped=true;p.trust[player]=clamp(p.trust[player]+.56);
     recall(p,'Pelaaja piti lupauksensa. Luotan häneen enemmän.');
     note(p,'help',p.name+' sai apusi ja muistaa sen.')
   }else{
     recall(p,'Yhteinen tehtävä jäi kesken.');
     note(p,'help',p.name+' ei ehtinyt tehdä tehtävää kanssasi.')
   }
 }
 function advance(){
   tick++;
   for(const p of actors){
     p.surprise=max(0,p.surprise-1/(Hz*2.9));
     p.freeze=max(0,p.freeze-1/Hz);
     p.talk=max(0,p.talk-1/Hz);
     p.fear+=(p.targetFear-p.fear)*(p.targetFear>p.fear ? .19:.028);
     if(p.noise&&tick-p.noise.time>=Hz*6){
       if(!p.fire||tick-p.fire.time>Hz*6){
         p.known=clamp(p.known+.23);
         recall(p,'Pamauksesta ei seurannut näkyvää vaaraa. Seuraava voi säikäyttää vähemmän.')
       }
       p.noise=null
     }
     if(p.help>0){
       if(!street()||!clear(p,P,2.7)||gear!=='none'||p.action.id!=='stay')closeHelp(p,false);
       else if(!--p.help)closeHelp(p,true)
     }
     if(p.action.id==='job'&&p.rest>0)p.rest=max(0,p.rest-1/Hz);
     move(p)
   }
   if(events[0]?.[0]*Hz===tick)signal(events.shift()[1],false);
   else if(tick%4===0)think()
 }
 function step(dt,{gear:held='none'}={}){
   if(gear!==held||dt===0){gear=held;think()}
   debt+=dt*Hz;
   while(debt>=1-1e-8){debt--;advance()}
 }
 function choices(){
   const p=near();if(!p)return [];
   const a=[{id:'talk',label:'Kysy, mitä kuuluu'}];
   if(!p.helped&&!p.help&&gear==='none')a.push({id:'help',label:p.job.help});
   a.push({id:'leave',label:'Anna tilaa'});
   return a
 }
 function act(id,who){
   const p=near();
   if(!p||p.id!==who||!choices().some(c=>c.id===id))return '';
   if(id==='leave'){p.talk=0;if(p.help)closeHelp(p,false);think();return 'Annat tilaa.'}
   p.a=angle(p,P);p.talk=2;think();
   if(id==='help'){
     if(p.action.id!=='stay')return 'En pysty juuri nyt. Palataan asiaan myöhemmin.';
     p.help=3*Hz;think();return 'Jää lähelle kolmeksi sekunniksi.'
   }
   const answer=p.helped?'Muistan, kun autoit minua. '+p.beliefs[0]:
     p.action.id==='freeze'?'Hetkinen…':p.beliefs[0]+' '+(p.fear<.28?'Voisitko auttaa hetken?':'');
   note(p,'talk',p.name+' · ”'+answer+'”');return answer
 }
 function inspect(){
   return {name:plan.name,time:tsec(tick),log:log.slice(),events:events.slice(),fire,seat,
     people:actors.map(p=>({name:p.name,color:p.color,trait:p.profile.trait,job:p.job.name,
       notice:p.notice.slice(),beliefs:p.beliefs.slice(),trust:p.trust.map(n=>round(100*n)),
       threat:round(100*p.threat),fear:round(100*max(p.targetFear,p.fear)),surprise:round(100*p.surprise),
       capacity:round(100*p.capacity),doubt:round(100*p.doubt),memory:p.memory.slice(),history:p.history.slice(),
       options:p.options.map(({id,name,score,why})=>({id,name,score,why})),speed:p.speed,
       power:S.voima?.detail(p),help:Math.ceil(p.help/Hz),helped:p.helped
     }))}
 }
 const scene=()=>({refuge,burn,fire,time:tick/Hz,pulse:pulse&&tick-pulse.tick<Hz*1.3?
   {...pulse,age:(tick-pulse.tick)/Hz}:null});
 think();
 function support(p,text){
   p.trust[player]=clamp(p.trust[player]+.32);
   recall(p,text);note(p,'help',p.name+' huomasi avun.')
 }
 function interrupt(p){if(p.help)closeHelp(p,false);p.talk=0}
 return {step,list:()=>actors,near,choices,act,signal,scene,inspect,journal:()=>notes.slice(),save:()=>null,
   trust:p=>p.trust[player],event:recall,support,interrupt}
}
const api={plans,create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.LautturiKoe=api
})(globalThis);
