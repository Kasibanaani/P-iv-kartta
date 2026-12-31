  /* ---- Karting-auto: putkirunko, leveä keula ja kylkilaatikot kuskin värissä, moottori penkin vieressä ja neljä massiivista nappularengasta. ---- */
  Kulkuneuvot.karting=(()=>{
  const TAKA={R:.365,W:.205,z:-.62,x:.60},ETU={R:.300,W:.150,z:.72,x:.60},ratti=[0,.665,.115],pylvas=unit([0,.52,-.85]);
  const osat=q=>{
    const veista=(ps,h)=>sculpt(ps,h*q),bolt=metal.frame,fin=0x8a8e9b,raita=(x,y,z)=>abs(x)<.055?metal.tank2:metal.tank;
    const body=veista([
      // Pohja ja putkirunko.
      box(0,.165,.10,.30,.022,.62,.016,bolt),both(cap(.33,.200,-.80,.33,.200,.50,.030,.030,metal.steel)),both(cap(.33,.200,.50,.20,.215,.92,.030,.028,metal.steel)),
      cap(-.56,ETU.R,ETU.z,.56,ETU.R,ETU.z,.034,.034,metal.steel),cap(-.56,TAKA.R,TAKA.z,.56,TAKA.R,TAKA.z,.042,.042,metal.steel),both(cap(.33,.21,-.60,.33,TAKA.R,TAKA.z,.045,.050,bolt)),both(cap(.30,.21,.66,.30,ETU.R,ETU.z,.038,.044,bolt)),
      // Keula: leveä kiila, jossa on raita ja kaksi valoa.
      swing(box(0,.335,.93,.300,.075,.190,.060,raita,.03),'x',[0,.335,.93],.20),box(0,.235,1.055,.420,.052,.075,.045,(x,y)=>y>.262?metal.tank2:metal.tank,.04),both(box(.200,.330,1.105,.062,.024,.022,.012,metal.lamp)),cap(-.40,.225,1.150,.40,.225,1.150,.022,.022,bolt),
      swing(box(0,.455,.66,.200,.022,.210,.020,raita,.05),'x',[0,.455,.66],.42),
      // Kylkilaatikot.
      both(box(.455,.290,.02,.100,.092,.330,.055,(x,y,z)=>y>.350?metal.tank2:z<-.20?bolt:metal.tank)),both(cap(.50,.215,.40,.50,.215,-.36,.024,.024,bolt)),
      // Kuppipenkki.
      box(0,.265,-.250,.205,.045,.215,.040,metal.seat,.04),swing(box(0,.500,-.500,.205,.250,.045,.045,(x,y)=>y>.640&&abs(x)<.12?metal.tank:metal.seat,.05),'x',[0,.500,-.500],-.22),both(box(.205,.360,-.300,.030,.090,.190,.028,metal.seat,.05)),
      // Moottori oikealla, tankki vasemmalla, pakoputki taakse.
      box(.315,.400,-.360,.090,.095,.120,.030,metal.steel,.01),...[0,1,2,3].map(i=>box(.315,.510+.032*i,-.360,.100,.0110,.110,.010,i&1?fin:bolt)),cap(.385,.400,-.360,.440,.400,-.360,.070,.064,metal.rim),
      cap(.330,.500,-.480,.300,.560,-.700,.036,.044,metal.rust,.01),cap(.300,.560,-.700,.255,.590,-1.020,.066,.070,metal.steel,.01),cap(.254,.591,-1.022,.250,.594,-1.070,.044,.044,metal.black),
      box(-.330,.400,-.330,.075,.110,.130,.040,metal.crate,.01),cap(-.330,.505,-.330,-.330,.535,-.330,.030,.030,metal.black),
      // Takapuskuri ja valo.
      both(cap(.33,.215,-.80,.30,.330,-1.050,.026,.026,metal.steel)),cap(-.46,.330,-1.060,.46,.330,-1.060,.034,.034,bolt),cap(-.40,.200,-1.030,.40,.200,-1.030,.024,.024,bolt),both(cap(.38,.330,-1.060,.36,.200,-1.030,.022,.022,bolt)),box(0,.330,-1.090,.120,.028,.016,.010,metal.red),
      // Ohjauspylväs ja polkimet.
      cap(0,.220,.640,...ratti,.020,.018,bolt),both(box(.165,.330,.545,.045,.070,.012,.010,fin))
    ],.0335);
    // Ratti: rengas pylvään päässä, kolme puolaa. Pyörii pylvään ympäri käsien mukana.
    const keha=(a,r)=>{const u=X,v=cross(pylvas,u);return add(ratti,add(mul(u,cos(a)*r),mul(v,sin(a)*r)))},n=14;
    const front=veista([...Array.from({length:n},(_,i)=>cap(...keha(i*TAU/n,.165),...keha((i+1)*TAU/n,.165),.0175,.0175,i>=9&&i<12?metal.tank2:metal.black,.006)),...[0,PI,PI*1.5].map(a=>cap(...ratti,...keha(a,.16),.014,.012,metal.steel,.006)),cap(...sub(ratti,mul(pylvas,.02)),...add(ratti,mul(pylvas,.018)),.044,.040,metal.tank,.006)],.0185);
    const pyora=({R,W},paksu,palat,h)=>veista([nappularengas({R,W,paksu,palat,syva:.046}),swing(ring(0,0,0,R-paksu*2+.012,.018,W*.80,metal.rim,.004),'z',[0,0,0],PI/2),...[-1,1].map(e=>cap(e*W*.42,0,0,e*W*.60,0,0,(R-paksu*2)*.92,(R-paksu*2)*.80,fin)),...[-1,1].map(e=>cap(e*W*.55,0,0,e*W*.80,0,0,.050,.040,metal.tank)),
      ...[0,1,2,3,4].flatMap(i=>{const a=i*TAU/5;return [-1,1].map(e=>cap(e*W*.62,sin(a)*.045,cos(a)*.045,e*W*.62,sin(a)*(R-paksu*2),cos(a)*(R-paksu*2),.020,.024,metal.steel,.008))})],h);
    const takapyora=pyora(TAKA,.098,10,.0370),etupyora=pyora(ETU,.080,10,.0340);
    const shiny=c=>c===metal.tank?.7:c===metal.tank2?.55:c===metal.steel||c===fin||c===metal.rim?.65:c===metal.red||c===metal.glow||c===metal.lamp?-.5:.12;
    body.shine=front.shine=shiny;takapyora.shine=etupyora.shine=c=>c===metal.black?.05:shiny(c);
    return q>1?{body:mine(body),front:mine(front),takapyora:mine(takapyora,0),etupyora:mine(etupyora,0)}:{body:cast0(body,.055),front:cast0(front,.050),takapyora:cast0(takapyora,.085,0),etupyora:cast0(etupyora,.080,0)};
  };
  const kauko=()=>model(sculpt([
    box(0,.22,.05,.36,.08,.78,.05,0x3b3746,.02),box(0,.32,.95,.36,.11,.20,.08,C1,.04),both(box(.46,.30,.02,.11,.10,.34,.06,C1,.02)),box(0,.48,-.50,.21,.24,.08,.05,0x4a3a3a,.02),box(.31,.44,-.42,.10,.15,.20,.04,0xb8bcc6,.02),
    ...[1,-1].flatMap(e=>[cap(e*(TAKA.x-.13),TAKA.R,TAKA.z,e*(TAKA.x+.13),TAKA.R,TAKA.z,.33,.33,0x24222a,.01),cap(e*(ETU.x-.09),ETU.R,ETU.z,e*(ETU.x+.09),ETU.R,ETU.z,.27,.27,0x24222a,.01)]),
    cap(0,.46,-.28,0,.82,-.36,.17,.20,B1,.06),both(cap(.19,.86,-.34,.28,.68,-.10,.075,.060,B1,.04)),both(cap(.28,.68,-.10,.16,.68,.10,.060,.050,B1,.03)),both(cap(.10,.42,-.24,.17,.58,.12,.10,.08,0x4a5f86,.04)),both(cap(.17,.58,.12,.16,.34,.44,.075,.06,0x4a5f86,.03)),
    el(0,1.12,-.28,.105,.12,.115,0xeeb68a,.02),el(0,1.20,-.30,.12,.10,.13,A1,.02)
  ],.078));
  /* Kuski istuu matalalla, kädet ratissa ja jalat polkimilla. Mutkassa keho taipuu sisäänpäin, vaikka auto ei kallistu. */
  const istuin={h:[0,.345,-.225],hr:[0,-.20,0],c:[0,.10,0],n:[0,.10,0],R:[.14,.56,.10],L:[-.14,.56,.10],E:[1,-.5,-.25],D:[-1,-.5,-.25],F:[.145,.28,.36],G:[-.145,.28,.36],K:[.35,1,.25],M:[-.35,1,.25],w:[1,1,1,1],o:[0,0,1,0],q:[.55,.55,.10,.10]};
  function asento(b,p,time){
    const o=copy(istuin),v=abs(b.v),n=clamp(b.lean*1.2,-1,1),fast=smooth((v-15)/18);
    const since=b.landed?time-b.landed.time:9,hard=b.landed?sat(b.landed.impact/12):0;
    o.c[2]+=.26*n;o.hr[2]+=.10*n;o.c[0]+=.18*n;o.n[0]+=.42*n*sat(v/8);o.n[2]-=.30*n;
    // Kiihdytys painaa selkänojaan, jarru heittää eteenpäin.
    o.hr[1]-=.08*(b.gas-me.gasAt);o.c[1]+=.10*fast-.05*b.gas*(1-fast)+.22*b.brake*sat(v/6);o.n[1]+=-.08*fast+.10*b.brake;
    const rough=(1-(b.tar??1))*smooth((v-5)/6);o.h[1]+=b.bob*.5;o.c[1]-=b.bob*1.2;o.n[1]+=b.bob*1.4*rough;o.n[2]+=.05*rough*sin(time*19);
    if(b.air){const k=sat(b.air.t/.2);o.h[1]+=.045*k;o.c[1]+=.14*k;o.n[1]-=.12*k}
    else if(since<.6){const k=smooth(since/.05)*(1-smooth((since-.14)/.3))*(.3+.7*hard);o.h[1]-=.03*k;o.hr[1]+=.10*k;o.c[1]+=.40*k;o.n[1]+=.28*k}
    if(b.wobble>.12){const k=smooth((b.wobble-.12)/.6),q=time*13;o.c[2]+=.30*k*sin(q);o.c[0]+=.20*k*cos(q);o.n[2]-=.30*k*sin(q+.6)}
    const rest=1-smooth((v-.5)/2.2);o.n[0]+=.45*sin(time*.55)*rest*smooth(sin(time*.23)*2);o.c[1]+=.02*sin(time*1.7)*rest;
    if(p.pain>0){const k=p.pain**2;o.c[2]+=.3*k*sin(time*21);o.n[1]+=.3*k}
    return o;
  }
  return {osat,kauko,asento,taka:TAKA.z,lepo:[.72,.55],nyokkays:.45,nivel:{o:ratti,a:pylvas,kerroin:2.1},valo:[0,.33,1.1],reppu:0,
    pyorat:[1,-1].flatMap(s=>[{m:'takapyora',o:[s*TAKA.x,TAKA.R,TAKA.z],r:TAKA.R}]).concat([1,-1].map(s=>({m:'etupyora',o:[s*ETU.x,ETU.R,ETU.z],r:ETU.R,etu:1,oma:1}))),
    kadet:s=>[s*.160,ratti[1]+.012,ratti[2]-.012],jalat:s=>[s*.165,.345,.455],
    jaljet:[-TAKA.x,TAKA.x],jalki:.155,pako:[.25,.62,-1.10]};
  })();
