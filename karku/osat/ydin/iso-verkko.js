  function teeVerkko(L,C=null){
    const {paikat,polut,siemen}=C||koeluettelo(),koti=C?{x:0,z:0}:paikat.find(p=>p.laji==='laakso'),origo={x:koti.x,z:koti.z};
    koti.x=koti.z=0;
    const jarvet=paikat.filter(p=>p.laji==='jarvi'),kylat=paikat.filter(p=>p.laji==='kyla'),risteykset=paikat.filter(p=>p.laji==='risteys');
    // Jokainen näyte riippuu vain sijainnista ja luettelon siemenestä.
    function arvo(x,z){
      let h=Math.imul(x,17354927)^Math.imul(z,67772191)^siemen;
      h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
      return ((h^(h>>>16))>>>0)/4294967296;
    }
    function kohina(x,z){
      const i=floor(x),j=floor(z),a=x-i,b=z-j,t=a*a*(3-2*a);
      return lerp(lerp(arvo(i,j),arvo(i+1,j),t),lerp(arvo(i,j+1),arvo(i+1,j+1),t),b*b*(3-2*b));
    }
    const pohjoinen=z=>smooth((z-285000)/310000);
    // Käsintehdyt tiet, kylä ja sillat jäävät vanhalle pinnalle. Harjanteet
    // loivenevat jo laakson reunoilla, vanhaa vuorikaavaa ei jatketa maailmaan.
    function laakso(x,z){
      if(C||abs(x)>620||z>1050||z< -1010)return 0;
      const n=smooth((z-335)/255),s=smooth((-z-355)/295);
      const vasen=-390+185*n+88*s,oikea=430-208*n-240*s;
      return 1-smooth(max((x-oikea)/170,(vasen-x)/170,(-830-z)/180,(z-930)/120));
    }
    // Leveysasteiden välissä peite sekoittuu asteittain. Alavilla mailla
    // viljely ja avosuot painottuvat eri vyöhykkeille kuin metsäselänteet.
    const suovyohyke=z=>smooth((z-63000)/10500)*(1-smooth((z-99000)/14500));
    const suoaste=(a,b,z)=>smooth((a+.28*b-.79+(C?.22*suovyohyke(z):0))*6);
    function alue(x,z){
      const X=x+origo.x,Z=z+origo.z,n=pohjoinen(Z),a=kohina(X/327+27,Z/392),b=kohina(X/129,Z/119+31);
      let suo=suoaste(a,b,Z),tiheys=1;
      let pelto=(1-n)*smooth((.52-a-.29*b)*7);
      if(C){
        const vilja=1-smooth((Z-15200)/13400),harju=smooth((Z-35000)/12500);
        pelto=(1-.92*harju)*smooth((.52+.17*vilja-a-.29*b)*7);
        const side=C.maisema&&lahin(x,z,80);
        if(side?.jakso){
          const {puoli,laji}=side.jakso;
          const v=(x-side.x)*side.dz-(z-side.z)*side.dx;
          const paino=(puoli?smooth((v*puoli+5)/25):1)*smooth((80-side.d)/30);
          if(laji==='pelto'||laji==='niitty')pelto=lerp(pelto,laji==='pelto'?.87:.35,paino);
          if(laji==='suo')suo=lerp(suo,.85,paino);
          if(laji==='metsa'||laji==='metsatie'){pelto*=1-paino;tiheys+=.16*paino}
          if(laji==='ranta'||laji==='niitty'||laji==='kuru')tiheys*=1-.74*paino;
          if(laji==='tunturi'||laji==='rakka')tiheys*=1-.95*paino;
          if(laji==='harju'||laji==='vaara')tiheys*=1-.28*paino;
        }
        const p=cSeutu(x,z);
        if(p)pelto*=smooth((max(abs(x-p.x),abs(z-p.z))-p.r)/58);
        if(p?.id==='tahkarivi'){
          // Vilja ulottuu tarhatien ja kuivaamon väliseen avoimeen sarkaan.
          const u=x-p.x,v=z-p.z;
          pelto=max(pelto,smooth((u-28)/28)*smooth((177-u)/22)*smooth((68-abs(v+15))/22));
        }
      }
      const metsa=tiheys*(.52+.48*b)*(1-.82*suo)*(1-.95*pelto)*(1-.56*n);
      return {suo,pelto,metsa,pohjoinen:n};
    }
    // Paikallinen lampi venevajan luona ja itäisen järven metsälahti.
    // Täydennä vain korkeusnäytteiden hakua. K1:n luettelo säilyy ennallaan.
    if(C){
      const a=C.solmut.get('tahkarivi'),b=C.solmut.get('mittarinne');
      if(a)jarvet.push({x:a.x+690,z:a.z-316,r:480});
      if(b)jarvet.push({x:b.x+1180,z:b.z-790,r:900});
    }
    const vesisto=C?cRuudukko(jarvet,p=>1.6*p.r):null;
    function maa(x,z,tausta=true){
      const X=x+origo.x,Z=z+origo.z,n=pohjoinen(Z),u=.8*X+.6*Z,v=.8*Z-.6*X;
      const a=kohina(X/760,Z/685),b=kohina(u/271,v/320),c=kohina(X/86,Z/103),d=kohina(u/38,v/29);
      let h=9+(a-.5)*34+(b-.5)*(19+8*a)+(c-.5)*6+(d-.5)*1.9;
      // Suoselänteet ovat loivia, matalalla vedet kerääntyvät järviksi.
      const suo=suoaste(kohina(X/327+27,Z/392),kohina(X/129,Z/119+31),Z);
      h=lerp(h,1.1+b*3+c*.95+d*.36,.91*suo);
      if(C){
        h=max(.8,h);
        if(n)h+=n*(14*b+258*smooth((kohina(u/7900+11,v/6460)-.41)*1.8));
      }else if(n)h+=n*(14*b+315*smooth((kohina(u/3890+11,v/2530)-.41)*2.1));
      for(const j of C?vesisto(x,z):jarvet){
        const dx=(x-j.x)/j.r,dz=(z-j.z)/j.r,r2=dx*dx+dz*dz;
        if(r2<2.56){
          const e=C?sqrt(r2)+min(1,380/j.r)*(.16*(b-.5)+.08*(c-.5)+.045*(d-.5))
            :sqrt(r2)+.16*(b-.5)+.08*(c-.5)+.045*(d-.5);
          h=lerp(min(h,(e-.94)*29),h,smooth((e-.94)/.5));
        }
      }
      if(!C&&tausta&&z>350&&z<2700&&abs(x)<1350){
        const s=max(0,z-930),k=smooth((z-350)/450)*(1-smooth((abs(x-120)-370)/820));
        h+=k*(103-.109*s*exp(-s/500))*(1-smooth(s/1770));
      }
      return h;
    }

    // Yhteinen lähtötaso myös eri teiden solmukohdissa. Pihan korkeus
    // ratkaistaan maailmasta ennen yhdenkään tiekaaren tai talon lisäämistä.
    if(C)for(const p of C.solmut.values()){
      p.y=max(2.1,maa(p.x,p.z,false)+.4);
      if(p.laji==='keskus')cRanta(p,jarvet);
    }

    // Karkeat kaaret luetteloa varten. Pinta, korkeuskäyrä ja suunta arvioidaan
    // vasta haetussa pisteessä. Näin tie ei tarvitse 50 km:n tarkkaa nauhaa.
    const ruudut=new Map(),sivu=128,ulottuma=88;
    const kuutio=(a,b,m,o,t)=>a+t*(m+t*(3*(b-a)-2*m-o+t*(2*(a-b)+m+o)));
    const kulku=(a,b,m,o,t)=>m+t*(2*(3*(b-a)-2*m-o)+3*t*(2*(a-b)+m+o));
    for(const tie of polut){
      const P=i=>tie.pts[clamp(i,0,tie.pts.length-1)],solmut=[];
      let s=0;
      for(let i=0;i<tie.pts.length;i++){
        const a=P(i-1),p=P(i),q=P(i+1),b=P(i+2),n=max(1,ceil(hypot(q[0]-p[0],q[1]-p[1])/48));
        const tang=C?cKaari(a,p,q,b):null;
        for(let k=0;k<n;k++){
          const t=k/n,osa=j=>kuutio(p[j],q[j],C?tang[0][j]:(q[j]-a[j])*.5,C?tang[1][j]:(b[j]-p[j])*.5,t);
          const x=osa(0),z=osa(1),prev=solmut.at(-1);
          if(prev)s+=hypot(x-prev.x,z-prev.z);
          solmut.push({x,z,s,y:max(2.1,maa(x,z,false)+.4)});
          if(!k)for(const o of paikat)if(o.tie===tie.id&&o.p===p)Object.assign(o,{x,z,s});
        }
      }
      tie.length=s;
      const A=i=>solmut[clamp(i,0,solmut.length-1)];
      // Tie seuraa harjuja, mutta yksittäinen kivi tai notkelma ei tee hyppyriä.
      for(let i=0;i<solmut.length;i++){
        const p=A(i),a=A(i-1),b=A(i+1),d=hypot(b.x-a.x,b.z-a.z);
        p.dx=(b.x-a.x)/d;p.dz=(b.z-a.z)/d;
        let h=0,w=0;
        for(let j=-8;j<=8;j++){
          const q=A(i+j),paino=exp(-(((p.s-q.s)/(tie.kind?85:166))**2));
          h+=q.y*paino;w+=paino;
        }
        p.h=h/w;
      }
      const alku=solmut[0],liitos=lahin(alku.x,alku.z);
      if(C){
        const a=C.solmut.get(tie.alku||tie.kylassa),b=C.solmut.get(tie.loppu||tie.kylassa);
        for(const p of solmut){
          const v=p.s<s*.5?a:b,d=min(p.s,s-p.s);
          p.h=tie.paikallinen?(tie.piha??v.y):lerp(v.y,p.h,smooth((d-310)/480));
        }
        if(!tie.paikallinen)cTasaaTie(solmut,a.y,b.y,tie);
      }else if(!liitos&&tie===polut[0]){
        const a=L.main.at(-1);alku.dx=a.dx;alku.dz=a.dz;
        const y=L.height(a.x,a.z),dy=y-L.height(a.x-a.dx,a.z-a.dz);
        for(const p of solmut)if(p.s<1780)p.h=lerp(y+p.s*dy*exp(-p.s/500),p.h,smooth(p.s/1780));
      }else if(liitos){
        for(const p of solmut)if(p.s<255)p.h=lerp(liitos.y,p.h,smooth((p.s-95)/160));
      }
      // Molemmat tiet lepäävät risteyksessä samalla, loivasti liittyvällä tasolla.
      for(const o of paikat)if(o.tie===tie.id&&o.laji==='risteys'){
        const y=solmut.find(p=>p.s===o.s).h;
        for(const p of solmut)p.h=lerp(y,p.h,smooth((abs(p.s-o.s)-95)/135));
      }
      for(let i=0;i<solmut.length;i++){
        const p=A(i),a=A(i-1),b=A(i+1);
        p.dy=(b.h-a.h)/(b.s-a.s);
        if(!C&&i===0&&!liitos&&tie===polut[0])p.dy=L.height(p.x,p.z)-L.height(p.x-p.dx,p.z-p.dz);
        if(i===0)continue;
        const osa={tie,a,b:p,l:p.s-a.s};
        for(let z=floor((min(a.z,p.z)-ulottuma)/sivu);z<=floor((max(a.z,p.z)+ulottuma)/sivu);z++){
          if(!ruudut.has(z))ruudut.set(z,new Map());
          const rivi=ruudut.get(z);
          for(let x=floor((min(a.x,p.x)-ulottuma)/sivu);x<=floor((max(a.x,p.x)+ulottuma)/sivu);x++){
            if(!rivi.has(x))rivi.set(x,[]);
            rivi.get(x).push(osa);
          }
        }
      }
      tie.piste=s=>{
        s=clamp(s,0,tie.length);
        let i=0,j=solmut.length-1;
        while(j-i>1){const k=i+j>>1;if(A(k).s>s)j=k;else i=k}
        const a=A(i),b=A(j),l=b.s-a.s;
        const p=piste(a,b,l,(s-a.s)/l);
        p.y=jatko(p.x,p.z,p.y);
        return C?cPoikkileikkaus(tie,s,p):p;
      };
      for(const o of paikat)if(o.tie===tie.id)Object.assign(o,tie.piste(o.s));
      if(C&&!tie.paikallinen)cSivut(C,tie);
    }
    function piste(a,b,l,t){
      const x=kuutio(a.x,b.x,a.dx*l,b.dx*l,t),z=kuutio(a.z,b.z,a.dz*l,b.dz*l,t);
      const dx=kulku(a.x,b.x,a.dx*l,b.dx*l,t),dz=kulku(a.z,b.z,a.dz*l,b.dz*l,t),d=sqrt(dx*dx+dz*dz);
      return {x,z,dx:dx/d,dz:dz/d,y:kuutio(a.h,b.h,a.dy*l,b.dy*l,t),s:a.s+t*l};
    }
    // Lähimmän pisteen alkuarvo saadaan jänteeltä. Tarkennus tehdään vain
    // lähimmän kaaren kohdalla, samoilla kuutioilla kuin piirron tienviivat.
    function lahin(x,z,raja=80){
      const osat=ruudut.get(floor(z/sivu))?.get(floor(x/sivu));
      if(!osat)return null;
      let paras=raja*raja,osa,t0;
      for(const kaari of osat){
        const {a,b,l}=kaari;
        const u=b.x-a.x,v=b.z-a.z;
        let t=sat(((x-a.x)*u+(z-a.z)*v)/(l*l));
        const dx=x-a.x-u*t,dz=z-a.z-v*t;
        if(dx*dx+dz*dz>paras+8*raja+16)continue;
        for(let i=0;i<3;i++){
          const tx=kuutio(a.x,b.x,a.dx*l,b.dx*l,t)-x,tz=kuutio(a.z,b.z,a.dz*l,b.dz*l,t)-z;
          const ux=kulku(a.x,b.x,a.dx*l,b.dx*l,t),uz=kulku(a.z,b.z,a.dz*l,b.dz*l,t);
          const q=sat(t-(tx*ux+tz*uz)/(ux*ux+uz*uz));
          if(abs(t-q)<1e-7)break;
          t=q;
        }
        const X=x-kuutio(a.x,b.x,a.dx*l,b.dx*l,t),Z=z-kuutio(a.z,b.z,a.dz*l,b.dz*l,t),d=X*X+Z*Z;
        if(d<paras){paras=d;osa=kaari;t0=t}
      }
      if(!osa)return null;
      const {tie,a,b,l}=osa,p=piste(a,b,l,t0);
      p.id=tie.id;p.w=tie.w;p.kind=tie.kind;p.d=sqrt(paras);
      if(C&&tie.jaksot?.length){
        const f=p.s/tie.length;
        p.jakso=tie.jaksot.find(j=>f>=j.alku&&(f<j.loppu||j.loppu===1));
      }
      return C?cPoikkileikkaus(tie,p.s,p):p;
    }
    // Päädyn poikittainen kallistus ja pituuskaltevuus jatkuvat saumatta.
    function jatko(x,z,y){
      return !C&&z>=930&&z<950&&abs(x-58)<90?lerp(L.height(x,z),y,smooth((z-930)/20)):y;
    }
    // Läheisen keskuksen ja järvien haku pysyy paikallisena.
    const keskukset=C?cRuudukko(paikat.filter(p=>p.laji!=='jarvi'),p=>p.ranta?p.ranta.loppu+195:p.r+190):null;
    function cSeutu(x,z){
      const lista=keskukset(x,z);
      if(lista.length<=1)return lista[0];
      let lahin,d=Infinity;
      for(const p of lista){
        const q=max(abs(x-p.x),abs(z-p.z))-p.r;
        if(q<d){lahin=p;d=q}
      }
      return lahin;
    }
    function height(x,z){
      const vanha=laakso(x,z);
      if(vanha===1)return L.height(x,z);
      const p=lahin(x,z),reuna=p?p.d-p.w-2:99;
      if(reuna<=0)return jatko(x,z,p.y);
      let h=maa(x,z);
      if(vanha)h=lerp(h,L.height(x,max(z,-830)),vanha);
      if(C){
        const q=cSeutu(x,z);
        if(q){
          const d=max(abs(q.x-x),abs(q.z-z));
          h=lerp(q.y,h,smooth((d-q.r-8)/(q.laji==='kohde'?82:180)));
          if(q.ranta)h=cPoukamassa(q,x,z,h);
        }
      }
      if(!p)return h;
      let piha=0;
      for(const o of kylat)if(o.tie===p.id)piha=max(piha,18*smooth((o.r-abs(o.s-p.s))/50));
      const leveys=max(p.kind?17:29,min(71-piha,abs(h-p.y)*4));
      let t=smooth((reuna-piha)/leveys);
      if(!C&&z<950)t=lerp(smooth(reuna/8),t,smooth((z-930)/20));
      let y=lerp(jatko(x,z,p.y),h,t);
      for(const o of risteykset)if(abs(o.x-x)<o.r&&abs(o.z-z)<o.r){
        const d=hypot(x-o.x,z-o.z);
        y=lerp(y,o.y,smooth((o.r-d)/31));
      }
      return y;
    }
    function ground(x,z,from){
      return laakso(x,z)===1?L.ground(x,z,from):height(x,z);
    }
    const slope=(x,z,f)=>[(ground(x+.35,z,f)-ground(x-.35,z,f))/.7,(ground(x,z+.35,f)-ground(x,z-.35,f))/.7];
    function water(x,z){
      if(laakso(x,z)===1)return L.water(x,z);
      return height(x,z)<.25?0:-99;
    }
    function roadNear(x,z){
      if(laakso(x,z)===1)return L.roadNear(x,z);
      const p=lahin(x,z,35);
      if(p)p.y=jatko(p.x,p.z,p.y);
      return p;
    }
    function surface(x,z){
      if(laakso(x,z)===1&&z<929)return L.surface(x,z);
      const p=lahin(x,z,10),tar=p&&p.kind===0?sat((p.w+.38-p.d)*1.6):0;
      const dirt=p?sat((p.w+(p.kind?.65:1.55)-p.d)*1.15):0;
      return {tar,dirt,grip:lerp(.5+.2*dirt,1,tar)};
    }
    // Samaa ruutuhakua käyttävät piirron tiepalat ja kartta. Kiertoreitti
    // voi osua useaan erilliseen kaariväliin samalla näkyvyysalueella.
    function valit(x,z,r){
      const osumat=new Set();
      for(let j=floor((z-r)/sivu);j<=floor((z+r)/sivu);j++){
        const rivi=ruudut.get(j);
        if(!rivi)continue;
        for(let i=floor((x-r)/sivu);i<=floor((x+r)/sivu);i++){
          const osat=rivi.get(i);
          if(osat)for(const p of osat)osumat.add(p);
        }
      }
      const tulos=[];
      for(const {tie,a,b} of [...osumat].sort((a,b)=>polut.indexOf(a.tie)-polut.indexOf(b.tie)||a.a.s-b.a.s)){
        const v=tulos.at(-1);
        if(v&&v.tie===tie&&v.loppu===a.s)v.loppu=b.s;
        else tulos.push({tie,alku:a.s,loppu:b.s});
      }
      return tulos;
    }
    // Kyläkilvet ja risteyksen molemmat tulosuunnat. Nimet tulevat luettelosta.
    const viitat=[];
    for(const q of [...kylat,...risteykset]){
      const tie=polut.find(t=>t.id===q.tie);
      const sivu=polut.find(t=>t!==tie&&hypot(t.pts[0][0]-q.x,t.pts[0][1]-q.z)<1);
      for(const e of [1,-1]){
        const p=tie.piste(q.s-e*(sivu?26:q.r)),d=e*(tie.w+2.8);
        const x=p.x+p.dz*d,z=p.z-p.dx*d;
        const nimi=sivu?paikat.find(a=>a.tie===sivu.id&&a.laji==='paa')?.nimi||sivu.nimi:q.nimi;
        viitat.push({x,z,y:height(x,z),a:atan2(e*p.dx,e*p.dz),nimi,nuoli:sivu?e:0,r:.13,h:2.75,why:'Tienviitta'});
      }
    }
    const verkko={height,ground,slope,surface,water,roadNear,laakso,polut,paikat,siemen,alue,origo,valit,viitat};
    if(C){verkko.c=true;cTienvarsi(C,verkko)}
    return verkko;
  }
