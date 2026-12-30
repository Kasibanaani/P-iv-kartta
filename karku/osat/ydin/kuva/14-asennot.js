  /* ---- Asennot. Kaikki paikat hahmon omassa kehyksessä: x oikealle, y ylös, z eteen. ----
     h lantio, hr sen kierto, c rinta, n pään lisäkierto, R ja L kädet, E ja D kyynärpäiden suunta,
     F ja G oikea ja vasen nilkka, K ja M polvien suunta, b mailan tai oikean terän suunta, l vasemman terän,
     w otteet (oikea käsi, vasen käsi, oikea jalka, vasen jalka), o avoimet kämmenet, katse ja venytys,
     q jalkaterät: kärki ylös ja ulos. Kierrot: [käännös oikealle, kallistus eteen, kallistus oikealle]. */
  const keysOf=['h','hr','c','n','R','L','E','D','F','G','K','M','b','l','w','o','q'];
  const bodyTurn=(b,r)=>turn(b,r[0],-r[1],-r[2]);
  // Luiden mitat ovat zombeilla yhteiset. Pelaajan luut ja koko tulevat hänen kortistaan piirron ajaksi (boy).
  let {upper,fore,thigh,shin,hip}=Karku.size,K1=Karku.hahmot.eka.koko,parts=null;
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

  /* ---- Jäbä ---- */
  const seat={h:[0,.765,-.215],hr:[0,.28,0],c:[0,.22,0],n:[0,-.12,0],R:[.31,.872,.277],L:[-.31,.872,.277],E:[.9,-.1,-.5],D:[-.9,-.1,-.5],F:[.218,.417,.042],G:[-.218,.417,.042],K:[.35,.4,1],M:[-.35,.4,1],
    b:[.1,.8,-.6],l:[-.1,.8,-.6],w:[1,1,1,1],o:[0,0,1,0],q:[0,0,.12,.12]};
  const copy=p=>{const o={};for(const k of keysOf)o[k]=p[k].slice();return o};
  const boyState=()=>({p:null,v:null,gaze:[0,0,0],joints:null,off:null,phase:0,last:0,fallT:0,wheel:0,leaned:0,drive:0,ready:0,land:9,force:0,gasAt:0,rise:null,noja:0,kaarre:0,vf:0,suunta:null,edella:0});
  let me=boyState();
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
  // Askel: u kulkee nollasta yhteen, duty on osuus maassa.
  function step(u,duty,A,lift,kick){
    u-=floor(u);
    if(u<duty){const t=u/duty;return [lerp(A,-A,t),0,t>.72?-(t-.72)*2.0*(kick?1.4:.8):t<.14?(.14-t)*2.2:0]}
    const t=(u-duty)/(1-duty);return [lerp(-A,A,smooth(t*1.04)),lift*sin(PI*t)*(1+kick*(1-t)*1.3),lerp(kick?-1.25:-.55,.28,smooth(t*1.15))];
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
  // Askelluksen luvut: ensimmäinen hahmo raskaampi, toinen kevyt ja joustava.
  const askelma={raskas:{L:3.30,duty:.265,lantio:.655,kanta:.150,pompahdus:.026,noja:.20},kevyt:{L:3.42,duty:.235,lantio:.672,kanta:.155,pompahdus:.036,noja:.17}};
  // Paikka olkapäästä rinnan suunnissa.
  const vec2=(C,v,s=1)=>pt(C,s*.152+v[0],.168+v[1],-.004+v[2]);
  const heita=(v,a)=>[v[0],v[1]*cos(a)+v[2]*sin(a),v[2]*cos(a)-v[1]*sin(a)];
  function footPose(g,p,time,dt){
    const card=p.kortti||Karku.hahmot.eka,T=askelma[card.askel||'raskas'],kaksi=card.ase==='miekat',ase=!p.paljas;
    const v=p.v,run=smooth((v-2.6)/2.0),go=smooth(v/.7),L=lerp(1.06+.20*min(v,2.6),T.L,run);
    const travelled=p.walk-me.last;me.last=p.walk;if(travelled>0&&travelled<2)me.phase+=travelled/L;
    // Kiihdytys, jarrutus ja kaarre näkyvät kehossa: paino kulkee sinne, mistä voima tulee.
    const vf=p.vx*sin(p.yaw)+p.vz*cos(p.yaw),wy=me.suunta===null?0:wrap(p.yaw-me.suunta)/max(dt,.004),af=(vf-me.vf)/max(dt,.004);me.vf=vf;me.suunta=p.yaw;
    if(dt>0){me.noja=follow(me.noja,p.strike?0:clamp(af/16,-1,1),af<0?15:11,dt);me.kaarre=follow(me.kaarre,p.strike?0:clamp(wy*v/26,-1,1),11,dt);me.edella=follow(me.edella,p.strike?0:clamp(wy/9,-1,1),14,dt)}
    const lahto=max(0,me.noja),jarru=max(0,-me.noja),pysahdys=jarru*(1-run);
    const u=me.phase,a=u*TAU,duty=lerp(.585,T.duty,run),jalka={duty,matka:L*duty/K1*go,kanta:lerp(.085,T.kanta,run)*go,run},breath=sin(time*1.9),strikeNow=p.strike;
    // Lähellä oleva zombi nostaa aseen valmiiksi.
    let near=9;for(const q of g.zombies)if(q.alive&&!q.limp&&q.state!=='idle')near=min(near,hypot(q.x-p.x,q.z-p.z));
    me.ready=follow(me.ready,strikeNow||near<5.5||g.time-(p.last||-9)<.9?1:0,8,dt);
    const r=me.ready,calm=1-go,f=askellus(u,jalka),q=askellus(u+.5,jalka);
    // Käsi kulkee vastakkaisen jalan tahdissa: oikea jalka edessä, oikea käsi takana. Pieni etumatka kumoaa jousen viiveen.
    const swing=lerp(-cos(a+.1),snap(u+.095),run),tw=swing*go,keski=a-duty*PI;
    const o={h:[.016*cos(keski)*go,lerp(.690+.018*go,T.lantio,run)-lerp(.012,-T.pompahdus,run)*-cos(2*keski)*go*(run>.5?1:-1)+.004*breath*calm-.075*pysahdys-.03*lahto*(1-run),.02*run+.05*lahto-.07*pysahdys],hr:[-.13*cos(a)*go*lerp(1,.8,run),.02+T.noja*.42*run+.16*lahto-.20*jarru,.045*cos(keski)*go+.20*me.kaarre],
      c:[lerp(.16,.30,run)*-tw+.30*me.edella,.03+T.noja*.58*run+.02*breath*calm+.10*lahto-.08*jarru,-.035*cos(keski)*go+.10*me.kaarre],n:[.8*lerp(.16,.30,run)*tw*.5+.35*me.edella,-.08-.24*run-.14*lahto+.12*jarru,-.16*me.kaarre],
      R:[0,0,0],L:[0,0,0],E:[0,0,0],D:[0,0,0],
      F:[lerp(.105,lerp(.085,.055,run),go),.098+f[1],f[0]+.03*calm],G:[-lerp(.115,lerp(.085,.055,run),go),.098+q[1],q[0]-.05*calm],K:[.12,.1,1],M:[-.12,.1,1],b:[.10,.72,-.68],l:[-.2,-.8,.5],w:[0,0,0,0],o:[0,1,.8,.015*run*cos(2*a)],q:[f[2]*go,q[2]*go,.10+.10*calm,.10+.16*calm]};
    // Pysähdys: etujalka iskee kantapää edellä maahan ja polvet joustavat.
    if(pysahdys>.01){const k=sat(pysahdys*1.5);o.F=mix(o.F,[.11,.112,.33],k);o.G=mix(o.G,[-.12,.105,-.13],k);o.q[0]=lerp(o.q[0],.34,k);o.q[1]=lerp(o.q[1],-.15,k)}
    let C=runko(o);
    const Rk=sat(.5+.5*swing),Lk=1-Rk,deg=PI/180,asennot=(s,k,m)=>{
      // Kävelyssä käsi roikkuu rentona, juoksussa kyynärpää pysyy melkein suorassa kulmassa ja nyrkki nousee korkeintaan rinnalle.
      const w=kasi(C,s,(2+lerp(-19,17,k)*go*m)*deg,(16+10*k*go)*deg,.12,.10),j=kasi(C,s,lerp(-54,m<1?16:27,k)*deg,lerp(80,m<1?97:101,k)*deg,lerp(.20,m<1?.22:.13,k),lerp(.10,m<1?.02:.36,k));
      return [mix(w[0],j[0],run),mix(w[1],j[1],run)];
    };
    [o.R,o.E]=asennot(1,Rk,ase&&!kaksi?.6:1);[o.L,o.D]=asennot(-1,Lk,1);
    const lahto2=lahto+pysahdys;if(lahto2>.01){o.L=add(o.L,[-.03*lahto2,.02*lahto2,.06*pysahdys]);o.R=add(o.R,[.03*lahto2,.02*lahto2,.06*pysahdys])}
    o.o[0]=ase||run>.4?0:1;o.o[1]=ase&&kaksi||run>.4?0:1;
    if(ase&&!kaksi){
      // Maila: seistessä olalla, kävellessä kärki takana alhaalla, juostessa vakaasti vyötärön vieressä.
      o.R=mix(vec2(C,[.07,-.11,.15]),o.R,go);o.E=mix(vec(C,.5,-1,-.1),o.E,go);o.b=mix([.12,.70,-.70],mix([.26,-.34,-.90],[.36,.20,-.91],run),go);
    }else if(ase){
      // Miekat: seistessä toinen olalla ja toinen kärki maata kohti, juostessa molemmat perässä kuin siivet.
      const keinu=4*deg*swing,taka=s=>kasi(C,s,(-58+4*s*swing)*deg,(16+5*cos(2*a))*deg,.42,-.10),A=taka(1),B=taka(-1),lonkka=.018*sin(time*.9)*calm;
      o.h[0]+=(.035+lonkka)*calm*(1-r);o.hr[2]-=.07*calm*(1-r);o.c[2]+=.09*calm*(1-r);C=runko(o);
      o.R=mix(vec2(C,[-.02,-.10,.17]),mix(o.R,A[0],run),go);o.E=mix(vec(C,.7,-1,-.1),mix(o.E,A[1],run),go);o.L=mix(kasi(C,-1,8*deg,22*deg,.24,.02)[0],mix(o.L,B[0],run),go);o.D=mix(o.D,B[1],run);
      o.b=mix([-.02,.74,-.67],mix([.30,-.55,.78],[.34+keinu,-.10,-.93],run),go);o.l=mix([-.42,-.80,.42],mix([-.30,-.55,.78],[-.34+keinu,-.10,-.93],run),go);
    }
    if(r>.01&&!strikeNow){
      const bob=.012*sin(time*5);
      if(ase&&!kaksi){
        // Valmius: maila koholla molemmin käsin, polvet koukussa.
        const up=[.26,.965+bob,.12];o.R=mix(o.R,up,r*(1-run*.75));o.L=mix(o.L,[.17,.93+bob,.19],r*(1-run));o.b=mix(o.b,[.34,.80,-.42],r*(1-run*.6));o.E=mix(o.E,[1,-.2,-.3],r*(1-run));o.D=mix(o.D,[-.6,-.7,.2],r*(1-run));o.h[1]-=.045*r*calm;o.hr[1]+=.05*r*calm;o.c[1]+=.05*r*calm;o.c[0]+=.30*r*calm;o.n[0]-=.30*r*calm;o.F=mix(o.F,[.14,.098,-.14],r*calm);o.G=mix(o.G,[-.13,.098,.14],r*calm);o.o[1]=1-r;
      }else{
        // Taisteluasento on sarjan ensimmäisen iskun alku, joten isku lähtee siitä suoraan.
        const set=Karku.sarjaOf(p),A=Karku.asento(p,0,set[set.sarja[0]],1),leg=r*calm,arm=r*(1-run*.85),hyppy=kaksi&&!ase?.022*abs(sin(time*6)):.010*sin(time*4);
        for(const k of ['F','G','K','M','q'])o[k]=mix(o[k],A[k],leg);
        for(const k of ['h','hr','c','n'])o[k]=mix(o[k],A[k],r*(1-go*.75));
        for(const k of ['R','L','E','D','b','l'])o[k]=mix(o[k],A[k],arm);
        o.h[1]+=hyppy*leg;o.R[1]+=hyppy*arm;o.L[1]+=hyppy*arm;o.o[0]=o.o[1]=0;
        // Iskun jälkeen terät pyörähtävät ranteissa.
        const since=g.time-(p.last||-9);
        if(ase&&since<.75){const k=smooth((since-.05)/.40),m=smooth((since-.20)/.42);o.b=heita(o.b,-TAU*k);o.l=heita(o.l,TAU*m)}
      }
    }
    if(p.lataus!==null&&!strikeNow){
      // Lataus: paino painuu takajalalle, lantio kiertyy ja kädet vetäytyvät. Täydessä latauksessa keho värisee.
      const k=smooth(p.lataus/.30),full=p.lataus>=Karku.latausRaja?1:0,q=k*calm;
      o.h[1]-=.085*k;o.h[2]-=.045*k;o.h[0]+=.0045*full*sin(time*62);o.hr[0]+=.34*k;o.c[0]+=.30*k;o.c[1]+=.10*k;o.n[0]-=.60*k;C=runko(o);
      o.R=mix(o.R,vec2(C,[-.03,-.15,.15]),k);o.L=mix(o.L,vec2(C,[.05,.0,.20],-1),k);o.E=mix(o.E,vec(C,.6,-1,-.3),k);o.D=mix(o.D,vec(C,-.5,-1,-.1),k);o.o[0]=o.o[1]=0;
      o.F=mix(o.F,[.12,.150,-.24],q);o.G=mix(o.G,[-.09,.098,.20],q);o.q[0]=lerp(o.q[0],-.55,q);
    }
    if(strikeNow&&strikeNow.w.liike){
      const t=strikeNow.t,w=strikeNow.w,A=Karku.asento(p,t),own=min(smooth(t/.05),1-smooth((t-w.len+.08)/.08));
      for(const k of ['h','hr','c','n','R','L','b','l','E','D','F','G','K','M','q'])o[k]=mix(o[k],A[k],own);
      o.turn=A.turn;o.o[0]=o.o[1]=0;o.o[2]*=1-own;
    }else if(strikeNow){
      const {B,side,own,hand,dir:dirn}=Karku.batHold(p),t=strikeNow.t,w=strikeNow.w,swing=sat((t-w.on)/(w.off-w.on));let other;
      if(side){
        const tw=B.twist*1.7,k=B.move==='left'?1:-1;other=[hand[0]-.05,hand[1]+.03,hand[2]-.05];
        // Koko vartalo kiertyy iskuun ja paino siirtyy etujalalle.
        o.hr[0]=lerp(o.hr[0],tw*.70,own);o.c[0]=lerp(o.c[0],tw*.95,own);o.c[2]+=B.lean*2.6*own;o.hr[1]+=.16*own;o.h[1]-=(.05+B.dip*1.3)*own;o.h[2]+=.10*swing*own;o.n[0]-=tw*1.1*own;
        const q=smooth(swing)*(1-go);o.F=mix(o.F,[.15,.098,-k*.13+.27*k*q],own*(1-go));o.G=mix(o.G,[-.16,.098,k*.22*(1-q)+(k>0?-.20:.27)*q],own*(1-go));
      }else{
        const spin=B.move==='spin'?strikeNow.side:0,free=spin?[-.42,.90,-.14]:B.move==='up'?[-.44,.94-.42*swing,.24-.44*swing]:[-.44,.72+.26*swing,.26-.42*swing];other=mix(free,[hand[0]-.05,hand[1]+.04,hand[2]-.02],B.tuck);
        o.hr[0]=lerp(o.hr[0],B.twist*.45,own);o.c[0]=lerp(o.c[0],B.twist*.62,own);o.hr[1]+=B.pitch*.8*own;o.c[1]+=B.pitch*.9*own;o.c[2]+=B.lean*1.2*own;o.h[1]+=(B.hop*1.4-B.dip*1.15)*own;o.h[2]+=B.fwd*own;o.n[0]-=B.twist*.5*own;o.n[1]-=B.pitch*.8*own;
        const lead=B.lead>0?1:-1,front=.30*B.step,back=-.20*B.step,air=B.hop*1.4;
        const Ft=[.12+.04*B.step,.098+air*(lead>0?1.25:1),lead>0?front:back],Gt=[-.12-.04*B.step,.098+air*(lead<0?1.25:1),lead<0?front:back],kf=own*(spin?1:1-go*.9);
        o.F=mix(o.F,Ft,kf);o.G=mix(o.G,Gt,kf);o.q[0]=lerp(o.q[0],-air*3,kf);o.q[1]=lerp(o.q[1],-air*3,kf);o.o[3]+=.10*B.hop*own-.05*B.dip*own;o.turn=B.turn;
      }
      o.R=mix(o.R,hand,own);o.b=mix(o.b,dirn,own);o.L=mix(o.L,other,own);o.E=[1,-.3,-.4];o.D=[-1,-.4,-.3];o.stretch=.12*(side?exp(-(((swing-.5)/.45)**2)):B.blow);
    }
    if(p.mount&&g.bike.down){const k=sin(PI*sat(1-p.mount/p.mount0));o.hr[1]+=1.05*k;o.c[1]+=.3*k;o.h[1]-=.16*k;o.R=mix(o.R,[.18,.38,.38],k);o.L=mix(o.L,[-.18,.38,.38],k);o.b=mix(o.b,[.3,.2,-.9],k)}
    if(p.vaihto>0){const k=sin(PI*sat(1-p.vaihto/.34)),C=runko(o);o.R=mix(o.R,vec2(C,[-.02,.20,-.15]),k);o.E=mix(o.E,vec(C,1,.9,-.2),k);if(kaksi){o.L=mix(o.L,vec2(C,[.02,.20,-.15],-1),k);o.D=mix(o.D,vec(C,-1,.9,-.2),k)}o.b=mix(o.b,[-.35,-.85,-.3],k);o.l=mix(o.l,[.35,-.85,-.3],k)}
    if(p.mount&&!g.bike.down){const k=smooth((1-p.mount/p.mount0)*1.6-.25);o.h[1]+=.14*k;o.L=mix(o.L,[-.2,.88,.32],k);o.F=mix(o.F,[.30,.56,-.18],sin(PI*k))}
    if(p.pain>0){const k=smooth(p.pain*1.7);o.c[1]-=.42*k;o.c[2]+=.35*k*sin(time*19);o.hr[1]-=.10*k;o.L=mix(o.L,[-.46,.92,.16],k);o.o[1]=1;o.h[1]-=.03*k}
    return o;
  }
  // Kriittistä löysempi jousi: liike menee hieman yli ja asettuu.
  const tension={h:17,hr:15,c:16,n:13,R:21,L:21,E:14,D:14,F:22,G:22,K:16,M:16,b:22,l:22,w:19,o:17,q:22};
  function settleBody(want,dt,stiff,calm=1.34){
    if(!me.p){me.p=copy(want);me.v={};for(const k of keysOf)me.v[k]=want[k].map(()=>0)}
    me.p.turn=want.turn||0;me.p.stretch=want.stretch||0;
    const n=max(1,Math.ceil(dt/.0075)),h=dt/n;
    for(const k of keysOf){
      const p=me.p[k],v=me.v[k],w=want[k],f=max(tension[k],stiff[k]||0),c=(f>40?1.7:calm)*f;
      for(let i=0;i<p.length;i++){
        if(f>90){p[i]=w[i];v[i]=0;continue}
        for(let j=0;j<n;j++){v[i]+=(f*f*(w[i]-p[i])-c*v[i])*h;p[i]+=v[i]*h}
      }
    }
  }
  const stiffFoot={F:99,G:99,q:60,h:34,hr:26,c:26,R:30,L:30},stiffRun={...stiffFoot,R:66,L:66,E:66,D:66,b:40,l:40,c:66,hr:66,h:70,K:40,M:40},stiffStrike={...stiffFoot,R:99,b:99,L:70,c:60,hr:60,h:60},stiffRata={...stiffFoot,R:99,L:99,b:99,l:99,c:99,hr:99,h:99,E:99,D:99,K:99,M:99,q:99,n:40},soft={};
  const headSize=1.2;
  function person(f,flutter,shade=1,own=1,bat=null){
    const k=f.k,s=f.stretch||0,tall=(1+s)*k,broad=(1-s*.7)*k,{H,C,N}=f;
    const part=(m,b,sy=k,sx=k,sz=sx)=>put(m,b,sx,sy,sz,flutter,0,shade,own);
    part(parts.hips,H,k,broad*.97);part(parts.coat,blendBasis(H,basis(H.o,C.x,C.y,C.z),.45),tall,broad);part(parts.chest,C,tall,broad*.96);part(parts.pack,C,tall,broad);
    part(parts.neck,bone(pt(C,0,.225*k,0),pt(N,0,.05*k,0),N.z),k,.9*k);part(parts.head,N,headSize*k,headSize*k);part(parts.hat,N,headSize*1.02*k,headSize*1.02*k);
    for(let i=0;i<2;i++){
      const a=f.arms[i],l=f.legs[i],w=bone(a.b,a.c,mul(a.pole,-1));
      part(parts.arm,bone(a.a,a.b,mul(a.pole,-1)));part(parts.fore,w);
      part((f.open[i]>.5?parts.palm:parts.fist)[i],basis(add(a.c,mul(w.y,.012*k)),w.x,w.y,w.z),1.2*k,1.2*k);
      part(parts.thigh,bone(l.a,l.b,l.pole),k,.96*k);part(parts.shin,bone(l.b,l.c,l.pole));part(parts.boot,l.foot,1.06*k,1.12*k);
    }
    // Aseet kädessä tai selässä. Kädessä: [{o paikka, d suunta, e terän puoli}].
    if(parts.miekka){
      for(let i=0;i<2;i++){
        const e=i?1:-1,b=turn(turn(shift(C,-e*.165*k,.285*k,-.150*k),0,.10,0),0,0,e*-2.28);put(parts.tuppi,b,k,k,k,0,0,shade,own);
        const w=bat&&bat[i];if(!w){put(parts.miekka,b,k,k,k,0,0,shade,own);continue}
        const y=unit(w.d),z0=sub(w.e,mul(y,dot(w.e,y))),z=unit(hypot(...z0)>.05?z0:cross(abs(y[1])>.95?X:Y,y));put(parts.miekka,basis(w.o,cross(y,z),y,z),k,k,k,0,0,shade,own);
      }
    }else if(bat){const w=bat[0],y=unit(w.d),z=unit(cross(abs(y[1])>.95?X:Y,y)),x=cross(y,z);part(parts.bat,basis(w.o,x,y,z),k*1.06*(1+(w.long||0)),k*(1.08+(w.long||0)*.6))}
    else{const b=f.jalan?turn(shift(C,-.20*k,-.15*k,-.262*k),0,0,-.60):turn(shift(C,.13*k,-.16*k,-.225*k),0,.05,-.42);part(parts.bat,b,k*.94,k*1.0)}
  }
  function spinBasis(b,o,n,a){
    const c=cos(a),s=sin(a),r=v=>add(add(mul(v,c),mul(cross(n,v),s)),mul(n,dot(n,v)*(1-c)));
    return basis(add(o,r(sub(b.o,o))),r(b.x),r(b.y),r(b.z));
  }
  let bikeAt=null;
  function drawBike(b,dt){
    let R;
    if(b.wing)R=orient(basis([b.x,b.y,b.z]),b.wing.q);
    else if(b.down){R=orient(basis([b.x,b.y,b.z]),b.down.q);R.o=add(R.o,[0,.21*(1-(b.down.rise||0)),0])}
    else{
      const a=b.yaw+b.drift,e=.55;R=orient(basis([b.x+(sin(b.yaw)-sin(a))*e,b.y,b.z+(cos(b.yaw)-cos(a))*e]),Karku.frame(a,b.pitch,b.roll));
      // Keula nousee takapyörän varassa.
      if(b.wheelie>.001){const c=pt(R,0,wheelR*.2,axleB);R=spinBasis(R,c,R.x,-b.wheelie)}
    }
    me.wheel+=(b.down?b.gas:b.wing?6*(1-sat(b.wing.t/3)):b.v+b.spin*11)*(1-.8*(b.lock||0))*dt/wheelR;
    const slow=1-smooth((abs(b.v)-2)/12),st=b.down?.5*(b.down.side||1):b.steer*(.06+.46*slow)+clamp(b.slide*-.03-b.drift*.95,-.6,.6)+(b.wobble>.1?.22*b.wobble*sin(me.t*17):0)-(b.air?b.steer*.1:0);
    const squat=b.down?0:.045*b.gas*(1-sat(abs(b.v)/30))-.075*b.brake*sat(abs(b.v)/5),B=turn(shift(R,0,b.bob*.9,0),0,squat,0);
    const turned=q=>spinBasis(q,pt(q,0,...headAt),unit(vec(q,0,...headAxis)),st),front=turned(B),fork=turned(R);
    const shade=.35;
    put(bikeModel.body,B,1,1,1,0,0,shade,1);put(bikeModel.front,front,1,1,1,0,0,shade,1);
    put(bikeModel.wheel,turn(shift(R,0,wheelR,axleB),0,-me.wheel,0),1,1,1,0,0,shade,1);put(bikeModel.wheel,turn(shift(fork,0,wheelR,axleF),0,-me.wheel,0),.80,1,1,0,0,shade,1);
    bikeAt={R,B,front,lamp:pt(front,0,.890,.72),aim:front};
    if(b.sail>.001)drawKite(b,B);
    return bikeAt;
  }
  // Liidin aukeaa perän päältä kuin takkuinen sateenvarjo: masto ylös, siivet lepattaen auki ja pieni ylilyönti. Sama takaperin, kun se taittuu.
  function drawKite(b,B){
    const s=b.sail,open=!!b.wing,up=smooth(s/.62),wide=sat((s-.22)/.78),k=open?1-(1-wide)**2*cos(wide*7.5):smooth(wide),shake=sin(me.t*47)*.16*s*(1-s)*4;
    const y=lerp(.10,1.32,up),o=pt(B,0,.93+y,lerp(-.62,-.02,up)),turned=turn(basis(o,B.x,B.y,B.z),0,shake*.25,shake*.4),flutter=b.wing?.022*sin(me.t*19)*(.4+sat(b.v/90))+.10*b.wing.roll/5:0;
    put(kite.mast,basis(pt(B,0,.93,lerp(-.55,-.02,up)),B.x,B.y,B.z),lerp(.4,1,up),y,lerp(.35,1,up),0,0,.5);
    for(const e of [1,-1]){
      const w=turn(turned,-e*(1-k)*1.25,0,e*((1-k)*1.05+shake*.5+flutter)),n=lerp(.22,1,k);
      put(e>0?kite.right:kite.left,w,n,lerp(.5,1,k),lerp(.45,1,k),0,0,.6);
    }
  }
  function boy(g,time,dt,eye,title){
    const card=g.boy.kortti||Karku.hahmot.eka;parts=puku(card);K1=card.koko;limbs(card.mitat);
    try{return figure(g,time,dt,eye,title)}finally{limbs(Karku.size)}
  }
  function figure(g,time,dt,eye,title){
    const p=g.boy,b=g.bike;me.t=time;
    const at=bikeAt;let f,bat=null;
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
      R=turn(basis([p.x,p.y,p.z]),p.yaw+(want.turn||0));
      floorY=(x,z)=>clamp(floorAt(x,z,p.y+.8)-p.y,-.35,.35);stiff=p.strike?p.strike.w.liike?stiffRata:stiffStrike:p.v>2.9?stiffRun:stiffFoot;
      let q=null,m=11;for(const e of g.zombies)if(e.alive&&!e.limp&&e.state!=='idle'){const d=hypot(e.x-p.x,e.z-p.z);if(d<m){m=d;q=e}}
      toward=q&&!p.strike?[q.x-p.x,q.y+1.4*q.k-p.y-1.4,q.z-p.z]:[sin(p.yaw)*.6+sin(p.look)*.6,-.03,cos(p.yaw)*.6+cos(p.look)*.6];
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
    // Terän leikkaava puoli kääntyy liikkeen suuntaan.
    if(!p.on&&(p.paljas?p.vaihto>.17:!(p.vaihto>.17)))bat=[0,1].map(i=>{
      const a=f.arms[i],o=add(a.c,mul(unit(sub(a.c,a.b)),.05*K1)),d=vec(R,...me.p[i?'l':'b']),tip=add(o,mul(unit(d),.7*K1)),w=me.karki?.[i]&&dt>0?sub(tip,me.karki[i]):[0,0,0],e=me.pinta?.[i]||[0,-1,0];
      (me.karki||(me.karki=[]))[i]=tip;(me.pinta||(me.pinta=[]))[i]=hypot(...w)>.05?unit(mix(e,unit(w),.6)):unit(mix(e,[0,-1,0],.1));
      return {o,d,e:me.pinta[i],long:me.p.stretch||0};
    });else me.karki=null;
    f.jalan=!p.on;person(f,p.on?.3+1.6*sat(abs(b.v)/32):.2,p.on?.35:.2,1,bat);
    f.bat=shown.bat=bat&&bat[0];shown.aseet=bat;shown.body=f;
    return f;
  }

  /* ---- Zombit: laahustaja nojaa ja raahaa jalkaansa, juoksija syöksyy kädet edellä.
     Liike valuu ja laahaa: ei pose to posea. Vain käsien nosto ennen iskua on selvä, koska siitä ehtii väistää. ---- */
  // Halkaistun kehon puolikas. Runko on jäykkä pala, jonka asento luetaan kolmesta kauimpana toisistaan olevasta nivelestä.
  function puolikas(c,k,A,dt){
    const h=c.halki,now=c.show||c.now,akselit=J=>{const [i,j,m]=h.kolme,x=unit(sub(J[j],J[i])),z=unit(cross(x,sub(J[m],J[i])));return basis(mul(add(add(J[i],J[j]),J[m]),1/3),x,cross(z,x),z)};
    if(!h.kolme){
      let best=-1;for(let i=1;i<6;i++)for(let j=i+1;j<6;j++)for(let m=1;m<6;m++)if(m!==i&&m!==j){const e=hypot(...cross(sub(h.alku[j],h.alku[i]),sub(h.alku[m],h.alku[i])));if(e>best){best=e;h.kolme=[i,j,m]}}
      const F=akselit(h.alku),f0=limpFigure(h.koko,k),rel=v=>[dot(v,F.x),dot(v,F.y),dot(v,F.z)];
      h.osat=[f0.H,f0.C,f0.N].map(b=>({o:local(F,b.o),x:rel(b.x),y:rel(b.y),z:rel(b.z)}));h.nl=rel(mul(h.n,h.side));h.al=local(F,h.at);
      const d=A.joints?h.koko.map((n,i)=>sub(A.joints[i],n)):h.koko.map(()=>[0,0,0]),mid=mul(d.slice(1,6).reduce(add,[0,0,0]),1/5);h.siirto=d.map((v,i)=>i<6||!h.on[i]?mid:v);h.ika=0;
    }
    h.ika+=dt;const e=exp(-h.ika*14),J=now.map((n,i)=>add(n,mul(h.siirto[i],e))),F=akselit(J),[H,C,N]=h.osat.map(b=>basis(pt(F,...b.o),vec(F,...b.x),vec(F,...b.y),vec(F,...b.z)));
    const f={H,C,N,arms:[],legs:[],open:[1,1],k,stretch:0,taso:{n:vec(F,...h.nl),p:pt(F,...h.al)},on:h.on};
    for(let i=0;i<2;i++){
      const bend=(a,b,c)=>{const m=mul(add(a,c),.5),q=sub(b,m);return hypot(...q)>.02?unit(q):C.z};
      f.arms.push({a:J[2+i],b:J[6+i],c:J[8+i],pole:mul(bend(J[2+i],J[6+i],J[8+i]),-1)});const pole=bend(J[4+i],J[10+i],J[12+i]);
      f.legs.push({a:J[4+i],b:J[10+i],c:J[12+i],pole,foot:turn(bone(J[12+i],J[10+i],pole),0,-.35,0)});
    }
    return f;
  }
  function undeadFigure(q,time,dt){
    const A=q.A||(q.A={c:0,a:0,h:0,ph:q.q*5,last:q.walk,joints:null,off:null,rise:1,from:null}),k=q.k,j=q.jx!==undefined;void j;
    if(q.limp?.halki)return puolikas(q.limp,k,A,dt);
    if(q.limp){
      const now=q.limp.show||q.limp.now;
      if(!A.off){A.off=now.map((n,i)=>A.joints?sub(A.joints[i],n):[0,0,0]);A.t=0}
      A.t+=dt;const e=exp(-A.t*14),f=limpFigure(now.map((n,i)=>add(n,mul(A.off[i],e))),k);A.joints=jointsOf(f);A.from=A.joints;A.rise=0;return f;
    }
    A.off=null;
    const run=q.run&&q.state!=='idle'?smooth((q.v-1.4)/2):0,side=q.q>.5?1:-1,L=lerp(1.02,2.7,run);
    const d=q.walk-A.last;A.last=q.walk;if(d>0&&d<2)A.ph+=d/L;
    A.c=follow(A.c,q.state==='idle'?0:1,5,dt);A.a=follow(A.a,q.state==='attack'?1:0,q.state==='attack'?15:5,dt);A.h=follow(A.h,q.state==='hit'?1:0,q.state==='hit'?17:4.2,dt);
    const c=A.c,u=A.ph,a=u*TAU,go=smooth(q.v/.35),duty=lerp(.62,.38,run),S=L*duty*.5/k*go,s=sin(a),t=time+q.q*20;
    const f1=step(u,duty,S*(side>0?.75:1),lerp(side>0?.02:.075,.15,run)*go,run),f2=step(u+.5,duty,S*(side<0?.75:1),lerp(side<0?.02:.075,.15,run)*go,run);
    const hunch=.20+.18*c+.26*run,tilt=side*(.15+.05*sin(t*.8)+.05*sin(t*1.7+s))*(1-run*.6),wave=.05*sin(t*1.9),drag=.05*sin(t*1.3+2);
    const o={h:[.045*s*go+side*.03,lerp(.600,.575,run)-.012*abs(s)*go,0],hr:[-.16*sin(a+.4)*go,.08+.16*run,.07*cos(a)*go+tilt*.3],c:[.24*sin(a+.6)*go+.10*sin(t*.6),hunch,tilt+.05*s*go],n:[.25*sin(t*.47)*(1-c),-.12-.16*c,-tilt*1.5+.12*sin(t*.9)],
      R:mix([.24,.545,.07+.05*s*go],[.17,.96+wave+.05*s*go,.46+.06*run*s],c*(side>0?1:.82)),L:mix([-.24,.545,.07-.05*s*go],[-.17,.91+drag-.05*s*go,.44-.06*run*s],c*(side<0?1:.72)),
      E:[1,-.4,-.4],D:[-1,-.4,-.4],F:[.095,.098+f1[1],f1[0]],G:[-.095,.098+f2[1],f2[0]],K:[.2,.1,1],M:[-.2,.1,1],b:[0,1,0],w:[0,0,0,0],o:[1,1,c*.9,0],q:[f1[2]*go,f2[2]*go,.12+(side>0?.5*(1-run):0),.12+(side<0?.5*(1-run):0)]};
    if(A.a>.01){
      // Hyökkäys: kädet ylös taakse, sitten koko paino eteen.
      // Toinen käsi laahaa perässä, ja paino valuu mukana.
      const l=q.lunge,rise=x=>smooth(x/.30)*(1-smooth((x-.43)/.13)),fall=x=>smooth((x-.43)/.13)*(1-.9*smooth((x-.68)/.32)),e=A.a,late=l-.045,rl=side>0?l:late,ll=side>0?late:l,up=rise(l),hit=fall(l);
      o.R=mix(o.R,add([.28,1.02,.20],add(mul([.05,.26,-.34],rise(rl)),mul([-.16,-.22,.40],fall(rl)))),e);o.L=mix(o.L,add([-.28,1.02,.20],add(mul([-.05,.26,-.34],rise(ll)),mul([.16,-.22,.40],fall(ll)))),e);
      o.c[1]+=(-.48*up+.50*hit)*e;o.hr[1]+=(-.10*up+.26*hit)*e;o.h[2]+=(-.06*up+.14*hit)*e;o.h[1]-=.04*(up+hit)*e;o.n[1]+=(-.10*up-.32*hit)*e;
    }
    if(A.h>.01){const e=A.h,k2=sin(t*8);o.c[1]-=.75*e;o.hr[1]-=.25*e;o.c[0]+=.5*e*side;o.n[1]-=.4*e;o.R=mix(o.R,[.50,.98+.08*k2,.02],e);o.L=mix(o.L,[-.50,.92-.08*k2,.06],e);o.h[1]-=.04*e;o.G[2]-=.16*e;o.F[2]+=.08*e}
    const R=turn(basis([q.x,q.y,q.z]),q.yaw),toward=c>.2?q.toward:null;
    let f=skeleton(R,o,k,toward,null,null,(x,z)=>clamp(floorAt(x,z,q.y+.8)-q.y,-.35,.35));
    f.N=bodyTurn(shift(f.C,0,.258*k,.02*k),f.want);
    if(A.from&&A.rise<1){A.rise=min(1,A.rise+dt/.55);const e=smooth(A.rise),to=jointsOf(f);f=limpFigure(to.map((n,i)=>mix(A.from[i],n,e)),k);if(A.rise>=1)A.from=null}
    A.joints=jointsOf(f);
    return f;
  }
  const stump=(o,y,k)=>{const x=unit(cross(y,abs(y[1])>.9?X:Y));put(stub,basis(o,x,y,cross(x,y)),k,k,k,0,0,.3)};
  function drawUndead(q,f,lod){
    const P=dead[lod],k=f.k,b=.92+.22*((q.q*7)%1),{H,C,N}=f,no=q.lost,T=f.taso;
    const part=(m,o,sy=k,sx=k,sz=sx,h=0)=>put(m,o,sx,sy,sz,0,q.kind,.25,h);
    // Halkaistusta piirretään vain oma puoli. Tason leikkaama osa saa leikkauspinnan.
    let oma=null;const leikattu=(m,o,at,rad,sy=k,sx=k,sz=sx)=>{
      if(!T)return part(m,o,sy,sx,sz);
      const d=dot(sub(at,T.p),T.n);if(d<-rad)return;
      if(d>rad)return part(m,o,sy,sx,sz);
      oma??=leikkaus(T.n,T.p);if(oma)part(m,o,sy,sx,sz,oma);else if(d>0)part(m,o,sy,sx,sz);
    };
    const L=blendBasis(H,basis(H.o,C.x,C.y,C.z),.45);
    leikattu(P.hips,H,pt(H,0,-.04*k,0),.19*k,k,k*b);leikattu(P.coat,L,pt(L,0,.055*k,0),.17*k,k,k*b);leikattu(P.chest,C,pt(C,0,.10*k,0),.22*k,k,k*b);
    if(no.head){if(!T||f.on[1])stump(pt(C,0,.232*k,0),C.y,k*1.05)}
    else{const n=bone(pt(C,0,.215*k,0),pt(N,0,.05*k,0),N.z);leikattu(P.neck,n,pt(n,0,.02*k,0),.09*k);leikattu(P.heads[(q.kind+(q.run?1:0))%3],N,pt(N,0,.105*k,0),.13*k,1.16*k,1.16*k)}
    // Terän katkaisema raaja: tynkä jatkuu katkaisukohtaan asti.
    const tynka=(m,o,pit,osuus,sx=k)=>{const h=leikkaus(mul(o.y,-1),pt(o,0,pit*osuus*k,0));if(h)part(m,o,k,sx,sx,h)};
    for(let i=0;i<2;i++){
      const a=f.arms[i],l=f.legs[i],A=q.tynka?.['arm'+i],B=q.tynka?.['leg'+i];
      if(!T||f.on[2+i]){
        if(no['arm'+i]&&!A)stump(a.a,unit(add(C.x.map(n=>n*(i?-1:1)),mul(C.y,-.35))),k*.95);
        else{
          const u=bone(a.a,a.b,mul(a.pole,-1)),w=bone(a.b,a.c,mul(a.pole,-1));
          if(A?.ylos)tynka(P.arm,u,upper,A.f);else{part(P.arm,u);if(A)tynka(P.fore,w,fore,A.f);else{part(P.fore,w);part(P.hand,i?basis(a.c,mul(w.x,-1),w.y,w.z):basis(a.c,w.x,w.y,w.z),1.15*k,1.15*k)}}
        }
      }
      if(!T||f.on[4+i]){
        const u=bone(l.a,l.b,l.pole);
        if(B?.ylos){tynka(P.thigh,u,thigh,B.f,k*b);continue}
        leikattu(P.thigh,u,l.a,.10*k,k,k*b);
        if(B)tynka(P.shin,bone(l.b,l.c,l.pole),shin,B.f,k*b);
        else if(no['leg'+i])stump(l.b,unit(sub(l.b,l.a)),k*.95);else{part(P.shin,bone(l.b,l.c,l.pole),k,k*b);part(P.boot,l.foot,1.05*k,1.08*k)}
      }
    }
    // Haavat: viilto kiertää rinnan pintaa samassa tasossa kuin terä.
    if(q.haavat&&lod<2&&!T)for(const h of q.haavat){
      const c=[0,.09,0],R=[.150*b,.165,.112*b],e=dot(sub(h.at,c),h.n),mid=add(c,mul(h.n,clamp(e,-.10,.10))),u0=[0,0,1],u=unit(sub(u0,mul(h.n,dot(u0,h.n)))),v=cross(h.n,u);let last=null;
      for(let i=-3;i<=3;i++){
        const g=i*.30+.25*sign(dot(h.m,v)),w=add(mul(u,cos(g)),mul(v,sin(g))),m=[0,1,2].map(j=>(mid[j]-c[j])/R[j]),d=[0,1,2].map(j=>w[j]/R[j]),B=dot(m,d),D=dot(d,d),K=dot(m,m)-1,t=(-B+sqrt(max(0,B*B-D*K)))/D,at=add(mid,mul(w,t));
        if(last){const y=sub(at,last),o=pt(C,...mul(add(at,last),.5*k)),s=1-abs(i-.5)/4.2;put(ball,(()=>{const Y1=unit(vec(C,...y)),z=unit(vec(C,...w)),x=unit(cross(Y1,z));return basis(o,x,Y1,cross(x,Y1))})(),.019*k*s,.032*k,.012*k,0,26,.4)}
        last=at;
      }
    }
  }
  // Irronnut kappale. Origo on kappaleen keskellä, y raajan suuntaan.
  function drawPiece(s,lod){
    const P=dead[lod],{q,b}=s,k=q.k,part=(m,o,n=k)=>put(m,o,n,n,n,0,q.kind,.3,0);
    if(s.k==='head'){const o=shift(b,0,-.09*k,0);part(P.heads[(q.kind+(q.run?1:0))%3],o,1.16*k);stump(pt(o,0,.01*k,0),mul(b.y,-1),k*.9)}
    else if(s.k==='arm'&&s.puolikas){part(P.fore,shift(b,0,-.10*k,0));part(P.hand,shift(b,0,.07*k,0),1.15*k);stump(pt(b,0,-.03*k,0),mul(b.y,-1),k*.62)}
    else if(s.k==='arm'){const o=shift(b,0,-.24*k,0),e=turn(shift(b,0,-.05*k,0),0,.45,0);part(P.arm,o);part(P.fore,e);part(P.hand,shift(e,0,.17*k,0),1.15*k);stump(o.o,mul(b.y,-1),k*.85)}
    else{const o=shift(b,0,-.18*k,0),e=shift(b,0,.14*k,0);part(P.shin,o);part(P.boot,basis(e.o,b.x,mul(b.y,-1),mul(b.z,-1)),1.05*k);stump(o.o,mul(b.y,-1),k*.85)}
  }

