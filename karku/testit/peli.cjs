'use strict';
// Maailma ja logiikka ilman selainta. Kaikki luetaan julkaistavasta index.html:stä.
const assert=require('node:assert/strict');
const {Maa,Karku,maailma,pilot,quiet,page,blocks}=require('./lataa.cjs');
const {abs,round,hypot,atan2,sin,cos,PI,max,min}=Math,{wrap}=Maa,h=Karku.step;
const tests=[],test=(name,f)=>tests.push([name,f]);
const only=process.env.OSA;
const run=(g,s,c=quiet,each)=>{for(let i=0;i<Math.round(s/h);i++){Karku.advance(g,h,typeof c==='function'?c(g):c);if(each&&each(g)===false)break}return g};
const clampPull=g=>max(-.4,min(.4,(70-(g.bike.y-Maa.ground(g.bike.x,g.bike.z,g.bike.y+1)))*.01-g.bike.pitch*.5));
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
// Riippuliidin. Suora avoimen niityn yllä, ja lento siitä valmiiksi annettuun korkeuteen.
const sky=(up=0,v=42)=>{const g=empty(),b=g.bike;Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264),yaw:4.42,v,set:v});Object.assign(g.boy,{x:b.x,y:b.y,z:b.z,yaw:b.yaw});assert.ok(Karku.glide(g));if(up){run(g,1.5,{...quiet,set:v});Object.assign(b,{x:208,z:-264,y:Maa.ground(208,-264)+up,v})}g.events.length=0;return g};
const high=g=>g.bike.y-Maa.ground(g.bike.x,g.bike.z,g.bike.y+1),deg=PI/180,said=(g,n)=>g.events.some(e=>e.k==='temppu'&&e.name.includes(n));
test('liidin: auki vain vapaassa ajossa, pyörä nousee heti ja vauhti on vähintään 150',()=>{
  const pako=put(Karku.fresh('pako',0),0,560);assert.ok(!Karku.canGlide(pako));Karku.glide(pako);assert.ok(!pako.bike.wing);
  const g=sky(0);assert.ok(g.bike.wing);let low=0;run(g,2.5,{...quiet,set:undefined},x=>{if(x.bike.wing.t>.6)low=low||high(x)});assert.ok(low>.6,'ei irronnut '+low);assert.ok(high(g)>4&&high(g)<25,'korkeus '+high(g));
  run(g,2,{...quiet,set:0,brake:1});assert.ok(g.bike.v*3.6>=99,'vauhti '+g.bike.v*3.6);assert.equal(Karku.action(g),null,'pyörältä ei voi nousta ilmassa');
});
test('liidin: huippu 500, katto noin sadassa metrissä',()=>{
  const g=sky(60,60);let top=0,up=0;run(g,9,x=>({...quiet,set:200,pull:clampPull(x)}),x=>{top=max(top,x.bike.v);up=max(up,high(x));return !x.boy.fall&&hypot(x.bike.x,x.bike.z)<2600});
  assert.ok(top*3.6>495&&top*3.6<=500.1,'huippu '+top*3.6);assert.ok(up<125,'katto '+up);
  const r=sky(40,45);let peak=0;run(r,14,{...quiet,set:45,pull:.35,steer:.8},x=>{peak=max(peak,high(x));return !x.boy.fall});assert.ok(peak>80&&peak<112,'nousu '+peak);
});
test('liidin: veto nostaa, työntö laskee, ja ilman ohjausta lento palaa pehmeästi vaakaan',()=>{
  const g=sky(35);run(g,1.2,{...quiet,set:42,pull:.5});assert.ok(g.bike.pitch>20*deg&&g.bike.vy>8,'nousu '+g.bike.pitch/deg);let last=g.bike.pitch,step=0;run(g,3,{...quiet,set:42},x=>{step=max(step,abs(x.bike.pitch-last));last=x.bike.pitch});assert.ok(abs(g.bike.pitch)<4*deg,'nokka jäi '+g.bike.pitch/deg);assert.ok(step/h<150*deg,'nykäys');
  run(g,1.2,{...quiet,set:42,pull:-.5});assert.ok(g.bike.pitch<-15*deg&&g.bike.vy<-6,'lasku');
  for(const side of [1,-1]){const k=sky(45);run(k,1.6,{...quiet,set:42,steer:side});const yaw=k.bike.yaw;assert.ok(k.bike.roll*side>45*deg&&k.bike.roll*side<80*deg,'kallistus '+k.bike.roll/deg);run(k,1,{...quiet,set:42,steer:side});assert.ok(wrap(k.bike.yaw-yaw)*side>25*deg,'kaarto '+wrap(k.bike.yaw-yaw)/deg);run(k,3,{...quiet,set:42});assert.ok(abs(k.bike.roll)<5*deg,'jäi vinoon '+k.bike.roll/deg)}
});
test('liidin: silmukka ja vaakakierre menevät ympäri ja päättyvät oikein päin',()=>{
  const g=sky(30,48);let over=false;run(g,6,x=>({...quiet,set:48,pull:said(x,'Silmukka')?0:1}),x=>{over=over||Karku.spun(x.bike.wing?.q||[0,0,0,1],[0,1,0])[1]<-.9;return !x.boy.fall});assert.ok(over&&said(g,'Silmukka'));assert.ok(g.bike.wing&&Karku.spun(g.bike.wing.q,[0,1,0])[1]>.95,'jäi ylösalaisin');
  for(const side of [1.75,-1.75]){const k=sky(60,45);let head=false;run(k,5,x=>({...quiet,set:45,steer:said(x,'Vaakakierre')?0:side}),x=>{head=head||Karku.spun(x.bike.wing?.q||[0,0,0,1],[0,1,0])[1]<-.9;return !x.boy.fall});assert.ok(head&&said(k,'Vaakakierre'));assert.ok(k.bike.wing&&Karku.spun(k.bike.wing.q,[0,1,0])[1]>.95)}
});
test('liidin: herkkyys vähenee portaattomasti vauhdin kasvaessa, hiljaa se on täysi',()=>{
  // Sama peukalon liike eri vauhdeissa: kallistus ja nokka sekunnin kohdalla, suunta kahden sekunnin kohdalla ja silmukan kesto.
  const lean=[],nose=[],way=[],loop=[];for(const kmh of [150,175,200,275,350,425,500]){const v=kmh/3.6,c={...quiet,set:v};
    let k=sky(60,v);run(k,1,{...c,steer:.6});lean.push(k.bike.roll/deg);k=sky(60,v);const from=k.bike.yaw;run(k,2,{...c,steer:.6});way.push(abs(wrap(k.bike.yaw-from))/deg);k=sky(60,v);run(k,1,{...c,pull:.6});nose.push(k.bike.pitch/deg);
    k=sky(60,v);let t=0;run(k,9,{...c,pull:1},x=>{t+=h;return !said(x,'Silmukka')});assert.ok(said(k,'Silmukka'),'silmukka '+kmh);loop.push(t)}
  assert.ok(lean[0]>20&&abs(lean[0]-lean[1])<1.5&&abs(nose[0]-nose[1])<2,'hiljaisen vauhdin herkkyys muuttui '+lean+' | '+nose);
  for(let i=2;i<lean.length;i++){for(const q of [lean,nose,way])assert.ok(q[i]<q[i-1]&&q[i]>q[i-1]*.6,'porras '+q);assert.ok(loop[i]>loop[i-1],'silmukka '+loop)}
  assert.ok(lean[6]<lean[0]*.65&&nose[6]<nose[0]*.65&&way[6]<way[0]*.5&&loop[6]>loop[0]*1.25,'500 on liian herkkä '+lean+' | '+nose+' | '+way+' | '+loop);
});
test('liidin: ohjauksessa ei ole portaita, tavallinen ohjaus ei karkaa temppuun',()=>{
  // Asento, johon pyörä asettuu, kasvaa tasaisesti peukalon mukana renkaan reunaan asti (ohjaus 1, veto 0,7).
  for(const v of [42,83,139])for(const [key,edge,unit] of [['steer',1,.1],['pull',.7,.07]]){const list=[];for(let i=1;i<=10;i++){const g=sky(key==='pull'?8:45,v);run(g,key==='pull'?1.5:2.4,{...quiet,set:v,[key]:i*unit},x=>!x.boy.fall);list.push((key==='pull'?g.bike.pitch:g.bike.roll)/deg)}
    const step=list.map((a,i)=>a-(list[i-1]||0));assert.ok(step.every(a=>a>.8&&a<12),key+' '+v+' porras '+step.map(a=>a.toFixed(1)));assert.ok(max(...step)<step[0]*3.5,key+' '+v+' epätasainen '+step.map(a=>a.toFixed(1)));assert.ok(list[9]>(v>100?20:35)&&list[9]<70,key+' '+v+' reunassa '+list[9])}
  for(const v of [42,70,139]){const k=sky(45,v);let far=0;run(k,3.2,{...quiet,set:v,steer:1.1},x=>{far=max(far,abs(x.bike.roll));return !x.boy.fall});assert.ok(far>45*deg&&far<85*deg,'kallistus '+far/deg)}
  // Nykäys: asento ei muutu eikä käännöksen vauhti hypähdä, vaikka peukalo siirtyy kerralla reunaan ja takaisin.
  for(const c of [{steer:1},{steer:.6},{pull:.7},{pull:-.6}]){const g=sky(50,42);let t=0,last=null,w0=0,rate=0,jerk=0;run(g,3,()=>({...quiet,set:42,...(t<1.4?c:{})}),x=>{t+=h;const a=[x.bike.roll,x.bike.pitch];if(last){const w=hypot(a[0]-last[0],a[1]-last[1])/h;rate=max(rate,w);if(t>.05)jerk=max(jerk,abs(w-w0)/h);w0=w}last=a;return !x.boy.fall});assert.ok(rate<100*deg,'liian nopea '+rate/deg);assert.ok(jerk<460*deg,'nykäys '+jerk/deg+' '+JSON.stringify(c))}
});
test('liidin: oma ohjausherkkyys muuttaa vain sitä, kuinka nopeasti asento vaihtuu',()=>{
  const at=(quick,t)=>{const g=sky(50,42);run(g,t,{...quiet,set:42,steer:.7,quick});return g.bike.roll/deg},slow=at(.66,.7),mid=at(1,.7),fast=at(1.5,.7);
  assert.ok(slow<mid*.8&&fast>mid*1.2,'ei vaikuta '+[slow,mid,fast]);assert.ok(abs(at(.66,4)-at(1.5,4))<3,'asento muuttuu');
  // Silmukka menee ympäri myös pienimmällä herkkyydellä kaikissa vauhdeissa.
  for(const v of [42,60,95,139]){const g=sky(30,v);run(g,9,{...quiet,set:v,pull:1,quick:.66},x=>!said(x,'Silmukka')&&!x.boy.fall);assert.ok(said(g,'Silmukka'),'silmukka jäi kesken '+v)}
});
test('liidin: katto antaa periksi silmukan ajaksi ja palaa sen jälkeen',()=>{
  const g=sky(80,130);let top=0;run(g,8,x=>({...quiet,set:130,pull:said(x,'Silmukka')?0:1}),x=>{top=max(top,high(x));return !x.boy.fall});assert.ok(said(g,'Silmukka'),'ei silmukkaa');assert.ok(top>170&&top<330,'silmukan laki '+top);
  // Paluu laakson päällä: tavallisessa lennossa sadan metrin raja pätee taas.
  const b=g.bike;Object.assign(b,{x:208,z:-264,v:42,set:42});b.y=Maa.ground(208,-264)+170;b.wing.free=0;run(g,9,{...quiet,set:42,steer:.8},x=>!x.boy.fall);assert.ok(!g.boy.fall&&high(g)<118,'jäi korkealle '+high(g));
});
test('liidin: loiva lasku onnistuu ja ajo jatkuu, jyrkkä ja liian kova rysähtää, liidin taittuu aina',()=>{
  const down=(v,pull,up=7)=>{const g=sky(up,v);run(g,9,{...quiet,set:v,pull},x=>!!x.bike.wing);assert.ok(!g.bike.wing,'ei maassa');assert.ok(g.events.some(e=>e.k==='taittui'));return g};
  for(const pull of [0,-.15,-.3,-.4]){const g=down(41.7,pull);assert.ok(!g.boy.fall,'rysähti työnnöllä '+pull);assert.ok(said(g,'askeutuminen'));assert.ok(g.bike.set<=50);run(g,2.6,{...quiet,set:14});assert.ok(!g.boy.fall&&g.boy.on&&!g.bike.air&&g.bike.v<27&&high(g)<.3,'ajo ei jatku');assert.ok(g.bike.sail<.01,'liidin jäi näkyviin');assert.ok(!Karku.canGlide(g),'hiljaa ei nousta');g.bike.v=42;assert.ok(Karku.canGlide(g)&&Karku.glide(g)&&g.bike.wing,'ei aukea uudestaan')}
  assert.ok(!down(42,-.2,20).boy.fall,'tien penger kaatoi');for(const pull of [-.75,-1])assert.ok(down(41.7,pull,18).boy.fall,'jyrkkä lasku onnistui '+pull);assert.ok(down(120,-.4,20).boy.fall,'liian kova lasku onnistui');
});
test('liidin: aukeaa vasta 150:ssä, joten nousuun tarvitaan asfalttia, eikä lento hidastu sen alle',()=>{
  const at=(road,s,e,set,t=14)=>{const g=put(empty(),road,s,set*.9,e);run(g,t,x=>({...pilot(x,Maa.roads[road].line,1,60),set,brake:0}),x=>!x.boy.fall&&!Karku.canGlide(x));return Karku.canGlide(g)};
  assert.equal(at(0,1200,0,150/3.6),true,'asfaltti 150');assert.equal(at(0,1200,0,140/3.6,5),false,'asfaltti 140');
  for(const [maa,cap] of [['polku',Karku.limits.dirt],['pelto',Karku.limits.rough]])assert.ok(cap<Karku.limits.glide-2,maa);
  const g=empty(),b=g.bike;b.v=41.7;assert.ok(Karku.canGlide(g));run(g,h);b.v=40.5;assert.ok(Karku.canGlide(g),'nappi vilkkuu rajalla');b.v=39;assert.ok(!Karku.canGlide(g));assert.equal(Karku.glide(g),false);
  const k=sky(60,60);let low=999;run(k,6,{...quiet,set:0,brake:1,pull:.1},x=>{low=min(low,x.bike.v);return !!x.bike.wing});assert.ok(low*3.6>149.5,'hidastui '+low*3.6);
});
test('sladi: oikea peukalo vastakkaiseen suuntaan irrottaa perän, muuten ei mitään',()=>{
  const aja=(steer,slide,t=.9,v=20,e=0)=>{const g=put(empty(),0,1392,v,e);run(g,.3,{...quiet,set:v});run(g,t,{...quiet,set:v,steer,slide},x=>!x.boy.fall);assert.ok(!g.boy.fall,'kaatui '+[steer,slide]);return g};
  for(const s of [1,-1]){
    const ilman=aja(s,0),kanssa=aja(s,-s),puolet=aja(s,-s*.5);
    assert.ok(kanssa.bike.drift*s>.55&&kanssa.bike.drift*s<.85,'kulma '+kanssa.bike.drift);assert.ok(kanssa.bike.drift*s>ilman.bike.drift*s+.25,'ei eroa tavalliseen kaarteeseen '+[kanssa.bike.drift,ilman.bike.drift]);assert.ok(puolet.bike.drift*s>ilman.bike.drift*s+.1&&puolet.bike.drift*s<kanssa.bike.drift*s-.1,'ei portaaton '+puolet.bike.drift);
    assert.ok(kanssa.bike.v>13,'sladi pysäyttää '+kanssa.bike.v);assert.ok(abs(kanssa.bike.turn)>abs(ilman.bike.turn),'kääntyy loivemmin');assert.ok(kanssa.bike.skid>.7);
    // Sama suunta tai suora ohjaus: täsmälleen sama ajo kuin ilman oikeaa peukaloa.
    const sama=aja(s,s);assert.equal(sama.bike.x,ilman.bike.x);assert.equal(sama.bike.drift,ilman.bike.drift);
    const suora=aja(0,s),tyhja=aja(0,0);assert.equal(suora.bike.x,tyhja.bike.x);assert.equal(suora.bike.drift,tyhja.bike.drift);
    // Irrotus: perä palaa pehmeästi, pyörä ei kaadu.
    const k=aja(s,-s);let step=0,last=k.bike.drift;run(k,.8,{...quiet,set:20},x=>{step=max(step,abs(x.bike.drift-last));last=x.bike.drift;return !x.boy.fall});assert.ok(!k.boy.fall&&abs(k.bike.drift)<.12,'jäi sivuun '+k.bike.drift);assert.ok(step/h<4,'nykäys '+step/h);
  }
  const kova=aja(.5,-1,.8,45);assert.ok(kova.bike.drift>.3&&kova.bike.drift<.62,'kovassa vauhdissa '+kova.bike.drift);assert.ok(abs(aja(1,-1,.8,1.5).bike.drift)<.15,'seistessä');
});
test('liidin: puuhun, taloon ja sähköjohtoon voi törmätä, ja nappi sulkee ilmassa',()=>{
  const at=(q,h,back=30)=>{const g=empty(),b=g.bike,s=q.a??0;Object.assign(b,{x:q.x-sin(s)*back,z:q.z-cos(s)*back,yaw:s,v:42,set:42});b.y=Maa.ground(b.x,b.z);Object.assign(g.boy,{x:b.x,y:b.y,z:b.z});Karku.glide(g);b.wing.t=2;b.v=40;b.y=q.y+h;run(g,1.2,{...quiet,set:40},x=>{if(!x.boy.fall)x.bike.y=q.y+h;return !x.boy.fall});return g.boy.fall?.why};
  const house=Maa.builds.find(q=>q.type==='kirkko'),y=Maa.ground(house.x,house.z);assert.ok(at({x:house.x,z:house.z,y,a:house.a},4),'talon läpi');assert.equal(at({x:house.x,z:house.z,y,a:house.a},75),undefined,'osui ilmaan');
  // Puu, jonka edessä on tyhjää: latvan alta osuu, reilusti yli pääsee. Johto roikkuu kahden tolpan puolivälissä.
  const free=(x,z,a,l)=>{for(let k=3;k<l;k+=2)if(Maa.around(x-sin(a)*k,z-cos(a)*k).some(o=>hypot(o.x-x+sin(a)*k,o.z-z+cos(a)*k)<4))return false;return true};
  const tree=Maa.trees.find(q=>q.h>7&&q.k===0&&free(q.x,q.z,0,34)&&abs(Maa.ground(q.x,q.z-30)-Maa.ground(q.x,q.z))<4);assert.ok(tree,'ei yksinäistä puuta');const ty=Maa.ground(tree.x,tree.z);
  assert.equal(at({x:tree.x,z:tree.z,y:ty,a:0},3),'Puu');assert.notEqual(at({x:tree.x,z:tree.z,y:ty,a:0},tree.h+3),'Puu');
  let wire=0;for(const o of Maa.poles){if(!o.to||wire)continue;const x=(o.x+o.to.x)/2,z=(o.z+o.to.z)/2,a=atan2(o.to.x-o.x,o.to.z-o.z)+PI/2;if(free(x,z,a,24)&&at({x,z,y:(o.y+o.to.y)/2,a},6.2,16)==='Sähköjohto')wire++}assert.ok(wire,'johtoon ei osu');
  const g=sky(12);Karku.glide(g);assert.ok(!g.bike.wing&&g.bike.air,'ei sulkeutunut');run(g,.3,quiet);Karku.glide(g);assert.ok(g.bike.wing&&!g.bike.air,'ei auennut ilmassa');
  // Kovinkaan rysäys ei lopeta peliä: kuski nousee ja löytää pyöränsä.
  const k=sky(95,138);Karku.glide(k);run(k,16,quiet);assert.ok(!k.over&&!k.boy.on&&!k.boy.fall&&k.boy.hp>.1,'peli päättyi törmäykseen');
});
test('liidin: lento kantaa laakson ulkopuolelle asti',()=>{
  const g=empty(),b=g.bike;Object.assign(b,{x:2400,z:2600,y:Maa.ground(2400,2600),yaw:.8,v:42,set:42});Object.assign(g.boy,{x:b.x,y:b.y,z:b.z});Karku.glide(g);b.y+=60;b.wing.t=2;run(g,6,{...quiet,set:50,pull:.2});assert.ok(Number.isFinite(b.y)&&Number.isFinite(b.x)&&!g.boy.fall,'kaatui '+g.boy.fall?.why);
});
// Kaksintaistelu: hahmo ja yksi zombi suoraan edessä. aseeton = ase selässä.
const duel=(hahmo,key,{aseeton=false,hp=1,vali=1.25,kohta=0,zombi=0}={})=>{
  const g=Karku.fresh('vapaa',2,'alku',{aika:hahmo==='toka'?'tuleva':'nyky',hahmo}),p=g.boy,q=g.zombies[0],[x,z]=Maa.flat?.[0]?[Maa.flat[0].x,Maa.flat[0].z]:[Maa.start.x,Maa.start.z];
  g.time=5;g.bike.x+=60;Object.assign(p,{on:false,x,z,y:Maa.ground(x,z),yaw:0,look:0,paljas:aseeton,mount:0,v:0,vx:0,vz:0});g.zombies=[q];
  Object.assign(q,{x:x+kohta,z:z+vali,yaw:PI+zombi,hp,k:1.24,run:0,state:'chase',seen:9,wake:9,pace:.001,v:0});q.y=Maa.ground(q.x,q.z);
  const set=Karku.sarjaOf(p),n=(set.sarja||['oikea','vasen']).indexOf(key);if(n>=0){p.chain=n-1;p.last=g.time;Karku.strike(g,'kaari')}else Karku.strike(g,key);
  assert.equal(p.strike?.key,key,hahmo+' '+key+' ei alkanut');return g};
const nimet=(hahmo,aseeton)=>{const s=Karku.sarjaOf({kortti:Karku.hahmot[hahmo],paljas:aseeton});return [...(s.sarja||['oikea','vasen']),'nousu','lasku','pyorre',...(s.sivupotku?['sivupotku']:[])]};
test('taistelu: jokainen isku osuu molemmilla hahmoilla, aseella ja ilman',()=>{
  for(const hahmo of ['eka','toka'])for(const aseeton of [false,true])for(const key of nimet(hahmo,aseeton)){
    const nimi=[hahmo,aseeton?'ilman asetta':'aseella',key].join(' '),g=duel(hahmo,key,{aseeton,hp:9});let laji=null,osumat=0;
    run(g,1.6,quiet,x=>{for(const e of x.events)if(e.k==='mailaosuma'){osumat++;laji=e.laji}x.events.length=0});
    assert.ok(g.zombies[0].hp<9&&osumat>0,nimi+' ei osu');assert.equal(g.boy.strike,null,nimi+' ei pääty');
    if(aseeton)assert.ok(['nyrkki','potku'].includes(laji),nimi+' laji '+laji);else if(hahmo==='toka')assert.equal(laji,'tera');
  }
});
test('taistelu: ilman asetta ei katkea mitään',()=>{
  for(const hahmo of ['eka','toka'])for(const key of nimet(hahmo,true)){
    const g=duel(hahmo,key,{aseeton:true}),q=g.zombies[0];run(g,1.6);assert.equal(q.alive,false,hahmo+' '+key);assert.equal(q.osa,null);assert.deepEqual(Object.keys(q.lost).filter(k=>q.lost[k]),[],hahmo+' '+key);
  }
});
// Potkun jälki: matka eteen ja sivulle potkaisijasta katsoen, kehon keskikohdan nousu ja se, irtoavatko jalat.
const jalki=(key,o={})=>{
  const g=duel('toka',key,{aseeton:true,hp:9,...o}),q=g.zombies[0],x=q.x,z=q.z,r={g,q,nousu:0,jalat:0,kaatui:false,aika:null,osuma:null};if(o.koko)q.k=o.koko;const hp=q.hp,t0=g.time;let y0=null;
  run(g,1.8,quiet,()=>{for(const e of g.events)if(e.k==='mailaosuma'&&!r.osuma){r.osuma={...e,korkeus:(e.y-q.y)/q.k};r.aika=g.time-t0;r.teho=hp-q.hp}g.events.length=0;
    if(q.limp){r.kaatui=true;y0??=q.limp.o[1];r.nousu=max(r.nousu,q.limp.o[1]-y0);r.jalat=max(r.jalat,min(...q.limp.now.map(v=>v[1]-Maa.ground(v[0],v[2],v[1]+1))))}});
  r.eteen=q.z-z;r.sivu=q.x-x;return r};
test('potkut: kolme tasoa, nopein on heikoin ja ladattu kovin',()=>{
  const etu=jalki('oikea'),kierto=jalki('pyorre'),sivu=jalki('sivupotku'),set=Karku.hahmot.toka.kasin,mies=Karku.hahmot.eka.iskut.pyorre;
  assert.ok(etu.teho<kierto.teho&&kierto.teho<sivu.teho,[etu.teho,kierto.teho,sivu.teho].join(' '));assert.ok(etu.aika<kierto.aika,'etupotku on nopein');assert.ok(set.oikea.len<set.pyorre.len&&set.pyorre.len<mies.len*.75,'kierto on selvästi miehen pyörähdystä nopeampi');
  assert.ok(etu.osuma.korkeus<.94&&etu.osuma.korkeus>.7,'etupotku rintaan '+etu.osuma.korkeus);assert.ok(sivu.osuma.korkeus>.94&&kierto.osuma.korkeus>.94,'pään korkeus '+sivu.osuma.korkeus+' '+kierto.osuma.korkeus);
});
test('potkut: etupotku kaataa joskus, tappaa vain heikon ja päähän osuessaan kaataa aina',()=>{
  const g=duel('toka','oikea',{aseeton:true,hp:3}),q=g.zombies[0],p=g.boy;let kaatui=0,osui=0;run(g,8);assert.ok(q.alive&&!q.limp,'terve ei kuole ja nousee ylös');
  for(let i=0;i<24;i++){Object.assign(q,{x:p.x,z:p.z+1.25,y:p.y,yaw:PI,hp:3,limp:null,rise:0,state:'chase',lunge:0,grab:0,v:0,push:[0,0],k:1.24});Object.assign(p,{yaw:0,look:0,hp:1,pain:0,strike:null});Karku.strike(g,'oikea');run(g,.5,quiet);osui+=q.hp<3;kaatui+=!!q.limp;assert.ok(q.alive)}
  assert.equal(osui,24);assert.ok(kaatui>4&&kaatui<20,'kaatui '+kaatui+'/24');
  assert.equal(jalki('oikea',{hp:1}).q.alive,false,'heikko kuolee');
  const pieni=jalki('oikea',{koko:1.08,hp:9});assert.ok(pieni.osuma.korkeus>.94&&pieni.kaatui&&pieni.teho>1,'päähän');
});
test('potkut: takakiertopotku kaataa potkun kulkusuuntaan, ei taakse eikä ylös',()=>{
  for(const vali of [1.1,1.3,1.5])for(const [key,s] of [['pyorre',1],['pyorre-',-1]]){
    const g=duel('toka','pyorre',{aseeton:true,hp:9,vali});if(s<0)g.boy.strike.side=-1;const q=g.zombies[0],x=q.x,z=q.z,y=q.y;let ylin=0,kaatui=false;run(g,1.8,quiet,()=>{if(q.limp){kaatui=true;ylin=max(ylin,q.limp.o[1]-y)}});
    assert.ok(kaatui&&(q.x-x)*s>1.4&&(q.x-x)*s>(q.z-z)*1.5,[key,vali,q.x-x,q.z-z].join(' '));assert.ok(ylin<1.5,'lensi '+ylin);
  }
});
test('potkut: kukaan ei lennä, sivupotkussa jalat irtoavat hetkeksi',()=>{
  for(const key of nimet('toka',true)){const r=jalki(key,{hp:1});assert.ok(r.nousu<.35&&hypot(r.eteen,r.sivu)<5.5,[key,r.nousu,r.eteen,r.sivu].join(' '));if(key==='sivupotku')assert.ok(r.jalat>.2&&r.jalat<.9&&r.eteen>2.5&&abs(r.sivu)<.8,'sivupotku '+[r.jalat,r.eteen,r.sivu])}
});
test('sivupotku: ladataan hetki, myös kävellessä, ja vain paljain käsin',()=>{
  const uusi=(hahmo='toka',paljas=true)=>{const g=duel(hahmo,'nousu',{aseeton:paljas});g.zombies=[];run(g,1.5);return g},laukaus=(g,s,c=quiet)=>{assert.equal(Karku.lataa(g),true);run(g,s,c);Karku.laukaise(g);return g.boy.strike?.key};
  assert.equal(laukaus(uusi(),.1),undefined,'nykäisy');assert.equal(laukaus(uusi(),.5),'oikea','kesken');assert.equal(laukaus(uusi(),1),'sivupotku');
  const g=uusi(),z=g.boy.z;assert.equal(laukaus(g,1,{...quiet,x:0,y:1}),'sivupotku','kävellessä');assert.ok(g.boy.z-z>1.5&&g.boy.v<4,'matka '+(g.boy.z-z));run(g,1.5);assert.equal(g.boy.strike,null);assert.equal(g.boy.lataus,null);
  assert.equal(Karku.lataa(uusi('eka')),false);assert.equal(Karku.lataa(uusi('toka',false)),false,'miekat kädessä');
  const k=uusi();Karku.lataa(k);run(k,1);Karku.peruLataus(k);assert.equal(Karku.laukaise(k),false);assert.equal(k.boy.strike,null);
  const m=uusi();Karku.lataa(m);run(m,.7);Karku.hurt(m,.1);assert.equal(m.boy.lataus,0,'osuma katkaisee latauksen');
});
test('miekat: kuollut halkeaa terän tasossa eikä lennä',()=>{
  let halki=0,kaikki=0;
  for(const key of nimet('toka',false))for(const kohta of [-.12,0,.12])for(const zombi of [0,.8]){
    const g=duel('toka',key,{kohta,zombi}),q=g.zombies[0],y0=q.y,alku=[q.x,q.z];let hit=null,high=-9;
    run(g,2.2,quiet,x=>{for(const e of x.events)if(e.k==='mailaosuma'&&e.kill)hit=e;x.events.length=0;for(const l of [q.limp,q.osa])if(l)high=max(high,l.o[1]-y0)});
    const nimi=key+' '+kohta+' '+zombi;assert.ok(hit,nimi+' ei tapa');kaikki++;
    // Leikkaustaso sisältää terän ja sen liikesuunnan.
    const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);assert.ok(abs(hypot(...hit.n)-1)<1e-6&&abs(dot(hit.n,hit.d))<1e-6&&abs(dot(hit.n,hit.m))<1e-6,nimi+' taso');
    assert.ok(q.osa||Object.values(q.lost).some(Boolean),nimi+' jäi ehjäksi');
    if(q.osa){halki++;const a=q.limp.halki,b=q.osa.halki;assert.equal(a.side,-b.side);a.on.slice(0,6).forEach((v,i)=>assert.notEqual(v,b.on[i],nimi+' nivel '+i+' molemmissa'));assert.ok(a.on.slice(0,6).some(Boolean)&&b.on.slice(0,6).some(Boolean))}
    assert.ok(high<1.45,nimi+' lensi '+high.toFixed(2));for(const l of [q.limp,q.osa])if(l){assert.ok(l.now.flat().every(Number.isFinite));assert.ok(hypot(l.o[0]-alku[0],l.o[2]-alku[1])<2.6,nimi+' liukui '+hypot(l.o[0]-alku[0],l.o[2]-alku[1]).toFixed(2))}
  }
  assert.ok(halki>kaikki*.4,'halkesi vain '+halki+'/'+kaikki);
});
test('ase käteen ja selkään: ei kesken iskun, pyörällä eikä kaaduttua',()=>{
  const g=duel('eka','nousu'),p=g.boy;assert.equal(Karku.vaihdaAse(g),false,'kesken iskun');run(g,2);assert.equal(Karku.vaihdaAse(g),true);assert.equal(p.paljas,true);assert.equal(Karku.vaihdaAse(g),false,'kesken vaihdon');run(g,.5);assert.equal(Karku.vaihdaAse(g),true);assert.equal(p.paljas,false);
  const k=empty();assert.equal(k.boy.on,true);assert.equal(Karku.vaihdaAse(k),false,'pyörällä');
});
test('toinen hahmo on noin kymmenesosan nopeampi kaikessa',()=>{
  const a=Karku.hahmot.eka.liike,b=Karku.hahmot.toka.liike;for(const k of ['kavely','juoksu','vauhtiin','seis','kaannos'])assert.ok(b[k]/a[k]>1.06&&b[k]/a[k]<1.16,k+' '+b[k]/a[k]);
});
test('laskenta mahtuu reilusti ruutuun',()=>{
  const g=Karku.fresh('pako',3);put(g,0,900,20);run(g,2,x=>pilot(x,Maa.main,1,24));const t=performance.now();let n=0;run(g,8,x=>{n++;return pilot.last=quiet});const ms=(performance.now()-t)/n;
  assert.ok(ms<.5,'askel '+ms.toFixed(3)+' ms');console.log('    askel '+ms.toFixed(3)+' ms');
});

(async()=>{
  let bad=0;const part=n=>/^pako|tallennuspisteestä/.test(n)?'pako':/^laskenta/.test(n)?'kuorma':'muu',list=tests.filter(([n])=>!only||only===part(n));
  for(const [name,f] of list){try{f();console.log('ok  '+name)}catch(e){bad++;console.log('VIRHE '+name+'\n    '+String(e.message).split('\n').slice(0,4).join('\n    '))}}
  console.log(list.length-bad+'/'+list.length+' logiikkatestiä');process.exit(bad?1:0);
})();
