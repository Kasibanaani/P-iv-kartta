// Pelin säännöt ja fysiikka: moottoripyörä, jäbä, zombit ja pako. Ei piirtoa eikä selainta.
const Karku=(()=>{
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

  /* ---- Hahmot. Jokainen on kortti: mitat, värit, liike, voimat, taidot ja iskut (osat/hahmot/<nimi>/kortti.js).
     Uusi hahmo perii ensimmäisen kortin ja kirjoittaa vain sen, mikä on toisin. ---- */
  const Hahmot={},perii=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]?perii(a[k],b[k]):b[k];return o};
  /*KORTIT*/
  for(const k in Hahmot)Hahmot[k].iskut.vasen={...Hahmot[k].iskut.oikea,...Hahmot[k].iskut.vasen};
  const kortti=p=>p.kortti||Hahmot.eka;

  /* ---- Irrallinen keho: 14 niveltä ja luut. Sama malli jäbälle ja zombeille. ---- */
  // 0 pää, 1 niska, 2–3 olkapäät, 4–5 lonkat, 6–7 kyynärpäät, 8–9 kädet, 10–11 polvet, 12–13 jalat.
  const size=Hahmot.eka.mitat,bonesOf=size=>{
    const {neck,shoulder:w,torso:t,hip:h,upper,fore,thigh,shin}=size,cross=hypot(t,w+h),flank=hypot(t,w-h);
    const l=[[0,1,neck,1],[0,2,hypot(neck+.06,w),.4],[0,3,hypot(neck+.06,w),.4],[1,2,hypot(w,.06),1],[1,3,hypot(w,.06),1],[2,3,2*w,1],[4,5,2*h,1],[2,4,flank,1],[3,5,flank,1],[2,5,cross,1],[3,4,cross,1],[1,4,hypot(t+.06,h),1],[1,5,hypot(t+.06,h),1]];
    for(const i of [0,1])l.push([2+i,6+i,upper,1],[6+i,8+i,fore,1],[4+i,10+i,thigh,1],[10+i,12+i,shin,1]);
    return l;
  },bones=bonesOf(size);
  for(const k in Hahmot)Hahmot[k].luut=Hahmot[k].mitat===size?bones:bonesOf(Hahmot[k].mitat);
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

  /* ---- Uusi peli ---- */
  // Pako: auringonlasku kestää viisi minuuttia. Vapaa ajo: ilta, yö ja aamu vuorottelevat.
  const day=300,dusk=.72;
  // Tallennuspiste matkana Solatiellä: heti sillan ja sen romujen takana.
  const checkpoint=Maa.main[Maa.nearest(Maa.main,Maa.bridge.x,Maa.bridge.z)].s+58;
  // Huiput: asfaltti 180, polku 140 ja pelto 110 km/h.
  const limits={road:50.02,dirt:38.9,rough:30.6,reverse:2.4,air:138.9,glide:150/3.6,roof:100};
  // aika ja hahmo ovat valintoja: sama laakso, sama ohjaus.
  function fresh(mode='pako',level=2,from='alku',{aika='nyky',hahmo='eka'}={}){
    Maa.vaihda(aika);
    const s=Maa.start,y=ground(s.x,s.z);
    const g={mode,level,aika:Maa.aika,time:0,phase:mode==='pako'?'silta':'vapaa',hour:0,events:[],debris:[],zombies:[],knocked:0,top:0,air:0,flips:0,travel:0,over:null,saved:from==='silta',noise:0,
      bike:{x:s.x,z:s.z,y,yaw:s.yaw,v:0,vy:0,lean:0,steer:0,slide:0,pitch:0,roll:0,wheelie:0,air:null,turn:0,bob:0,bobV:0,wobble:0,gas:0,brake:0,down:null,wet:0,rpm:0,skid:0,landed:null,set:0,cap:50,push:0,bend:0,drift:0,spin:0,lock:0,side:1,wing:null,sail:0},
      boy:{on:true,x:s.x,z:s.z,y,yaw:s.yaw,vx:0,vz:0,vy:0,v:0,hp:1,hurt:-9,safe:0,walk:0,strike:null,chain:0,queue:null,fall:null,mount:0,look:s.yaw,pain:0,paljas:false,vaihto:0,lataus:null,kortti:Hahmot[hahmo]||Hahmot.eka},next:0};
    if(Maa.koe){
      const {laitos,kohtaus,ajo,zombit}=Maa.koe;
      const syvyys=laitos?0:Maa.sizes[Maa.builds[0].type][1];
      const [x,z,yaw]=laitos?.alku||[kohtaus?-.2:0,syvyys+(kohtaus?5:ajo?20:13),PI];
      Object.assign(g.boy,{x,y:0,z,yaw,look:yaw,on:!!ajo});
      Object.assign(g.bike,{x:x+(ajo?0:4),y:0,z,yaw});
      g.jalan=!!(laitos||kohtaus);
      if(zombit){
        seed=9917;
        for(const u of [-2,2])g.zombies.push(zombie(u,syvyys+3,false));
      }
      return g;
    }
    if(Maa.iso){
      // Koetie alkaa ennen solaa, C-kokeella on oma tulotie.
      const q=Maa.iso.alku||Maa.lineY(Maa.main,Maa.goal.s-46),yaw=atan2(q.dx,q.dz);
      const alku={x:q.x,z:q.z,y:ground(q.x,q.z),yaw};
      Object.assign(g.boy,alku,{look:yaw});Object.assign(g.bike,alku);
      g.mode=g.phase='vapaa';g.saved=false;
      return g;
    }
    if(g.saved){
      const q=Maa.lineY(Maa.main,checkpoint+6),b=g.bike;b.x=q.x+q.dz*1.4;b.z=q.z-q.dx*1.4;b.y=ground(b.x,b.z);b.yaw=atan2(q.dx,q.dz);g.phase='sola';g.hour=.30;
      Object.assign(g.boy,{x:b.x,z:b.z,y:b.y,yaw:b.yaw,look:b.yaw});
    }
    populate(g);return g;
  }
  // Zombien kotipaikat: kylä, tiet, silta, metsä ja serpentiini.
  function populate(g){
    seed=9917;
    const amount=[0,.55,1,1.45][g.level],spots=[];
    const add=(x,z,r,n,run=.12)=>{for(let i=0;i<n;i++){if(random()>amount&&amount<1)continue;const a=rand(0,TAU),d=r*sqrt(random());spots.push([x+cos(a)*d,z+sin(a)*d,run]);if(amount>1&&random()<amount-1)spots.push([x+cos(a+1)*d,z+sin(a+1)*d,run])}};
    const on=(road,s,r,n,run)=>{const p=Maa.lineY(Maa.roads[road].line,s);add(p.x,p.z,r,n,run)};
    if(amount){
      on(0,250,5,2,0);on(0,372,6,3,0);on(0,490,7,4,.1);on(0,590,6,4,.1);on(0,690,9,5,.1);
      const c=Maa.nearest(Maa.main,100,-34),sc=Maa.main[c].s,sb=Maa.main[Maa.nearest(Maa.main,110,222)].s;
      add(100,-34,20,9);add(116,20,14,6);add(118,95,16,6);add(106,150,15,6);add(24,-22,14,5);add(180,-50,16,6);add(70,-104,14,5);add(40,70,24,5);
      on(0,sb-46,9,8,.2);on(0,sb-16,6,6,.1);on(0,sb+16,6,6,.1);on(0,sb+38,8,5,.2);
      on(1,170,8,4);on(1,300,9,5);on(1,420,8,3);on(2,190,8,4);on(2,300,10,5);on(2,420,8,4);on(2,560,8,3);add(300,-218,16,6);add(-78,-424,14,4);
      on(3,70,10,4,.4);on(3,150,14,7,.5);on(3,240,12,6,.4);on(3,350,12,6,.4);on(3,450,12,7,.5);on(3,560,14,7,.5);on(3,680,14,7,.5);on(3,780,12,5,.4);
      on(0,sb+190,10,5,.2);on(0,sb+330,8,5,.1);on(0,sb+470,9,6,.2);on(0,sb+610,8,5,.2);on(0,sb+760,9,6,.2);on(0,sb+930,9,7,.3);on(0,sb+1080,8,6,.2);on(0,sb+1190,7,6,.3);
      for(const [,road,from,to] of Maa.hamlets)on(road,(from+to)/2,(to-from)/2+6,floor((to-from)/9)+1,.1);
    }
    for(const [x,z,run] of spots){
      if(hypot(x-g.bike.x,z-g.bike.z)<26||water(x,z)>Maa.height(x,z)-.1)continue;
      const q=around(x,z).find(o=>gap(o,x,z)[0]<.5);if(q)continue;
      g.zombies.push(zombie(x,z,random()<run+(g.level-2)*.05));
    }
  }
  const zombie=(x,z,run)=>({x,z,y:ground(x,z),hx:x,hz:z,yaw:rand(-PI,PI),v:0,state:'idle',t:rand(0,5),hp:run?2:3,lost:{},run,kind:floor(random()*8),k:rand(1.14,1.34),q:random(),walk:rand(0,9),tx:x,tz:z,wake:0,push:[0,0],grab:0,limp:null,osa:null,tynka:null,haavat:null,seen:0,lunge:0,lean:0,alive:true,pace:run?rand(4.3,5.9):rand(1.0,2.0)});
  const say=(g,k,o={})=>g.events.push({k,...o});

  /* ---- Ääni herättää ---- */
  function noise(g,x,z,r,strong=.5){
    for(const q of g.zombies){
      if(!q.alive||q.limp)continue;
      const d=hypot(q.x-x,q.z-z);if(d>r)continue;
      if(q.state==='idle'){if(random()<strong*(1.25-d/r)){q.state='alert';q.t=rand(.15,.7);q.tx=x;q.tz=z}}
      else if(q.seen<=0){q.tx=x+rand(-3,3);q.tz=z+rand(-3,3);q.wake=max(q.wake,6)}
    }
  }

  /* ---- Moottoripyörä ---- */
  function crash(g,why,push=[0,0]){
    const b=g.bike,p=g.boy;if(!p.on||p.fall)return;
    b.v=min(b.v,limits.road);
    const u=sin(b.yaw),v=cos(b.yaw),vel=[u*b.v+v*b.slide,b.vy,v*b.v-u*b.slide],power=abs(b.v);
    const q=frame(b.yaw,b.pitch+b.wheelie,b.roll),w=min(13,2.5+power*.36);
    p.fall=limp([b.x,b.y,b.z],q,[vel[0]*.92+push[0],max(vel[1],0)+1.8+.085*power,vel[2]*.92+push[1]],[w*v,-sign(b.lean||push[0]||1)*2,-w*u],kortti(p).koko,riding,kortti(p).luut);
    p.fall.why=why;p.on=false;p.strike=null;
    b.down={t:0,still:0,way:b.yaw,q,v:[vel[0]*.86-push[0]*.4,max(vel[1],0)+.9+.03*power,vel[2]*.86-push[1]*.4],w:[rand(-1,1)*2+v*power*.06,rand(-2,2),sign(b.lean||1)*-4]};b.air=b.wing=null;b.gas=0;b.set=b.push=0;
    hurt(g,.07+.012*max(0,power-7),0,true);
    say(g,'kaatui',{why,power:sat(power/30),x:b.x,y:b.y,z:b.z});noise(g,b.x,b.z,60,.8);
    // Rysähdys kutsuu muutaman paikalle näkymättömistä.
    if(g.mode==='pako'&&g.level)summon(g,g.level,.3);
  }
  function hurt(g,n,wait=.55,quiet,way=[0,0]){
    const p=g.boy;if(g.over||g.time-p.hurt<wait)return;
    p.hurt=g.time;p.safe=0;p.hp-=n*kortti(p).voimat.vahinko;p.pain=1;if(p.lataus!==null)p.lataus=0;if(!quiet)say(g,'osuma',{n,dx:way[0],dz:way[1]});
    if(p.hp<=0){p.hp=0;if(p.on&&g.bike.v<4||!p.on&&!p.fall)fallDown(g);g.over={why:'lauma',t:0}}
  }
  function fallDown(g){
    const p=g.boy;p.on=false;p.strike=null;
    p.fall=limp([p.x,p.y,p.z],frame(p.yaw,0,0),[p.vx*.5,1,p.vz*.5],[rand(-3,3),0,rand(-3,3)],kortti(p).koko,upright,kortti(p).luut);p.fall.why='lauma';
  }
  function rideStep(g,dt,c){
    const b=g.bike,p=g.boy,A=b.air;
    if(b.wing){flyStep(g,dt,c);return}
    let u=sin(b.yaw),v=cos(b.yaw);
    const fast=abs(b.v),S=surface(b.x,b.z),wetY=water(b.x,b.z),deep=wetY>-90?max(0,wetY-b.y):0;
    // Nopeus asetetaan ja pysyy, kunnes sitä muutetaan. Jarru vaikuttaa vain painettuna.
    if(c.set!==undefined)b.set=clamp(c.set,0,limits.road);
    const stop=sat(c.brake||0);
    b.wet=follow(b.wet,deep>.05?1:0,6,dt);b.grip=S.grip;b.tar=S.tar;
    b.wobble=max(0,b.wobble-dt*(.55+.3*S.tar));
    b.brake=follow(b.brake,stop,12,dt);
    b.steer=follow(b.steer,c.steer,15,dt);
    if(!A){
      const [gx,gz]=slope(b.x,b.z,b.y+1),along=gx*u+gz*v,across=gx*v-gz*u,shake=S.tar>.5?0:sat(fast/18);
      const top=lerp(lerp(limits.rough,limits.dirt,S.dirt),limits.road,S.tar)*(1-.6*sat(deep*1.4));b.cap=follow(b.cap,top,6,dt);
      // Veto on kova alussa ja tasoittuu huippua kohti. Vastukset lasketaan mukaan, joten vauhti asettuu täsmälleen asetettuun.
      const aim=min(b.set,top),drag=9*along*.62+.22*sign(b.v)*sat(fast*2)+b.v*.012,pull=lerp(15,5,pow01(fast/limits.road,.75))*(.55+.45*S.grip);
      b.push=follow(b.push,stop>.02?0:clamp((aim-b.v)*2.6+drag,-6.2,pull),11,dt);
      b.gas=follow(b.gas,stop>.02||b.set<.5?0:sat(max(0,b.push)/pull*.8+.13+.30*fast/limits.road),9,dt);
      let a=b.push-drag;
      if(b.v>top)a-=(b.v-top)*.7;
      if(deep>.02)a-=sign(b.v)*min(9,deep*b.v*b.v*.05);
      if(b.brake>.02){if(b.v>.35)a-=b.brake*(13.5*S.grip+1.2);else if((b.halt=(b.halt||0)+dt)>.4)a-=b.brake*4*(b.v>-limits.reverse?1:0)}else b.halt=0;
      const was=b.v;b.v+=a*dt;
      if(was>.35&&b.v<0)b.v=0;
      if(b.set<.5&&!stop&&fast<.6&&abs(along)<.35)b.v*=1-3*dt;
      // Kallistus kääntää. Hiljaa käännetään ohjaustangosta.
      const want=b.steer*(.16+.76*smooth(fast/15));
      b.bend=follow(b.bend,want,8.6-2*sat(fast/50),dt);
      // Pyörä itse kallistuu vain puolet siitä ja asettuu kerralla: ei heilumista puolelta toiselle.
      b.lean=follow(b.lean,b.bend*.50,6.5,dt);
      const low=sat(fast/5.5);
      let yawRate=lerp(b.steer*3.2*min(1,fast/2.4),tan(b.bend)*9.8*1.95/max(fast,5.5),smooth(low))*sign(b.v||1);
      yawRate=clamp(yawRate,-3.3,3.3)*(1-.5*sat(b.wheelie*1.6));
      // Pito: ylimenevä osa vie takapyörän sivuun. Jarru irrottaa sen tahallaan.
      const hold=(.25+.75*S.grip)*(25.5-13*b.brake*sat((fast-7)/6)-4*b.gas*(1-S.tar)),need=b.v*yawRate,over=max(0,abs(need)-hold)*sign(need);
      const soft=1-S.tar,bite=sat((fast-3)/7);
      b.slide-=over*dt*1.15+need*(.14+.50*soft)*dt;b.slide-=across*4*soft*dt;
      // Sladi: kaarteessa perä kulkee ulompana, kiihdytys sutii takarengasta ja jarrutus heittää perää.
      // Kulma on pyörän asento reittiinsä nähden, joten ajolinja pysyy ennustettavana.
      const spin=stop>.02?0:sat((b.push-(3.0+5.6*S.tar))/6.5)*(1-.55*sat(fast/24)),lock=b.brake*bite;
      if(spin+lock>.12&&b.spin+b.lock<=.12&&abs(b.steer)<.12)b.side*=-1;else if(abs(b.steer)>.12)b.side=sign(b.steer);
      b.spin=follow(b.spin,spin,9,dt);b.lock=lock;
      // Hallittu sladi: vasen peukalo kääntää, oikea vastakkaiseen suuntaan irrottaa perän ulos. Suorassa tai samaan suuntaan se ei tee mitään.
      const into=sign(b.steer),sladi=b.sladi=follow(b.sladi||0,stop>.5?0:sat(-into*(c.slide||0))*smooth((abs(b.steer)-.10)/.25)*bite,abs(c.slide||0)>.05?9:6,dt);
      const auki=lerp(.74,.46,sat((fast-14)/34))*(1+.10*soft);
      b.slide-=into*sladi*(4+.10*fast)*dt;b.v-=sladi*sladi*(.6+.05*fast)*dt*sign(b.v);yawRate*=1+.28*sladi;
      const turned=clamp(need/22,-1,1)*(.115+.22*soft)*bite*(1+.5*b.spin),kicked=b.side*(b.spin*(.13+.17*soft)*sat(fast/2)+lock*(.14+.22*soft)),out=lerp(clamp(turned+kicked,-.52,.52),into*auki,sladi);
      b.drift=follow(b.drift,out,abs(out)>abs(b.drift)?7.5:sladi>.05?5:3.6,dt);
      b.slide*=exp(-(1.7+3.8*S.grip)*dt);b.slide=clamp(b.slide,-9,9);
      b.v-=abs(b.slide)*.34*dt*sign(b.v);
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
      b.wheelie=follow(b.wheelie,lift+.15*sat(b.push/12)*(1-sat(b.v/20)),lift>b.wheelie?4.6:6.5,dt);
      if(b.wheelie>.35)g.wheel=(g.wheel||0)+dt;else{if(g.wheel>1.4)say(g,'temppu',{name:'Keuliminen',extra:g.wheel.toFixed(1).replace('.',',')+' s'});g.wheel=0}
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
      A.t+=dt;b.vy-=G*dt;b.bend=follow(b.bend,b.steer*.62,4,dt);b.lean=follow(b.lean,b.bend*.55,5,dt);b.drift=follow(b.drift,0,2.2,dt);b.spin=follow(b.spin,0,3,dt);b.lock=0;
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
        const turns=Math.round(abs(A.turned)/TAU*1.15-.18);
        if(abs(err)>1.05||into>19||abs(b.lean)>1.1){b.pitch=face+err;crash(g,abs(err)>1.05?'Väärä alastulo':'Liian kova pudotus');return}
        if(abs(err)>.55){b.wobble=min(.95,b.wobble+abs(err)*.75);b.v*=.82}
        b.pitch=face+clamp(err,-.5,.5);
        say(g,'alastulo',{power:sat(into/13),x:b.x,y:b.y,z:b.z});noise(g,b.x,b.z,45,.6);
        if(turns>0){g.flips+=turns;say(g,'temppu',{name:A.turned>0?'Takavoltti':'Etuvoltti',extra:turns>1?'× '+turns:A.t.toFixed(1).replace('.',',')+' s',strong:1})}
        else if(A.t>.95)say(g,'temppu',{name:'Ilmalento',extra:A.t.toFixed(1).replace('.',',')+' s'});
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
    g.noise-=dt;
    if(g.noise<=0){g.noise=.3;noise(g,b.x,b.z,18+32*b.rpm+34*b.gas+20*sat(fast/28),.34)}
  }
  const pow01=(a,b)=>max(0,a)**b;
  /* ---- Riippuliidin ja rakettimoottori: pyörä lentää kuin lentokone. ----
     Asento on kvaternio, joten silmukka ja kierre menevät ympäri ilman erikoistapauksia.
     Yksi jatkuva käyrä ilman portaita: peukalon matka antaa asennon, johon pyörä asettuu (renkaan reunassa noin 60 astetta sivulle,
     50 ylös). Siitä yli paluuvoima hellittää vähitellen, kunnes pyörä menee ympäri. Ilman ohjausta se hakeutuu rauhassa vaakaan. */
  const reach=s=>{const a=abs(s);return sign(s)*(a<1?.75*a+.25*a**3:1+(1-exp((1-a)*1.8))/1.2)},holds=(s,from,width)=>1-smooth((abs(s)-from)/width);
  // Liidin aukeaa vasta 150:ssä, joten nousuun tarvitaan asfalttia. Pieni vara alaspäin, jottei nappi vilku rajalla.
  const canGlide=g=>g.mode==='vapaa'&&kortti(g.boy).taidot.liidin&&g.boy.on&&!g.boy.fall&&!g.over&&(!!g.bike.wing||hypot(g.bike.v,g.bike.air?g.bike.vy:0)>=limits.glide-(g.bike.nousu?1.6:.2));
  function glide(g){
    if(!canGlide(g))return false;
    if(g.bike.wing)furl(g);else unfurl(g);
    return true;
  }
  function unfurl(g){
    const b=g.bike,u=sin(b.yaw),v=cos(b.yaw),vel=[u*b.v+v*b.slide,b.vy,v*b.v-u*b.slide],n=hypot(...vel),q=frame(b.yaw+b.drift,b.pitch+b.wheelie,b.roll);
    b.wing={t:0,q,way:n>3?vel.map(e=>e/n):spun(q,[0,0,1]),steer:0,pull:0,pitch:0,roll:0,help:0,room:1,loop:0,turn:0,high:0,far:0};
    b.air=null;b.v=min(n,limits.air);b.wheelie=b.drift=b.spin=b.lock=b.slide=b.bend=0;b.set=max(b.set,limits.glide);
    say(g,'liidin',{x:b.x,y:b.y,z:b.z});noise(g,b.x,b.z,70,.6);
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
    if(abs(W.loop)>TAU*.97){say(g,'temppu',{name:'Silmukka',extra:Math.round(b.v*3.6)+' km/h',strong:1});g.flips++;W.loop=0}
    if(abs(W.turn)>TAU*.97){say(g,'temppu',{name:'Vaakakierre',extra:'',strong:1});W.turn=0}
    W.far+=b.v*dt;g.travel+=b.v*dt;g.top=max(g.top,b.v);
    Object.assign(p,{x:b.x,y:b.y,z:b.z,yaw:b.yaw,vx,vz});
    g.noise-=dt;if(g.noise<=0){g.noise=.3;noise(g,b.x,b.z,75*(1-sat(h/110)),.34)}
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
    say(g,'alastulo',{power:sat(into/9),x:b.x,y:b.y,z:b.z});say(g,'temppu',{name:into<2.6?'Pehmeä laskeutuminen':'Laskeutuminen',extra:Math.round(b.v*3.6)+' km/h'});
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
    const b=g.bike,u=sin(b.yaw),v=cos(b.yaw);
    for(const lead of [.80,-.42]){
      const x=b.x+u*lead,z=b.z+v*lead;
      for(const o of around(x,z)){
        if(b.y>o.y+o.h||b.y+1.5<(o.y??-1e9)-1&&!o.tree)continue;
        const [d,nx,nz]=gap(o,x,z),r=.33;
        if(d>=r)continue;
        const X=u*b.v+v*b.slide,Z=v*b.v-u*b.slide,into=-(X*nx+Z*nz);
        b.x+=nx*(r-d+.005);b.z+=nz*(r-d+.005);
        if(into<=0)continue;
        const limit=o.rail?12.5:o.soft?16:9.6;
        if(into>limit){crash(g,o.why,[nx*into*(o.rail?-.1:.55),nz*into*(o.rail?-.1:.55)]);return}
        // Loiva osuma ohjaa pyörän seinän suuntaan, suora pysäyttää.
        const tx=X+nx*into*1.18,tz=Z+nz*into*1.18,s=tx*u+tz*v;
        b.v=s*(1-min(.5,into*.045));b.slide=0;b.push=0;if(into>2&&abs(b.v)<2)b.set=0;
        const along=wrap(atan2(tx,tz)-b.yaw);if(abs(along)<1.3&&b.v>2)b.yaw+=along*.8;
        b.wobble=min(.98,b.wobble+into*.032);if(into>1.5)say(g,'kolahti',{power:sat(into/9),x,y:b.y+.5,z,rail:o.rail});
        if(into>3)noise(g,x,z,40,.7);
      }
    }
    for(const o of Maa.posts)if(o.t<0&&abs(o.x-b.x)<1&&hypot(o.x-b.x-u*.5,o.z-b.z-v*.5)<.55&&abs(b.v)>3&&b.y<o.y+1){o.t=0;o.v=[u*b.v*.8+rand(-2,2),rand(3,6),v*b.v*.8+rand(-2,2)];o.w=[rand(-14,14),rand(-14,14),rand(-14,14)];o.o=[o.x,o.y+.4,o.z];o.game=g;b.v*=.985;say(g,'paalu',{x:o.x,y:o.y,z:o.z})}
  }
  function slideBike(g,dt){
    const b=g.bike,d=b.down;if(!d||d.still>=1)return;
    d.t+=dt;d.v[1]-=G*dt;b.x+=d.v[0]*dt;b.y+=d.v[1]*dt;b.z+=d.v[2]*dt;
    for(const o of around(b.x,b.z)){if(b.y>o.y+o.h)continue;const [e,nx,nz]=gap(o,b.x,b.z);if(e<.5){b.x+=nx*(.5-e);b.z+=nz*(.5-e);const into=d.v[0]*nx+d.v[2]*nz;if(into<0){d.v[0]-=nx*into*1.5;d.v[2]-=nz*into*1.5;d.w=d.w.map(q=>q*.7+rand(-2,2));if(into<-3)say(g,'kolahti',{power:sat(-into/9),x:b.x,y:b.y+.3,z:b.z})}}}
    d.q=compose(rotation(d.w[0]*dt,d.w[1]*dt,d.w[2]*dt),d.q);const n=hypot(...d.q);d.q=d.q.map(e=>e/n);
    const y=ground(b.x,b.z,b.y+1);
    if(b.y<=y){
      const [sx,sz]=slope(b.x,b.z,b.y+1),l=hypot(sx,1,sz),N=[-sx/l,1/l,-sz/l],into=d.v[0]*N[0]+d.v[1]*N[1]+d.v[2]*N[2];b.y=y;
      if(into<0){for(let k=0;k<3;k++)d.v[k]=(d.v[k]-N[k]*into)*(into<-2?.86:1-1.9*dt)-N[k]*into*(into<-2?.36:0);if(into<-2.6){d.w=d.w.map((q,i)=>q*.55+rand(-1.5,1.5));say(g,'kolahti',{power:sat(-into/12),x:b.x,y:b.y+.3,z:b.z})}}
      // Pyörä kaatuu kyljelleen ja liukuu.
      d.w=d.w.map(q=>q*(1-4*dt));
      const up=spun(d.q,[0,1,0]),f=spun(d.q,[0,0,1]),yaw=atan2(f[0],f[2]),side=spun(d.q,[1,0,0])[1]>0?-1:1;
      const goalQ=compose(frame(yaw,atan(sx*sin(yaw)+sz*cos(yaw)),0),rotation(0,0,-side*1.36)),k=1-exp(-5*dt),s=d.q[0]*goalQ[0]+d.q[1]*goalQ[1]+d.q[2]*goalQ[2]+d.q[3]*goalQ[3]<0?-1:1;void up;
      d.q=d.q.map((q,i)=>lerp(q,goalQ[i]*s,k));const m=hypot(...d.q);d.q=d.q.map(e=>e/m);d.side=side;
      const slip=hypot(...d.v);if(slip<.5)d.still=min(1,d.still+dt*2);
      if(slip>3)b.skid=1;
    }
    const f=spun(d.q,[0,0,1]);b.yaw=atan2(f[0],f[2]);b.v=0;b.slide=0;b.vy=0;
  }

  /* ---- Maila. Kaaret ovat Lautturista: Kaari, Nousu, Lasku ja Pyörre. Rytmi on asennosta asentoon:
     veto taakse, isku silmänräpäyksessä ja pito loppuasennossa. Vain isku on terävä: ennakko ja palautus
     on pehmennetty kolmanneksen kohti tasaista liikettä. ----
     keys: [oikea aika, liikkeen aika]. on ja off rajaavat hetken, jolloin maila voi osua. */
  const strikes=Hahmot.eka.iskut;
  const beat=(w,t)=>{const k=w.keys;for(let i=1;i<k.length;i++)if(t<k[i][0])return lerp(k[i-1][1],k[i][1],(t-k[i-1][0])/(k[i][0]-k[i-1][0]));return k.at(-1)[1]};
  // Seuraava isku pääsee alkamaan nopeammin osuman kuin hudin jälkeen.
  const follows=(p,s)=>s.w.ketju??s.w.off+(s.done.size?.06:.17);
  // Ase kädessä vai paljain käsin: kortissa on oma iskusarja kummallekin.
  const sarjaOf=p=>p.paljas?kortti(p).kasin:kortti(p).iskut;
  // Ase selkään tai käteen. Kesken iskun ei vaihdeta.
  function vaihdaAse(g){
    const p=g.boy;if(g.over||p.on||p.fall||p.up||p.mount||p.strike||p.vaihto>0)return false;
    p.paljas=!p.paljas;p.vaihto=.34;p.chain=0;say(g,'ase',{paljas:p.paljas});return true;
  }
  // Ladattava isku: peukalo pohjassa kerää voimaa, liuku ylös laukaisee. Kesken jäänyt lataus on tavallinen perusisku, vahingossa nykäisty ei mitään.
  const latausRaja=.8,lataa=g=>{const p=g.boy;if(g.over||p.fall||p.mount||p.on||p.up||!sarjaOf(p).sivupotku)return false;p.lataus=0;return true};
  const peruLataus=g=>{g.boy.lataus=null};
  function laukaise(g){const k=g.boy.lataus;g.boy.lataus=null;if(k===null||k<.3)return false;return strike(g,k>=latausRaja?'sivupotku':'kaari')}
  function latausStep(g,dt){
    const p=g.boy;if(p.lataus===null)return;if(g.over||p.fall||p.mount||p.on||p.up||!sarjaOf(p).sivupotku){p.lataus=null;return}
    if(p.strike)return;const was=p.lataus;p.lataus+=dt;if(was<latausRaja&&p.lataus>=latausRaja)say(g,'ladattu');
  }
  function strike(g,key){
    const p=g.boy;if(g.over||p.fall||p.mount||p.on||p.up)return false;
    p.lataus=null;
    const s=p.strike;if(s&&s.t<follows(p,s)){p.queue=key;return false}
    let dir=0;const set=sarjaOf(p),row=set.sarja||['oikea','vasen'];if(key==='kaari'){p.chain=s||g.time-(p.last||-9)<.9?p.chain+1:0;key=row[p.chain%row.length]}else if(key==='pyorre-'){key='pyorre';dir=-1}
    // Isku lähtee katseen suuntaan. Edessä olevaan zombiin tähtäys tarkentuu, sivulla olevaan pitää kääntyä itse.
    let best=null,m=9;
    for(const q of g.zombies){if(!q.alive||q.limp)continue;const d=hypot(q.x-p.x,q.z-p.z);if(d>2.7)continue;const to=atan2(q.x-p.x,q.z-p.z),a=min(abs(wrap(to-p.yaw)),abs(wrap(to-p.look))),w=d+a;if(a<.65&&w<m){m=w;best=q}}
    const w=set[key];p.strike={key,w,t:0,osui:new Map(),side:dir||(key==='vasen'&&!w.liike?-1:1),done:new Set(),aim:best?atan2(best.x-p.x,best.z-p.z):key==='pyorre'||g.time-(p.moved??-9)<.5?p.yaw:p.look,far:best?hypot(best.x-p.x,best.z-p.z):9};
    say(g,'huitaisu',{strong:key==='pyorre'||key==='lasku'||key==='sivupotku',laji:w.laji});return true;
  }
  // Osuma: horjahdus tai lento. Kova osuma irrottaa kappaleita.
  function knock(g,q,vel,power,why,o={}){
    const d=[vel[0],vel[1],vel[2]],flat=hypot(d[0],d[2])||1,ride=why==='pyora',good=!!o.good,at=o.at||[q.x,q.y+1.0*q.k,q.z];
    q.hp-=power;q.wake=9;q.state='chase';q.grab=0;q.lunge=0;q.bit=false;
    const kill=q.hp<=0,off=(part,chance=1)=>{
      if(o.tylppa||q.lost[part]||random()>chance)return;q.lost[part]=true;
      const k=ride?.62:.95;say(g,'irtosi',{q,part,v:[d[0]*k*rand(.5,1.2)+rand(-1.6,1.6),min(max(d[1],0)*.25,1.4)+rand(2.0,3.8),d[2]*k*rand(.5,1.2)+rand(-1.6,1.6)]});
    };
    // Kunnon osuma irrottaa aina jotain, heikko vain kaataa.
    if(kill&&good){
      if(ride){const v=o.speed||0;off('head',v>30?1:v>17?.5:.15);off('arm0',v>30?1:.45);off('arm1',v>30?1:.45);off(random()<.5?'leg0':'leg1',v>30?.9:v>17?.3:0)}
      else if(why==='lasku'){off('head')}
      else if(why==='nousu'){off('head',.45);off(random()<.5?'arm0':'arm1',.6)}
      else if(why==='pyorre'){off('head',.5);off('arm0',.55);off('arm1',.55);off(random()<.5?'leg0':'leg1',.35)}
      else{off('head',o.head?.85:.35);off(random()<.5?'arm0':'arm1',.45)}
      if(!Object.keys(q.lost).length)off(random()<.5?'arm0':'arm1');
    }else if(good&&!kill)off(random()<.5?'arm0':'arm1',.35);
    say(g,'mailaosuma',{q,x:at[0],y:at[1],z:at[2],power:sat(flat/14),dx:d[0]/flat,dz:d[2]/flat,why,good,kill,part:o.part,speed:o.speed||0,laji:o.laji});
    if(o.kaato){
      // Potku: rintaan osunut horjuttaa ja kaataa osan, päähän osunut kaataa aina ja kovemmin. Keho kaatuu potkun suuntaan pää edellä, ei nouse lentoon.
      const m=o.kaato;if(kill||good&&(o.head&&m.paa||random()<(o.horjui?1:m.tn))){
        const far=m.far*(o.head&&m.paa?1.3:1)*(good?1:.6),ux=d[0]/flat,uz=d[2]/flat,r=m.kaatuu*far;
        q.limp=limp([q.x,q.y,q.z],frame(q.yaw,0,0),[ux*far,m.nosto*(o.head&&m.paa?1.3:1),uz*far],[uz*r+rand(-.4,.4),(m.kierre||.6)*rand(.4,1)*(random()<.5?-1:1),-ux*r+rand(-.4,.4)],q.k);
        if(kill){q.alive=false;g.knocked++}
      }else{q.state='hit';q.t=good?.70:.34;q.push=[d[0]*.55,d[2]*.55];q.lean=1}
    }else if(kill||good&&(flat>9||d[1]>5)){
      // Keho kaatuu tai käy matalassa kaaressa, jalat hetken irti maasta. Se ei lennä ylös.
      const drop=why==='lasku'||!good||random()<.3,far=ride?min(flat,3.2+.24*flat):min(flat,drop?2.2:4.4),rise=drop?rand(0,.5):ride?1.0+.010*flat:why==='nousu'?2.6:1.9,e=[d[0]/flat*far,rise,d[2]/flat*far],roll=ride?.34:.55;
      q.limp=limp([q.x,q.y,q.z],frame(q.yaw,0,0),e,[e[2]*roll+rand(-.8,.8),rand(-1.6,1.6),-e[0]*roll+rand(-.8,.8)],q.k);
      if(kill){q.alive=false;g.knocked++}
    }else{q.state='hit';q.t=good?.58:.34;q.push=[d[0]*.55,d[2]*.55];q.lean=1}
  }
  // Lyhyissä siirtymissä ja osumissa myös päiden väli tarkistetaan.
  // Vain uuden sarjan seinät vaikuttavat, laakson vanhat laatikot eivät.
  const seinia=!!Maa.koe||Object.keys(Maa.sarjat).length>0;
  function seinaValissa(p,x,z,y=p.y){
    if(!seinia)return false;
    const n=Math.ceil(hypot(x-p.x,z-p.z)*5);
    for(let i=1;i<=n;i++){
      const u=lerp(p.x,x,i/n),v=lerp(p.z,z,i/n);
      for(const o of around(u,v))if(o.seina&&y<o.y+o.h&&gap(o,u,v)[0]<.11)return true;
    }
    return false;
  }
  /* ---- Terä. Se ei heitä zombia, vaan leikkaa sen siitä tasosta, jota pitkin terä kulki. ---- */
  const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit3=a=>{const n=hypot(...a)||1;return a.map(v=>v/n)};
  // Laahustavan zombin nivelet: kumara selkä ja kädet edessä, kuten se piirretään.
  const laahus=[[0,1.055,.15],[0,.94,.115],[.152,.88,.085],[-.152,.88,.085],[.085,.555,0],[-.085,.555,0],[.27,.84,.26],[-.27,.84,.26],[.17,.95,.45],[-.17,.91,.44],[.11,.33,.06],[-.11,.33,.06],[.10,.06,.05],[-.10,.06,-.05]];
  const vanhempi=[1,-1,-1,-1,-1,-1,2,3,6,7,4,5,10,11];
  function nivelet(q){
    const s=sin(q.yaw),c=cos(q.yaw),k=q.k;
    return (q.state==='idle'||q.state==='alert'?upright:laahus).map(([x,y,z])=>[q.x+(x*c+z*s)*k,q.y+y*k,q.z+(z*c-x*s)*k]);
  }
  // Raajat, jotka taso katkaisee. f on katkaisukohta luun pituudesta.
  function katkeaa(J,e){
    const r=[];
    for(let i=0;i<2;i++)for(const [nimi,a,b,c] of [['arm',2,6,8],['leg',4,10,12]]){
      const cut=(u,v)=>e[u]*e[v]<0?e[u]/(e[u]-e[v]):0,f=cut(a+i,b+i),h=f?0:cut(b+i,c+i);
      if(f||h)r.push({nimi:nimi+i,laji:nimi,i,ylos:!!f,f:f||h,at:[0,1,2].map(n=>lerp(J[(f?a:b)+i][n],J[(f?b:c)+i][n],f||h))});
    }
    return r;
  }
  // Toinen puolisko omana kehonaan. Leikatut nivelet asettuvat leikkauspinnalle, joten pala makaa sen päällä eikä näkymättömien raajojen varassa.
  function puolisko(J,e,n,side,vel,spin,k,at){
    const on=e.map(v=>v*side>0),now=J.map(a=>a.slice());
    for(let i=0;i<14;i++){
      const u=vanhempi[i];
      if(i<6){if(!on[i])now[i]=J[i].map((v,j)=>v-n[j]*e[i])}
      else if(!on[u]){on[i]=false;now[i]=now[u].slice()}
      else if(!on[i]){const f=e[u]/(e[u]-e[i]);now[i]=J[i].map((v,j)=>lerp(J[u][j],v,f))}
    }
    const o=[0,1,2].map(j=>(now[2][j]+now[3][j]+now[4][j]+now[5][j])/4);
    const old=now.map(a=>{const r=a.map((v,j)=>v-o[j]),w=cross3(spin,r);return a.map((v,j)=>v-(vel[j]+w[j])*step)});
    const links=bones.map(([i,j,,f])=>[i,j,hypot(...now[i].map((v,m)=>v-now[j][m]))/k,f]);
    return {now,old,k,links,rako:spread.filter(([i,j])=>on[i]&&on[j]),paksu:Paksu.map((v,i)=>on[i]?v:.035),debt:0,show:null,o,v:vel.slice(),t:0,still:0,hits:0,hit:null,speed:hypot(...vel),from:o[1]+2,
      halki:{side,n:n.slice(),at:at.slice(),on,koko:J.map(a=>a.slice()),alku:now.map(a=>a.slice())}};
  }
  // c on osumakohta, l terä ja v terän liikesuunta osumahetkellä.
  function viilla(g,q,c,l,v,w,good,osa){
    const p=g.boy,m=unit3(v),n=unit3(cross3(l.d,m)),power=good?w.good:w.weak,J=nivelet(q),f=hypot(m[0],m[2])||1;
    q.hp-=power;q.wake=9;q.state='chase';q.grab=0;q.lunge=0;q.bit=false;
    // Kaatava viilto leikkaa aina jotain: hipaiseva taso siirtyy kaulaan tai vyötärölle.
    const kill=q.hp<=0,taso=at=>J.map(a=>dot3(a.map((x,j)=>x-at[j]),n)||1e-4);let at=c.at,e=taso(at);
    if(kill&&e.slice(0,6).every(v=>v*e[0]>0)&&!katkeaa(J,e).some(r=>!q.lost[r.nimi]&&hypot(...r.at.map((x,j)=>x-c.at[j]))<.62)){const y=c.at[1]-q.y>.75*q.k;at=[0,1,2].map(j=>y?lerp(J[0][j],J[1][j],.62):lerp(J[1][j],(J[4][j]+J[5][j])/2,.62));e=taso(at)}
    const irti=(nimi,x={})=>{if(q.lost[nimi])return;q.lost[nimi]=true;say(g,'irtosi',{q,part:nimi,v:[m[0]*rand(1.2,2.4)+rand(-.5,.5),rand(1.0,2.2),m[2]*rand(1.2,2.4)+rand(-.5,.5)],...x})};
    say(g,'mailaosuma',{q,x:c.at[0],y:c.at[1],z:c.at[2],power:.5,dx:m[0]/f,dz:m[2]/f,why:p.strike.key,good,kill,part:c.s,speed:0,laji:'tera',osa,n,d:l.d.slice(),m});
    const raajat=katkeaa(J,e).filter(r=>!q.lost[r.nimi]&&hypot(...r.at.map((x,j)=>x-at[j]))<.62);
    const tynki=r=>{(q.tynka||(q.tynka={}))[r.nimi]={ylos:r.ylos,f:r.f};irti(r.nimi,{at:r.at,ylos:r.ylos})};
    if(!kill){
      // Haava jää, ja edessä ollut käsi voi katketa. Jalat eivät katkea elävältä.
      if(good){const r=raajat.find(r=>r.laji==='arm');if(r&&random()<.55)tynki(r)}
      q.state='hit';q.t=good?.50:.30;q.push=[m[0]*.9+sin(p.yaw)*.8,m[2]*.9+cos(p.yaw)*.8];q.lean=1;return;
    }
    q.alive=false;g.knocked++;
    const runko=[1,2,3,4,5],plus=runko.filter(i=>e[i]>0).length,side=plus>=3?1:-1,muu=[0,...runko].filter(i=>e[i]*side<0),key=muu.join();
    for(const r of raajat)tynki(r);
    // Pyörähdys ja vauhti ovat pieniä: palat liukuvat toistensa ohi ja kaatuvat.
    const away=unit3([sin(p.yaw),0,cos(p.yaw)]),base=[m[0]*.5+away[0]*.7,min(0,m[1]*.4),m[2]*.5+away[2]*.7],roll=[m[2]*.9+away[2]*.9+rand(-.3,.3),rand(-.8,.8),-m[0]*.9-away[0]*.9+rand(-.3,.3)];
    if(key===''||key==='0'||key==='0,1'||key==='2'||key==='3'){
      if(key==='0'||key==='0,1')irti('head',{at:J[0],v:[m[0]*1.6+rand(-.4,.4),2.3,m[2]*1.6+rand(-.4,.4)]});
      else if(key){const i=+key-2;if(!q.lost['arm'+i])irti('arm'+i,{at:J[6+i]})}
      q.limp=limp([q.x,q.y,q.z],frame(q.yaw,0,0),base,roll,q.k,q.state==='idle'||q.state==='alert'?upright:laahus);
    }else{
      // Irtoava pala liukuu leikkauspintaa pitkin terän suuntaan, isompi jää hetkeksi paikalleen.
      const slip=unit3([m[0]-n[0]*dot3(m,n),m[1]-n[1]*dot3(m,n)-.25,m[2]-n[2]*dot3(m,n)]),out=[0,1,2].map(j=>base[j]*.6+slip[j]*1.15-n[j]*side*.75);
      out[1]=max(out[1],n[1]*side<0?.35:-.4);
      q.limp=puolisko(J,e,n,side,base.map(v=>v*.55),roll.map(v=>v*.5),q.k,at);
      q.osa=puolisko(J,e,n,-side,out,[m[2]*2.0+rand(-.4,.4),rand(-1.2,1.2),-m[0]*2.0+rand(-.4,.4)],q.k,at);
    }
  }
  // Osuma lasketaan samasta mailasta, terästä, nyrkistä tai jalasta, joka piirretään: koskettaako se zombia tällä hetkellä?
  function contact(l,q,long,wide=.055,top=1.32){
    let best=null,m=.20*q.k+wide;
    for(const s of [.02,.16,.30,.42,.54,.66,.78,.90,1]){
      const e=s*long,x=l.o[0]+l.d[0]*e,y=l.o[1]+l.d[1]*e,z=l.o[2]+l.d[2]*e,h=hypot(x-q.x,z-q.z);
      if(h<m&&y>q.y+.30&&y<q.y+top*q.k){m=h;best={s,at:[x,y,z]}}
    }
    return best;
  }
  function strikeStep(g,dt){
    const p=g.boy,s=p.strike;if(!s)return;
    const was=s.t,K=kortti(p),w=s.w,long=batLong*(K.koko/tall),spin=s.key==='pyorre'||!!w.kierros;s.t+=dt;
    if(!spin&&s.t<w.on)p.yaw+=wrap(s.aim-p.yaw)*min(1,20*dt);
    if(w.liike){
      // Syöksy vie sopivalle etäisyydelle ennen osumaa.
      const goal=s.far<8?clamp(s.far-w.vali,-.15,w.syoksy):w.syoksy*.45,from=w.on*.25,k=smooth((s.t-from)/(w.on+.02-from))-smooth((was-from)/(w.on+.02-from));
      p.x+=sin(s.aim)*goal*k;p.z+=cos(s.aim)*goal*k;
    }
    // Paino siirtyy iskuun yhdellä lyhyellä askeleella.
    else if(!spin&&s.t>w.on-.05&&s.t<w.off&&s.far>.95){const k=.34*dt/(w.off-w.on+.05);p.x+=sin(s.aim)*k;p.z+=cos(s.aim)*k}
    const a=max(was,w.on),b=min(s.t,w.off);
    if(b>a){
      const near=g.zombies.filter(q=>q.alive&&!q.limp&&(w.liike||!s.done.has(q))&&hypot(q.x-p.x,q.z-p.z)<2.7&&abs(q.y-p.y)<1.6);
      for(let i=1;near.length&&i<=10;i++){
        const t=lerp(a,b,i/10);
        if(w.liike){lyonnit(g,p,s,w,near,t,spin);continue}
        const l=batLine(p,t);
        for(const q of near){
          if(s.done.has(q))continue;const c=contact(l,q,long);if(!c||seinaValissa(p,q.x,q.z,c.at[1]))continue;
          // Puhdas osuma: mailan paksu pää, zombi edessä. Vastaisku kesken zombin hyökkäyksen on aina puhdas.
          const n=s.done.size,x=q.x-p.x,z=q.z-p.z,f=hypot(x,z)||1,rel=abs(wrap(atan2(x,z)-p.yaw)),counter=q.state==='attack'&&q.lunge>.26&&q.lunge<.58;
          const clean=smooth((c.s-.32)/.18)*(spin?1:1-smooth((rel-.60)/.60)),good=(clean>.5||counter)&&n<(spin?9:2);
          s.done.add(q);
          const next=batLine(p,t+.004),e=c.s*long,mx=next.o[0]+next.d[0]*e-c.at[0],mz=next.o[2]+next.d[2]*e-c.at[2],r=hypot(mx,mz)||1,k=w.push*K.voimat.isku*(good?1:.5),side=s.key==='lasku'||s.key==='nousu'?.15:.62;
          knock(g,q,[(x/f*.80+mx/r*side)*k,w.lift*(good?1:.35)*(q.hp<=(good?w.good:w.weak)?1.15:.55),(z/f*.80+mz/r*side)*k],good?w.good:w.weak,s.key,{at:c.at,part:c.s,good,head:c.at[1]>q.y+.98*q.k});
        }
      }
    }
    if(s.t>w.len||p.queue&&s.t>follows(p,s)){p.strike=null;p.last=g.time;if(p.queue){const k=p.queue;p.queue=null;strike(g,k)}}
  }
  // Terät, nyrkit ja jalat. Kumpikin terä osuu erikseen, raaja kerran iskussa.
  function lyonnit(g,p,s,w,near,t,spin){
    const now=viivat(p,t),later=viivat(p,t+.004);
    now.forEach((l,i)=>{
      if(!l.auki)return;const tera=l.laji==='tera',bit=tera?1<<i:3;
      for(const q of near){
        const had=s.osui.get(q)||0;if(had&bit||!q.alive||q.limp)continue;
        const c=contact(l,q,l.long,tera?.05:.10,tera&&q.state!=='idle'?1.14:1.32);if(!c||seinaValissa(p,q.x,q.z,c.at[1]))continue;
        const x=q.x-p.x,z=q.z-p.z,f=hypot(x,z)||1,rel=abs(wrap(atan2(x,z)-p.yaw)),e=c.s*l.long,v=[0,1,2].map(j=>later[i].o[j]+later[i].d[j]*e-c.at[j]);
        const n=s.done.has(q)?0:s.done.size,good=(spin||rel<1.15)&&n<(w.enintaan||(spin?9:3));
        s.osui.set(q,had|bit);s.done.add(q);
        if(tera){viilla(g,q,c,l,v,w,good,i);continue}
        const r=hypot(v[0],v[2])||1,k=w.push*kortti(p).voimat.isku*(good?1:.5),side=w.sivu??.5;
        const sade=w.sade??.8,head=!!w.kaato&&c.at[1]>q.y+.94*q.k;
        knock(g,q,[(x/f*sade+v[0]/r*side)*k,w.lift*(good?1:.35),(z/f*sade+v[2]/r*side)*k],(good?w.good:w.weak)+(head&&good?w.kaato.paa||0:0),s.key,{at:c.at,part:c.s,good,tylppa:true,laji:l.laji,kaato:w.kaato,head,horjui:q.state==='hit'});
      }
    });
  }

  /* ---- Jalan ---- */
  function walkStep(g,dt,c){
    const p=g.boy,K=kortti(p),{kavely,juoksu,vauhtiin,seis,kaannos}=K.liike,m=min(1,hypot(c.x,c.y));
    if(m>.1)p.look=wrap(p.look+c.x*(c.chase??1.3)*dt);
    const a=p.look+atan2(c.x,c.y),busy=p.strike?p.strike.key==='pyorre'?.45:p.strike.t<p.strike.w.off?.22:.6:1;if(p.v>.6)p.moved=g.time;
    const deep=max(0,water(p.x,p.z)-p.y),want=(m<.06?0:m<.62?m/.62*kavely:min(lerp(kavely,juoksu,(m-.62)/.38),p.lataus===null?99:kavely*1.25))*busy*(1-.55*sat(deep))*(p.pain>.55?.7:1);
    p.vx=follow(p.vx,sin(a)*want,want?vauhtiin:seis,dt);p.vz=follow(p.vz,cos(a)*want,want?vauhtiin:seis,dt);p.v=hypot(p.vx,p.vz);
    if(p.v>.35&&!p.strike)p.yaw+=wrap(atan2(p.vx,p.vz)-p.yaw)*min(1,kaannos*dt);
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    for(const o of around(p.x,p.z)){if(p.y>o.y+o.h-.1)continue;const [d,nx,nz]=gap(o,p.x,p.z);if(d<.3){p.x+=nx*(.3-d);p.z+=nz*(.3-d)}}
    const [gx,gz]=slope(p.x,p.z,p.y+1),st=hypot(gx,gz);if(st>.95){p.x-=gx/st*(st-.95)*5*dt;p.z-=gz/st*(st-.95)*5*dt}
    const y=ground(p.x,p.z,p.y+1);if(p.y>y+.06||p.vy>0){p.vy-=G*dt;p.y+=p.vy*dt;if(p.y<=y){p.y=y;p.vy=0}}else{p.y=y;p.vy=0}
    p.walk+=p.v*dt;g.travel+=p.v*dt;
    if(p.v>3.4&&(p.tick=(p.tick||0)-dt)<0){p.tick=.35;noise(g,p.x,p.z,15,.3)}
  }
  // Yksi nappi: mitä juuri nyt voi tehdä.
  function action(g){
    const p=g.boy,b=g.bike;
    if(g.jalan||g.over||p.fall)return null;
    if(p.on)return b.air||b.wing||abs(b.v)>3.2?null:'pois';
    if(p.mount)return null;
    return hypot(b.x-p.x,b.z-p.z)<2.3&&abs(b.y-p.y)<1.6&&!seinaValissa(p,b.x,b.z)?'selkaan':null;
  }
  function act(g){
    const k=action(g),p=g.boy,b=g.bike;if(!k)return false;
    if(k==='pois'){leave(g);return true}
    p.mount=b.down?.9:.42;p.mount0=p.mount;p.strike=null;p.vx=p.vz=0;if(b.down)lift(g);say(g,'selkaan');return true;
  }
  // Kaatunut pyörä nostetaan pystyyn väljään suuntaan, mieluiten sinne minne oltiin menossa.
  function lift(g){
    const b=g.bike,d=b.down,road=Maa.roadNear(b.x,b.z);let want=d.way??b.yaw;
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
  function leave(g){
    const p=g.boy,b=g.bike;p.on=false;p.vx=p.vz=0;b.v=0;b.lean=b.bend=b.drift=b.spin=b.lock=0;b.gas=0;b.brake=0;b.set=b.push=0;
    // Alas sille puolelle, jossa on tilaa.
    for(const s of [-1,1]){
      const x=b.x+cos(b.yaw)*s*.85,z=b.z-sin(b.yaw)*s*.85;
      if(seinaValissa(b,x,z))continue;
      p.x=x;p.z=z;if(!around(x,z).some(o=>gap(o,x,z)[0]<.32))break;
    }
    p.y=ground(p.x,p.z,b.y+1);p.yaw=p.look=b.yaw;p.walk=0;p.left=g.time;say(g,'pois');
  }

  /* ---- Zombit ---- */
  function zombies(g,dt){
    const p=g.boy,b=g.bike,F=p.fall?.o,px=F?F[0]:p.x,pz=F?F[2]:p.z,py=F?F[1]-.4:p.y,dark=smooth((g.hour-.45)/.4),fast=p.on?abs(b.v):p.v;
    const cells=new Map(),near=[];let hands=0,chasing=0;
    for(const q of g.zombies){q.d=hypot(q.x-px,q.z-pz);if(q.d<175){near.push(q);const k=floor(q.x)*8192+floor(q.z);let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(q)}}
    for(const q of near){
      if(q.limp){
        const c=q.limp;if(c.still<.6)tumble(c,dt);if(q.osa&&q.osa.still<.6)tumble(q.osa,dt);q.x=c.o[0];q.z=c.o[2];
        if(q.alive&&c.still>.5){q.rise=(q.rise||0)+dt;if(q.rise>.9){q.y=ground(q.x,q.z,c.from);q.limp=null;q.rise=0;q.state='chase';q.wake=8;q.yaw=atan2(px-q.x,pz-q.z)}}
        else if(!q.alive&&c.still>.5)q.gone=(q.gone||0)+dt;
        continue;
      }
      if(!q.alive)continue;
      q.t-=dt;
      const dx=px-q.x,dz=pz-q.z,to=atan2(dx,dz),front=abs(wrap(to-q.yaw)),sight=(p.on?44:24)*(1+.25*dark);
      const sees=q.d<sight&&front<1.25&&Maa.clear(q.x,q.z,q.y+1.4,dx/q.d,dz/q.d,(py-q.y)/q.d,min(q.d,40),.05)>=min(q.d,40)-.4||q.d<(fast>2?7:4);
      if(sees&&!g.over){q.seen=2.6;if(q.state==='idle'){q.state='alert';q.t=rand(.12,.55);say(g,'murahdus',{x:q.x,z:q.z,d:q.d})}}
      else q.seen-=dt;
      if(q.seen>0){q.tx=px;q.tz=pz;q.wake=8}
      let want=0,head=q.yaw;
      if(q.state==='idle'){
        if(q.t<0){q.t=rand(2,7);const a=rand(0,TAU),r=rand(0,7);q.tx=q.hx+cos(a)*r;q.tz=q.hz+sin(a)*r}
        const e=hypot(q.tx-q.x,q.tz-q.z);if(e>1.2&&q.q>.35){want=.45;head=atan2(q.tx-q.x,q.tz-q.z)}
      }else if(q.state==='alert'){head=atan2(q.tx-q.x,q.tz-q.z);if(q.t<0){q.state='chase';q.wake=9}}
      else if(q.state==='hit'){
        q.x+=q.push[0]*dt;q.z+=q.push[1]*dt;q.push[0]*=1-5*dt;q.push[1]*=1-5*dt;if(q.t<0)q.state='chase';
      }else if(q.state==='chase'){
        chasing+=q.d<60;q.wake-=dt;const e=hypot(q.tx-q.x,q.tz-q.z);head=atan2(q.tx-q.x,q.tz-q.z);
        want=q.pace*(1+.30*dark)*(e<1.0?0:1)*(q.run?smooth((q.d<60?1:.6)):1);
        if(e<1.2&&q.seen<=0){q.state='idle';q.hx=q.x;q.hz=q.z;q.t=2}
        if(q.wake<=0){q.state='idle';q.hx=q.x;q.hz=q.z}
        if(!p.fall&&!g.over&&q.d<1.55&&abs(q.y-py)<1.3&&front<1&&!seinaValissa(q,px,pz,q.y+.8)){q.state='attack';q.t=q.T=q.run?.68:.86;q.lunge=0;q.bit=false}
      }else if(q.state==='attack'){
        const l=q.lunge=sat(1-q.t/q.T);if(l<.5){head=to;want=q.d>1.15?.8:0}else if(l<.60){const k=3.4*dt;if(q.d>.75){q.x+=sin(q.yaw)*k;q.z+=cos(q.yaw)*k}}
        if(l>.56&&!q.bit){q.bit=true;if(q.d<1.32&&front<.9&&!p.fall&&(!p.on||fast<7)&&!seinaValissa(q,px,pz,q.y+.8)){hurt(g,p.on?.08:.14,.5,false,[dx/(q.d||1),dz/(q.d||1)]);if(p.on){b.v*=.6;b.wobble=min(.7,b.wobble+.2)}else{p.vx-=dx/q.d*-2.4;p.vz-=dz/q.d*-2.4}}}
        if(q.t<0){q.lunge=0;q.state='chase'}
      }
      q.lean=follow(q.lean,0,3,dt);
      const turn=wrap(head-q.yaw);q.yaw+=clamp(turn,-1,1)*(q.run?6:3)*dt*(q.state==='hit'?0:1);
      q.v=follow(q.v,want,q.run?4:3,dt);
      // Laahustava askel: vauhti sykkii jalan mukaan.
      const pulse=q.run?1:.72+.5*max(0,sin(q.walk*5.2));
      let x=q.x+sin(q.yaw)*q.v*pulse*dt,z=q.z+cos(q.yaw)*q.v*pulse*dt;q.walk+=q.v*dt;
      // Lauma ei kulje toistensa läpi.
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=cells.get((floor(q.x)+i)*8192+floor(q.z)+j);if(l)for(const o of l)if(o!==q&&!o.limp&&o.alive){const ex=x-o.x,ez=z-o.z,e=hypot(ex,ez);if(e<.62&&e>1e-4){x+=ex/e*(.62-e)*.5;z+=ez/e*(.62-e)*.5}}}
      for(const o of around(x,z)){if(q.y>o.y+o.h)continue;const [d,nx,nz]=gap(o,x,z);if(d<.32){x+=nx*(.32-d);z+=nz*(.32-d);if(q.state==='chase'){x+=nz*q.v*.6*dt*(q.q>.5?1:-1);z-=nx*q.v*.6*dt*(q.q>.5?1:-1)}}}
      const wetY=water(x,z);if(wetY>-90&&wetY-ground(x,z,q.y+1)>1.0){q.v*=.5;x=q.x;z=q.z}
      q.x=x;q.z=z;const y=ground(x,z,q.y+1);q.y=y>q.y?y:max(y,q.y-6*dt);
      if(q.d<1.7&&seinaValissa(q,px,pz))continue;
      if(q.d<1.7&&q.state!=='idle')hands++;
      // Pyörä päin zombia.
      if(p.on&&!p.fall&&q.d<1.25&&b.y<q.y+1.7){
        const u=sin(b.yaw),v=cos(b.yaw),f=(q.x-b.x)*u+(q.z-b.z)*v,r=(q.x-b.x)*v-(q.z-b.z)*u;
        if(abs(r)<.62&&f>-.6&&f<1.25){
          if(abs(b.v)>6.5){
            const s=sign(r)||1,k=min(limits.road,abs(b.v));knock(g,q,[u*k*.78+v*s*k*.26,2.2+k*.17,v*k*.78-u*s*k*.26],k>11?9:1,'pyora',{speed:k,good:k>11,at:[lerp(b.x,q.x,.7),q.y+.9*q.k,lerp(b.z,q.z,.7)]});
            b.v*=.93;b.wobble+=.17+.10*sat((22-k)/14)+(b.air?.0:.05);b.lean+=rand(-.07,.07);b.bobV-=.5;
            if(b.wobble>1){crash(g,'Lauma kaatoi');return}
          }else{const e=.62-abs(r);q.x+=v*(sign(r)||1)*e*.5;q.z-=u*(sign(r)||1)*e*.5;b.v*=1-1.5*dt}
        }
      }else if(!p.on&&!p.fall&&q.d<.55){const e=.55-q.d;p.x-=(q.x-px)/(q.d||1)*e*.6;p.z-=(q.z-pz)/(q.d||1)*e*.6}
    }
    g.hands=hands;g.chasing=chasing;
    if(p.on&&hands>=3&&fast<4&&!p.fall)b.v*=1-1.2*dt;
    // Kaatuneet katoavat, kun niitä ei enää näe. Vapaassa ajossa ne palaavat.
    if((g.sweep=(g.sweep||0)-dt)<0){
      g.sweep=2;
      for(const q of g.zombies)if(!q.alive&&(q.gone>45||hypot(q.x-px,q.z-pz)>190)){if(g.mode==='vapaa'&&hypot(q.hx-px,q.hz-pz)>190)Object.assign(q,zombie(q.hx,q.hz,q.run));else q.dead=true}
      g.zombies=g.zombies.filter(q=>!q.dead);
    }
  }
  // Lauma saapuu näkymättömistä: talojen takaa ja pimeästä.
  function summon(g,n,run){
    const p=g.boy;
    for(let i=0;i<n;i++)for(let k=0;k<12;k++){
      const a=rand(0,TAU),d=rand(34,58),x=p.x+cos(a)*d,z=p.z+sin(a)*d;
      const open=Maa.clear(p.x,p.z,p.y+1.5,cos(a),sin(a),0,d,.1)>=d-.5&&abs(wrap(atan2(cos(a),sin(a))-p.look))<1;
      if(open&&k<9||around(x,z).some(o=>gap(o,x,z)[0]<.5)||water(x,z)>-90)continue;
      const q=zombie(x,z,random()<run);q.state='chase';q.wake=25;q.tx=p.x;q.tz=p.z;q.yaw=atan2(p.x-x,p.z-z);g.zombies.push(q);break;
    }
  }

  /* ---- Mailan asento Lautturin moottorista sellaisenaan ---- */
  const TAU2=TAU,sCurve=smooth,styles={spin:{start:.15,release:.20,contact:.68,cycle:1.2}};void TAU2;
  function whip(t,from,hit,back,pow,over,coast,push=0){
   const s=clamp((t-from)/(hit-from),0,1),u=clamp((t-hit)/coast,0,1);
   return back*(s**pow-1)+over*(1-(1-u)**max(1.2,(pow*back/(hit-from)+push)*coast/over))
  }
  /* Yhden käden iskut. angle ja tilt ovat mailan suunta, arm ja rise käsivarren suunta
     olkapäästä, own iskuasennon osuus valmiusasennosta. Käsi johtaa, maila tulee perässä. */
  function pose(p,k=p.cast/p.wind){
   const sign=p.move==='right'?-1:1,t=k*p.wind;
   if(p.move==='spin'){
     const {start,release,contact,cycle}=styles.spin,dir=p.spinDir||1,coast=.27;
     const prep=sCurve(t/start),u=clamp((t-start)/(contact-start),0,1),coil=.5,drive=.4;
     // Vartalo kiertyy ensin vastasuuntaan ja pyörähtää sitten kerran ympäri.
     const span=TAU+coil,turn=dir*(span*(u*u*(3-2*u)+drive*u*u*(u-1))-coil*prep);
     // Maila pysyy olkapäätä vasten, kunnes käsi heittää sen kehon vauhdilla sivulta eteen.
     const free=clamp((t-release)/(contact-release),0,1),out=sCurve(free*1.12);
     const after=clamp((t-contact)/coast,0,1),rest=sCurve((t-contact-coast)/(cycle-contact-coast)),own=prep*(1-rest);
     const bat=whip(t,release,contact,2.35,2,1.95,coast,span*drive/(contact-start));
     const arm=whip(t,release,contact,1.45,1.45,1.35,coast),blow=exp(-(((t-contact)/.055)**2));
     const hop=sin(PI*clamp((u-.12)/.74,0,1));
     return {turn,angle:lerp(.82,dir*bat,own),own,arm:dir*arm,rise:-.12*out+.42*sCurve(after),tuck:1-out,
       bat:[dir*bat,lerp(-1.16,-.03,out)-.42*sCurve(after)],tilt:lerp(-.14,-1.16,own*(1-out)),lift:0,
       twist:own*dir*(-.62+.5*free*free+.8*(1-(1-after)**2.6)),hop:.1*hop,
       dip:own*(.1*(1-u)+.09*out),pitch:own*(.06+.2*out-.1*after),lean:own*dir*(.1*sin(PI*u)-.16*out*(1-after)),
       fwd:own*(.24*out-.05*(1-u)),step:own*out,lead:dir,blow,trail:[release+.05,contact+coast]}
   }
   if(p.move==='up'||p.move==='down'){
     const up=p.move==='up',hit=p.wind,from=.4*hit,end=p.delay||hit*2.7,coast=min(.78*hit,.55*(end-hit));
     const prep=sCurve(t/from),rest=sCurve((t-hit-coast)/(end-hit-coast)),own=prep*(1-rest);
     const back=up?2.5:2.45,over=up?2.45:2.1;
     const sweep=whip(t,from,hit,back,2.1,over,coast),arm=whip(t,from,hit,up?1.4:1.15,1.5,up?1.4:1.15,coast);
     const q=(sweep+back)/(back+over),s=clamp((t-from)/(hit-from),0,1),after=clamp((t-hit)/coast,0,1);
     const body=-1+s**1.3+.85*(1-(1-after)**2.4),blow=exp(-(((t-hit)/(.27*hit))**2)),dir=up?-1:1;
     // Nousu lähtee takaa läheltä maata ja päättyy ylös. Lasku tulee pään takaa alas.
     const high=up?sCurve((q-.18)/.82):1-sCurve(q*1.12);
     const tilt=up?.4-1.3*high:.42-1.55*high,rise=up?-.72+1.5*high:-.66+1.6*high;
     const angle=lerp(.82,dir*sweep,own);
     return {turn:0,angle,own,arm:dir*arm,rise,tuck:0,bat:[dir*sweep,tilt],tilt:lerp(-.14,tilt,own),
       lift:own*.4*sin(rise),twist:own*dir*(up?.85:.7)*body,hop:up?own*.07*sin(PI*after):0,
       dip:own*(up?.12*(1-s)-.03:.13*(s-.4*(1-s))),pitch:own*(up?.24*(1-s)-.24*after:-.24*(1-s)+.46*s*s+.04*after),
       lean:own*dir*.13*body,fwd:own*(up?.13*s-.05*(1-s):.08*s-.08*(1-s)),step:own,lead:dir,blow,
       trail:[from,hit+coast]}
   }
   const load=sCurve(k/.63),sweep=sCurve((k-.63)/.74),rest=sCurve((k-1.37)/1.53);
   const off=sign*(p.wide?1.83:1.48);
   const angle=lerp(lerp(.82,off,load)-2*off*sweep,.82,rest);
   // Talteen jäävä sivukaaren kulma määrää edelleen moottorin pyyhkäisyn.
   const extend=load*(1-rest);
   const rock=sign*(load-2*sweep)*(1-rest);
   return {turn:0,angle,tilt:-.12-.25*rock,lift:.10*rock,twist:(angle-.82)*.39,
     extend:.83*extend,dip:.045*extend,lean:-.13*rock}
  }
  // Lautturissa vasen on +x, täällä oikea. Kääntö tehdään piirrossa.
  function batPose(p,t=p.strike?.t){
    const s=p.strike;if(!s)return null;
    const w=s.w,move={oikea:'left',vasen:'right',nousu:'up',lasku:'down',pyorre:'spin'}[s.key],a=beat(w,t);
    return {...pose({move,cast:a,wind:w.wind,delay:w.cycle,spinDir:s.side},a/w.wind),move};
  }
  // Käden ja mailan paikka hahmon omassa kehyksessä. Sama tieto piirtää mailan ja laskee osuman.
  const tall=Hahmot.eka.koko,batLong=.83*1.06*tall;
  function batHold(p,t=p.strike.t){
    const s=p.strike,w=s.w,B=batPose(p,t),side=B.move==='left'||B.move==='right';let hand,dir,own=B.own;
    if(side){
      const phi=B.angle*.80,e=B.extend||0,tw=B.twist*1.7,x=sin(phi)*(.15+.26*e),z=.18+(.12+.25*e)*cos(phi),cs=cos(tw*.5),sn=sin(tw*.5);
      own=smooth(t/.05)*(1-smooth((t-w.len+.12)/.12));
      hand=[x*cs+z*sn+.03,.90-.10*e*cos(phi)+B.lift*.8,z*cs-x*sn];dir=[sin(B.angle)*cos(B.tilt),-sin(B.tilt),cos(B.angle)*cos(B.tilt)];
    }else{
      const ce=cos(B.lean),se=sin(B.lean),a=.1+B.pitch,x=-.225*ce-.35*se,y=.35*ce-.225*se,h=y*sin(a),n=cos(B.twist),m=sin(B.twist),spin=B.move==='spin'?s.side:0;
      const sh=[x*n-h*m,.60-B.dip+B.hop+y*cos(a),x*m+h*n+B.fwd],d=[-sin(B.arm)*cos(B.rise),sin(B.rise),cos(B.arm)*cos(B.rise)],near=[spin*.13-.03+.1*m,.83-B.dip+B.hop,.2+B.fwd];
      hand=sh.map((v,i)=>lerp(v+.43*d[i],near[i],B.tuck));hand[0]*=-1;
      const [ba,bt]=B.bat;dir=[sin(ba)*cos(bt),-sin(bt),cos(ba)*cos(bt)];
    }
    return {B,side,own,hand,dir};
  }
  function batLine(p,t){
    const h=batHold(p,t),a=p.yaw+(h.B.turn||0),s=sin(a),c=cos(a),w=v=>[v[0]*c+v[2]*s,v[1],v[2]*c-v[0]*s],o=w(h.hand),d=w(h.dir),k=kortti(p).koko;
    return {o:[p.x+o[0]*k,p.y+o[1]*k,p.z+o[2]*k],d};
  }

  /* ---- Liike avainasennoista: miekat, potkut ja nyrkit. Iskun rata on kortissa (liike):
     [aika, {kanava: arvo}]. Kanava, jota avaimessa ei ole, kulkee tasaisesti seuraavaan.
     y hyppy, z eteen, turn koko kehon kierto, h lantio, hr sen kierto, c rinta, n pää,
     R ja L kädet olkapäästä rinnan suunnissa, b ja l terien suunnat samoin, F ja G nilkat,
     K ja M polvien suunnat, E ja D kyynärpäiden suunnat rinnan suunnissa, q jalkaterät.
     Käyrä ei heitä yli: sama arvo kahdessa avaimessa on pito. ---- */
  const perusasento={y:[0],z:[0],turn:[0],h:[0,.66,0],hr:[0,.05,0],c:[0,.06,0],n:[0,-.08,0],R:[.10,-.30,.14],L:[-.10,-.30,.14],b:[0,.3,1],l:[0,.3,1],F:[.13,.098,-.16],G:[-.13,.098,.18],K:[.25,.1,1],M:[-.25,.1,1],E:[.6,-1,-.5],D:[-.6,-1,-.5],q:[0,0,.2,.2]};
  const pari={R:'L',L:'R',b:'l',l:'b',F:'G',G:'F',K:'M',M:'K',E:'D',D:'E'},suunnat=new Set(['b','l','K','M','E','D']);
  function peili(liike){
    return liike.map(([t,o])=>{
      const u={};for(const k in o){const v=[].concat(o[k]);if(pari[k])u[pari[k]]=[-v[0],v[1],v[2]];else if(k==='h')u[k]=[-v[0],v[1],v[2]];else if(k==='q')u[k]=[v[1],v[0],v[3],v[2]];else if(k==='hr'||k==='c'||k==='n')u[k]=[-v[0],v[1],-v[2]];else u[k]=k==='turn'?-v[0]:o[k]}
      return [t,u];
    });
  }
  function radat(liike){
    const r={};
    for(const k in perusasento){
      const at=liike.filter(q=>q[1][k]!==undefined),T=at.map(q=>q[0]),V=at.map(q=>[].concat(q[1][k]));if(!at.length)continue;
      const m=V[0].map((_,i)=>{
        const d=T.slice(1).map((t,j)=>(V[j+1][i]-V[j][i])/(t-T[j]));
        return T.map((_,j)=>j===0||j===T.length-1||d[j-1]*d[j]<=0?0:(()=>{const a=T[j]-T[j-1],b=T[j+1]-T[j],u=2*b+a,v=b+2*a;return (u+v)/(u/d[j-1]+v/d[j])})());
      });
      r[k]={T,V,m};
    }
    return r;
  }
  function kohta(r,t){
    const {T,V,m}=r,n=T.length;if(t<=T[0]||n===1)return V[0].slice();if(t>=T[n-1])return V[n-1].slice();
    let j=1;while(T[j]<t)j++;const h=T[j]-T[j-1],s=(t-T[j-1])/h,s2=s*s,s3=s2*s;
    return V[j].map((v,i)=>(2*s3-3*s2+1)*V[j-1][i]+(s3-2*s2+s)*h*m[i][j-1]+(3*s2-2*s3)*v+(s3-s2)*h*m[i][j]);
  }
  // Sama kierto kuin piirrossa: suunta, kallistus eteen, kallistus oikealle.
  function kierra(b,[yaw,pitch,roll]){
    pitch=-pitch;roll=-roll;const v=(x,y,z)=>[0,1,2].map(i=>x*b.x[i]+y*b.y[i]+z*b.z[i]),x=v(cos(yaw),0,-sin(yaw)),z0=v(sin(yaw),0,cos(yaw)),A=(a,m,c,n)=>a.map((q,i)=>q*m+c[i]*n);
    const y=A(b.y,cos(pitch),z0,-sin(pitch)),z=A(b.y,sin(pitch),z0,cos(pitch));return {x:A(x,cos(roll),y,sin(roll)),y:A(x,-sin(roll),y,cos(roll)),z};
  }
  const vie=(b,v)=>[0,1,2].map(i=>v[0]*b.x[i]+v[1]*b.y[i]+v[2]*b.z[i]),lyhenna=(v,m)=>{const n=hypot(...v);return n>m?v.map(x=>x*m/n):v};
  // Koko keho hahmon omassa kehyksessä. Käsi ja jalka eivät yllä luitaan pidemmälle, joten piirretty ja laskettu ovat samassa paikassa.
  function asento(p,t,w=p.strike.w,side=p.strike?.side??1){
    const r=side<0?w.radatP||(w.radatP=radat(peili(w.liike))):w.radat||(w.radat=radat(w.peili?peili(w.liike):w.liike)),o={},m=kortti(p).mitat;
    for(const k in perusasento){o[k]=r[k]?kohta(r[k],t):perusasento[k].slice();if(suunnat.has(k)&&k!=='K'&&k!=='M')o[k]=unit3(o[k])}
    const y=o.y[0],z=o.z[0];o.turn=o.turn[0];o.h[1]+=y;o.h[2]+=z;o.F[1]+=y;o.G[1]+=y;o.F[2]+=z;o.G[2]+=z;
    const H=kierra({x:[1,0,0],y:[0,1,0],z:[0,0,1]},o.hr),C=kierra(H,o.c),mid=vie(H,[0,.13,0]).map((v,i)=>v+o.h[i]),arm=(m.upper+m.fore)*.985,leg=(m.thigh+m.shin)*.99;
    o.olat=[1,-1].map(s=>vie(C,[s*.152,.168,-.004]).map((v,i)=>v+mid[i]));o.lonkat=[1,-1].map(s=>vie(H,[s*m.hip,-.045,0]).map((v,i)=>v+o.h[i]));
    for(const [k,i] of [['R',0],['L',1]])o[k]=vie(C,lyhenna(o[k],arm)).map((v,j)=>v+o.olat[i][j]);
    for(const [k,i] of [['F',0],['G',1]])o[k]=lyhenna(o[k].map((v,j)=>v-o.lonkat[i][j]),leg).map((v,j)=>v+o.lonkat[i][j]);
    for(const k of ['b','l','E','D'])o[k]=vie(C,o[k]);
    return o;
  }
  // Osuvat viivat maailmassa: maila, terät, nyrkit ja jalat. Sama tieto osumaan, viuhkaan ja verivanaan.
  const teraLong=.70;
  function viivat(p,t=p.strike.t){
    const w=p.strike.w,k=kortti(p).koko;
    if(!w.liike)return [{...batLine(p,t),long:batLong*(k/tall),laji:'maila',auki:true,alku:.30}];
    const o=asento(p,t),a=p.yaw+o.turn,s=sin(a),c=cos(a),dir=v=>[v[0]*c+v[2]*s,v[1],v[2]*c-v[0]*s],pos=v=>{const u=dir(v);return [p.x+u[0]*k,p.y+u[1]*k,p.z+u[2]*k]};
    return Object.entries(w.osat).map(([n,[on,off]])=>{
      if(p.strike.side<0)n=pari[n];if(w.peili)n=pari[n];
      const auki=t>=on&&t<=off,i='LG'.includes(n)?1:0;
      if(w.laji==='tera')return {o:pos(o[n]),d:dir(n==='R'?o.b:o.l),long:teraLong*k,laji:'tera',auki,alku:.20,on,off};
      const kick=n==='F'||n==='G',root=kick?o.lonkat[i]:o.olat[i],d=unit3(o[n].map((v,j)=>v-root[j])),back=kick?.24:.16;
      return {o:pos(o[n].map((v,j)=>v-d[j]*back)),d:dir(d),long:(back+(kick?.09:.06))*k,laji:kick?'potku':'nyrkki',auki,alku:.25,on,off};
    });
  }

  /* ---- Askel ---- */
  function advance(g,dt,c){
    const p=g.boy,b=g.bike;g.time+=dt;
    if(!g.over&&!Maa.koe)g.hour=g.mode==='pako'?min(1,g.hour+dt/day):1-abs((g.time/420+(g.time0||0))%2-1);
    if(g.over)g.over.t+=dt;
    p.pain=max(0,p.pain-dt*1.7);if(p.vaihto>0)p.vaihto=max(0,p.vaihto-dt);latausStep(g,dt);p.safe+=dt;
    if(p.safe>6&&p.hp<1&&!g.over)p.hp=min(1,p.hp+dt*kortti(p).voimat.toipuminen);
    if(p.fall){
      tumble(p.fall,dt);const o=p.fall.o;p.x=o[0];p.z=o[2];p.y=max(ground(o[0],o[2],p.fall.from),o[1]-.5);
      if(p.fall.still>.35&&p.hp>0&&!g.over||p.fall.t>6&&p.hp>0&&!g.over){const q=p.fall;p.up={t:0,from:q.now.map(n=>n.slice())};p.fall=null;p.y=ground(p.x,p.z,q.from);p.vx=p.vz=0;p.v=0;const h=q.now[0],m=q.now[4];p.yaw=p.look=atan2(h[0]-m[0],h[2]-m[2]);if(b.down){p.look=atan2(b.x-p.x,b.z-p.z)}}
    }else if(p.on&&!g.over)rideStep(g,dt,c);
    else if(p.up){p.up.t+=dt;if(p.up.t>.75)p.up=null}
    else if(p.mount){
      p.mount-=dt;
      const d=b.down;
      if(d){
        const f=smooth((1-p.mount/p.mount0-.18)/.68),up=frame(d.face,0,0),m=d.q0.reduce((n,q,i)=>n+q*up[i],0)<0?-1:1;
        d.q=d.q0.map((q,i)=>lerp(q,up[i]*m,f));const n=hypot(...d.q);d.q=d.q.map(q=>q/n);d.rise=f;
        b.x=lerp(d.from[0],d.at[0],f);b.z=lerp(d.from[1],d.at[1],f);b.y=ground(b.x,b.z,b.y+1);const v=spun(d.q,[0,0,1]);b.yaw=atan2(v[0],v[2]);
      }
      const k=1-exp(-9*dt),s=(p.x-b.x)*cos(b.yaw)-(p.z-b.z)*sin(b.yaw)>0?1:-1;p.x=lerp(p.x,b.x+cos(b.yaw)*s*.45,k);p.z=lerp(p.z,b.z-sin(b.yaw)*s*.45,k);p.y=ground(p.x,p.z,p.y+1);p.yaw+=wrap(b.yaw-p.yaw)*k;p.v=0;
      if(p.mount<=0){
        p.mount=0;p.on=true;if(b.down){b.yaw=b.down.face;b.down=null}b.roll=b.lean=b.bend=b.drift=b.spin=b.lock=0;b.v=0;b.vy=0;b.set=b.push=0;b.wobble=0;b.air=null;b.pitch=0;b.y=ground(b.x,b.z,b.y+1);p.strike=null;
      }
    }else if(!g.over)walkStep(g,dt,c);
    b.sail=b.wing?min(1,b.sail+dt/.42):max(0,b.sail-dt/.55);
    slideBike(g,dt);strikeStep(g,dt);
    if(!p.on&&!b.down){b.gas=follow(b.gas,0,5,dt);b.rpm=follow(b.rpm,g.time-(p.left||0)<1?.12:0,3,dt);b.bobV+=(-150*b.bob-13*b.bobV)*dt;b.bob+=b.bobV*dt;b.wheelie=follow(b.wheelie,0,6,dt)}
    if(b.down){b.rpm=follow(b.rpm,0,2,dt)}
    if(Maa.iso){
      // Yksi pieni ryhmä ensimmäisen kylän laidalla. Pitkä ajomatka pysyy tyhjänä.
      const v=Maa.iso.verkko,k=v.paikat.find(a=>a.laji==='kyla');
      if(k){
        const d=hypot(k.x-p.x,k.z-p.z);
        if(d<146&&!g.kylassa){
          g.kylassa=true;seed=9917;
          for(const e of [-1,1])g.zombies.push(zombie(k.x+e*k.dz*5,k.z-e*k.dx*5,false));
        }
        if(g.kylassa&&d>190){g.kylassa=false;g.zombies.length=0}
      }
    }
    zombies(g,dt);
    // Sillan takana on tallennuspiste.
    if(g.phase==='silta'&&!g.over&&!p.fall){const q=Maa.lineY(Maa.main,checkpoint),d=(p.x-q.x)*q.dx+(p.z-q.z)*q.dz;if(d>0&&d<60&&hypot(p.x-q.x,p.z-q.z)<62){g.phase='sola';g.saved=true;say(g,'silta')}}
    if(g.mode==='pako'){
      const q=Maa.goal,d=(p.x-q.x)*sin(q.a)+(p.z-q.z)*cos(q.a);
      if(d>0&&hypot(p.x-q.x,p.z-q.z)<16&&!g.over){g.over={why:'sola',t:0};say(g,'voitto')}
    }
    for(const o of Maa.posts)if(o.t>=0&&o.game===g){o.t+=dt;if(o.t<3){o.v[1]-=G*dt;for(let k=0;k<3;k++)o.o[k]+=o.v[k]*dt;const y=ground(o.o[0],o.o[2])+.07;if(o.o[1]<y){o.o[1]=y;o.v=[o.v[0]*.6,abs(o.v[1])*.35,o.v[2]*.6];o.w=o.w.map(w=>w*.5)}o.q=compose(rotation(o.w[0]*dt,o.w[1]*dt,o.w[2]*dt),o.q||rotation(0,o.a,0))}}
  }
  const target=g=>g.mode!=='pako'?null:g.phase==='silta'?{x:Maa.bridge.x,z:Maa.bridge.z,name:'Silta'}:{x:Maa.goal.x,z:Maa.goal.z,name:'Sola'};
  const reset=()=>{for(const o of Maa.posts){o.t=-1;o.q=null;o.game=null}};
  // Ajan vaihto kesken pelin. Paikka, vauhti ja lauma säilyvät.
  function aikaan(g,nimi){Maa.vaihda(nimi);g.aika=Maa.aika}
  return {hahmot:Hahmot,aikaan,step,day,dusk,G,fresh,advance,strike,strikes,act,action,glide,canGlide,target,reset,size,frame,rotation,compose,spun,limp,crash,hurt,flight,noise,checkpoint,limits,batPose,batHold,batLine,batLong,vaihdaAse,lataa,laukaise,peruLataus,latausRaja,asento,viivat,teraLong,sarjaOf};
})();
