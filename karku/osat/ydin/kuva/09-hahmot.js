  /* ---- Hahmot. Mittasuhteet Kuuran laskijasta, vaatteet ja olemus Lautturin jäbästä. ---- */
  const cloth={hood:0xebaf49,seam:0xc4812f,dark:0x9a5a26,jeans:0x4a5f86,knee:0x5a7199,cuff:0x8096b8,shoe:0xc8473a,sole:0xf4f0e4,
    skin:0xeeb68a,cheek:0xe39a72,lip:0xb8604c,hair:0x4a2c22,hat:0xb64d29,brim:0x82311f,eye:0x2a2430,pack:0x50645c,strap:0x3a4642,wood:0xd3a062,grip:0x3a3038};
  const folds=(p,k=.004)=>bump(p,(x,y,z)=>k*(sin(y*47+x*30)*.6+sin(y*83-z*41+x*17)*.4),.008);
  const reflect_=s=>{const o=sheet();for(const [a,n,c,k,g] of s.p)o.v([-a[0],a[1],a[2]],[-n[0],n[1],n[2]],c,k,g);o.i.push(...s.i);return o};
  const mine=(s,ink=1)=>{const m=model(s,ink);m.self=1;return m};
  // Varjon kaksonen: lähekkäiset pisteet yhdistetään. Ääriviiva säilyy, kolmioita jää murto-osa.
  function caster(m,s,h){
    const at=new Map(),to=[],p=[],i=[];
    s.p.forEach(([a,n,c,k])=>{const key=a.map(v=>Math.round(v/h)).join();let q=at.get(key);if(q===undefined){at.set(key,q=p.length);p.push([[0,0,0],n,c,k,0,0])}const e=p[q];for(let j=0;j<3;j++)e[0][j]+=a[j];e[5]++;to.push(q)});
    for(const e of p)for(let j=0;j<3;j++)e[0][j]/=e[5];
    for(let j=0;j<s.i.length;j+=3){const [a,b,c]=[to[s.i[j]],to[s.i[j+1]],to[s.i[j+2]]];if(a!==b&&b!==c&&a!==c)i.push(a,b,c)}
    if(!i.length)return m;m.low=model({p,i},0);m.low.self=2;return m;
  }
  const G=.0190,eyeWhite=0xfdfbf6;
  const parts={},cast=(s,h=.034,ink=1)=>caster(mine(s,ink),s,h);
  parts.hips=cast(sculpt([folds(el(0,-.01,-.012,.128,.10,.108,cloth.jeans),.003),both(cap(.05,-.02,0,.085,-.075,.01,.084,.076,cloth.jeans,.03)),
    ring(0,.055,-.004,.118,.016,.018,cloth.grip,.01,.9)],G));
  parts.coat=cast(sculpt([folds(el(0,.055,-.004,.150,.125,.122,(x,y)=>y<-.030?cloth.dark:cloth.hood),.005),
    both(el(.075,.035,.085,.06,.045,.04,cloth.seam,.02)),cut(el(0,-.135,0,.13,.07,.10,cloth.dark),cloth.dark)],G));
  parts.chest=cast(sculpt([folds(el(0,.085,0,.160,.155,.118,cloth.hood),.005),both(el(.108,.165,-.004,.075,.062,.08,cloth.hood,.05)),
    both(el(.055,.12,-.075,.075,.085,.045,cloth.hood,.04)),
    cap(-.066,.225,-.095,.066,.225,-.095,.054,.054,cloth.seam,.04),el(0,.18,-.13,.095,.085,.055,cloth.hood,.035),
    cut(el(0,.262,-.055,.062,.035,.052,cloth.dark),cloth.dark),ring(0,.232,.006,.070,.024,.030,cloth.seam,.02,.95),
    both(cap(.028,.205,.100,.034,.085,.118,.0075,.0075,0xfdf8ee))],G));
  parts.arm=cast(sculpt([folds(cap(0,-.005,0,0,.2,.004,.064,.052,cloth.hood),.005)],G));
  parts.fore=cast(sculpt([folds(cap(0,0,0,0,.165,0,.054,.043,cloth.hood),.004),cap(0,.172,0,0,.196,0,.042,.040,cloth.dark)],G));
  parts.thigh=cast(sculpt([folds(cap(0,-.01,0,0,.30,.004,.082,.064,cloth.jeans),.005),el(0,.30,.026,.053,.056,.048,cloth.knee,.03)],G));
  parts.shin=cast(sculpt([folds(cap(0,0,.002,0,.205,-.004,.065,.058,(x,y)=>y<.05?cloth.knee:cloth.jeans),.005),ring(0,.222,-.004,.050,.015,.026,cloth.cuff,.012)],G));
  parts.boot=cast(sculpt([cap(0,.03,-.012,0,-.02,-.008,.046,.050,cloth.shoe),cap(0,-.034,-.012,0,-.044,.085,.043,.038,cloth.shoe,.04),
    el(0,-.045,.112,.036,.024,.030,cloth.sole,.01),box(0,-.082,.036,.046,.014,.108,.012,cloth.sole,.004),
    ...[0,1,2].map(i=>cap(-.022,.004-.014*i,.030+.022*i,.022,.004-.014*i,.030+.022*i,.0065,.0065,cloth.sole)),cap(0,.045,-.01,0,.065,-.01,.036,.036,cloth.sole)],.0155));
  {const s=sculpt([box(0,.045,.004,.036,.040,.030,.024,cloth.skin),cap(.038,.03,.012,.022,.055,.036,.014,.013,cloth.skin,.01),
    ...[-.024,-.008,.008,.024].map(x=>cap(x,.075,.012,x,.05,.034,.0105,.0105,cloth.cheek,.006)),cap(0,-.012,0,0,.008,0,.034,.033,cloth.skin,.01)],.0130);parts.fist=[mine(s),mine(reflect_(s))]}
  {const s=sculpt([box(0,.04,0,.035,.037,.017,.016,cloth.skin),cap(.034,.026,.004,.062,.058,.012,.0125,.0105,cloth.skin,.012),
    ...[[-.027,.108],[-.009,.122],[.009,.12],[.026,.106]].map(([x,y])=>cap(x,.07,0,x*1.32,y,.004,.0115,.009,cloth.skin,.006)),cap(0,-.012,0,0,.008,0,.034,.033,cloth.skin,.01)],.0130);parts.palm=[mine(s),mine(reflect_(s))]}
  parts.neck=cast(sculpt([cap(0,-.06,0,0,.09,.008,.048,.045,cloth.skin)],.018));
  parts.head=cast(sculpt([
    el(0,.106,-.012,.082,.092,.090,(x,y,z)=>z>.036&&abs(x)>.030&&abs(x)<.066&&y>.044&&y<.076?cloth.cheek:cloth.skin),
    el(0,.050,.016,.062,.048,.060,(x,y,z)=>z>.045&&abs(x)<.028&&abs(y-.034-x*x*12)<.0040?cloth.lip:y<.036&&z>.01?0xd9a07c:cloth.skin,.035),
    el(0,.020,.050,.026,.018,.020,0xd9a07c,.022),el(0,.072,.084,.0135,.0125,.0145,cloth.cheek,.010),
    both(el(.031,.099,.064,.0195,.0165,.0145,eyeWhite)),both(el(.0305,.0985,.0725,.0120,.0136,.0085,cloth.eye)),both(el(.0345,.1040,.0797,.0034,.0036,.003,eyeWhite)),
    both(cap(.015,.1215,.0760,.047,.1265,.062,.0066,.0050,cloth.hair,.003)),
    el(0,.070,-.064,.074,.052,.046,cloth.hair,.012),cap(-.03,.05,-.095,-.038,.012,-.108,.020,.007,cloth.hair,.01),cap(.02,.05,-.097,.03,.006,-.106,.020,.007,cloth.hair,.01),
    ...[[-.044,.055],[.020,.073],[.048,.052]].map(([x,z],i)=>cap(x*.9,.146,z*.98,x+.008,.122-.006*(i&1),z+.008,.0125,.004,cloth.hair,.006)),
    both(el(.072,.090,.004,.014,.044,.030,cloth.hair,.008)),both(el(.083,.080,-.006,.011,.020,.014,cloth.skin,.004))],.0090));
  const rib=(p,k)=>bump(p,(x,y,z)=>.0026*cos(atan2(x,z)*k)*sat((.235-y)*16),.006);
  parts.hat=cast(sculpt([rib(el(0,.150,-.016,.088,.092,.100,cloth.hat),24),el(.004,.226,-.050,.044,.040,.050,cloth.hat,.055),
    rib(ring(0,.146,-.012,.083,.0170,.031,cloth.brim,.006,1.13),24),el(.006,.262,-.066,.034,.032,.034,0xf0d9b0,.004),
    cut(el(0,.066,.012,.082,.072,.115,cloth.hat)),cut(box(0,.0,-.02,.2,.1,.2,.01,cloth.hat))],.0120));
  // Reppu ja hihnat. Maila on kyydissä repussa ja jalan kädessä.
  parts.pack=cast(sculpt([box(0,.075,-.175,.105,.145,.062,.05,cloth.pack),box(0,.02,-.238,.072,.065,.026,.022,0x64796f,.012),cap(-.05,.215,-.175,.05,.215,-.175,.020,.020,cloth.strap,.01),
    both(cap(.075,.205,-.10,.085,.215,.045,.017,.015,cloth.strap)),both(cap(.085,.215,.045,.098,.03,.100,.015,.014,cloth.strap)),both(cap(.095,.14,-.16,.108,.0,-.13,.016,.014,cloth.strap))],.0195));
  parts.bat=cast(sculpt([cap(0,-.03,0,0,.24,0,.0175,.0175,(x,y)=>abs(y*26%1)<.2?0x57484c:cloth.grip),el(0,-.045,0,.028,.016,.028,cloth.grip),
    cap(0,.24,0,0,.46,0,.018,.033,cloth.wood,.02),cap(0,.46,0,0,.80,0,.034,.043,(x,y)=>abs(y-.60)<.018?cloth.shoe:cloth.wood,.02)],.0165));

  /* ---- Zombit: laihat, vinot ja repaleiset. Vaatteiden ja ihon väri tulee värisarjoista. ---- */
  const A1=0xffffff,A2=0xc9c9c9,A3=0x9b9b9b,B1=0xfffffe,B2=0xc4c4c3,C1=0xfffefe,C2=0xd2d1d1,C3=0x9f9e9e,gore=0x5a2f33,bone_=0xe9dfc8,glowEye=0xf6e86a;
  function undead(h){
    const o={},rag=(p,k=.010)=>bump(p,(x,y,z)=>k*(sin(x*53+y*31)*.5+sin(z*47-y*57)*.5),.014);
    const make=(k,q,e=h)=>o[k]=mine(sculpt(q,e),h<.05?1:0);
    make('hips',[rag(el(0,-.01,-.010,.112,.092,.095,B1),.004),both(cap(.048,-.02,0,.082,-.075,.008,.066,.062,B1,.03))]);
    make('coat',[rag(el(0,.055,-.004,.122,.125,.098,(x,y,z)=>y<-.02+.03*sin(x*46)?C2:y<.02+.03*sin(x*46+1)?A3:A1),.006),el(.045,.03,.070,.034,.036,.030,gore,.012)]);
    make('chest',[rag(el(0,.085,0,.142,.148,.102,(x,y,z)=>z>.05&&x<-.02&&y<.09&&y>.0?C2:A1),.005),both(el(.108,.160,-.004,.060,.052,.062,A1,.05)),el(0,.165,-.070,.080,.060,.048,A2,.04),
      both(cap(.02,.215,.040,.075,.200,.030,.018,.014,A2,.01)),el(-.055,.045,.082,.030,.030,.020,gore,.01)]);
    make('arm',[rag(cap(0,-.005,0,0,.2,.004,.050,.038,(x,y,z)=>y>.115+.022*sin(atan2(x,z)*3)?C1:A1),.004)]);
    make('fore',[cap(0,0,0,0,.170,0,.036,.027,C1),cap(0,.05,.02,0,.14,.014,.016,.012,C2,.01),el(.012,.105,-.022,.018,.030,.014,gore)]);
    make('hand',[box(0,.040,0,.030,.034,.014,.013,C1),cap(.028,.026,.004,.056,.056,.030,.0115,.007,C1,.01),
      ...[[-.026,.100],[-.009,.112],[.009,.110],[.025,.098]].flatMap(([x,y])=>[cap(x,.066,0,x*1.5,y-.014,.004,.0105,.008,C1,.006),cap(x*1.5,y-.014,.004,x*1.6,y,.030,.008,.005,C3,.004)])],max(h*.72,.016));
    make('thigh',[rag(cap(0,-.01,0,0,.30,.004,.066,.050,B1),.005)]);
    make('shin',[rag(cap(0,0,.002,0,.18,-.002,.050,.044,(x,y,z)=>y>.13+.030*sin(atan2(x,z)*3+1)?C2:B1),.005),cap(0,.17,0,0,.30,0,.028,.026,C2)]);
    make('boot',[cap(0,.03,-.012,0,-.02,-.008,.036,.044,0x3b343c),cap(0,-.036,-.012,0,-.048,.080,.042,.035,0x3b343c,.04),box(0,-.084,.034,.042,.012,.098,.010,0x5a5058,.004)]);
    make('neck',[cap(0,-.06,-.004,0,.09,.014,.034,.036,C2)]);
    const face=(hair)=>[el(0,.108,-.014,.076,.090,.086,C1),el(0,.040,.022,.050,.040,.052,(x,y,z)=>z>.045&&abs(x)<.030&&abs(y-.036)<.017?(abs(y-.036)<.010&&abs(abs(x*70)%1-.5)<.33?bone_:0x3a1f28):C1,.030),
      el(0,.006,.045,.026,.016,.024,C2,.018),both(el(.030,.098,.066,.022,.020,.014,0x2c2531)),both(el(.030,.097,.0735,.0105,.0105,.0080,glowEye)),
      both(cap(.012,.122,.070,.050,.118,.058,.010,.007,C2,.006)),cap(0,.090,.074,0,.070,.084,.007,.009,C3,.006),both(el(.052,.060,.045,.016,.020,.018,C3,.010)),both(el(.078,.082,-.006,.010,.020,.013,C2,.004)),
      ...(hair===0?[el(0,.150,-.034,.076,.058,.076,0x43353a,.006),...[[-.05,.06],[.01,.074],[.045,.058]].map(([x,z])=>cap(x*.8,.160,z*.8,x,.118,z+.006,.018,.005,0x43353a,.006)),cap(-.04,.09,-.08,-.05,-.01,-.085,.030,.012,0x43353a,.01)]:
      hair===1?[el(.02,.176,-.020,.046,.022,.052,gore,.006),...[0,1,2,3,4].map(i=>cap(-.06+.012*i,.15,-.05-.01*i,-.072+.008*i,.07,-.07-.012*i,.012,.004,0x6d6158,.004))]:
      [el(0,.150,-.016,.082,.060,.088,A2,.004),box(0,.142,.086,.060,.008,.046,.008,A3,.004)])];
    o.heads=[0,1,2].map(i=>mine(sculpt(face(i),h*.62),h<.05?1:0));
    const hand=o.hand;void hand;
    return o;
  }
  const dead=[undead(.0225),undead(.047),undead(.064)];
  // Katkennut kohta: lihaa ja luunpää.
  const stub=mine(sculpt([el(0,0,0,.056,.030,.056,0x8e1420,.01),el(0,.018,0,.036,.022,.036,0x6a0f1a,.01),cap(0,.01,0,0,.055,0,.017,.015,bone_,.006)],.020));

  /* ---- Moottoripyörä: jäbän itse rakentama. Matala runko, ylileveät nappularenkaat, polttomoottorin rinnalla sähköveto takanavassa.
     Vasemmalla akkukanisteri ja oranssi kaapeli, oikealla kaksi lyhyttä putkea. Origo maassa, z eteen. ---- */
  const metal={tank:0x1f8a86,tank2:0xf3e6c4,dark:0x2b2a33,steel:0xb8bcc6,black:0x24222a,seat:0x4a3a3a,rust:0xa86a4a,rim:0xcfae62,red:0xff5a3c,lamp:0xfff1c4,glow:0x7dfbe6,cable:0xff9a3a,frame:0x3b3746,crate:0xe0a63a};
  const wheelR=.330,axleF=.86,axleB=-.70,headAt=[.93,.50],headAxis=[.575,-.38];
  const bikeModel=(()=>{
    const bolt=metal.frame,fin=0x8a8e9b,left=(x,a,b)=>x<0?a:b;
    const body=sculpt([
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
    const front=sculpt([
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
    const wheel=(()=>{
      const W=.188,mid=wheelR-.084,soft=(d,w)=>sat(.5+d/w),lug=(x,y,z)=>{
        // Keskellä vuorottelevat palat, reunoissa isot olkapäänappulat.
        const a=atan2(y,z)/TAU*11,q=abs(x),edge=q>.098,row=edge?a+.5:a+(x<0?.25:-.25)+q*2.2,f=abs(row-Math.floor(row)-.5)*2;
        return soft((edge?.60:.56)-f,.16)*soft(abs(q-.098)-.012,.012)*(edge?1:soft(q-.010,.010));
      };
      const tyre={c:(x,y,z)=>hypot(y,z)>wheelR-.022?0x2f2c36:metal.black,k:0,b:[-W-.01,-wheelR-.01,-wheelR-.01,W+.01,wheelR+.01,wheelR+.01],f:(x,y,z)=>{
        const r=hypot(y,z),crown=.45*x*x,p=abs(x)-W+.052,q=abs(r-mid)-.084+.052,d=hypot(max(p,0),max(q,0))+min(max(p,q),0)-.052;
        return (r>mid?d+crown+.040*(1-lug(x,y,z)):d)*.8;
      }};
      const q=[tyre,swing(ring(0,0,0,.168,.016,.150,metal.rim,.004),'z',[0,0,0],PI/2),cap(-.120,0,0,.120,0,0,.112,.112,fin),cap(-.150,0,0,.150,0,0,.056,.056,metal.steel),swing(ring(-.118,0,0,.086,.014,.018,metal.glow),'z',[-.118,0,0],PI/2)];
      for(let i=0;i<5;i++){const a=i*TAU/5;q.push(cap(0,sin(a)*.10,cos(a)*.10,0,sin(a)*.172,cos(a)*.172,.026,.022,metal.steel,.01))}
      return sculpt(q,.0280);
    })();
    const shiny=c=>c===metal.tank||c===metal.tank2?.55:c===metal.steel||c===fin||c===metal.rim?.65:c===metal.red||c===metal.glow||c===metal.lamp?-.5:.12;
    body.shine=front.shine=shiny;wheel.shine=c=>c===metal.black?.05:shiny(c);
    return {body:cast(body,.050),front:cast(front,.045),wheel:cast(wheel,.075,0)};
  })();

  /* ---- Riippuliidin: kaksi purjepuolikasta kölin ympärillä, paikattu eri kankaista. Origo kölillä, z eteen. ---- */
  const kite=(()=>{
    const span=2.35,n=12,m=5,sail=sheet(),at=(u,v)=>{
      const front=1.42-2.06*u**1.08,back=-1.20+.42*u-.13*abs(sin(u*PI*3))*(1-u*.4)-.18*smooth((u-.8)/.2),chord=front-back;
      return [span*u,.30*sin(PI*min(1,u*.92+.04))-.20*u+.085*chord*sin(PI*v)-.05*sin(u*PI*6)**2*v,front-chord*v];
    };
    const paint=(u,v)=>v<.10?0x3b3746:u>.86?0x1f8a86:u>.30&&u<.46&&v>.45&&v<.82?0xa86a4a:Math.floor(u*5.2)&1?0xf3e6c4:0xd9482c;
    for(const side of [1,-1]){
      const id=(i,j)=>{const u=i/n,v=j/m,p=at(u,v),a=sub(at(min(1,u+.02),v),at(max(0,u-.02),v)),b=sub(at(u,max(0,v-.02)),at(u,min(1,v+.02)));let q=unit(cross(b,a));if(q[1]<0)q=mul(q,-1);return {p:side>0?add(p,[0,.012,0]):p,n:mul(q,side)}};
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        const c=paint((i+.5)/n,(j+.5)/m),k=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>{const q=id(a,b);return sail.v(q.p,q.n,c)});sail.i.push(k[0],k[1],k[2],k[0],k[2],k[3]);
      }
    }
    // Etureunan putki, poikkipuu ja kaksi latta.
    for(let i=0;i<n;i++)sail.tube(at(i/n,0),at((i+1)/n,0),.034,0x3b3746,.034,6);
    sail.tube([0,-.03,.02],add(at(.60,.45),[0,-.05,0]),.022,0xb8bcc6,.018,5);
    for(const u of [.36,.70])sail.tube(add(at(u,.05),[0,-.012,0]),add(at(u,.97),[0,-.012,0]),.011,0xb8bcc6,.011,4);
    const mast=sheet();
    mast.tube([0,1,1.46],[0,1,-1.24],.034,0x3b3746,.030,7);
    for(const s of [-1,1]){mast.tube([s*.20,-.02,.42],[s*.02,1,.10],.024,0xb8bcc6,.024,6);mast.tube([s*.13,-.16,-.50],[s*.02,1,-.02],.022,0xb8bcc6,.022,6)}
    for(const z of [1.2,-1.0])mast.tube([0,1,z],[0,.0,z>0?.42:-.5],.007,0xff9a3a,.007,4);
    return {right:mine(sail),left:mine(reflect_(sail)),mast:mine(mast)};
  })();

