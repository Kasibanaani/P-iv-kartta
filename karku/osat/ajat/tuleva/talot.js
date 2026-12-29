  /* Tulevaisuuden rakennukset. Tässä on vain ne, jotka ovat toisin: muut tulevat nykyajasta (ajat/nyky/talot.js).
     Samat ehdot kuin nykyajassa: pohja Maa.sizes, etuseinä z-suuntaan, sheet on arkki, eikä kolmioita saa olla enempää kuin ehjässä.
     Näkyvä korkeus kirjataan tiedostoon mitat.js, jotta törmäys ja varjo täsmäävät. */
  Ajat.tuleva.talot={
    // Tekninen esimerkki, ei hyväksytty ulkonäkö: katto on romahtanut, seinät ovat eri korkuisia ja ikkunat on laudoitettu.
    talo:sheet=>[0,1].map(v=>{
      const s=sheet(),w=5.2,d=4.4,old=tint(wall.wood,0x5a4a44,.45),f=face(0,w,d),b=face(2,w,d);
      s.box(at0,0,-1.6,0,w*2+.12,4.1,d*2+.12,wall.stone);s.box(at0,0,.52,0,w*2-.5,.18,d*2-.5,wall.dark);
      // Seinä pätkinä: [seinä, kohta, leveys, korkeus]. Reuna on rikki, nurkat seisovat.
      const broken=v?[[0,-3.9,2.6,2.2],[0,3.1,4.2,3.6],[2,-2.6,5.2,3.6],[2,2.6,5.2,1.5],[1,-2.4,4,3.6],[1,2,4.4,2.6],[3,0,8.6,1.8]]
                    :[[0,-3.1,4.2,3.6],[0,2.9,4.6,2.6],[2,-2.6,5.2,1.9],[2,2.6,5.2,3.6],[1,0,8.6,1.6],[3,-2.2,4.4,3.6],[3,2.2,4.4,2.9]];
      for(const [k,x,n,h] of broken){const e=face(k,w,d);s.box(e,x,.5+h/2,-.14,n,h,.28,wall.base);s.box(e,x+n*.28,.5+h+.14,-.14,n*.34,.34,.24,wall.base)}
      for(const x of [-w,w])for(const z of [-d,d])s.box(at0,x*.985,.5+(x*z>0===!v?2.15:1.4),z*.985,.28,x*z>0===!v?4.3:2.8,.28,wall.white);
      // Katon puolikas nojaa takaseinään ja lattiaan, kattotuolit ovat paljaina.
      const lie=turn(basis([v?1.4:-1.4,1.9,-.6]),0,.62,v?.16:-.16);s.box(lie,0,0,0,6.6,.24,4.6,v?wall.roof2:wall.roof);
      for(let i=0;i<4;i++)s.box(turn(basis([-3.6+i*2.4,2.5+.3*(i%2),.4]),0,i%2?-.72:.66,.10-.07*i),0,0,0,.18,.20,5.4,old);
      // Piippu jäi pystyyn.
      s.box(at0,1.7,3.4,-.9,.95,5.8,.95,wall.red);s.box(at0,1.55,6.35,-1.0,.6,.4,.7,wall.red);
      windowOn(s,f,v?3.1:-3.3,2.3,1.5,1.5,2);windowOn(s,b,v?-2.8:2.4,2.3,1.4,1.4,2);
      s.box(f,-.2,.15,.9,2.7,.32,1.7,old);s.box(turn(shift(f,.5,.75,1.5),0,.35,.5),0,0,0,2.6,.12,.5,old);
      for(const [x,z,r,t] of [[-4.2,5.0,.7,.4],[2.6,5.2,.5,1.1],[4.7,-4.6,.8,.2]])s.box(turn(basis([x,r*.24,z]),t,.12,.1),0,0,0,r*1.5,r*.7,r,v?wall.stone2:wall.red);
      return model(s,1);
    }),
    // Kylän kirkko. Vaalea rappaus, katkennut kellotorni ja avoimet kattotuolit.
    kirkko:sheet=>{
      const s=sheet(),far=sheet===plainSheet,[w,d]=Maa.sizes.kirkko;
      const coal=0x373249,ash=0x66546a,brick=0xa94b35,copper=0xe58443,sand=0xfdd490;
      const lime=tint(wall.white,sand,.32),soot=tint(ash,brick,.52);
      const wallTop=6.05,half=w-.08,z0=-d+.08,z1=7.15,mid=(z0+z1)/2;
      // Sokkelin päällä on avoin kirkkosali. Kivijalka jatkuu rinteen sisään.
      s.box(at0,0,-1.6,0,w*2,4.4,d*2,ash);
      s.quad([-half,.61,z0],[half,.61,z0],[half,.61,z1],[-half,.61,z1],coal,Y);
      for(const e of [-1,1]){
        const side=basis([e*half,0,mid],mul(Z,-e),Y,mul(X,e));
        const end=basis([0,0,e>0?z1:z0],mul(X,e),Y,mul(Z,e));
        for(const [f,width] of [[side,z1-z0],[end,2*half]]){
          const l=width/2;
          if(far)s.quad(pt(f,-l,.58,0),pt(f,l,.58,0),pt(f,l,wallTop,0),pt(f,-l,wallTop,0),lime,f.z);
          else s.box(f,0,(wallTop+.58)/2,-.25,width,wallTop-.58,.50,lime);
        }
        // Hiiltynyt seinähirsi ja paljastunut tiili ikkunoiden alla.
        s.box(side,0,wallTop,-.20,z1-z0,.30,.45,coal);
        if(!far){
          const l=(z1-z0)/2;
          s.quad(pt(side,-l,5.78,.045),pt(side,l,5.78,.045),pt(side,l,5.93,.045),pt(side,-l,5.93,.045),copper,side.z);
          const scar=[[-9,1.8],[-8.3,1.2],[-7.6,1.38],[-6.9,.76],[-4.7,.64],[-3.8,1.1],[-3.1,.85],
                      [-1.4,1.65],[-.9,.95],[.6,.72],[3.4,.61],[5.3,1.25],[5.7,.94],[7.2,1.82],[8.1,1.34],[9,2.38]];
          for(let i=1;i<scar.length;i++){
            const [a,h]=scar[i-1],[b,j]=scar[i];
            s.quad(pt(side,a,.59,.018),pt(side,b,.59,.018),pt(side,b,j,.018),pt(side,a,h,.018),i%4?brick:soot,side.z);
          }
          for(const x of [-6.4,-2.15,2.15,6.4]){
            // Holvin sisäreunaan jää valoon vain kapea kaista.
            for(const [r,y,z,c] of [[.79,1.96,.025,soot],[.59,2.12,.045,coal]]){
              const p=(u,v)=>pt(side,x+u,v,z),top=4.55;
              s.quad(p(-r,y),p(r,y),p(r,top),p(-r,top),c,side.z);
              s.tri(p(-r,top),p(r,top),p(0,top+r),c,side.z);
            }
            s.quad(pt(side,x-.78,1.95,.06),pt(side,x+.78,1.95,.06),pt(side,x+.78,2.10,.06),pt(side,x-.78,2.10,.06),sand,side.z);
          }
        }else for(const x of [-6.4,-2.15,2.15,6.4]){
          s.quad(pt(side,x-.65,2,.08),pt(side,x+.65,2,.08),pt(side,x+.65,5,.08),pt(side,x-.65,5,.08),coal,side.z);
        }
      }
      // Harjaa kannattelee kaksi ehjää kattotuolia. Kolmas on murtunut keskeltä.
      for(const [z,e,reach] of [[-9.7,-1,1],[-9.7,1,1],[-4.65,-1,1],[-4.65,1,1],[.3,-1,.38],[.3,1,.67]]){
        const a=[e*5.31,6.02,z],b=[e*5.31*(1-reach),6.02+3.86*reach,z],axis=bone(a,b,Z),length=hypot(...sub(b,a));
        if(far){
          s.quad(pt(axis,-.24,0,0),pt(axis,.24,0,0),pt(axis,.24,length,0),pt(axis,-.24,length,0),coal,Z);
          s.quad(pt(axis,0,0,-.23),pt(axis,0,0,.23),pt(axis,0,length,.23),pt(axis,0,length,-.23),coal,mul(axis.x,e));
        }else s.box(axis,0,length/2,0,.42,length,.44,coal);
      }
      if(far){
        s.quad([0,9.54,-10],[0,9.54,-3.6],[0,10,-3.6],[0,10,-10],coal,X);
        s.quad([-.23,9.8,-10],[.23,9.8,-10],[.23,9.8,-3.6],[-.23,9.8,-3.6],coal,Y);
      }else{
        s.box(at0,0,9.78,-6.8,.46,.42,6.45,coal);
        for(const z of [-9.7,-4.65])s.box(at0,0,7.44,z,6.88,.25,.27,soot);
        const a=[-5.22,6.06,.54],b=[3.78,.73,-1.44],length=hypot(...sub(b,a));
        s.box(bone(a,b,Z),0,length/2,0,.32,length,.38,coal);
        s.box(turn(basis([-1.85,.99,-2.5]),.22,-.075,.07),0,0,0,3.8,.19,7.2,soot);
      }
      // Tornin murtopinta. Mallin nollataso on viisi senttiä törmäyslaatikon pohjan alla.
      const front=10.82,back=5.8,r=2.54,drop=1.04,edge=far?0:.36,top=Maa.korkeudet.kirkko+.05;
      const rim=far?[[-r,9.68],[.55,10.22],[r,top]]:
        [[-r,9.68],[-2.08,9.42],[-1.77,9.7],[-1.1,9.56],[-.66,9.98],[-.18,9.81],[.55,10.22],[.9,10.16],[1.36,10.76],[1.7,10.6],[r,top]];
      for(let i=1;i<rim.length;i++){
        const [a,h]=rim[i-1],[b,j]=rim[i];
        for(const [z,n,offset] of [[front,Z,0],[back,mul(Z,-1),drop]]){
          const left=h-offset,right=j-offset;
          s.quad([a,.57,z],[b,.57,z],[b,right-edge,z],[a,left-edge,z],lime,n);
          if(!far)s.quad([a,left-edge,z],[b,right-edge,z],[b,right,z],[a,left,z],i%3?brick:soot,n);
        }
        s.quad([a,h-drop,back],[b,j-drop,back],[b,j,front],[a,h,front],coal,unit([h-j,b-a,-drop*(b-a)/(front-back)]));
      }
      for(const e of [-1,1]){
        const x=e*r,h=e>0?top:rim[0][1],n=mul(X,e);
        s.quad([x,.57,back],[x,.57,front],[x,h-edge,front],[x,h-edge-drop,back],lime,n);
        if(!far){
          s.quad([x,h-edge-drop,back],[x,h-edge,front],[x,h,front],[x,h-drop,back],soot,n);
          const u=x+e*.035;
          s.quad([u,6.35,7.86],[u,6.35,8.92],[u,8.14,8.92],[u,8.14,7.86],coal,n);
          s.tri([u,8.14,7.86],[u,8.14,8.92],[u,8.67,8.39],coal,n);
        }
      }
      const f=basis([0,0,front]);
      s.quad([-1,.58,10.9],[1,.58,10.9],[1,3.58,10.9],[-1,3.58,10.9],coal,Z);
      const dial=(a,r,z)=>pt(f,r*cos(a),7.8+r*sin(a),z);
      if(far){
        for(let i=0;i<8;i++)s.tri(dial(0,0,.08),dial(i*PI/4,1.23,.08),dial((i+1)*PI/4,1.23,.08),soot,Z);
      }else{
        // Tummunut kehys, kellotaulu ja viisarit säilyvät katkenneen reunan alla.
        s.quad(pt(f,-1.2,.56,.035),pt(f,1.2,.56,.035),pt(f,1.2,3.79,.035),pt(f,-1.2,3.79,.035),soot,Z);
        for(let i=0;i<16;i++){
          const a=i*TAU/16,b=(i+1)*TAU/16;
          for(const [radius,z,c] of [[1.34,.04,coal],[1.14,.065,sand]])s.tri(dial(0,0,z),dial(a,radius,z),dial(b,radius,z),c,Z);
        }
        for(let i=0;i<12;i++){
          const a=i*TAU/12,r=i%3 ? .96 : .83;
          s.quad(dial(a-.055,r,.09),dial(a+.055,r,.09),dial(a+.055,1.1,.09),dial(a-.055,1.1,.09),soot,Z);
        }
        for(const [a,len] of [[2.24,.92],[-.3,.67]]){
          const hand=turn(basis(dial(a,0,.12)),0,0,a);
          s.quad(pt(hand,-.09,-.072,0),pt(hand,len,-.05,0),pt(hand,len,.05,0),pt(hand,-.09,.072,0),coal,Z);
        }
      }
      return [model(s,1)];
    }
  };
