  /* Tuhkatuuli. Rakennukset korvaavat ehjät samoilla paikoilla. Mallin nollataso on
     viisi senttiä törmäyslaatikon pohjan alla. Ylin kohta on sama kummassakin tarkkuudessa. */
  {
    const coal=0x373249,ash=0x66546a,brick=0xa94b35,copper=0xe58443,sand=0xfdd490;
    const lime=tint(wall.white,sand,.32),soot=tint(ash,brick,.52),dark=tint(coal,0x140e1a,.36);
    const topOf=type=>Maa.korkeudet[type]+.05;

    // Suorakaide julkisivun omassa koordinaatistossa.
    function panel(s,f,x,y,w,h,z,c){
      const p=(u,v)=>pt(f,x+u*w/2,y+v*h/2,z);
      s.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,f.z);
    }
    // Kaukana kaksi ristikkäistä pintaa säilyttää palkin siluetin myös päädystä.
    function beam(s,far,a,b,width,c=coal,pole=Z){
      const f=bone(a,b,pole),length=hypot(...sub(b,a)),r=width/2;
      if(!far)s.box(f,0,length/2,0,width,length,width,c);
      else for(const n of [f.x,f.z]){
        const v=mul(n,r);
        s.quad(sub(a,v),add(a,v),add(b,v),sub(b,v),c,n===f.x?f.z:f.x);
      }
    }
    // Sokkelin päälle jää neljä seinää ja avoin sisätila. Kapea sisennys jättää
    // listoille ja karmeille tilan törmäysrajan sisäpuolelle.
    function shell(make,type,y,color=wall.base){
      const s=make(),far=make===plainSheet,[hw,hd]=Maa.sizes[type],w=hw-.12,d=hd-.12;
      const faces=[0,1,2,3].map(k=>face(k,w,d));
      if(!far)s.box(at0,0,-1.45,0,2*hw,3.8,2*hd,ash);
      for(let k=0;k<4;k++){
        const f=faces[k],r=k%2?d:w;
        if(far){
          panel(s,face(k,hw,hd),0,-1.45,2*r+.24,3.8,0,ash);
          panel(s,f,0,(y+.44)/2,2*r,y-.44,0,color);
        }else{
          s.box(f,0,(y+.44)/2,-.14,2*r-(k%2?.56:0),y-.44,.28,color);
          panel(s,f,0,.50,r*2,.12,.025,lime);
          panel(s,f,0,y-.12,r*2,.24,.028,coal);
        }
      }
      s.quad([-w,.46,d],[w,.46,d],[w,.46,-d],[-w,.46,-d],dark,Y);
      return {s,far,w,d,faces,top:topOf(type)};
    }
    // Rappaus on irronnut eniten nurkasta. Viisteet piirtyvät myös viistosta katsottuna.
    function scar(s,f,r,dir,h=1.6){
      const edge=[[-1,.66],[-.83,.24],[-.69,.34],[-.58,.12],[-.13,0],[.32,.08],[.38,.22],
                  [.53,.11],[.71,.26],[.75,.54],[.84,.49],[.89,.81],[1,1]];
      const p=(u,t)=>pt(f,dir*r*u,.57+t*h,.015);
      for(let i=1;i<edge.length;i++){
        const [u,a]=edge[i-1],[v,b]=edge[i];
        if(!a||!b)s.tri(p(u,0),p(v,0),a?p(u,a):p(v,b),brick,f.z);
        else s.quad(p(u,0),p(v,0),p(v,b),p(u,a),brick,f.z);
      }
      for(const [u,t] of [[.86,.19],[.71,.12],[-.88,.18]])panel(s,f,u*r*dir,.57+t*h,.38,.12,.023,soot);
      s.tri(p(.53,.40),p(.56,.29),p(.59,.38),brick,f.z);
    }
    function opening(s,far,f,x,y,w,h,trim=lime){
      if(!far){
        panel(s,f,x,y,w+.28,h+.28,.035,trim);
        panel(s,f,x,y,w+.06,h+.06,.05,soot);
        panel(s,f,x,y-h/2-.08,w+.36,.13,.09,sand);
      }
      panel(s,f,x,y,w,h,.075,dark);
    }

    // Köynnös nousee sokkelilta tai valuu aukon reunalta. Lehdet taittuvat
    // valoon seinän 12 cm syvennyksessä. Kaukomalliin jää vain tumma hahmo.
    function ivy(s,far,f,x,y,dx,h,r,n){
      const moss=0x174b40,leaf=0x309a42,bud=0x8bc641;
      const p=(u,v,z=.101)=>pt(f,x+u,y+v,z);
      if(far){
        if(abs(h)>2)s.tri(p(-r,0),p(r,0),p(dx,h),moss,f.z);
        return;
      }
      let a=p(-r*.85,0),b=p(r*.85,0);
      for(let i=1;i<=n;i++){
        const t=i/n,q=h/n,k=sin(x+3.8*i),w=r*(1-.57*t);
        const u=t*dx+.42*w*k,v=t*h,c=p(u-.5*w,v),d=p(u+.5*w,v);
        s.quad(a,b,d,c,tint(moss,leaf,.32+.21*k),f.z);
        for(const e of [-1,1]){
          const j=sin(x+i*2.3+e*1.16),l=e*w*(1+.33*j);
          const o=v-q*(.64+.24*e*k),rise=q*(.31+.89*j);
          const root=p(u,o,.105),tip=p(u+l,o+rise,.116);
          const edge=p(u+.42*l,o+.42*rise+.38*w,.119);
          const shade=p(u+.54*l,o+.54*rise-.33*w,.112);
          s.tri(root,edge,tip,tint(leaf,bud,.56+.4*k*e),unit(vec(f,e*.63,1,1)));
          s.tri(root,shade,tip,tint(moss,leaf,.7+.29*j),f.z);
        }
        a=c;b=d;
      }
    }

    // Repaleinen peltivaippa. Myös harvemmassa kehässä on sama korkein kärki.
    function tornTank(s,far,r,bottom,top,drops,paint){
      const step=far?2:1,angle=i=>TAU*i/drops.length;
      const p=(i,y)=>[sin(angle(i))*r,y,cos(angle(i))*r];
      for(let i=0;i<drops.length;i+=step){
        const j=i+step,h=top-drops[i],q=top-drops[j%drops.length];
        const a=angle((i+j)/2),normal=[sin(a),0,cos(a)];
        s.quad(p(i,bottom),p(j,bottom),p(j,q-.29),p(i,h-.29),paint,normal);
        s.quad(p(i,h-.29),p(j,q-.29),p(j,q),p(i,h),i%3?soot:brick,normal);
        if(!far){
          const edge=mul(normal,.018);
          s.tri(add(p(i,h-.29),edge),add(p(j,q-.29),edge),add(p(i,max(bottom,h-(i%3?.67:1.04))),edge),soot,normal);
        }
      }
    }

    Ajat.tuleva.talot={
      varit:[brick,tint(sand,copper,.27),tint(ash,lime,.47),tint(lime,ash,.16)],
      // Harjan toinen pää on pudonnut. Piippu, ullakon ikkuna ja jyrkät
      // kattotuolit erottuvat vielä pitkän matkan päästä.
      talo:sheet=>[0,1].map(v=>{
        const y=3.85,{s,far,w,d,faces,top}=shell(sheet,'talo',y),dir=v?-1:1;
        const end=faces[v?3:1],peak=top-.18;
        s.tri(pt(end,-d,y,0),pt(end,d,y,0),pt(end,0,peak,0),wall.base,end.z);
        opening(s,far,end,0,4.87,1.05,1.13);
        for(let k=0;k<4;k++){
          const f=faces[k];
          if(!far)scar(s,f,k%2?d:w,k<2?dir:-dir,k%2?1.26:1.75);
          for(const x of k===0?[-3.29,3.08]:k===2?[-2.8,2.4]:[-1.69,1.69])
            opening(s,far,f,x,2.19,k%2?1.26:1.46,1.52);
        }
        opening(s,far,faces[0],-.2,1.61,1.28,2.32);
        ivy(s,far,faces[0],3.64*dir,.44,v?1.81:-.72,v?2.84:3.24,1.01,6);
        ivy(s,far,faces[0],-2.37*dir,.44,-1.46*dir,v?1.48:.85,1.17,3);
        ivy(s,far,end,.51*dir,4.27,.31*dir,-1.9,.76,3);
        ivy(s,far,faces[v?1:3],-2.81*dir,.44,.94*dir,2.51,1.01,4);
        ivy(s,far,faces[2],1.8*dir,y,.46*dir,-1.39,.7,2);
        for(const x of [w-.15,.68,-3.9])for(const e of [-1,1]){
          const a=[x*dir,y-.05,e*(d-.11)],b=[x*dir,peak,0];
          beam(s,far,a,mix(a,b,x<0?(e>0?.46:.23):1),.32,coal,X);
        }
        // Piippu jää plainSheetin pienten laatikoiden karsintarajan alle.
        if(far){
          panel(s,basis([1.7,0,-.9]),0,(top+y)/2,.85,top-y,0,brick);
          panel(s,basis([1.7,0,-.9],Z,Y,X),0,(top+y)/2,.85,top-y,0,brick);
        }else s.box(at0,1.7,(top+.4)/2,-.9,.85,top-.4,.85,brick);
        if(!far){
          s.box(at0,1.58,top-.44,-.9,.98,.15,1,soot);
          s.box(at0,dir*2.7,peak-.03,0,4.68,.29,.32,coal);
          for(const e of [-1,1]){
            s.box(at0,0,y-.04,e*(d-.11),2*w,.24,.30,coal);
            s.box(at0,e*(w-.12),y-.09,0,.26,.22,2*d,soot);
            for(const z of [-d,d])s.box(at0,e*w*.982,2.13,z*.978,.27,3.36,.27,lime);
          }
          // Toinen kattolape on vajaana, toinen rojahtanut sisään.
          const a=[dir*(w-.3),y,-d+.15],b=[dir*.66,y,-d+.15];
          const rise=[0,(peak-y)*.57,(d-.15)*.57];
          s.quad(a,b,add(b,mul(rise,.64)),add(a,rise),soot,unit([0,d,y-peak]));
          beam(s,false,[dir*.68,peak-.14,0],[-dir*3.48,.57,1.66],.31,coal);
          beam(s,false,[-dir*3.93,y,3.94],[-dir*3.93,.56,-2.61],.25,soot,X);
          s.box(turn(shift(faces[0],-.2,1.06,.09),0,0,dir*.15),0,0,0,1.4,.29,.05,soot);
          for(const x of [dir*.68,dir*(w-.15)])s.box(at0,x,4.97,0,.18,.19,4.69,coal);
        }
        return model(s,1);
      }),

      // Neljännestä kerroksesta on jäljellä toinen pääty, murtunut seinä
      // ja tyhjän ylimmän välipohjan yli kaatuneita palkkeja.
      kerros:sheet=>[0,1].map(v=>{
        const y=9.62,{s,far,w,d,faces,top}=shell(sheet,'kerros',y),dir=v?-1:1;
        for(let k=0;k<4;k++){
          const f=faces[k],r=k%2?d:w;
          if(!far){
            scar(s,f,r,k<2?dir:-dir,k%2?2.36:1.55);
            for(const a of [3.39,6.49])panel(s,f,0,a,2*r,.16,.03,soot);
          }
          for(let row=0;row<3;row++)for(let i=0;i<(k%2?1:6);i++){
            const x=k%2?0:-9.4+i*3.75,h=1.95+row*3.1,door=!k&&!row&&i===2;
            opening(s,far,f,x,door?1.69:h,k%2?1.26:1.75,door?2.47:1.64,soot);
            if(far||door)continue;
            if((row*2+i+k+v)%5===0){
              const side=i%2?1:-1;
              s.tri(pt(f,x-.54*side,h+.82,.09),pt(f,x+.55*side,h+.82,.09),pt(f,x+.55*side,h+.45,.09),ash,f.z);
            }
            // Repeytynyt parvekekaide roikkuu julkisivua vasten.
            if(k===0&&row&&(i===3||i===(v?0:5))){
              const bar=turn(shift(f,x,h-.91,.092),0,0,(i===3?-.17:.26)*(row===1?1:-.42));
              panel(s,bar,0,-.08,2.52,.62,0,brick);
              panel(s,bar,0,.24,2.66,.08,.008,coal);
              for(const u of [-1.17,0,1.17])panel(s,bar,u,-.09,.06,.59,.012,copper);
            }
          }
        }
        s.quad([-w,y,d],[w,y,d],[w,y,-d],[-w,y,-d],coal,Y);
        for(const e of [-1,1]){
          const f=faces[e>0?0:2],u=e*dir;
          ivy(s,far,f,8.3*u,.44,-1.74*u,6.42,1.58,9);
          ivy(s,far,f,7.38*u,.44,-3.2*u,1.73,1.61,4);
          ivy(s,far,f,-4.03*u,y,-1.27*u,-3.93,1.26,6);
          ivy(s,far,f,-5.08*u,y,-1.92*u,-1.75,1.04,3);
          ivy(s,far,faces[e>0?1:3],-3.77*u,.44,2.85*u,4.3,1.38,6);
        }
        // Yhtenäinen murtoreuna jatkuu päädyn ympäri.
        const end=faces[v?3:1];
        for(const e of [-1,1]){
          const f=faces[e>0?0:2],u=dir*e;
          const edge=far?[[w,top],[6.36,y+1.37],[3.5,y]]:
            [[w,top],[9.4,top-.24],[8.95,top-.67],[7.82,top-.51],[7.6,top-.96],[6.36,y+1.37],[5.87,y+.82],[4.63,y+.96],[3.5,y]];
          for(let j=1;j<edge.length;j++){
            const [a,h]=edge[j-1],[b,q]=edge[j],p=(x,t)=>pt(f,x*u,t,0);
            if(q===y)s.tri(p(a,y),p(b,y),p(a,h),wall.base,f.z);
            else s.quad(p(a,y),p(b,y),p(b,q),p(a,h),wall.base,f.z);
            if(!far)s.quad(pt(f,a*u,h-.24,.02),pt(f,b*u,q-.24,.02),pt(f,b*u,q,.02),pt(f,a*u,h,.02),j%3?brick:soot,f.z);
          }
          s.quad(pt(end,d*e,y,0),pt(end,0,y,0),pt(end,0,top-.85,0),pt(end,d*e,top,0),wall.base,end.z);
          if(!far){
            s.box(at0,0,y-.06,e*(d-.13),2*w,.2,.29,coal);
            panel(s,f,8.52*u,y+.58,1.84,1.12,.045,dark);
            for(const x of [3.04,3.54,4.52])s.tube(pt(f,x*u,y-.08,-.14),pt(f,(x+.51)*u,y+x*.34,-.16),.055,coal,.035,4);
          }
        }
        for(const [x,span,lift] of [[-10.74,4.55,1.56],[-6.93,3.82,1.99],[-2.15,3.3,1.22]]){
          beam(s,far,[x*dir,y,3.86],[(x+span)*dir,y+lift,2.18],.34);
          if(!far)beam(s,false,[x*dir,y,-5.27],[(x+span)*dir,y+lift-.36,-4.14],.29,soot);
        }
        if(!far){
          beam(s,false,[-9.44*dir,y+.16,-4.65],[-2.38*dir,y+.14,4.53],.52,ash);
          s.box(turn(basis([5.8*dir,y+.41,-1.62]),.16,.08,.042),0,0,0,4,.72,3.16,soot);
          for(const z of [-3.6,.72,3.58])s.box(at0,dir*(w-1.42),y+.54,z,2.69,1.12,.29,ash);
        }
        return model(s,1);
      }),

      // Näyteikkunat ovat pimeät. Raidallisesta markiisista riippuu muutama
      // kaistale, nimettömän kyltin toinen kiinnitys on pettänyt.
      kauppa:sheet=>[0,1].map(v=>{
        const y=3.33,{s,far,w,d,faces,top}=shell(sheet,'kauppa',y),dir=v?-1:1;
        const [f,right,back,left]=faces;
        ivy(s,far,f,5.78*dir,.44,-1.58*dir,2.82,1.24,5);
        ivy(s,far,f,-4.32*dir,y,-.72*dir,-1.89,1.02,4);
        ivy(s,far,v?left:right,-2.81,.44,1.92,1.75,1.14,3);
        for(const [x,q] of [[-4.7,4.2],[4.4,4.6],[-.3,1.38]]){
          opening(s,far,f,x,1.75,q,2.38,soot);
          if(!far&&q>2){
            for(const j of [-1,1])panel(s,f,x+j*q*.17,1.75,.11,2.38,.096,ash);
            const p=(u,t)=>pt(f,x+u*q,2.94-t,.091);
            s.tri(p(-.49,0),p(-.38,.81),p(-.23,0),ash,f.z);
            s.tri(p(.22,0),p(.43,.62),p(.46,0),soot,f.z);
          }
        }
        for(const e of [right,left])opening(s,far,e,1,1.94,1.72,1.33);
        for(const x of [-3,3])opening(s,far,back,x,1.92,1.54,1.26);
        const sign=turn(shift(f,0,top-.48*cos(.10)-3.7*sin(.10),-.064),0,0,.10*dir);
        if(far)panel(s,sign,0,0,7.4,.96,0,brick);
        else{
          s.box(sign,0,0,0,7.4,.96,.25,brick);
          panel(s,sign,0,.41,7.4,.09,.133,copper);
          for(const x of [-2.4,-1.2,1.2,2.4])panel(s,sign,x,0,.66,x>0?.46:.34,.14,lime);
          for(const x of [-2.64,2.68])s.box(at0,x,y+.31,d-.22,.19,.86,.24,coal);
          for(const [k,e] of [[1,-1],[2,1],[3,-1]])scar(s,faces[k],k===2?w:d,e*dir,1.43);
        }
        for(const [a,b] of [[-7.22,-3.35],[2.5,6.98]]){
          if(far)panel(s,f,(a+b)/2,3.16,b-a,.36,.065,brick);
          else for(let j=0;j<5;j++){
            const p=(u,t)=>pt(f,a+u*(b-a)/5,3.33-t,.1+.012*t);
            const t=[.42,.66,.20,.79,.51][j];
            if((j+v+(a<0?1:0))%4)s.quad(p(j,0),p(j+1,0),p(j+1,t*.68),p(j,t),j%2?sand:brick,Z);
          }
        }
        for(const x of [-5.62,1.45,5.33]){
          beam(s,far,[x,y-.1,-d+.22],[x+dir*.67,x<0?y+.98:y+.56,-1.65],.28);
          if(!far)beam(s,false,[x,y-.1,d-.16],[x-dir*1.55,.65,-.64],.31,soot);
        }
        if(!far){
          const roof=turn(basis([-2.14,1.77,-.46]),.03,-.52,.04);
          s.box(roof,0,0,0,6.45,.18,4.84,ash);
          for(let i=0;i<5;i++)s.box(roof,i*1.44-2.85,.13,0,.09,.1,4.82,soot);
        }
        return model(s,1);
      }),

      // Kioskin punainen otsalauta on revennyt kahtia. Lippa nojaa sisäseinään.
      kioski:sheet=>{
        const {s,far,w,d,faces,top}=shell(sheet,'kioski',2.94,lime),f=faces[0];
        for(const x of [-3,3])opening(s,far,f,x,1.64,3.12,1.94,ash);
        opening(s,far,f,0,1.52,1.21,2.14,soot);
        for(const k of [1,3])opening(s,far,faces[k],0,1.72,1.5,1.14,soot);
        for(const [a,b,h,q] of [[-w,-.46,top,3.12],[.75,w,2.95,3.34]]){
          const p=(x,y)=>pt(f,x,y,.095);
          s.quad(p(a,h-.62),p(b,q-.62),p(b,q),p(a,h),brick,Z);
          if(!far)s.quad(p(a,h-.19),p(b,q-.19),p(b,q-.12),p(a,h-.12),sand,Z);
        }
        beam(s,far,[-w+.12,top-.12,d-.14],[-w+.12,2.87,-d+.12],.21,brick,X);
        beam(s,far,[1.15,2.83,-d+.2],[3.32,3.33,.68],.32);
        if(!far){
          s.box(turn(basis([.54,1.74,-.62]),.54,.48,-.17),0,0,0,4,.21,3.65,soot);
          for(const x of [-3,3])panel(s,f,x,1.64,.09,1.94,.09,ash);
        }
        return [model(s,1)];
      },

      // Ladon taitettu kattoprofiili säilyy etupäädyssä, muualla vain orret
      // ja muutama repeytynyt kattopelti. Oikea ovenpuoli on vinossa.
      lato:sheet=>{
        const y=4.36,{s,far,w,d,faces,top}=shell(sheet,'lato',y,brick),f=faces[0];
        const p=(a,h)=>pt(f,a,h,0);
        s.quad(p(-w,y),p(w,y),p(3.82,6.53),p(-3.82,6.53),brick,Z);
        s.tri(p(-3.82,6.53),p(3.82,6.53),p(0,top),soot,Z);
        opening(s,far,f,0,5.51,1.52,1.25);
        ivy(s,far,f,-4.78,.44,1.33,3.14,1.14,5);
        ivy(s,far,faces[1],-4.42,.44,-1.67,1.83,1.38,3);
        for(const k of [1,3])for(const x of [-5,0,5])opening(s,far,faces[k],x,2.38,1.18,1.15,soot);
        panel(s,f,0,2.23,4.59,3.54,.035,dark);
        for(const e of [-1,1]){
          const door=turn(shift(f,e*1.14,2.22,.058),0,0,e>0?-.134:0);
          if(!far)panel(s,door,0,0,1.93,3.31,0,soot);
          for(const slope of e>0?[1]:[-1,1])panel(s,turn(door,0,0,slope*1.06),0,0,3.68,.17,.028,lime);
          const a=[e*(w-.2),y-.07,2.65],b=[e*3.86,6.54,2.65];
          beam(s,far,a,b,.37);
          beam(s,far,b,[0,top-.22,2.65],.37);
          if(!far){
            beam(s,false,[e*(w-.2),y-.07,-4.43],[e*(e>0?4.89:3.72),e>0?5.19:6.42,-4.43],.34);
            beam(s,false,[e*(w-.21),y-.06,d-.22],[e*3.78,6.59,d-.22],.32);
            s.box(at0,e*(w-.11),y-.04,0,.35,.27,2*d,coal);
            for(const x of [-7.46,-2.62,2.62,7.46])panel(s,faces[e>0?1:3],x,2.4,.15,3.88,.038,soot);
          }
        }
        if(!far){
          s.box(at0,0,top-.23,5.92,.34,.29,6.66,coal);
          s.box(at0,0,6.52,2.65,7.63,.18,.26,coal);
          beam(s,false,[-5.91,y,-4.43],[3.3,.57,-7.12],.32);
          s.quad([-5.9,y,2.64],[-5.9,y,9.12],[-3.72,6.61,9.12],[-4.49,5.77,2.64],soot,unit([-1,1,0]));
        }
        return [model(s,1)];
      },

      // Siilon kynitty yläreuna ja vääntynyt huoltotikas.
      siilo:sheet=>{
        const s=sheet(),far=sheet===plainSheet,top=topOf('siilo'),r=Maa.sizes.siilo[0]-.15;
        const drops=[0,.85,.67,1.3,1.61,2.42,2.26,3.54,3.13,3.74,2.63,2.82,1.54,1.22,.64,.78];
        tornTank(s,far,r,-2.16,top,drops,tint(ash,lime,.55));
        for(const y of [.42,2.4,4.38,6.36])s.tube([0,y,0],[0,y+.19,0],r+.08,y<1?brick:ash,r+.08,far?8:16);
        for(const e of [-1,1]){
          s.tube([e*.31,0,2.65],[e*.31,6.75,2.65],.043,coal,.043,4);
          s.tube([e*.31,6.75,2.65],[e*.31-.67,8.52,2.65],.043,coal,.043,4);
        }
        if(!far){
          for(let i=0;i<10;i++)if(i!==3)s.box(at0,0,.62+i*.63,2.65,.62,.083,.086,coal);
          s.box(turn(basis([-.42,7.88,2.65]),0,0,.38),0,0,0,.68,.09,.08,brick);
        }
        return [model(s,1)];
      },

      // Tornin säiliö on repeytynyt punaisen vyön yläpuolelta.
      // Vinotuet kiertyvät kohti aukkoa, jalusta näyttää törmäyspohjan.
      torni:sheet=>{
        const s=sheet(),far=sheet===plainSheet,top=topOf('torni'),n=far?8:16;
        const w=Maa.sizes.torni[0],r=w-.11;
        s.box(at0,0,-.55,0,2*w,3.5,2*w,ash);
        const leg=(x,z,y)=>[x*(3.08-.105*y),y,z*(3.08-.105*y)];
        for(const x of [-1,1])for(const z of [-1,1]){
          s.tube(leg(x,z,1),leg(x,z,13.8),.24,soot,.2,6);
          for(const y of [1.2,5.4,9.6]){
            const a=leg(x,z,y),b=leg(-z,x,y+4.2);
            s.tube(a,y===5.4&&x<0?mix(a,b,.41):b,.097,coal,.097,4);
          }
        }
        s.tube([0,1,0],[0,13.44,0],.46,coal,.46,8);
        s.tube([0,13.3,0],[0,14.57,0],2.08,soot,r,n);
        s.tube([0,14.45,0],[0,14.66,0],w,coal,w,n);
        s.tube([0,14.62,0],[0,15.46,0],r,brick,r,n);
        const drops=[0,.42,.71,.56,1.42,1.38,2.37,2.44,1.95,2.07,1.13,1.49,.62,.26,.38,.55];
        tornTank(s,far,r,15.46,top,drops,lime);
        for(let i=0;i<n;i++){
          const p=t=>[r*cos(TAU*t/n),14.58,r*sin(TAU*t/n)];
          s.tri([0,14.58,0],p(i),p(i+1),dark,Y);
        }
        return [model(s,1)];
      },

      // Pienen vajan harja on painunut sivuun, toinen lape sisään.
      vaja:sheet=>[0,1].map(v=>{
        const {s,far,w,d,faces,top}=shell(sheet,'vaja',2.24),dir=v?-1:1;
        opening(s,far,faces[0],-.6,1.27,1.32,1.64);
        opening(s,far,faces[0],1.53,1.41,.84,.83);
        const a=[-w,top,-.74*dir],b=[w,top,-.74*dir];
        s.quad(a,b,[w,2.24,-d*dir],[-w,2.24,-d*dir],soot,unit([0,d-.74,-.71*dir]));
        for(const x of [-w+.17,w-.17]){
          beam(s,far,[x,top-.14,-.74*dir],[x,2.16,-dir*d+.09*dir],.23,coal,X);
          beam(s,far,[x,2.15,dir*(d-.11)],[x,2.58,dir*.94],.26,coal,X);
        }
        if(!far){
          s.box(at0,0,top-.14,-.74*dir,2*w,.26,.26,coal);
          s.box(turn(basis([0,1.29,dir*.86]),0,.79*dir),0,0,0,4.65,.18,2.15,ash);
          panel(s,turn(shift(faces[0],-.6,1.23,.094),0,0,-dir*.28),0,0,1.57,.22,0,soot);
        }
        return model(s,1);
      }),

      // Kylän kirkko. Vaalea rappaus, katkennut kellotorni ja avoimet kattotuolit.
      kirkko:sheet=>{
        const s=sheet(),far=sheet===plainSheet,[w,d]=Maa.sizes.kirkko;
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
        const front=10.82,back=5.8,r=2.54,drop=1.04,edge=far?0:.36,top=topOf('kirkko');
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
      },

      // Yksittäiset rakennelmat käyttävät ytimen kiinteitä mittoja.
      // Aseman katos on auennut poikkipuihin asti. Mittarisaareke ja kaksi
      // pilaria ovat samassa paikassa ja yhtä korkeat kuin kiinteät esteet.
      asema:()=>{
        const s=sheet();
        for(const x of [-5.2,5.2])s.box(at0,x,2.1,0,.56,5,.56,soot);
        s.box(at0,0,4.59,0,12.76,.39,.45,coal);
        for(const x of [-5.2,-1.7,1.76,5.2])s.box(at0,x,4.85,0,.24,.31,6.42,soot);
        // Otsalauta on revennyt, takareuna taipuu alas.
        s.box(at0,-2.36,5,3.14,8,.56,.27,brick);
        s.box(turn(basis([4.04,4.73,3.13]),0,0,.19),0,0,0,4.58,.44,.26,brick);
        s.quad([-6.32,5.03,-3.15],[-1.72,5.03,-3.15],[-1.72,5.03,3.15],[-6.32,5.03,3.15],ash,Y);
        s.quad([1.66,5.03,-3.15],[5.3,5.03,-3.15],[5.3,5.03,.22],[1.66,5.03,-.74],ash,Y);
        s.tri([1.66,5.03,-.74],[5.3,5.03,.22],[2.84,4.03,1.36],soot);
        s.box(at0,0,4.39,0,2.26,.08,.54,sand);
        s.box(at0,0,.08,0,2,.22,.84,ash);
        for(const e of [-1,1]){
          const x=e*.54;
          s.box(at0,x,.91,0,.81,1.58,.68,brick);
          for(const z of [-1,1]){
            const f=face(z===1?0:2,0,.34);
            panel(s,f,x*z,1.29,.68,.55,.013,soot);
            panel(s,f,x*z,1.31,.53,.32,.025,dark);
          }
          const elbow=[x+.35*e,.39,.38];
          s.tube([x,1.02,.35],elbow,.037,coal,.037,4);
          s.tube(elbow,[x+e*.39,e>0?.67:1.28,.2],.037,coal,.037,4);
        }
        // Vanha pisarakyltti on vinossa lyhentyneen tolpan päässä.
        s.box(at0,8.4,2.33,2.6,.33,5.68,.33,soot);
        const sign=turn(basis([8.4,5.17,2.6]),0,.28);
        s.box(sign,0,0,0,.34,2.28,2.66,brick);
        for(const e of [-1,1]){
          const p=(u,v)=>pt(sign,e*.18,v,u),n=mul(X,e);
          s.tri(p(0,.84),p(-.52,-.13),p(.52,-.13),sand,n);
          s.quad(p(-.52,-.13),p(-.32,-.57),p(.32,-.57),p(.52,-.13),sand,n);
        }
        return model(s,1);
      },

      // Kansi ja kaiteet säilyvät ajokelpoisina. Ulkopuolella ruostuneissa
      // teräskaarissa on katkenneita kannattimia ja löystynyt vaijeri.
      silta:()=>{
        const s=sheet(),L=Maa.bridge.half+2.6,w=Maa.bridge.w;
        const arch=z=>8.4*(1-(z/L)**2)-.4;
        s.box(at0,0,-.62,0,w*2+1.4,1.1,L*2,ash);
        s.box(at0,0,-.02,0,w*2+1,.06,L*2,soot);
        for(const e of [-1,1]){
          const x=e*(w+.35),rail=e*(w-.12);
          for(let i=0;i<14;i++){
            const a=-L+i*L/7,b=a+L/7,A=[x,arch(a),a],B=[x,arch(b),b];
            const axis=bone(A,B,X),n=hypot(...sub(A,B));
            s.box(axis,0,n/2,0,.62,n+.11,.47,brick);
            panel(s,shift(axis,0,0,.246*e),.21,n/2,.095,n+.1,0,copper);
            if(i&&!(i>7&&i<12)){
              const end=i===4?arch(a)-1.48:-.32;
              s.tube(A,[x,end,a],.106,i%3?soot:brick,.106,4);
            }
          }
          // Kaari kulkee ajotien ulkopuolella. Vaijerin kumpikin pää pysyy kiinni.
          const cable=t=>{
            const z=(1+4*t)*L/7;
            return [x+e*.09,arch(L/7)*(1-t)+arch(5*L/7)*t-7.4*t*(1-t),z];
          };
          for(let i=0;i<8;i++)s.tube(cable(i/8),cable((i+1)/8),.095,soot,.095,4);
          const length=2*(L-.2);
          s.box(at0,rail,.98,0,.2,.14,length,tint(sand,ash,.36));
          s.box(at0,rail,.48,0,.15,.13,length,brick);
          for(let z=-L+1;z<L;z+=2.4)s.tube([rail,-.06,z],[rail,1,z],.109,ash,.109,4);
          s.box(at0,0,-6,e*(L-3.4),w*2+.4,10.8,2.4,ash);
          s.box(at0,0,arch(6)-.1,e*6,w*2+.7,.33,.32,soot);
        }
        return model(s,1);
      },

      // Rosoiset holvikivet jäävät kahdeksan metrin tukimuurien väliin.
      // Sortuma on vasta suuaukon takana, oman esteensä kohdalla.
      tunneli:()=>{
        const s=sheet(),t=Maa.tunnel,rock=Maa.blocks.find(o=>o.why==='Sortuma');
        const origin=turn(basis([t.x,t.y,t.z]),t.a);
        const pile=turn(basis(local(origin,[rock.x,rock.y,rock.z])),rock.a-t.a);
        const end=pile.o[2],r=4.7,n=10;
        for(const e of [-1,1]){
          s.box(at0,e*8.6,3,0,7.8,10,6,ash);
          s.quad([e*5.2,7.54,3.04],[e*12.5,6.85,3.04],[e*12.5,8,3.04],[e*5.2,8,3.04],soot,Z);
          for(let i=0;i<3;i++){
            const x=e*(5.3+.89*i);
            s.quad([x,.32,3.04],[x+e*.49,.32,3.04],[x+e*1.35,1.58,3.04],[x+e*.86,1.58,3.04],i%2?coal:copper,Z);
          }
          s.quad([e*r,-2,end],[e*r,-2,-3],[e*r,2.22,-3],[e*r,2.22,end],dark,mul(X,-e));
        }
        const p=(i,q,z)=>[q*cos(i*PI/n),2.22+q*sin(i*PI/n),z];
        for(let i=0;i<n;i++){
          const a=p(i,r,3.07),b=p(i+1,r,3.07);
          const u=p(i,r+.64,3.07),v=p(i+1,r+.64,3.07);
          s.quad(a,b,p(i+1,r,end),p(i,r,end),coal,[-cos((i+.5)*PI/n),-sin((i+.5)*PI/n),0]);
          if(i!==3&&i!==7)s.quad(a,b,v,u,i%2?soot:lime,Z);
          s.quad(p(i,r,3.02),p(i+1,r,3.02),[b[0],7.96-(i%3)*.17,3.01],[a[0],7.96-((i+2)%3)*.17,3.01],ash,Z);
        }
        s.quad([-r,7.46,end],[r,7.46,end],[r,7.46,3],[-r,7.46,3],ash,Y);
        s.quad([-5,-2,end],[5,-2,end],[5,7.96,end],[-5,7.96,end],dark,Z);
        s.box(pile,0,rock.h/2,0,2*rock.hw,rock.h,2*rock.hd,coal);
        for(const [x,y,a,size] of [[-3.27,1.8,.22,2.91],[.27,3.23,-.38,3.18],[3.3,1.45,.38,2.82]])
          s.box(turn(shift(pile,x,y,rock.hd-.23),0,0,a),0,0,0,size,size,.62,x>1?soot:ash);
        return model(s,1);
      },

      // Solan portti on yhä auki ja vihreä opaste näkyy tulosuunnasta.
      // Kopin katto on painunut, maston yläosasta puuttuu sivutukia.
      vartio:()=>{
        const s=sheet(),green=0x7fe7c8;
        for(const x of [-5.4,5.4]){
          s.box(at0,x,2.95,0,.91,8,.91,ash);
          s.box(at0,x,6.85,0,1,.3,1,brick);
          for(const e of [-1,1]){
            const side=basis([x,0,e*.48],mul(X,e),Y,mul(Z,e));
            panel(s,side,0,5.57,.32,.88,0,green);
            for(const y of [.65,1.31,1.97])panel(s,side,0,y,.91,.29,0,soot);
          }
        }
        s.box(at0,0,6.42,0,10.8,.78,.56,coal);
        for(const x of [-4.2,-2.8,-1.4,0,1.4,2.8,4.2])panel(s,face(2,0,.28),x,6.42,.62,.34,.03,green);
        const arm=turn(basis([4.58,1.14,-.6]),0,0,1.25);
        s.box(arm,2.35,0,0,5.12,.19,.16,lime);
        for(const x of [.85,2.13,3.41,4.69])s.box(arm,x,0,0,.6,.21,.17,brick);
        s.box(at0,8.8,.66,1.5,3.2,2.04,3,soot);
        for(const x of [7.31,10.29])for(const z of [.12,2.88])s.box(at0,x,2.13,z,.22,x<8?1.12:2.08,.22,coal);
        s.box(turn(basis([8.8,2.94,1.5]),0,0,.19),0,0,0,3.62,.24,3.44,brick);
        s.box(at0,8.8,1.71,0,3.26,.15,.3,ash);
        const leg=(x,z,y)=>[-12+x*(1.5-.026*(y+3)),y,4+z*(1.5-.026*(y+3))];
        for(const x of [-1,1])for(const z of [-1,1]){
          s.tube(leg(x,z,-3),leg(x,z,44),.15,soot,.105,5);
          for(let y=0;y<44;y+=4){
            const a=leg(x,z,y),b=leg(-z,x,y+4);
            if(y<28||x*z<0)s.tube(a,b,.071,y%8?ash:brick,.071,4);
            else if(y===28)s.tube(a,add(a,[x*.87,1.62,z*.91]),.08,soot,.053,4);
          }
        }
        for(const y of [22,44])s.box(at0,-12,y,4,y>24?.92:1.88,.75,.9,copper);
        return model(s,1);
      },

      // Laiturin palkit jatkuvat katkenneiden lankkujen alla. Vanha vene
      // on kallellaan edelleen omalla puolellaan.
      laituri:()=>{
        const s=sheet();
        for(const x of [-.95,.95]){
          s.box(at0,x*.75,.29,5.87,.18,.18,11.55,coal);
          for(let i=0;i<4;i++){
            const z=.6+i*3.4,h=i===2&&x>0?.49:.94;
            s.tube([x,-2.4,z],[x+(i===3?.15:0),h,z],.11,soot,.11,4);
          }
        }
        for(let i=0;i<16;i++){
          const w=i===7?.86:i===12?1.28:1.9;
          const b=turn(basis([(i%2?-1:1)*(1.9-w)/2,.42,.4+i*.72]),i===13?-.24:.018*(i%3),0,i===12?.18:0);
          s.box(b,0,0,0,w,.1,.62,[ash,soot,tint(ash,copper,.36)][i%3]);
        }
        const boat=turn(basis([2.35,.04,8]),.2,.09,.37);
        s.box(boat,0,.07,0,1,.13,3.17,soot);
        for(const e of [-1,1]){
          s.box(turn(shift(boat,e*.54,.27,0),0,0,-e*.28),0,0,0,.09,.5,3.28,brick);
          s.box(boat,0,.27,e*1.59,1.14,.47,.12,soot);
        }
        s.box(turn(shift(boat,0,.38,.63),.19),0,0,0,1.24,.1,.34,sand);
        return model(s,1);
      }
    };
  }
