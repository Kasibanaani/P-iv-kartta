// Ajon säännöt ja fysiikka: yksi kuski ja ajoneuvo. Ei piirtoa eikä selainta. Kisa on tiedostossa kisa.js.
function teeAjo(Maa){
  const {min,max,sin,cos,tan,sqrt,abs,hypot,atan,atan2,floor,exp,sign}=Math;
  const {clamp,sat,lerp,smooth,follow,wrap,ground,slope,surface,water,around,gap,PI,TAU}=Maa;
  const step=1/120,G=11.6;
  let seed=9917;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rand=(a,b)=>a+(b-a)*random();
  const compose=([x,y,z,w],[a,b,c,d])=>[w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c];
  function rotation(x,y,z){const n=hypot(x,y,z),k=n<1e-9?.5:sin(n*.5)/n;return [x*k,y*k,z*k,cos(n*.5)]}
  // Kiertojen järjestys: suunta, keulan nousu, kallistus oikealle.
  const frame=(yaw,pitch,roll)=>compose(compose(rotation(0,yaw,0),rotation(-pitch,0,0)),rotation(0,0,-roll));
  function spun([x,y,z,w],[a,b,c]){const u=2*(y*c-z*b),v=2*(z*a-x*c),t=2*(x*b-y*a);return [a+w*u+y*t-z*v,b+w*v+z*u-x*t,c+w*t+x*v-y*u]}

  // Ajoneuvojen luvut: osat/ajoneuvot. Kuskin mitat ja värit: osat/kuskit.
  const Ajoneuvot={},Kuskit={};
  /*AJONEUVOT*/
  /*KUSKIT*/

  /* ---- Irrallinen keho: 14 niveltä ja luut. ---- */
  // 0 pää, 1 niska, 2–3 olkapäät, 4–5 lonkat, 6–7 kyynärpäät, 8–9 kädet, 10–11 polvet, 12–13 jalat.
  const size=Kuskit.perus.mitat,bonesOf=size=>{
    const {neck,shoulder:w,torso:t,hip:h,upper,fore,thigh,shin}=size,cross=hypot(t,w+h),flank=hypot(t,w-h);
    const l=[[0,1,neck,1],[0,2,hypot(neck+.06,w),.4],[0,3,hypot(neck+.06,w),.4],[1,2,hypot(w,.06),1],[1,3,hypot(w,.06),1],[2,3,2*w,1],[4,5,2*h,1],[2,4,flank,1],[3,5,flank,1],[2,5,cross,1],[3,4,cross,1],[1,4,hypot(t+.06,h),1],[1,5,hypot(t+.06,h),1]];
    for(const i of [0,1])l.push([2+i,6+i,upper,1],[6+i,8+i,fore,1],[4+i,10+i,thigh,1],[10+i,12+i,shin,1]);
    return l;
  },bones=bonesOf(size);
  for(const k in Kuskit)Kuskit[k].luut=bonesOf(Kuskit[k].mitat);
  const spread=[[8,2,.19],[9,3,.19],[12,4,.25],[13,5,.25],[10,11,.15],[12,13,.15],[0,10,.25],[0,11,.25],[8,4,.14],[9,5,.14],[0,4,.45],[0,5,.45],[6,7,.33]];
  const Paksu=[.13,.1,.1,.1,.11,.11,.07,.07,.06,.06,.08,.08,.08,.08];
  const upright=[[0,1.18,.02],[0,1.01,0],[.15,.96,0],[-.15,.96,0],[.085,.6,-.02],[-.085,.6,-.02],[.27,.80,.08],[-.27,.80,.08],[.33,.66,.24],[-.33,.66,.24],[.12,.32,.08],[-.12,.32,.08],[.12,.05,0],[-.12,.05,0]];
  const riding=[[0,1.43,.02],[0,1.27,-.06],[.15,1.21,-.08],[-.15,1.21,-.08],[.085,.87,-.24],[-.085,.87,-.24],[.30,1.07,.05],[-.30,1.07,.05],[.34,.98,.28],[-.34,.98,.28],[.22,.72,.09],[-.22,.72,.09],[.25,.42,.01],[-.25,.42,.01]];
  // origo jaloissa, vel m/s, spin rad/s, k mittakaava.
  function limp(o,q,vel,spin,k,shape=upright,links=bones){
    const now=[],old=[];
    for(const v of shape){
      const r=spun(q,v.map(n=>n*k)),a=[o[0]+r[0],o[1]+r[1],o[2]+r[2]],h=[r[0],r[1]-.8*k,r[2]];
      const e=[spin[1]*h[2]-spin[2]*h[1],spin[2]*h[0]-spin[0]*h[2],spin[0]*h[1]-spin[1]*h[0]];
      now.push(a);old.push(a.map((n,i)=>n-(vel[i]+e[i])*step));
    }
    return {now,old,k,links,debt:0,show:null,o:[0,1,2].map(n=>(now[2][n]+now[3][n]+now[4][n]+now[5][n])/4),v:vel.slice(),t:0,still:0,hits:0,hit:null,speed:hypot(...vel),from:o[1]+2};
  }
  // Keho lasketaan aina samalla askeleella. Hidastus vain näyttää välit: vaihtuva askel muuttaisi nivelten korjaukset vauhdiksi ja heittäisi kehon ilmaan.
  function tumble(c,dt){
    c.debt+=dt;while(c.debt>step-1e-7){c.debt-=step;tumbleStep(c,step)}
    const f=c.debt/step;c.show=f<.01?null:c.now.map((a,i)=>a.map((n,j)=>n+(n-c.old[i][j])*f));
  }
  function tumbleStep(c,dt){
    const {now,old,k}=c,fat=c.paksu||Paksu,tired=smooth((c.t-1.2)/1.6);c.t+=dt;
    const o=[0,0,0],m=[0,0,0];
    for(const i of [2,3,4,5])for(let n=0;n<3;n++){o[n]+=now[i][n]/4;m[n]+=old[i][n]/4}
    const v=[(o[0]-m[0])/dt,(o[1]-m[1])/dt,(o[2]-m[2])/dt],speed=c.speed=hypot(...v),flat=hypot(v[0],v[2])||1;
    const floorAt=(x,z)=>ground(x,z,c.from),low=o[1]-floorAt(o[0],o[2])<.9*k;
    // Maa pyörittää kehoa kulkusuuntaan, väsyessä kieriminen hiipuu.
    const rate=low?min(15,speed/(.52*k))*(1-tired):0,axis=[v[2]/flat,0,-v[0]/flat];
    for(let i=0;i<14;i++){
      const r=[now[i][0]-o[0],now[i][1]-o[1],now[i][2]-o[2]];
      const e=[axis[1]*r[2]-axis[2]*r[1],axis[2]*r[0]-axis[0]*r[2],axis[0]*r[1]-axis[1]*r[0]];
      for(let n=0;n<3;n++){
        const w=now[i][n]-old[i][n],mv=w*(1-.25*dt)+(rate?(e[n]*rate*dt-(w-v[n]*dt))*3.2*dt*(1-tired):0);
        old[i][n]=now[i][n];now[i][n]+=mv-(n===1?G*dt*dt:0);
      }
    }
    for(let n=0;n<5;n++){
      for(const [i,j,d,f0] of c.links){
        const a=now[i],b=now[j],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=hypot(x,y,z)||1e-6,f=.5*f0*(l-d*k)/l;
        a[0]+=x*f;a[1]+=y*f;a[2]+=z*f;b[0]-=x*f;b[1]-=y*f;b[2]-=z*f;
      }
      for(const [i,j,d] of c.rako||spread){
        const a=now[i],b=now[j],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=hypot(x,y,z)||1e-6;
        if(l<d*k){const f=.5*(l-d*k)/l;a[0]+=x*f;a[1]+=y*f;a[2]+=z*f;b[0]-=x*f;b[1]-=y*f;b[2]-=z*f}
      }
    }
    let worst=0,where=null;
    const near=around(o[0],o[2]);
    for(let i=0;i<14;i++){
      const a=now[i],b=old[i],h=floorAt(a[0],a[2])+fat[i]*k;
      if(i<6)for(const q of near){
        if(a[1]>q.y+q.h||q.rail&&a[1]>q.y+q.h)continue;
        const [d,nx,nz]=gap(q,a[0],a[2]),e=fat[i]*k;
        if(d<e){const into=(a[0]-b[0])*nx+(a[2]-b[2])*nz;a[0]+=nx*(e-d);a[2]+=nz*(e-d);if(into<0){b[0]=a[0]-((a[0]-b[0])*.6-nx*into*1.25);b[2]=a[2]-((a[2]-b[2])*.6-nz*into*1.25);if(-into/dt>worst){worst=-into/dt;where=a.slice()}}}
      }
      if(a[1]>=h)continue;
      const [gx,gz]=slope(a[0],a[2],c.from),l=hypot(gx,1,gz),n=[-gx/l,1/l,-gz/l],u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],into=u[0]*n[0]+u[1]*n[1]+u[2]*n[2];
      a[1]=h;
      const rub=1-min(.6,.030+.12*tired),lift=into<0?-into*(1+.42*(1-tired)):0;
      for(let j=0;j<3;j++)b[j]=a[j]-((u[j]-n[j]*into)*rub+n[j]*(into+lift));
      if(-into/dt>worst){worst=-into/dt;where=a.slice()}
    }
    if(worst>3.2&&c.t-(c.hit?.t??-1)>.09){c.hits++;c.hit={t:c.t,at:where,power:sat(worst/13)}}
    c.o=o;c.v=v;
    if(speed<.9&&c.t>.7)c.still+=dt;
  }

  /* ---- Sladin tuntuma ----
     Säädöt 1–5 kertoimiksi. 3 on täsmälleen Karkun luku, paitsi palautus, jota Karkussa ei ole (siellä 1 = pois). */
  const asteikko={kulma:[.55,.78,1,1.17,1.34],kaanto:[.25,.62,1,1.4,1.8],suora:[.5,.72,1,1.4,1.9],palautus:[0,.32,.60,.80,.95]};
  const tuntuma=(o={})=>{const t={};for(const k in asteikko)t[k]=asteikko[k][clamp(o[k]??3,1,5)-1];return t};

  /* ---- Kuskin tila. Jokaisella kuskilla on oma, ja kaikki ajavat samassa maailmassa. ---- */
  const limits={road:50.02,dirt:38.9,rough:30.6,reverse:2.4,air:138.9,glide:150/3.6,roof:100};
  function fresh({liidin=false,paikka=Maa.start,ajoneuvo='pyora',kuski='perus',saadot}={}){
    const {x,z,yaw}=paikka,y=ground(x,z);
    return {ajoneuvo:Object.assign(Ajoneuvot[ajoneuvo],{id:ajoneuvo}),tuntuma:tuntuma(saadot),liidin,time:0,hour:0,events:[],top:0,air:0,travel:0,suunta:null,jumi:false,
      bike:{x,z,y,yaw,v:0,vy:0,lean:0,steer:0,slide:0,pitch:0,roll:0,wheelie:0,air:null,turn:0,bob:0,bobV:0,wobble:0,gas:0,brake:0,down:null,wet:0,rpm:0,skid:0,landed:null,set:0,cap:50,push:0,bend:0,drift:0,spin:0,lock:0,side:1,wing:null,sail:0,korvaus:{auki:false,ennen:0,hukka:0,kaari:0,anti:0,t:0}},
      boy:{on:true,x,z,y,yaw,vx:0,vz:0,vy:0,v:0,walk:0,fall:null,poissa:0,mount:0,look:yaw,kortti:Kuskit[kuski]}};
  }
  const say=(g,k,o={})=>g.events.push({k,...o});

  /* ---- Moottoripyörä ---- */
  function crash(g,why,push=[0,0]){
    const b=g.bike,p=g.boy;if(!p.on||p.fall)return;
    b.v=min(b.v,limits.road);
    const u=sin(b.yaw),v=cos(b.yaw),vel=[u*b.v+v*b.slide,b.vy,v*b.v-u*b.slide],power=abs(b.v);
    const q=frame(b.yaw,b.pitch+b.wheelie,b.roll),w=min(13,2.5+power*.36);
    p.fall=limp([b.x,b.y,b.z],q,[vel[0]*.92+push[0],max(vel[1],0)+1.8+.085*power,vel[2]*.92+push[1]],[w*v,-sign(b.lean||push[0]||1)*2,-w*u],p.kortti.koko,g.ajoneuvo.keho||riding,p.kortti.luut);
    p.fall.why=why;p.on=false;p.poissa=0;
    b.down={t:0,still:0,way:b.yaw,q,v:[vel[0]*.86-push[0]*.4,max(vel[1],0)+.9+.03*power,vel[2]*.86-push[1]*.4],w:[rand(-1,1)*2+v*power*.06,rand(-2,2),sign(b.lean||1)*-4]};b.air=b.wing=null;b.gas=0;b.set=b.push=0;
    say(g,'kaatui',{why,power:sat(power/30),x:b.x,y:b.y,z:b.z});
  }
  function rideStep(g,dt,c){
    const b=g.bike,p=g.boy,A=b.air,M=g.ajoneuvo,T=g.tuntuma;
    if(b.wing){flyStep(g,dt,c);return}
    let u=sin(b.yaw),v=cos(b.yaw);
    const fast=abs(b.v),S=surface(b.x,b.z),wetY=water(b.x,b.z),deep=wetY>-90?max(0,wetY-b.y):0;
    // Nopeus asetetaan ja pysyy, kunnes sitä muutetaan. Jarru vaikuttaa vain painettuna.
    if(c.set!==undefined)b.set=clamp(c.set,0,M.huippu.tie);
    const stop=sat(c.brake||0);
    b.wet=follow(b.wet,deep>.05?1:0,6,dt);b.grip=S.grip;b.tar=S.tar;
    b.wobble=max(0,b.wobble-dt*(.55+.3*S.tar));
    b.brake=follow(b.brake,stop,12,dt);
    b.steer=follow(b.steer,c.steer,M.ohjaus.vaste,dt);
    if(!A){
      const [gx,gz]=slope(b.x,b.z,b.y+1),along=gx*u+gz*v,across=gx*v-gz*u,shake=S.tar>.5?0:sat(fast/18);
      const top=lerp(lerp(M.huippu.pelto*(Maa.pehmea??1),M.huippu.hiekka,S.dirt),M.huippu.tie,S.tar)*(1-.6*sat(deep*1.4));b.cap=follow(b.cap,top,6,dt);
      // Veto on kova alussa ja tasoittuu huippua kohti. Vastukset lasketaan mukaan, joten vauhti asettuu täsmälleen asetettuun.
      const aim=min(b.set,top),drag=9*along*.62+.22*sign(b.v)*sat(fast*2)+b.v*.012,pull=lerp(M.veto.alku,M.veto.loppu,pow01(fast/M.huippu.tie,M.veto.kayra))*(M.veto.pohja+M.veto.pito*S.grip);
      b.push=follow(b.push,stop>.02?0:clamp((aim-b.v)*2.6+drag,M.veto.moottorijarru,pull),M.veto.vaste,dt);
      b.gas=follow(b.gas,stop>.02||b.set<.5?0:sat(max(0,b.push)/pull*.8+.13+.30*fast/M.huippu.tie),9,dt);
      let a=b.push-drag;
      if(b.v>top)a-=(b.v-top)*.7;
      if(deep>.02)a-=sign(b.v)*min(9,deep*b.v*b.v*.05);
      if(b.brake>.02){if(b.v>.35)a-=b.brake*(M.jarru.pito*S.grip+M.jarru.pohja);else if((b.halt=(b.halt||0)+dt)>.4)a-=b.brake*4*(b.v>-M.huippu.taakse?1:0)}else b.halt=0;
      const was=b.v;b.v+=a*dt;
      if(was>.35&&b.v<0)b.v=0;
      if(b.set<.5&&!stop&&fast<.6&&abs(along)<.35)b.v*=1-3*dt;
      // Kallistus kääntää. Hiljaa käännetään ohjaustangosta.
      const want=b.steer*(M.kallistus.hidas+M.kallistus.nopea*smooth(fast/M.kallistus.vauhti));
      b.bend=follow(b.bend,want,M.kallistus.vaste-M.kallistus.hidastuu*sat(fast/50),dt);
      // Pyörä itse kallistuu vain puolet siitä ja asettuu kerralla: ei heilumista puolelta toiselle.
      b.lean=follow(b.lean,b.bend*M.kallistus.nakyva,M.kallistus.nakyvaVaste,dt);
      const low=sat(fast/5.5);
      let yawRate=lerp(b.steer*M.ohjaus.hidas*min(1,fast/2.4),tan(b.bend)*9.8*M.kaarre/max(fast,5.5),smooth(low))*sign(b.v||1);
      yawRate=clamp(yawRate,-M.ohjaus.raja,M.ohjaus.raja)*(1-.5*sat(b.wheelie*1.6));
      // Pito: ylimenevä osa vie takapyörän sivuun. Jarru irrottaa sen tahallaan.
      const hold=(.25+.75*S.grip)*(M.pito.raja-M.pito.jarrussa*b.brake*sat((fast-7)/6)-M.pito.kaasulla*b.gas*(1-S.tar)),need=b.v*yawRate,over=max(0,abs(need)-hold)*sign(need);
      const soft=1-S.tar,bite=sat((fast-3)/7);
      b.slide-=over*dt*1.15+need*(.14+.50*soft)*dt;b.slide-=across*4*soft*dt;
      // Sladi: kaarteessa perä kulkee ulompana, kiihdytys sutii takarengasta ja jarrutus heittää perää.
      // Kulma on pyörän asento reittiinsä nähden, joten ajolinja pysyy ennustettavana.
      const spin=stop>.02?0:sat((b.push-(3.0+5.6*S.tar))/6.5)*(1-.55*sat(fast/24)),lock=b.brake*bite;
      if(spin+lock>.12&&b.spin+b.lock<=.12&&abs(b.steer)<.12)b.side*=-1;else if(abs(b.steer)>.12)b.side=sign(b.steer);
      b.spin=follow(b.spin,spin,9,dt);b.lock=lock;
      // Hallittu sladi: vasen peukalo kääntää, oikea vastakkaiseen suuntaan irrottaa perän ulos. Suorassa tai samaan suuntaan se ei tee mitään.
      const into=sign(b.steer),sladi=b.sladi=follow(b.sladi||0,stop>.5?0:sat(-into*(c.slide||0))*smooth((abs(b.steer)-.10)/.25)*bite,abs(c.slide||0)>.05?9:6*T.suora,dt);
      const L=M.sladi,auki=lerp(L.kulma[0],L.kulma[1],sat((fast-14)/34))*(1+L.pehmea*soft)*T.kulma,hukka=sladi*sladi*(L.vauhti[0]+L.vauhti[1]*fast)*dt;
      b.slide-=into*sladi*(L.sivu[0]+L.sivu[1]*fast)*T.kulma*dt;b.v-=hukka*sign(b.v);yawRate*=1+L.kaanto*T.kaanto*sladi;
      const turned=clamp(need/22,-1,1)*(.115+.22*soft)*bite*(1+.5*b.spin),kicked=b.side*(b.spin*(.13+.17*soft)*sat(fast/2)+lock*(.14+.22*soft)),out=lerp(clamp(turned+kicked,-.52,.52),into*auki,sladi);
      b.drift=follow(b.drift,out,abs(out)>abs(b.drift)?7.5:(sladi>.05?5:3.6)*T.suora,dt);
      b.slide*=exp(-(1.7+3.8*S.grip)*dt);b.slide=clamp(b.slide,-9,9);
      const kitka=abs(b.slide)*.34*dt;b.v-=kitka*sign(b.v);
      if(T.palautus)korvaa(b,T.palautus,sladi,hukka+kitka*sat(sladi*3),abs(yawRate)*dt,min(b.set,top),stop,dt);
      if(b.wobble>.02)yawRate+=sin(g.time*17)*b.wobble*.8*sat(fast/8);
      b.yaw+=yawRate*dt;b.turn=yawRate;b.skid=follow(b.skid,sat(abs(b.slide)/3.4)+.8*b.spin+.9*sat(abs(b.drift)/.30-.3)+b.brake*sat(fast/8)*(b.v>1?1:0),14,dt);
      // Kevyt apu: kun peukalo on suorassa, keula etsii tien suunnan.
      const road=Maa.roadNear(b.x,b.z);
      if(road&&abs(c.steer)<.16&&b.v>9&&S.tar+S.dirt>.5){
        let e=wrap(atan2(road.dx,road.dz)-b.yaw);if(abs(e)>PI/2)e=wrap(e+PI);
        if(abs(e)<.42)b.yaw+=e*.95*sat((b.v-9)/14)*dt*(1-abs(c.steer)/.16);
      }
      // Keuliminen: paino taakse ja kaasua.
      const lift=c.pull>.25&&!stop&&b.set>b.v*.7&&b.v>2&&b.v<42?(c.pull-.25)/.75*.92:0;
      b.wheelie=follow(b.wheelie,(lift+.15*sat(b.push/12)*(1-sat(b.v/20)))*M.keula,lift>b.wheelie?4.6:6.5,dt);
      u=sin(b.yaw);v=cos(b.yaw);
      b.x+=(u*b.v+v*b.slide)*dt;b.z+=(v*b.v-u*b.slide)*dt;
      const y=ground(b.x,b.z,b.y+1),vg=(y-b.y)/dt,free=b.vy-G*dt;
      // Maa putoaa alta nopeammin kuin pyörä: ilmaan, jos lento kestää.
      if(vg<free-.012&&fast>7&&flight(b,free)>.26){
        b.vy=free;b.y+=free*dt;b.air={t:0,total:flight(b,free),spin:0,turned:0,side:0,from:b.y,peak:0,pitch0:b.pitch};
        b.air.spin=clamp(c.pull,-1,1)*1.2;say(g,'hyppy');
      }else{
        const hit=vg-free;b.bobV-=clamp(hit*.16,-.4,2.2);
        if(shake)b.bobV+=(Maa.noise(b.x*1.7,b.z*1.7)-.5)*shake*26*dt*(1-.55*S.dirt);
        b.vy=clamp(vg,-30,30);b.y=y;
        b.pitch=follow(b.pitch,atan(along),18,dt);
        const grade=atan(across);b.roll=b.lean-grade*.35;
      }
      g.travel+=fast*dt;
    }else{
      A.t+=dt;b.vy-=G*dt;b.bend=follow(b.bend,b.steer*.62,4,dt);b.lean=follow(b.lean,b.bend*.55*(M.kallistus.nakyva/.50),5,dt);b.drift=follow(b.drift,0,2.2,dt);b.spin=follow(b.spin,0,3,dt);b.lock=0;
      b.yaw+=b.steer*.55*dt;b.v*=1-.02*dt;
      const X=u*b.v+v*b.slide,Z=v*b.v-u*b.slide;b.x+=X*dt;b.z+=Z*dt;b.y+=b.vy*dt;b.slide*=1-1.2*dt;
      A.peak=max(A.peak,b.y-ground(b.x,b.z,b.y+1));
      // Vedä taakse: takavoltti. Työnnä eteen: keula alas. Irrotus etsii alastulon.
      const left=max(.05,flight(b,b.vy)),X1=b.x+X*left,Z1=b.z+Z*left,[gx,gz]=slope(X1,Z1,b.y+1),land=atan((gx*X+gz*Z)/(hypot(X,Z)||1));
      const e=wrap(land-b.pitch);
      const wantSpin=abs(c.pull)>.2?c.pull*(A.total>1.15?6.4:2.4):clamp(e*5.2,-4.5,4.5);
      A.spin=follow(A.spin,wantSpin,abs(c.pull)>.2?5.5:7.5,dt);b.pitch+=A.spin*dt;A.turned+=A.spin*dt;
      b.roll=b.lean;b.wheelie=follow(b.wheelie,0,5,dt);b.turn=0;b.skid=0;
      const y=ground(b.x,b.z,b.y+1);
      if(b.y<=y){
        const [sx,sz]=slope(b.x,b.z,b.y+1),n=hypot(sx,1,sz),into=-(X*-sx+b.vy-Z*sz)/n,face=atan((sx*X+sz*Z)/(hypot(X,Z)||1)),err=wrap(b.pitch-face);
        b.y=y;b.air=null;b.landed={time:g.time,impact:into,err};b.bobV-=clamp(into*.32,0,3.6);b.vy=sx*X+sz*Z;
        if(abs(err)>1.05||into>19||abs(b.lean)>1.1){b.pitch=face+err;crash(g,abs(err)>1.05?'Väärä alastulo':'Liian kova pudotus');return}
        if(abs(err)>.55){b.wobble=min(.95,b.wobble+abs(err)*.75);b.v*=.82}
        b.pitch=face+clamp(err,-.5,.5);
        say(g,'alastulo',{power:sat(into/13),x:b.x,y:b.y,z:b.z});
        g.air=max(g.air,A.t);
      }
    }
    // Jousitus: kaksi vaimennettua iskua yhteen lukuun.
    b.bobV+=(-150*b.bob-13*b.bobV)*dt;b.bob=clamp(b.bob+b.bobV*dt,-.20,.13);
    b.rpm=follow(b.rpm,sat(.18+.34*b.gas+(b.air||b.wheelie>.3?.55*b.gas:0)+((fast*1.0)%9.5)/9.5*.42*sat(fast/4)+fast/120),8,dt);
    g.top=max(g.top,b.v);
    hitThings(g,dt);
    if(p.on)Object.assign(p,{x:b.x,y:b.y,z:b.z,yaw:b.yaw,vx:u*b.v,vz:v*b.v});
    b.nousu=canGlide(g);
    if(b.wobble>1)crash(g,'Tasapaino petti');
  }
  const pow01=(a,b)=>max(0,a)**b;
  /* Vauhdin korvaus sladin jälkeen. Kun perä palaa ja pyörä suoristuu, osa sladissa menneestä vauhdista tulee pehmeästi takaisin.
     Korvaus ei boosti: enintään menetetty määrä, ei yli sladia edeltäneen eikä asetetun nopeuden. Pieni heilautus (kaarta alle noin 20 astetta) ei anna mitään. */
  const KORVAUS=.8;
  function korvaa(b,osuus,sladi,hukka,kaari,katto,stop,dt){
    const K=b.korvaus;
    if(sladi>.25){if(!K.auki){K.auki=true;K.ennen=b.v+hukka;K.hukka=K.kaari=K.anti=0}K.hukka+=hukka;K.kaari+=kaari;return}
    if(K.auki){K.auki=false;K.t=0;K.anti=osuus*min(K.hukka,max(0,K.ennen-b.v))*smooth((K.kaari-.35)/.45)}
    if(K.anti<=0)return;
    if(stop>.02||b.v<2){K.anti=0;return}
    const a=smooth(K.t/KORVAUS);K.t+=dt;
    b.v+=max(0,min(K.anti*(smooth(K.t/KORVAUS)-a),min(K.ennen,katto)-b.v));
    if(K.t>=KORVAUS)K.anti=0;
  }
  /* ---- Riippuliidin ja rakettimoottori: pyörä lentää kuin lentokone. ----
     Asento on kvaternio, joten silmukka ja kierre menevät ympäri ilman erikoistapauksia.
     Yksi jatkuva käyrä ilman portaita: peukalon matka antaa asennon, johon pyörä asettuu (renkaan reunassa noin 60 astetta sivulle,
     50 ylös). Siitä yli paluuvoima hellittää vähitellen, kunnes pyörä menee ympäri. Ilman ohjausta se hakeutuu rauhassa vaakaan. */
  const reach=s=>{const a=abs(s);return sign(s)*(a<1?.75*a+.25*a**3:1+(1-exp((1-a)*1.8))/1.2)},holds=(s,from,width)=>1-smooth((abs(s)-from)/width);
  // Liidin aukeaa vasta 150:ssä, joten nousuun tarvitaan asfalttia. Pieni vara alaspäin, jottei nappi vilku rajalla.
  const canGlide=g=>g.liidin&&g.ajoneuvo.liidin&&g.boy.on&&!g.boy.fall&&(!!g.bike.wing||hypot(g.bike.v,g.bike.air?g.bike.vy:0)>=limits.glide-(g.bike.nousu?1.6:.2));
  function glide(g){
    if(!canGlide(g))return false;
    if(g.bike.wing)furl(g);else unfurl(g);
    return true;
  }
  function unfurl(g){
    const b=g.bike,u=sin(b.yaw),v=cos(b.yaw),vel=[u*b.v+v*b.slide,b.vy,v*b.v-u*b.slide],n=hypot(...vel),q=frame(b.yaw+b.drift,b.pitch+b.wheelie,b.roll);
    b.wing={t:0,q,way:n>3?vel.map(e=>e/n):spun(q,[0,0,1]),steer:0,pull:0,pitch:0,roll:0,help:0,room:1,loop:0,turn:0,high:0,far:0};
    b.air=null;b.v=min(n,limits.air);b.wheelie=b.drift=b.spin=b.lock=b.slide=b.bend=0;b.set=max(b.set,limits.glide);
    say(g,'liidin',{x:b.x,y:b.y,z:b.z});
  }
  // Liidin kiinni ilmassa: loppu on tavallista ilmalentoa, joka päättyy maahan omalla painollaan.
  function furl(g){
    const b=g.bike,W=b.wing,V=W.way.map(n=>n*b.v);let bank=b.roll,yaw=b.yaw,pitch=b.pitch;
    if(abs(bank)>PI/2){yaw+=PI;pitch=PI-pitch;bank=wrap(bank+PI)}
    b.wing=null;b.yaw=yaw;b.pitch=pitch;b.lean=b.roll=bank;b.bend=0;b.vy=V[1];b.v=V[0]*sin(yaw)+V[2]*cos(yaw);b.slide=clamp(V[0]*cos(yaw)-V[2]*sin(yaw),-9,9);b.set=min(b.set,limits.road);b.cap=limits.road;
    b.air={t:0,total:flight(b,b.vy),spin:0,turned:0,side:0,from:b.y,peak:0,pitch0:pitch};
    say(g,'taittui',{x:b.x,y:b.y,z:b.z});
  }
  function flyStep(g,dt,c){
    const b=g.bike,p=g.boy,W=b.wing;W.t+=dt;
    if(c.set!==undefined)b.set=clamp(c.set,0,limits.air);
    const stop=sat(c.brake||0),ready=smooth((W.t-.2)/.7),fast=sat((b.v-42)/97);
    // Herkkyys: 100–150 km/h täysi, siitä portaattomasti alas. Säätö *Ohjausherkkyys* (lentäminen) muuttaa samalla nopeutta, jolla asento vaihtuu.
    const rush=sat((b.v-42)/97),quick=clamp(c.quick||1,.5,2);
    b.brake=follow(b.brake,stop,12,dt);b.steer=follow(b.steer,clamp(c.steer,-1,1),15,dt);
    W.steer=follow(W.steer,c.steer*ready,lerp(7,5,rush),dt);W.pull=follow(W.pull,c.pull*ready,lerp(7,5,rush),dt);
    const X=spun(W.q,[1,0,0]),U=spun(W.q,[0,1,0]),F=spun(W.q,[0,0,1]),flat=sqrt(max(0,1-F[1]*F[1])),bank=atan2(-X[1],U[1]);
    const here=ground(b.x,b.z,b.y+1),h=b.y-here;W.high=max(W.high,h);
    // Edessä nouseva rinne nostaa nokkaa, kun peukalo on irti: ohjaamaton lento ei tökkää mäkeen. Hitaimmillaan varaa ei pidetä, vaan pyörä vajoaa maahan.
    const far=b.v*1.1+8,ahead=ground(b.x+F[0]/(flat||1)*far,b.z+F[2]/(flat||1)*far,b.y+30),rise=max((ahead-here)/far*(1-smooth((h-20)/40)),(ahead+7*sat((b.v-43)/7)-b.y)/far);
    W.help=follow(W.help,clamp(rise,0,.8)/hypot(1,rise)*(1-sat(abs(W.pull)*4)),3,dt);
    // Poikkeama vaakatasosta rungon omilla akseleilla. Sama luku kelpaa pienessä kallistuksessa ja selällään, joten ohjaus ei vaihda tapaa missään kohdassa.
    const [qx,qy,qz,qw]=W.q,twist=hypot(qy,qw)||1e-6,nose=-2*(qw*qx-qy*qz)/twist,side=-2*(qw*qz+qy*qx)/twist;
    const pull=W.pull,p1=abs(pull),up=pull*1.43,ha=holds(W.steer,1,.75),hb=holds(up,.95,.7),both=ha*hb;
    // Kovassa vauhdissa sama liike antaa loivemman asennon ja hitaamman käännöksen. Silmukka ja kierre onnistuvat silti.
    const rate=lerp(1,.66,rush)*quick,gain=(k,far)=>lerp(1,lerp(far,.78,k),rush);
    // Pienelläkin herkkyydellä kovan vauhdin silmukan on mahduttava taivaalle, joten sen kääntönopeudella on alaraja.
    const turnover=lerp(max(rate,lerp(1,.66,rush)*lerp(.66,1,rush)),rate,hb);
    W.roll=follow(W.roll,2*rate*(reach(W.steer)*gain(ha,.95)*hb-side*both*hb),6,dt);
    // Maan lähellä ilmatyyny auttaa: kun peukalon päästää, nokka loiventuu nopeasti. Katto vähentää nousua, mutta ei silmukkaa.
    const near=(1-sat(h/9))*(1-sat(p1*3))*2,lift=reach(up)*.86*gain(hb,1.25)*(pull>0?lerp(1,W.room,hb):.7);
    W.pitch=follow(W.pitch,1.55*turnover*(lift*ha-(nose-W.help)*both*ha)-(1.7*near+(1-W.room)*1.2*(nose>0?1:0))*(nose-W.help)*both,8,dt);
    const yaw=sin(bank)*lerp(1.15,.52,rush)*flat*both;
    let q=compose(rotation(0,yaw*dt,0),compose(W.q,rotation(-W.pitch*dt,0,-W.roll*dt)));const n=hypot(...q);W.q=q=q.map(e=>e/n);
    // Vauhti: raketti ei anna alittaa sataaviittäkymmentä. Syöksy kiihdyttää, nousu syö hiukan.
    const goal=stop>.02?limits.glide:clamp(b.set,limits.glide,limits.air),low=b.v<limits.glide-.2;
    b.v=min(limits.air,b.v+(low?27:clamp((goal-b.v)*1.6,stop>.02?-30:-15,lerp(25,13,fast))-F[1]*5)*dt);if(!low)b.v=max(b.v,limits.glide);
    b.gas=follow(b.gas,stop>.02?.1:sat(.25+.5*b.v/limits.air+max(0,goal-b.v)*.06+(low?.5:0)),7,dt);
    const G2=spun(q,[0,0,1]),k=1-exp(-6.5*dt);W.way=W.way.map((e,i)=>e+(G2[i]-e)*k);const m=hypot(...W.way)||1;W.way=W.way.map(e=>e/m);
    // Katto noin sadassa metrissä maasta. Hitaimmillaan liidin vajoaa itsestään: siitä on helppo laskeutua.
    // Kovassa vauhdissa silmukka on yli 200 metriä korkea, joten katto antaa sen ajaksi periksi ja palaa pehmeästi.
    W.free=follow(W.free||0,hb<.6||U[1]<.1||abs(W.loop)>1.2?1:0,hb<.6?7:1.1,dt);
    W.room=follow(W.room,max(1-smooth((h-76)/27),W.free*(1-smooth((h-270)/60))),5,dt);
    let vy=W.way[1]*b.v;if(vy>0)vy*=W.room;if(h>limits.roof+6)vy-=min(18,(h-limits.roof-6)*.6)*(1-W.free);
    vy+=6.2*(1-smooth(W.t/1.15))-1.9*(1-smooth((b.v-42.4)/5))*smooth((W.t-2)/2);
    const vx=W.way[0]*b.v,vz=W.way[2]*b.v;b.x+=vx*dt;b.y+=vy*dt;b.z+=vz*dt;b.vy=vy;
    const N=spun(q,[0,0,1]),S=spun(q,[1,0,0]),T=spun(q,[0,1,0]);if(hypot(N[0],N[2])>.12)b.yaw=atan2(N[0],N[2]);b.pitch=Math.asin(clamp(N[1],-1,1));b.roll=atan2(-S[1],T[1]);b.lean=sin(b.roll)*.32;
    b.turn=yaw;b.slide=b.skid=b.push=0;b.tar=1;b.grip=1;b.wet=follow(b.wet,0,6,dt);b.cap=limits.air;b.wobble=max(0,b.wobble-dt);
    b.bobV+=(-150*b.bob-13*b.bobV)*dt;b.bob=clamp(b.bob+b.bobV*dt,-.20,.13);b.rpm=follow(b.rpm,sat(.34+.4*b.gas+b.v/420),6,dt);
    // Täydet kierrokset lasketaan rungon omasta kierrosta. Suora lento nollaa keskeneräisen.
    W.loop+=W.pitch*dt;W.turn+=W.roll*dt;if(abs(W.pitch)<.3&&T[1]>.8)W.loop=0;if(abs(W.roll)<.3&&T[1]>.8)W.turn=0;
    if(abs(W.loop)>TAU*.97)W.loop=0
    if(abs(W.turn)>TAU*.97)W.turn=0
    W.far+=b.v*dt;g.travel+=b.v*dt;g.top=max(g.top,b.v);
    Object.assign(p,{x:b.x,y:b.y,z:b.z,yaw:b.yaw,vx,vz});
    if(airHits(g))return;
    const wetY=water(b.x,b.z),y=ground(b.x,b.z,b.y+1);
    if(W.t<.9){b.y=max(b.y,y+.02);return}
    if(b.y<max(y,wetY-.25))touch(g,y,[vx,vy,vz],T,wetY-y>.6);
  }
  // Armoa on eniten 150:ssä (noin 20 astetta alaspäin), ja se vähenee vauhdin kasvaessa.
  // Maakosketus: riittävän loiva ja suora on laskeutuminen, muu rysähtää. Liidin taittuu kummassakin.
  function touch(g,y,V,up,wet){
    const b=g.bike,W=b.wing,near=slope(b.x,b.z,b.y+1),e=14,far=[(ground(b.x+e,b.z,b.y+1)-ground(b.x-e,b.z,b.y+1))/e/2,(ground(b.x,b.z+e,b.y+1)-ground(b.x,b.z-e,b.y+1))/e/2];
    // Suotuisampi mitta ratkaisee: matala tien penger ei ole rinne, johon rysähdetään.
    const hits=q=>-(V[1]-V[0]*q[0]-V[2]*q[1])/hypot(q[0],1,q[1]),[sx,sz]=hits(far)<hits(near)?far:near,l=hypot(sx,1,sz),into=hits([sx,sz]),straight=(up[1]-up[0]*sx-up[2]*sz)/l;
    const face=atan(sx*sin(b.yaw)+sz*cos(b.yaw)),err=b.pitch-face,limit=lerp(14.5,5,sat((b.v-42)/42));
    const why=wet?'Järvi':y-b.y>1.4?'Törmäys':b.v>84?'Liian kova vauhti':into>limit||err<-.58?'Liian jyrkkä lasku':straight<.70?'Vino laskeutuminen':null;
    b.wing=null;b.cap=limits.road;b.y=max(b.y,y);say(g,'taittui',{x:b.x,y:b.y,z:b.z});
    if(why){b.v=min(b.v,30);b.vy=0;b.roll=clamp(b.roll,-1.2,1.2);b.pitch=clamp(b.pitch,-.9,.9);b.lean=b.roll;crash(g,why);return}
    b.set=min(b.v,limits.road);b.lean=b.roll*.5;b.bend=b.lean*2;b.pitch=face+clamp(err,-.5,.5);b.vy=V[0]*sx+V[2]*sz;b.bobV-=clamp(into*.32,0,3);
    b.wobble=min(.7,b.wobble+.45*sat((b.v-52)/30)+.4*sat(into/limit-.55));b.landed={time:g.time,impact:into,err};
    say(g,'alastulo',{power:sat(into/9),x:b.x,y:b.y,z:b.z});
  }
  // Puut, talot, tolpat ja johdot. Puun latvus kapenee ylöspäin, joten latvojen yli pääsee läheltä.
  function airHits(g){
    const b=g.bike,W=b.wing,F=spun(W.q,[0,0,1]);
    const end=(why,nx=0,nz=0)=>{b.v=min(b.v,24);b.vy=min(b.vy,2);b.sail=.6;b.roll=clamp(b.roll,-1.2,1.2);b.pitch=clamp(b.pitch,-.9,.9);b.lean=b.roll;crash(g,why,[nx*b.v*.7,nz*b.v*.7]);say(g,'taittui',{x:b.x,y:b.y,z:b.z});return true};
    for(const lead of [1.0,-.5]){
      const x=b.x+F[0]*lead,z=b.z+F[2]*lead,y=b.y+F[1]*lead;
      for(const o of around(x,z)){
        const base=o.y??ground(o.x,o.z);if(y>base+o.h||y+1.5<base)continue;
        const [d,nx,nz]=gap(o,x,z),leaves=o.tree&&o.tree.k!==3?.10*o.h*(1-sat((y-base)/o.h)):0;
        if(d<.5+leaves)return end(o.why,nx,nz);
      }
    }
    if(b.y-ground(b.x,b.z,b.y+1)<11)for(const o of Maa.poles){
      const e=o.to;if(!e||abs(o.x-b.x)>60||abs(o.z-b.z)>60)continue;
      const ax=e.x-o.x,az=e.z-o.z,L=hypot(ax,az)||1,t=((b.x-o.x)*ax+(b.z-o.z)*az)/(L*L);if(t<0||t>1)continue;
      const y=lerp(o.y,e.y,t)+7.86-3.2*t*(1-t);
      if(abs((b.x-o.x)*az-(b.z-o.z)*ax)/L<1.25&&y>b.y-.1&&y<b.y+2.5)return end('Sähköjohto');
    }
    return false;
  }
  // Lennon kesto maahan samalla radalla.
  function flight(b,vy){
    const u=sin(b.yaw),v=cos(b.yaw),X=u*b.v+v*b.slide,Z=v*b.v-u*b.slide;let y=b.y+.01,t=0;
    while(t<5){t+=.04;vy-=G*.04;y+=vy*.04;if(y<=ground(b.x+X*t,b.z+Z*t,b.y+1))return t}
    return t;
  }
  function hitThings(g,dt){
    const {kestaa:M,osuma:O,horju}=g.ajoneuvo,b=g.bike,u=sin(b.yaw),v=cos(b.yaw),r=O.sade;
    // Osuma esteeseen: d etäisyys, (nx,nz) esteestä poispäin. Palauttaa true, kun kuski kaatuu.
    const osu=(o,d,nx,nz,x,z)=>{
        const X=u*b.v+v*b.slide,Z=v*b.v-u*b.slide,into=-(X*nx+Z*nz);
        b.x+=nx*(r-d+.005);b.z+=nz*(r-d+.005);
        if(into<=0)return false;
        const limit=o.rail?M.kaide:o.soft?M.pehmea:M.muu;
        if(into>limit){crash(g,o.why,[nx*into*(o.rail?-.1:.55),nz*into*(o.rail?-.1:.55)]);return true}
        // Loiva osuma ohjaa pyörän seinän suuntaan, suora pysäyttää.
        const tx=X+nx*into*1.18,tz=Z+nz*into*1.18,s=tx*u+tz*v;
        b.v=s*(1-min(.5,into*.045));b.slide=0;b.push=0;if(into>2&&abs(b.v)<2)b.set=0;
        const along=wrap(atan2(tx,tz)-b.yaw);if(abs(along)<1.3&&b.v>2)b.yaw+=along*.8;
        b.wobble=min(.98,b.wobble+into*.032*horju);if(into>1.5)say(g,'kolahti',{power:sat(into/9),x,y:b.y+.5,z,rail:o.rail});
        return false;
    };
    for(const lead of [O.eteen,O.taakse]){
      const x=b.x+u*lead,z=b.z+v*lead;
      for(const o of around(x,z)){
        if(b.y>o.y+o.h||b.y+1.5<(o.y??-1e9)-1&&!o.tree)continue;
        const [d,nx,nz]=gap(o,x,z);
        if(d<r&&osu(o,d,nx,nz,x,z))return;
      }
      // Kanjonin seinämä: sen juuressa törmätään kallioon, ylhäällä tasangolla ei.
      const s=Maa.seina?.(x,z);if(s&&s[0]<r&&s[0]>-1.6&&osu(KALLIO,...s,x,z))return;
    }
    for(const o of Maa.posts)if(o.t<0&&abs(o.x-b.x)<1&&hypot(o.x-b.x-u*.5,o.z-b.z-v*.5)<.55&&abs(b.v)>3&&b.y<o.y+1){o.t=0;o.v=[u*b.v*.8+rand(-2,2),rand(3,6),v*b.v*.8+rand(-2,2)];o.w=[rand(-14,14),rand(-14,14),rand(-14,14)];o.o=[o.x,o.y+.4,o.z];o.game=g;b.v*=.985;say(g,'paalu',{x:o.x,y:o.y,z:o.z})}
  }
  const KALLIO={why:'Kallio',y:-1e9,h:2e9};
  function slideBike(g,dt){
    const b=g.bike,d=b.down;if(!d||d.still>=1)return;
    d.t+=dt;d.v[1]-=G*dt;b.x+=d.v[0]*dt;b.y+=d.v[1]*dt;b.z+=d.v[2]*dt;
    for(const o of around(b.x,b.z)){if(b.y>o.y+o.h)continue;const [e,nx,nz]=gap(o,b.x,b.z);if(e<.5){b.x+=nx*(.5-e);b.z+=nz*(.5-e);const into=d.v[0]*nx+d.v[2]*nz;if(into<0){d.v[0]-=nx*into*1.5;d.v[2]-=nz*into*1.5;d.w=d.w.map(q=>q*.7+rand(-2,2));if(into<-3)say(g,'kolahti',{power:sat(-into/9),x:b.x,y:b.y+.3,z:b.z})}}}
    {const s=Maa.seina?.(b.x,b.z);if(s&&s[0]<.6&&s[0]>-1.6){const [e,nx,nz]=s,into=d.v[0]*nx+d.v[2]*nz;b.x+=nx*(.6-e);b.z+=nz*(.6-e);if(into<0){d.v[0]-=nx*into*1.4;d.v[2]-=nz*into*1.4}}}
    d.q=compose(rotation(d.w[0]*dt,d.w[1]*dt,d.w[2]*dt),d.q);const n=hypot(...d.q);d.q=d.q.map(e=>e/n);
    const y=ground(b.x,b.z,b.y+1);
    if(b.y<=y){
      const [sx,sz]=slope(b.x,b.z,b.y+1),l=hypot(sx,1,sz),N=[-sx/l,1/l,-sz/l],into=d.v[0]*N[0]+d.v[1]*N[1]+d.v[2]*N[2];b.y=y;
      if(into<0){for(let k=0;k<3;k++)d.v[k]=(d.v[k]-N[k]*into)*(into<-2?.86:1-1.9*dt)-N[k]*into*(into<-2?.36:0);if(into<-2.6){d.w=d.w.map((q,i)=>q*.55+rand(-1.5,1.5));say(g,'kolahti',{power:sat(-into/12),x:b.x,y:b.y+.3,z:b.z})}}
      // Pyörä kaatuu kyljelleen ja liukuu.
      d.w=d.w.map(q=>q*(1-4*dt));
      const up=spun(d.q,[0,1,0]),f=spun(d.q,[0,0,1]),yaw=atan2(f[0],f[2]),side=spun(d.q,[1,0,0])[1]>0?-1:1;
      const goalQ=compose(frame(yaw,atan(sx*sin(yaw)+sz*cos(yaw)),0),rotation(0,0,-side*(g.ajoneuvo.kyljelleen??1.36))),k=1-exp(-5*dt),s=d.q[0]*goalQ[0]+d.q[1]*goalQ[1]+d.q[2]*goalQ[2]+d.q[3]*goalQ[3]<0?-1:1;void up;
      d.q=d.q.map((q,i)=>lerp(q,goalQ[i]*s,k));const m=hypot(...d.q);d.q=d.q.map(e=>e/m);d.side=side;
      const slip=hypot(...d.v);if(slip<.5)d.still=min(1,d.still+dt*2);
      if(slip>3)b.skid=1;
    }
    const f=spun(d.q,[0,0,1]);b.yaw=atan2(f[0],f[2]);b.v=0;b.slide=0;b.vy=0;
  }

  /* ---- Takaisin pyörän selkään ----
     Kisassa ei kävellä: kuski kierii, nousee, juoksee pyörälle ja jatkaa. Jos se ei onnistu ajoissa, jumi kertoo kisalle, että paikka vaihdetaan reitille. */
  const paluu={maassa:1.35,ylos:.42,juoksu:6.4,nosto:.60,enintaan:3.6};
  function nouse(g,dt){
    const p=g.boy,b=g.bike,x=b.x-p.x,z=b.z-p.z,d=hypot(x,z);
    if(d<1.5&&b.down&&b.down.t>.5){p.mount=p.mount0=paluu.nosto;p.vx=p.vz=0;lift(g);say(g,'selkaan');return}
    p.vx=follow(p.vx,x/(d||1)*paluu.juoksu,10,dt);p.vz=follow(p.vz,z/(d||1)*paluu.juoksu,10,dt);p.v=hypot(p.vx,p.vz);
    p.yaw+=wrap(atan2(p.vx,p.vz)-p.yaw)*min(1,11*dt);p.look=p.yaw;p.x+=p.vx*dt;p.z+=p.vz*dt;
    for(const o of around(p.x,p.z)){if(p.y>o.y+o.h-.1)continue;const [e,nx,nz]=gap(o,p.x,p.z);if(e<.3){p.x+=nx*(.3-e);p.z+=nz*(.3-e)}}
    p.y=ground(p.x,p.z,p.y+1);p.walk+=p.v*dt;
  }
  // Kuski ja pyörä pystyyn annettuun paikkaan, vauhti nolla.
  function palauta(g,{x,z,yaw}){
    const b=g.bike,p=g.boy,y=ground(x,z);
    Object.assign(b,{x,z,y,yaw,v:0,vy:0,lean:0,steer:0,slide:0,pitch:0,roll:0,wheelie:0,air:null,turn:0,wobble:0,down:null,skid:0,set:0,push:0,bend:0,drift:0,spin:0,lock:0,sladi:0,wing:null,sail:0});b.korvaus.auki=false;b.korvaus.anti=0;
    Object.assign(p,{on:true,x,z,y,yaw,look:yaw,vx:0,vz:0,vy:0,v:0,fall:null,up:null,mount:0,poissa:0});g.jumi=false;say(g,'palautus');
  }
  // Kaatunut pyörä nostetaan pystyyn väljään suuntaan, mieluiten sinne minne oltiin menossa.
  function lift(g){
    const b=g.bike,d=b.down,road=Maa.roadNear(b.x,b.z);let want=g.suunta??d.way??b.yaw;
    if(road){const r=atan2(road.dx,road.dz);want=cos(r-want)<0?r+PI:r}
    d.at=[b.x,b.z];
    for(let i=0;i<3;i++)for(const o of around(d.at[0],d.at[1])){const [e,nx,nz]=gap(o,d.at[0],d.at[1]);if(e<1){d.at[0]+=nx*(1-e);d.at[1]+=nz*(1-e)}}
    let best=-9;
    for(let i=0;i<24;i++){
      const a=want+i*TAU/24,y=ground(d.at[0],d.at[1],b.y+1)+.6,free=min(12,Maa.clear(d.at[0],d.at[1],y,sin(a),cos(a),0,12,.7)),s=free/12*1.7+cos(a-want);
      if(s>best){best=s;d.face=a}
    }
    d.q0=d.q.slice();d.from=[b.x,b.z];d.still=1;
  }
  /* ---- Askel ---- */
  function advance(g,dt,c){
    const p=g.boy,b=g.bike;g.time+=dt;
    if(!p.on){p.poissa+=dt;if(p.poissa>paluu.enintaan&&!p.mount)g.jumi=true}
    if(p.fall){
      tumble(p.fall,dt);const o=p.fall.o;p.x=o[0];p.z=o[2];p.y=max(ground(o[0],o[2],p.fall.from),o[1]-.5);
      if(p.fall.still>.15||p.fall.t>paluu.maassa){const q=p.fall;p.up={t:0,from:q.now.map(n=>n.slice())};p.fall=null;p.y=ground(p.x,p.z,q.from);p.vx=p.vz=0;p.v=0;const h=q.now[0],m=q.now[4];p.yaw=p.look=atan2(h[0]-m[0],h[2]-m[2])}
    }else if(p.on)rideStep(g,dt,c);
    else if(p.up){p.up.t+=dt;if(p.up.t>paluu.ylos)p.up=null}
    else if(p.mount){
      p.mount-=dt;
      const d=b.down,f=smooth((1-p.mount/p.mount0-.18)/.68),up=frame(d.face,0,0),m=d.q0.reduce((n,q,i)=>n+q*up[i],0)<0?-1:1;
      d.q=d.q0.map((q,i)=>lerp(q,up[i]*m,f));const n=hypot(...d.q);d.q=d.q.map(q=>q/n);d.rise=f;
      b.x=lerp(d.from[0],d.at[0],f);b.z=lerp(d.from[1],d.at[1],f);b.y=ground(b.x,b.z,b.y+1);const v=spun(d.q,[0,0,1]);b.yaw=atan2(v[0],v[2]);
      const k=1-exp(-9*dt),s=(p.x-b.x)*cos(b.yaw)-(p.z-b.z)*sin(b.yaw)>0?1:-1;p.x=lerp(p.x,b.x+cos(b.yaw)*s*.45,k);p.z=lerp(p.z,b.z-sin(b.yaw)*s*.45,k);p.y=ground(p.x,p.z,p.y+1);p.yaw+=wrap(b.yaw-p.yaw)*k;p.v=0;
      if(p.mount<=0){
        p.mount=0;p.on=true;b.yaw=d.face;b.down=null;b.roll=b.lean=b.bend=b.drift=b.spin=b.lock=0;b.v=0;b.vy=0;b.set=b.push=0;b.wobble=0;b.air=null;b.pitch=0;b.y=ground(b.x,b.z,b.y+1);b.korvaus.auki=false;b.korvaus.anti=0;
      }
    }else nouse(g,dt);
    b.sail=b.wing?min(1,b.sail+dt/.42):max(0,b.sail-dt/.55);
    slideBike(g,dt);
    if(b.down)b.rpm=follow(b.rpm,0,2,dt);
    for(const o of Maa.posts)if(o.t>=0&&o.game===g){o.t+=dt;if(o.t<3){o.v[1]-=G*dt;for(let k=0;k<3;k++)o.o[k]+=o.v[k]*dt;const y=ground(o.o[0],o.o[2])+.07;if(o.o[1]<y){o.o[1]=y;o.v=[o.v[0]*.6,abs(o.v[1])*.35,o.v[2]*.6];o.w=o.w.map(w=>w*.5)}o.q=compose(rotation(o.w[0]*dt,o.w[1]*dt,o.w[2]*dt),o.q||rotation(0,o.a,0))}}
  }
  const reset=()=>{for(const o of Maa.posts){o.t=-1;o.q=null;o.game=null}};
  return {step,G,fresh,advance,crash,palauta,paluu,glide,canGlide,flight,reset,tuntuma,asteikko,limits,Ajoneuvot,Kuskit,size,frame,rotation,compose,spun,limp};
}
