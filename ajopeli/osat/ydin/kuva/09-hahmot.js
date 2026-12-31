  /* ---- Kuski ja pyörä ---- */
  const folds=(p,k=.004)=>bump(p,(x,y,z)=>k*(sin(y*47+x*30)*.6+sin(y*83-z*41+x*17)*.4),.008);
  const reflect_=s=>{const o=sheet();for(const [a,n,c,k,g] of s.p)o.v([-a[0],a[1],a[2]],[-n[0],n[1],n[2]],c,k,g);o.i.push(...s.i);return o};
  const mine=(s,ink=1)=>{const m=model(s,ink);m.self=1;return m};
  // Varjon kaksonen: lähekkäiset pisteet yhdistetään. Ääriviiva säilyy, kolmioita jää murto-osa.
  function caster(m,s,h){
    const at=new Map(),to=[],p=[],i=[];
    s.p.forEach(([a,n,c,k])=>{const key=a.map(v=>Math.round(v/h)).join();let q=at.get(key);if(q===undefined){at.set(key,q=p.length);p.push([[0,0,0],n,c,k,0,0])}const e=p[q];for(let j=0;j<3;j++)e[0][j]+=a[j];e[5]++;to.push(q)});
    for(const e of p)for(let j=0;j<3;j++)e[0][j]/=e[5];
    for(let j=0;j<s.i.length;j+=3){const [a,b,c]=[to[s.i[j]],to[s.i[j+1]],to[s.i[j+2]]];if(a!==b&&b!==c&&a!==c)i.push(a,b,c)}
    if(!i.length)return m;m.low=model({p,i},0);m.low.self=2;return m;
  }
  const G=.0190,eyeWhite=0xfdfbf6;
  const cast0=(s,h=.034,ink=1)=>caster(mine(s,ink),s,h);
  const rib=(p,k)=>bump(p,(x,y,z)=>.0026*cos(atan2(x,z)*k)*sat((.235-y)*16),.006);
  // Värisarjojen harmaat: A (gloss 1), B ja C. Oikea väri tulee kuskin numerosta (03-varjostimet.js).
  const A1=0xffffff,B1=0xfffffe,C1=0xfffefe;
  /* Tarkkuudet: 0 lähellä, 1 keskellä, 2 kaukana. Luku on muodon ruudun kerroin: isompi luku, vähemmän kolmioita. */
  const TARKKUUS=[1,1.75,2.7];
  // Kuskin vaatteet: osat/kuskit/vaatteet.js.
  const Vaatteet={};
  /*VAATTEET*/
  // Kevyimmällä mallilla ei ole ääriviivaa: kaukaa sitä ei erota, ja puolet piirtokutsuista jää pois.
  const viivatta=o=>{for(const v of Object.values(o))if(v&&v.vao)v.ink=0;else if(v&&typeof v==='object')viivatta(v);return o};
  const puku=(k,tarkkuus)=>{const o=kerran(Vaatteet.perus,k.varit,TARKKUUS[tarkkuus]);return tarkkuus===2?viivatta(o):o};
  /* ---- Kulkuneuvojen mallit ja kuskin asento kyydissä: osat/ajoneuvot/mallit. Yksi tiedosto kulkuneuvoa kohti.
     osat(q) tekee mallit tarkkuuskertoimella q: body, front ja pyörien mallit. pyorat luettelee pyörät: malli, paikka [x,y,z], säde, etu (kääntyy ohjauksesta) ja leveys.
     ohjaus: keulan nivel ja akseli, tai kartingissa pelkät pyörät ja ratti. ---- */
  const metal={tank:C1,tank2:0xf3e6c4,dark:0x2b2a33,steel:0xb8bcc6,black:0x24222a,seat:0x4a3a3a,rust:0xa86a4a,rim:0xcfae62,red:0xff5a3c,lamp:0xfff1c4,glow:0x7dfbe6,cable:0xff9a3a,frame:0x3b3746,crate:0xe0a63a};
  // Leveä ja litteä nappularengas: korkeus tulee kumista, vanne jää pieneksi. Nappulat ovat osa muotoa. R säde, W puolileveys, paksu puolet kumin korkeudesta.
  const nappularengas=({R,W,paksu,palat=11,syva=.040})=>{
    const mid=R-paksu,k=paksu*.62,olka=W*.52,soft=(d,w)=>sat(.5+d/w),lug=(x,y,z)=>{
      // Keskellä vuorottelevat palat, reunoissa isot olkapäänappulat.
      const a=atan2(y,z)/TAU*palat,q=abs(x),edge=q>olka,row=edge?a+.5:a+(x<0?.25:-.25)+q*2.2,f=abs(row-floor(row)-.5)*2;
      return soft((edge?.60:.56)-f,.16)*soft(abs(q-olka)-.012,.012)*(edge?1:soft(q-.010,.010));
    };
    return {c:(x,y,z)=>hypot(y,z)>R-.022?0x2f2c36:metal.black,k:0,b:[-W-.01,-R-.01,-R-.01,W+.01,R+.01,R+.01],f:(x,y,z)=>{
      const r=hypot(y,z),crown=.45*x*x,p=abs(x)-W+k,q=abs(r-mid)-paksu+k,d=hypot(max(p,0),max(q,0))+min(max(p,q),0)-k;
      return (r>mid?d+crown+syva*(1-lug(x,y,z)):d)*.8;
    }};
  };
  const Kulkuneuvot={};
  /*MALLIT*/
  // Mallit tehdään vasta, kun kulkuneuvo tulee ruudulle.
  const kulkuneuvo=g=>Kulkuneuvot[g.ajoneuvo.id],veistaOsat=(K,q)=>{const o=K.osat(TARKKUUS[q]);return q===2?viivatta(o):o},osatOf=(K,q)=>kerran(veistaOsat,K,q);

  /* ---- Riippuliidin: kaksi purjepuolikasta kölin ympärillä, paikattu eri kankaista. Origo kölillä, z eteen. ---- */
  const kite=(()=>{
    const span=2.35,n=12,m=5,sail=sheet(),at=(u,v)=>{
      const front=1.42-2.06*u**1.08,back=-1.20+.42*u-.13*abs(sin(u*PI*3))*(1-u*.4)-.18*smooth((u-.8)/.2),chord=front-back;
      return [span*u,.30*sin(PI*min(1,u*.92+.04))-.20*u+.085*chord*sin(PI*v)-.05*sin(u*PI*6)**2*v,front-chord*v];
    };
    const paint=(u,v)=>v<.10?0x3b3746:u>.86?0x1f8a86:u>.30&&u<.46&&v>.45&&v<.82?0xa86a4a:Math.floor(u*5.2)&1?0xf3e6c4:0xd9482c;
    for(const side of [1,-1]){
      const id=(i,j)=>{const u=i/n,v=j/m,p=at(u,v),a=sub(at(min(1,u+.02),v),at(max(0,u-.02),v)),b=sub(at(u,max(0,v-.02)),at(u,min(1,v+.02)));let q=unit(cross(b,a));if(q[1]<0)q=mul(q,-1);return {p:side>0?add(p,[0,.012,0]):p,n:mul(q,side)}};
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        const c=paint((i+.5)/n,(j+.5)/m),k=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>{const q=id(a,b);return sail.v(q.p,q.n,c)});sail.i.push(k[0],k[1],k[2],k[0],k[2],k[3]);
      }
    }
    // Etureunan putki, poikkipuu ja kaksi latta.
    for(let i=0;i<n;i++)sail.tube(at(i/n,0),at((i+1)/n,0),.034,0x3b3746,.034,6);
    sail.tube([0,-.03,.02],add(at(.60,.45),[0,-.05,0]),.022,0xb8bcc6,.018,5);
    for(const u of [.36,.70])sail.tube(add(at(u,.05),[0,-.012,0]),add(at(u,.97),[0,-.012,0]),.011,0xb8bcc6,.011,4);
    const mast=sheet();
    mast.tube([0,1,1.46],[0,1,-1.24],.034,0x3b3746,.030,7);
    for(const s of [-1,1]){mast.tube([s*.20,-.02,.42],[s*.02,1,.10],.024,0xb8bcc6,.024,6);mast.tube([s*.13,-.16,-.50],[s*.02,1,-.02],.022,0xb8bcc6,.022,6)}
    for(const z of [1.2,-1.0])mast.tube([0,1,z],[0,.0,z>0?.42:-.5],.007,0xff9a3a,.007,4);
    return {right:mine(sail),left:mine(reflect_(sail)),mast:mine(mast)};
  })();

