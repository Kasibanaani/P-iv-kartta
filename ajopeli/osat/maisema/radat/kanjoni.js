  /* Punainen kanjoni: hiekkakivi, saguarot ja kuiva pensaikko, matala lämmin iltapäivä ja turkoosi taivas. */
  Maisema.maailmat.kanjoni=()=>{
    const hiekkakivi=[0xc4553a,0xdf7a4e,0xe9a677,0xa8432f],kerros=y=>hiekkakivi[floor(y*.62+.35*sin(y*2.1)+40)%4];
    const vihrea={low:0x33584a,mid:0x5c8258,top:0xa2ac66};
    // Saguaro: uurrettu runko ja pari käsivartta, jotka kääntyvät ylös.
    const kaktus=v=>{
      const uurre=(p,x0,z0)=>bump(p,(x,y,z)=>.0065*cos(atan2(x-x0,z-z0)*9),.01),kadet=[[[.17,.34,.70,0]],[[.17,.30,.62,.4],[-.16,.42,.78,-.3]],[[-.17,.36,.66,.2],[.15,.50,.80,-.5]]][v];
      return three(()=>[uurre(cap(0,-.05,0,0,.955,0,.066,.056,1),0,0),...kadet.flatMap(([x,a,b,k])=>{const z=x*k;return [cap(0,a-.05,0,x,a,z,.036,.043,1,.03),uurre(cap(x,a,z,x*1.04,b,z*1.04,.043,.036,1,.03),x,z)]})],.026,
        (c,x,y,z,n)=>tint(tint(vihrea.low,vihrea.mid,smooth((n[1]+.55+.35*sin(atan2(x,z)*9))/.9)),vihrea.top,smooth((n[1]-.35)/.5)),.04);
    };
    // Matala pyöreä pensas.
    const pensas=v=>arpa([91822117,440912371,130988231][v],()=>{
      const l=Array.from({length:7},(_,i)=>{const a=i*2.4+v,r=i?rand(.16,.30):0;return [cos(a)*r,rand(.30,.56)*(i?1:1.15),sin(a)*r,rand(.22,.31)]}),leafy=p=>bump(p,(x,y,z)=>.030*sin(x*31+y*13)*sin(y*29-z*17)*sin(z*33+x*11),.03);
      return three(()=>l.map(([x,y,z,r])=>leafy(el(x,y,z,r,r*.92,r,1,.06))),.052,(c,x,y,z,n)=>tint(tint(0x5d5a40,0x8c8a50,smooth((n[1]+.4)/.7)),0xc9b266,smooth((n[1]-.30+.25*sin(x*17+z*13))/.4)),.08);
    });
    const kaukopuu=(s,k,v,o=[0,0,0],h=1,shade=0)=>{
      const p=(x,y,z)=>[o[0]+x*h,o[1]+y*h,o[2]+z*h];
      if(k===0){const c=tint(0x3f6650,0x5f8558,shade);s.tube(p(0,-.03,0),p(0,.97,0),.064*h,c,.050*h,5);s.tube(p(.16,.32,0),p(.17,.68,0),.040*h,c,.034*h,4);s.tube(p(0,.30,0),p(.16,.34,0),.034*h,c,.036*h,3)}
      else if(k===1){s.tube(p(0,-.06,0),p(0,.46,0),.34*h,tint(0x5d5a40,0x6d6a48,shade),.44*h,5);s.tube(p(0,.46,0),p(0,.86,0),.44*h,tint(0x9a9354,0xb8a45e,shade),.12*h,5)}
      else s.tube(p(0,-.03,0),p(.03,.95,0),.026*h,0x9b7a68,.006*h,3);
    };
    const korsi=v=>arpa([5521617,7811243,9910337][v],()=>{
      const s=sheet();for(let i=0;i<8;i++){const a=rand(0,TAU),h=rand(.18,.42),q=[-sin(a),0,cos(a)],o=[cos(a)*.05,-.04,sin(a)*.05],t=[cos(a)*rand(.10,.28),h,sin(a)*rand(.10,.28)],hi=v===2?0xd98a5a:random()<.5?0xd8b06a:0xb99354;
        s.i.push(s.v(sub(o,mul(q,.018)),Y,0x8a6242,.7),s.v(add(o,mul(q,.018)),Y,0x8a6242,.7),s.v(t,Y,hi,.95))}
      return model(s);
    });
    return {
    luonto:{
      varit:{
        maa:{
          niitty:{valo:[[.905,.545,.350],[.965,.640,.420]],puoli:[[.610,.355,.310],[.680,.410,.335]],varjo:[[.330,.235,.360],[.375,.265,.380]]},
          metsa:{valo:[.80,.55,.33],puoli:[.52,.36,.29],varjo:[.29,.23,.34]},
          kaukometsa:{valo:[[.80,.50,.33],[.90,.58,.38]],puoli:[[.55,.34,.31],[.60,.38,.33]],varjo:[.31,.24,.38]},
          pelto:{valo:[[.860,.600,.270],[1,.800,.400]],puoli:[[.560,.420,.270],[.720,.555,.320]],varjo:[.345,.330,.345]},
          sora:{valo:[1,.800,.590],puoli:[.730,.540,.450],varjo:[.430,.345,.450]},
          tienpohja:{valo:[.90,.62,.45],puoli:[.61,.42,.38],varjo:[.35,.27,.38]},
          kallio:{valo:[[.800,.375,.250],[.955,.520,.335]],puoli:[[.530,.250,.265],[.655,.335,.295]],varjo:[[.270,.170,.315],[.360,.215,.335]]},
          kerrokset:{vaalea:[1,.775,.560],tumma:[.600,.255,.225]},
          lumi:{valo:[1,.860,.760],puoli:[.780,.660,.760],varjo:[.500,.520,.750]}
        },
        tie:{
          asfaltti:{valo:[[.610,.510,.500],[.700,.575,.535]],varjo:[[.275,.255,.355],[.325,.295,.385]]},
          kaytava:{valo:[.800,.680,.590],varjo:[.360,.350,.440]},
          paikka:{valo:[.525,.425,.440],varjo:[.235,.225,.325]},
          halkeama:{valo:[.360,.270,.310],varjo:[.170,.160,.245]},halkeamia:.06,
          viiva:{valo:[1,.885,.690],varjo:[.580,.540,.620]},viivat:.88,jalki:[.62,.36,.27]
        },
        vesi:{syva:[.170,.290,.370],vaahto:[.96,.86,.80]}
      },
      // Kasveja ei maalata kaukaisille rinteille, eikä täällä sada lunta.
      metsaraja:[-900,-800],lumiraja:[900,901],tiheys:.42,vedot:.30,poly:[0xe8ab7c,0x9a5340],varjo:{kuusi:.42,koivu:1.6},
      kuusi:kaktus,koivu:pensas,kivi:LUONTO0.kivet(0xb04c35,0xdd7f55,0xf0b283,.55,.55),kaukopuu,kaukometsa:(s,k,o,h,shade)=>{if(k===0)kaukopuu(s,k,0,o,h,shade)},heina:korsi,
      // Puupaalut, joiden pää on maalattu.
      reunapaalu:()=>{const s=sheet();s.box(at0,0,.42,0,.13,1.0,.13,0xa9744e);s.box(at0,0,.86,0,.145,.20,.145,0xf3ead8);s.box(at0,0,.70,0,.145,.12,.145,0xc23b30);return model(s,1)}
    },
    valo:{
      hetket:[{mist:[.885,.675,.560],glow:[1,.815,.575],
        taivas:{ala:[[.800,.735,.680],[1,.810,.565]],keski:[[.470,.640,.715],[.720,.730,.690]],yla:[.165,.385,.590]},
        pilvi:{varjo:[.720,.560,.560],valo:[[1,.880,.780],[1,.920,.760]]},kansi:{varjo:[.60,.62,.70],valo:[1,.90,.80]}},...Maisema.valo.hetket.slice(1)],
      aurinko:{hehku:[1,.70,.38],kiekko:[1,.97,.82]},pilvetonta:.70,usva:.72,
      lehdet:[[1,.80,.56],[.90,.56,.36],[.62,.72,.95]]
    },
    tavarat:{
      // Kiviportti: kaksi pylvästä ±10,6 metrissä ja kaari niiden päällä. Törmäys on maailmassa (kanjoni.js).
      kaari:()=>model(sculpt([bump(cap(10.7,-2,0,9.6,9.5,0,3.5,2.7,1),(x,y,z)=>.34*sin(y*1.9)+.22*sin(x*1.3+z*1.7+y*.6),.6),bump(cap(-10.7,-2,0,-9.2,10.5,0,3.6,2.9,1),(x,y,z)=>.34*sin(y*1.9+1)+.22*sin(x*1.1+z*1.5-y*.5),.6),
        bump(cap(-8.6,12.1,0,8.8,11.4,0,2.35,2.15,1,2.4),(x,y,z)=>.20*sin(x*.9)+.18*sin(y*2.3),.5)],.62,(c,x,y,z,n)=>tint(kerros(y+.05*x),0xf3bd8b,smooth((n[1]-.55)/.3)*.6),.6),1),
      renkaat:()=>model(sculpt([0,1,2].map(i=>ring(.03*sin(i*3),.17+.34*i,.03*cos(i*4),.42,.19,.17,i===1?0xe9e2d4:0x34303a)),.085),1),
      // Tuuliratas: ristikkotorni ja pyrstö. Lavat pyörivät erikseen.
      tuuliratas:()=>{
        const s=sheet(),r=y=>1.15-.095*y,m=[[1,1],[-1,1],[-1,-1],[1,-1]];
        for(const [a,b] of m)s.tube([a*r(0),-.6,b*r(0)],[a*r(8.7),8.7,b*r(8.7)],.075,0x9a8272,.055,4);
        for(let k=0;k<4;k++){const y=.4+k*2.05,Y2=y+2.05;for(let i=0;i<4;i++){const [a,b]=m[i],[c,d]=m[(i+1)%4];s.tube([a*r(Y2),Y2,b*r(Y2)],[c*r(Y2),Y2,d*r(Y2)],.035,0x8a7466,.035,3);s.tube([a*r(y),y,b*r(y)],[c*r(Y2),Y2,d*r(Y2)],.026,0x8a7466,.026,3)}}
        s.box(at0,0,9,0,.34,.34,.9,0x6a6f7c);s.tube([0,9,-.3],[0,9.05,-2.3],.04,0x8a7466,.03,4);s.quad([0,8.55,-1.7],[0,8.75,-3.0],[0,9.75,-3.0],[0,9.45,-1.7],0xc23b30,X);s.quad([-.01,8.55,-1.7],[-.01,8.75,-3.0],[-.01,9.75,-3.0],[-.01,9.45,-1.7],0xc23b30,[-1,0,0]);
        s.tube([-1.9,-.4,-1.6],[-1.9,1.0,-1.6],1.05,0x8f97a4,1.05,12);s.tube([-1.9,1.0,-1.6],[-1.9,1.03,-1.6],1.05,0x4b7f8c,.02,12);
        return model(s,1);
      },
      tuuliratasPyorii:()=>{
        const s=sheet();for(let i=0;i<14;i++){const a=i*TAU/14,p=(r,t,z)=>[sin(a+t)*r,cos(a+t)*r,z];s.quad(p(.42,-.10,.03),p(.42,.10,-.05),p(1.75,.15,-.09),p(1.75,-.10,.05),i&1?0xd7dbe2:0xb4bac6,Z)}
        for(let i=0;i<14;i++){const p=k=>{const a=k*TAU/14;return [sin(a)*1.25,cos(a)*1.25,-.06]};s.tube(p(i),p(i+1),.022,0x7a6a62,.022,3)}
        s.tube([0,0,-.3],[0,0,.12],.13,0x6a6f7c,.10,8);return model(s,1);
      }
    }};
  };
