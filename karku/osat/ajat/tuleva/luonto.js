  /* Tuhkatuuli. Maailma määrää runkojen paikat, kierrot ja korkeudet. */
  Ajat.tuleva.luonto=(()=>{
    const hiili=0x373249,tuhka=0x66546a,ruoste=0xa94b35,kupari=0xe58443,olki=0xfdd490;
    // Valo, puolivalo ja varjo. Pareissa maan kuvio valitsee kahden sävyn väliltä.
    const rgb=c=>[16,8,0].map(b=>(c>>b&255)/255),savy=c=>Array.isArray(c)?c.map(rgb):rgb(c);
    const maa=(a,b,c)=>({valo:savy(a),puoli:savy(b),varjo:savy(c)});
    const tie=(a,b)=>({valo:savy(a),varjo:savy(b)});
    const varit={
      autot:[ruoste,0x796176,0xc07742,0xc6a28a,0x575265],
      maa:{
        niitty:maa([0xc68a57,0xe4ad68],[0x8d6252,0xb47c4e],[0x514458,0x675061]),
        metsa:maa(0x98665a,0x6c5055,0x40374c),
        kaukometsa:maa([0x94605d,0xb77a60],[0x60475b,0x805864],hiili),
        pelto:maa([0xc98b50,0xf0b864],[0x96634e,0xb38251],0x664d56),
        sora:maa(0xe6b787,0xac8072,0x6b5968),
        tienpohja:maa(0xd49b70,0x9d705f,0x604d60),
        kallio:maa([0xa16a66,0xe29c79],[0x735369,0xa67574],[0x433754,tuhka]),
        lumi:maa(0xffdaae,0xc3968a,0x82677a)
      },
      tie:{
        asfaltti:tie([0x8d6e71,0xa9847e],[0x423b51,0x54475b]),
        kaytava:tie(0xcf9e83,0x66536a),paikka:tie(0x705766,hiili),
        halkeama:tie(0x4c3c52,0x2a273e),halkeamia:.24,
        viiva:tie(0xfed59a,0x9a8187),viivat:.54
      }
    };

    // Sama kuusi lähellä, kaukana ja metsälohkoissa. Tärkeimmät oksat ensin.
    const oksat=[
      // korkeus, suunta, ulottuma, pudotus
      [.56,0,.148,.085],[.72,2.9,.121,.064],[.39,4.2,.135,.078],
      [.83,1.3,.085,.044],[.50,2.3,.104,.083],[.64,4.9,.090,.043],
      [.31,1.1,.053,.025],[.90,4.0,.049,.034],[.76,5.7,.054,.013]
    ];
    function hiilikuusi(s,v,l,o=[0,0,0],h=1,shade=0){
      const p=(y,r=0,a=0)=>[o[0]+h*r*cos(a),o[1]+h*y,o[2]+h*r*sin(a)];
      const kuori=tint(hiili,tuhka,.14*v+.28*shade),n=[8,6,4,4,3][l];
      s.tube(p(-.04),p(1.012),(l>=3?.030:.026)*h,kuori,.006*h,n);
      if(l===4)return;
      for(let i=0;i<[9,7,4,2][l];i++){
        const [y0,a0,r0,d0]=oksat[i],k=i*2.7+v*1.9;
        const y=y0+.045*sin(k),a=a0+v*1.6+.43*cos(k),r=r0*(.92+.19*cos(k)),d=d0*(.85+.36*sin(k));
        const R=(.013-.006*y)*h,tyvi=p(y),paa=p(y-d,r,a);
        if(l>=2){s.tube(tyvi,paa,R,kuori,.002*h,3);continue}
        const taite=p(y-d*.27,r*.55,a+.12*sin(k));
        s.tube(tyvi,taite,R,kuori,R*.68,4);
        s.tube(taite,paa,R*.68,kuori,.002*h,3);
        if(!l&&(i+v)%3===0)s.tube(taite,p(y-d*.65,r*.82,a+.39),R*.52,tuhka,.001*h,3);
      }
      if(!l){
        // Epätasaisesti palanut tyvi. Muutama pitkä säle katkaisee tumman pinnan.
        for(let j=0;j<5;j++){
          const a=j*TAU/5,y=.16+.10*sin(j*2.4+v);
          s.tube(p(-.035,.037,a),p(y,.015,a+.24),.017,j===v?ruoste:tuhka,.002,4);
        }
      }
    }
    // Koivun vaalea haarukka näkyy vielä rinteessä. Raitoja vain lähellä.
    function koivu(s,v,l,o=[0,0,0],h=1,shade=0){
      const a=l<3?0:TAU*shade,j=[.44,.52,.38][v],leveys=[1,.82,1.12][v];
      const p=(x,y,z=0)=>[o[0]+h*(x*cos(a)-z*sin(a))*leveys,o[1]+y*h,o[2]+h*(x*sin(a)+z*cos(a))*leveys];
      const tuohi=[0xe2b798,0xac8277,0xd6a280][v],n=[7,5,4,3,3][l];
      const tyvi=p(0,-.04),haara=p(.012,j),latva=p(-.058,1.012,.016),oksa=p(.15,.84-v*.03,-.048);
      const putki=(A,B,r,c,R)=>s.tube(A,B,h*r,c,h*R,n);
      if(l===4){
        putki(tyvi,latva,.031,tint(tuhka,tuohi,.35),.009);
        putki(mix(tyvi,latva,j),oksa,.018,tuhka,.006);
        return;
      }
      const juuri=mix(tyvi,haara,.29+.16*v);
      if(l<3){
        putki(tyvi,juuri,.030,hiili,.024);
        putki(juuri,haara,.024,tuohi,.019);
      }else putki(tyvi,haara,.031,tint(tuohi,tuhka,.48),.020);
      const mutka=p(-.062,.76,.005);
      if(l<2){
        putki(haara,mutka,.018,tuohi,.012);
        putki(mutka,latva,.012,v===1?hiili:tuohi,.006);
        putki(mutka,p(-.139,.866,.027),.009,hiili,.002);
        putki(mix(haara,oksa,.73),p(.174,.787,.022),.008,hiili,.002);
      }else putki(haara,latva,.019,tuohi,.006);
      putki(haara,oksa,.016,v===2?tuhka:tuohi,.007);
      if(!l){
        for(const [A,B,R,r] of [[juuri,haara,.024,.019],[haara,mutka,.018,.012],[haara,oksa,.016,.007]]){
          for(const t of [.18,.61]){
            const q=lerp(R,r,t)+.001;
            putki(mix(A,B,t),mix(A,B,t+.064),q,hiili,q);
          }
        }
        putki(oksa,p(.153,.86-v*.03,-.05),.007,kupari,.002);
      }
    }

    // Kelo on vino, tuulen pirstoma ranka. Korkein säle ulottuu alkuperäiseen latvaan.
    function kelo(s,v,l,o=[0,0,0],h=1){
      const k=[-.044,.035,.012][v];
      const p=(x,y,z=0)=>[o[0]+x*h,o[1]+y*h,o[2]+z*h];
      const tyvi=p(0,-.04),taite=p(k,.60),latva=p(-k*.35,1.012,.018),n=[7,5,3][l];
      if(l===3){s.tube(tyvi,latva,.026*h,hiili,.007*h,3);return}
      s.tube(tyvi,taite,.029,tuhka,.019,n);
      s.tube(taite,latva,.020,hiili,.004,n);
      s.tube(taite,p(-.12,.66+.06*v,-.07),.013,hiili,.004,3);
      s.tube(mix(taite,latva,.54),p(.105,.88,.018),.008,tuhka,.003,3);
      if(l<2){
        s.tube(mix(tyvi,taite,.68),p(.084,.405,.06),.009,hiili,.003,3);
        s.tube(mix(taite,latva,.79),p(k,.977,-.018),.007,0xb48069,.001,3);
      }
    }
    const puut=[hiilikuusi,koivu,kelo];
    function tarkkuudet(puu,v){
      const g=[0,1,2].map(l=>{const s=sheet();puu(s,v,l);return s});
      const m=g.map((s,l)=>model(s,l?0:1));
      towards(m[0],g[0],g[1],treeNear);
      towards(m[1],g[1],g[2],plantMid);
      return m;
    }

    // Samat kallionlohkareet kuin nykyajassa. Jäkälän paikalla tuhkaa ja musta alareuna.
    function kivi(v){
      return arpa([2068887905,159312831,110781613][v],()=>{
        const cuts=Array.from({length:7},()=>[unit([rand(-1,1),rand(-.3,1),rand(-1,1)]),rand(.33,.47)]);
        const lohkare={c:0,k:0,b:[-.62,-.25,-.62,.62,.9,.62],f:(x,y,z)=>{
          let d=hypot(x/.6,(y-.25)/.62,z/.56)*.56-.56;
          for(const [n,r] of cuts)d=max(d,x*n[0]+(y-.25)*n[1]+z*n[2]-r);
          return d-.016*sin(x*17+v)*sin(y*15)*sin(z*19);
        }};
        const m=three(()=>[lohkare],.062,(c,x,y,z,n)=>{
          const k=y+.064*sin(x*12+z*4+v);
          return k<.14?hiili:n[1]+k>.98?0xc9977d:n[1]>.28?0x8f686b:tuhka;
        },.08);
        m.push(m[2]);return m;
      });
    }

    // Matala, toispuoleinen heinätupsu, taittunut sänki ja tummat talventörröttäjät.
    function heina(v){
      return arpa([2757713619,1637609649,1604670834][v],()=>{
        const s=sheet(),pelto=v===1;
        for(let i=0;i<(pelto?10:8);i++){
          const a=rand(0,TAU),r=rand(.02,pelto?.25:.17),korkea=v===2&&i<2;
          const x=cos(a)*r,z=sin(a)*r,h=korkea?.63:rand(.16,pelto?.48:.34);
          const w=korkea?.011:pelto?.014:.024,q=[-sin(a)*w,0,cos(a)*w];
          const tyvi=[x,-.05,z],mutka=[x+.08,h*.67,z+.038],paa=[x+(korkea?.13:rand(.17,.36)),h,z+rand(-.07,.14)];
          const c=korkea?hiili:i%4===1?0x845048:i%3?olki:kupari;
          const A=s.v(sub(tyvi,q),Y,tuhka,.7),B=s.v(add(tyvi,q),Y,tuhka,.7);
          const C=s.v(sub(mutka,q),Y,tint(tuhka,c,.65)),D=s.v(add(mutka,q),Y,tint(tuhka,c,.65)),E=s.v(paa,Y,c);
          s.i.push(A,B,D,A,D,C,C,D,E);
          if(korkea||pelto&&i%4===0)s.tri(sub(paa,mul(q,1.9)),add(paa,mul(q,1.9)),add(paa,[.075,.086,0]),korkea?ruoste:olki,Y);
        }
        return model(s);
      });
    }

    // Korit ja ajoneuvojen pohjat säilyvät. Peltien alaosat ovat karstassa, laseista puuttuu paloja.
    const noki=0x282437,metalli=0x946e69,lasi=0x463b53,heijastin=0xffb04a;
    function auto(i){
      const kori=box(0,.60,0,.88,.27,2.12,.16,(x,y,z)=>{
        if(z>2&&abs(x)>.48&&y>.56&&y<.76)return x<0?0xe8b87d:noki;
        if(z<-2&&abs(x)>.50&&y>.58&&y<.76)return 0x8c322d;
        if(y<.44||abs(z)>2.02&&abs(x)<.42&&y<.72)return noki;
        const raja=.56+.12*sin(x*7+z*5)+.07*sin(z*13);
        return y<raja?0x663a3d:y<raja+.08?ruoste:A1;
      });
      const hytti=box(0,1.10,-.22,.74,.32,1.12,.20,(x,y,z)=>{
        if(y>1.33)return x+z<-.54?tuhka:A2;
        if(y<.90||abs(x)>.55&&abs(z+.22)<.07)return A2;
        return y<1.14+.12*sin(x*9-z*7)?noki:lasi;
      },.10);
      const osat=[kori,hytti];
      for(const z of [-1.32,1.32])for(const x of [-1,1]){
        osat.push(cap(x*.70,.33,z,x*.86,.33,z,.33,.33,noki));
        osat.push(cap(x*.88,.33,z,x*.90,.33,z,.15,.15,metalli));
      }
      return model(sculpt(osat,i?.20:.085),i?0:1);
    }
    // Tumman ikkuna-aukon reunassa on vielä yksi vino särmä.
    function ikkuna(s,f,x,y,w,h,ehja){
      const a=pt(f,x-w/2,y-h/2,.044),b=pt(f,x+w/2,y-h/2,.044);
      const c=pt(f,x+w/2,y+h/2,.044),d=pt(f,x-w/2,y+h/2,.044);
      s.quad(a,b,c,d,ehja?lasi:noki,f.z);
      const pala=(u,v)=>pt(f,x+u*w,y+v*h,.05);
      s.tri(pala(-.5,.5),pala(ehja?.24:-.13,.5),pala(-.5,ehja?-.48:.04),ehja?0x86616a:tuhka,f.z);
    }
    function rengas(s,x,z,r,sisa,ulko){
      // 12 sivua tuo renkaan alimman särmän tien pintaan.
      s.tube([x*sisa,r,z],[x*ulko,r,z],r,noki,r,12);
      s.tube([x*(ulko-.02),r,z],[x*(ulko+.02),r,z],r*.5,metalli,r*.5,10);
    }
    function bussi(){
      const s=sheet();
      s.box(at0,0,1.62,0,2.5,2.25,10.4,0xb77449);
      s.box(at0,0,.62,0,2.44,.5,10.2,noki);
      s.box(at0,0,2.86,0,2.3,.26,10.1,tuhka);
      s.box(at0,0,1.15,0,2.56,.18,10.44,0x673a40);
      for(const x of [-1,1]){
        const f=basis([x*1.25,0,0],[0,0,-x],Y,[x,0,0]);
        for(let i=0;i<7;i++)ikkuna(s,f,-4.1+i*1.32,2.05,1.12,.95,(i+x)%3===0);
        for(const z of [-3.2,3.3])rengas(s,x,z,.48,1.02,1.30);
        const e=basis([0,0,x*5.2],[x,0,0],Y,[0,0,x]);
        ikkuna(s,e,0,2,2.1,1.25,x>0);
        for(const j of [-.9,.9])s.box(e,j,.95,.03,.34,.22,.08,x>0?0xe5ad72:ruoste);
      }
      return model(s,1);
    }
    function rekka(){
      const s=sheet();
      s.box(at0,0,2.1,-1.3,2.62,2.7,8.8,0xb08776);
      s.box(at0,0,2.1,-1.3,2.66,.35,8.82,0x774249);
      s.box(at0,0,.66,-1,1.5,.3,9.6,noki);
      s.box(at0,0,1.75,4.95,2.4,2.4,1.9,A1);
      s.box(at0,0,1.05,5.95,2.42,1,.5,A2);
      ikkuna(s,basis([0,0,5.9]),0,2.35,2.1,.95,true);
      for(const x of [-1,1]){
        s.box(at0,x*1.21,2.3,5.1,.06,.9,1.1,noki);
        for(const z of [-4.6,-3.4,5.1])rengas(s,x,z,.5,.95,1.32);
        s.box(at0,x*.9,1,6.22,.36,.24,.06,x>0?tuhka:olki);
        s.box(at0,x*.65,2.1,-5.73,1.25,2.6,.08,metalli);
        // Perävaunun kyljessä noki nousee pyöräkotelosta.
        const p=(z,y)=>[1.318*x,y,z];
        let z=-5.68,y=1.29;
        for(const [Z,H] of [[-5.25,1.68],[-4.82,1.57],[-4.62,2.15],[-4.37,1.68],[-3.65,1.8],
          [-3.58,1.92],[-3.14,1.48],[-2.57,1.4],[-2.31,1.19],[-.58,1.07],[.03,1.27],[1.64,.89],[3.08,1.07]]){
          s.quad(p(z,.75),p(z,y),p(Z,H),p(Z,.75),0x633f4a,[x,0,0]);
          z=Z;y=H;
        }
      }
      return model(s,1);
    }

    // Kiinnityspisteet sekä palavan tynnyrin ja lampun valot pysyvät paikoillaan.
    function pylvas(){
      const s=sheet();
      s.tube([0,-1.2,0],[0,8.1,0],.15,0x694545,.10,7);
      s.box(at0,0,7.55,0,2.1,.14,.14,hiili);
      for(const x of [-.95,.95])s.tube([x,7.6,0],[x,7.86,0],.06,0xc49983,.04,5);
      s.box(at0,.16,5.3,0,.10,.5,.4,ruoste);
      return model(s,1);
    }
    function lamppu(on){
      const s=sheet();
      s.tube([0,-.8,0],[0,5.6,0],.085,hiili,.055,7);
      s.tube([0,5.5,0],[0,5.85,-1.35],.05,hiili,.045,6);
      s.box(at0,0,5.80,-1.5,.34,.14,.66,hiili);
      s.box(at0,0,5.70,-1.52,.26,.09,.52,on?wall.lit:metalli);
      return model(s,1);
    }
    function tynnyri(){
      const s=sheet();
      s.tube([0,-.1,0],[0,.98,0],.40,ruoste,.40,12);
      for(const y of [.28,.62,.94])s.tube([0,y,0],[0,y+.05,0],.43,hiili,.43,12);
      const reuna=i=>[cos(i*TAU/12)*.39,.9,sin(i*TAU/12)*.39];
      for(let i=0;i<12;i++)s.tri([0,.9,0],reuna(i),reuna(i+1),heijastin,Y);
      return model(s,1);
    }
    function paali(){
      const rulla=ring(0,0,0,.36,.36,.60,kupari);
      const pinta=bump(rulla,(x,y,z)=>.012*sin(hypot(x,z)*60));
      return model(sculpt([swing(pinta,'z',[0,0,0],PI/2)],.155,(c,x,y,z,n)=>{
        if(y<-.26+.17*sin(7*z+x*4))return hiili;
        if(abs(n[0])>.7)return tint(0x986043,olki,.45+.38*sin(hypot(y,z)*44));
        return y>.53?0xca9f80:abs(abs(x)-.33)<.064?tuhka:0xbb7644;
      }),1);
    }
    function reunapaalu(){
      const s=sheet();
      s.box(at0,0,.45,0,.11,1.1,.09,0xf3cb9f);
      s.box(at0,0,.82,0,.125,.16,.10,hiili);
      for(const z of [.052,-.052])s.box(at0,0,.82,z,.06,.11,.012,heijastin);
      return model(s,1);
    }
    function kaide(){
      const s=sheet();
      s.box(at0,0,.62,.5,.07,.16,1.002,0xbf998b);
      s.box(at0,0,.46,.5,.07,.12,1.002,metalli);
      s.box(at0,0,.10,.02,.09,1.2,.035,0x794449);
      return model(s,1);
    }
    // Sama yhdeksän lankun nousukäyrä kuin nykyajassa. Vaalea yläreuna näkyy ajolinjalta.
    function ramppi(){
      const s=sheet(),f=t=>pow(t,1.18),n=9;
      for(let i=0;i<n;i++){
        const a=i/n,b=(i+1)/n,c=i===n-1?olki:[0xc47a47,0x955745,0xb86a43][i%3];
        s.quad([-1,f(a)+.012,a],[1,f(a)+.012,a],[1,f(b)+.004,b-.012],[-1,f(b)+.004,b-.012],c,unit([0,.4,-.3]));
        for(const x of [-1,1])s.quad([x,-.3,a],[x,-.3,b],[x,f(b),b],[x,f(a),a],hiili,[x,0,0]);
      }
      s.quad([-1,-.3,1],[1,-.3,1],[1,1,1],[-1,1,1],0x70404a,Z);
      return model(s,1);
    }
    return {
      varit,varjo:{kuusi:.30,koivu:.34},
      kuusi:v=>tarkkuudet(hiilikuusi,v),koivu:v=>tarkkuudet(koivu,v),kelo:v=>tarkkuudet(kelo,v),
      kaukopuu:(s,k,v,o,h,shade)=>puut[k](s,v,3,o,h,shade),
      kaukometsa:(s,k,o,h,shade)=>{if(k<2)puut[k](s,floor(3*shade),4,o,h,shade)},
      kivi,heina,auto,bussi,rekka,pylvas,lamppu,tynnyri,paali,reunapaalu,kaide,ramppi,johto:noki
    };
  })();
