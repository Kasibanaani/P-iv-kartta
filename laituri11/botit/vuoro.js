/* Hiekkalaatikon työpisteet ja harjoitus. Koe.js havainnoi, pisteyttää ja liikuttaa.
   Vaihe vaihtuu vain toteutuneesta teosta. Ei selainta eikä omaa pelikelloa. */
(function(root){
'use strict';
const plans={
 kaksin:{name:'Ihminen vastaan ihminen',intro:'Haasta aloittaa harjoituksen. Napauta tai pyyhkäise nopeasti oikealla. Rauha päättää ottelun.',events:[]},
 jengi:{name:'Jengikohtaaminen',intro:'Vuoro-jengin on vietävä kolme pakettia katokselle. Kuka vastaa avunpyyntöön? Kokeile pamausta.',events:[]},
 katu:{name:'Elävä katu',intro:'Seuraa kolmea toimitusta saapumisesta lähtöön. Voit pysyä paikallasi tai keskeyttää työrauhan.',events:[]}
};
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const items=['Leipäkori','Posti','Työkalut'];
function setup(id,seat,actors,place){
 if(id==='kaksin'){
   const p=actors[(seat+1)%3];
   actors.splice(0,actors.length,p);
   Object.assign(p,place(0,-2.24),{a:Math.PI/2,job:{name:'Yhteinen harjoitus'},
     spar:{result:'Odottaa haastetta',round:0,guards:0,answers:0,blocks:0,hits:0}});
   return
 }
 if(id!=='jengi'&&id!=='katu')return;
 const group=id==='jengi';
 for(const p of actors){
   const role=(p.i+seat)%3;
   const at=points=>place(...points[role]);
   const start=at(group?[[-4.65,-2.28],[-.1,-3.5],[3.25,-1.72]]:[[-7.7,-1.55],[-10.25,-3.42],[-13.6,-.68]]);
   const from=at(group?[[-2.85,-1.4],[-2.45,-3.28],[-1.3,-1.58]]:[[-2.7,-1.42],[.42,-3.42],[-2.95,-2.85]]);
   const to=at(group?[[4.28,-2.15],[3.58,-3.44],[3.25,-1.1]]:[[3.48,-.95],[-3.62,-2.95],[2.68,-3.24]]);
   const local=[0,2,1][p.i]===role;
   p.job={name:items[role]+' · '+(group?'Vuoron yhteinen kuorma':['torille','kioskille','pajalle'][role]),help:'Auta toimituksessa'};
   Object.assign(p,start,{a:group&&role?Math.PI:0,work:{role,group,local,from,to,
     exit:place(-14.8,[-1.83,-3.28,.16][role]),phase:0,hands:0,heard:null,ready:!group||role===0,
     progress:0,distance:0,loaded:false,delivered:false,report:'',wait:0}});
   if(group)p.group='Vuoro'
 }
}
// Vuoron merkki kuuluu vain lähelle. Tunnettu ääni ja nähty työ johtavat eri päätelmiin.
function perceive(p,actors,sees,tick,hz,recall){
 const w=p.work;
 if(!w?.group||w.ready)return;
 // Vierestä nähty auttaja voi välittää merkin, vaikka itse kutsu meni ohi.
 const caller=actors.find(q=>q.work.role===0);
 const peer=actors.find(q=>q!==p&&q!==caller&&q.group===p.group&&!q.offstage&&q.work.loaded&&sees(p,q));
 if(!w.heard&&caller.group===p.group&&caller.work.called!=null&&!caller.offstage){
   const seen=sees(p,caller)&&caller.work.loaded;
   const heard=tick-caller.work.called<2*hz&&dist(p,caller)<6.5;
   if(seen||heard){
     const trust=p.trust[caller.i];
     w.heard={i:caller.i,name:caller.name,trust,seen,time:tick};
     w.report=caller.name+(seen?' nosti korin. Näin merkin.':' kutsui. Kuulin äänen.');
     p.notice.push(w.report);recall(p,w.report)
   }
 }
 if(peer&&!w.heard?.seen){
   w.heard={i:peer.i,name:peer.name,trust:p.trust[peer.i],seen:true,time:tick};
   w.report=peer.name+' auttaa jo. Näin kuorman.';p.notice.push(w.report);recall(p,w.report)
 }
 // Jos merkkiä ei tullut, käy katsomassa noutopaikkaa ja poistu lopulta tyhjin käsin.
 w.checking=tick>=hz*8;
 if(w.checked>=hz*8){
   w.ready=true;w.phase=3;w.report='En saanut varmistusta. Lähden ilman kuormaa.';recall(p,w.report);
   return
 }
 if(w.heard){
   const h=w.heard;
   if(!h.seen&&sees(p,caller)&&caller.work.loaded){h.seen=true;recall(p,'Näen nyt myös kantajan.')}
   const delay=.35+(1-h.trust)*2.1+(w.local?0:.55);
   if((tick-h.time)/hz>=delay&&(h.seen||h.trust>.5)&&p.doubt<.55){
     w.ready=true;w.report=h.name+(h.seen?' kantoi jo. Autan.':' kutsui. Luotan häneen ja autan.');
     recall(p,w.report)
   }
 }
}
function offer(p,add,score,info,player){
 const w=p.work;
 if(p.spar){
   const fight=info?.mode==='conflict';
   const q=p.playerSeen?player:p.friends[3];
   const name=fight?(p.spar.guard?'Puolustautuu':info.swing?'Vastaa':q&&dist(p,q)>1.45?'Lähestyy':'Seuraa liikettä'):p.spar.round?'Harjoitus ohi':'Odottaa haastetta';
   add('spar',name,1.5,fight?'Yhteinen harjoitus on käynnissä.':p.spar.result,q,1.42,fight&&!info.locked?1.36:0);
   return
 }
 const why=w.local?'Tunnen tämän reitin.':'Etsin oikeaa pistettä.';
 if(!w.ready){
   const h=w.heard;
   const reason=!h?'Odotan oman ryhmän merkkiä.':h.trust>.5?'Luotan tuttuun, odotan että reitti on selvä.':'Varmistan ensin, kuka kutsui.';
   p.beliefs.unshift(reason);
   if(w.checking){add('check','Tarkistaa noutopaikan',score,reason,w.from,.48,1.28);return}
   add('listen',h?'Varmistaa kutsun':'Odottaa merkkiä',score,reason,w.from,0,0);return
 }
 if(w.group&&w.report)p.beliefs.unshift(w.report);
 const name=['Noutoon','Toimittaa','Toimitettu','Poistuu','Poistunut'][w.phase];
 const q=[w.from,w.to,null,w.exit,null][w.phase];
 add('shift',name,score+(p.helped?.1:0),w.phase===2?'Toimitus on perillä.':w.phase>=3?(w.delivered?'Työ on tehty.':w.report):why,
   q,.48,w.phase===3?1.6:w.local?1.54:1.29)
}
function run(p,tick,hz,record,recall){
 const w=p.work;
 if(!w)return;
 w.hands=0;
 if(p.action.id==='check'&&p.arrived)w.checked=(w.checked||0)+1;
 if(p.action.id!=='shift'||p.offstage)return;
 if(w.phase===2){
   if(++w.wait>=hz*1.4)w.phase=3;
   return
 }
 if(!p.arrived||!p.action.target)return;
 const target=[w.from,w.to,null,w.exit][w.phase];
 if(target!==p.action.target)return;
 if(w.phase===3){
   w.phase=4;p.offstage=true;p.speed=0;
   record(p.name+' poistui aukiolta.');return
 }
 p.a=Math.atan2(target.z-p.z,target.x-p.x);
 w.hands=1;
 w.progress+=(p.helped?1.55:1)/(hz*(w.local?1.15:1.8));
 if(w.progress<1)return;
 w.progress=0;w.hands=0;p.visits++;
 if(!w.phase){
   w.loaded=true;w.phase=1;record(p.name+' nouti tavaran · '+items[w.role]);
   if(w.group&&w.role===0){
     w.called=tick;w.report='Kutsuin muut avuksi.';recall(p,w.report);record(p.name+' kutsui Vuoron muita jäseniä.')
   }
 }else{
   w.loaded=false;w.phase=2;w.delivered=true;w.finished=tick/hz;
   record(p.name+' toimitti tavaran · '+items[w.role]);recall(p,'Toimitus on valmis.');
   if(w.heard)p.trust[w.heard.i]=Math.min(1,p.trust[w.heard.i]+.08)
 }
}
// Sama sijainti piirtoon ja kokeen mittaukseen. Valmis kuorma jää perille.
function parcel(p){
 const w=p.work;
 if(w.delivered)return {...w.to,y:.18};
 const lift=w.hands?w.loaded?1-w.progress:w.progress:w.loaded?1:0;
 const start=w.loaded?w.to:w.from;
 return {x:start.x+(p.x+.38*Math.cos(p.a)-start.x)*lift,
   z:start.z+(p.z+.38*Math.sin(p.a)-start.z)*lift,y:.18+lift*.76}
}
function describe(p){
 const w=p.work,b=p.spar;
 if(b)return {role:'Harjoituspari',result:b.result,
   detail:'Vastauksia '+b.answers+' · suojauksia '+b.guards+' · torjuntoja '+b.blocks+' · osumia pelaajaan '+b.hits};
 if(!w)return null;
 return {role:(w.group?'Vuoro · ':'')+(w.local?'Tuttu kortteli':'Ensimmäinen vuoro täällä'),
   result:(w.delivered?'Toimitettu '+w.finished.toFixed(1)+' s':w.loaded?'Tavara mukana':p.offstage?'Toimitus jäi tekemättä':'Ei vielä noudettu')+(p.offstage?' · poistunut':''),
   detail:'Kuljettu matka '+w.distance.toFixed(1)+' m'+(w.report?' · '+w.report:'')}
}
const api={plans,setup,perceive,offer,run,parcel,describe};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LautturiVuoro=api
})(globalThis);
