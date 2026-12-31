  /* ---- Moottoripyörä: itse rakennettu. Matala runko, ylileveät nappularenkaat, polttomoottorin rinnalla sähköveto takanavassa.
     Vasemmalla akkukanisteri ja oranssi kaapeli, oikealla kaksi lyhyttä putkea. Origo maassa, z eteen. ---- */
  Kulkuneuvot.pyora=(()=>{
  const wheelR=.330,axleF=.86,axleB=-.70;
  const osat=q=>{
    const veista=(ps,h)=>sculpt(ps,h*q);
    const bolt=metal.frame,fin=0x8a8e9b,left=(x,a,b)=>x<0?a:b;
    const body=veista([
      // Kotelo on hitsattu levyistä: keula leveä, vasen kylki paikattu ruosteisella levyllä.
      swing(box(0,.800,.185,.158,.092,.300,.050,(x,y,z)=>abs(x)<.042?metal.tank2:x<-.10&&z>-.02&&z<.22&&y<.86?metal.rust:metal.tank,.02),'x',[0,.800,.185],.13),
      both(swing(box(.205,.735,.400,.034,.100,.140,.022,(x,y,z)=>z>.500?bolt:y>.780?metal.tank2:z>.375&&abs(y-.70)<.055&&((y-.645)/.037+9)%1<.5?bolt:metal.tank,.015),'y',[.205,.735,.400],-.20)),
      // Matala satula ja lyhyt perä, takarengas jää näkyviin.
      swing(box(0,.785,-.270,.142,.050,.255,.042,metal.seat,.02),'x',[0,.785,-.270],-.08),swing(box(0,.838,-.560,.132,.072,.135,.040,(x,y,z)=>abs(x)<.042?metal.tank2:metal.tank,.03),'x',[0,.838,-.560],-.24),
      box(0,.850,-.700,.124,.022,.020,.010,metal.red),box(0,.790,-.660,.158,.022,.040,.014,bolt),
      // Putkirunko.
      both(cap(.060,.905,.490,.190,.640,.020,.026,.026,bolt)),both(cap(.190,.640,.020,.140,.775,-.580,.026,.024,bolt)),both(cap(.060,.860,.500,.185,.360,.330,.028,.026,bolt)),both(cap(.185,.360,.330,.200,.340,-.160,.028,.030,bolt)),both(cap(.200,.340,-.160,.190,.640,.020,.028,.026,bolt)),
      // Moottori: matala lohko, ripasylinteri ja kopat. Oikealla kytkinkoppa, vasemmalla hehkuva staattori.
      box(0,.450,.080,.170,.140,.215,.045,metal.steel,.02),...[0,1,2,3].map(i=>box(0,.600+.042*i,.120+.012*i,.172,.0130,.135,.010,i&1?fin:bolt)),
      cap(.150,.450,.030,.232,.450,.030,.118,.100,bolt,.01),cap(.225,.450,.030,.244,.450,.030,.066,.060,fin,.004),
      cap(-.150,.450,.030,-.226,.450,.030,.122,.112,bolt,.01),swing(ring(-.232,.450,.030,.080,.022,.024,metal.glow),'z',[-.232,.450,.030],PI/2),cap(-.226,.450,.030,-.250,.450,.030,.046,.040,metal.rim),
      box(0,.285,.060,.150,.020,.230,.014,fin),
      // Akkukanisteri ja kaapeli takanapaan.
      box(-.245,.600,-.300,.062,.098,.135,.026,(x,y,z)=>abs(z+.300)<.022||abs(z+.395)<.016||abs(z+.205)<.016?bolt:metal.crate),box(-.309,.640,-.300,.008,.018,.085,.006,metal.glow),
      cap(-.262,.520,-.420,-.300,.450,-.560,.017,.017,metal.cable,.008),cap(-.300,.450,-.560,-.285,wheelR+.02,-.690,.017,.017,metal.cable,.008),
      // Lyhyet putket oikealla.
      cap(.160,.660,.250,.262,.560,.120,.036,.038,metal.rust,.01),cap(.262,.560,.120,.272,.590,-.180,.040,.042,metal.rust,.01),cap(.272,.590,-.180,.288,.665,-.600,.058,.062,metal.steel,.008),cap(.288,.665,-.600,.289,.674,-.650,.042,.042,metal.black),
      cap(.165,.600,.220,.268,.455,.100,.034,.036,metal.rust,.01),cap(.268,.455,.100,.276,.470,-.180,.038,.040,metal.rust,.01),cap(.276,.470,-.180,.290,.530,-.560,.052,.056,metal.steel,.008),cap(.290,.530,-.560,.291,.538,-.610,.038,.038,metal.black),
      // Rakettimoottori: samaa putkea kuin pakoputket, suutin taaksepäin ja kaksi pantaa kiinni perässä.
      cap(0,.955,-.440,0,.975,-.820,.062,.066,metal.steel,.008),cap(0,.955,-.440,0,.953,-.400,.050,.034,metal.rust,.01),cap(0,.976,-.835,0,.982,-.945,.050,.084,metal.rust,.004),cap(0,.983,-.946,0,.984,-.962,.060,.060,metal.black),
      ...[-.52,-.74].map(z=>box(0,.915,z,.074,.052,.016,.010,bolt,.008)),cap(.058,.930,-.470,.120,.800,-.380,.014,.014,metal.cable,.006),
      // Leveä takahaarukka ja kaksi näkyvää iskunvaimenninta.
      both(cap(.215,.400,-.130,.238,wheelR,axleB,.044,.040,fin)),both(cap(.232,wheelR,axleB-.020,.262,wheelR,axleB-.020,.050,.044,bolt)),
      both(cap(.205,.450,-.500,.165,.760,-.400,.022,.024,metal.steel)),both(cap(.200,.500,-.484,.177,.670,-.430,.040,.040,metal.red-0x2a1a10)),
      both(cap(.200,.365,.050,.300,.365,.050,.022,.026,metal.black))
    ],.0310);
    const front=veista([
      // Paksu ylösalainen haarukka leveän renkaan ympärillä.
      both(cap(.190,wheelR,axleF,.180,.590,.720,.034,.036,metal.steel)),both(cap(.180,.590,.720,.160,.985,.464,.052,.050,(x,y,z)=>y<.645?bolt:y>.705&&y<.790?metal.tank:metal.tank2)),both(cap(.170,wheelR,axleF,.226,wheelR,axleF,.046,.044,bolt)),
      swing(box(0,.790,.592,.200,.026,.052,.016,bolt),'x',[0,.790,.592],.58),swing(box(0,.965,.477,.190,.024,.052,.016,bolt),'x',[0,.965,.477],.58),
      // Lyhyt lokasuoja renkaan päällä.
      ...[-.62,-.22,.18].map(a=>swing(box(0,wheelR+.375,axleF,.166,.017,.088,.014,(x,y,z)=>abs(x)<.042?metal.tank2:metal.tank,.02),'x',[0,wheelR,axleF],a)),both(cap(.160,.690,.760,.186,.560,.752,.016,.016,bolt)),
      // Matala tanko, leveät kahvat ja mittaritaulu.
      cap(-.200,1.020,.440,.200,1.020,.440,.024,.024,bolt,.01),both(cap(.200,1.020,.440,.425,1.030,.300,.022,.022,metal.steel,.01)),both(cap(.300,1.026,.378,.450,1.032,.285,.032,.032,metal.black)),both(cap(.330,1.010,.430,.462,1.015,.345,.034,.026,metal.tank,.01)),
      swing(box(0,1.050,.480,.080,.046,.014,.010,(x,y,z)=>abs(x)<.062&&y>1.022&&y<1.080?metal.glow:bolt),'x',[0,1.050,.480],-.50),
      // Kulmikas valo häkissä: kaksi leveää valopalkkia.
      box(0,.890,.625,.150,.092,.050,.026,bolt),box(0,.932,.676,.124,.030,.020,.012,metal.lamp),box(0,.850,.676,.124,.030,.020,.012,metal.lamp),both(box(.146,.890,.680,.014,.086,.018,.008,fin)),
      swing(box(0,1.020,.585,.130,.062,.012,.010,metal.tank),'x',[0,1.020,.585],.62)
    ],.0285);
    // Rengas on leveä ja litteä: korkeus tulee kumista, vanne jää pieneksi. Nappulat ovat osa muotoa.
    const wheel=veista([nappularengas({R:wheelR,W:.188,paksu:.084}),swing(ring(0,0,0,.168,.016,.150,metal.rim,.004),'z',[0,0,0],PI/2),cap(-.120,0,0,.120,0,0,.112,.112,fin),cap(-.150,0,0,.150,0,0,.056,.056,metal.steel),swing(ring(-.118,0,0,.086,.014,.018,metal.glow),'z',[-.118,0,0],PI/2),
      ...[0,1,2,3,4].map(i=>{const a=i*TAU/5;return cap(0,sin(a)*.10,cos(a)*.10,0,sin(a)*.172,cos(a)*.172,.026,.022,metal.steel,.01)})],.0280);
    const shiny=c=>c===metal.tank?.7:c===metal.tank2?.55:c===metal.steel||c===fin||c===metal.rim?.65:c===metal.red||c===metal.glow||c===metal.lamp?-.5:.12;
    body.shine=front.shine=shiny;wheel.shine=c=>c===metal.black?.05:shiny(c);
    // Vain lähin tarkkuus heittää tarkan varjon.
    return q>1?{body:mine(body),front:mine(front),wheel:mine(wheel,0)}:{body:cast0(body,.050),front:cast0(front,.045),wheel:cast0(wheel,.075,0)};
  };
  const kauko=()=>model(sculpt([
    box(0,.66,.06,.17,.22,.40,.08,C1,.04),box(0,.80,-.42,.13,.08,.28,.05,0x4a3a3a,.03),cap(0,.40,.05,0,.44,-.45,.15,.12,0x3b3746,.04),cap(0,.36,.86,0,.95,.48,.09,.08,0x3b3746,.03),box(0,.90,.62,.15,.09,.07,.03,0xfff1c4,.01),cap(-.36,1.02,.36,.36,1.02,.36,.045,.045,0x24222a,.02),
    ...[.86,-.70].map(z=>cap(-.10,.33,z,.10,.33,z,.31,.31,0x24222a,.01)),
    cap(0,.90,-.24,0,1.28,-.06,.17,.20,B1,.06),both(cap(.18,1.36,-.02,.36,1.10,.12,.075,.065,B1,.04)),both(cap(.36,1.10,.12,.35,1.04,.34,.06,.05,B1,.03)),both(cap(.10,.90,-.20,.25,.74,.22,.10,.085,0x4a5f86,.04)),both(cap(.25,.74,.22,.24,.48,.03,.075,.06,0x4a5f86,.03)),
    box(0,1.22,-.30,.12,.17,.09,.05,0x50645c,.03),el(0,1.60,.09,.105,.12,.115,0xeeb68a,.02),el(0,1.68,.07,.12,.10,.13,A1,.02)
  ],.075));
  // Kuski kyydissä.
  const seat={h:[0,.765,-.215],hr:[0,.28,0],c:[0,.22,0],n:[0,-.12,0],R:[.31,.872,.277],L:[-.31,.872,.277],E:[.9,-.1,-.5],D:[-.9,-.1,-.5],F:[.218,.417,.042],G:[-.218,.417,.042],K:[.35,.4,1],M:[-.35,.4,1],
    w:[1,1,1,1],o:[0,0,1,0],q:[0,0,.12,.12]};
  function asento(b,p,time){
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
  return {osat,kauko,asento,taka:axleB,lepo:.21,nivel:{o:[0,.93,.50],a:[0,.575,-.38],kerroin:1},valo:[0,.890,.72],reppu:1,
    pyorat:[{m:'wheel',o:[0,wheelR,axleB],r:wheelR},{m:'wheel',o:[0,wheelR,axleF],r:wheelR,etu:1,lev:.80}],
    // Kädet ja jalat: s on 1 oikealla ja -1 vasemmalla. Kädet ovat kiinni ohjaimessa, jalat rungossa.
    kadet:s=>[s*.372,1.046,.332],jalat:s=>[s*.262,.500,.050],
    // Renkaanjäljet: sivuetäisyydet ja puolileveys. Pakokaasun paikka.
    jaljet:[0],jalki:.075,pako:[.29,.66,-.68]};
  })();
