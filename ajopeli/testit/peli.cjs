'use strict';
// Kisan säännöt ilman selainta. OSA=botit1 | botit2 | tonaisy | reitti | kuorma ajaa yhden osan.
const assert=require('node:assert/strict'),{Maa,Ajo,Kisa,quiet,sarja}=require('./lataa.cjs');
const {abs,sin,cos,hypot,atan2,max,min,PI}=Math,h=Ajo.step,R=Kisa.reitti,osa=process.env.OSA,{test,loppu}=sarja('peli'+(osa?' '+osa:''));
const osat={};
// Kuski kohtaan s, vauhti v, sivuun e. Kaikki muu nollaan.
function vie(q,s,v=0,e=0,kulma=0){
  const p=Kisa.piste(s),b=q.g.bike;Object.assign(b,{x:p.x+p.dz*e,z:p.z-p.dx*e,yaw:atan2(p.dx,p.dz)+kulma,v,set:v,slide:0,drift:0,steer:0,lean:0,vy:0,wobble:0});b.y=Maa.ground(b.x,b.z);
  Object.assign(q.g.boy,{x:b.x,y:b.y,z:b.z,yaw:b.yaw,look:b.yaw});Object.assign(q,{i:p.i,s,ulkona:0,jumissa:0,suoja:0});q.portti=R.portit.filter(x=>x<s).length;
}
const alkuun=k=>{while(k.tila==='lahto')Kisa.advance(k,h,quiet);return k};
const lue=k=>{const l=k.events.splice(0);for(const q of k.kuskit)for(const e of q.g.events.splice(0))l.push({...e,kuka:q});return l};
/* Koko kisa. pelaaja: botin nimi, joka ajaa pelaajan pyörää, tai ohjausfunktio. */
function kisa(siemen,pelaaja){
  Ajo.reset();const k=Kisa.luo({siemen}),o={kaatui:0,palautus:0,tonaisy:0,ohitus:0,huippu:0,mutkavauhti:0},P=k.pelaaja;if(typeof pelaaja==='string')P.botti=Kisa.tavat[pelaaja];
  let jono='';const ennen=new Map();
  for(let n=0;n<120*260&&k.kuskit.some(q=>q!==P&&q.aika===null||q===P&&P.botti&&q.aika===null);n++){
    Kisa.advance(k,h,typeof pelaaja==='function'?pelaaja(k,P):quiet);
    for(const e of lue(k))if(e.k in o)o[e.k]++;
    if(n%12===0){
      const nyt=k.kuskit.filter(q=>q!==P||P.botti).sort((a,b)=>a.sija-b.sija).map(q=>q.avain).join();if(jono&&nyt!==jono&&k.t>4)o.ohitus++;jono=nyt;
      for(const q of k.kuskit){const b=q.g.bike;o.huippu=max(o.huippu,b.v);const v0=ennen.get(q);if(v0!==undefined&&q.g.boy.on&&!b.air&&!k.kuskit.some(e=>e!==q&&hypot(e.g.bike.x-b.x,e.g.bike.z-b.z)<4)&&q.s>R.alku+5&&(o.kiihtyi||0)<(b.v-v0)/(12*h))o.missa=[k.t.toFixed(1),q.nimi,q.s|0,v0,b.v],o.kiihtyi=max(o.kiihtyi||0,(b.v-v0)/(12*h));ennen.set(q,q.g.boy.on?b.v:undefined)}
    }
  }
  return {k,...o,ajat:Object.fromEntries(k.kuskit.map(q=>[q.avain,q.aika]))};
}
const siemenet=osa==='botit2'?[5,6,7,8,9]:[1,2,3,4];
osat.botit=()=>{
  const l=siemenet.map(n=>kisa(n,n%2?'sininen':'punainen'));
  test('kaikki kuskit pääsevät maaliin joka kisassa ('+l.length+' kisaa)',()=>{for(const [i,r] of l.entries()){for(const k in r.ajat)assert.ok(r.ajat[k]>95&&r.ajat[k]<160,'kisa '+siemenet[i]+': '+k+' '+r.ajat[k]);assert.equal(r.k.kuskit.map(q=>q.sija).sort().join(),'1,2,3,4');const j=[...r.k.kuskit].sort((a,b)=>a.sija-b.sija);for(let n=1;n<4;n++)assert.ok(j[n].aika>=j[n-1].aika,'sijat')}
    console.log('    ajat '+l.map(r=>Object.values(r.ajat).map(t=>t.toFixed(0)).join('/')).join(' '))});
  test('kuskit ovat eri tasoisia, ohittavat, tekevät virheitä ja kaatuvat joskus',()=>{
    const ka=n=>l.reduce((a,r)=>a+r.ajat[n],0)/l.length;assert.ok(ka('valkoinen')>ka('punainen')+1.5,'taso '+[ka('punainen'),ka('sininen'),ka('valkoinen')]);
    const s=n=>l.reduce((a,r)=>a+r[n],0);assert.ok(s('ohitus')>=l.length*2,'ohituksia '+s('ohitus'));assert.ok(s('kaatui')>=1&&s('kaatui')<=l.length*5,'kaatumisia '+s('kaatui'));assert.ok(s('palautus')<=l.length*1.5,'palautuksia '+s('palautus'));
    console.log('    ohituksia '+s('ohitus')+', kaatumisia '+s('kaatui')+', palautuksia '+s('palautus')+', kosketuksia '+s('tonaisy'));
  });
  test('botit eivät huijaa: samat ajoneuvon luvut, oletussäädöt ja vauhti pyörän rajoissa',()=>{
    for(const r of l){for(const q of r.k.kuskit){assert.equal(q.g.ajoneuvo,Ajo.Ajoneuvot.pyora);assert.deepEqual({...q.g.tuntuma},{...Ajo.tuntuma()})}assert.ok(r.huippu<Ajo.Ajoneuvot.pyora.huippu.tie+1.5,'huippu '+r.huippu*3.6);assert.ok(r.kiihtyi<Ajo.Ajoneuvot.pyora.veto.alku+12,'kiihtyvyys '+r.kiihtyi+' '+r.missa)}
  });
};
osat.botit1=osat.botit2=osat.botit;
osat.tonaisy=()=>{
  // Kaksi pyörää rinnakkain suoralla. Toinen tulee kylkeen sivuvauhdilla.
  const S=420,pari=(ero,sivu,va=20,vb=20)=>{
    const k=alkuun(Kisa.luo({botit:['sininen']})),[b,a]=k.kuskit;b.botti=null;vie(a,S,va,-ero/2);vie(b,S,vb,ero/2);a.g.bike.slide=sivu;return {k,a,b,A:a.g.bike,B:b.g.bike};
  };
  const nop=c=>[sin(c.yaw)*c.v+cos(c.yaw)*c.slide,cos(c.yaw)*c.v-sin(c.yaw)*c.slide],ohi=(b,s)=>{const p=Kisa.piste(s);return (b.x-p.x)*p.dz-(b.z-p.z)*p.dx};
  test('kylkikosketus työntää molempia, eikä vauhtia synny tyhjästä',()=>{
    const {k,a,b,A,B}=pari(.86,3),x0=ohi(B,B.x&&b.s),e0=a.g.ajoneuvo.paino*(nop(A)[0]**2+nop(A)[1]**2)+b.g.ajoneuvo.paino*(nop(B)[0]**2+nop(B)[1]**2);
    let osui=0;for(let i=0;i<60;i++){Kisa.advance(k,h,{...quiet,set:20});b.o.set=20;osui+=lue(k).filter(e=>e.k==='tonaisy').length}
    assert.ok(osui>=1&&osui<=3,'osumia '+osui);assert.ok(B.slide!==0||ohi(B,b.s)>x0+.02,'toinen ei liikahtanut');assert.ok(a.g.boy.on&&b.g.boy.on,'kevyt kosketus kaatoi');
    const e1=a.g.ajoneuvo.paino*(nop(A)[0]**2+nop(A)[1]**2)+b.g.ajoneuvo.paino*(nop(B)[0]**2+nop(B)[1]**2);assert.ok(e1<e0*1.03,'energia kasvoi '+e0+' → '+e1);
  });
  test('liikemäärä säilyy ja raskaampi liikkuu vähemmän',()=>{
    const isku=(ma,mb)=>{const {k,a,b,A,B}=pari(.70,3);a.g.ajoneuvo={...a.g.ajoneuvo,paino:ma};b.g.ajoneuvo={...b.g.ajoneuvo,paino:mb};const p0=nop(A),q0=nop(B);
      // Pelkkä töniminen: verrataan samaan askeleeseen ilman toista pyörää.
      const vert=pari(9,3);Kisa.advance(k,h,quiet);Kisa.advance(vert.k,h,quiet);const da=nop(A).map((v,i)=>v-nop(vert.A)[i]),db=nop(B).map((v,i)=>v-nop(vert.B)[i]);void p0;void q0;return [da,db]};
    for(const [ma,mb] of [[290,290],[290,580],[600,290]]){const [da,db]=isku(ma,mb);for(let i=0;i<2;i++)assert.ok(abs(da[i]*ma+db[i]*mb)<.06*ma,'liikemäärä '+[ma,mb,...da,...db]);const r=hypot(...da)/hypot(...db);assert.ok(abs(r-mb/ma)<.12*mb/ma,'painosuhde '+r)}
  });
  test('kova kylkiosuma kaataa sen, johon osutaan. Kevyt ei kaada ketään',()=>{
    // Tullaan suorassa kulmassa kylkeen.
    const kylkeen=v=>{const k=alkuun(Kisa.luo({botit:['sininen']})),[b,a]=k.kuskit;b.botti=null;vie(b,S,14,0);vie(a,S+.6,v,-1.75,PI/2);a.g.bike.set=v;let n=0;for(let i=0;i<50;i++){Kisa.advance(k,h,{...quiet,set:v});n+=lue(k).filter(e=>e.k==='tonaisy').length}return [n>0,a.g.boy.on,b.g.boy.on]};
    assert.deepEqual(kylkeen(4),[true,true,true]);assert.equal(kylkeen(13)[0],true);assert.equal(kylkeen(13)[2],false,'kova osuma ei kaatanut');
  });
  test('pyörät eivät mene sisäkkäin eikä töniminen anna pysyvää vauhtia takaa',()=>{
    const {k,a,b,A,B}=pari(0,0,24,20);vie(a,S-3,24,0);vie(b,S,20,0);let pienin=9;for(let i=0;i<360;i++){b.o.set=20;b.o.steer=0;Kisa.advance(k,h,{...quiet,set:24});lue(k);pienin=min(pienin,hypot(A.x-B.x,A.z-B.z));if(!a.g.boy.on||!b.g.boy.on)break}
    assert.ok(pienin>.75,'sisäkkäin '+pienin);assert.ok(B.v<24.5,'vauhtia '+B.v);
  });
  for(const [nimi,s,e] of [['asfaltilla',700,0],['hiekkatien mutkassa',1760,0]])test('botti ei jää jumiin paikallaan olevaan pelaajaan '+nimi,()=>{
    const k=alkuun(Kisa.luo({siemen:3})),P=k.pelaaja;vie(P,s,0,e,PI/2);let t=0;
    while(k.kuskit.some(q=>q!==P&&q.s<s+60)&&t<120){const b=P.g.bike;Kisa.advance(k,h,quiet);lue(k);P.jumissa=0;if(!P.g.boy.on||hypot(b.x-Kisa.piste(s).x,b.z-Kisa.piste(s).z)>1.2)vie(P,s,0,e,PI/2);t+=h}
    assert.ok(t<s/16+16,'viimeinen pääsi ohi vasta '+t.toFixed(0)+' s');
  });
  test('kaatunut pyörä hidastaa, mutta ei kaada takaa tulevaa',()=>{
    const {k,a,b,A}=pari(4,0);vie(b,S+12,.5,0);Ajo.crash(b.g,'Osuma',[0,0]);vie(a,S,16,0);let v=99;for(let i=0;i<150;i++){Kisa.advance(k,h,{...quiet,set:16});lue(k);v=min(v,A.v);if(!a.g.boy.on)break}assert.ok(a.g.boy.on,'kaatui');assert.ok(v<14.5,'ei hidastunut '+v);
  });
};
osat.reitti=()=>{
  test('reitti: noin 3,5 km maantietä ja hiekkaa, mäkiä, tiukkoja mutkia ja hyppy, ei esteitä tiellä',()=>{
    assert.ok(Kisa.matka>3200&&Kisa.matka<4200,'pituus '+Kisa.matka);const l=R.line.filter(p=>p.s>R.alku&&p.s<R.maali),hiekka=l.filter(p=>p.kind===2).length/l.length;assert.ok(hiekka>.2&&hiekka<.7,'hiekkaa '+hiekka);
    let ylos=0,tiukat=0,m=0;l.forEach((p,i)=>{if(i)ylos+=max(0,p.y-l[i-1].y);const t=abs(p.bend)>1/24;if(t&&!m)tiukat++;m=t});assert.ok(ylos>25,'nousua '+ylos);assert.ok(tiukat>=4,'tiukkoja '+tiukat);
    for(const p of l)for(const o of Maa.around(p.x,p.z)){if(o.rail)continue;const [d]=Maa.gap(o,p.x,p.z);assert.ok(d>1.2,'este ajolinjalla '+p.s.toFixed(0)+' '+(o.type||o.k||'')+' '+d.toFixed(2))}
  });
  test('hyppy irrottaa pyörän maasta kisavauhdilla',()=>{const {k}=kisaHypyt();assert.ok(k>.35,'pisin ilmalento '+k)});
  function kisaHypyt(){Ajo.reset();const k=Kisa.luo({siemen:2,botit:[]}),P=k.pelaaja;P.botti=Kisa.tavat.punainen;let a=0,m=0;while(P.aika===null&&k.t<200){Kisa.advance(k,h,quiet);lue(k);a=P.g.bike.air?a+h:0;m=max(m,a)}return {k:m}}
  test('oikaisu ei hyödytä: tarkistuspisteen ohi ajava ei etene eikä pääse maaliin',()=>{
    const k=alkuun(Kisa.luo({botit:[]})),P=k.pelaaja;for(let i=0;i<R.portit.length-1;i+=6){vie(P,R.portit[i]-20,0);P.portti=i;const p=Kisa.piste(R.portit[i]+60);Object.assign(P.g.bike,{x:p.x,z:p.z,y:Maa.ground(p.x,p.z)});P.i+=26;for(let n=0;n<12;n++)Kisa.advance(k,h,quiet);assert.equal(P.portti,i,'portti laskettiin');assert.ok(P.s<=R.portit[i]+.01,'eteni ohi portin '+P.s);assert.equal(Kisa.eksynyt(k,P),true)}
    // Suoraan maaliviivan yli ilman pisteitä.
    vie(P,R.maali-6,20);P.portti=3;for(let n=0;n<120;n++)Kisa.advance(k,h,{...quiet,set:20});assert.equal(P.aika,null);assert.equal(k.tila,'ajo');
    // Porttien väli on niin lyhyt, ettei laakson poikki pääse.
    for(let i=1;i<R.portit.length;i++)assert.ok(R.portit[i]-R.portit[i-1]<150);
  });
  test('jokainen tarkistuspiste kulkee tietä ajamalla ja aika pysähtyy maaliviivalle',()=>{
    const k=Kisa.luo({botit:[]}),P=k.pelaaja;P.botti=Kisa.tavat.valkoinen;let n=0,maali=0;while(P.aika===null&&k.t<200){Kisa.advance(k,h,quiet);for(const e of lue(k)){if(e.k==='portti')n++;if(e.k==='maali')maali++}}
    assert.equal(n,R.portit.length-1);assert.equal(maali,1);assert.equal(k.tila,'maali');const p=Kisa.piste(R.maali),b=P.g.bike;assert.ok(abs((b.x-p.x)*p.dx+(b.z-p.z)*p.dz)<2.5);const t=P.aika;for(let i=0;i<1200;i++)Kisa.advance(k,h,quiet);assert.equal(P.aika,t);assert.ok(abs(P.g.bike.v)<.6,'ei pysähdy maalin jälkeen '+P.g.bike.v);assert.ok(P.g.boy.on,'kaatui maalin jälkeen');
  });
  test('lähtölaskenta pitää pyörät paikoillaan, ja nopeuden saa asettaa valmiiksi',()=>{
    const k=Kisa.luo({siemen:1}),P=k.pelaaja,a=k.kuskit.map(q=>[q.g.bike.x,q.g.bike.z]),n=[];while(k.tila==='lahto'){Kisa.advance(k,h,{...quiet,set:27});for(const e of lue(k))if(e.k==='laskenta')n.push(e.n);if(k.tila==='lahto')k.kuskit.forEach((q,i)=>assert.ok(hypot(q.g.bike.x-a[i][0],q.g.bike.z-a[i][1])<.01))}
    assert.deepEqual(n,[3,2,1]);for(let i=0;i<120;i++)Kisa.advance(k,h,quiet);assert.ok(P.g.bike.v>8,'ei lähtenyt '+P.g.bike.v);assert.equal(P.sija>=1&&P.sija<=4,true);
  });
  test('kaatumisesta takaisin kyytiin alle neljässä sekunnissa, joka kohdassa',()=>{
    const ajat=[];for(const s of [300,900,1500,2100,2700,3300])for(const v of [12,24,38]){const k=alkuun(Kisa.luo({botit:[]})),P=k.pelaaja;vie(P,s,v);Ajo.crash(P.g,'Osuma',[0,0]);let t=0;while(!P.g.boy.on&&t<9){Kisa.advance(k,h,quiet);t+=h}ajat.push(t);assert.ok(t<4.2,'paluu '+t.toFixed(1)+' s kohdassa '+s+' vauhdista '+v)}
    ajat.sort((a,b)=>a-b);console.log('    paluu '+ajat[0].toFixed(1)+'–'+ajat.at(-1).toFixed(1)+' s, keskiarvo '+(ajat.reduce((a,b)=>a+b)/ajat.length).toFixed(1)+' s');
  });
  test('vedestä, eksyksistä ja jumista palautetaan reitille',()=>{
    let vesi=null,syvin=0;for(let x=-500;x<500;x+=6)for(let z=-600;z<600;z+=6){const d=Maa.water(x,z)-Maa.ground(x,z);if(d>syvin&&d<30){syvin=d;vesi=[x,z]}}assert.ok(syvin>1.2,'vesi '+syvin)
    for(const [nimi,f,raja] of [['vesi',b=>Object.assign(b,{x:vesi[0],z:vesi[1],y:Maa.ground(...vesi),v:0,set:0}),4.5],['metsä',b=>Object.assign(b,{x:b.x+60,z:b.z,y:Maa.ground(b.x+60,b.z),v:0,set:0}),7]]){
      const k=alkuun(Kisa.luo({botit:[]})),P=k.pelaaja;vie(P,900,0);f(P.g.bike);Object.assign(P.g.boy,{x:P.g.bike.x,z:P.g.bike.z,y:P.g.bike.y});let t=0,ok=false;while(t<raja&&!ok){Kisa.advance(k,h,quiet);t+=h;ok=lue(k).some(e=>e.k==='palautus')}
      assert.ok(ok,nimi+': ei palautettu');const p=Kisa.piste(P.s),b=P.g.bike;assert.ok(hypot(b.x-p.x,b.z-p.z)<4,nimi+': ei reitillä');assert.ok(P.g.boy.on);assert.ok(Maa.water(b.x,b.z)<Maa.ground(b.x,b.z)+.2);
    }
  });
  test('sladin säädöt koskevat vain pelaajaa',()=>{const k=Kisa.luo({saadot:{kulma:5,kaanto:1,suora:1,palautus:5}}),o={...Ajo.tuntuma()};for(const q of k.kuskit)if(q.botti)assert.deepEqual({...q.g.tuntuma},o);else for(const n of ['kulma','kaanto','suora','palautus'])assert.notEqual(q.g.tuntuma[n],o[n],n)});
  test('harjoittelussa ei ole botteja ja liidin aukeaa vain 150 km/h vauhdissa, kisassa ei koskaan',()=>{
    for(const [laji,v,ok] of [['harjoitus',38,false],['harjoitus',42.5,true],['kisa',42.5,false]]){const k=alkuun(Kisa.luo({laji})),P=k.pelaaja;assert.equal(k.kuskit.length,laji==='kisa'?4:1);vie(P,300,v);assert.equal(!!Ajo.canGlide(P.g),ok,laji+' '+v*3.6);Ajo.glide(P.g);assert.equal(!!P.g.bike.wing,ok)}
  });
};
osat.kuorma=()=>test('neljän kuskin laskenta on alle 0,35 ms askelta kohti',()=>{
  const k=Kisa.luo({siemen:1});k.pelaaja.botti=Kisa.tavat.sininen;const l=[];for(let j=0;j<60;j++){const t=performance.now();for(let i=0;i<120;i++){Kisa.advance(k,h,quiet);lue(k)}l.push((performance.now()-t)/120)}l.sort((a,b)=>a-b);console.log('    askel '+l[30].toFixed(3)+' ms, raskain sekunti '+l.at(-1).toFixed(3)+' ms');assert.ok(l[30]<.35,'askel '+l[30]);
});
for(const n of osa?[osa]:['botit','tonaisy','reitti','kuorma'])osat[n]();
loppu();
