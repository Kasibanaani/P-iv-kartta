  /* Nykyajan luonto ja irtotavara: kasvit, maan ja tien värit, romut, tolpat, tynnyrit.
     Tulevaisuuden vastine on ajat/tuleva/luonto.js. Mitä sieltä puuttuu, tulee täältä. */
  Ajat.nyky.luonto=(()=>{
  const leaf={low:0x24504d,mid:0x3f6f52,top:0x93a052,gold:0xe9a93c,gold2:0xf6cb5c,rust:0xc9742f,trunk:0x6a4a3f,white:0xe9e1da};
  // Kaukainen puu: pari kartiota. s on arkki, johon piirretään, k laji (0 kuusi, 1 koivu, 2 kelo), o paikka, h korkeus, shade 0–1 vaihtelee sävyä.
  // Samasta puusta leivotaan metsälohkot.
  function kaukopuu(s,k,v,o=[0,0,0],h=1,shade=0){
    const p=(x,y,z)=>[o[0]+x*h,o[1]+y*h,o[2]+z*h],c=(a,b)=>tint(a,b,shade);
    if(k===0){s.tube(p(0,-.03,0),p(0,.50,0),.150*h,c(0x274f4b,0x35604f),.085*h,5);s.tube(p(0,.36,0),p(0,1,0),.112*h,c(0x4d7650,0x6a8552),.003*h,5)}
    else if(k===1){s.tube(p(0,-.03,0),p(0,.42,0),.016*h,leaf.white,.012*h,3);s.tube(p(0,.24,0),p(0,.62,0),.075*h,c(0xc98a34,0xb97431),.180*h,5);s.tube(p(0,.62,0),p(0,.98,0),.180*h,c(0xe8ab40,0xf0c050),.030*h,5)}
    else s.tube(p(0,-.03,0),p(.03,.95,0),.026*h,0x7d6b68,.006*h,3);
  }
  // Kauimmainen metsä vielä karkeampana. Keloja ei piirretä enää.
  const kaukometsa=(s,k,o,h,shade)=>{
    const p=(x,y,z)=>[o[0]+x*h,o[1]+y*h,o[2]+z*h],c=(a,b)=>tint(a,b,shade);
    if(k===0){s.tube(p(0,-.03,0),p(0,.45,0),.135*h,c(0x274f4b,0x35604f),.095*h,4);s.tube(p(0,.45,0),p(0,1,0),.095*h,c(0x46704e,0x638052),.003*h,4)}
    else if(k===1){s.tube(p(0,.10,0),p(0,.58,0),.05*h,c(0xc98a34,0xb97431),.165*h,4);s.tube(p(0,.58,0),p(0,.97,0),.165*h,c(0xe0a53c,0xe6b64c),.03*h,4)}
  };
  return {
  varit:{
    // Viisi autojen maalia.
    autot:[0xb23a2e,0x3f7f8a,0xd9a441,0xcfc6b4,0x55606e],
    // Jokaisella pinnalla kolme sävyä: valo, puolivalo ja varjo. Pareissa on kaksi laikkua, jotka vaihtelevat.
    maa:{
      niitty:{valo:[[.660,.640,.300],[.890,.705,.330]],puoli:[[.405,.460,.290],[.560,.490,.300]],varjo:[[.215,.310,.330],[.285,.330,.350]]},
      metsa:{valo:[.600,.470,.255],puoli:[.330,.345,.245],varjo:[.165,.235,.275]},
      kaukometsa:{valo:[[.38,.42,.27],[.62,.47,.24]],puoli:[[.195,.29,.265],[.32,.33,.24]],varjo:[.135,.215,.275]},
      pelto:{valo:[[.860,.600,.270],[1,.800,.400]],puoli:[[.560,.420,.270],[.720,.555,.320]],varjo:[.345,.330,.345]},
      sora:{valo:[.900,.735,.525],puoli:[.590,.500,.430],varjo:[.330,.335,.390]},
      tienpohja:{valo:[.800,.590,.430],puoli:[.520,.410,.365],varjo:[.295,.275,.330]},
      kallio:{valo:[[.700,.470,.420],[.980,.700,.540]],puoli:[[.420,.350,.420],[.600,.470,.490]],varjo:[[.235,.250,.385],[.330,.330,.460]]},
      lumi:{valo:[1,.860,.760],puoli:[.780,.660,.760],varjo:[.500,.520,.750]}
    },
    // Tien pinnassa kaksi sävyä: valo ja varjo. halkeamia 0–.3, viivat 0–1 (paljonko ajoratamaalauksesta on jäljellä).
    tie:{
      asfaltti:{valo:[[.585,.500,.500],[.690,.580,.545]],varjo:[[.245,.255,.355],[.300,.300,.395]]},
      kaytava:{valo:[.800,.680,.590],varjo:[.360,.350,.440]},
      paikka:{valo:[.500,.430,.460],varjo:[.215,.225,.330]},
      halkeama:{valo:[.330,.275,.330],varjo:[.160,.165,.255]},halkeamia:.1,
      viiva:{valo:[1,.900,.730],varjo:[.560,.545,.640]},viivat:.73
    },
    vesi:{syva:[.170,.290,.370],vaahto:[.96,.86,.80]}
  },
  // Puun varjon leveys maassa: 1 on täysi latva, .3 pelkkä runko.
  varjo:{kuusi:1,koivu:1},
  /* Kasvit ovat yhden korkuisia. v on 0–2 (kolme yksilöä), tulos kolme tarkkuutta lähimmästä alkaen.
     Neljäs, kaukaisin, tehdään kaukopuusta, ellei sitä anneta. arpa(siemen, f) antaa aina samat satunnaisluvut. */
  kuusi:v=>{
    const tiers=6+v,turnBy=v*1.3;
    const crown={c:0,k:0,b:[-.2,-.04,-.2,.2,1.02,.2],f:(x,y,z)=>{
      const a=atan2(z,x),t=(1-y)*tiers,i=floor(t),s=t-i,R=.186*max(0,1-y)**.80*(.44+.56*s)*(1+.20*sin(a*5+i*2.1+turnBy)+.05*sin(a*9-i*3.3));
      return max((hypot(x,z)-R-.006)*.62,-y+.05,y-1);
    }};
    const m=three(()=>[crown,cap(0,-.04,0,0,.12,0,.020,.018,leaf.trunk)],.026,(c,x,y,z,n)=>c||tint(tint(leaf.low,leaf.mid,smooth((n[1]+.25+.12*sin(x*44+y*30)*sin(z*41))/.5)),leaf.top,smooth((n[1]-.42+.16*sin(x*37+y*51))/.26)*.8),.05);
    return m;
  },
  // Syyskoivu: valkoinen runko ja kultaiset lehtipilvet.
  koivu:v=>arpa([2341118863,2570945021,3143776891][v],()=>{
    const knobs=Array.from({length:9},(_,i)=>{const y=.40+.52*i/8,a=i*2.4+v*1.1,r=.115*(1-abs(y-.60)*1.5);return [cos(a)*r,y,sin(a)*r,rand(.075,.115)*(1.15-.55*smooth((y-.6)/.35))]});
    const lean=rand(-.03,.03),leafy=p=>bump(p,(x,y,z)=>.013*sin(x*71+y*23)*sin(y*67-z*31)*sin(z*73+x*19),.014);
    const m=three(()=>[
      ...knobs.map(([x,y,z,r])=>leafy(el(x+lean,y,z,r,r*.88,r,1,.035)))],.0290,(c,x,y,z,n)=>c>1?c:tint(tint(leaf.rust,leaf.gold,smooth((n[1]+.45)/.6)),leaf.gold2,smooth((n[1]-.25+.25*sin(x*40+z*33))/.4)),.06,(s,i)=>{
        const q=k=>[lean*k,-.04+.66*k,0],r=k=>.0160-.0065*k,part=(a,b,c,n)=>s.tube(q(a),q(b),r(a),c,r(b),n);if(i)return part(0,.74,tint(leaf.white,0x4a4246,.16),5-i);
        let k=0;for(const e of [.13,.30,.41,.58,.72]){part(k,e,leaf.white,6);part(e,k=e+.022,0x4a4246,6)}part(k,.95,leaf.white,6);
        s.tube(q(.62),[.09,.56,.03],.007,leaf.white,.004,3);s.tube(q(.56),[-.08,.52,-.04],.007,leaf.white,.004,3);
      });
    return m;
  }),
  // Kelo: paljas harmaa runko oksineen.
  kelo:v=>{
    return [0,1,2,3].map(l=>arpa([298938505,441481343,4070086349][v]+9,()=>{
      const s=sheet(),n=l>2?3:l?4:7;let a=[0,-.03,0],d=unit([rand(-.09,.09),1,rand(-.09,.09)]),r=.024;
      for(let i=0;i<7;i++){
        const b=add(a,mul(d,.13));
        s.tube(a,b,r,tint(0x7a6664,0x9b8580,random()),r*.86,n);
        if(i>1)for(let k=0;k<2;k++){const q=unit([rand(-1,1),rand(-.35,.5),rand(-1,1)]),e=add(b,mul(q,rand(.05,.17)*(1-i*.07)));if(l>2&&k)continue;s.tube(b,e,r*.36,0x8a7470,.0025,3)}
        a=b;r*=.87;d=unit([d[0]+rand(-.11,.11),1,d[2]+rand(-.11,.11)]);
      }
      return model(s,l?0:1);
    }));
  },
  // Kivi: lohkeama, jonka laella on jäkälää.
  kivi:v=>arpa([2068887905,159312831,110781613][v],()=>{
    const cuts=Array.from({length:7},()=>[unit([rand(-1,1),rand(-.3,1),rand(-1,1)]),rand(.33,.47)]);
    const boulder={c:0,k:0,b:[-.62,-.25,-.62,.62,.9,.62],f:(x,y,z)=>{let d=hypot(x/.6,(y-.25)/.62,z/.56)*.56-.56;for(const [n,r] of cuts)d=max(d,(x*n[0]+(y-.25)*n[1]+z*n[2])-r);return d-.016*sin(x*17+v)*sin(y*15)*sin(z*19)}};
    const m=three(()=>[boulder],.062,(c,x,y,z,n)=>tint(tint(0x6f6a7e,0x968a92,smooth(.5+1.4*sin(y*23+x*9))),0xa09a58,smooth((n[1]-.62+.12*sin(x*13+z*11))/.10)*.8),.08);m.push(m[2]);return m;
  }),
  kaukopuu,kaukometsa,
  // Heinätupsu, vilja ja kukkiva horsma.
  heina:v=>arpa([2757713619,1637609649,1604670834][v],()=>{
    const s=sheet(),n=v===1?11:9;
    for(let i=0;i<n;i++){
      const a=rand(0,TAU),r=rand(0,v===1?.26:.16),o=[cos(a)*r,-.05,sin(a)*r],h=v===1?rand(.72,.98):rand(.28,.62)*(v===2?1.25:1),bend=[cos(a)*rand(.05,.22),0,sin(a)*rand(.05,.22)],q=[-sin(a),0,cos(a)],w=v===1?.012:.020;
      const m=add(o,add(mul(bend,.35),[0,h*.6,0])),t=add(o,add(bend,[0,h,0])),up=[0,1,0];
      const lo=v===1?0x875f31:v===2?0x515f3a:0x575c36,hi=v===1?0xc18a42:v===2?0xa84c6a:random()<.5?0x9f8044:0x827c3e;
      const A=s.v(sub(o,mul(q,w)),up,lo,.7),B=s.v(add(o,mul(q,w)),up,lo,.7),C=s.v(sub(m,mul(q,w*.8)),up,tint(lo,hi,.6),.85),D=s.v(add(m,mul(q,w*.8)),up,tint(lo,hi,.6),.85),E=s.v(t,up,hi,.95);
      s.i.push(A,B,D,A,D,C,C,D,E);
      if(v===1){const k=mul(q,.026);s.i.push(s.v(sub(m,k),up,hi,.9),s.v(add(m,k),up,hi,.9),s.v(add(t,[0,.05,0]),up,0xcf9c4e,1))}
    }
    return model(s);
  }),
  // Romut. i 0 lähellä, 1 kaukana. Maali tulee autojen väreistä (A1).
  auto:i=>model(sculpt([box(0,.60,0,.88,.27,2.12,.16,(x,y,z)=>{
        if(z>2.0&&abs(x)>.48&&y>.56&&y<.76)return 0xe9e2cf;if(z<-2.0&&abs(x)>.50&&y>.58&&y<.76)return 0x9c2f2a;if(y<.44)return 0x34303a;return abs(z)>2.02&&abs(x)<.42&&y<.72?0x2b2a33:A1}),
      box(0,1.10,-.22,.74,.32,1.12,.20,(x,y,z)=>y>1.33?A1:abs(x)>.55&&abs(z+.22)<.07?A1:y>.90?0x33405c:A1,.10),
      ...[-1.32,1.32].flatMap(z=>[-.80,.80].map(x=>cap(x-.10*sign(x),.33,z,x+.06*sign(x),.33,z,.33,.33,0x27242c))),...[-1.32,1.32].flatMap(z=>[-.90,.90].map(x=>cap(x-.02*sign(x),.33,z,x,.33,z,.15,.15,0xaab0ba)))],[.085,.20][i]),i?0:1),
  bussi:()=>{const s=sheet();s.box(at0,0,1.62,0,2.5,2.25,10.4,0xd98f3a);s.box(at0,0,.62,0,2.44,.5,10.2,0x4a4450);s.box(at0,0,2.86,0,2.3,.26,10.1,0xf0e4c8);s.box(at0,0,1.15,0,2.56,.18,10.44,0x7a3b34);
      for(const x of [-1,1]){const f=basis([x*1.25,0,0],[0,0,-x],Y,[x,0,0]);for(let i=0;i<7;i++)s.box(f,-4.1+i*1.32,2.05,.02,1.12,.95,.06,i===2&&x>0?wall.board:0x33405c);for(const z of [-3.2,3.3])s.tube([x*1.02,.48,z],[x*1.30,.48,z],.48,0x27242c,.48,12),s.tube([x*1.28,.48,z],[x*1.32,.48,z],.24,0xaab0ba,.24,10)}
      for(const z of [-1,1]){const f=basis([0,0,z*5.2],[z,0,0],Y,[0,0,z]);s.box(f,0,2.0,.02,2.1,1.25,.06,0x33405c);for(const x of [-.9,.9])s.box(f,x,.95,.03,.34,.22,.08,z>0?0xe9e2cf:0x9c2f2a)}return model(s,1)},
  rekka:()=>{const s=sheet();s.box(at0,0,2.1,-1.3,2.62,2.7,8.8,0xe5dcc8);s.box(at0,0,2.1,-1.3,2.66,.35,8.82,0x2f7f78);s.box(at0,0,.66,-1,1.5,.3,9.6,0x34303a);s.box(at0,0,1.75,4.95,2.4,2.4,1.9,wall.red);s.box(at0,0,1.05,5.95,2.42,1.0,.5,wall.red);s.box(at0,0,2.35,5.93,2.1,.95,.06,0x33405c);
      for(const x of [-1,1]){s.box(at0,x*1.21,2.3,5.1,.06,.9,1.1,0x33405c);for(const z of [-4.6,-3.4,5.1])s.tube([x*.95,.5,z],[x*1.32,.5,z],.5,0x27242c,.5,12),s.tube([x*1.30,.5,z],[x*1.34,.5,z],.25,0xaab0ba,.25,10);s.box(at0,x*.9,1.0,6.22,.36,.24,.06,0xe9e2cf)}
      for(const x of [-.65,.65])s.box(at0,x,2.1,-5.73,1.25,2.6,.08,0xd2c6ad);return model(s,1)},
  // Sähkötolppa. Johdot kiinnittyvät korkeudelle 7,86 kohtiin x ±0,95.
  pylvas:()=>{const s=sheet();s.tube([0,-1.2,0],[0,8.1,0],.15,0x7d6353,.10,7);s.box(at0,0,7.55,0,2.1,.14,.14,0x6d5548);for(const x of [-.95,.95])s.tube([x,7.6,0],[x,7.86,0],.06,0xd9e2df,.04,5);s.box(at0,.16,5.3,0,.10,.5,.4,wall.metal);return model(s,1)},
  // on 1 palaa, 0 ei.
  lamppu:on=>{const s=sheet();s.tube([0,-.8,0],[0,5.6,0],.085,0x4b4a58,.055,7);s.tube([0,5.5,0],[0,5.85,-1.35],.05,0x4b4a58,.045,6);s.box(at0,0,5.80,-1.5,.34,.14,.66,0x4b4a58);s.box(at0,0,5.70,-1.52,.26,.09,.52,on?wall.lit:0x6a6a78);return model(s,1)},
  tynnyri:()=>{const s=sheet();s.tube([0,-.1,0],[0,.98,0],.40,0x8f4f38,.40,12);for(const y of [.28,.62,.94])s.tube([0,y,0],[0,y+.05,0],.43,0x6e3a2e,.43,12);for(let i=0;i<12;i++){const a=i*TAU/12,b=(i+1)*TAU/12;s.tri([0,.9,0],[cos(a)*.39,.9,sin(a)*.39],[cos(b)*.39,.9,sin(b)*.39],0xffb04a,Y)}return model(s,1)},
  paali:()=>model(sculpt([swing(bump(ring(0,0,0,.36,.36,.60,0xe0b04c),(x,y,z)=>.012*sin(hypot(x,z)*60)),'z',[0,0,0],PI/2)],.155,(c,x,y,z,n)=>abs(n[0])>.7?tint(0xc58f38,0xf0c868,.5+.5*sin(hypot(y,z)*44)):0xe0b04c),1),
  reunapaalu:()=>{const s=sheet();s.box(at0,0,.45,0,.11,1.1,.09,0xf1ece2);s.box(at0,0,.82,0,.125,.16,.10,0x34303a);s.box(at0,0,.82,.052,.06,.11,.012,0xffb04a);s.box(at0,0,.82,-.052,.06,.11,.012,0xffb04a);return model(s,1)},
  // Kaide metrin mittaisena, venytetään pituuteen.
  kaide:()=>{const s=sheet();for(const [y,h,c] of [[.62,.16,0xb9bec8],[.46,.12,0x8f96a3]])s.box(at0,0,y,.5,.07,h,1.002,c);s.box(at0,0,.10,.02,.09,1.2,.035,0x79808e);return model(s,1)},
  // Lankkuramppi: puolileveys 1, pituus 1, korkeus 1. Muoto on sama kuin törmäyksessä.
  ramppi:()=>{const s=sheet(),n=9;for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,f=t=>pow(t,1.18),c=[0xc08a54,0xb27c49,0xcb9a62][i%3];s.quad([-1,f(a)+.012,a],[1,f(a)+.012,a],[1,f(b)+.004,b-.012],[-1,f(b)+.004,b-.012],c,unit([0,.4,-.3]));for(const x of [-1,1])s.quad([x,-.3,a],[x,-.3,b],[x,f(b),b],[x,f(a),a],0x8a5c3a,[sign(x),0,0])}
    s.quad([-1,-.3,1],[1,-.3,1],[1,1,1],[-1,1,1],0x7a5034,Z);return model(s,1)},
  johto:0x2e2832
  };
  })();
