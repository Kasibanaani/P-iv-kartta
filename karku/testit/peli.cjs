'use strict';
// Maailma ja logiikka ilman selainta. Kaikki luetaan julkaistavasta index.html:stä.
const assert=require('node:assert/strict');
const {Maa,Karku,maailma,pilot,quiet,page,blocks}=require('./lataa.cjs');
const {abs,round,hypot,atan2,sin,cos,PI,max,min}=Math,{wrap}=Maa,h=Karku.step;
const tests=[],test=(name,f)=>tests.push([name,f]);
const only=process.env.OSA;
const run=(g,s,c=quiet,each)=>{for(let i=0;i<Math.round(s/h);i++){Karku.advance(g,h,typeof c==='function'?c(g):c);if(each&&each(g)===false)break}return g};
const empty=(mode='vapaa')=>{const g=Karku.fresh(mode,0);g.zombies=[];return g};
const put=(g,road,s,v=0,e=0)=>{const q=Maa.lineY(Maa.roads[road].line,s),b=g.bike;b.x=q.x+q.dz*e;b.z=q.z-q.dx*e;b.y=Maa.ground(b.x,b.z);b.yaw=atan2(q.dx,q.dz);b.v=v;Object.assign(g.boy,{x:b.x,y:b.y,z:b.z,yaw:b.yaw,look:b.yaw});return g};

test('sivu: ei ulkoisia osoitteita, ei emojeja',()=>{
  assert.equal(blocks.length,5);
  assert.doesNotMatch(page.replace(/http:\/\/www\.w3\.org\/2000\/svg/g,''),/https?:\/\//);
  assert.doesNotMatch(page,/\p{Extended_Pictographic}/u);
  assert.doesNotMatch(page,/P_koe/);
});
test('maailma: korkeus on jatkuva ja tiet ajettavia',()=>{
  for(const r of Maa.roads){
    let worst=0;for(let i=1;i<r.line.length;i++){const a=r.line[i-1],b=r.line[i];worst=max(worst,abs(b.y-a.y)/hypot(b.x-a.x,b.z-a.z))}
    assert.ok(worst<(r.id===3?.75:.36),r.name+' jyrkkyys '+worst.toFixed(2));
  }
  for(let i=0;i<4000;i++){const x=-600+i*.31%1200,z=-780+i*.37%1600,a=Maa.height(x,z);assert.ok(Number.isFinite(a));assert.ok(abs(Maa.height(x+.05,z)-a)<.5)}
  const high=Maa.height(Maa.goal.x,Maa.goal.z)-Maa.height(Maa.bridge.x,Maa.bridge.z);assert.ok(high>70,'solan nousu '+high.toFixed(0)+' m');
});
test('maailma: jokaisen romun ohi mahtuu asfaltilla tai pientareella',()=>{
  for(const r of Maa.roads.slice(0,3))for(const q of r.line){
    if(r.id===0&&q.s<Maa.main[Maa.nearest(Maa.main,Maa.start.x,Maa.start.z)].s)continue;
    let best=-9;for(let w=-4.6;w<=4.6;w+=.2){const x=q.x+q.dz*w,z=q.z-q.dx*w;let d=9;for(const o of Maa.around(x,z))d=min(d,Maa.gap(o,x,z)[0]);best=max(best,d)}
    assert.ok(best>.75,r.name+' s '+q.s.toFixed(0)+' rako '+best.toFixed(2));
  }
});
test('maailma: MAAILMA.md:n esimerkkikylä ja -tie syntyvät yhdestä rivistä, muu pysyy paikallaan',()=>{
  const row=(text,from,to)=>{assert.equal(text.split(from).length,2,from);return text.replace(from,to)},key=b=>b.type+b.x.toFixed(2)+b.z.toFixed(2);
  const a=maailma(t=>row(t,'const hamlets=[];',"const hamlets=[['Rantakylä',1,300,430,24,['talo','talo','vaja','talo','kauppa']]];"));
  const fresh=a.builds.slice(Maa.builds.length);assert.ok(fresh.length>=8,'uusia taloja '+fresh.length);assert.equal(a.builds.slice(0,Maa.builds.length).map(key).join(),Maa.builds.map(key).join());
  const old=new Set(Maa.trees.map(t=>t.x+' '+t.z));assert.ok(a.trees.every(t=>old.has(t.x+' '+t.z)));assert.ok(Maa.trees.length-a.trees.length<60);
  for(const b of fresh){const [hw,hd]=a.sizes[b.type];assert.ok(a.water(b.x,b.z)<a.height(b.x,b.z));for(const p of a.roads[1].line)assert.ok(hypot(p.x-b.x,p.z-b.z)>a.roads[1].w+min(hw,hd)+1,b.type+' tiellä')}
  const c=maailma(t=>row(t,'\n  ];\n  const bridge=',",\n    {name:'Etelätie',kind:0,w:3.2,pts:[[-196,-694],[-222,-632],[-196,-560],[-120,-524],[-30,-530],[76,-562]]}\n  ];\n  const bridge="));
  const l=c.roads[4].line;let worst=0;for(let i=1;i<l.length;i++)worst=max(worst,abs(l[i].y-l[i-1].y)/hypot(l[i].x-l[i-1].x,l[i].z-l[i-1].z));assert.ok(worst<.36,'jyrkkyys '+worst.toFixed(2));
  assert.ok(c.surface(l[60].x,l[60].z).tar>.9);assert.equal(c.roads[0].line.map(p=>p.y).join(),Maa.roads[0].line.map(p=>p.y).join());
});
const cruise=(set,s,v,t)=>{const g=put(empty(),0,s,v);run(g,t,x=>({...pilot(x,Maa.main,1,60),set:set/3.6,brake:0}),x=>!x.boy.fall);assert.ok(!g.boy.fall,'kaatui: '+g.boy.fall?.why);return g};
test('nopeus: vauhti asettuu täsmälleen asetettuun kiihtyen ja hidastuen',()=>{
  for(const [set,from] of [[30,0],[70,0],[100,10],[60,36],[30,28]]){const v=cruise(set,1392,from,7).bike.v*3.6;assert.ok(abs(v-set)<1.5,'asetettu '+set+', vauhti '+v.toFixed(1))}
});
test('nopeus pysyy, kun peukalo on irti, ja nollaan laskettu pysäyttää',()=>{
  const g=cruise(80,1392,20,3);run(g,4,x=>({...pilot(x,Maa.main,1,60),set:undefined,brake:0}));assert.ok(abs(g.bike.v*3.6-80)<1.5,'irti '+g.bike.v*3.6);
  let t=0;run(g,20,x=>({...pilot(x,Maa.main),set:0,brake:0}),x=>{t+=h;return x.bike.v>.4});assert.ok(t>2.5&&t<6,'nollaan '+t.toFixed(1)+' s');
});
test('teho: sataan alle kolmessa sekunnissa, huippu 180',()=>{
  const g=put(empty(),0,Maa.main[Maa.nearest(Maa.main,Maa.start.x,Maa.start.z)].s+4);let t=0,hundred=0;
  run(g,10,x=>({...pilot(x,Maa.main,1,60),set:Karku.limits.road,brake:0}),x=>{t+=h;if(!hundred&&x.bike.v*3.6>=100)hundred=t;return !x.boy.fall});
  assert.ok(hundred>1.5&&hundred<3,'0–100 '+hundred.toFixed(1)+' s');assert.ok(g.top*3.6>172&&g.top*3.6<181,'huippu '+(g.top*3.6).toFixed(0));
});
test('ohjaus: jyrkkä käännös satasessa, luisu pysyy hallinnassa',()=>{
  const g=put(empty(),0,1392,27.8);run(g,1,{...quiet,steer:1,set:27.8});const r=g.bike.v/abs(g.bike.turn);assert.ok(r<36,'säde '+r.toFixed(0)+' m');assert.ok(abs(g.bike.slide)<3);
});
test('jarru pysäyttää, pito peruuttaa',()=>{
  const g=put(empty(),0,1390,22),c={...quiet,brake:1};let t=0;run(g,8,c,x=>{t+=h;return x.bike.v>.4});assert.ok(t>1&&t<4,'jarrutus '+t.toFixed(1)+' s');
  run(g,2.5,c);assert.ok(g.bike.v<-1.2,'peruutus '+g.bike.v);
});
test('pyörä kulkee myös pellolla ja metsäpolulla',()=>{
  const g=put(empty(),0,300);g.bike.yaw+=.9;run(g,9,{...quiet,set:50});assert.ok(g.travel>70&&g.top*3.6>50&&g.top*3.6<118,'pelto '+(g.top*3.6).toFixed(0));
  const m=put(empty(),3,16);run(m,55,x=>pilot(x,Maa.roads[3].line,1,16));assert.ok(!m.boy.fall&&m.travel>420,'polku '+m.travel.toFixed(0)+' m');
});
test('ramppi heittää ilmaan, takavolttia ohjaa vasen peukalo',()=>{
  const r=Maa.ramps[1],go=pull=>{const g=empty(),b=g.bike;b.x=r.x-r.s*30;b.z=r.z-r.c*30;b.y=Maa.ground(b.x,b.z);b.yaw=r.a;b.v=25;let air=0,spin=0;run(g,4,x=>({...quiet,set:27,pull:x.bike.air?pull:0}),x=>{if(x.bike.air){air=max(air,x.bike.air.t);spin=max(spin,abs(x.bike.air.turned))}});return {air,spin}};
  const plain=go(0),flip=go(1);assert.ok(plain.air>.7,'ilmassa '+plain.air.toFixed(2));assert.ok(flip.spin>plain.spin+.5);
});
test('törmäys heittää kuskin, pyörä nousee takaisin väljään suuntaan',()=>{
  const g=put(empty(),0,624,24,2.3),b=g.bike;
  run(g,1.2,{...quiet,set:50},x=>!x.boy.fall);assert.ok(g.boy.fall,'ei kaatunut');assert.equal(b.set,0);assert.ok(g.events.some(e=>e.k==='kaatui'));
  run(g,9,quiet,x=>!!x.boy.fall||!!x.boy.up);assert.ok(!g.boy.fall&&!g.boy.on);
  run(g,14,x=>({...quiet,x:sin(wrap(atan2(b.x-x.boy.x,b.z-x.boy.z)-x.boy.look)),y:cos(wrap(atan2(b.x-x.boy.x,b.z-x.boy.z)-x.boy.look)),chase:0}),x=>Karku.action(x)!=='selkaan');
  assert.equal(Karku.action(g),'selkaan');assert.ok(Karku.act(g));run(g,1.6,{...quiet,set:undefined});assert.ok(g.boy.on);assert.ok(abs(b.v)<.3,'lähtee itsestään');
  assert.ok(Maa.clear(b.x,b.z,b.y+.6,sin(b.yaw),cos(b.yaw),0,8,.5)>5,'pyörä osoittaa estettä');
});
test('jalan: kävely, juoksu noin 20 km/h ja kamera kääntyy säädön mukaan',()=>{
  const g=put(empty(),1,200);Karku.act(g);assert.ok(!g.boy.on);
  run(g,2,{...quiet,y:.5});assert.ok(g.boy.v<2.2);run(g,2,{...quiet,y:1});assert.ok(abs(g.boy.v*3.6-20.5)<1.2,'juoksu '+g.boy.v*3.6);
  const turn=chase=>{const q=put(empty(),1,200);Karku.act(q);const a=q.boy.look;run(q,1,{...quiet,x:.8,y:.4,chase});return abs(wrap(q.boy.look-a))};
  assert.ok(turn(2)>turn(.35)*3);
});
const foe=(g,a,d,o={})=>{const q=Karku.fresh('vapaa',2).zombies[0],p=g.boy;return Object.assign(q,{x:p.x+sin(p.look+a)*d,z:p.z+cos(p.look+a)*d,y:p.y,state:'chase',seen:9,wake:9,hp:3,run:0,pace:.01,k:1.24,limp:null,alive:true,yaw:p.look+a+PI},o)};
const onFoot=()=>{const g=put(empty(),0,1392);Karku.act(g);run(g,.3);g.boy.yaw=g.boy.look;return g};
const swing=(key,places,o)=>{const g=onFoot();g.zombies=places.map(([a,d])=>foe(g,a,d,o));g.events.length=0;assert.ok(Karku.strike(g,key),key);const hits=[];run(g,1.1,quiet,x=>{for(const e of x.events.splice(0))if(e.k==='mailaosuma'||e.k==='irtosi')hits.push({...e,t:x.boy.strike?.t,lines:x.boy.strike&&[0,.2,.4,.6,.8,1].map(f=>Karku.batLine(x.boy,x.boy.strike.t-h*f))});x.boy.hp=1;return true});return hits.filter(e=>e.k==='mailaosuma').map(e=>({...e,parts:hits.filter(h=>h.k==='irtosi'&&h.q===e.q).map(h=>h.part)}))};
test('maila osuu vain, kun se koskettaa: etäisyys, suunta ja hetki ratkaisevat',()=>{
  assert.equal(Karku.strike(put(empty(),1,200),'kaari'),false,'maila pyörän selässä');
  for(const key of ['kaari','nousu','lasku','pyorre']){
    const [e]=swing(key,[[0,1.35]]),w=Karku.strikes[key==='kaari'?'oikea':key];assert.ok(e,key+' ei osu eteen');
    assert.ok(e.t>=w.on-h&&e.t<=w.off+h,key+' osui hetkellä '+e.t);
    const near=min(...e.lines.flatMap(l=>[0,.15,.3,.45,.6,.75,.9,1].map(k=>hypot(...[0,1,2].map(i=>l.o[i]+l.d[i]*k*Karku.batLong-[e.x,e.y,e.z][i])))));assert.ok(near<.2,key+' osumakohta irti mailasta '+near);
    assert.equal(swing(key,[[0,2.75]]).length,0,key+' osuu liian kauas');
    if(key!=='pyorre')assert.equal(swing(key,[[PI,1.35]]).length,0,key+' osuu selän taakse');
  }
  assert.equal(swing('lasku',[[-.95,1.35]]).length,0,'Lasku on kapea');
  assert.equal(swing('pyorre',[[0,1.4],[PI*.7,1.35],[-PI*.7,1.35]]).length,3,'Pyörre osuu ympärille');
});
test('puhdas osuma on kovempi kuin tyvestä annettu, vastaisku on aina puhdas',()=>{
  const [far]=swing('kaari',[[0,1.45]]),[close]=swing('kaari',[[0,.8]]);assert.equal(far.good,true);assert.equal(close.good,false,'tyvi');
  const [back]=swing('kaari',[[0,.8]],{state:'attack',t:.66,T:.86});assert.equal(back.good,true,'vastaisku');
  const [down]=swing('lasku',[[0,1.4]]);assert.equal(down.kill,true);assert.ok(down.parts.includes('head'),'pää ei irronnut');
});
test('zombi ei lennä taivaalle edes hidastuksessa: kunnon osuma irrottaa osia, heikko vain kaataa',()=>{
  // Sama hidastus kuin pelissä: pysäytys, hidas hetki ja paluu.
  const fly=(g,c,n=300)=>{const q=g.zombies[0];let slow=-999,rise=0,top=0,y0=null,hit=null,parts=0;for(let i=0;i<n;i++){
    slow--;Karku.advance(g,h*(slow>24?.03:slow>0?.2:slow>-60?.2-.8*slow/60:1),c);g.boy.hp=1;for(const e of g.events.splice(0)){if(e.k==='mailaosuma'){slow=34;hit=e}if(e.k==='irtosi')parts++}
    if(q.limp){const J=q.limp.show||q.limp.now,y=J.reduce((s,a)=>s+a[1]/J.length,0),low=Maa.ground(q.limp.o[0],q.limp.o[2]);y0??=y;assert.ok(J.flat().every(Number.isFinite));rise=max(rise,y-y0);top=max(top,...J.map(a=>a[1]-low))}}return {rise,top,hit,parts,fell:y0!==null}};
  const ok=(r,n)=>{assert.ok(r.fell,n+' ei kaatunut');assert.ok(r.rise<.6,n+' nousi '+r.rise.toFixed(2)+' m');assert.ok(r.top<2.2,n+' ylin kohta '+r.top.toFixed(2)+' m')};
  for(const key of ['kaari','nousu','lasku','pyorre'])for(let i=0;i<4;i++){const g=onFoot();g.zombies=[foe(g,0,1.6,{hp:2})];Karku.strike(g,key);const r=fly(g,quiet);ok(r,key);assert.ok(r.hit.good&&r.parts>0,key+': kunnon osumasta ei irronnut osia')}
  {const g=onFoot();g.zombies=[foe(g,0,.8,{hp:1})];Karku.strike(g,'kaari');const r=fly(g,quiet);ok(r,'heikko');assert.equal(r.hit.good,false);assert.equal(r.parts,0,'heikko osuma irrotti osia')}
  for(const v of [9,17,28,42,50]){const g=put(empty(),0,1392,v);g.bike.set=v;g.zombies=[foe(g,0,7)];ok(fly(g,{...quiet,set:v}),'pyörä '+round(v*3.6))}
});
test('hutia seuraa pidempi aukko kuin osumaa',()=>{
  const gap=d=>{const g=onFoot();g.zombies=[foe(g,0,d,{hp:99})];Karku.strike(g,'kaari');run(g,.05);Karku.strike(g,'kaari');let t=0;const first=g.boy.strike;run(g,1,quiet,x=>{t+=h;return x.boy.strike===first});return t};
  assert.ok(gap(2.75)>gap(1.4)+.07);
});
test('zombi nostaa kädet ensin: paikallaan osuu, taakse astumalla väistää',()=>{
  const hurt=back=>{const g=onFoot();g.zombies=[foe(g,0,1.4,{pace:1})];g.boy.hp=1;let up=0;run(g,1.3,x=>x.zombies[0].state==='attack'&&back?{...quiet,y:-1,chase:0}:quiet,x=>{if(x.zombies[0].state==='attack'&&!x.zombies[0].bit)up+=h;return true});return [g.boy.hp,up]};
  const [stay,up]=hurt(false),[moved]=hurt(true);assert.ok(stay<.9,'ei osunut');assert.ok(up>.35,'varoitus '+up);assert.equal(moved,1,'väistö');
});
test('kallistus on maltillinen eikä heilahda yli, perä sladaa pehmeällä enemmän',()=>{
  const turn=(e,o)=>{const g=put(empty(),0,e?300:1392,20,e);let most=0,peak=0;run(g,1.1,{...quiet,set:20,...o},x=>{most=max(most,abs(x.bike.drift));peak=max(peak,abs(x.bike.lean));return !x.boy.fall});return {most,peak,end:abs(g.bike.lean),v:g.bike.v}};
  const road=turn(0,{steer:1}),field=turn(14,{steer:-1});
  assert.ok(road.peak<.5&&road.peak-road.end<.02,'kallistus '+road.peak+' / '+road.end);assert.ok(road.most>.05&&road.most<.26,'asfaltti '+road.most);assert.ok(field.most>road.most*1.4,'pelto '+field.most);
  const brake=turn(0,{brake:1,set:0}),soft=turn(14,{brake:1,set:0});assert.ok(brake.most>.05&&soft.most>brake.most*1.5,'jarrutus '+brake.most+' '+soft.most);
  const go=e=>{const g=put(empty(),0,e?300:1392,0,e);let m=0;run(g,1.2,{...quiet,set:45},x=>{m=max(m,abs(x.bike.drift));return true});return m};assert.ok(go(0)>.04&&go(14)>go(0)*1.4,'kiihdytys '+go(0)+' '+go(14));
});
test('moottori herättää kauempaa kuin askeleet',()=>{
  const awake=ride=>{const g=put(Karku.fresh('vapaa',3),0,1000);if(!ride)Karku.act(g);run(g,3,x=>ride?{...quiet,set:8}:quiet);return g.zombies.filter(q=>q.state!=='idle').length};
  assert.ok(awake(true)>awake(false)+4);
});
test('auringonlasku: pimeää alle neljässä minuutissa, vapaa ajo ei hyppää',()=>{
  assert.ok(Karku.day*Karku.dusk<240);const g=empty();let was=g.hour;for(let t=0;t<1800;t+=1){g.time=t;Karku.advance(g,h,quiet);assert.ok(abs(g.hour-was)<.01);was=g.hour}
});
// Kokonainen pako: tie kylän läpi, silta, tallennuspiste ja sola. Kaaduttuaan kuljettaja raivaa tien pyörälle mailalla.
function escape(level,vmax,from='alku'){
  const g=Karku.fresh('pako',level,from),b=g.bike,p=g.boy,seen={};let n=0,wx=0,wz=0,block=0,round=0,way=1;
  for(let i=0;i<120*290&&!g.over;i++){
    let c=quiet;
    if(p.on)c=pilot(g,Maa.main,1,vmax);
    else if(!p.fall&&!p.mount){
      const near=g.zombies.filter(q=>q.alive&&!q.limp&&q.d<2.5).sort((a,z)=>a.d-z.d);
      if(near[0]?.d<2.1&&!p.strike){p.look=atan2(near[0].x-p.x,near[0].z-p.z);Karku.strike(g,near.length>2?'pyorre':near.length>1?'kaari':['kaari','lasku','nousu'][n%3]);n++}
      if(Karku.action(g)==='selkaan')Karku.act(g);
      else{
        if(hypot(p.x-wx,p.z-wz)>1.2){wx=p.x;wz=p.z;block=g.time}
        if(g.time-block>1&&g.time>round){round=g.time+2.6;way=-way}
        const a=wrap(atan2(b.x-p.x,b.z-p.z)-p.look)+(g.time<round?way*1.5:0);c={...quiet,x:sin(a),y:cos(a),chase:0};
      }
    }
    Karku.advance(g,h,c);for(const e of g.events.splice(0))seen[e.k]=(seen[e.k]||0)+1;
  }
  return {g,seen};
}
for(const [level,vmax] of [[1,24],[2,22],[2,28]])test('pako onnistuu: zombeja '+level+', katto '+Math.round(vmax*3.6)+' km/h',()=>{
  const {g,seen}=escape(level,vmax);
  assert.equal(g.over?.why,'sola',JSON.stringify({z:g.bike.z,hp:g.boy.hp,t:g.time,seen}));assert.ok(g.saved&&seen.silta===1);assert.ok(g.time>90&&g.time<290);
  console.log('   ',g.time.toFixed(0)+' s,',(seen.kaatui||0)+' kaatumista,',g.knocked+' zombia, huippu '+(g.top*3.6).toFixed(0)+' km/h, päivää kulunut '+(g.hour*100).toFixed(0)+' %');
});
test('sillan tallennuspisteestä pääsee solaan',()=>{const {g}=escape(2,24,'silta');assert.equal(g.over?.why,'sola');assert.ok(g.time<120)});
test('paikalleen jäänyt jää lauman alle',()=>{const g=put(Karku.fresh('pako',3),0,1090);Karku.act(g);run(g,120,quiet,x=>!x.over);assert.equal(g.over?.why,'lauma')});
test('laskenta mahtuu reilusti ruutuun',()=>{
  const g=Karku.fresh('pako',3);put(g,0,900,20);run(g,2,x=>pilot(x,Maa.main,1,24));const t=performance.now();let n=0;run(g,8,x=>{n++;return pilot.last=quiet});const ms=(performance.now()-t)/n;
  assert.ok(ms<.5,'askel '+ms.toFixed(3)+' ms');console.log('    askel '+ms.toFixed(3)+' ms');
});

(async()=>{
  let bad=0;const part=n=>/^pako|tallennuspisteestä/.test(n)?'pako':/^laskenta/.test(n)?'kuorma':'muu',list=tests.filter(([n])=>!only||only===part(n));
  for(const [name,f] of list){try{f();console.log('ok  '+name)}catch(e){bad++;console.log('VIRHE '+name+'\n    '+String(e.message).split('\n').slice(0,4).join('\n    '))}}
  console.log(list.length-bad+'/'+list.length+' logiikkatestiä');process.exit(bad?1:0);
})();
