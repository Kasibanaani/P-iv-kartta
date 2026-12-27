/* Hiekkalaatikon valitsin, pelin aikaiset tapahtumat ja pysäytetty tilannearvio. */
(function(root){
'use strict';
const {plans}=root.LautturiKoe;
const url=(city,id,seat=0)=>'?tila=hiekkalaatikko&kaupunki='+city+'&koe='+id+'&paikat='+seat;
const fireNext=['fire','grow','out'],fireNames=['Sytytä tuli','Voimista tulta','Sammuta tuli'];
const labels={fire:'Tuli syttyy',grow:'Tuli voimistuu',east:'Pamaus idässä'};
function picker({list,start,city,el,button}){
 const grid=el('div','','planGrid'),desc=el('p','');
 grid.setAttribute('role','group');grid.setAttribute('aria-label','Tilanne');
 desc.setAttribute('aria-live','polite');
 let choice='arki';
 function show(id){
   choice=id;
   for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.plan===id));
   desc.textContent=plans[id].intro+' Tutki pysäyttää ajan ja näyttää, mitä kukin huomasi.'
 }
 for(const [id,p] of Object.entries(plans))button(p.name,()=>show(id),'',grid).dataset.plan=id;
 list.append(el('small','Tilanne'),grid,desc);
 start.textContent='Aloita koe';start.onclick=()=>location.replace(url(city(),choice));
 show(choice)
}
function attach({S,run,el,button,menu,body,panel,resume,say,street,cancel,bar,sound,motion}){
 const model=S.people,plan=plans[run.koe];
 const tools=el('div','','koeTools'),status=document.getElementById('status');
 tools.setAttribute('role','group');tools.setAttribute('aria-label','NPC-kokeilu');
 status.prepend(tools);
 let current=0,previous=-1,lastSound=-1;
 function trigger(kind){
   if(!street())return;
   cancel();
   if(model.signal(kind))say(model.inspect().log[0].text,1300);
   update()
 }
 const bang=button('Pamaus',()=>trigger('east'),'',tools);
 bang.id='koeBang';bang.setAttribute('aria-label','Pamaus idässä');
 const fire=button('',()=>trigger(fireNext[model.scene().fire]),'',tools);fire.id='koeFire';
 const read=button('Tutki',()=>{if(street()){cancel();inspect()}},'',tools);read.id='koeRead';
 function update(){
   const visible=street();
   tools.hidden=!visible;
   bar.classList.toggle('koeActive',visible);
   const v=model.scene();
   if(v.fire!==previous){
     previous=v.fire;fire.textContent=['Tuli','Tuli +','Pois'][v.fire];
     fire.setAttribute('aria-label',fireNames[v.fire])
   }
   if(v.pulse&&v.pulse.tick!==lastSound){
     lastSound=v.pulse.tick;sound(v.pulse)
   }
 }
 function inspect(index=current){
   current=index;
   const data=model.inspect(),people=data.people,p=people[current];
   menu('NPC-kokeilu · '+data.time.toFixed(1).replace('.',',')+' s',plan.name);
   panel.classList.add('koePanel');
   const add=(tag,txt,cls='')=>{const e=el(tag,txt,cls);body.append(e);return e};
   const row=()=>add('div','','koeRow');
   const first=row();
   button('Jatka',resume,'primary',first);
   button('Sama alusta',()=>location.replace(url(run.city,run.koe,run.seat)),'',first).id='koeRestart';
   const tabs=row();
   people.forEach((q,i)=>{
     const b=button(q.name,()=>{inspect(i);body.querySelector('[aria-pressed=true]').focus({preventScroll:true})},'',tabs);
     b.dataset.actor=i;b.style.setProperty('--coat',q.color);b.setAttribute('aria-pressed',String(i===current))
   });
   const winner=p.options[0],step=p.help?'Yhdessä vielä '+p.help+' s':p.speed?'Liikkuu':'Paikallaan';
   const summary=add('article','','koeRead');
   summary.style.setProperty('--coat',p.color);
   summary.append(el('small',p.name+' · '+step),el('strong',p.activity),el('p',winner.name+' · '+winner.why));
   const field=(title,text,host=body)=>{
     const line=el('p','');line.append(el('b',title+'  '),document.createTextNode(text));host.append(line)
   };
   field('Havainto',p.notice.join(' · ')||'Ei tuoretta havaintoa.');
   field('Tulkinta',p.beliefs.join(' '));
   const bars=add('div','','koeMeters');
   for(const [key,name] of [['surprise','Yllätys'],['fear','Pelko'],['threat','Uhka'],['capacity','Koettu kyky'],['doubt','Epävarmuus'],['player','Luottamus sinuun']]){
     const v=key==='player'?p.trust[3]:p[key],box=el('div',''),scale=el('i','');
     box.append(el('span',name),el('b',String(v)),scale);scale.style.width=v+'%';bars.append(box)
   }
   if(p.power)field('Voimavarat',Math.floor(p.power.value)+'/100 · '+p.power.label+' · taito '+(p.power.skill+1)+'/5');
   field('Tehtävä',p.job+'. '+p.trait);
   field('Luottamus',people.map((q,i)=>i===index?'':q.name+' '+p.trust[i]).filter(Boolean).join(' · '));
   add('h3','Mitä '+p.name+' teki');
   field('Käyntejä työpisteillä',String(p.visits));
   for(const m of p.steps)field(m.time+' s',m.text);
   add('h3','Valinnan painot');
   for(const o of p.options){
     const line=add('div','','koeChoice');line.append(el('b',String(o.score)),el('span',o.name+' · '+o.why))
   }
   add('p','Suurin paino voittaa. Jatkaminen saa pienen edun. Painot ovat pisteitä. Arviot ja luottamus ovat asteikolla 0–100.','muted');
   add('h3','Henkilökohtainen muisti');
   for(const m of p.memory)field(m.time+' s',m.text);
   add('h3','Päätökset uusimmasta alkaen');
   for(const m of p.history){
     const d=add('details','');
     d.append(el('summary',m.time+' s  ·  '+m.text));
     field('Havainto',m.seen||'Ei uutta.',d);field('Tulkinta',m.belief,d);field('Peruste',m.why,d);
     field('Pelko',m.fear+' · Yllätys '+m.surprise,d);
     if(m.next)field('Toinen vaihtoehto',m.next,d)
   }
   add('h3','Aukiolla tapahtui');
   for(const x of data.log)field(x.time+' s',x.text);
   if(!data.log.length)add('p','Aukiolla on rauhallista.');
   for(const [time,kind] of data.events)field('Tulossa '+time+' s',labels[kind]);
   add('h3','Kokeile toisin');
   add('p','Muuta tulta tai laukaise pamaus. Peli jatkuu heti. Tulen muuttaminen peruu ajastetut palon muutokset.','muted');
   const controls=row();
   for(const [kind,text] of [['west','Pamaus lännessä'],['east','Pamaus idässä'],[fireNext[data.fire],fireNames[data.fire]]]){
     const b=button(text,()=>{resume();trigger(kind)},'',controls);
     b.disabled=!!(S.trip?.local()||S.car?.riding()||S.trip?.cycling())
   }
   const again=row();
   button('Vaihda tehtävät',()=>location.replace(url(run.city,run.koe,(run.seat+1)%3)),'',again).id='koeSwap';
   button('Jatka',resume,'primary',again);
   add('p','Tehtävien vaihto siirtää jokaisen eri lähtöpaikalle. Luonne ja lähtömuistot seuraavat mukana. Uusi koe alkaa alusta.','muted');
   for(const [id,scenario] of Object.entries(plans))if(id!==run.koe)
     button('Aloita · '+scenario.name,()=>location.replace(url(run.city,id,run.seat)));
   body.scrollTop=0;first.firstChild.focus({preventScroll:true})
 }
 // Näytä vain pelaajan näkemiä kohteita. Tutki-ruutu on erillinen kokeen tarkkailunäkymä.
 function draw(c,pos){
   const {refuge,burn,fire,time,pulse}=model.scene();
   const visible=q=>Math.hypot(S.P.x-q.x,S.P.z-q.z)<15&&S.W.sight(S.P,q);
   c.save();c.textAlign='center';c.textBaseline='middle';
   if(visible(refuge)){
     const [x,y]=pos(refuge.x,refuge.z);
     c.beginPath();c.ellipse(x,y,27,12,0,0,2*Math.PI);c.fillStyle='#153f42ce';c.fill();
     c.strokeStyle='#7edcca';c.lineWidth=1.5;c.stroke();
     c.fillStyle='#ccfff2';c.font='bold 11px system-ui';c.fillText('Katos',x,y)
   }
   if(fire&&visible(burn)){
     const [x,y]=pos(burn.x,burn.z,.15),size=fire===2?1.32:.88,t=motion()?time:0;
     c.save();c.translate(x,y);c.scale(size,size);
     const glow=c.createRadialGradient(0,-7,3,0,-7,34);
     glow.addColorStop(0,'#ffb541cc');glow.addColorStop(1,'#ff600000');c.fillStyle=glow;c.fillRect(-34,-41,68,68);
     for(const i of [-1,1,0]){
       const u=i*7,k=20+6*Math.cos(8*t+i*3)+(i?0:9);
       c.fillStyle=i?'#ff7e38':'#ffdc68';c.beginPath();c.moveTo(u-7,0);
       c.quadraticCurveTo(u-11,-9,u+5*Math.sin(6*t+i),-k);c.quadraticCurveTo(u+14,-4,u+5,1);
       c.quadraticCurveTo(u,4,u-7,0);c.fill()
     }
     c.restore()
   }
   if(pulse&&visible(pulse)){
     const [x,y]=pos(pulse.x,pulse.z,.42);
     c.globalAlpha=1-pulse.age/1.3;c.lineWidth=2.4;c.strokeStyle='#ffcf72';
     c.beginPath();c.arc(x,y,motion()?9+pulse.age*36:23,0,Math.PI*2);c.stroke();
     c.font='bold 12px system-ui';c.fillStyle='#fff4c9';c.fillText('PAM',x,y)
   }
   c.restore()
 }
 // Nimi ja ilme saavat etusijan ahtaassa kohdassa. Teon näkee aina myös Tutki-valikosta.
 function captions(c,spots,w,top,map){
   c.save();c.font='600 11px system-ui';c.textAlign='center';c.textBaseline='middle';
   const drawn=[];
   for(const {n,x,y,r} of spots){
     if(n.action.id==='state')continue;
     const text=model.activity(n),half=Math.ceil(c.measureText(text).width/2)+6;
     const u=Math.max(half+3,Math.min(w-half-3,x)),v=y-r-25;
     if(v<top+84||(map&&v<map.bottom+12&&u+half>map.left&&u-half<map.right))continue;
     if(spots.some(o=>o.n!==n&&Math.abs(o.x-u)<half+22&&Math.abs(o.y-v)<o.r+24))continue;
     if(drawn.some(o=>Math.abs(o.u-u)<o.half+half+2&&Math.abs(o.v-v)<20))continue;
     c.beginPath();c.roundRect(u-half,v-9,half*2,18,6);
     c.fillStyle='#07151eeb';c.fill();
     c.fillStyle='#fff9e9';c.fillText(text,u,v);
     drawn.push({u,v,half})
   }
   c.restore()
 }
 return {update,inspect,draw,captions}
}
root.LautturiKoeUI={picker,attach}
})(globalThis);
