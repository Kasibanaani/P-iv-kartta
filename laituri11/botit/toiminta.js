/* Molempien kaupunkitilojen pelisäännöt. Nämä arvot elävät vain käynnissä olevassa retkessä. */
(function(root){
'use strict';
const {max,min,hypot,cos,atan2}=Math;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),angle=(a,b)=>atan2(b.z-a.z,b.x-a.x);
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
   n.skill=[2,4,1][i%3];return n
 });
 let sense=0,gesture=null,notice='',sample=null,nearby=[];
 const setMode=(p,mode,seconds,reason)=>{
   const n=get(p);
   n.mode=mode;n.until=seconds;n.reason=reason;
   if(mode==='retreat'&&!n.lastPlayer)n.lastPlayer=at(p);
   if(p!==P&&human.has(p))S.people.event?.(p,words[mode]+' · '+reason);
 };
 function spend(p,amount){
   const n=get(p);
   if(!can(p)||!(amount>0))return false;
   n.value=max(0,n.value-amount);n.rest=limits.rest;
   if(!can(p)){
     n.mode='calm';n.until=0;
     if(p===P){
       gesture=null;S.attack=S.want=S.aim=null;P.kx=P.kz=0;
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
   if(!walkers.includes(p)||!here()||!can(P)||!clear(p,P,2.55))return [];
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
   if(id==='challenge'){
     S.people.interrupt?.(p);conflict(p);
     return notice
   }
   if(id==='bind'||id==='release'){
     n.tied=id==='bind';n.mode='calm';n.until=0;
     n.reason=n.tied?'Olen sidottu.':'Minut vapautettiin.';
     S.people.event?.(p,n.reason);
     gesture={kind:'symbol',age:0,span:.66,target:p,done:true};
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
 function assisted(f){
   // Kukaan ei kuule ryhmän ajatuksia. Apu edellyttää uhkaa ja havaintoa kummastakin.
   for(const p of walkers){
     const n=get(p);
     if(!can(p)||n.danger?.source!==f||!sees(p,f,8)||!sees(p,P,8)||n.seen.has(f))continue;
     n.seen.add(f);
     S.people.support?.(p,'Näin pelaajan pysäyttävän minua huolestuttaneen zombin.');
     n.trust=S.people.trust?.(p)??n.trust;
     notice=p.name+' huomasi avun.'
   }
 }
 function observe(){
   nearby=S.foes.filter(f=>!f.dead&&f.t==='raato'&&f.rise<=.5&&
     (dist(P,f)<12||walkers.some(p=>dist(p,f)<9)));
   // Odottava lähtöjoukko ja rauhallisen kävelyn vastustajat ovat tauolla.
   if(S.waitForStart||S.calm)return;
   for(const [i,p] of walkers.entries()){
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
         n.pulse=1.6;spend(p,18)
       }
     }
   }
 }
 function nearest(dir,d){
   if(!here())return;
   return [...walkers.filter(p=>state(p)==='conflict'),...S.foes.filter(f=>f.t==='raato'&&!f.dead&&dist(P,f)<=d&&can(f))]
     .filter(q=>clear(P,q,d)&&cos(angle(P,q)-dir)>.34).sort((a,b)=>dist(a,P)-dist(b,P))[0]
 }
 function input(I){
   const person=S.trip?.inside?S.trip.person:P;
   if(person===P&&!here())return;
   if(!can(P)){I.shot=I.fire=null;I.ready=false;return}
   const shot=I.shot;
   if(!shot)return;
   const key=weapon(),dir=shot.a??person.ta;
   if(key!=='empty'&&!(key==='linko'&&nearest(dir,1.75)))return;
   I.shot=null;I.ready=false;
   if(gesture||P.cd>0||S.calm)return;
   const kick=shot.move==='up'||shot.move==='down'||shot.move==='spin';
   const span=(kick ? .73:.56)*(1.14-.06*skills.empty)/max(.6,pace(P));
   gesture={kind:kick?'kick':'hand',age:0,span,dir,done:false};
   if(person===P)S.waitForStart=false;
   person.ta=dir;get(P).rest=limits.rest
 }
 function action(dt){
   if(!gesture)return;
   const a=gesture;a.age+=dt;
   if(!a.done&&a.age>=a.span*.44){
     a.done=true;
     const q=nearest(a.dir,1.82);
     if(q){
       if(human.has(q)){
         spend(q,(18+skills.empty*2)*pace(P));
         if(can(q))conflict(q)
       }else{
         q.tm=max(q.st==='stagger'?q.tm:0,.68);q.st='stagger';q.seen=true;
         spend(q,22+skills.empty);assisted(q)
       }
     }
   }
   if(a.age>=a.span)gesture=null
 }

 function tick(dt){
   const local=S.trip?.local();
   if(local){
     // Pelaajan omat eleet ja lepo jatkuvat. Kadun kohteet pysyvät kadulla.
     recover(P,dt,false);
     if(S.trip.inside)action(dt);else gesture=null;
     return
   }
   if((sense-=dt)<=0){sense=.2;observe()}
   const danger=!S.waitForStart&&!S.calm&&nearby.some(f=>!f.dead&&can(f)&&f.st!=='stagger'&&clear(P,f,3.8));
   recover(P,dt,here()&&(danger||walkers.some(active)));
   for(const f of nearby)if(states.has(f))recover(f,dt,!S.calm&&(f.st==='wind'||f.st==='chase'));
   for(const p of walkers){
     const n=get(p);
     n.era=dec(n.era,dt);
     if(!n.era){n.threat=0;n.danger=null}
     if(n.until>0){
       n.until=dec(n.until,dt);
       if(!n.until)setMode(p,'calm',0,'Tilanne rauhoittui.')
     }
     if(state(p)==='conflict'){
       if(!here()||!can(P)||!clear(p,P,3.7))setMode(p,'retreat',3,'Etäisyys kasvoi.');
       else if(!n.clock&&dist(p,P)<2.1){
         n.clock=1.5;n.pulse=.48;
         spend(P,(10+n.skill*1.6)*pace(p))
       }
     }
     recover(p,dt,active(p)||(!S.calm&&!S.waitForStart&&n.threat>.34));
     if(!active(p))n.fear=max(0,n.fear-.13*dt)
   }
   if(!here())gesture=null;
   action(dt)
 }
 function detail(p){
   const n=get(p),mode=state(p);
   const alarm=max(n.threat*(.48+(n.sensitive??.5)*.55),n.fear);
   const locked=!can(p)||mode==='surrender'||mode==='conflict';
   const retreat=mode==='retreat'||alarm>.25&&n.danger&&mode==='calm';
   const escape=mode==='retreat'?n.lastPlayer:n.danger?at(n.danger):null;
   const symbol={surrender:'☹',tied:'∞',down:'…',conflict:'!',retreat:'↗'}[mode]||'';
   return {mode,label:words[mode],locked,retreat:!!retreat,escape,reason:n.reason,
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
     .find(pos=>W.free(pos.x,pos.z,.56)&&W.sight(P,pos)&&walkers.every(p=>dist(p,pos)>1.3));
   if(!q)return false;
   sample={...template,...q,hx:q.x,hz:q.z,id:1000001,uid:'pelikoe',st:'idle',seen:false,tm:0,kx:0,kz:0,ph:0};
   S.foes.push(sample);S.waitForStart=false;S.calm=false;sense=0;return true
 }
 const api={get,can,state,pace,rank,spread,vary,spend,skills,limits,words,color,active,detail,decorate,
    assisted,bindable,choices,act,tick,input,toggleZombie,hasSample:()=>!!sample,allowsSample:()=>!!template,
    changeSpace(){gesture=null},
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
