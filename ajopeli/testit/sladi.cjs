'use strict';
/* Sladin hyöty ja vauhdin palautus. Ajetaan 6,4 metriä leveää testirataa: suora, mutka ja suora. Kummallekin tavalle haetaan nopein vauhti,
   jolla pysyy radalla, joten vertailu ei riipu siitä, millä nopeudella mutkaan sattuu tulemaan. */
const assert=require('node:assert/strict'),{tasainen,quiet,sarja}=require('./lataa.cjs');
const {abs,sin,cos,atan,atan2,hypot,min,max,sign,sqrt,PI}=Math,wrap=a=>atan2(sin(a),cos(a)),sat=x=>min(1,max(0,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
const maa=[tasainen(0),tasainen(1)],h=maa[0].step;
// Rata: ennen suoraa, kaari säteellä r ja kulmalla kulma, sitten suoraa.
function rata(r,kulma,ennen=90,jalkeen=140){
  const kaari=r*kulma,pit=ennen+kaari+jalkeen;
  const at=s=>{if(s<=ennen)return [0,s,0];const a=min(kulma,(s-ennen)/r),x=r*(1-cos(a)),z=ennen+r*sin(a),o=max(0,s-ennen-kaari);return [x+sin(a)*o,z+cos(a)*o,a]};
  return {at,pit,ennen,kaari,r};
}
// Kohta radalla: haetaan edellisen läheltä.
const kohta=(R,b,s)=>{for(let k=0;k<4;k++){const [x,z,a]=R.at(s);s+=(b.x-x)*sin(a)+(b.z-z)*cos(a)}const [x,z,a]=R.at(s);return [s,(b.x-x)*cos(a)-(b.z-z)*sin(a)]};
function aja(P,R,{v0,vc,sladi,saadot,ajoneuvo='pyora',jarru=12}){
  const g=P.fresh({paikka:{x:0,z:0,yaw:0},saadot,ajoneuvo}),b=g.bike;b.v=b.set=v0;let s=0,e=0,t=0,ulos=0,ylin=0;
  while(s<R.pit&&t<40){
    [s,e]=kohta(R,b,s);ulos=max(ulos,abs(e));if(ulos>3.2)return null;ylin=max(ylin,b.v);
    const mutkassa=s>R.ennen-b.v*.16&&s<R.ennen+R.kaari-b.v*.16,raja=s<R.ennen?sqrt(vc*vc+2*jarru*max(0,R.ennen-2-s)):s<R.ennen+R.kaari-b.v*.25?vc:99,set=min(v0,raja);
    const D=3+b.v*.30,[x,z]=R.at(s+D),d=hypot(x-b.x,z-b.z),kulma=wrap(atan2(x-b.x,z-b.z)-b.yaw)-(b.turn-(mutkassa?b.v/R.r:0))*.13,k=2*sin(kulma)/d;
    const steer=max(-1,min(1,atan(k*b.v*b.v/(9.8*1.95))/(.16+.76*smooth(b.v/15))));
    P.advance(g,h,{...quiet,steer,set,brake:b.v>set+1?sat((b.v-set)/3):0,slide:sladi&&(R.r<1e4?mutkassa:s>R.ennen&&s<R.ennen+60)?-(sign(steer)||1)*sladi:0});t+=h;
    if(g.boy.fall)return null;
  }
  return {t,v:b.v,ylin};
}
// Nopein vauhti, jolla rata pysyy alla.
function paras(P,R,o){let m=null;for(let vc=min(o.v0,60);vc>6;vc-=.5){const q=aja(P,R,{...o,vc});if(q&&(!m||q.t<m.t))m={...q,vc};if(m&&vc<m.vc-3)break}return m}
module.exports={maa,rata,aja,paras,kohta};
if(require.main===module){
  const {test,loppu}=sarja('sladi'),km=v=>(v*3.6).toFixed(0),taso=[1,2,3,4,5];
  test('tiukka mutka: sladilla nopeampi kuin ilman, jokaisella palautuksella',()=>{
    for(const [P,pinta] of [[maa[1],'asfaltti'],[maa[0],'hiekka']])for(const [r,v0] of [[14,25],[20,30]]){
      const R=rata(r,PI/2),ilman=paras(P,R,{v0,saadot:{palautus:1}}),l=taso.map(p=>paras(P,R,{v0,sladi:1,saadot:{palautus:p}}));
      console.log('    '+pinta+' r '+r+' m, tulo '+km(v0)+': ilman '+ilman.t.toFixed(2)+' s ('+km(ilman.vc)+'), sladi '+l.map(q=>q.t.toFixed(2)).join(' ')+' s ('+km(l[2].vc)+')');
      l.forEach((q,i)=>assert.ok(q.t<ilman.t-.05,pinta+' r '+r+', palautus '+taso[i]+': '+q.t+' ei voita '+ilman.t));
      for(let i=1;i<5;i++)assert.ok(l[i].t<=l[i-1].t+.02,'palautus ei saa hidastaa');
    }
  });
  test('suora ja loiva mutka: sladi ei kannata millään säädöllä',()=>{
    for(const [P,pinta] of [[maa[1],'asfaltti'],[maa[0],'hiekka']])for(const [r,kulma,v0] of [[1e6,1e-6,30],[1e6,1e-6,45],[150,PI/5,30],[220,PI/5,38],[90,PI/4,25]]){
      const v=pinta==='hiekka'?min(v0,36):v0,R=rata(r,kulma),ilman=aja(P,R,{v0:v,vc:v,saadot:{palautus:1}});assert.ok(ilman,pinta+' r '+r+' ei mahdu ilman sladia');
      for(const p of taso)for(const s of [.4,1])for(const muut of [3,5]){const q=aja(P,R,{v0:v,vc:v,sladi:s,saadot:{palautus:p,kulma:muut,suora:muut,kaanto:muut}});if(q)assert.ok(q.t>=ilman.t-.004,pinta+' r '+r+' palautus '+p+' muut '+muut+' sladi '+s+': '+q.t.toFixed(3)+' < '+ilman.t.toFixed(3))}
    }
  });
  // Sama sladi kahdesti, ilman palautusta ja sen kanssa. g.set pidetään, joten ero on pelkkä palautus.
  const sladaa=(saadot,{v=25,set=25,kesto=1.2,jalkeen=2,ohjaus=1,pinta=1,jarru=0,uusi=false}={})=>{
    const P=maa[pinta],g=P.fresh({paikka:{x:0,z:0,yaw:0},saadot}),b=g.bike;b.v=v;b.set=set;const l=[];
    for(let t=0;t<.2+kesto+jalkeen;t+=h){const s=t>.2&&t<.2+kesto||uusi&&t>.35+kesto&&t<.6+kesto;P.advance(g,h,{...quiet,set,steer:t<.2+kesto?ohjaus:0,slide:s?-sign(ohjaus):0,brake:t>.25+kesto?jarru:0});l.push({t:t-.2-kesto,v:b.v,yaw:b.yaw,k:{...b.korvaus}})}
    return l;
  };
  test('palautus on korvaus: osuus säädön mukaan, pehmeästi noin 0,8 sekunnissa, ei koskaan yli',()=>{
    const osuudet=[0];
    for(const v of [16,25,38])for(const pinta of [0,1])for(const set of [v,v*.92,v*1.2]){
      const nolla=sladaa({palautus:1},{v,set,pinta});assert.ok(nolla.every(q=>q.k.anti===0),'taso 1 ei ole pois');
      for(const p of [2,3,4,5]){
        const l=sladaa({palautus:p},{v,set,pinta}),n=l.findIndex((q,i)=>i>5&&!q.k.auki&&l[i-1].k.auki);assert.ok(n>0,'sladi ei päättynyt');
        const K=l[n],menetys=max(0,K.k.ennen-K.v),osa=[0,.32,.6,.8,.95][p-1];
        for(let i=0;i<n;i++)assert.equal(l[i].v,nolla[i].v,'palautus alkoi kesken sladin');
        assert.ok(K.k.anti<=osa*menetys+.06,'palautus antaa liikaa: '+K.k.anti+' / '+menetys);
        // Moottori kiihdyttää asetettuun nopeuteen kuten ennenkin. Palautus lisää siihen enintään oman osansa.
        for(let i=n;i<l.length;i++){
          // Asetettu nopeus on katto. Sladia edeltäneen vauhdin yli pääsee vain moottori, samalla kiihtyvyydellä kuin ilman palautusta.
          if(set<=v)assert.ok(l[i].v<=max(nolla[i].v,set)+.05,'vauhti '+l[i].v+' yli asetetun '+set);
          if(i>n&&l[i-1].v>=K.k.ennen)assert.ok(l[i].v-l[i-1].v<=max(...nolla.slice(n).map((q,j,a)=>j?q.v-a[j-1].v:0))+1e-6,'palautus vei yli sladia edeltäneen vauhdin');
          assert.ok(l[i].v-nolla[i].v<=K.k.anti+.02,'lisä '+(l[i].v-nolla[i].v)+' yli korvauksen '+K.k.anti);
          if(i>n)assert.ok(abs(l[i].v-l[i-1].v)/h<22,'nykäys');
        }
        assert.ok(l.every(q=>q.t<K.t+.82||q.k.anti===0),'palautus kestää yli 0,8 s');
        if(v===25&&pinta===1&&set===v)osuudet.push(K.k.anti/menetys);
      }
    }
    console.log('    palautuva osuus tasoilla 1–5: '+osuudet.map(o=>(o*100).toFixed(0)+' %').join(', '));
    assert.ok(osuudet[2]>.45&&osuudet[2]<=.601&&osuudet[4]<=.951&&osuudet[4]>osuudet[3]&&osuudet[3]>osuudet[2]&&osuudet[2]>osuudet[1]);
  });
  test('pieni heilautus, jarrutus ja kaatuminen eivät anna vauhtia',()=>{
    for(const p of [3,5]){
      const a=sladaa({palautus:p},{kesto:.22}).at(-1),K=sladaa({palautus:p},{kesto:.22}).reduce((m,q)=>max(m,q.k.auki?0:q.k.anti),0);assert.ok(K<.25,'pieni heilautus antoi '+K);void a;
      const j=sladaa({palautus:p},{jarru:1}).filter(q=>q.t>.3);assert.ok(j.every(q=>q.k.anti===0),'jarru ei peru palautusta');
      // Peräkkäiset heilautukset eivät kasaa vauhtia yli ensimmäisen lähtövauhdin.
      const u=sladaa({palautus:p},{uusi:true});assert.ok(u.every(q=>q.v<=25.3),'kasautui');
    }
    const P=maa[1],g=P.fresh({paikka:{x:0,z:0,yaw:0},saadot:{palautus:5}});g.bike.korvaus.anti=3;P.crash(g,'Osuma');P.palauta(g,{x:0,z:0,yaw:0});assert.equal(g.bike.korvaus.anti,0);
  });
  test('säädöt: kulma, kääntöapu ja suoristuminen muuttavat sitä mitä lupaavat, 3 on Karkun arvo',()=>{
    const P=maa[1],T=P.tuntuma();for(const k of ['kulma','kaanto','suora'])assert.equal(T[k],1);assert.equal(T.palautus,.6);
    const mitat=saadot=>{const g=P.fresh({paikka:{x:0,z:0,yaw:0},saadot:{palautus:1,...saadot}}),b=g.bike;b.v=b.set=25;let kulma=0,k90=0,suora=0;for(let t=0;t<5;t+=h){const on=b.yaw<PI/2&&!k90;if(!on&&!k90)k90=t;P.advance(g,h,{...quiet,set:25,steer:on?1:0,slide:on?-1:0});kulma=max(kulma,abs(b.drift));if(k90&&!suora&&abs(b.drift)<.08)suora=t-k90}return {kulma,k90,suora}};
    const l=k=>taso.map(n=>mitat({[k]:n})),rivi=(n,a,f)=>console.log('    '+n+': '+a.map(f).join(' '));
    const a=l('kulma'),b=l('kaanto'),c=l('suora');rivi('perän kulma °',a,q=>(q.kulma*57.3).toFixed(0));rivi('90 astetta s',b,q=>q.k90.toFixed(2));rivi('suoristuu s',c,q=>q.suora.toFixed(2));
    for(let i=1;i<5;i++){assert.ok(a[i].kulma>a[i-1].kulma+.03,'kulma');assert.ok(b[i].k90<b[i-1].k90-.01,'kääntöapu');assert.ok(c[i].suora<c[i-1].suora-.01,'suoristuminen')}
  });
  loppu();
}
