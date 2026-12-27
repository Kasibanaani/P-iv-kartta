/* Lautturi · Hiekkalaatikon kolme kokeiluhenkilöä. Yksi paikallinen kello, ei tallennusta. */
(function(root){
'use strict';
const {hypot,atan2,cos,sin,abs,min,max,round}=Math;
const clamp=n=>min(1,max(0,n)),dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const point=({x,z})=>({x,z}),angle=(a,b)=>atan2(b.z-a.z,b.x-a.x);
const side=(a,b)=>abs(a.x-b.x)<1.25?(b.z>a.z?'etelässä':'pohjoisessa'):(b.x>a.x?'idässä':'lännessä');
const shift=typeof module!=='undefined'&&module.exports?require('./vuoro.js'):root.LautturiVuoro;
const plans={
 ...shift.plans,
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
 {name:'Laske torikassit',start:[-.95,-1.34],end:[3.48,1.96],work:'Laskee kasseja',help:'Auta laskemaan kassit'},
 {name:'Tarkista ilmoitukset',start:[2.55,-2.62],end:[-3.85,-2.62],work:'Tarkistaa lappuja',help:'Auta tarkistamaan laput'},
 {name:'Järjestä myyntipöydät',start:[-2.85,-3.22],end:[1.65,-3.75],work:'Järjestää pöytiä',help:'Auta järjestelyissä'}
];
const Hz=20,player=3,clip=(a,x,n=8)=>{a.unshift(x);if(a.length>n)a.pop()};
const tsec=tick=>round(10*tick/Hz)/10;
function create(S,{koe,seat=0}){
 const plan=plans[koe],{W,P}=S,origin=point(P);
 const place=(x,z)=>({x:origin.x+x,z:origin.z+z});
 const refuge=place(4.65,-2.3),burn=place(-3.85,-1.25);
 const exits=[place(-5.3,-2.5),place(-.45,-3.6),place(4.95,1.85),place(-4.65,1.95)];
 const events=plan.events.slice(),log=[],notes=[];
 let tick=0,debt=0,fire=0,episode=0,pulse=null,serial=0,gear='none';
 const stamp=text=>({time:tsec(tick),text});
 const record=text=>clip(log,stamp(text),20);
 const actors=people.map((profile,i)=>{
   const lane=(i+seat)%3,job=jobs[lane],start=place(...job.start);
   return {...start,id:'koe-'+i,name:profile.name,color:profile.color,i,a:lane===1?Math.PI:0,
     line:'',face:'neutral',symbol:'',profile,job,route:[start,place(...job.end)],next:1,rest:1.25+lane*.45,
     trust:profile.trust.slice(),friends:[],fire:null,noise:null,notice:[],memory:[stamp(profile.past)],
     history:[],steps:[],surprise:0,fear:0,doubt:0,freeze:0,action:null,since:0,help:0,helped:false,
     talk:0,known:i===1 ? .36:0,playerSeen:false,speed:0,detour:null,arrived:false,visits:0};
 });
 shift.setup(koe,seat,actors,place);
 const clear=(p,q,range)=>!p.offstage&&!q.offstage&&dist(p,q)<=range&&W.sight(p,q);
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
   if(p.offstage)return;
   shift.perceive(p,actors,sees,tick,Hz,recall);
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
       p.fire={...burn,id:episode,level:fire,time:tick,since:first||fire!==f.level?tick:f.since};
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
   // Tieto tulesta säilyy, vaikka samana pysyvää paloa voi seurata kauempaa.
   // Muutos aloittaa arvion uudestaan vasta kun henkilö itse huomaa sen.
   const knownFire=f&&age(f)<19,margin=f?.level===2?3.5:2.9;
   const steady=knownFire?clamp(((tick-f.since)/Hz-2)/4)*clamp((dist(p,f)-1.5)/(margin-1.5)):0;
   const heat=knownFire?clamp(1.2-dist(p,f)/11)*(f.level===2?1.18:.81)*(1-age(f)/19)*(1-.84*steady):0;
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
   if(heat)p.beliefs.push(fireSeen?(steady>.65?'Tuli on yhä samassa paikassa. Pysyn kauempana.':'Tuolla on vaarallista.') :'Viimeksi näin tulta '+side(p,f)+'. Palaako siellä yhä?');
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
   if(p.work||p.spar)shift.offer(p,add,.68+p.capacity*.15-urgency*.78-p.surprise*.3,info,P);
   else{
   // Tarkastele vaaralliseksi muistettua työpistettä turvallisen välin päästä.
   const offset=knownFire&&dist(job,f)<margin;
   const goal=offset?{x:f.x+Math.sqrt(margin**2-(job.z-f.z)**2),z:job.z}:job;
   const pause=p.rest>0;
   add('job',p.job.name,.65+p.capacity*.18-urgency*.87-p.surprise*.34-dangerAt(goal)*.3,
     pause?'Teen tehtävääni paikan päällä':offset?'Katson työpistettä kauempaa tulen takia':'Oma tehtävä ja tuttu reitti',
     pause?null:goal,.32);
   }
   if(p.surprise>.12||noise>.1||p.doubt>.4||heat>.32)add('watch','Pysähdy katsomaan',.18+.41*p.surprise+.28*p.doubt+.22*p.capacity-.24*fear,
     'Tilanteen syy on epäselvä',source,0,0);
   if(p.freeze>0)add('freeze','Jähmety',.86+b.freeze*.45,'Yllätys ylitti oman sietokyvyn',source,0,0);
   if(urgency>.08){
     const risk=dangerAt(refuge);
     add('shelter','Suuntaa katokselle',.05+urgency*(.67+.55*b.home)-risk*.78,
       risk>.18?'Tuttu paikka voi olla vaarassa':b.home>.6?'Katos on tuttu suojapaikka':'Katoksesta on huono muisto',refuge,1.04,flight);
     const safety=q=>-dangerAt(q)-.032*dist(p,q)+(source ? .08*min(7,dist(q,source)):0)
       -(1-b.social)*peers.reduce((sum,r)=>sum+.38*r.recent*clamp(1-dist(q,r)/3),0);
     const away=exits.slice().sort((a,b)=>safety(b)-safety(a))[0];
     add('away','Ota etäisyyttä',.02+urgency*(.88+.23*(1-b.social))-.36*dangerAt(away),
       'Etäisyys koettuun uhkaan',away,.55,flight);
     if(friend)add('friend','Hakeudu seuraan · '+friend.name,
       .04+urgency*(.36+.56*b.social)+.31*friend.trust*friend.recent*b.social-.76*dangerAt(friend),
       friend.time===tick?'Luotan häneen':'Muistan viimeisen sijainnin',friend,1.18,flight);
   }
   if(p.offstage){p.beliefs=['Poistuin aukiolta.'];options.length=0;add('gone','Poistunut',1,p.work.delivered?'Toimitus on valmis.':p.work.report)}
   else if((info?.locked||info?.mode==='retreat')&&!(p.spar&&info.mode==='conflict')){
     const q=info.locked?null:[place(-5,-1.7),place(4.7,-2.3)].sort((a,b)=>dist(b,info.escape)-dist(a,info.escape))[0];
     options.length=0;add('state',info.label,1,info.reason,q,.85,flight)
   }else if(p.talk>0||p.help>0)add('stay',p.help>0?'Tee yhdessä':'Kuuntele pelaajaa',
     .93+.18*p.trust[player]-fear*.42,'Pelaaja jäi seuraksi',p.friends[player],0,0);
   // Pieni etumatka edelliselle päätökselle vähentää edestakaista vaihtamista.
   for(const o of options)if(p.action?.id===o.id)o.score+=tick-p.since<Hz?9:3;
   options.sort((a,b)=>b.score-a.score);
   const best=options[0];
   if(p.action?.name!==best.name){
     p.since=tick;p.arrived=false;p.detour=null;p.speed=0;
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

 // Kokeen pieni aukio. Etsi kiertotie vasta, jos suora askel ei onnistu.
 // Ruudukon solmut ovat välipisteitä. Hahmo kulkee niihin tavallisilla askelilla.
 function around(p,q,range,allowed,step){
   const queue=[{...point(p),i:0,j:0}],used=new Set(['0,0']);
   let best=queue[0];
   for(let h=0;h<queue.length;h++){
     const a=queue[h];
     if(dist(a,q)<dist(best,q))best=a;
     if(dist(best,q)<=range)break;
     for(const [x,z] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
       const i=a.i+x,j=a.j+z,key=i+','+j;
       if(used.has(key))continue;
       const n={x:p.x+.42*i,z:p.z+.42*j};
       // Kulkuvälin tarkistus estää kulman leikkaamisen. Ensimmäinen
       // askel tarkistetaan täsmälleen kävelyn pituudella myös esteen reunalla.
       if(!allowed(n,.035)||(!h&&!allowed(step(n))))continue;
       if(!allowed({x:a.x+x*.21,z:a.z+z*.21},.025)||
         !allowed({x:a.x+x*.08,z:a.z+z*.08},.006))continue;
       used.add(key);queue.push({...n,i,j,from:a})
     }
   }
   const path=[];
   while(best.from){path.push(point(best));best=best.from}
   return {goal:point(q),path,until:tick+Hz}
 }
 function move(p){
   const {target:q,id,range}=p.action;
   const speed=p.action.speed*(S.voima?.pace(p)??1);
   p.speed=0;
   if(!q||S.voima?.detail(p).locked||id==='freeze')return;
   if(!speed){p.a=angle(p,q);return}
   const d=dist(p,q),by=S.car?.pose(),bike=S.trip?.bicycle?.(),others=[...actors,P];
   // Työpistettä voi käyttää vierestä, jos joku seisoo siinä.
   const occupied=(id==='job'||id==='shift'||id==='check')&&d<=1.05&&others.some(r=>!r.offstage&&r!==p&&dist(r,q)<.77);
   p.arrived=d<=range||occupied;
   if(p.arrived){
     p.detour=null;
     if(id==='job'&&!p.rest){p.next=1-p.next;p.rest=2.2+p.i*.58;p.visits++}
     return
   }
   const f=p.fire;
   const allowed=(n,margin=0)=>{
     if(n.x>origin.x+5.85||n.x<origin.x-(p.work?15.5:5.85)||n.z<origin.z-4||n.z>origin.z+2.35||!W.free(n.x,n.z,.36))return false;
     const blocked=(r,radius)=>r&&dist(n,r)<radius+margin&&dist(n,r)<dist(p,r);
     if(others.some(r=>!r.offstage&&r!==p&&blocked(r,.77))||blocked(by,1.36)||blocked(bike,.89))return false;
     return !f||tick-f.time>=Hz*19||!blocked(f,1.45)
   };
   const step=to=>{
     const a=angle(p,to),len=min(dist(p,to),speed/Hz);
     return {x:p.x+cos(a)*len,z:p.z+sin(a)*len,a,speed:len*Hz}
   };
   const walk=to=>{
     const next=step(to);
     if(!allowed(next))return false;
     if(p.work)p.work.distance+=dist(p,next);
     p.rest=0;Object.assign(p,next);return true
   };
   const route=p.detour;
   if(route&&(tick>=route.until||dist(q,route.goal)>.48))p.detour=null;
   if(!p.detour){
     if(walk(q))return;
     p.detour=around(p,q,range,allowed,step)
   }
   const path=p.detour.path;
   while(path.length&&dist(p,path.at(-1))<.035)path.pop();
   if(!path.length||!walk(path.at(-1))){
     // Muuttuva este tai tilapäisesti suljettu reitti. Älä kävele paikallasi.
     p.detour.until=min(p.detour.until,tick+5);path.length=0
   }
 }
 function activity(p){
   const a=p.action;
   if(p.detour&&!p.speed&&!p.arrived)return 'Etsii reittiä';
   if(p.offstage)return 'Poistunut';
   if(a.id==='shift'&&p.work.hands)return p.work.loaded?'Purkaa kuormaa':'Nostaa tavaraa';
   if(a.id==='spar'&&p.spar.guard)return 'Puolustautuu';
   switch(a.id){
     case 'job':return !a.target||p.arrived?p.job.work:'Matkalla töihin';
     case 'shelter':return p.arrived?'Suojassa':'Hakee suojaa';
     case 'friend':return p.arrived?'Seurassa':'Hakee seuraa';
     case 'away':return p.arrived?'Sivummalla':'Väistää';
     case 'watch':return 'Tarkkailee';
     case 'freeze':return 'Jähmettyi';
     case 'stay':return p.help?'Autettavana':'Kuuntelee';
     default:return a.name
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
     if(p.work)p.arrived=false;
     move(p);
     shift.run(p,tick,Hz,record,recall);
     const doing=activity(p);
     if(doing!==p.steps[0]?.text)clip(p.steps,stamp(doing))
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
   if(!p.spar&&(!p.work||p.work.phase<2)&&!p.helped&&!p.help&&gear==='none')a.push({id:'help',label:p.job.help});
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
     p.action.id==='freeze'?'Hetkinen…':p.beliefs[0]+' '+(!p.spar&&(!p.work||p.work.phase<2)&&p.fear<.28?'Voisitko auttaa hetken?':'');
   note(p,'talk',p.name+' · ”'+answer+'”');return answer
 }
 function inspect(){
   return {name:plan.name,time:tsec(tick),log:log.slice(),events:events.slice(),fire,seat,
     people:actors.map(p=>({gone:!!p.offstage,outcome:shift.describe(p),name:p.name,color:p.color,trait:p.profile.trait,job:p.job.name,
       notice:p.notice.slice(),beliefs:p.beliefs.slice(),trust:p.trust.map(n=>round(100*n)),
       threat:round(100*p.threat),fear:round(100*max(p.targetFear,p.fear)),surprise:round(100*p.surprise),
       capacity:round(100*p.capacity),doubt:round(100*p.doubt),memory:p.memory.slice(),history:p.history.slice(),
       options:p.options.map(({id,name,score,why})=>({id,name,score,why})),speed:p.speed,
       activity:activity(p),visits:p.visits,steps:p.steps.slice(),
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
 return {step,activity,parcel:shift.parcel,list:()=>actors,near,choices,act,signal,scene,inspect,journal:()=>notes.slice(),save:()=>null,
   trust:p=>p.trust[player],event:recall,support,interrupt}
}
const api={plans,create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.LautturiKoe=api
})(globalThis);
