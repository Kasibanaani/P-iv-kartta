// modet10.cjs antaa samat kaupungit, ajoneuvot ja kytkennät kuin pelin aloitus.
'use strict';
const assert=require('node:assert/strict');
const turn=require('../botit/vuoro.js');
module.exports=({city,id,attach,M,data})=>{
 function start(koe,seat){
   const s=city.create();
   attach(city,s,M.read('?tila=hiekkalaatikko&kaupunki='+id+'&koe='+koe+'&paikat='+seat),data);
   return s
 }
 function deliveries(koe,seat,noise=false){
   const s=start(koe,seat),team=koe==='jengi',all=s.walkers;
   const leader=all.find(p=>p.work.role===0);
   const paths=all.map(p=>({p,x:p.x,z:p.z,d:0,up:0,down:0,carried:0}));
   assert.equal(all.filter(p=>p.work.local).length,1);
   if(!team)assert(all.every(p=>p.x<s.P.x-7));
   for(let i=0;i<48*20;i++){
     if(noise&&i===45)s.people.signal('east');
     s.voima.tick(.05);s.people.step(.05);
     for(const g of paths){
       const {p}=g,w=p.work,dist=city.DIST(g,p);
       assert(dist<.15);g.d+=dist;g.x=p.x;g.z=p.z;
       assert.equal(s.voima.state(p),'calm');
       if(!p.offstage){
         assert(s.W.free(p.x,p.z,.36));
         assert(all.every(q=>q===p||q.offstage||city.DIST(p,q)>=.77))
       }
       if(team&&p!==leader&&leader.work.called==null)assert(!w.ready&&!w.loaded&&!w.delivered);
       if(w.hands){
         assert(city.DIST(p,w.loaded?w.to:w.from)<=1.051);
         if(w.loaded)g.down++;else g.up++
       }
       if(w.loaded){assert(g.up>10);g.carried+=dist}
       const item=s.people.parcel(p);
       if(w.delivered){
         assert(g.down>10&&g.carried>2);
         assert.equal(city.DIST(item,w.to),0)
       }else if(!w.hands)assert(w.loaded?city.DIST(item,p)<.4:city.DIST(item,w.from)===0);
       if(p.offstage)assert(w.delivered&&p.x<s.P.x-12)
     }
   }
   for(const {p,d} of paths){
     const w=p.work;
     assert(p.offstage&&p.visits===2&&w.finished>0,id+' '+koe+' '+p.name);
     assert(d>20&&Math.abs(w.distance-d)<.001);
     if(team&&p!==leader)assert(w.heard&&p.trust[w.heard.i]>w.heard.trust);
     assert.deepEqual(s.voima.choices(p),[])
   }
   assert(s.people.inspect().people.every(p=>p.gone&&p.activity==='Poistunut'&&p.steps.some(a=>a.text==='Purkaa kuormaa')));
   return paths.map(({p,d})=>[p.work.finished,Math.round(d*10)/10])
 }
 const pairs=new Set();
 for(let seat=0;seat<3;seat++){
   for(const koe of ['katu','jengi']){
     const result=deliveries(koe,seat);
     if(!seat)assert.deepEqual(deliveries(koe,seat),result);
     if(koe==='jengi')assert.notDeepEqual(deliveries(koe,seat,true),result);
     console.log(id,koe,seat,'· toimitusaika (s) ja koko matka (m)',result)
   }
   const s=start('kaksin',seat),p=s.walkers[0],v=s.voima;
   const step=()=>{s.step(1/60,{});s.people.step(1/60)};
   pairs.add(p.name);
   for(let i=0;i<120;i++)step();
   assert.equal(p.spar.answers,0);assert.equal(v.get(s.P).value,100);
   const from=city.DIST(s.P,p);
   assert.match(v.spar(p,true),/käynnissä/);
   for(let i=0;i<240&&!v.detail(p).swing;i++)step();
   assert(v.figure(p)&&p.spar.answers===1&&city.DIST(s.P,p)<from);
   v.spar(p,false);
   for(let i=0;i<100;i++)step();
   assert.equal(v.state(p),'calm');assert.equal(v.get(s.P).value,100);
   v.spar(p,true);s.P.x+=4.5;step();
   assert.equal(v.state(p),'retreat');
   const live=start('kaksin',seat),r=live.walkers[0],power=live.voima;
   power.spar(r,true);
   for(let i=0;i<18*60&&power.state(r)==='conflict';i++){
     if(i>20&&i%44===0)power.input({shot:{move:'left'}});
     live.step(1/60,{});live.people.step(1/60)
   }
   assert(r.spar.guards>0&&r.spar.blocks>0&&r.spar.answers>0);
   assert.equal(power.state(r),'surrender');assert(power.can(r)&&power.get(r).value<50)
 }
 assert.equal(pairs.size,3);
 // Sama joukko, mutta kutsu on oman havaintokentän ulkopuolella.
 const [a,b,c]=start('jengi',0).walkers;
 a.work.called=0;a.work.loaded=true;a.x=c.x+11;
 const look=(tick,see=()=>false)=>turn.perceive(c,[a,b,c],see,tick,20,()=>{});
 look(1);assert(!c.work.heard&&!c.work.ready);
 a.x=c.x+2;look(2);look(90);assert(c.work.heard&&!c.work.ready);
 b.work.loaded=true;look(92,(p,q)=>q===b);look(160);
 assert(c.work.ready&&c.work.heard.i===b.i);
 // Ilman kutsua ei synny kuittausta, vaikka odottaja käy paikalla.
 const missing=start('jengi',0),[sender,...rest]=missing.walkers;
 sender.group='Toinen';
 for(let i=0;i<40*20;i++){missing.voima.tick(.05);missing.people.step(.05)}
 assert(rest.every(q=>q.offstage&&!q.work.delivered&&!q.work.heard));
 console.log(id,'· oma havainto, ryhmän merkki, toisto, puolustus, luovutus, rauha ja poistuminen OK')
}
