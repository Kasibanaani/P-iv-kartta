/* Molempien kaupunkitilojen pelisäännöt. Nämä arvot elävät vain käynnissä olevassa retkessä. */
(function(root){
'use strict';
const {max,min,hypot,sin,cos,atan2}=Math;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),angle=(a,b)=>atan2(b.z-a.z,b.x-a.x);
const T=typeof module!=='undefined'&&module.exports?require('./tappelu.js'):root.LautturiTappelu;
const at=p=>({x:p.x,z:p.z}),dec=(t,dt)=>max(0,t-dt);
const rules={red:20,green:50,rest:3,regen:2.5};
const levels={empty:2,maila:4,linko:4,puukko:4};
const words={calm:'Rauha',conflict:'Konflikti',retreat:'Vetäytyy',surrender:'Antautunut',down:'Toimintakyvytön',tied:'Sidottu',dead:'Kuollut'};
function create(S,{config={},random=Math.random,template}={}){
 const limits={...rules,...config},skills={...levels},{P,W,walkers}=S;
 const {red,green}=limits;
 const factor=n=>n<red?0:n>=green?1:.4+.6*(n-red)/(green-red);
 const color=n=>n<red?'#ff7379':n<green?'#ffda65':'#83e3b0';
 const newState=()=>({value:100,rest:0,mode:'calm',until:0,tied:false,pulse:0,clock:0,
   danger:null,era:0,fear:0,threat:0,reason:'',trust:0,seen:new WeakSet()});
 // Ei lisäkenttiä tallennettaville henkilöille tai vihollisille.
 const states=new WeakMap(),human=new Set([P,...walkers]);
 const get=p=>{if(!states.has(p))states.set(p,newState());return states.get(p)};
 const state=p=>p.dead?'dead':get(p).tied?'tied':get(p).value<red?'down':get(p).mode;
 const can=p=>!p.dead&&!get(p).tied&&get(p).value>=red;
 const pace=p=>can(p)?factor(get(p).value):0;
 const active=p=>state(p)==='conflict'||state(p)==='retreat';
 const here=()=>!S.trip?.local()&&!S.car?.riding()&&!S.trip?.cycling();
 const clear=(p,q,range)=>dist(p,q)<=range&&W.sight(p,q);
 const sees=(p,q,range)=>clear(p,q,range)&&(dist(p,q)<1.9||cos(angle(p,q)-p.a)>.05);
 const weapon=()=>S.emptyHands?'empty':S.gear?.item().kind||'maila';
 const rank=key=>skills[key];
 const spread=key=>(.13-.024*rank(key))*(1.7-.7*pace(P));
 const vary=(a,key)=>a+(2*random()-1)*spread(key);
 const actors=walkers.map((p,i)=>{
   const n=get(p);
   n.bold=p.profile?.confidence??[.38,.86,.54][i%3];
   n.sensitive=p.profile?.risk??[.83,.34,.62][i%3];
   n.skill=[2,4,1][p.spar?p.i:i%3];return n
 });
 let sense=0,gesture=null,notice='',sample=null,nearby=[];
 /* Isku jatkuu edellisen asennosta. body on viimeisin asento, still aika sen jälkeen. */
 let body=T.loose,still=9,want=null,combo=-1,comboLeft=0,clock=0;
 // Horjuvat ja kaatuneet, kulkijoiden omat iskut ja käyttöliittymän ääniin luettavat tapahtumat.
 const reactions=new Map(),strikes=new Map(),events=[];
 const emit=(type,data)=>{if(events.length===48)events.shift();events.push({type,...data})};
 /* Jokainen osuma, joka ei tapa, näkyy kehossa. dir on suunta, johon isku työntää.
    Juuri noussutta ei kaadeta heti uudelleen: hän horjahtaa. */
 function react(p,kind,dir,power=1,extra={}){
   if(p.dead)return '';
   const n=get(p),old=reactions.get(p),beaten=!can(p);
   if(old?.kind==='fall'&&!old.up){old.jolt=1;return 'jolt'}
   if(beaten)kind='fall';
   else if(kind==='fall'&&(clock<(n.steady||0)||old?.up))kind='stumble';
   if(kind==='stumble'&&old?.kind==='fall')return 'jolt';
   const r=T.react(kind,dir,power,{side:(n.falls=(n.falls||0)+1)%2?1:-1,...extra});
   reactions.set(p,r);strikes.delete(p);
   if(kind==='fall')n.steady=clock+T.fallTime+2;
   if(!human.has(p)){
     p.tm=max(p.st==='stagger'?p.tm:0,kind==='fall'?T.fallTime:T.stumbleTime(power));p.st='stagger';p.seen=true
   }
   emit('sway',{who:p,kind,power,x:p.x,z:p.z,angle:dir});return kind
 }
 function stagger(dt){
   for(const [p,r] of reactions){
     const before=r.age;
     if(p.dead||!T.advance(r,dt,!can(p))){reactions.delete(p);continue}
     if(r.kind==='fall'&&before<T.FALL.drop&&r.age>=T.FALL.drop)
       emit('thud',{who:p,power:r.power,x:p.x+.6*cos(r.dir),z:p.z+.6*sin(r.dir),angle:r.dir})
   }
 }
 const setMode=(p,mode,seconds,reason)=>{
   const n=get(p);
   if(p.spar&&mode!=='conflict'){
     p.spar.guard=0;strikes.delete(p);
     if(n.mode==='conflict')p.spar.result=reason
   }
   n.mode=mode;n.until=seconds;n.reason=reason;
   if(mode==='retreat'&&!n.lastPlayer)n.lastPlayer=at(p);
   if(p!==P&&human.has(p))S.people.event?.(p,words[mode]+' · '+reason);
 };
 function spend(p,amount){
   const n=get(p);
   if(!can(p)||!(amount>0))return false;
   n.value=max(0,n.value-amount);n.rest=limits.rest;
   if(!can(p)){
     n.mode='calm';n.until=0;strikes.delete(p);
     if(p.spar){p.spar.result='Harjoitus päättyi lepoon.';p.spar.guard=0}
     // Voimat loppuivat ilman suoraa iskua: jalat pettävät.
     react(p,'fall',p.a+Math.PI,.6);
     if(p===P){
       gesture=want=null;S.attack=S.want=S.aim=null;P.kx=P.kz=0;
       notice='Voimavarat vähissä · palaudut rauhassa';
       for(const q of walkers)if(state(q)==='conflict')setMode(q,'retreat',3,'Tilanne rauhoittui.')
     }else if(human.has(p)){
       n.reason='Voimavarat loppuivat. Lepään.';S.people.event?.(p,n.reason)
     }
   }
   return true
 }
 function recover(p,dt,underPressure){
   if(p.dead)return;
   const n=get(p);
   n.pulse=dec(n.pulse,dt);n.clock=dec(n.clock,dt);
   if(underPressure&&can(p))n.rest=limits.rest;
   else if(n.rest>0)n.rest=dec(n.rest,dt);
   else if(n.value<100){
     const down=n.value<red;
     n.value=min(100,n.value+limits.regen*dt);
     if(down&&can(p)){
       if(p===P){P.inv=max(P.inv,3);notice='Voit taas liikkua.'}
       else if(human.has(p))setMode(p,'retreat',3,'Voin taas liikkua.')
     }
   }
 }
 // Harjoituksella on sama voimavara, tilat, osumat ja eleet kuin muilla kohtaamisilla.
 function spar(p,begin){
   const b=p.spar,n=get(p);
   if(!b||!walkers.includes(p))return '';
   if(!begin){
     if(state(p)!=='conflict')return '';
     setMode(p,'calm',0,'Sovittiin rauha.');n.fear=0;want=null;
     return b.result
   }
   if(!here()||!can(P)||!can(p)||state(p)!=='calm'||!clear(p,P,2.55)||P.dead)return 'Tule lähemmäs ja odota, että kumpikin on valmis.';
   if(!S.emptyHands)return 'Valitse repusta Nyrkit ja potkut.';
   if(n.value<limits.green)return 'Anna harjoitusparin palautua rauhassa.';
   S.people.interrupt?.(p);
   Object.assign(b,{result:'Harjoitus käynnissä',round:b.round+1,guard:0,guards:0,blocks:0,answers:0,hits:0});
   n.clock=1.45;n.lastPlayer=at(P);n.blows=0;p.a=angle(p,P);
   setMode(p,'conflict',0,'Suostuin harjoitukseen.');
   return b.result
 }
 function yieldRound(p){
   const n=get(p);
   if(state(p)==='conflict'&&n.value<=29+12*n.sensitive+6*(1-n.bold)+7*p.doubt){
     setMode(p,'surrender',9,'Voimat vähenevät. Luovutan.');want=null;
     notice=p.name+' luovutti';return true
   }
   return false
 }
 function conflict(p){
   const n=get(p),trust=S.people.trust?.(p)??.3;
   n.trust=trust;n.lastPlayer=at(P);
   const confidence=n.bold*.62+pace(p)*.28+.1*n.skill/4;
   n.fear=min(1,n.sensitive*.6+.32*(1-pace(p))+.23*(1-trust)+n.threat*.28);
   // Sama voimavara voi johtaa useaan eri päätökseen.
   if(n.fear>confidence+.09)setMode(p,'surrender',12,'En usko pärjääväni. Luovutan.');
   else if(n.fear>confidence-.25||trust>.7)setMode(p,'retreat',5,'Haluan irti tästä tilanteesta.');
   else{setMode(p,'conflict',7,'Uskon pärjääväni.');n.clock=.95}
   notice=p.name+' · '+words[state(p)]
 }
 function bindable(p){return walkers.includes(p)&&!p.dead&&!get(p).tied&&['surrender','down'].includes(state(p))}
 function choices(p){
   if(p.offstage||!walkers.includes(p)||!here()||!can(P)||!clear(p,P,2.55))return [];
   if(get(p).tied)return [{id:'release',label:'Vapauta'}];
   const list=[];
   if(bindable(p))list.push({id:'bind',label:'Köysi · sido'});
   if(state(p)==='down')list.push({id:'support',label:'Jää avuksi'});
   else if(state(p)!=='calm')list.push({id:'peace',label:'Päätä konflikti'});
   else list.push({id:'challenge',label:'Haasta · pelikoe'});
   return list
 }
 function act(id,p){
   if(!choices(p).some(o=>o.id===id))return '';
   const n=get(p);
   if(p.spar&&(id==='challenge'||id==='peace'&&state(p)==='conflict'))return spar(p,id==='challenge');
   if(id==='challenge'){
     S.people.interrupt?.(p);conflict(p);
     return notice
   }
   if(id==='bind'||id==='release'){
     n.tied=id==='bind';n.mode='calm';n.until=0;
     n.reason=n.tied?'Olen sidottu.':'Minut vapautettiin.';
     S.people.event?.(p,n.reason);
     gesture={kind:'symbol',age:0,span:.66,hit:.29,target:p,done:true};want=null;
     return p.name+(n.tied?' · sidottu':' · vapautettu')
   }
   if(id==='support'){
     n.rest=0;n.value=min(100,n.value+12);n.pulse=1;
     S.people.support?.(p,'Pelaaja jäi avukseni.');
     return p.name+' · sait annettua apua'
   }
   setMode(p,'calm',0,'Tilanne rauhoittui.');n.fear=0;
   return 'Annat tilaa. Konflikti päättyi.'
 }
 // Välineet käyttävät samaa mittaria kuin muutkin kaupungin pelitapahtumat.
 // Kaupungin testitilanne ei määritä tarinan alkutilannetta.
 function gearHit(f,kind,angle){
   if(!here()||human.has(f)||f.t!=='raato'||f.dead||f.hp<=0||!S.foes.includes(f))return false;
   if(kind==='linko'){
     const n=get(f);
     n.value=max(0,n.value-(32+7*min(4,max(0,skills.linko))));
     n.rest=limits.rest;
     return false
   }
   if(kind!=='puukko')return false;
   reactions.delete(f);strikes.delete(f);
   get(f).value=0;
   Object.assign(f,{dead:true,hp:0,down:angle,fall:0,kx:0,kz:0,mv:0,tm:0,seen:false});
   return true
 }
 function assisted(f){
   // Kukaan ei kuule ryhmän ajatuksia. Apu edellyttää uhkaa ja havaintoa kummastakin.
   for(const p of walkers){
     const n=get(p);
     if(p.offstage||!can(p)||n.danger?.source!==f||!sees(p,f,8)||!sees(p,P,8)||n.seen.has(f))continue;
     n.seen.add(f);
     S.people.support?.(p,'Näin pelaajan pysäyttävän minua huolestuttaneen zombin.');
     n.trust=S.people.trust?.(p)??n.trust;
     notice=p.name+' huomasi avun.'
   }
 }
 function observe(){
   nearby=S.foes.filter(f=>!f.dead&&f.t==='raato'&&f.rise<=.5&&
     (dist(P,f)<12||walkers.some(p=>!p.offstage&&dist(p,f)<9)));
   // Odottava lähtöjoukko ja rauhallisen kävelyn vastustajat ovat tauolla.
   if(S.waitForStart||S.calm)return;
   for(const [i,p] of walkers.entries()){
     if(p.offstage)continue;
     const n=actors[i];
     const f=nearby.filter(q=>can(q)&&q.st!=='stagger'&&sees(p,q,7.8)).sort((a,b)=>dist(p,a)-dist(p,b))[0];
     if(!can(p))continue;
     n.trust=S.people.trust?.(p)??n.trust;
     if(here()&&sees(p,P,7.8))n.lastPlayer=at(P);
     if(f){
       if(n.danger?.source!==f)S.people.event?.(p,'Huomasin zombin.');
       n.danger={...at(f),source:f};n.era=2.7;
       n.threat=min(1,max(.08,1.12-dist(p,f)/7.8));
       if(dist(p,f)<1.16&&!n.pulse&&can(P)){
         n.pulse=1.6;react(p,'stumble',angle(f,p),.9);spend(p,18)
       }
     }
   }
 }
 function around(dir,d,cone=.34){
   if(!here())return [];
   // Pystyssä oleva kelpaa ennen maassa makaavaa.
   const far=p=>dist(P,p)+(reactions.get(p)?.kind==='fall'?.7:0);
   return [...walkers.filter(p=>state(p)==='conflict'),...S.foes.filter(f=>f.t==='raato'&&!f.dead&&dist(P,f)<=d&&can(f))]
     .filter(q=>clear(P,q,d)&&cos(angle(P,q)-dir)>cone).sort((a,b)=>far(a)-far(b))
 }
 const nearest=(dir,d)=>around(dir,d)[0];
 const figureNow=()=>gesture?.keys?T.vector(gesture):S.emptyHands||still<.3?T.settle(body,still):T.loose;
 function input(I){
   const person=S.trip?.inside?S.trip.person:P;
   if(person===P&&!here()){want=null;return}
   if(!can(P)){I.shot=I.fire=null;I.ready=false;want=null;return}
   const shot=I.shot;
   if(shot){
     const key=weapon(),dir=shot.a??person.ta;
     if(key==='empty'||key==='linko'&&nearest(dir,1.75)){
       I.shot=null;I.ready=false;
       if(!S.calm&&!(P.cd>0)){
         if(!gesture)strike(shot,person,dir);
         // Rytmissä annettu seuraava isku odottaa vuoroaan, liian aikainen unohtuu.
         else if(gesture.keys&&!gesture.yielded&&gesture.span-gesture.age<.5)want={shot,person}
       }
     }
   }
   if(gesture?.keys)I.face=gesture.dir
 }
 function strike(shot,person,dir){
   const leg={up:'hyppy',down:'kirves',spin:'kierto'}[shot.move];
   combo=leg?-1:comboLeft>0?(combo+1)%T.combo.length:0;
   const name=leg||T.combo[combo],m=T.moves[name];
   const slow=(1.14-.06*skills.empty)/.9/max(.6,pace(P));
   // Isku kääntyy lähimpään kohteeseen ja askel vie siihen asti. Seinä pysäyttää askeleen.
   const q=person===P?nearest(dir,m.seek):null;
   if(q)dir=angle(P,q);
   gesture=T.start(name,{from:figureNow(),flip:name==='kierto'&&(shot.spinDir??1)>0,slow,dir,step:max(0,combo)});
   if(person===P){
     S.waitForStart=false;
     const go=q?min(m.lunge+.75,max(0,dist(P,q)-.88)):m.lunge;
     gesture.push=go*10
   }
   person.ta=dir;get(P).rest=limits.rest;comboLeft=0
 }
 function land(q,m,a,first){
   const dir=angle(P,q),x=q.x-cos(dir)*.24,z=q.z-sin(dir)*.24;
   const push=m.wide?dir+(a.flip?.6:-.6):dir;
   if(human.has(q)){
     const cost=(18+skills.empty*2)*pace(P)*m.power;
     if(q.spar?.guard){
       q.spar.blocks++;q.spar.guard=0;spend(q,cost*.28);S.people.event(q,'Torjuin. Se vei voimia.');
       notice=q.name+' torjui'
     }else spendHit(q,cost,m,push);
     if(q.spar)yieldRound(q);
     else if(can(q))conflict(q)
   }else{
     q.flash=.72;q.reaction='';q.kx=cos(push)*m.push;q.kz=sin(push)*m.push;
     q.tm=max(q.st==='stagger'?q.tm:0,.68);q.st='stagger';q.seen=true;
     spendHit(q,(22+skills.empty)*m.power,m,push);assisted(q)
   }
   emit('blow',{who:q,move:a.move,step:a.step,first,x,z,y:{jab:1.05,cross:1.05,heijari:1.15,hyppy:.85,kirves:.95,kierto:.95}[a.move],angle:push})
 }
 function spendHit(q,amount,m,dir){
   const last=can(q)&&get(q).value-amount<red;
   react(q,m.fall||last?'fall':'stumble',dir,m.fall?1:last?.9:m.power,{slam:!!m.slam});
   spend(q,amount)
 }
 function action(dt){
   clock+=dt;
   if(!gesture){
     still+=dt;
     if(comboLeft>0&&(comboLeft-=dt)<=0)combo=-1;
     return
   }
   const a=gesture,m=T.moves[a.move],before=a.age;a.age+=dt;
   if(!m){if(a.age>=a.span)gesture=null;return}
   if(a.push&&a.age>a.hit*.12){P.kx+=cos(a.dir)*a.push;P.kz+=sin(a.dir)*a.push;a.push=0}
   if(before<a.hit*.5&&a.age>=a.hit*.5)emit('swing',{move:a.move,step:a.step});
   if(!a.done&&a.age>=a.hit){
     // Osuma näytetään täsmälleen iskun huipussa ruutunopeudesta riippumatta.
     a.done=true;if(dt<.1)a.age=a.hit;
     const list=around(a.dir,1.82,m.wide?0:.34).slice(0,m.wide?3:1);
     list.forEach((q,i)=>land(q,m,a,!i));
     a.met=list.length>0;
     // Kun vastustaja luovuttaa, jonossa ollut isku perutaan.
     if(a.met&&list.every(q=>human.has(q)&&state(q)!=='conflict')){a.yielded=true;want=null}
     emit('peak',{move:a.move,met:a.met,x:P.x+cos(a.dir)*.95,z:P.z+sin(a.dir)*.95,angle:a.dir})
   }
   // Ohi mennyt heijari vie painon mukanaan.
   if(a.done&&!a.met&&a.move==='heijari'&&!a.slip&&a.age>a.hit*1.4){a.slip=true;react(P,'stumble',a.dir,.75)}
   const ready=a.done&&a.age>=a.hit+.55*(a.span-a.hit);
   if(want&&ready||a.age>=a.span){
     body=T.vector(a);still=0;gesture=null;
     comboLeft=m.kind==='hand'?.5:0;
     if(want){
       const {shot,person}=want;want=null;
       if(can(P)&&!S.calm)strike(shot,person,shot.a??person.ta)
     }
   }
 }
 // Kulkijan isku tähdätään näkyvästi, joten sen ehtii väistää.
 function counter(p,n,dt){
   const g=strikes.get(p),b=p.spar;
   if(b){
     if(state(p)!=='conflict'){strikes.delete(p);b.guard=0;return}
     if(yieldRound(p))return;
     const visible=sees(p,P,4.5);
     if(visible){n.lastPlayer=at(P);p.a=angle(p,P)}
     if(!g){
       b.guard=dec(b.guard,dt);
       if(!visible||reactions.has(p)){b.guard=0;return}
       // Yksi puolustautumispäätös ennen kutakin vastausta. Nähty liike aikaistaa päätöstä.
       if(b.guards<=b.answers&&dist(p,P)<2.3&&(gesture?.keys||n.clock<.96)){
         b.guards++;b.guard=.48+.25*n.bold;spend(p,3);
         S.people.event(p,'Suojauduin.');if(yieldRound(p))return
       }
       if(b.guard)return
     }
   }
   if(g){
     g.age+=dt;
     if(!g.done&&g.age>=g.hit){
       g.done=true;n.pulse=.48;
       if(dist(p,P)<2.25&&clear(p,P,2.25)&&can(P)){
         const dir=angle(p,P);
         react(P,'stumble',dir,g.move==='heijari'?1:.7);
         if(b)b.hits++;
         spend(P,(10+n.skill*1.6)*pace(p));
         emit('taken',{who:p,move:g.move,x:P.x,z:P.z,y:1.05,angle:dir})
       }
     }
     if(g.age>=g.span)strikes.delete(p)
   }else if(!n.clock&&state(p)==='conflict'&&!reactions.has(p)&&dist(p,P)<2.1){
     if(b){
       spend(p,8);if(yieldRound(p))return;
       b.answers++;S.people.event(p,'Vastasin harjoitusparille.')
     }
     n.clock=b?2.1:1.5;n.blows=(n.blows||0)+1;
     const name=T.combo[n.blows%3];
     // Reitti ei siirry: kulkija ojentautuu piirrossa pelaajaan asti ja palaa.
     strikes.set(p,T.start(name,{slow:name==='heijari'?1:1.7,gap:min(.9,max(0,dist(p,P)-1.05))}));
     emit('swing',{move:name,step:0,x:p.x,z:p.z})
   }
 }

 function tick(dt){
   const local=S.trip?.local();
   if(local){
     // Pelaajan omat eleet ja lepo jatkuvat. Kadun kohteet pysyvät kadulla.
     recover(P,dt,false);stagger(dt);strikes.clear();
     if(S.trip.inside)action(dt);else gesture=want=null;
     return
   }
   stagger(dt);
   if((sense-=dt)<=0){sense=.2;observe()}
   const danger=!S.waitForStart&&!S.calm&&nearby.some(f=>!f.dead&&can(f)&&f.st!=='stagger'&&clear(P,f,3.8));
   recover(P,dt,here()&&(danger||walkers.some(active)));
   for(const f of nearby)if(states.has(f))recover(f,dt,!S.calm&&(f.st==='wind'||f.st==='chase'));
   for(const p of walkers){
     if(p.offstage)continue;
     const n=get(p);
     n.era=dec(n.era,dt);
     if(!n.era){n.threat=0;n.danger=null}
     if(n.until>0){
       n.until=dec(n.until,dt);
       if(!n.until)setMode(p,'calm',0,'Tilanne rauhoittui.')
     }
     if(state(p)==='conflict'){
       if(!here()||!can(P)||!clear(p,P,3.7))setMode(p,'retreat',3,'Etäisyys kasvoi.');
       if(reactions.get(p)?.kind==='fall')n.clock=max(n.clock,.4)
     }
     if(here())counter(p,n,dt);else strikes.delete(p);
     recover(p,dt,active(p)||(!S.calm&&!S.waitForStart&&n.threat>.34));
     if(!active(p))n.fear=max(0,n.fear-.13*dt)
   }
   if(!here())gesture=want=null;
   action(dt)
 }
 function detail(p){
   const n=get(p),mode=state(p);
   const alarm=max(n.threat*(.48+(n.sensitive??.5)*.55),n.fear);
   const locked=!can(p)||reactions.has(p)||strikes.has(p)||mode==='surrender'||mode==='conflict'&&(!p.spar||!!p.spar.guard);
   const retreat=mode==='retreat'||alarm>.25&&n.danger&&mode==='calm';
   const escape=mode==='retreat'?n.lastPlayer:n.danger?at(n.danger):null;
   const symbol={surrender:'☹',tied:'∞',down:'…',conflict:'!',retreat:'↗'}[mode]||'';
   return {mode,label:words[mode],swing:strikes.has(p),locked,retreat:!!retreat,escape,reason:n.reason,
     factor:pace(p),alarm,symbol,trust:n.trust,danger:n.danger?at(n.danger):null,seen:n.era>2.48,skill:n.skill,
     value:n.value,color:color(n.value)}
 }
 function decorate(p){
   const n=detail(p);
   if(n.symbol||n.alarm>.35){
     p.face=n.mode==='conflict'?'angry':n.locked?'sad':'fear';p.faceLabel='';
     p.symbol=n.symbol||'?'
   }
 }
 function toggleZombie(){
   if(!template||!here())return false;
   if(sample){
     S.foes=S.foes.filter(f=>f!==sample);sample=null;sense=0;
     return true
   }
   const q=[[-1,-5],[2,-4],[-3,-3],[3,0],[0,4]].map(([x,z])=>({x:P.x+x,z:P.z+z}))
     .find(pos=>W.free(pos.x,pos.z,.56)&&W.sight(P,pos)&&walkers.every(p=>p.offstage||dist(p,pos)>1.3));
   if(!q)return false;
   sample={...template,...q,hx:q.x,hz:q.z,id:1000001,uid:'pelikoe',st:'idle',seen:false,tm:0,kx:0,kz:0,ph:0};
   S.foes.push(sample);S.waitForStart=false;S.calm=false;sense=0;return true
 }
 const api={get,can,state,pace,rank,spread,vary,spend,skills,limits,words,color,active,detail,decorate,
    assisted,gearHit,bindable,choices,act,tick,input,spar,toggleZombie,hasSample:()=>!!sample,allowsSample:()=>!!template,
    changeSpace(){gesture=want=null;strikes.clear();still=9;combo=-1},
    react,shape:p=>T.shape(reactions.get(p)),fallen:p=>reactions.get(p)?.kind==='fall',
    reacting:p=>reactions.get(p)?.kind||'',
    // Pelaajan ja kulkijan taisteluasento piirtoa varten. null, kun kädet ovat vapaat.
    figure(p=P){
      if(p!==P){const g=strikes.get(p);return g?T.figure(T.vector(g),g):p.spar?.guard?T.figure(T.guard):null}
      if(gesture&&!gesture.keys)return null;
      if(!gesture&&(!S.emptyHands||still>.8))return null;
      return T.figure(figureNow(),gesture)
    },
    trail(age){return gesture?.keys?T.tip(gesture,age):null},
    // Raskas isku hidastaa askelta, horjahdus samoin.
    get drag(){
      const r=reactions.get(P),m=gesture&&T.moves[gesture.move];
      return min(m?m.drag:1,!r?1:r.kind==='fall'?.15:.55)
    },
    drain:()=>events.splice(0),
    samplePower(p,value){
      if(!human.has(p)||!(here()||p===P&&S.trip?.inside)||p.dead||get(p).tied)return;
      get(p).value=100;spend(p,100-value)
    },
    message(){const text=notice;notice='';return text},
    get gesture(){return gesture},get busy(){return !!gesture}};
 return api
}
const api={create,rules};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.LautturiToiminta=api
})(globalThis);
