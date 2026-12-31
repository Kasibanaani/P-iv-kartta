  // Sarjan yhteiset osat. Vain käytössä olevan ajan ja tarkkuuden
  // geometria syntyy. Kevyetkin mallit säilyttävät kattolinjan ja ovet.
  const noki=0x373249,tuhka=0x66546a,kuusi=0x24504d,tiili=0xa94b35;
  function rakenna(nimi,tee){
    function resepti(aika){
      return arkki=>{
        const s=arkki(),t=aika==='tuleva',lahi=arkki!==plainSheet;
        const [w,d,h]=Maa.sarjat['eramaa/'+nimi][aika].mitat;
        const seinat=[0,1,2,3].map(k=>face(k,w-.18,d-.18));
        tee({s,t,lahi,w,d,h,seinat,lista:t?tint(wall.white,tuhka,.35):wall.white});
        return [model(s,1)];
      };
    }
    mallit[nimi]={nyky:resepti('nyky'),tuleva:resepti('tuleva')};
  }

  function pinta(s,b,x,y,w,h,z,c){
    const p=(i,j)=>pt(b,x+i*w/2,y+j*h/2,z);
    s.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,b.z);
  }
  function runko(s,w,d,y,c,sokkeli=.3){
    s.box(at0,0,sokkeli-1,0,2*w-.18,2,2*d-.18,wall.stone2);
    s.box(at0,0,(sokkeli+y)/2,0,2*w-.36,y-sokkeli,2*d-.36,c);
  }
  function ovi(s,f,x,leveys,korkeus,vari,lista){
    const y=.21+korkeus/2;
    s.box(f,x,y,.04,leveys+.24,korkeus+.24,.12,lista);
    pinta(s,f,x,y,leveys,korkeus,.112,vari);
    s.box(f,x+leveys*.34,1.24,.14,.17,.075,.06,wall.dark);
    s.box(f,x,.1,.06,leveys+.3,.22,.24,wall.stone);
  }
  // Räystään, hormin ja peltisaumojen ohuet pinnat eivät katoa kaukana.
  function hormi(s,x,z,r,y,h,c){
    for(const k of [0,1,2,3]){
      const b=face(k,r,r);
      pinta(s,basis(add(b.o,[x,0,z]),b.x,Y,b.z),0,(y+h)/2,r*2,h-y,0,c);
    }
    s.quad([x-r,h,z-r],[x-r,h,z+r],[x+r,h,z+r],[x+r,h,z-r],wall.tar,Y);
    s.box(at0,x,h-.09,z,2*r+.16,.16,2*r+.16,wall.tar);
  }

  // R2:n köynnösten väritys ja kaksisävyiset lehdet. Kasvusto seuraa
  // seinän tasoa ja pysyy karmien ulkopuolella. Sama varsi toimii alaspäin.
  function verso(s,lahi,b,x,y,siirto,korkeus,r){
    const sammal=0x174b40,lehti=0x309a42,silmu=0x8bc641;
    const p=(u,v,z=.128)=>pt(b,x+u,y+v,z);
    if(!lahi){
      s.tri(p(-r,0),p(r,0),p(siirto,korkeus),sammal,b.z);
      return;
    }
    let a=p(-r*.85,0),c=p(r*.85,0);
    const n=Math.ceil(abs(korkeus)*2)+2;
    for(let i=1;i<=n;i++){
      const t=i/n,askel=korkeus/n,k=sin(x+i*3.8),w=r*(1-.57*t);
      const u=siirto*t+.42*w*k,v=korkeus*t;
      const e=p(u-w*.5,v),q=p(u+w*.5,v);
      s.quad(a,c,q,e,tint(sammal,lehti,.32+.21*k),b.z);
      for(const j of [-1,1]){
        const kaari=sin(x+i*2.3+j*1.16),l=j*w*(1+.33*kaari);
        const y0=v-askel*(.64+.24*j*k),nousu=askel*(.31+.89*kaari);
        const tyvi=p(u,y0,.135),latva=p(u+l,y0+nousu,.145);
        const reuna=p(u+.42*l,y0+.42*nousu+.38*w,.166);
        const varjo=p(u+.54*l,y0+.54*nousu-.33*w,.15);
        s.tri(tyvi,reuna,latva,tint(lehti,silmu,.56+.4*j*k),unit(vec(b,j*.63,1,1)));
        s.tri(tyvi,varjo,latva,tint(sammal,lehti,.7+.29*kaari),b.z);
      }
      a=e;c=q;
    }
  }

  // Vanha virkatalo. Pitkä keltainen laudoitus, aumakatto, kaksi piippua.
  rakenna('metsanvartija',({s,t,lahi,w,d,h,seinat,lista})=>{
    const maali=t?0xab8458:0xe0ad4f,katto=t?wall.roof2:0xa24134;
    runko(s,w,d,3.64,maali);
    const a=w+.31,b=d+.33,harja=w-d+.52,y=3.49;
    for(const i of [-1,1]){
      const p=[-a,y,i*b],q=[a,y,i*b],u=[-harja,5.58,0],v=[harja,5.58,0];
      s.quad(p,q,v,u,katto,unit([0,b,2.09*i]));
      s.tri([i*a,y,-b],[i*a,y,b],i===1?v:u,katto,unit([2.09*i,a-harja,0]));
      s.box(at0,0,y-.065,i*b,2*a,.17,.13,lista);
      s.box(at0,i*a,y-.065,0,.13,.17,2*b,lista);
      hormi(s,i*2.12,-.42,.29,4.8,h-(t&&i===1?.26:0),t?tiili:wall.red);
      for(const j of [-1,1])s.box(at0,i*(w-.22),1.97,j*(d-.22),.27,3.4,.27,lista);
      if(lahi)for(let k=1;k<5;k++){
        const l=k/5;
        pinta(s,basis([0,y+2.09*l+.018,i*b*(1-l)],X,Y,Z),0,0,2*(a+(harja-a)*l),.042,0,tint(katto,noki,.38));
      }
    }
    s.box(at0,0,3.5,0,2*a,.28,2*b,wall.tar);
    for(const k of [0,1,2,3]){
      const f=seinat[k],r=k%2?d:w;
      if(lahi)for(let i=1;i<8;i++)pinta(s,f,0,.28+i*.39,2*r-.4,.024,.01,tint(maali,wall.wood,.42));
      for(const x of (k%2?[-1.42,1.42]:[-3.76,-1.78,1.78,3.76]))
        windowOn(s,f,x,1.96,1.19,1.61,t&&x>3?2:!t&&x<0?1:0,lista);
    }
    const f=seinat[0];
    ovi(s,f,0,1.16,2.38,t?wall.tar:kuusi,lista);
    pinta(s,f,0,2.18,.78,.43,.122,wall.glass);
    s.box(f,0,2.87,.17,1.96,.18,.69,katto);
    if(t){
      verso(s,lahi,f,2.74,.22,-.08,3.12,.36);
      verso(s,lahi,f,-4.72,3.46,.77,-1.98,.44);
      verso(s,lahi,seinat[1],0,.24,.4,2.39,.54);
    }
  });


  // Suoniityn harmaantunut heinälato. Päädyn korkea ovi ja leveät tuulilaudat.
  rakenna('suolato',({s,t,lahi,w,d,h,seinat})=>{
    const harmaa=t?0x685968:0x948b87,peite=t?wall.tar:0x73605a;
    const a=w+.26,y=2.52,syvyys=d+.28,nousu=h-y;
    const reuna=h-nousu*(w-.18)/a;
    runko(s,w,d,reuna,harmaa,.2);
    for(const i of [-1,1]){
      const p=[i*a,y,-syvyys],q=[i*a,y,syvyys],u=[0,h,syvyys],v=[0,h,-syvyys];
      s.quad(p,q,u,v,peite,unit([i*nousu,a,0]));
      s.quad(p,q,add(q,[0,-.16,0]),add(p,[0,-.16,0]),noki,[i,0,0]);
      const f=seinat[i===1?0:2];
      s.tri(pt(f,.18-w,reuna,0),pt(f,w-.18,reuna,0),pt(f,0,h,0),harmaa,f.z);
      const b=face(i===1?0:2,w,syvyys);
      for(const j of [-1,1]){
        const k=t&&i===1&&j===-1?.54:1;
        s.quad(pt(b,0,h,.01),pt(b,j*a*k,h-nousu*k,.01),pt(b,j*a*k,h-nousu*k-.19,.01),pt(b,0,h-.19,.01),t?noki:wall.board,b.z);
      }
      pinta(s,f,0,h-.73,.55,.29,.036,wall.dark);
      s.box(f,0,2.8,.05,2*w-.24,.12,.12,wall.tar);
    }
    if(lahi)for(let k=0;k<4;k++){
      const r=(k%2?d:w)-.2;
      for(let i=0;i<13;i++){
        const x=r*(i-6)/6.5;
        pinta(s,seinat[k],x,1.49,r/6.5-.032,2.56,.02,tint(harmaa,i%3?wall.board:noki,.21));
      }
    }
    const f=seinat[0];
    for(const i of [-1,1]){
      pinta(s,f,i*.59,1.39,1.16,2.38,.071,t?0x614448:0x965436);
      for(const y of [.44,2.28])s.box(f,i*.59,y,.102,1.14,.14,.08,wall.board);
      s.box(turn(shift(f,i*.59,1.36,.107),0,0,i*1.09),0,0,0,2.01,.15,.06,wall.board);
    }
    if(t){
      verso(s,lahi,f,-1.72,.12,.22,2.32,.4);
      verso(s,lahi,seinat[1],.64,.2,-.86,2.36,.83);
      verso(s,lahi,f,1.67,2.84,-.68,-1.28,.48);
    }
  });

  // Umpikota. Seinän keskiviiva on monikulmion apoteemi.
  rakenna('kota',({s,t,lahi,w,h,lista})=>{
    const kulma=PI/4,katto=t?wall.roof2:0x3f5753;
    const maali=t?0x76505a:0xac4435;
    const piste=(a,r,y)=>[sin(a)*r/cos(kulma/2),y,cos(a)*r/cos(kulma/2)];
    for(let i=0;i<8;i++){
      const a=i*kulma,k=a-kulma/2,l=a+kulma/2;
      const b=shift(turn(at0,a),0,0,w-.18);
      const seinaY=2.42+(h-.61-2.42)*.4/(w+.22-.4);
      const leveys=2*(w-.18)*Math.tan(kulma/2);
      pinta(s,b,0,-.72,leveys,1.94,0,wall.stone2);
      pinta(s,b,0,(seinaY+.25)/2,leveys,seinaY-.25,0,maali);
      if(lahi)for(let j=1;j<7;j++)pinta(s,b,0,.26+j*.32,leveys-.02,.026,.014,wall.wood);
      const p=piste(k,w+.22,2.42),q=piste(l,w+.22,2.42);
      const u=piste(l,.4,h-.61),v=piste(k,.4,h-.61);
      s.quad(p,q,u,v,i%2?katto:tint(katto,noki,.16),unit([sin(a),1.2,cos(a)]));
      s.quad(p,q,add(q,[0,-.14,0]),add(p,[0,-.14,0]),lista,b.z);
      if(lahi)s.tube(p,v,.043,noki,.04,4);
      if(!i)ovi(s,b,0,1.07,2.03,t?wall.wood:0xe6af59,lista);
      else if(i%2)windowOn(s,b,0,1.57,1.09,.64,t?0:1,lista);
      if(t&&(i===1||i===6))verso(s,lahi,b,.58,.21,-.35,1.07,.26);
      if(t&&i===2)verso(s,lahi,b,.31,2.39,-.56,-1.84,.37);
      if(t&&i===7)verso(s,lahi,b,-.54,2.35,.76,-1.71,.34);
    }
    hormi(s,0,0,.41,h-.86,h,wall.tar);
  });

  // Polun kuivakäymälä. Vinokatto, salmiakkiaukko ja erillinen tuuletusputki.
  rakenna('kaymala',({s,t,lahi,w,d,h,seinat,lista})=>{
    const vari=t?0x49605d:0x3e7975,f=seinat[0];
    runko(s,w,d,2.59,vari,.21);
    for(const i of [-1,1]){
      const x=i*(w-.18),z=d-.18;
      s.tri([x,2.59,-z],[x,2.59,z],[x,2.96,z],vari,[i,0,0]);
      s.box(f,i*.83,1.55,.055,.14,2.77,.12,lista);
    }
    pinta(s,f,0,2.77,2*w-.36,.37,0,vari);
    s.box(turn(basis([0,2.78,.04]),0,.19),0,0,0,2*w+.23,.27,2*d+.43,wall.roof);
    hormi(s,-.68,-.58,.113,2.26,h,wall.tar);
    ovi(s,f,0,1.14,2.18,t?wall.stone2:0xe0ce9b,lista);
    s.quad(pt(f,0,2.18,.12),pt(f,.19,1.99,.12),pt(f,0,1.8,.12),pt(f,-.19,1.99,.12),noki,f.z);
    for(const k of [1,3]){
      const b=seinat[k];
      if(lahi)for(let i=-3;i<=3;i++)pinta(s,b,i*.26,1.39,.042,2.35,.015,tint(vari,noki,.28));
      for(let i=0;i<3;i++)pinta(s,b,.03,2.06+i*.11,.75,.056,.042,noki);
    }
    if(t){
      verso(s,lahi,f,-.71,2.84,.35,-.8,.21);
      verso(s,lahi,seinat[1],-.25,.16,.44,1.98,.42);
    }
  });

  // Pumppaamo. Rappauksen lohkeama paljastaa tiililimityksen.
  rakenna('pumppaamo',({s,t,lahi,w,d,h,seinat,lista})=>{
    const rappaus=t?0xb5a698:0xede2cd,pelti=t?0x425267:0x34628e;
    runko(s,w,d,3.32,rappaus,.23);
    s.box(at0,0,3.36,0,2*w+.33,.28,2*d+.33,wall.tar);
    hormi(s,1.68,-.79,.47,3.23,h,pelti);
    for(const k of [0,1,2,3]){
      const b=seinat[k],r=(k%2?d:w)-.18;
      pinta(s,b,0,.59,2*r,.72,.013,tiili);
      if(lahi){
        for(let j=0;j<(t?10:4);j++){
          const y=.32+j*.18;
          for(let x=.02-r-(j%2)*.23;x<r;x+=.46){
            if(j>=4&&abs(x+.7*sin(j))<r-.35*(10-j))continue;
            const l=max(-r,x),o=min(r,x+.43);
            if(o>l)pinta(s,b,(l+o)/2,y,o-l,.152,.03,tint(tiili,wall.wood,.24+.29*sin(x*9+j)));
          }
          if(j<4)pinta(s,b,0,y+.08,2*r,.019,.035,wall.board);
        }
      }
      const x=k===0?1.04:0;
      pinta(s,b,x,2.1,1.78,1.04,.045,noki);
      if(lahi)for(let j=0;j<5;j++)s.box(b,x,1.73+j*.19,.09,1.77,.078,.09,wall.metal);
    }
    ovi(s,seinat[0],-1.32,1.35,2.29,pelti,lista);
    if(t){
      verso(s,lahi,seinat[0],.08,3.24,.74,-1.82,.61);
      verso(s,lahi,seinat[1],.86,.16,-.46,2.72,.66);
    }
  });

  // Kaaripeltiä metsätyökoneen suojana. Saumat seuraavat koko holvia.
  rakenna('konehalli',({s,t,lahi,w,d,h,seinat})=>{
    const r=w-.08,y=h-r,vari=t?0x5c5963:0x597386,ovi=t?0x97523a:0xdd702d;
    const p=(i,z)=>[r*cos(i*PI/12),y+r*sin(i*PI/12),z];
    s.box(at0,0,y-1.5,0,2*r,3,2*d-.36,wall.stone2);
    for(let i=0;i<12;i++){
      const a=(i+.5)*PI/12,n=[cos(a),sin(a),0];
      const c=t&&(i===2||i===9)?0x905543:tint(vari,noki,i%2*.1);
      s.quad(p(i,-d),p(i,d),p(i+1,d),p(i+1,-d),c,n);
      if(lahi)for(let j=-4;j<=4;j++){
        const z=j*d/5,q=(i,z)=>add(p(i,z),[n[0]*.019,0,0]);
        s.quad(q(i,z),q(i,z+.075),q(i+1,z+.075),q(i+1,z),wall.tar,n);
      }
      for(const e of [-1,1]){
        const z=e*(d-.18);
        s.tri([0,y,z],p(i,z),p(i+1,z),t?0x7a6460:0xa5adb0,[0,0,e]);
      }
    }
    const f=seinat[0];
    pinta(s,f,0,1.99,5.33,3.98,.05,noki);
    for(const i of [-1,1]){
      const x=i*1.27;
      pinta(s,f,x,1.94,2.48,3.74,.072,ovi);
      if(lahi)for(let j=1;j<=5;j++)pinta(s,f,x,.26+j*.54,2.48,.041,.084,tint(ovi,noki,.29));
      pinta(s,f,x,2.67,1.89,.54,.097,wall.glass);
      s.box(f,x,2.67,.12,.077,.54,.07,wall.metal);
      s.box(f,i*.24,1.35,.13,.07,.47,.08,wall.dark);
    }
    if(t){
      verso(s,lahi,f,2.91,.13,-.61,2.98,.71);
      verso(s,lahi,f,2.24,.18,-1.1,1.44,.47);
      verso(s,lahi,f,-3.47,.12,.51,2.26,.42);
      verso(s,lahi,seinat[2],.42,.19,-1,3.57,.95);
    }
  });

  // Pinon päädyt näkyvät pressun alta. Tulevassa yksi halkokerros on poissa.
  rakenna('halkopino',({s,t,lahi,w,d,h,seinat})=>{
    const runko=t?0x554146:0x73482e,puu=t?0xb28c63:0xf2c27b;
    const pressu=t?0x416257:0x356e9a,kerrokset=t?5:6;
    s.box(at0,0,h/2-.41,0,2*w-.26,h+.32,2*d-.36,runko);
    for(const e of [-1,1]){
      const b=seinat[e===1?0:2];
      if(lahi)for(let j=0;j<kerrokset;j++){
        const maara=14-j%2;
        for(let i=0;i<maara;i++){
          const x=(i-(maara-1)/2)*.353,y=.21+.301*j;
          const k=sin(i*4.6+j*1.8),r=.16+.012*k;
          const q=a=>pt(b,x+r*cos(a*PI/3+k),y+r*sin(a*PI/3+k),.022);
          const c=tint(puu,wall.wood,.25+.24*k);
          s.quad(q(0),q(1),q(2),q(3),c,b.z);
          s.quad(q(3),q(4),q(5),q(0),c,b.z);
        }
      }
      else pinta(s,b,0,(h-.19)/2,2*w-.38,h-.37,.015,tint(puu,runko,.22));
      const sivu=seinat[e===1?1:3];
      if(lahi)for(let i=0;i<kerrokset;i++)
        s.box(sivu,0,.21+i*.301,.05,2*d-.31,.256,.16,i%2?wall.board:wall.wood);
      for(const i of [-1,1])s.box(b,i*2.53,h*.41,.04,.12,h*.83,.19,wall.wood);
      s.quad([-w,h-.24,e*d],[w,h-.24,e*d],[w,h,0],[-w,h,0],pressu,unit([0,d,.24*e]));
      const f=face(e===1?0:2,w,d);
      // Pressu riippuu epätasaisesti kahden sidoksen välissä.
      const reunat=t?[.62,.53,.3,.24,.58,.37,.49]:[.56,.31,.42,.46,.39,.31,.65];
      for(let i=0;i<6;i++){
        const x=w*(i/3-1),x1=x+w/3;
        s.quad(pt(f,x,h-.24,0),pt(f,x1,h-.24,0),pt(f,x1,h-reunat[i+1],-.06),pt(f,x,h-reunat[i],-.06),pressu,f.z);
      }
      if(lahi)for(const x of [-1.78,1.78]){
        pinta(s,b,x,(h-.27)/2,.074,h-.27,.08,wall.tar);
        s.quad([x-.04,h-.23,e*d],[x+.04,h-.23,e*d],[x+.04,h,0],[x-.04,h,0],wall.tar,Y);
      }
      s.tri([e*w,h-.24,d],[e*w,h-.24,-d],[e*w,h,0],pressu,[e,0,0]);
    }
    if(t){
      verso(s,lahi,seinat[0],-1.85,h-.24,.43,-1.09,.5);
      verso(s,lahi,seinat[0],1.93,.22,-.41,1.24,.45);
      verso(s,lahi,seinat[2],.67,.21,.56,1.16,.62);
    }
  });
