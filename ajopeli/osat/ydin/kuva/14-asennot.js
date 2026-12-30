  /* ---- Asennot. Kaikki paikat hahmon omassa kehyksessä: x oikealle, y ylös, z eteen. ----
     h lantio, hr sen kierto, c rinta, n pään lisäkierto, R ja L kädet, E ja D kyynärpäiden suunta,
     F ja G oikea ja vasen nilkka, K ja M polvien suunta, w otteet (oikea käsi, vasen käsi, oikea jalka, vasen jalka), o avoimet kämmenet, katse ja venytys,
     q jalkaterät: kärki ylös ja ulos. Kierrot: [käännös oikealle, kallistus eteen, kallistus oikealle]. */
  const keysOf=['h','hr','c','n','R','L','E','D','F','G','K','M','w','o','q'];
  const bodyTurn=(b,r)=>turn(b,r[0],-r[1],-r[2]);
  // Luiden mitat, koko ja vaatteet tulevat kuskin kortista piirron ajaksi (boy).
  let upper,fore,thigh,shin,hip,K1=1,parts=null;
  const limbs=m=>{({upper,fore,thigh,shin,hip}=m)};
  // Kahden luun raaja. Palauttaa nivelen ja ulottuvan pään.
  function limb(a,t,l1,l2,pole){
    const d=sub(t,a),n=hypot(...d)||1e-5,r=clamp(n,abs(l1-l2)+.03,(l1+l2)*.996),u=mul(d,1/n);
    const k=(l1*l1-l2*l2+r*r)/(2*r),h=sqrt(max(0,l1*l1-k*k));
    let q=sub(pole,mul(u,dot(pole,u)));
    if(hypot(...q)<1e-3)q=cross(u,abs(u[1])<.8?Y:X);
    q=unit(q);
    return {mid:add(a,add(mul(u,k),mul(q,h))),tip:add(a,mul(u,r)),pole:q};
  }
  function blendBasis(a,b,t){
    if(t<=0)return a;if(t>=1)return b;
    const y=unit(mix(a.y,b.y,t)),z0=mix(a.z,b.z,t),z=unit(sub(z0,mul(y,dot(z0,y))));
    return basis(mix(a.o,b.o,t),cross(y,z),y,z);
  }
  // grips ja pegs ovat maailman pisteitä, joihin kädet ja jalat tarttuvat painolla w.
  function skeleton(R,o,k,toward,grips,pegs,floorY){
    const P=a=>pt(R,a[0]*k,a[1]*k,a[2]*k);
    const H=bodyTurn(basis(P(o.h),R.x,R.y,R.z),o.hr),C=bodyTurn(shift(H,0,.13*k,0),o.c);
    const f={H,C,arms:[],legs:[],open:[o.o[0],o.o[1]],stretch:o.o[3],k};
    if(toward){
      const d=unit(toward),e=[dot(d,C.x),dot(d,C.y),dot(d,C.z)],yaw=atan2(e[0],e[2]),t=o.o[2]*(1-smooth((abs(yaw)-1.9)/.7));
      f.want=[clamp(yaw,-1.2,1.2)*t+o.n[0],clamp(-Math.asin(clamp(e[1],-1,1)),-.62,.62)*t+o.n[1],o.n[2]];
    }else f.want=o.n;
    for(let i=0;i<2;i++){
      const s=i?-1:1,S=pt(C,s*.152*k,.168*k,-.004*k);
      let t=P(i?o.L:o.R);if(grips&&o.w[i]>.01)t=mix(t,grips[i],min(1,o.w[i]));
      const a=limb(S,t,upper*k,fore*k,vec(R,...(i?o.D:o.E)));
      f.arms.push({a:S,b:a.mid,c:a.tip,pole:a.pole});
      const J=pt(H,s*hip*k,-.045*k,0);let u=P(i?o.G:o.F);
      const w=pegs?sat(o.w[2+i]):0;if(w)u=mix(u,pegs[i],w);
      if(floorY)u=[u[0],u[1]+(1-w)*floorY(u[0],u[2]),u[2]];
      const g=limb(J,u,thigh*k,shin*k,vec(R,...(i?o.M:o.K)));
      f.legs.push({a:J,b:g.mid,c:g.tip,pole:g.pole,foot:turn(basis(g.tip,R.x,R.y,R.z),s*o.q[2+i],o.q[i],0)});
    }
    return f;
  }
  // Irrallisen kehon nivelistä samat osat.
  function limpFigure(J,k){
    const mid=mul(add(J[4],J[5]),.5),up=unit(sub(J[1],mid)),plane=(o,y,r)=>{const x=unit(sub(r,mul(y,dot(r,y))));return basis(o,x,y,cross(x,y))};
    const H=plane(mid,up,sub(J[4],J[5])),C=plane(sub(J[1],mul(up,.24*k)),up,sub(J[2],J[3])),h=unit(sub(J[0],J[1])),N=plane(sub(J[0],mul(h,.105*k)),h,C.x);
    const f={H,C,N,arms:[],legs:[],open:[1,1],k,stretch:0};
    for(let i=0;i<2;i++){
      const bend=(a,b,c)=>{const m=mul(add(a,c),.5),q=sub(b,m);return hypot(...q)>.02?unit(q):C.z};
      f.arms.push({a:J[2+i],b:J[6+i],c:J[8+i],pole:mul(bend(J[2+i],J[6+i],J[8+i]),-1)});
      const pole=bend(J[4+i],J[10+i],J[12+i]);
      f.legs.push({a:J[4+i],b:J[10+i],c:J[12+i],pole,foot:turn(bone(J[12+i],J[10+i],pole),0,-.35,0)});
    }
    return f;
  }
  const jointsOf=f=>[pt(f.N,0,.105*f.k,0),pt(f.C,0,.235*f.k,0),f.arms[0].a,f.arms[1].a,f.legs[0].a,f.legs[1].a,f.arms[0].b,f.arms[1].b,f.arms[0].c,f.arms[1].c,f.legs[0].b,f.legs[1].b,f.legs[0].c,f.legs[1].c];

  /* ---- Kuski ---- */
  const seat={h:[0,.765,-.215],hr:[0,.28,0],c:[0,.22,0],n:[0,-.12,0],R:[.31,.872,.277],L:[-.31,.872,.277],E:[.9,-.1,-.5],D:[-.9,-.1,-.5],F:[.218,.417,.042],G:[-.218,.417,.042],K:[.35,.4,1],M:[-.35,.4,1],
    w:[1,1,1,1],o:[0,0,1,0],q:[0,0,.12,.12]};
  const copy=p=>{const o={};for(const k of keysOf)o[k]=p[k].slice();return o};
  /* Jokaisella kuskilla on oma asentonsa, pyöränsä ja pölynsä. Ennen kuskin piirtoa valitaan hänen tilansa (vaihda).
     nro valitsee värit, tarkkuus kuinka hieno malli piirretään. */
  const tilat=new WeakMap();
  let me=null,bikeAt=null,nro=0,tarkkuus=0;
  const boyState=()=>({at:null,owed:0,owedSkid:0,puffAt:0,p:null,v:null,gaze:[0,0,0],joints:null,off:null,phase:0,last:0,fallT:0,wheel:0,leaned:0,drive:0,gasAt:0,rise:null,noja:0,kaarre:0,vf:0,suunta:null,edella:0});
  function vaihda(g,n,q){me=tilat.get(g);if(!me)tilat.set(g,me=boyState());bikeAt=me.at;nro=n;tarkkuus=q}
  function ridePose(b,p,time){
    const o=copy(seat),v=abs(b.v),n=clamp(b.lean*1.3,-1.1,1.1),s=sign(n)||1,deep=abs(n)*sat(v/9),fast=smooth((v-17)/18),A=b.air;
    const drive=clamp(me.drive*.06,-1,1),since=b.landed?time-b.landed.time:9,hard=b.landed?sat(b.landed.impact/12):0;
    // Keho lähtee kaarteeseen ennen pyörää: hartiat ja katse edellä, lantio roikkuu sisäpuolelle.
    o.h[0]+=n*(.04+.14*deep);o.h[1]-=.02*deep;o.hr[2]+=n*.20*deep;o.c[2]+=n*(.12+.26*deep)-drive*.06;o.c[0]+=n*.34+drive*.22;o.hr[0]+=n*.10;
    o.n[0]+=n*.42*sat(v/8);o.n[2]-=n*.62;
    // Vauhdissa keho painuu tankin taakse, kaasu ja jarru heittävät painoa.
    o.hr[1]+=.34*fast;o.c[1]+=.26*fast;o.n[1]-=.40*fast;o.h[1]-=.035*fast;o.h[2]-=.05*fast;
    const pull=b.gas-me.gasAt;o.hr[1]-=.26*clamp(pull,-1,1)*(1-fast);o.c[1]+=.10*b.gas*(1-fast);
    o.hr[1]-=.10*b.brake*sat(v/6);o.c[1]-=.16*b.brake*sat(v/6);o.h[2]-=.06*b.brake*sat(v/6);o.n[1]+=.14*b.brake;
    // Epätasaisella seistään tapeilla ja polvet joustavat.
    const rough=(1-(b.tar??1))*smooth((v-5)/6)*(1-deep);
    o.h[1]+=.10*rough+b.bob*1.1;o.h[2]+=.03*rough;o.hr[1]+=.22*rough+b.bob*-.9;o.c[1]-=b.bob*.8;
    if(A){
      const left=max(0,A.total-A.t),spin=abs(A.spin),big=smooth((A.total-.35)/.6),rise=sat(A.t/.18),reach=smooth((.45-left)/.3),tuck=smooth((spin-2)/3)*(1-reach);
      // Lennossa noustaan ylös, jalat ja kädet pitkinä. Voltissa keho käpertyy tankin ympärille.
      o.h[1]+=(.17*big*(1-tuck)-.03*tuck)*rise;o.h[2]-=(.10*big+.05*reach)*rise;o.hr[1]+=(.34*(1-tuck)+.50*tuck)*rise*big;o.c[1]+=(-.10*(1-tuck)+.48*tuck)*rise*big;o.n[1]-=.26*rise*big*(1-tuck);
      o.c[2]-=.18*sin(time*5)*big*(1-tuck);o.K[0]+=.5*big;o.M[0]-=.5*big;o.o[3]=.06*rise*big*(1-tuck);
      if(A.total>1.25&&!tuck&&left>.55){const k=smooth((A.t-.25)/.2)*smooth((left-.55)/.2);o.w[3]=1-k;o.G=mix(o.G,[-.42,.62,-.34],k);o.M=[-1,.2,.3]}
    }else if(since<.7){
      const down=smooth(since/.05)*(1-smooth((since-.14)/.28))*(.35+.65*hard),up=smooth((since-.22)/.16)*(1-smooth((since-.45)/.25))*hard;
      o.h[1]-=.12*down-.09*up;o.hr[1]+=.42*down;o.c[1]+=.34*down-.20*up;o.n[1]-=.20*down;o.o[3]=-.10*down+.05*up;o.K[0]+=.6*down;o.M[0]-=.6*down;
    }
    const w=b.wheelie;if(w>.06){const k=smooth(w/.6);o.h[2]-=.13*k;o.hr[1]-=.50*k;o.c[1]-=.16*k;o.n[1]+=.34*k;o.h[1]+=.02*k}
    // Sisäjalka maahan, kun perä luistaa tai sora pettää.
    const kick=smooth((deep-.32)/.18)*smooth((21-v)/6)*max(sat(abs(b.slide)/2.2),sat(abs(b.drift)/.2-.2))*(A?0:1);
    if(kick>.01){const q=s>0?'F':'G';o[q]=mix(o[q],[s*.46,.30,.34],kick);o[s>0?'K':'M']=mix(o[s>0?'K':'M'],[s*.9,.6,.6],kick);o.w[s>0?2:3]=1-kick;o.q[s>0?0:1]=.35*kick}
    else{const q=s>0?'K':'M';o[q][0]+=s*1.1*smooth((deep-.28)/.24)}
    if(b.wobble>.12&&!A){const k=smooth((b.wobble-.12)/.6),q=time*13;o.c[2]+=.55*k*sin(q);o.hr[2]+=.25*k*sin(q+.8);o.c[0]+=.30*k*cos(q);o.n[2]-=.4*k*sin(q);const l=smooth((k-.45)/.3);o.w[3]*=1-l;o.G=mix(o.G,[-.50,.40+.12*sin(q),.05],l)}
    // Paikallaan vasen jalka tukee maahan ja katse kiertää.
    const rest=(1-smooth((v-.5)/2.2))*(A?0:1);
    if(rest>.01){o.G=mix(o.G,[-.30,.095,.02],rest);o.w[3]*=1-rest;o.M=mix(o.M,[-.5,.2,1],rest);o.hr[1]-=.16*rest;o.c[1]-=.08*rest;o.h[0]-=.02*rest;o.n[0]+=.45*sin(time*.55)*rest*smooth(sin(time*.23)*2);o.c[1]+=.02*sin(time*1.7)*rest}
    if(p.pain>0){const k=p.pain**2;o.c[2]+=.4*k*sin(time*21);o.c[1]+=.25*k;o.n[1]+=.3*k}
    return o;
  }
  // Kaksi kolmannesta pose to posea, kolmannes tasaista heiluria: ääriasento viipyy, mutta liike ei seiso. x on askelkierto, tulos -1 takana … 1 edessä.
  function snap(x){
    x-=floor(x);const t=x%.5*2,h=(t>.60?t-.60:t+.40)/.76,m=1+.10*cos(h*PI*1.5);
    return lerp((x<.5?1:-1)*(t<.36?-m:t>.60?m:lerp(-1,1.1,smooth((t-.36)/.24))),-cos(x*TAU),.36);
  }
  // Juoksun ja kävelyn heilahdus maasta irti: [osuus, eteen, ylös, kärki]. Kantapää nousee taakse, polvi vie jalan eteen ja jalkaterä laskeutuu lähelle lantiota.
  const heilahdus={juoksu:[[0,-1,1,-.70],[.20,-.93,2.05,-1.45],[.44,-.10,2.35,-1.05],[.68,.62,1.55,-.20],[.86,.66,.55,.22],[1,.50,0,.16]],kavely:[[0,-1,1,-.60],[.28,-.52,1.25,-.75],[.58,.22,.62,-.10],[.84,.80,.55,.26],[1,.74,0,.26]]};
  const liuku=(rows,t)=>{
    let j=1;while(j<rows.length-1&&rows[j][0]<t)j++;
    const A=rows[j-1],B=rows[j],Q=rows[j-2]||A,P=rows[j+1]||B,h=B[0]-A[0],s=sat((t-A[0])/h),s2=s*s,s3=s2*s;
    return [1,2,3].map(i=>{const m0=Q===A?(B[i]-A[i])/h:(B[i]-Q[i])/(B[0]-Q[0]),m1=P===B?(B[i]-A[i])/h:(P[i]-A[i])/(P[0]-A[0]);return (2*s3-3*s2+1)*A[i]+(s3-2*s2+s)*h*m0+(3*s2-2*s3)*B[i]+(s3-s2)*h*m1});
  };
  // Jalka: maassa se kulkee lantion alta taakse ja kantapää nousee ponnistukseen, ilmassa heilahdus vie sen eteen.
  function askellus(u,o){
    u-=floor(u);const {duty,matka,kanta,run}=o,back=matka*lerp(.575,.665,run),front=matka-back;
    if(u<duty){const t=u/duty,e=kanta*smooth((t-.42)/.62);return [lerp(front,-back,t),e,t<.16?lerp(lerp(.26,.16,run),0,t/.16):-e/lerp(.20,.215,run)]}
    const t=(u-duty)/(1-duty),A=liuku(heilahdus.kavely,t),B=liuku(heilahdus.juoksu,t),q=mix(A,B,run);
    return [q[0]*back,q[1]*kanta,q[2]];
  }
  // Käsi olkapäästä kulmina: th olkavarsi eteen, fl kyynärpään koukku, ab ulos, si sisään. Kyynärpää pysyy kyljen lähellä, eikä rinnan kierto vie sitä siiveksi.
  function kasi(C,s,th,fl,ab,si){
    const u=[s*sin(ab),-cos(th)*cos(ab),sin(th)*cos(ab)],d=unit([-s*si,-cos(th+fl),sin(th+fl)]),e=mul(u,upper),h=add(e,mul(d,fore)),m=sub(e,mul(h,.5));
    return [pt(C,s*.152+h[0],.168+h[1],-.004+h[2]),vec(C,...unit(hypot(...m)>.02?m:[s*.2,-.4,-1]))];
  }
  const runko=o=>bodyTurn(shift(bodyTurn(basis(o.h),o.hr),0,.13,0),o.c);
  // Askelluksen luvut.
  const askelma={L:3.30,duty:.265,lantio:.655,kanta:.150,pompahdus:.026,noja:.20};
  // Kaatumisen jälkeen: juoksu pyörälle ja sen nosto pystyyn.
  function footPose(g,p,time,dt){
    const T=askelma,v=p.v,run=smooth((v-2.6)/2.0),go=smooth(v/.7),L=lerp(1.06+.20*min(v,2.6),T.L,run);
    const travelled=p.walk-me.last;me.last=p.walk;if(travelled>0&&travelled<2)me.phase+=travelled/L;
    // Kiihdytys, jarrutus ja kaarre näkyvät kehossa: paino kulkee sinne, mistä voima tulee.
    const vf=p.vx*sin(p.yaw)+p.vz*cos(p.yaw),wy=me.suunta===null?0:wrap(p.yaw-me.suunta)/max(dt,.004),af=(vf-me.vf)/max(dt,.004);me.vf=vf;me.suunta=p.yaw;
    if(dt>0){me.noja=follow(me.noja,clamp(af/16,-1,1),af<0?15:11,dt);me.kaarre=follow(me.kaarre,clamp(wy*v/26,-1,1),11,dt);me.edella=follow(me.edella,clamp(wy/9,-1,1),14,dt)}
    const lahto=max(0,me.noja),jarru=max(0,-me.noja),pysahdys=jarru*(1-run);
    const u=me.phase,a=u*TAU,duty=lerp(.585,T.duty,run),jalka={duty,matka:L*duty/K1*go,kanta:lerp(.085,T.kanta,run)*go,run},breath=sin(time*1.9),calm=1-go,f=askellus(u,jalka),q=askellus(u+.5,jalka);
    // Käsi kulkee vastakkaisen jalan tahdissa: oikea jalka edessä, oikea käsi takana. Pieni etumatka kumoaa jousen viiveen.
    const swing=lerp(-cos(a+.1),snap(u+.095),run),tw=swing*go,keski=a-duty*PI;
    const o={h:[.016*cos(keski)*go,lerp(.690+.018*go,T.lantio,run)-lerp(.012,-T.pompahdus,run)*-cos(2*keski)*go*(run>.5?1:-1)+.004*breath*calm-.075*pysahdys-.03*lahto*(1-run),.02*run+.05*lahto-.07*pysahdys],hr:[-.13*cos(a)*go*lerp(1,.8,run),.02+T.noja*.42*run+.16*lahto-.20*jarru,.045*cos(keski)*go+.20*me.kaarre],
      c:[lerp(.16,.30,run)*-tw+.30*me.edella,.03+T.noja*.58*run+.02*breath*calm+.10*lahto-.08*jarru,-.035*cos(keski)*go+.10*me.kaarre],n:[.8*lerp(.16,.30,run)*tw*.5+.35*me.edella,-.08-.24*run-.14*lahto+.12*jarru,-.16*me.kaarre],
      R:[0,0,0],L:[0,0,0],E:[0,0,0],D:[0,0,0],
      F:[lerp(.105,lerp(.085,.055,run),go),.098+f[1],f[0]+.03*calm],G:[-lerp(.115,lerp(.085,.055,run),go),.098+q[1],q[0]-.05*calm],K:[.12,.1,1],M:[-.12,.1,1],w:[0,0,0,0],o:[0,0,.8,.015*run*cos(2*a)],q:[f[2]*go,q[2]*go,.10+.10*calm,.10+.16*calm]};
    // Pysähdys: etujalka iskee kantapää edellä maahan ja polvet joustavat.
    if(pysahdys>.01){const k=sat(pysahdys*1.5);o.F=mix(o.F,[.11,.112,.33],k);o.G=mix(o.G,[-.12,.105,-.13],k);o.q[0]=lerp(o.q[0],.34,k);o.q[1]=lerp(o.q[1],-.15,k)}
    const C=runko(o),Rk=sat(.5+.5*swing),deg=PI/180,asennot=(s,k)=>{
      // Kävelyssä käsi roikkuu rentona, juoksussa kyynärpää pysyy melkein suorassa kulmassa ja nyrkki nousee korkeintaan rinnalle.
      const w=kasi(C,s,(2+lerp(-19,17,k)*go)*deg,(16+10*k*go)*deg,.12,.10),j=kasi(C,s,lerp(-54,27,k)*deg,lerp(80,101,k)*deg,lerp(.20,.13,k),lerp(.10,.36,k));
      return [mix(w[0],j[0],run),mix(w[1],j[1],run)];
    };
    [o.R,o.E]=asennot(1,Rk);[o.L,o.D]=asennot(-1,1-Rk);o.o[0]=o.o[1]=run>.4?0:1;
    const lahto2=lahto+pysahdys;if(lahto2>.01){o.L=add(o.L,[-.03*lahto2,.02*lahto2,.06*pysahdys]);o.R=add(o.R,[.03*lahto2,.02*lahto2,.06*pysahdys])}
    if(p.mount&&g.bike.down){const k=sin(PI*sat(1-p.mount/p.mount0));o.hr[1]+=1.05*k;o.c[1]+=.3*k;o.h[1]-=.16*k;o.R=mix(o.R,[.18,.38,.38],k);o.L=mix(o.L,[-.18,.38,.38],k)}
    return o;
  }
  // Kriittistä löysempi jousi: liike menee hieman yli ja asettuu.
  const tension={h:17,hr:15,c:16,n:13,R:21,L:21,E:14,D:14,F:22,G:22,K:16,M:16,w:19,o:17,q:22};
  function settleBody(want,dt,stiff,calm=1.34){
    if(!me.p){me.p=copy(want);me.v={};for(const k of keysOf)me.v[k]=want[k].map(()=>0)}
    const n=max(1,Math.ceil(dt/.0075)),h=dt/n;
    for(const k of keysOf){
      const p=me.p[k],v=me.v[k],w=want[k],f=max(tension[k],stiff[k]||0),c=(f>40?1.7:calm)*f;
      for(let i=0;i<p.length;i++){
        if(f>90){p[i]=w[i];v[i]=0;continue}
        for(let j=0;j<n;j++){v[i]+=(f*f*(w[i]-p[i])-c*v[i])*h;p[i]+=v[i]*h}
      }
    }
  }
  const stiffFoot={F:99,G:99,q:60,h:34,hr:26,c:26,R:30,L:30},stiffRun={...stiffFoot,R:66,L:66,E:66,D:66,c:66,hr:66,h:70,K:40,M:40},soft={};
  const headSize=1.2;
  function person(f,flutter,shade=1){
    const k=f.k,s=f.stretch||0,own=tarkkuus?0:1,tall=(1+s)*k,broad=(1-s*.7)*k,{H,C,N}=f;
    const part=(m,b,sy=k,sx=k,sz=sx)=>put(m,b,sx,sy,sz,flutter,nro,shade,own);
    part(parts.hips,H,k,broad*.97);part(parts.coat,blendBasis(H,basis(H.o,C.x,C.y,C.z),.45),tall,broad);part(parts.chest,C,tall,broad*.96);part(parts.pack,C,tall,broad);
    part(parts.neck,bone(pt(C,0,.225*k,0),pt(N,0,.05*k,0),N.z),k,.9*k);part(parts.head,N,headSize*k,headSize*k);part(parts.hat,N,headSize*1.02*k,headSize*1.02*k);
    for(let i=0;i<2;i++){
      const a=f.arms[i],l=f.legs[i],w=bone(a.b,a.c,mul(a.pole,-1));
      part(parts.arm,bone(a.a,a.b,mul(a.pole,-1)));part(parts.fore,w);
      part((f.open[i]>.5?parts.palm:parts.fist)[i],basis(add(a.c,mul(w.y,.012*k)),w.x,w.y,w.z),1.2*k,1.2*k);
      part(parts.thigh,bone(l.a,l.b,l.pole),k,.96*k);part(parts.shin,bone(l.b,l.c,l.pole));part(parts.boot,l.foot,1.06*k,1.12*k);
    }
  }
  function spinBasis(b,o,n,a){
    const c=cos(a),s=sin(a),r=v=>add(add(mul(v,c),mul(cross(n,v),s)),mul(n,dot(n,v)*(1-c)));
    return basis(add(o,r(sub(b.o,o))),r(b.x),r(b.y),r(b.z));
  }
  function drawBike(b,dt){
    let R;
    if(b.wing)R=orient(basis([b.x,b.y,b.z]),b.wing.q);
    else if(b.down){R=orient(basis([b.x,b.y,b.z]),b.down.q);R.o=add(R.o,[0,.21*(1-(b.down.rise||0)),0])}
    else{
      const a=b.yaw+b.drift,e=.55;R=orient(basis([b.x+(sin(b.yaw)-sin(a))*e,b.y,b.z+(cos(b.yaw)-cos(a))*e]),Ajo.frame(a,b.pitch,b.roll));
      // Keula nousee takapyörän varassa.
      if(b.wheelie>.001){const c=pt(R,0,wheelR*.2,axleB);R=spinBasis(R,c,R.x,-b.wheelie)}
    }
    me.wheel+=(b.down?b.gas:b.wing?6*(1-sat(b.wing.t/3)):b.v+b.spin*11)*(1-.8*(b.lock||0))*dt/wheelR;
    const slow=1-smooth((abs(b.v)-2)/12),st=b.down?.5*(b.down.side||1):b.steer*(.06+.46*slow)+clamp(b.slide*-.03-b.drift*.95,-.6,.6)+(b.wobble>.1?.22*b.wobble*sin(me.t*17):0)-(b.air?b.steer*.1:0);
    const squat=b.down?0:.045*b.gas*(1-sat(abs(b.v)/30))-.075*b.brake*sat(abs(b.v)/5),B=turn(shift(R,0,b.bob*.9,0),0,squat,0);
    const turned=q=>spinBasis(q,pt(q,0,...headAt),unit(vec(q,0,...headAxis)),st),front=turned(B),fork=turned(R);
    const shade=.35,own=tarkkuus?0:1,bikeModel=bikeModels[tarkkuus],put1=(m,b,k=1)=>put(m,b,k,1,1,0,nro,shade,own);
    put1(bikeModel.body,B);put1(bikeModel.front,front);
    put1(bikeModel.wheel,turn(shift(R,0,wheelR,axleB),0,-me.wheel,0));put1(bikeModel.wheel,turn(shift(fork,0,wheelR,axleF),0,-me.wheel,0),.80);
    bikeAt=me.at={R,B,front,lamp:pt(front,0,.890,.72),aim:front};
    if(b.sail>.001)drawKite(b,B);
    return bikeAt;
  }
  // Liidin aukeaa perän päältä kuin sateenvarjo: masto ylös, siivet lepattaen auki ja pieni ylilyönti. Sama takaperin, kun se taittuu.
  function drawKite(b,B){
    const s=b.sail,open=!!b.wing,up=smooth(s/.62),wide=sat((s-.22)/.78),k=open?1-(1-wide)**2*cos(wide*7.5):smooth(wide),shake=sin(me.t*47)*.16*s*(1-s)*4;
    const y=lerp(.10,1.32,up),o=pt(B,0,.93+y,lerp(-.62,-.02,up)),turned=turn(basis(o,B.x,B.y,B.z),0,shake*.25,shake*.4),flutter=b.wing?.022*sin(me.t*19)*(.4+sat(b.v/90))+.10*b.wing.roll/5:0;
    put(kite.mast,basis(pt(B,0,.93,lerp(-.55,-.02,up)),B.x,B.y,B.z),lerp(.4,1,up),y,lerp(.35,1,up),0,0,.5);
    for(const e of [1,-1]){
      const w=turn(turned,-e*(1-k)*1.25,0,e*((1-k)*1.05+shake*.5+flutter)),n=lerp(.22,1,k);
      put(e>0?kite.right:kite.left,w,n,lerp(.5,1,k),lerp(.45,1,k),0,0,.6);
    }
  }
  function boy(g,time,dt){
    const card=g.boy.kortti;parts=puku(card,tarkkuus);K1=card.koko;limbs(card.mitat);return figure(g,time,dt);
  }
  function figure(g,time,dt){
    const p=g.boy,b=g.bike;me.t=time;
    const at=bikeAt;let f;
    if(p.fall){
      const now=p.fall.show||p.fall.now;
      if(!me.off){me.off=now.map((n,i)=>me.joints?sub(me.joints[i],n):[0,0,0]);me.fallT=0}
      me.fallT+=dt;const k=exp(-me.fallT*12);
      f=limpFigure(now.map((n,i)=>add(n,mul(me.off[i],k))),K1);me.joints=jointsOf(f);me.p=null;me.rise=null;
      person(f,.4,.4);return f;
    }
    me.off=null;
    let R,want,toward,grips=null,pegs=null,floorY=null,stiff=soft;
    if(p.on){
      me.drive=follow(me.drive,dt>0?(b.lean-me.leaned)/dt:0,12,dt);me.leaned=b.lean;me.gasAt=follow(me.gasAt,b.gas,3.2,dt);
      R=at.B;want=ridePose(b,p,time);
      grips=[1,-1].map(s=>pt(at.front,s*.372,1.046,.332));pegs=[1,-1].map(s=>pt(at.B,s*.262,.500,.050));
      const u=b.yaw+b.turn*.35*sat(abs(b.v)/6);toward=b.wing?add(at.B.z,mul(at.B.x,.35*sin(b.roll))):[sin(u),.02-.10*sat(abs(b.v)/20)+(b.air?-.3:0),cos(u)];me.last=p.walk;
    }else{
      want=footPose(g,p,time,dt);
      R=turn(basis([p.x,p.y,p.z]),p.yaw);
      floorY=(x,z)=>clamp(floorAt(x,z,p.y+.8)-p.y,-.35,.35);stiff=p.v>2.9?stiffRun:stiffFoot;
      toward=[sin(p.yaw),-.03,cos(p.yaw)];
    }
    settleBody(want,dt,stiff,p.on?1.9:1.34);
    f=skeleton(R,me.p,K1,toward,grips,pegs,floorY);
    for(let i=0;i<3;i++)me.gaze[i]=follow(me.gaze[i],f.want[i],11,dt||.01);
    f.N=bodyTurn(shift(f.C,0,.258*K1,.01*K1),me.gaze);
    if(p.up){
      // Maasta ylös: nivelet liukuvat makuulta seisomaan kyyryn kautta.
      const k=smooth(p.up.t/.75),to=jointsOf(f),dip=.45*sin(PI*k);f=limpFigure(to.map((n,i)=>add(mix(p.up.from[i],n,k),[0,i<10?-dip*(i<6?1:.6):0,0])),K1);
    }
    me.joints=jointsOf(f);
    person(f,p.on?.3+1.6*sat(abs(b.v)/32):.2,p.on?.35:.2);
    return f;
  }

  /* ---- Kaukainen kuski: pyörä ja ajaja yhtenä kevyenä mallina. Kallistuu ja kääntyy pyörän mukana. ---- */
  const kaukoMalli=model(sculpt([
    box(0,.66,.06,.17,.22,.40,.08,C1,.04),box(0,.80,-.42,.13,.08,.28,.05,0x4a3a3a,.03),cap(0,.40,.05,0,.44,-.45,.15,.12,0x3b3746,.04),cap(0,.36,.86,0,.95,.48,.09,.08,0x3b3746,.03),box(0,.90,.62,.15,.09,.07,.03,0xfff1c4,.01),cap(-.36,1.02,.36,.36,1.02,.36,.045,.045,0x24222a,.02),
    ...[.86,-.70].map(z=>cap(-.10,.33,z,.10,.33,z,.31,.31,0x24222a,.01)),
    cap(0,.90,-.24,0,1.28,-.06,.17,.20,B1,.06),both(cap(.18,1.36,-.02,.36,1.10,.12,.075,.065,B1,.04)),both(cap(.36,1.10,.12,.35,1.04,.34,.06,.05,B1,.03)),both(cap(.10,.90,-.20,.25,.74,.22,.10,.085,0x4a5f86,.04)),both(cap(.25,.74,.22,.24,.48,.03,.075,.06,0x4a5f86,.03)),
    box(0,1.22,-.30,.12,.17,.09,.05,0x50645c,.03),el(0,1.60,.09,.105,.12,.115,0xeeb68a,.02),el(0,1.68,.07,.12,.10,.13,A1,.02)
  ],.075));
  function kaukokuski(g,dt){
    const b=g.bike,p=g.boy;let R;
    if(b.down){R=orient(basis([b.x,b.y,b.z]),b.down.q);R.o=add(R.o,[0,.21,0])}else{const a=b.yaw+b.drift;R=orient(basis([b.x,b.y,b.z]),Ajo.frame(a,b.pitch+b.wheelie,b.roll))}
    bikeAt=me.at={R,B:R,front:R,lamp:R.o,aim:R};me.last=p.walk;me.p=null;me.joints=null;put(kaukoMalli,R,1,1,1,0,nro,.35);void dt;
  }
