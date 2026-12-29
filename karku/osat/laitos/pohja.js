// Kahdeksikko. Pohjan luvut ovat metrejä. Vapaa kulkuleveys mitataan
// seinän alareunan suojakaistasta. Suunta +z on piirroksen yläreuna.
Laitos.pohja=()=>{
  const alku=[-72,-136,0],lattiat=[],seinat=[],katot=[],valot=[];
  const tummat=[0x525973,0x29695f,0xad4831,0x365689,0x75467d,0x885439];
  const raidat=[0xe1ac63,0x6bcca2,0xff9862,0x79baf0,0xda94ce,0xf2bf64];
  const laatat=[0x736f83,0x71817d,0x90766f,0x637896,0x817289,0x796f78];
  const teras=0x37374e,sauma=0x4a495d,valkea=0xfff1c4,meripihka=0xffca62;

  // Kaksi lenkkiä ja niiden välissä läpikuljettava halli. Kolmen metrin
  // seinävyöhykkeeseen mahtuvat aukko, karmit ja molemmin puolin suojareuna.
  const reitit=[
    [[-72,-144],[-72,-120],[-28,-120],[-28,-94]],
    [[-62,-94],[-62,-52],[-42,-52],[-42,-36],[26,-36],[26,-58],[46,-58],[46,-94],[-62,-94]],
    [[-12,-36],[-12,-21]], [[-12,21],[-12,36]],
    [[-36,36],[-36,62],[-56,62],[-56,104],[22,104],[22,86],[66,86],[66,48],[34,48],[34,36],[-36,36]]
  ];
  // Huonerivi = siipi, oven suunta käytävältä (x,z), käytävän keskilinja,
  // sen jälkeen aukkojen keskikohdat. Vastakkaiset seinät jakavat rungon.
  const rivit=[
    [1,-1,0,-62,-59,-74,-89],[1,1,0,-62,-65,-80],[1,0,-1,-94,-56,-41],
    [2,0,1,-94,-8,7,22],[2,0,-1,-94,-8,7,22],[2,1,0,46,-66,-81],
    [3,-1,0,-56,70,85,100],[3,1,0,-56,75,90],[3,0,1,104,-40,-25,-10],
    [4,1,0,66,53,68,83],[4,-1,0,66,62],[4,0,-1,48,50],[4,0,1,86,39,54]
  ];
  const huoneet=[],ovet=[],ruudut=new Map();
  const avain=(x,z)=>x*1024+z;
  const solu=(x,z)=>ruudut.get(avain(x,z));
  function alue(x,z,w,d,siipi,h=6.4,tyyppi='kaytava'){
    const tila={x,z,w,d,siipi,h,tyyppi};
    for(let u=x-w/2;u<x+w/2;u++)for(let v=z-d/2;v<z+d/2;v++)
      ruudut.set(avain(u,v),{x:u,z:v,tila});
    return tila;
  }
  const siipiKohdassa=(x,z)=>z<-109?0:z<0?(x<-12?1:2):(x<-12?3:4);
  for(const jono of reitit)for(let i=1;i<jono.length;i++){
    const [x,z]=jono[i-1],[u,v]=jono[i];
    // Mutkassa lattia jatkuu 4 m kumpaankin suuntaan, hallilla oven reunaan.
    const b=z+(abs(z)===21?4*sign(v-z):0),c=v-(abs(v)===21?4*sign(v-z):0);
    alue((x+u)/2,(b+c)/2,abs(x-u)+8,abs(c-b)+8,0);
  }
  function ovi(x,z,u,s){
    ovet.push(alue(x,z,u?3:4,u?4:3,s,4,'ovi'));
  }
  for(const [s,u,v,k,...rivi] of rivit)for(const t of rivi){
    const x=u?k:t,z=v?k:t;
    huoneet.push(alue(x+13*u,z+13*v,12,12,s,6.4,'huone'));
    ovi(x+5.5*u,z+5.5*v,u,s);
  }
  alue(0,0,48,36,5,12,'halli');
  for(const v of [-1,1])ovi(-12,v*19.5,0,5);
  const vari=r=>r.tila.tyyppi==='kaytava'?siipiKohdassa(r.x+.5,r.z+.5):r.tila.siipi;
  const seina=(x,z,w,d,h,c)=>seinat.push([x,z,w,d,h,0,c]);
  const katto=(x,z,w,d,y,c)=>katot.push([x,z,w,d,y,c]);

  // Yhdistä saman pinnan vierekkäiset metriruudut. Pienet laatat eivät
  // venytä ytimen 24 m piirtoalueiden näkyvyyspalloa käytävän mittaiseksi.
  function palat(ruudukko,piirra){
    const kayty=new Set();
    for(const [id,r] of ruudukko){
      if(kayty.has(id))continue;
      const {x,z,k}=r;
      const sama=(u,v)=>ruudukko.get(avain(u,v))?.k===k&&!kayty.has(avain(u,v));
      let w=1,d=1;
      while(w<12&&sama(x+w,z))w++;
      ulos:while(d<12){
        for(let i=0;i<w;i++)if(!sama(x+i,z+d))break ulos;
        d++;
      }
      for(let i=0;i<w;i++)for(let j=0;j<d;j++)kayty.add(avain(x+i,z+j));
      piirra(x+w/2,z+d/2,w,d,r);
    }
  }
  const suunnat=[[1,0],[-1,0],[0,1],[0,-1]];
  for(const r of ruudut.values()){
    const {x,z,tila}=r,s=vari(r),ovi=tila.tyyppi==='ovi';
    const laita=suunnat.some(([u,v])=>!solu(x+u,z+v));
    const tumma=(floor(x/4)+floor(z/4))&1;
    r.lattia=ovi?raidat[s]:laita?tummat[s]:laatat[s]-(tumma?0x080706:0);
    if(tila.tyyppi==='halli'){
      // Ovelta ovelle jatkuva lattiaraita sekä pilaririvien tummat pohjat.
      if(z===-11||z===10)r.lattia=sauma;
      if(x>=-15&&x<-9)r.lattia=x===-15||x===-10?0xb68245:0x6b6269;
    }
    r.k=r.lattia+tila.h*1e8;
  }
  palat(ruudut,(x,z,w,d,r)=>{
    lattiat.push([x,z,w,d,r.lattia]);
    katto(x,z,w,d,r.tila.h,teras);
  });

  // Piirrä vain vapaan alan ulkoreuna. Suora seinä on porrastettu
  // sokkelista ylöspäin. Yläosa jää kameran liikkumavaran verran sisään.
  for(const [u,v] of suunnat){
    const reuna=(x,z)=>solu(x,z)&&!solu(x+u,z+v);
    for(const r of ruudut.values()){
      const {x,z}=r;
      if(!reuna(x,z)||reuna(x-v,z-u))continue;
      const kohta=i=>solu(x+v*i,z+u*i);
      let n=1;
      while(reuna(x+v*n,z+u*n))n++;
      // Ulkokulmassa jatka seuraavaan seinään, sisäkulmassa lopeta
      // aiemmin. Näin seinä ei jatku oven poikki.
      const a=kohta(-1)?1.5:-1.5,b=n+(kohta(n)?-1.5:1.5);
      const keskikohta=(i,j,l)=>[x+.5+u*(.5+l)+v*((i+j)/2-.5),z+.5+v*(.5+l)+u*((i+j)/2-.5)];
      const koko=(pit,lev)=>u?[lev,pit]:[pit,lev];
      for(let i=0;i<n;){
        const s=vari(kohta(i)),h=kohta(i).tila.h;
        let j=i+1;
        while(j<n&&j-i<8&&vari(kohta(j))===s&&kohta(j).tila.h===h)j++;
        const leveys=j-i;
        seina(...keskikohta(i,j,.75),...koko(leveys,1.5),.6,teras);
        seina(...keskikohta(i,j,.79),...koko(leveys,1.42),.72,tummat[s]);
        katto(...keskikohta(i,j,.79),...koko(leveys,1.42),.72,raidat[s]);
        katto(...keskikohta(i,j,.75),...koko(leveys,1.5),h,teras);
        i=j;
      }
      if(b<=a)continue;
      // Pilasterit jaksottavat pitkät pinnat. Paneelin väri näkyy
      // suurena myös matalalla puhelinkameralla.
      const kpl=ceil((b-a)/6);
      for(let l=0;l<kpl;l++){
        const i=lerp(a,b,l/kpl),j=lerp(a,b,(l+1)/kpl),p=kohta(clamp(floor((i+j)/2),0,n-1));
        const s=vari(p),h=p.tila.h,ala=keskikohta(i,j,1.5);
        seina(...ala,...koko(j-i,.28),h,s===5?0x938999:0xaaa2a5);
        seina(...ala,...koko(j-i,.34),2.18,tummat[s]);
        seina(...ala,...koko(j-i,.36),1.88,raidat[s]);
        seina(...ala,...koko(j-i,.38),1.48,tummat[s]);
        seina(...keskikohta(i,i+.16,1.5),...koko(.16,.45),h,sauma);
        katto(...ala,...koko(j-i,.5),h-.5,sauma);
        if(s===5){
          katto(...ala,...koko(j-i,.58),6.4,teras);
          katto(...ala,...koko(j-i,.5),6.6,raidat[s]);
        }
      }
      // Yläkulman lattian ja katon välinen sulku.
      for(const l of [a<0?-.75:null,b>n?n+.75:null])if(l!==null){
        const xy=keskikohta(l,l,.75),h=kohta(l<0?0:n-1).tila.h;
        katto(...xy,1.5,1.5,h,teras);
        seina(...xy,1.5,1.5,.72,teras);
      }
    }
  }

  // Neljä metriä vapaa korkeus. Poikkipalkki kootaan katon osista,
  // joten aukkoon ei tule maasta asti ulottuvaa törmäyslaatikkoa.
  for(const {x,z,w,siipi:s} of ovet){
    const koko=(leveys,pituus)=>w===4?[leveys,pituus]:[pituus,leveys];
    const h=s===5?12:6.4;
    for(let i=0;i<Math.round((h-4)*5);i++)
      katto(x,z,...koko(7.2,i<4?3.2:.5),4+i*.2,i===1?raidat[s]:i<4?teras:0xbaaeb0);
    // Aukkoon kapeneva karmi jättää tilan hartioille ja kameralle.
    for(const t of [-1,1]){
      const u=w===4?t:0,v=w===4?0:t;
      seina(x+u*3.56,z+v*3.56,...koko(.48,.64),4.8,teras);
      for(let i=0;i<4;i++)
        katto(x+u*2.75,z+v*2.75,...koko(1.5,3),3.2+i*.2,i===0?raidat[s]:sauma);
    }
    // Siiven voi tunnistaa värin lisäksi oven valoviivojen määrästä.
    const lkm=s===5?1:s;
    for(const t of [-1,1])for(let i=0;i<lkm;i++){
      const poikki=(i-(lkm-1)/2)*.86,pitkin=t*1.65;
      katto(x+(w===4?poikki:pitkin),z+(w===4?pitkin:poikki),...koko(s===5?3.5:.56,.14),4.25,s===5?meripihka:valkea);
    }
  }
  // Hallin kahdeksan kantavaa pilaria. Käytävän jatke x=-12 on vapaa.
  for(const x of [-19,-5,6,19])for(const z of [-10,10]){
    seina(x,z,3.8,3.8,.65,teras);
    seina(x,z,3.5,3.5,.85,raidat[5]);
    seina(x,z,1.24,1.24,12,sauma);
    seina(x,z,1.28,1.28,4.6,tummat[5]);
    katto(x,z,1.42,1.42,4.5,meripihka);
    katto(x,z,1.6,1.6,10.8,teras);
  }
  for(const z of [-10,10]){
    for(let i=0;i<4;i++)katto(0,z,48,1.3,11.2+i*.2,sauma);
    katto(0,z,48,.28,11,meripihka);
  }
  function valaisin(x,z,h,pitkin,sade){
    const w=pitkin?.64:3.6,d=pitkin?3.6:.64;
    katto(x,z,w+.36,d+.36,h-.22,sauma);
    katto(x,z,w,d,h-.28,valkea);
    valot.push([x,h-1,z,sade]);
  }
  for(const {x,z} of huoneet)valaisin(x,z,6.4,false,11);
  for(const x of [-18,-6,6,18])for(const z of [-12,0,12])valaisin(x,z,12,true,17);
  // Vain yksi valaisin risteykseen. Ydin käyttää neljää lähintä valoa.
  for(const jono of reitit)for(let i=1;i<jono.length;i++){
    const [x,z]=jono[i-1],[a,b]=jono[i],n=ceil(hypot(x-a,z-b)/13);
    for(let j=0;j<=n;j++){
      const u=lerp(x,a,j/n),v=lerp(z,b,j/n);
      if(!valot.some(([X,,Z])=>hypot(X-u,Z-v)<7))valaisin(u,v,6.4,x===a,11);
    }
  }
  return {alku,lattiat,seinat,katot,valot};
};
