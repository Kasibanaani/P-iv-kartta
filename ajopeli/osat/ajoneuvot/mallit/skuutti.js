  /* ---- Sähköskuutti: leveä astinlauta, jämäkkä pystyputki ja paksut pienet renkaat. Lautaa kiertää valoraita. ---- */
  Kulkuneuvot.skuutti=(()=>{
  const R0=.165,Zt=-.56,Ze=.62,juuri=[0,.300,.500];
  const osat=q=>{
    const veista=(ps,h)=>sculpt(ps,h*q),bolt=metal.frame,fin=0x8a8e9b;
    const body=veista([
      // Astinlauta: karhea pinta, raita kuskin värissä ja valo kyljissä.
      box(0,.205,-.030,.112,.036,.420,.030,(x,y,z)=>y>.226&&abs(x)<.090?(((z+9)/.085)%1<.22?0x3f3a48:metal.dark):metal.tank,.02),both(box(.111,.200,-.030,.008,.010,.330,.005,metal.glow)),box(0,.165,-.050,.080,.022,.330,.016,bolt),
      cap(0,.215,.360,...juuri,.052,.050,metal.tank,.03),cap(0,.255,.470,0,.375,.490,.044,.040,bolt,.01),
      // Takapyörän kannatin ja lokasuoja, jossa on valo.
      both(cap(.078,.200,-.400,.085,R0,Zt,.024,.026,bolt)),both(cap(.070,R0,Zt,.100,R0,Zt,.034,.030,fin)),...[-.55,-.15,.25].map(a=>swing(box(0,R0*2+.030,Zt,.066,.012,.050,.010,metal.tank,.02),'x',[0,R0,Zt],-a)),box(0,.345,-.690,.046,.024,.014,.008,metal.red)
    ],.0225);
    const front=veista([
      // Pystyputki, haarukka ja tanko.
      cap(...juuri,0,.700,.440,.036,.033,metal.tank2,.01),cap(0,.700,.440,0,1.060,.386,.033,.028,bolt,.01),cap(0,.640,.449,0,.690,.4415,.044,.044,metal.tank),
      cap(0,.310,.500,0,.400,.560,.040,.034,bolt,.02),both(cap(.020,.395,.560,.082,.350,.590,.026,.026,bolt,.02)),both(cap(.082,.350,.590,.086,R0,Ze,.024,.024,metal.steel,.01)),both(cap(.070,R0,Ze,.104,R0,Ze,.034,.030,fin)),...[-.35,.10,.50].map(a=>swing(box(0,R0*2+.030,Ze,.064,.012,.050,.010,metal.tank,.02),'x',[0,R0,Ze],a)),
      cap(-.290,1.085,.350,.290,1.085,.350,.020,.020,bolt,.01),cap(0,1.050,.386,0,1.090,.352,.030,.028,bolt,.02),both(cap(.170,1.085,.350,.318,1.085,.345,.030,.030,metal.black)),both(cap(.190,1.070,.400,.280,1.072,.395,.010,.010,metal.steel)),
      swing(box(0,1.118,.362,.052,.012,.040,.010,(x,y)=>y>1.120&&abs(x)<.040?metal.glow:bolt),'x',[0,1.118,.362],-.25),box(0,.955,.440,.052,.042,.030,.018,bolt,.01),box(0,.955,.470,.038,.028,.008,.006,metal.lamp)
    ],.0195);
    const wheel=veista([nappularengas({R:R0,W:.052,paksu:.036,palat:16,syva:.010}),cap(-.034,0,0,.034,0,0,.092,.092,metal.rim),cap(-.042,0,0,.042,0,0,.060,.060,bolt),cap(-.056,0,0,.056,0,0,.030,.030,metal.steel),...[0,1,2,3].flatMap(i=>{const a=i*TAU/4;return [-1,1].map(e=>cap(e*.030,sin(a)*.04,cos(a)*.04,e*.030,sin(a)*.09,cos(a)*.09,.012,.014,metal.steel))})],.0165);
    const shiny=c=>c===metal.tank?.7:c===metal.tank2?.55:c===metal.steel||c===fin||c===metal.rim?.65:c===metal.red||c===metal.glow||c===metal.lamp?-.5:.12;
    body.shine=front.shine=shiny;wheel.shine=c=>c===metal.black?.05:shiny(c);
    return q>1?{body:mine(body),front:mine(front),wheel:mine(wheel,0)}:{body:cast0(body,.036),front:cast0(front,.034),wheel:cast0(wheel,.042,0)};
  };
  const kauko=()=>model(sculpt([
    box(0,.21,-.03,.13,.06,.44,.04,C1,.02),cap(0,.24,.40,0,1.06,.38,.055,.045,0x3b3746,.02),cap(-.30,1.08,.35,.30,1.08,.35,.045,.045,0x24222a,.02),...[Zt,Ze].map(z=>cap(-.05,R0,z,.05,R0,z,.15,.15,0x24222a,.01)),
    cap(.05,.98,-.12,.05,.62,.10,.10,.085,0x4a5f86,.04),cap(.05,.62,.10,.04,.32,.10,.075,.07,0x4a5f86,.03),cap(-.06,.98,-.14,-.08,.62,-.10,.10,.085,0x4a5f86,.04),cap(-.08,.62,-.10,-.04,.32,-.20,.075,.07,0x4a5f86,.03),
    cap(0,1.04,-.12,0,1.40,-.02,.17,.20,B1,.06),both(cap(.18,1.46,0,.33,1.22,.10,.075,.065,B1,.04)),both(cap(.33,1.22,.10,.28,1.10,.33,.06,.05,B1,.03)),box(0,1.36,-.27,.12,.17,.09,.05,0x50645c,.03),el(0,1.72,.06,.105,.12,.115,0xeeb68a,.02),el(0,1.80,.04,.12,.10,.13,A1,.02)
  ],.075));
  /* Kuski seisoo: oikea jalka edessä, vasen takana, polvet joustavat. Mutkassa lantio vie painon sisäpuolelle. */
  const seisoo={h:[0,.905,-.105],hr:[-.16,.20,0],c:[.10,.14,0],n:[.06,-.10,0],R:[.23,.905,.29],L:[-.23,.905,.29],E:[.9,-.55,-.35],D:[-.9,-.55,-.35],F:[.030,.292,.10],G:[-.030,.292,-.165],K:[.35,0,1],M:[-.55,0,1],w:[1,1,1,1],o:[0,0,1,0],q:[0,0,.16,.42]};
  function asento(b,p,time){
    const o=copy(seisoo),v=abs(b.v),n=clamp(b.lean*1.3,-1.1,1.1),deep=abs(n)*sat(v/8),fast=smooth((v-12)/14),A=b.air;
    const since=b.landed?time-b.landed.time:9,hard=b.landed?sat(b.landed.impact/12):0;
    o.h[0]+=n*(.03+.09*deep);o.h[1]-=.07*deep;o.hr[2]+=.16*n*deep;o.c[2]+=n*(.08+.22*deep);o.c[0]+=.24*n;o.n[0]+=.40*n*sat(v/7);o.n[2]-=.55*n;o.K[0]+=.5*n;o.M[0]+=.5*n;
    // Vauhdissa kuski kyyristyy tangon taakse, jarrussa paino siirtyy taakse.
    o.h[1]-=.10*fast;o.h[2]-=.05*fast;o.hr[1]+=.30*fast;o.c[1]+=.18*fast;o.n[1]-=.38*fast;
    const pull=b.gas-me.gasAt;o.hr[1]-=.16*clamp(pull,-1,1)*(1-fast);o.h[2]-=.10*b.brake*sat(v/6);o.h[1]-=.05*b.brake*sat(v/6);o.hr[1]+=.10*b.brake*sat(v/6);o.n[1]-=.06*b.brake;
    const rough=(1-(b.tar??1))*smooth((v-4)/5);o.h[1]+=-.05*rough+b.bob*1.5;o.hr[1]+=.10*rough-b.bob*.9;o.c[1]-=b.bob*.8;
    if(A){const left=max(0,A.total-A.t),rise=sat(A.t/.16),big=smooth((A.total-.3)/.5),reach=smooth((.35-left)/.25);
      // Ilmassa polvet nousevat, ennen alastuloa jalat ojentuvat.
      o.h[1]+=(-.13*(1-reach)+.03*reach)*rise*big;o.h[2]-=.05*rise*big;o.hr[1]+=.22*rise*big;o.K[0]+=.5*big;o.M[0]-=.4*big}
    else if(since<.7){const down=smooth(since/.05)*(1-smooth((since-.14)/.28))*(.35+.65*hard);o.h[1]-=.17*down;o.hr[1]+=.36*down;o.c[1]+=.24*down;o.n[1]-=.20*down;o.K[0]+=.6*down;o.M[0]-=.5*down}
    const w=b.wheelie;if(w>.06){const k=smooth(w/.5);o.h[2]-=.12*k;o.h[1]-=.04*k;o.hr[1]-=.30*k;o.n[1]+=.28*k}
    if(b.wobble>.12&&!A){const k=smooth((b.wobble-.12)/.6),q=time*13;o.c[2]+=.45*k*sin(q);o.hr[2]+=.24*k*sin(q+.8);o.c[0]+=.26*k*cos(q);o.n[2]-=.4*k*sin(q);const l=smooth((k-.45)/.3);o.w[3]*=1-l;o.G=mix(o.G,[-.34,.30+.12*sin(q),-.14],l)}
    // Paikallaan vasen jalka on maassa.
    const rest=(1-smooth((v-.5)/2.2))*(A?0:1);
    if(rest>.01){o.G=mix(o.G,[-.20,.098,-.06],rest);o.w[3]*=1-rest;o.M=mix(o.M,[-.3,0,1],rest);o.h[1]-=.055*rest;o.h[0]-=.035*rest;o.hr[1]-=.10*rest;o.n[0]+=.45*sin(time*.55)*rest*smooth(sin(time*.23)*2);o.c[1]+=.02*sin(time*1.7)*rest}
    if(p.pain>0){const k=p.pain**2;o.c[2]+=.4*k*sin(time*21);o.c[1]+=.25*k;o.n[1]+=.3*k}
    return o;
  }
  return {osat,kauko,asento,taka:Zt,lepo:.16,nyokkays:.6,nivel:{o:juuri,a:[0,.76,-.114],kerroin:1},valo:[0,.955,.50],reppu:1,
    pyorat:[{m:'wheel',o:[0,R0,Zt],r:R0},{m:'wheel',o:[0,R0,Ze],r:R0,etu:1}],
    kadet:s=>[s*.245,1.092,.342],jalat:s=>s>0?[.036,.352,.120]:[-.036,.352,-.200],
    jaljet:[0],jalki:.042,pako:null};
  })();
