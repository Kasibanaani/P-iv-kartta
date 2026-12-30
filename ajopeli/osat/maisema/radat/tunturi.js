  /* Luminen tunturi: sininen hanki, huurteiset koivut ja lumiset kuuset, matala talviaurinko ja vaaleanpunainen taivaanranta. */
  Maisema.maailmat.tunturi=()=>{
    const lumi=0xf4f1f6,huurre={ala:[0x2d4a52,0x3d5a5c],yla:[0x9fb0c0,0xd9dee8],kauko:[0x7f95a6,0xb6c2d2],lehti:[0x8f7f98,0xa995a8],latva:[0xd3c3d2,0xf0e2e4],kaukolatva:[0xbfb0c4,0xe0d2da]};
    const P=LUONTO0.kaukopuut(huurre),Q=LUONTO0.kaukometsat(huurre);
    // Heinän sijasta hangesta työntyy muutama kuiva varpu.
    const varpu=v=>arpa([5521617,7811243,9910337][v],()=>{
      const s=sheet();for(let i=0;i<5;i++){const a=rand(0,TAU),h=rand(.20,.52),o=[cos(a)*.05,-.04,sin(a)*.05],t=[cos(a)*rand(.08,.24),h,sin(a)*rand(.08,.24)],m=add(mix(o,t,.55),[0,.05,0]),q=[-sin(a)*.013,0,cos(a)*.013];
        s.i.push(s.v(sub(o,q),Y,0x6a5358,.8),s.v(add(o,q),Y,0x6a5358,.8),s.v(m,Y,0x8a6a62,.9),s.v(sub(m,q),Y,0x8a6a62,.9),s.v(add(m,q),Y,0x8a6a62,.9),s.v(t,Y,v===1?0xe8dfe6:0xb08a72,.95))}
      return model(s);
    });
    return {
    luonto:{
      varit:{
        maa:{
          niitty:{valo:[[1,.885,.835],[1,.940,.900]],puoli:[[.745,.730,.875],[.810,.785,.905]],varjo:[[.455,.545,.800],[.525,.605,.840]]},
          metsa:{valo:[.935,.830,.815],puoli:[.625,.650,.800],varjo:[.375,.470,.710]},
          kaukometsa:{valo:[[.36,.42,.47],[.78,.74,.78]],puoli:[[.235,.31,.41],[.52,.56,.68]],varjo:[.205,.290,.440]},
          pelto:{valo:[[1,.885,.835],[1,.940,.900]],puoli:[[.745,.730,.875],[.810,.785,.905]],varjo:[.455,.545,.800]},
          // Tallattu ja hiekoitettu lumi: selvästi hankea tummempi, jotta tie erottuu kaukaa.
          sora:{valo:[.690,.600,.600],puoli:[.470,.440,.530],varjo:[.290,.325,.480]},
          tienpohja:{valo:[.900,.815,.815],puoli:[.640,.640,.775],varjo:[.395,.470,.700]},
          kallio:{valo:[[.560,.470,.500],[.760,.640,.640]],puoli:[[.350,.335,.440],[.470,.440,.540]],varjo:[[.215,.250,.400],[.290,.330,.490]]},
          lumi:{valo:[1,.900,.850],puoli:[.760,.735,.870],varjo:[.470,.550,.800]}
        },
        tie:{
          asfaltti:{valo:[[.500,.465,.515],[.590,.540,.575]],varjo:[[.225,.265,.395],[.280,.315,.445]]},
          kaytava:{valo:[.800,.680,.590],varjo:[.360,.350,.440]},
          paikka:{valo:[.760,.715,.765],varjo:[.350,.405,.590]},
          halkeama:{valo:[.330,.310,.390],varjo:[.170,.200,.310]},halkeamia:.02,
          viiva:{valo:[1,.840,.470],varjo:[.560,.520,.560]},viivat:.80,jalki:[.36,.36,.50]
        },
        vesi:{syva:[.120,.205,.330],vaahto:[.95,.93,.98]}
      },
      metsaraja:[62,104],lumiraja:[900,901],polya:.6,tiheys:.16,vedot:.16,poly:[0xe9e4ee,0xb9b4c4],varjo:{kuusi:1,koivu:.8},
      kuusi:LUONTO0.kuuset({low:0x1f3f49,mid:0x3f6464,top:lumi,raja:.14,peitto:1}),koivu:LUONTO0.koivut({lehti:0x85748e,kulta:0xbfaebf,kulta2:0xf6ecec}),kivi:LUONTO0.kivet(0x595a70,0x7f7d92,lumi,.36,1),
      kaukopuu:P,kaukometsa:Q,heina:varpu,johto:0x3a3648,
      // Aurausviitta näkyy hangen yli.
      reunapaalu:()=>{const s=sheet();s.tube([0,-.3,0],[0,1.95,0],.040,0xe0672c,.026,5);s.tube([0,1.42,0],[0,1.62,0],.046,0xfff6e4,.044,5);return model(s,1)}
    },
    valo:{
      hetket:[{mist:[.795,.725,.820],glow:[1,.770,.640],
        taivas:{ala:[[.865,.690,.770],[1,.740,.580]],keski:[[.590,.655,.830],[.850,.700,.760]],yla:[.265,.405,.650]},
        pilvi:{varjo:[.560,.530,.700],valo:[[.980,.760,.780],[1,.830,.660]]},kansi:{varjo:[.50,.54,.72],valo:[1,.83,.80]}},...Maisema.valo.hetket.slice(1)],
      aurinko:{hehku:[1,.66,.46],kiekko:[1,.95,.82]},pilvetonta:.63,usva:.85,
      vesi:{keski:[[.72,.62,.76],[.10,.15,.28]],yla:[[.40,.52,.76],[.055,.09,.20]],kimallus:[1,.76,.56]},
      // Kevyt lumisade.
      lehdet:[[1,.97,.97],[.90,.93,1],[.9,.95,1]]
    },
    tavarat:{
      // Tunturikämppä: hirsiseinät, lumikatto ja valo ikkunassa. Etuseinä z-suuntaan.
      kota:()=>{
        const s=sheet(),w=3.3,d=2.6,y=2.5;s.box(at0,0,-.6,0,w*2+.3,1.6,d*2+.3,wall.stone);
        for(let i=0;i<9;i++){const c=i&1?0x8a4a3c:0x9c5745;s.box(at0,0,.34+i*.25,0,w*2+(i&1?.34:0),.23,d*2+(i&1?0:.34),c)}
        for(const e of [-1,1])s.tri([e*w,y,-d],[e*w,y,d],[e*w,4.3,0],0x8a4a3c,[e,0,0]);
        gable(s,w,d,y,4.3,lumi,.55,.34);s.box(at0,1.7,4.5,-.7,.62,1.5,.62,wall.stone2);s.box(at0,1.7,5.32,-.7,.78,.18,.78,lumi);
        const f=face(0,w,d);windowOn(s,f,-1.5,1.55,1.15,1.0,1);s.box(f,1.2,1.25,.05,1.05,1.95,.12,0x3f5f66);s.box(f,1.2,.12,.75,1.9,.22,1.3,wall.board);s.box(f,1.2,.28,.75,1.95,.12,1.35,lumi);
        for(const k of [1,3])windowOn(s,face(k,w,d),0,1.6,1.1,1.0,k===1?1:0);return model(s,1);
      },
      puupino:()=>{const s=sheet();for(let r=0;r<5;r++)for(let i=0;i<9-(r&1);i++){const z=-1.36+i*.34+(r&1?.17:0),y=.12+r*.25;s.tube([-.5,y,z],[.5,y,z],.15,0x7a5444,.15,6);for(const e of [-1,1]){const c=pt(at0,e*.505,y,z);for(let k=0;k<6;k++){const a=k*TAU/6,b=a+TAU/6;s.tri(c,[c[0],y+sin(a)*.14,z+cos(a)*.14],[c[0],y+sin(b)*.14,z+cos(b)*.14],(i+r)%3?0xd3a877:0xbf9164,[e,0,0])}}}s.box(at0,0,1.40,0,1.2,.20,3.2,lumi);return model(s,1)},
      // Kivikasa lumihatulla.
      kummeli:()=>model(sculpt([[0,.30,0,.92,.42,.86],[.10,.86,.04,.66,.30,.62],[-.05,1.28,-.02,.50,.24,.46],[.05,1.62,.03,.34,.20,.33],[0,1.92,0,.21,.17,.20]].map(([x,y,z,a,b,c],i)=>bump(el(x,y,z,a,b,c,1),(X,Y,Z)=>.05*sin(X*7+i)*sin(Y*9)*sin(Z*8+i*2),.06)),.105,(c,x,y,z,n)=>tint(tint(0x5d5b72,0x8a879b,smooth(.5+.8*sin(y*7+x*3))),lumi,smooth((n[1]-.52)/.14)),.12),1)
    }};
  };
