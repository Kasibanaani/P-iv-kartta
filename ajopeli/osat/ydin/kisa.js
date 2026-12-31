// Kisa: reitti, tarkistuspisteet, botit, töniminen ja tulokset. Jokainen kuski ajaa samalla fysiikalla (Ajo). Ei piirtoa eikä selainta.
function teeKisa(Maa,Ajo){
  'use strict';
  const {min,max,sin,cos,sqrt,abs,hypot,atan2,atan,floor,round,sign,PI}=Math;
  const {clamp,sat,lerp,smooth,follow,wrap,water,ground}=Maa,R=Maa.reitti,L=R.line,VALI=R.vali,N=L.length,h=Ajo.step;
  const piste=s=>{const k=clamp(s/VALI,0,N-1.001),i=floor(k),t=k-i,a=L[i],b=L[i+1];return {x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),dx:lerp(a.dx,b.dx,t),dz:lerp(a.dz,b.dz,t),w:a.w,i}};

  /* ---- Ajolinja ----
     Loivin rata tien sisällä, laskettu kerran. ohi on etäisyys keskiviivasta (oikealle +), mutka radan kaarevuus ja harja mäen jyrkkyys hypyn kohdalla. */
  const linja=(()=>{
    const ohi=new Float32Array(N),tila=L.map(p=>max(.6,p.w-1.15)),X=i=>L[i].x+L[i].dz*ohi[i],Z=i=>L[i].z-L[i].dx*ohi[i];
    // Karkeasta hienoon: ensin pitkä kaari, sitten tarkennus.
    for(const [e,n] of [[10,120],[6,120],[3,160],[2,120],[1,40]])for(let k=0;k<n;k++)for(let i=2*e;i<N-2*e;i++){
      const x=(4*(X(i-e)+X(i+e))-X(i-2*e)-X(i+2*e))/6-X(i),z=(4*(Z(i-e)+Z(i+e))-Z(i-2*e)-Z(i+2*e))/6-Z(i);
      ohi[i]=clamp(ohi[i]+(x*L[i].dz-z*L[i].dx)*.9,-tila[i],tila[i]);
    }
    const x=L.map((p,i)=>X(i)),z=L.map((p,i)=>Z(i)),mutka=new Float32Array(N),harja=new Float32Array(N);
    for(let i=3;i<N-3;i++){
      const a=atan2(x[i]-x[i-3],z[i]-z[i-3]),b=atan2(x[i+3]-x[i],z[i+3]-z[i]);mutka[i]=wrap(b-a)/max(1,(hypot(x[i]-x[i-3],z[i]-z[i-3])+hypot(x[i+3]-x[i],z[i+3]-z[i]))/2);
      harja[i]=max(0,(2*ground(x[i],z[i])-ground(x[i-3],z[i-3])-ground(x[i+3],z[i+3]))/81);
    }
    return {ohi,x,z,mutka,harja,sora:Uint8Array.from(L,p=>p.kind===2?1:0)};
  })();

  /* ---- Bottien taso ja tapa ----
     pito: sivukiihtyvyys, johon kuski uskaltaa (m/s²). sora: paljonko pidosta uskaltaa hiekalla. jarru: kuinka myöhään jarrutetaan. huippu m/s. sladi: mutkan säde metreinä, josta alkaen perä irrotetaan.
     virhe: todennäköisyys mutkaa kohti. tila: kuinka lähelle toista ajetaan. Vauhti tulee samoista ajoneuvon luvuista kuin pelaajalla. */
  const tavat={
    // nro valitsee takin ja maalin värin piirrossa (kuva/03-varjostimet.js, dyes). Pelaaja on 0.
    punainen:{nro:1,nimi:'Punainen',vari:0xb3262b,pito:17.4,jarru:9.8,huippu:49.5,sora:.66,sladi:32,virhe:.075,tila:1.05,hyppy:2.1,lahto:.16},
    sininen:{nro:2,nimi:'Sininen',vari:0x2c5fa8,pito:16.0,jarru:8.6,huippu:46.5,sora:.74,sladi:24,virhe:.028,tila:1.5,hyppy:1.7,lahto:.30},
    valkoinen:{nro:3,nimi:'Valkoinen',vari:0xece8df,pito:11.8,jarru:7,huippu:41.5,sora:.76,sladi:0,virhe:.05,tila:1.8,hyppy:1.4,lahto:.44}
  };
  // Nopeus joka kohdassa: mutka, mäki ja jarrutusmatka seuraavaan mutkaan.
  function vauhdit(T,A){
    const v=new Float32Array(N),{mutka,harja,sora}=linja,M=A.huippu,huippu=T.huippu*M.tie/50.02;
    for(let i=0;i<N;i++)v[i]=min(huippu,sora[i]?M.hiekka*T.huippu/50:99,sqrt(T.pito*A.botti.pito*(sora[i]?T.sora:1)/max(1e-4,abs(mutka[i]))),sqrt(Ajo.G*T.hyppy/max(1e-4,harja[i])));
    // Harjan jälkeen pyörä on ilmassa: siellä ei jarruteta.
    const lento=new Uint8Array(N);for(let i=0;i<N;i++)if(harja[i]>.012)for(let j=i;j<min(N,i+11);j++)lento[j]=1;
    for(let i=N-2;i>=0;i--)v[i]=min(v[i],sqrt(v[i+1]**2+2*(lento[i]?.6:T.jarru*(sora[i]?.72:1))*VALI));
    return v;
  }
  // Lasketaan ajoneuvoa kohti kerran, kun sitä ensimmäisen kerran tarvitaan.
  const taulut=new Map(),vauhtiOf=(T,A)=>{const k=T.nro+A.nimi;let v=taulut.get(k);if(!v)taulut.set(k,v=vauhdit(T,A));return v};
  const arpoja=n=>()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};

  /* ---- Uusi kisa ---- */
  const LASKENTA=3.4,HARJOITUS=1.0;
  // Lähtöruudukko 2 × 2: rauhallisin edessä, pelaaja viimeisenä. Kohta on metriä lähtöviivasta taaksepäin ja sivuun.
  const ruudut=[[4,-1.7],[7.5,1.7],[11,-1.7],[14.5,1.7]];
  function luo({laji='kisa',saadot,siemen=1,ajoneuvo='pyora',botit=['valkoinen','sininen','punainen']}={}){
    const kisa=laji==='kisa',k={laji,ajoneuvo,tila:'lahto',t:-(kisa?LASKENTA:HARJOITUS),events:[],askel:0,maalissa:0,kuskit:[]};
    const lista=kisa?[...botit,null]:[null];
    lista.forEach((b,n)=>{
      const [taa,sivu]=kisa?ruudut[n]:[5,1.2],p=piste(R.alku-taa),paikka={x:p.x+p.dz*sivu,z:p.z-p.dx*sivu,yaw:atan2(p.dx,p.dz)};
      const g=Ajo.fresh({paikka,ajoneuvo,liidin:!kisa,saadot:b?undefined:saadot});
      const q={g,botti:b?tavat[b]:null,avain:b||'pelaaja',nro:b?tavat[b].nro:0,nimi:b?tavat[b].nimi:'Sinä',vari:b?tavat[b].vari:null,i:p.i,s:R.alku-taa,portti:0,etaisyys:0,aika:null,kierrokset:[],vauhti:b?vauhtiOf(tavat[b],Ajo.Ajoneuvot[ajoneuvo]):null,sija:n+1,ohi:false,ulkona:0,jumissa:0,suoja:0,vesi:0,liitanyt:false,siirto:0,
        rnd:arpoja(siemen*97+n*13),o:{steer:0,set:0,brake:0,pull:0,x:0,y:0,slide:0},sivu:0,virhe:null,mutkassa:false,paiva:1,aalto:0,kosketus:0,vaisto:0};
      q.paiva=.985+.035*q.rnd();q.aalto=q.rnd()*6;k.kuskit.push(q);if(!b)k.pelaaja=q;
    });
    return k;
  }

  /* ---- Kulku reitillä ----
     Kohta haetaan edellisen läheltä. Seuraavan tarkistuspisteen yli ei pääse ennen kuin sen kautta on ajettu. */
  const PORTTI=15;
  function seuraa(k,q){
    const b=q.g.boy.on?q.g.bike:q.g.boy;let m=1e9,j=q.i;
    for(let i=max(0,q.i-8);i<=min(N-1,q.i+14);i++){const d=(L[i].x-b.x)**2+(L[i].z-b.z)**2;if(d<m){m=d;j=i}}
    const p=L[j],eteen=(b.x-p.x)*p.dx+(b.z-p.z)*p.dz;q.etaisyys=abs((b.x-p.x)*p.dz-(b.z-p.z)*p.dx)+max(0,abs(eteen)-VALI);q.sivulla=(b.x-p.x)*p.dz-(b.z-p.z)*p.dx;
    const s=p.s+clamp(eteen,-VALI,VALI);
    if(q.portti<R.portit.length){
      const e=R.portit[q.portti],c=piste(e),C=R.kierros,viiva=C&&(q.portti+1)%C.portteja===0;
      if(hypot(c.x-b.x,c.z-b.z)<PORTTI&&s>(viiva?e-1e-6:e-1.5)){
        // Kisan aika lasketaan maaliviivasta, ei portin reunasta.
        // Kierros tulee täyteen lähtöviivalla. Harjoittelussa niitä riittää: matka siirtyy kierroksen taaksepäin.
        if(viiva){const alku=q.kierrokset.reduce((a,b)=>a+b,0);q.kierrokset.push(k.t-alku);k.events.push({k:'kierros',q,n:q.kierrokset.length,aika:k.t-alku});if(k.laji==='harjoitus'&&(q.portti+1)/C.portteja>=2){q.portti-=C.portteja-1;q.i=j-C.pisteet;q.s=s-C.matka;return}}
        if(q.portti===R.portit.length-1){if(s>=e&&q.etaisyys<PORTTI){q.portti++;q.aika=k.t;q.sija=++k.maalissa;k.events.push({k:'maali',q})}}
        else{q.portti++;k.events.push({k:'portti',q})}
      }
    }
    const raja=q.portti<R.portit.length?R.portit[q.portti]:1e9;
    q.ohi=s>raja+6;q.i=q.ohi?min(j,Math.ceil(raja/VALI)+6):j;q.s=min(s,raja);
  }
  // Meneillään oleva kierros 1…n.
  const kierros=q=>R.kierros?min(q.botti||q.aika!==null?R.kierros.n:99,q.kierrokset.length+1):1;
  const jaljella=q=>max(0,R.maali-q.s);
  function sijat(k){
    const l=k.kuskit.filter(q=>q.aika===null).sort((a,b)=>b.s-a.s);l.forEach((q,i)=>q.sija=k.maalissa+i+1);
  }

  /* ---- Palautus reitille ---- */
  function palautuspaikka(k,q){
    let s=max(3,q.s);
    // Ei veteen eikä toisen kuskin päälle.
    for(let n=0;n<12;n++){const p=piste(s);if(water(p.x,p.z)<ground(p.x,p.z)+.1)break;s-=4}
    const p=piste(s);let paras=0,pisteet=-1;
    for(const e of [0,-1.5,1.5]){let m=99;for(const o of k.kuskit)if(o!==q)m=min(m,hypot(o.g.bike.x-p.x-p.dz*e,o.g.bike.z-p.z+p.dx*e));if(e===0)m+=.5;if(m>pisteet&&!(pisteet>5)){pisteet=m;paras=e}}
    return {x:p.x+p.dz*paras,z:p.z-p.dx*paras,yaw:atan2(p.dx,p.dz)};
  }
  function palauta(k,q){
    Ajo.palauta(q.g,palautuspaikka(k,q));q.ulkona=q.jumissa=q.vesi=q.siirto=0;q.virhe=null;q.sivu=0;q.suoja=1.6;q.i=round(q.s/VALI);k.events.push({k:'palautus',q});
  }
  // Pelaajalle tarjotaan palautusta, kun reitti on karannut. Kisassa se tapahtuu lopulta itsestään.
  const eksynyt=(k,q)=>k.tila!=='lahto'&&q.aika===null&&q.g.boy.on&&!q.g.bike.wing&&!q.g.bike.air&&(q.ohi||q.etaisyys>24||q.jumissa>1.5);
  function vahdi(k,q,dt){
    const g=q.g,b=g.bike,maa=b.wing?0:water(b.x,b.z)-ground(b.x,b.z,b.y+1),kisa=k.laji==='kisa'||q.botti;
    q.vesi=!b.wing&&!b.air&&maa>.95&&b.y<water(b.x,b.z)?q.vesi+dt:0;
    const yrittaa=q.aika===null&&(q.botti?k.tila!=='lahto':b.set>3);q.jumissa=g.boy.on&&!b.wing&&!b.air&&yrittaa&&abs(b.v)<1.6?q.jumissa+dt:0;
    q.ulkona=kisa&&eksynyt(k,q)&&(q.ohi||q.etaisyys>24)?q.ulkona+dt:0;
    if(q.vesi>1||g.jumi||q.jumissa>(q.botti?2.6:4.5)||q.ulkona>(q.botti?1.5:5))palauta(k,q);
    // Palautettu kuski saa hetken lähteä liikkeelle ennen kuin häntä voi töniä.
    q.suoja=max(0,q.suoja-dt);if(g.boy.on)g.suunta=atan2(L[q.i].dx,L[q.i].dz);
  }

  /* ---- Botti ----
     Päättää 30 kertaa sekunnissa: kohde ajolinjalta, vauhti taulukosta, väistöt muista kuskeista. */
  function paata(k,q,dt){
    const T=q.botti,b=q.g.bike,o=q.o,v=max(0,b.v),i=q.i,TILA=T.tila+q.g.ajoneuvo.botti.tila;
    if(!q.g.boy.on||b.air){o.steer*=.8;o.slide=0;o.brake=0;return}
    // Virhe: mutkaan tullaan liian lujaa tai linja lipsuu. Se päätetään mutkan alussa.
    const edessa=min(N-1,i+3+round(v*.55/VALI)),tiukka=abs(linja.mutka[edessa])>1/70;
    if(tiukka&&!q.mutkassa&&q.rnd()<T.virhe)q.virhe={t:.7+q.rnd()*.8,vauhti:1.12+.28*q.rnd(),sivu:(q.rnd()-.5)*3.4};
    q.mutkassa=tiukka;if(q.virhe&&(q.virhe.t-=dt)<0)q.virhe=null;
    // Muut kuskit: ohitus sieltä, missä on tilaa, ja väli rinnalla. Pitkä kosketus päättyy siihen, että botti antaa tilaa.
    const w=L[i].w-.8;let aie=0,katto=99,varaa=0;
    q.kosketus=max(0,q.kosketus-dt*.6);q.vaisto=max(0,q.vaisto-dt);
    for(const e of k.kuskit){
      if(e===q||e.g.bike.wing)continue;
      const c=e.g.bike,ds=e.g.boy.on?e.s-q.s:((c.x-b.x)*L[i].dx+(c.z-b.z)*L[i].dz),oma=q.sivulla,toinen=e.g.boy.on?e.sivulla:(c.x-L[i].x)*L[i].dz-(c.z-L[i].z)*L[i].dx,rako=toinen-oma,suhde=v-(e.g.boy.on?c.v:0);
      if(abs(ds)<2.6&&abs(rako)<TILA+.9){aie+=-sign(rako||q.rnd()-.5)*(TILA+.9-abs(rako))*1.2;varaa=1}
      else if(ds>0&&ds<9+max(0,suhde)*2.2&&suhde>-1.5){
        const linjalla=linja.ohi[min(N-1,i+3)]+q.sivu;
        if(abs(toinen-linjalla)<TILA+.7){
          const vas=toinen-(TILA+.75),oik=toinen+(TILA+.75),kohti=abs(vas-linjalla)<abs(oik-linjalla)&&vas>-w||oik>w?vas:oik;
          if(kohti>-w-.3&&kohti<w+.3)aie+=kohti-linjalla;else katto=min(katto,max(3,(e.g.boy.on?c.v:0)+(ds-4)*.5));
          if(ds<4.5&&abs(rako)<1.0)katto=min(katto,max(2,(e.g.boy.on?c.v:0)+.5));
          varaa=1;
        }
      }
    }
    if(q.vaisto>0)katto=min(katto,max(3,v-3));
    q.sivu=follow(q.sivu,varaa?clamp(q.sivu+aie,-2*w,2*w):0,varaa?3.2:.9,dt);
    // Kohde edessä ja sen vaatima kallistus samasta kaavasta, jolla pyörä kääntyy.
    const pehmea=1-(b.tar??1),matka=3.6+v*(.36+.10*pehmea),j=min(N-1,i+matka/VALI),a=floor(j),t=j-a,n=min(N-1,a+1);
    const lin=lerp(linja.ohi[a],linja.ohi[n],t),raja=max(.5,lerp(L[a].w,L[n].w,t)-.55),sivu=clamp(lin+q.sivu+.45*sin(q.aalto+q.s*.021)+(q.virhe?q.virhe.sivu*.6:0),-raja,raja);
    const X=lerp(L[a].x,L[n].x,t)+lerp(L[a].dz,L[n].dz,t)*sivu,Z=lerp(L[a].z,L[n].z,t)-lerp(L[a].dx,L[n].dx,t)*sivu;
    // Pyörän kallistus tulee viiveellä, joten jo alkanut käännös lasketaan mukaan.
    const tie=linja.mutka[min(N-1,i+2)]*v,D=max(1.5,hypot(X-b.x,Z-b.z)),e=wrap(atan2(X-b.x,Z-b.z)-b.yaw-atan(b.slide/max(6,v))*(.6+.35*pehmea)-(b.turn-tie)*(v>8?.16:0)),kaari=2*sin(clamp(e,-1.45,1.45))/D,M=q.g.ajoneuvo;
    const ohjaus=v<6?e*1.5:atan(kaari*v*v/(9.8*M.kaarre))/(M.kallistus.hidas+M.kallistus.nopea*smooth(v/M.kallistus.vauhti));
    let vauhti=(q.vauhti||=vauhtiOf(T,q.g.ajoneuvo))[min(N-1,i+1)]*q.paiva*(q.virhe?q.virhe.vauhti:1);
    const harha=abs(q.sivulla-lin-q.sivu);if(harha>1.6)vauhti*=max(.5,1-(harha-1.6)*.09);if(q.etaisyys>L[i].w+1)vauhti=min(vauhti,17);if(abs(e)>.7)vauhti=min(vauhti,9);
    vauhti=min(vauhti,katto);
    const kaanto=lerp(1,.78,pehmea);o.steer=clamp(ohjaus,-kaanto,kaanto);o.set=max(4,vauhti);o.brake=v>vauhti+1.6?min(sat((v-vauhti)/5),lerp(1,abs(o.steer)>.45?.25:.9,pehmea)):0;o.pull=0;
    const kireys=abs(linja.mutka[min(N-1,i+2)]);
    o.slide=T.sladi&&q.etaisyys<L[i].w&&!q.virhe&&o.brake<.3&&kireys>1/T.sladi&&abs(o.steer)>.45&&v>8?-sign(o.steer):0;
  }

  /* ---- Töniminen ----
     Pyörät ovat kapseleita. Työntö jakautuu painon ja vauhtieron mukaan, osa menee luisuksi. Kova kylkiosuma kaataa sen, johon osutaan. */
  function lahin(a,b,pa,pb){
    // Kahden janan lyhin väli tasossa: molempien päät toista janaa vasten riittää, kun janat eivät leikkaa.
    const A=[sin(a.yaw),cos(a.yaw)],B=[sin(b.yaw),cos(b.yaw)];let m=null;
    const koe=(x,z,o,U,p,kaanna,t)=>{const s=clamp((x-o.x)*U[0]+(z-o.z)*U[1],-p,p),dx=x-o.x-U[0]*s,dz=z-o.z-U[1]*s,d=hypot(dx,dz);if(!m||d<m.d)m={d,nx:(kaanna?-dx:dx)/(d||1),nz:(kaanna?-dz:dz)/(d||1),ta:kaanna?s:t,tb:kaanna?t:s}};
    for(const t of [-pa,0,pa])koe(a.x+A[0]*t,a.z+A[1]*t,b,B,pb,false,t);
    for(const t of [-pb,0,pb])koe(b.x+B[0]*t,b.z+B[1]*t,a,A,pa,true,t);
    return m;
  }
  function tonaise(k,p,q){
    const ga=p.g,gb=q.g,a=ga.bike,b=gb.bike;if(!ga.boy.on||!gb.boy.on||p.suoja||q.suoja||a.wing||b.wing||abs(a.x-b.x)>3||abs(a.z-b.z)>3||abs(a.y-b.y)>1.1)return;
    const MA=ga.ajoneuvo,MB=gb.ajoneuvo,m=lahin(a,b,MA.kapseli.puoli,MB.kapseli.puoli),r=MA.kapseli.sade+MB.kapseli.sade;if(m.d>=r)return;
    let {nx,nz}=m;if(m.d<1e-3){nx=cos(b.yaw);nz=-sin(b.yaw)}
    const ma=MA.paino,mb=MB.paino,osa=mb/(ma+mb),yli=r-m.d+.002;a.x+=nx*yli*osa;a.z+=nz*yli*osa;b.x-=nx*yli*(1-osa);b.z-=nz*yli*(1-osa);
    Object.assign(ga.boy,{x:a.x,z:a.z});Object.assign(gb.boy,{x:b.x,z:b.z});
    if(p.botti)p.kosketus+=h*2.2;if(q.botti)q.kosketus+=h*2.2;
    for(const e of [p,q])if(e.kosketus>.9){e.kosketus=0;e.vaisto=.9}
    const nop=c=>[sin(c.yaw)*c.v+cos(c.yaw)*c.slide,cos(c.yaw)*c.v-sin(c.yaw)*c.slide],[ax,az]=nop(a),[bx,bz]=nop(b),into=-((ax-bx)*nx+(az-bz)*nz);if(into<=0)return;
    const j=1.25*into/(1/ma+1/mb),anna=(M,c,x,z)=>{const u=sin(c.yaw),v=cos(c.yaw);c.v+=x*u+z*v;c.slide=clamp(c.slide+x*v-z*u,-9,9);c.wobble=min(.85,c.wobble+into*.03*M.horju);c.lean=clamp(c.lean+(x*v-z*u)*.035*M.keula,-.7,.7)};
    const kylki=c=>abs(nx*sin(c.yaw)+nz*cos(c.yaw))<.7;
    anna(MA,a,nx*j/ma,nz*j/ma);anna(MB,b,-nx*j/mb,-nz*j/mb);
    if(into>.8)k.events.push({k:'tonaisy',power:sat(into/8),x:(a.x+b.x)/2,y:a.y+.6,z:(a.z+b.z)/2,p,q});
    const kaada=(g,M,c,x,z)=>{const raja=(kylki(c)?M.kestaa.kylki:M.kestaa.pera);if(into>raja)Ajo.crash(g,'Osuma',[x*into*.4,z*into*.4])};
    // Keulallaan osuva kestää enemmän kuin kylkeen saanut.
    kaada(ga,MA,a,nx,nz);kaada(gb,MB,b,-nx,-nz);
  }
  // Maassa makaava pyörä on este, joka hidastaa ja horjuttaa mutta ei kaada.
  function kompastu(p,q){
    const a=p.g.bike,b=q.g.bike;if(!p.g.boy.on||a.wing||a.air||!b.down||abs(a.x-b.x)>1.2||abs(a.z-b.z)>1.2||hypot(a.x-b.x,a.z-b.z)>.95||b.down.osui===p)return;
    b.down.osui=p;a.v*=.72;a.wobble=min(.8,a.wobble+.3);b.down.v[0]+=sin(a.yaw)*a.v*.25;b.down.v[2]+=cos(a.yaw)*a.v*.25;if(!q.g.boy.mount)b.down.still=0;
  }

  /* ---- Askel ----
     c on pelaajan ohjaus. dt on tavallisesti Ajo.step. */
  function advance(k,dt,c){
    const ennen=k.t;k.t+=dt;k.askel++;
    if(k.tila==='lahto'){
      if(k.laji==='kisa')for(const n of [3,2,1])if(ennen<-n&&k.t>=-n)k.events.push({k:'laskenta',n});
      if(k.t>=0){k.tila='ajo';k.events.push({k:'lahto'})}
    }
    const paatos=k.askel%4===0;
    for(const q of k.kuskit){
      const g=q.g,b=g.bike,lahto=k.tila==='lahto';let o=q.botti||q.aika!==null?q.o:c;
      if(q.aika!==null){if(paatos)hiljenna(q,dt*4)}else if(q.botti){if(paatos)paata(k,q,dt*4);if(k.t<q.botti.lahto)o={...q.o,set:0,brake:0,steer:0,slide:0}}
      if(lahto){
        // Lähtöviivalla pyörä pysyy paikallaan, mutta nopeuden saa asettaa valmiiksi ja moottori soi.
        const {x,z,y,yaw}=b;Ajo.advance(g,dt,{...o,steer:0,slide:0,pull:0,brake:0});Object.assign(b,{x,z,y,yaw,v:0,slide:0,push:0,vy:0,wheelie:0,pitch:b.pitch});Object.assign(g.boy,{x,z,y,yaw,vx:0,vz:0});g.travel=0;g.time=0;
      }else Ajo.advance(g,dt,o);
      if(b.wing)q.liitanyt=true;
    }
    if(k.tila!=='lahto'){
      const l=k.kuskit;for(let i=0;i<l.length;i++)for(let j=0;j<l.length;j++){if(j>i)tonaise(k,l[i],l[j]);if(j!==i)kompastu(l[i],l[j])}
      if(paatos){for(const q of l){seuraa(k,q);vahdi(k,q,dt*4)}sijat(k);if(k.pelaaja?.aika!=null)k.tila='maali'}
    }
  }
  // Maalin jälkeen kuski rullaa itse pysähdyksiin omalla puolellaan tietä.
  function hiljenna(q,dt){
    const b=q.g.bike,o=q.o,v=max(0,b.v);if(!q.g.boy.on){Object.assign(o,{steer:0,set:0,brake:0,slide:0});return}
    let i=q.i;while(i<N-1&&(L[i+1].x-b.x)*L[i].dx+(L[i+1].z-b.z)*L[i].dz<0)i++;
    const p=L[min(N-1,i+2+round(v*.3/VALI))],puoli=clamp((q.sija%2?1:-1)*1.5,-p.w+1,p.w-1),X=p.x+p.dz*puoli,Z=p.z-p.dx*puoli,e=wrap(atan2(X-b.x,Z-b.z)-b.yaw),tilaa=max(0,(N-1-i)*VALI-14-q.sija*5);
    o.set=min(24,sqrt(2*7*tilaa));if(tilaa<3)o.set=0;o.brake=v>o.set+1?sat((v-o.set)/4):0;o.steer=v<2?0:clamp(e*2.2,-1,1);o.slide=0;o.pull=0;void dt;
  }
  return {luo,advance,palauta,eksynyt,jaljella,kierros,piste,linja,tavat,LASKENTA,reitti:R,matka:R.maali-R.alku};
}
/* Valittu rata ja sen säännöt. Vaihto tekee kaiken uudestaan, joten edellisestä maailmasta ei jää mitään. */
let Maa=null,Ajo=null,Kisa=null;
function lataaRata(id){Maa=Maailmat[id]();Maa.id=id;Ajo=teeAjo(Maa);Kisa=teeKisa(Maa,Ajo)}
