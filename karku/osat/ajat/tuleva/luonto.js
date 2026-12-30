  /* Tuhkatuuli. Metsä, sen varjot ja kaukomallit sekä kivet ja heinikko
     periytyvät nykyajasta. Kasvillisuus leviää ihmisten rakentamille pinnoille. */
  Ajat.tuleva.luonto=(()=>{
    const hiili=0x373249,tuhka=0x66546a,ruoste=0xa94b35,kupari=0xe58443,olki=0xfdd490;
    // Valo, puolivalo ja varjo. Pareissa maan kuvio valitsee kahden sävyn väliltä.
    const rgb=c=>[16,8,0].map(b=>(c>>b&255)/255),savy=c=>Array.isArray(c)?c.map(rgb):rgb(c);
    const maa=(a,b,c)=>({valo:savy(a),puoli:savy(b),varjo:savy(c)});
    const tie=(a,b)=>({valo:savy(a),varjo:savy(b)});
    const varit={
      autot:[ruoste,0x796176,0xc07742,0xc6a28a,0x575265],
      maa:{
        // Savutaivaan lämmin valo taittaa nykyajan keltaisen ruohon ruskeaksi.
        niitty:maa([0x89bc48,0xc9c65e],[0x518648,0x8a9944],[0x295151,0x426052]),
        metsa:maa(0x81a54d,0x407345,0x21434b),
        kaukometsa:maa([0x457a46,0x809b45],[0x265649,0x485f43],0x213c49),
        tienpohja:maa(0x96aa54,0x617642,0x364b4b)
      },
      tie:{
        asfaltti:tie([0x8d6e71,0xa9847e],[0x423b51,0x54475b]),
        kaytava:tie(0xcf9e83,0x66536a),paikka:tie(0x705766,hiili),
        halkeama:tie(0x496339,0x233539),halkeamia:.24,
        viiva:tie(0xfed59a,0x9a8187),viivat:.54
      }
    };

    // Versot ovat osa esineen omaa mallia. Kaksi kolmiota lehteä kohti,
    // ei uusia piirtoeriä, satunnaislukuja tai törmäyspintoja.
    const sammal=0x174b40,lehti=0x309a42,verso=0x8bc641;
    function ruusuke(s,o,r,a,n){
      for(let i=0;i<n;i++){
        const t=a+i*2.4,u=cos(t),v=sin(t),p=r*(1-.24*i/n);
        const latva=add(o,[p*u,p*(.10+1.2*i/n),p*v]);
        const keski=add(mix(o,latva,.4),[0,.24*p,0]),reuna=[-v*.36*p,.09*p,u*.36*p];
        const suunta=unit([u,.68,v]);
        s.tri(o,sub(keski,reuna),latva,tint(sammal,lehti,i/n),suunta);
        s.tri(o,add(keski,reuna),latva,tint(lehti,verso,i/n),suunta);
      }
    }
    function koynnos(s,polku,koko){
      for(let i=1;i<polku.length;i++){
        const a=polku[i-1],b=polku[i],r=koko*(1-.39*i/polku.length);
        s.tube(a,b,.08*r,sammal,.06*r,3);
        ruusuke(s,b,r,i*1.7,7);
        ruusuke(s,mix(a,b,.45),r*.85,i*2.2,4);
      }
    }
    function kierto(s,r,h){
      const polku=[];
      for(let i=0;i<=5;i++)polku.push([r*cos(1.6*i),h*i/5,r*sin(1.6*i)]);
      koynnos(s,polku,.47);
      ruusuke(s,[0,-.04,0],.74,h,11);
    }

    // Korit ja ajoneuvojen pohjat säilyvät. Peltien alaosat ovat karstassa, laseista puuttuu paloja.
    const noki=0x282437,metalli=0x946e69,lasi=0x463b53,heijastin=0xffb04a;
    function auto(i){
      const kori=box(0,.60,0,.88,.27,2.12,.16,(x,y,z)=>{
        if(z>2&&abs(x)>.48&&y>.56&&y<.76)return x<0?0xe8b87d:noki;
        if(z<-2&&abs(x)>.50&&y>.58&&y<.76)return 0x8c322d;
        if(y<.44||abs(z)>2.02&&abs(x)<.42&&y<.72)return noki;
        if(y>.75&&x+.22*sin(11*z+4*x)>.10&&abs(z)>1.12)return z>1.65?sammal:0x5a8237;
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
      const s=sculpt(osat,i?.20:.085);
      if(!i){
        koynnos(s,[[.86,0,1.62],[.89,.45,1.58],[.75,.86,1.48],[.29,.88,1.19]],.38);
        koynnos(s,[[.88,0,-1.72],[.89,.49,-1.58],[.70,.85,-1.52],[.27,.9,-1.45]],.42);
      }
      return model(s,i?0:1);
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
        // Köynnös nousee renkaan vierestä ikkunan kehystä pitkin.
        const p=(z,y)=>[1.32*x,y,z*x];
        koynnos(s,[p(2.72,0),p(2.59,.57),p(2.77,1.14),p(2.22,1.58),p(2.16,2.03),p(1.76,2.48)],.63);
        koynnos(s,[p(2.77,1.14),p(3.2,1.62),p(3.67,1.7)],.46);
        ruusuke(s,p(2.72,0),.78,x,10);
        koynnos(s,[p(-2.75,.05),p(-2.36,.48),p(-2.4,1.05),p(-1.74,1.48)],.57);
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
        const juuri=[1.34*x,0,-2.92];
        ruusuke(s,juuri,.77,x,9);
        koynnos(s,[juuri,[1.35*x,.72,-3.02],[1.35*x,1.31,-2.65],[1.35*x,1.65,-1.96],[1.35*x,2.17,-1.78]],.62);
        koynnos(s,[[1.35*x,1.31,-2.65],[1.35*x,1.68,-3.17],[1.35*x,1.55,-3.69]],.56);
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
      kierto(s,.18,2.4);
      s.box(at0,.16,5.3,0,.10,.5,.4,ruoste);
      return model(s,1);
    }
    function lamppu(on){
      const s=sheet();
      s.tube([0,-.8,0],[0,5.6,0],.085,hiili,.055,7);
      s.tube([0,5.5,0],[0,5.85,-1.35],.05,hiili,.045,6);
      kierto(s,.10,1.92); // Sama kasvi myös lampun syttyessä.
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
      ruusuke(s,[.06,0,-.05],.38,1.1,6);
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
      varit,auto,bussi,rekka,pylvas,lamppu,tynnyri,paali,reunapaalu,kaide,ramppi,johto:noki
    };
  })();
