  /* Luonto ja irtotavara: kasvit, maan ja tien värit, tolpat, taulut ja puomit. */
  Maisema.luonto=(()=>{
  const leaf={low:0x24504d,mid:0x3f6f52,top:0x93a052,gold:0xe9a93c,gold2:0xf6cb5c,rust:0xc9742f,trunk:0x6a4a3f,white:0xe9e1da};
  // Kaukainen puu: pari kartiota. s on arkki, johon piirretään, k laji (0 kuusi, 1 koivu, 2 kelo), o paikka, h korkeus, shade 0–1 vaihtelee sävyä.
  // Samasta puusta leivotaan metsälohkot.
  const kaukopuut=q=>function(s,k,v,o=[0,0,0],h=1,shade=0){
    const p=(x,y,z)=>[o[0]+x*h,o[1]+y*h,o[2]+z*h],c=(a,b)=>tint(a,b,shade);
    if(k===0){s.tube(p(0,-.03,0),p(0,.50,0),.150*h,c(...q.ala),.085*h,5);s.tube(p(0,.36,0),p(0,1,0),.112*h,c(...q.yla),.003*h,5)}
    else if(k===1){s.tube(p(0,-.03,0),p(0,.42,0),.016*h,leaf.white,.012*h,3);s.tube(p(0,.24,0),p(0,.62,0),.075*h,c(...q.lehti),.180*h,5);s.tube(p(0,.62,0),p(0,.98,0),.180*h,c(...q.latva),.030*h,5)}
    else s.tube(p(0,-.03,0),p(.03,.95,0),.026*h,0x7d6b68,.006*h,3);
  };
  // Kauimmainen metsä vielä karkeampana. Keloja ei piirretä enää.
  const kaukometsat=q=>(s,k,o,h,shade)=>{
    const p=(x,y,z)=>[o[0]+x*h,o[1]+y*h,o[2]+z*h],c=(a,b)=>tint(a,b,shade);
    if(k===0){s.tube(p(0,-.03,0),p(0,.45,0),.135*h,c(...q.ala),.095*h,4);s.tube(p(0,.45,0),p(0,1,0),.095*h,c(...q.kauko),.003*h,4)}
    else if(k===1){s.tube(p(0,.10,0),p(0,.58,0),.05*h,c(...q.lehti),.165*h,4);s.tube(p(0,.58,0),p(0,.97,0),.165*h,c(...q.kaukolatva),.03*h,4)}
  };
  const syksy={ala:[0x274f4b,0x35604f],yla:[0x4d7650,0x6a8552],kauko:[0x46704e,0x638052],lehti:[0xc98a34,0xb97431],latva:[0xe8ab40,0xf0c050],kaukolatva:[0xe0a53c,0xe6b64c]};
  // Nuolenkärki taulun etupintaan: kaksi vinoa palkkia. suunta 1 osoittaa ajajan oikealle.
  function nuolenkarki(s,x,y,z,r,suunta=1){
    for(const e of [-1,1]){const a=[x-suunta*r*.45,y+e*r,z],b=[x+suunta*r*.45,y,z],w=[suunta*r*.75,0,0];s.quad(a,add(a,w),add(b,w),b,0xffd257,[0,0,-1])}
  }
  function taulu(suunta){
    const s=sheet();s.box(at0,0,.35,.05,.10,1.5,.08,0x8a6a4c);s.box(at0,0,1.18,0,1.30,.62,.06,0x2f2b36);
    for(let i=0;i<3;i++)nuolenkarki(s,(-.44+i*.38)*suunta,1.18,-.036,.22,suunta);
    return model(s,1);
  }
  // Kuusi, koivu ja kivi saavat värinsä, joten sama muoto kelpaa muillekin radoille. raja ja peitto: mistä lähtien ja kuinka paljon yläpinta saa latvan värin.
  const kuuset=({low,mid,top,raja=.42,peitto=.8})=>v=>{
    const tiers=6+v,turnBy=v*1.3;
    const crown={c:0,k:0,b:[-.2,-.04,-.2,.2,1.02,.2],f:(x,y,z)=>{
      const a=atan2(z,x),t=(1-y)*tiers,i=floor(t),s=t-i,R=.186*max(0,1-y)**.80*(.44+.56*s)*(1+.20*sin(a*5+i*2.1+turnBy)+.05*sin(a*9-i*3.3));
      return max((hypot(x,z)-R-.006)*.62,-y+.05,y-1);
    }};
    const m=three(()=>[crown,cap(0,-.04,0,0,.12,0,.020,.018,leaf.trunk)],.026,(c,x,y,z,n)=>c||tint(tint(low,mid,smooth((n[1]+.25+.12*sin(x*44+y*30)*sin(z*41))/.5)),top,smooth((n[1]-raja+.16*sin(x*37+y*51))/.26)*peitto),.05);
    return m;
  };
  const koivut=({lehti,kulta,kulta2})=>v=>arpa([2341118863,2570945021,3143776891][v],()=>{
    const knobs=Array.from({length:9},(_,i)=>{const y=.40+.52*i/8,a=i*2.4+v*1.1,r=.115*(1-abs(y-.60)*1.5);return [cos(a)*r,y,sin(a)*r,rand(.075,.115)*(1.15-.55*smooth((y-.6)/.35))]});
    const lean=rand(-.03,.03),leafy=p=>bump(p,(x,y,z)=>.013*sin(x*71+y*23)*sin(y*67-z*31)*sin(z*73+x*19),.014);
    const m=three(()=>[
      ...knobs.map(([x,y,z,r])=>leafy(el(x+lean,y,z,r,r*.88,r,1,.035)))],.0290,(c,x,y,z,n)=>c>1?c:tint(tint(lehti,kulta,smooth((n[1]+.45)/.6)),kulta2,smooth((n[1]-.25+.25*sin(x*40+z*33))/.4)),.06,(s,i)=>{
        const q=k=>[lean*k,-.04+.66*k,0],r=k=>.0160-.0065*k,part=(a,b,c,n)=>s.tube(q(a),q(b),r(a),c,r(b),n);if(i)return part(0,.74,tint(leaf.white,0x4a4246,.16),5-i);
        let k=0;for(const e of [.13,.30,.41,.58,.72]){part(k,e,leaf.white,6);part(e,k=e+.022,0x4a4246,6)}part(k,.95,leaf.white,6);
        s.tube(q(.62),[.09,.56,.03],.007,leaf.white,.004,3);s.tube(q(.56),[-.08,.52,-.04],.007,leaf.white,.004,3);
      });
    return m;
  });
  const kivet=(tumma,vaalea,laki,raja=.62,peitto=.8)=>v=>arpa([2068887905,159312831,110781613][v],()=>{
    const cuts=Array.from({length:7},()=>[unit([rand(-1,1),rand(-.3,1),rand(-1,1)]),rand(.33,.47)]);
    const boulder={c:0,k:0,b:[-.62,-.25,-.62,.62,.9,.62],f:(x,y,z)=>{let d=hypot(x/.6,(y-.25)/.62,z/.56)*.56-.56;for(const [n,r] of cuts)d=max(d,(x*n[0]+(y-.25)*n[1]+z*n[2])-r);return d-.016*sin(x*17+v)*sin(y*15)*sin(z*19)}};
    const m=three(()=>[boulder],.062,(c,x,y,z,n)=>tint(tint(tumma,vaalea,smooth(.5+1.4*sin(y*23+x*9))),laki,smooth((n[1]-raja+.12*sin(x*13+z*11))/.10)*peitto),.08);m.push(m[2]);return m;
  });
  return {
  varit:{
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
  kuusi:kuuset(leaf),
  // Syyskoivu: valkoinen runko ja kultaiset lehtipilvet.
  koivu:koivut({lehti:leaf.rust,kulta:leaf.gold,kulta2:leaf.gold2}),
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
  kivi:kivet(0x6f6a7e,0x968a92,0xa09a58),
  kaukopuu:kaukopuut(syksy),kaukometsa:kaukometsat(syksy),
  // Muiden ratojen rakennusaineet.
  kuuset,koivut,kivet,kaukopuut,kaukometsat,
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
  // Sähkötolppa. Johdot kiinnittyvät korkeudelle 7,86 kohtiin x ±0,95.
  pylvas:()=>{const s=sheet();s.tube([0,-1.2,0],[0,8.1,0],.15,0x7d6353,.10,7);s.box(at0,0,7.55,0,2.1,.14,.14,0x6d5548);for(const x of [-.95,.95])s.tube([x,7.6,0],[x,7.86,0],.06,0xd9e2df,.04,5);s.box(at0,.16,5.3,0,.10,.5,.4,wall.metal);return model(s,1)},
  // on 1 palaa, 0 ei.
  lamppu:on=>{const s=sheet();s.tube([0,-.8,0],[0,5.6,0],.085,0x4b4a58,.055,7);s.tube([0,5.5,0],[0,5.85,-1.35],.05,0x4b4a58,.045,6);s.box(at0,0,5.80,-1.5,.34,.14,.66,0x4b4a58);s.box(at0,0,5.70,-1.52,.26,.09,.52,on?wall.lit:0x6a6a78);return model(s,1)},
  paali:()=>model(sculpt([swing(bump(ring(0,0,0,.36,.36,.60,0xe0b04c),(x,y,z)=>.012*sin(hypot(x,z)*60)),'z',[0,0,0],PI/2)],.155,(c,x,y,z,n)=>abs(n[0])>.7?tint(0xc58f38,0xf0c868,.5+.5*sin(hypot(y,z)*44)):0xe0b04c),1),
  reunapaalu:()=>{const s=sheet();s.box(at0,0,.45,0,.11,1.1,.09,0xf1ece2);s.box(at0,0,.82,0,.125,.16,.10,0x34303a);s.box(at0,0,.82,.052,.06,.11,.012,0xffb04a);s.box(at0,0,.82,-.052,.06,.11,.012,0xffb04a);return model(s,1)},
  // Kaide metrin mittaisena, venytetään pituuteen.
  kaide:()=>{const s=sheet();for(const [y,h,c] of [[.62,.16,0xb9bec8],[.46,.12,0x8f96a3]])s.box(at0,0,y,.5,.07,h,1.002,c);s.box(at0,0,.10,.02,.09,1.2,.035,0x79808e);return model(s,1)},
  // Mutkataulu: kolme nuolta kaarteen suuntaan. Ajaja tulee −z-suunnasta. O kääntyy oikealle, V vasemmalle.
  nuoliO:()=>taulu(1),nuoliV:()=>taulu(-1),
  // Suljettu haara: puolileveys 1, venytetään tien leveyteen. Raidat ja jalat.
  puomi:()=>{const s=sheet();for(const y of [1.05,.62])for(let i=0;i<8;i++)s.box(at0,-.875+i*.25,y,0,.25,.24,.07,i&1?0xf1ece2:0xb23c30);for(const x of [-.86,0,.86]){s.box(at0,x,.55,.09,.035,1.5,.10,0x8a6a4c);s.box(at0,x,-.02,0,.05,.12,1.1,0x7a5c46)}return model(s,1)},
  puominuoli:()=>{const s=sheet();s.box(at0,0,1.62,-.02,2.5,.62,.07,0x2f2b36);for(let i=0;i<4;i++)nuolenkarki(s,-.80+i*.55,1.62,-.062,.22);return model(s,1)},
  johto:0x2e2832
  };
  })();
