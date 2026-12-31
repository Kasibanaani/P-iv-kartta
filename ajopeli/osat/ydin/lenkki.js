/* Rinkirata: yksi suljettu tie, joka ajetaan kierroksina. Ei risteyksiä eikä muita teitä, joten ratoja ei voi sekoittaa.
   Kaikki radan oma tieto tulee kuvauksesta o (osat/maailmat):
     id, kierrokset, pisteet [x, z, korkeus] järjestyksessä ajosuuntaan, leveys (puolikas), sora [[mistä, mihin]] metreinä radalla, hypyt [[kohta, korkeus]],
     reuna (ruudukon puolikas), pohja(P) → (x,z) => maisema kaukana, maasto(P) → (x,z,d,y,out) => korkeus radan lähellä,
     missä d on matka tien keskelle, y tien korkeus ja out saa kertoa seinämän (out.seina metriä jyrkänteeseen) ja metsän (out.metsa 0–1),
     lammet [[x,z,säde,pinta]], kasvit(P,api), tavarat(P,api), aurinko [näkyvä, maalausvalo].
   Tulos on samaa muotoa kuin laakso, joten ajo, kisa ja piirto eivät tiedä eroa. */
function teeLenkki(o){
  const {min,max,sin,cos,abs,hypot,atan2,floor,ceil,round:pyorista,exp,sign}=Math,P=maanPohja(),{clamp,sat,lerp,smooth,wrap,random,rand,noise,fbm,ridge,lineY,nearest,PI,TAU}=P;
  /* ---- Rata: Catmull–Rom-kaari, tasavälein noin kolmen metrin pisteiksi ---- */
  const VALI=3,w=o.leveys;
  const rata=(()=>{
    const p=o.pisteet,n=p.length,A=i=>p[(i+n)%n],raw=[];
    for(let i=0;i<n;i++)for(let k=0;k<24;k++){const t=k/24,a=A(i-1),b=A(i),c=A(i+1),d=A(i+2);raw.push([0,1,2].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)))}
    raw.push(raw[0]);let L=0;for(let i=1;i<raw.length;i++)L+=hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]);
    const N=pyorista(L/VALI),v=L/N,l=[];let d=0,want=0;
    for(let i=1;i<raw.length;i++){const a=raw[i-1],b=raw[i],m=hypot(b[0]-a[0],b[1]-a[1]);while(want<=d+m&&l.length<N){const t=(want-d)/(m||1);l.push({x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t),y:lerp(a[2],b[2],t),s:want,i:l.length});want+=v}d+=m}
    // Korkeus pehmenee, hypyt lisätään sen päälle.
    let y=l.map(q=>q.y);for(let k=0;k<60;k++)y=y.map((q,i)=>(y[(i+N-1)%N]+2*q+y[(i+1)%N])/4);
    const matka=(a,b)=>{const e=abs(a-b);return min(e,L-e)};
    l.forEach((q,i)=>{q.y=y[i];for(const [s,h] of o.hypyt||[])q.y+=h*exp(-((matka(q.s,s)/6.4)**2))});
    const Q=i=>l[(i+N)%N];
    l.forEach((q,i)=>{const u=Q(i+1),t=Q(i-1),m=hypot(u.x-t.x,u.z-t.z)||1;q.dx=(u.x-t.x)/m;q.dz=(u.z-t.z)/m;q.kind=(o.sora||[]).some(([a,b])=>q.s>=a&&q.s<b)?2:0});
    l.forEach((q,i)=>{const a=Q(i-2),b=Q(i+2);q.bend=wrap(atan2(b.dx,b.dz)-atan2(a.dx,a.dz))/(4*v)});
    return Object.assign(l,{pituus:L,vali:v});
  })(),N=rata.length;
  // Tieosuudet pinnan mukaan. Piirto ja pinta lukevat samat osuudet.
  const roads=[];
  for(let i=0;i<N;i++){
    const q=rata[i];let r=roads[roads.length-1];if(!r||r.kind!==q.kind)roads.push(r={id:roads.length,name:o.id+roads.length,kind:q.kind,w,line:[]});q.r=r;r.line.push(q);
    if(i<N-1&&rata[i+1].kind!==q.kind)r.line.push({...rata[i+1],r});
  }
  {const r=roads[roads.length-1];r.line.push({...rata[0],r})}
  for(const r of roads){let s=0;r.line=r.line.map((q,i)=>{if(i)s+=hypot(q.x-r.line[i-1].x,q.z-r.line[i-1].z);const c={...q,r,s,i,k:r.kind,w};return c});r.length=s}

  /* ---- Ruudukko ---- */
  const cell=2,E=o.reuna,X0=-E,Z0=-E,NX=E+1,NZ=E+1,X1=E,Z1=E,land=o.pohja(P),muoto=o.maasto(P),n0=NX*NZ;
  const H=new Float32Array(n0),tar=new Uint8Array(n0),dirt=new Uint8Array(n0),crop=new Uint8Array(n0),woods=new Uint8Array(n0),wet=new Float32Array(n0).fill(99),level=new Float32Array(n0).fill(-99),roadD=new Float32Array(n0).fill(99),roadP=new Array(n0),seina=o.seinat?new Float32Array(n0).fill(99):null;
  {
    const R=o.vaikutus||96,D=new Float32Array(n0).fill(1e9),paino=new Float32Array(n0),summa=new Float32Array(n0);
    for(const r of roads)for(let k=1;k<r.line.length;k++){
      const a=r.line[k-1],b=r.line[k],ux=b.x-a.x,uz=b.z-a.z,l=ux*ux+uz*uz||1;
      const x0=max(0,floor((min(a.x,b.x)-R-X0)/cell)),x1=min(NX-1,ceil((max(a.x,b.x)+R-X0)/cell)),z0=max(0,floor((min(a.z,b.z)-R-Z0)/cell)),z1=min(NZ-1,ceil((max(a.z,b.z)+R-Z0)/cell));
      for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
        const x=X0+i*cell,z=Z0+j*cell,t=sat(((x-a.x)*ux+(z-a.z)*uz)/l),d=hypot(x-a.x-ux*t,z-a.z-uz*t),g=j*NX+i;if(d>R)continue;
        // Lähin tie määrää korkeuden, mutta raja kahden osuuden välissä on liukuva.
        const f=1/(d*d+4)**2*(1-smooth(d/R)+1e-3);paino[g]+=f;summa[g]+=f*lerp(a.y,b.y,t);
        if(d<D[g]){D[g]=d;if(d-w<roadD[g]){roadD[g]=d-w;roadP[g]=t<.5?a:b}}
        if(d<w+4){const e=.5*(noise(i*.8,j*.8)-.5);if(r.kind===2)dirt[g]=max(dirt[g],255*sat(1.25-(d-w*.75)*.75+e));else{tar[g]=max(tar[g],255*sat(1-(d-w+.4)*.8));dirt[g]=max(dirt[g],255*sat(1.15-(d-w-.6)*.62+e))}}
      }
    }
    const out={seina:99,metsa:0};
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
      const g=j*NX+i,x=X0+i*cell,z=Z0+j*cell,far=land(x,z);if(D[g]>=R){H[g]=far;out.metsa=0;if(o.kaukana)woods[g]=255*sat(o.kaukana(P,x,z,far));continue}
      const y=summa[g]/paino[g],d=D[g];out.seina=99;out.metsa=0;
      let h=muoto(x,z,d,y,out,far);h=lerp(h,far,smooth((d-R*.72)/(R*.26)));
      // Tie leikkaa maaston: tasainen ajorata ja luiska kahta puolta.
      const e=d-w-1.3;h=e<=0?y:lerp(y,h,smooth(e/9));H[g]=h;woods[g]=255*sat(out.metsa);if(seina)seina[g]=out.seina;
    }
    for(const [lx,lz,lr,ly] of o.lammet||[])for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
      const g=j*NX+i,x=X0+i*cell,z=Z0+j*cell,q=hypot(x-lx,z-lz);if(q>lr*1.6+30)continue;
      const e=q-lr*(1+.34*(fbm(x/46+3,z/46,2)-.5)*2);if(e<wet[g]&&D[g]>w+12){wet[g]=e;level[g]=ly;H[g]=e<0?ly-.12-2.2*(1-exp(e*.22)):lerp(ly-.05,max(H[g],ly+.4),smooth(e/16));if(e<6)woods[g]=0}
    }
  }
  const pinta=maanPinta(P,{H,tar,dirt,wet,level,roadP,NX,NZ,X0,Z0,cell,land}),{height,grid,ground,slope,surface,water,roadNear,onBridge}=pinta;
  for(const r of roads)for(const q of r.line)q.y=height(q.x,q.z);

  /* ---- Esteet, tavarat ja kasvit ---- */
  const blocks=[],round=[],builds=[],props=[],lamps=[],rails=[],posts=[],poles=[],trees=[];
  function box(x,z,a,hw,hd,h,why,extra={}){const b={x,z,a,hw,hd,y:height(x,z),h,why,c:cos(a),s:sin(a),r:hypot(hw,hd),...extra};blocks.push(b);return b}
  const kohta=(s,ohi=0)=>{const k=((s%rata.pituus)+rata.pituus)%rata.pituus/rata.vali,i=floor(k)%N,a=rata[i],b=rata[(i+1)%N],t=k-floor(k),dx=lerp(a.dx,b.dx,t),dz=lerp(a.dz,b.dz,t),x=lerp(a.x,b.x,t)+dz*ohi,z=lerp(a.z,b.z,t)-dx*ohi;return {x,z,y:height(x,z),a:atan2(dx,dz),dx,dz,bend:a.bend,kind:a.kind}};
  const matkaTielle=(x,z)=>grid(roadD,x,z,99);
  // Maaliportti seisoo lähtöviivalla. Pylväät ovat törmäyksessä.
  const LAHTO=o.lahto??48,goal={...kohta(LAHTO),s:LAHTO};
  for(const e of [-1,1]){const q=kohta(LAHTO,e*5.4);round.push({x:q.x,z:q.z,r:.5,h:7,why:'Portti'})}
  const api={rata,kohta,height,grid,matkaTielle,woods,box,round,blocks,props,posts,poles,trees,rails,builds,wet,random,rand,slope,LAHTO,
    puu(k,x,z,h,extra){const t={k,x,z,y:height(x,z),h,i:floor(random()*3),a:rand(0,TAU),...extra};trees.push(t);round.push({x,z,r:k===3?h*.46:(o.runko?.[k]??.16+h*.013),h:k===3?h*.7:h,why:k===3?'Kivi':'Puu',tree:t,soft:o.pehmeat?.includes(k)?1:0});return t}};
  o.tavarat?.(P,api);o.kasvit?.(P,api);
  // Reunapaalut kertovat tien suunnan, nuolitaulut tiukat mutkat ulkoreunassa.
  {
    let viime=-99;
    for(let i=0;i<N;i++){const q=rata[i];if(abs(q.bend)<1/62||q.s-viime<9||abs(q.s-LAHTO)<12)continue;const e=-sign(q.bend),p=kohta(q.s,e*(w+2.1));if(blocks.some(b=>hypot(b.x-p.x,b.z-p.z)<b.r+.6)||matkaTielle(p.x,p.z)<1.2)continue;viime=q.s;posts.push({x:p.x,z:p.z,y:p.y,a:p.a,t:-1,nuoli:sign(q.bend)})}
    for(let i=0;i<N;i+=o.paalut||7)for(const e of [-1,1]){const p=kohta(rata[i].s,e*(w+1.1));if(posts.some(q=>hypot(q.x-p.x,q.z-p.z)<4)||abs(rata[i].s-LAHTO)<10)continue;posts.push({x:p.x,z:p.z,y:p.y,a:p.a,t:-1})}
  }
  // Mikään este ei jää tielle eikä aivan sen reunaan.
  const vapaa=q=>q.why==='Portti'||matkaTielle(q.x,q.z)-q.r>(q.tree?.8:.3);
  for(const l of [round,blocks])for(let i=l.length-1;i>=0;i--)if(!vapaa(l[i])){const q=l[i];l.splice(i,1);if(q.tree)trees.splice(trees.indexOf(q.tree),1)}

  /* ---- Reitti: kierrokset peräkkäin yhdeksi matkaksi ----
     Kisa näkee pitkän tien, jossa sama lenkki toistuu, joten sijat, ajolinjat ja tarkistuspisteet toimivat samalla tavalla kuin laaksossa. */
  const reitti=(kierrokset=>{
    const line=[],alku=LAHTO,K=rata.vali,yht=ceil((alku+kierrokset*rata.pituus+130)/K);
    for(let i=0;i<=yht;i++){const q=rata[i%N];line.push({x:q.x,z:q.z,y:height(q.x,q.z),s:i*K,r:q.r,i,dx:q.dx,dz:q.dz,w,kind:q.kind,bend:q.bend})}
    const lohkot=pyorista(rata.pituus/105),portit=[];for(let k=1;k<=kierrokset*lohkot;k++)portit.push(alku+k*rata.pituus/lohkot);
    return {line,length:line[line.length-1].s,vali:K,alku,maali:alku+kierrokset*rata.pituus,portit,liitos:[],kierros:{n:kierrokset,matka:rata.pituus,pisteet:N,portteja:lohkot}};
  })(o.kierrokset);
  const p0=kohta(LAHTO-6),start={x:p0.x,z:p0.z,yaw:p0.a};
  return {...P,land,height,ground,slope,surface,water,grid,roadNear,onBridge,roads,river:[],bridge:null,station:null,tunnel:null,start,goal,builds,props,lamps,rails,posts,poles,trees,blocks,round,sizes:{},...maanEsteet(P,blocks,round),reitti,rata,
    // Radan vieressä on irtohiekkaa tai hankea: siellä pääsee ajamaan, mutta oikaisu häviää aina tielle.
    pehmea:.62,
    maps:{H,tar,dirt,crop,woods,wet,level,roadD,NX,NZ,X0,Z0,X1,Z1,cell,seina},main:roads[0].line,aurinko:o.aurinko,
    // Jyrkänne: etäisyys seinämään ja suunta siitä poispäin. Laaksossa tätä ei ole.
    seina:seina?(x,z)=>{const d=grid(seina,x,z,99);if(d>3)return null;const gx=grid(seina,x+1,z,99)-grid(seina,x-1,z,99),gz=grid(seina,x,z+1,99)-grid(seina,x,z-1,99),m=hypot(gx,gz)||1;return [d,gx/m,gz/m]}:null};
}
