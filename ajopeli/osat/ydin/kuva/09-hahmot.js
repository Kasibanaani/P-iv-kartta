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
  /* ---- Moottoripyörä: itse rakennettu. Matala runko, ylileveät nappularenkaat, polttomoottorin rinnalla sähköveto takanavassa.
     Vasemmalla akkukanisteri ja oranssi kaapeli, oikealla kaksi lyhyttä putkea. Origo maassa, z eteen. ---- */
  const metal={tank:C1,tank2:0xf3e6c4,dark:0x2b2a33,steel:0xb8bcc6,black:0x24222a,seat:0x4a3a3a,rust:0xa86a4a,rim:0xcfae62,red:0xff5a3c,lamp:0xfff1c4,glow:0x7dfbe6,cable:0xff9a3a,frame:0x3b3746,crate:0xe0a63a};
  const wheelR=.330,axleF=.86,axleB=-.70,headAt=[.93,.50],headAxis=[.575,-.38];
  const pyoramalli=q=>{
    const veista=(ps,h)=>sculpt(ps,h*q);
    const bolt=metal.frame,fin=0x8a8e9b,left=(x,a,b)=>x<0?a:b;
    const body=veista([
      // Kotelo on hitsattu levyistä: keula leveä, vasen kylki paikattu ruosteisella levyllä.
      swing(box(0,.800,.185,.158,.092,.300,.050,(x,y,z)=>abs(x)<.042?metal.tank2:x<-.10&&z>-.02&&z<.22&&y<.86?metal.rust:metal.tank,.02),'x',[0,.800,.185],.13),
      both(swing(box(.205,.735,.400,.034,.100,.140,.022,(x,y,z)=>z>.500?bolt:y>.780?metal.tank2:z>.375&&abs(y-.70)<.055&&((y-.645)/.037+9)%1<.5?bolt:metal.tank,.015),'y',[.205,.735,.400],-.20)),
      // Matala satula ja lyhyt perä, takarengas jää näkyviin.
      swing(box(0,.785,-.270,.142,.050,.255,.042,metal.seat,.02),'x',[0,.785,-.270],-.08),swing(box(0,.838,-.560,.132,.072,.135,.040,(x,y,z)=>abs(x)<.042?metal.tank2:metal.tank,.03),'x',[0,.838,-.560],-.24),
      box(0,.850,-.700,.124,.022,.020,.010,metal.red),box(0,.790,-.660,.158,.022,.040,.014,bolt),
      // Putkirunko.
      both(cap(.060,.905,.490,.190,.640,.020,.026,.026,bolt)),both(cap(.190,.640,.020,.140,.775,-.580,.026,.024,bolt)),both(cap(.060,.860,.500,.185,.360,.330,.028,.026,bolt)),both(cap(.185,.360,.330,.200,.340,-.160,.028,.030,bolt)),both(cap(.200,.340,-.160,.190,.640,.020,.028,.026,bolt)),
      // Moottori: matala lohko, ripasylinteri ja kopat. Oikealla kytkinkoppa, vasemmalla hehkuva staattori.
      box(0,.450,.080,.170,.140,.215,.045,metal.steel,.02),...[0,1,2,3].map(i=>box(0,.600+.042*i,.120+.012*i,.172,.0130,.135,.010,i&1?fin:bolt)),
      cap(.150,.450,.030,.232,.450,.030,.118,.100,bolt,.01),cap(.225,.450,.030,.244,.450,.030,.066,.060,fin,.004),
      cap(-.150,.450,.030,-.226,.450,.030,.122,.112,bolt,.01),swing(ring(-.232,.450,.030,.080,.022,.024,metal.glow),'z',[-.232,.450,.030],PI/2),cap(-.226,.450,.030,-.250,.450,.030,.046,.040,metal.rim),
      box(0,.285,.060,.150,.020,.230,.014,fin),
      // Akkukanisteri ja kaapeli takanapaan.
      box(-.245,.600,-.300,.062,.098,.135,.026,(x,y,z)=>abs(z+.300)<.022||abs(z+.395)<.016||abs(z+.205)<.016?bolt:metal.crate),box(-.309,.640,-.300,.008,.018,.085,.006,metal.glow),
      cap(-.262,.520,-.420,-.300,.450,-.560,.017,.017,metal.cable,.008),cap(-.300,.450,-.560,-.285,wheelR+.02,-.690,.017,.017,metal.cable,.008),
      // Lyhyet putket oikealla.
      cap(.160,.660,.250,.262,.560,.120,.036,.038,metal.rust,.01),cap(.262,.560,.120,.272,.590,-.180,.040,.042,metal.rust,.01),cap(.272,.590,-.180,.288,.665,-.600,.058,.062,metal.steel,.008),cap(.288,.665,-.600,.289,.674,-.650,.042,.042,metal.black),
      cap(.165,.600,.220,.268,.455,.100,.034,.036,metal.rust,.01),cap(.268,.455,.100,.276,.470,-.180,.038,.040,metal.rust,.01),cap(.276,.470,-.180,.290,.530,-.560,.052,.056,metal.steel,.008),cap(.290,.530,-.560,.291,.538,-.610,.038,.038,metal.black),
      // Rakettimoottori: samaa putkea kuin pakoputket, suutin taaksepäin ja kaksi pantaa kiinni perässä.
      cap(0,.955,-.440,0,.975,-.820,.062,.066,metal.steel,.008),cap(0,.955,-.440,0,.953,-.400,.050,.034,metal.rust,.01),cap(0,.976,-.835,0,.982,-.945,.050,.084,metal.rust,.004),cap(0,.983,-.946,0,.984,-.962,.060,.060,metal.black),
      ...[-.52,-.74].map(z=>box(0,.915,z,.074,.052,.016,.010,bolt,.008)),cap(.058,.930,-.470,.120,.800,-.380,.014,.014,metal.cable,.006),
      // Leveä takahaarukka ja kaksi näkyvää iskunvaimenninta.
      both(cap(.215,.400,-.130,.238,wheelR,axleB,.044,.040,fin)),both(cap(.232,wheelR,axleB-.020,.262,wheelR,axleB-.020,.050,.044,bolt)),
      both(cap(.205,.450,-.500,.165,.760,-.400,.022,.024,metal.steel)),both(cap(.200,.500,-.484,.177,.670,-.430,.040,.040,metal.red-0x2a1a10)),
      both(cap(.200,.365,.050,.300,.365,.050,.022,.026,metal.black))
    ],.0310);
    const front=veista([
      // Paksu ylösalainen haarukka leveän renkaan ympärillä.
      both(cap(.190,wheelR,axleF,.180,.590,.720,.034,.036,metal.steel)),both(cap(.180,.590,.720,.160,.985,.464,.052,.050,(x,y,z)=>y<.645?bolt:y>.705&&y<.790?metal.tank:metal.tank2)),both(cap(.170,wheelR,axleF,.226,wheelR,axleF,.046,.044,bolt)),
      swing(box(0,.790,.592,.200,.026,.052,.016,bolt),'x',[0,.790,.592],.58),swing(box(0,.965,.477,.190,.024,.052,.016,bolt),'x',[0,.965,.477],.58),
      // Lyhyt lokasuoja renkaan päällä.
      ...[-.62,-.22,.18].map(a=>swing(box(0,wheelR+.375,axleF,.166,.017,.088,.014,(x,y,z)=>abs(x)<.042?metal.tank2:metal.tank,.02),'x',[0,wheelR,axleF],a)),both(cap(.160,.690,.760,.186,.560,.752,.016,.016,bolt)),
      // Matala tanko, leveät kahvat ja mittaritaulu.
      cap(-.200,1.020,.440,.200,1.020,.440,.024,.024,bolt,.01),both(cap(.200,1.020,.440,.425,1.030,.300,.022,.022,metal.steel,.01)),both(cap(.300,1.026,.378,.450,1.032,.285,.032,.032,metal.black)),both(cap(.330,1.010,.430,.462,1.015,.345,.034,.026,metal.tank,.01)),
      swing(box(0,1.050,.480,.080,.046,.014,.010,(x,y,z)=>abs(x)<.062&&y>1.022&&y<1.080?metal.glow:bolt),'x',[0,1.050,.480],-.50),
      // Kulmikas valo häkissä: kaksi leveää valopalkkia.
      box(0,.890,.625,.150,.092,.050,.026,bolt),box(0,.932,.676,.124,.030,.020,.012,metal.lamp),box(0,.850,.676,.124,.030,.020,.012,metal.lamp),both(box(.146,.890,.680,.014,.086,.018,.008,fin)),
      swing(box(0,1.020,.585,.130,.062,.012,.010,metal.tank),'x',[0,1.020,.585],.62)
    ],.0285);
    // Rengas on leveä ja litteä: korkeus tulee kumista, vanne jää pieneksi. Nappulat ovat osa muotoa.
    const wheel=(()=>{
      const W=.188,mid=wheelR-.084,soft=(d,w)=>sat(.5+d/w),lug=(x,y,z)=>{
        // Keskellä vuorottelevat palat, reunoissa isot olkapäänappulat.
        const a=atan2(y,z)/TAU*11,q=abs(x),edge=q>.098,row=edge?a+.5:a+(x<0?.25:-.25)+q*2.2,f=abs(row-Math.floor(row)-.5)*2;
        return soft((edge?.60:.56)-f,.16)*soft(abs(q-.098)-.012,.012)*(edge?1:soft(q-.010,.010));
      };
      const tyre={c:(x,y,z)=>hypot(y,z)>wheelR-.022?0x2f2c36:metal.black,k:0,b:[-W-.01,-wheelR-.01,-wheelR-.01,W+.01,wheelR+.01,wheelR+.01],f:(x,y,z)=>{
        const r=hypot(y,z),crown=.45*x*x,p=abs(x)-W+.052,q=abs(r-mid)-.084+.052,d=hypot(max(p,0),max(q,0))+min(max(p,q),0)-.052;
        return (r>mid?d+crown+.040*(1-lug(x,y,z)):d)*.8;
      }};
      const q=[tyre,swing(ring(0,0,0,.168,.016,.150,metal.rim,.004),'z',[0,0,0],PI/2),cap(-.120,0,0,.120,0,0,.112,.112,fin),cap(-.150,0,0,.150,0,0,.056,.056,metal.steel),swing(ring(-.118,0,0,.086,.014,.018,metal.glow),'z',[-.118,0,0],PI/2)];
      for(let i=0;i<5;i++){const a=i*TAU/5;q.push(cap(0,sin(a)*.10,cos(a)*.10,0,sin(a)*.172,cos(a)*.172,.026,.022,metal.steel,.01))}
      return veista(q,.0280);
    })();
    const shiny=c=>c===metal.tank?.7:c===metal.tank2?.55:c===metal.steel||c===fin||c===metal.rim?.65:c===metal.red||c===metal.glow||c===metal.lamp?-.5:.12;
    body.shine=front.shine=shiny;wheel.shine=c=>c===metal.black?.05:shiny(c);
    // Vain lähin tarkkuus heittää tarkan varjon.
    return q>1?{body:mine(body),front:mine(front),wheel:mine(wheel,0)}:{body:cast0(body,.050),front:cast0(front,.045),wheel:cast0(wheel,.075,0)};
  };
  const bikeModels=TARKKUUS.map(pyoramalli);viivatta(bikeModels[2]);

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

