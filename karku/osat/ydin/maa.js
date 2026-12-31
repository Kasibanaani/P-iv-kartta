'use strict';
// Laakso ilman piirtoa: maasto, joki, tiet, kylä ja metsä. x itään, y ylös, z pohjoiseen. Metrejä.
const Maa=(()=>{
  const {min,max,sin,cos,sqrt,abs,hypot,atan2,floor,ceil,exp,pow,sign,PI}=Math,TAU=PI*2;
  const clamp=(n,l,h)=>max(l,min(n,h)),sat=n=>clamp(n,0,1),lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{t=sat(t);return t*t*(3-2*t)},follow=(a,b,k,dt)=>lerp(a,b,1-exp(-k*dt));
  const wrap=a=>a-TAU*floor((a+PI)/TAU);
  let seed=20441;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rand=(a,b)=>a+(b-a)*random();

  /* ---- Kohina ---- */
  const lattice=Float32Array.from({length:65536},random);
  function noise(x,z){
    const i=floor(x),j=floor(z);let u=x-i,v=z-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);
    const a=(j&255)<<8,b=(j+1&255)<<8,c=i&255,d=i+1&255;
    return lerp(lerp(lattice[a|c],lattice[a|d],u),lerp(lattice[b|c],lattice[b|d],u),v);
  }
  const fbm=(x,z,n=4)=>{let a=.5,s=0,t=0;for(let i=0;i<n;i++){s+=a*noise(x,z);t+=a;const u=x*1.62-z*1.22+17.1;z=x*1.22+z*1.62+9.7;x=u;a*=.5}return s/t};
  // Harjanteet: jokainen kerros on käännetty, joten ruudukko ei erotu.
  const ridge=(x,z,n=4)=>{let a=.5,s=0,t=0,w=1;for(let i=0;i<n;i++){const u=x*.80-z*.60+3.7;z=x*.60+z*.80+11.3;x=u;const v=1-sqrt((2*noise(x,z)-1)**2+.012),k=v*v*w;s+=a*k;t+=a;w=.35+.65*sat(v*1.25);x*=2.07;z*=2.07;a*=.46}return s/t};
  const ramp=t=>lerp(smooth(t),sat(t),.62);

  /* ---- Laakso ennen jokea ja teitä ---- */
  const axis=z=>12+58*sin(z*.0042+.6);
  const width=z=>385-165*smooth((z-300)/260)-150*smooth((-z-500)/260);
  const town=[104,-6];
  function land(x,z){
    const d=abs(x-axis(z))-width(z);
    let y=9+7.5*(fbm(x/150+3,z/150)-.5)*2+2.6*(fbm(x/41,z/41+7,2)-.5)*2;
    // Kylä seisoo tasaisella, järvi kuopassa.
    const t=hypot((x-town[0])/1.15,z-town[1]);
    y=lerp(8.6,y,smooth((t-95)/110));
    y-=13*exp(-((x+262)**2+(z+172)**2)/27000);
    y+=112*ramp((z-404)/400)-96*smooth((z-890)/480);
    y+=54*ramp((-z-392)/330)+250*smooth((-z-772)/210);
    if(d>0){
      const w=300*(1-exp(-pow(d/235,1.45)));
      const k=fbm(x/160+9,z/160,2)*70;y+=w+(ridge((x+k)/250,(z-k)/250)-.36)*185*sat(w/130)+(fbm(x/47,z/47,3)-.5)*20*sat(w/60);
      if(d>120)y+=ridge(x/980+.4,z/980+.8,3)*640*smooth((d-140)/900);
    }
    return y;
  }

  /* ---- Käyrät: tie ja joki näytteinä ---- */
  function curve(points,gap){
    const out=[],P=i=>points[clamp(i,0,points.length-1)];
    for(let i=0;i<points.length-1;i++){
      const a=P(i-1),b=P(i),c=P(i+1),d=P(i+2),n=max(1,Math.round(hypot(c[0]-b[0],c[1]-b[1])/gap));
      for(let k=0;k<n;k++){
        const t=k/n,q=[];
        for(let j=0;j<b.length;j++){
          if(j>1){q.push(lerp(b[j],c[j],t));continue}
          const m=(c[j]-a[j])*.5,o=(d[j]-b[j])*.5,t2=t*t,t3=t2*t;
          q.push((2*t3-3*t2+1)*b[j]+(t3-2*t2+t)*m+(3*t2-2*t3)*c[j]+(t3-t2)*o);
        }
        out.push(q);
      }
    }
    out.push(points[points.length-1].slice());
    let s=0;
    return out.map((q,i)=>{if(i)s+=hypot(q[0]-out[i-1][0],q[1]-out[i-1][1]);const u=out[min(i+1,out.length-1)],v=out[max(i-1,0)],l=hypot(u[0]-v[0],u[1]-v[1])||1;
      return {x:q[0],z:q[1],s,q,dx:(u[0]-v[0])/l,dz:(u[1]-v[1])/l}});
  }
  // Joki idästä järveen ja siitä länteen: x, z, puolikas leveys, penkan korkeus.
  const river=curve([[900,560,8,3],[700,470,8,4],[560,395,8,4],[430,312,8,3],[334,264,9,1.6],[232,238,8,4],[110,222,9,8.5],[0,212,9,6],[-118,150,10,3],[-196,40,14,2],
    [-232,-60,58,1.8],[-262,-170,98,1.8],[-322,-262,52,1.8],[-420,-318,13,2],[-560,-372,12,3],[-760,-420,12,4],[-980,-440,12,4]],9);
  {
    let low=1e9;
    for(const p of river){const [x,z,,b]=p.q;low=min(low,land(x,z)-b);p.y=low}
    for(let k=0;k<14;k++)for(let i=1;i<river.length-1;i++)river[i].y=min(river[i-1].y,(river[i-1].y+river[i].y*2+river[i+1].y)/4);
    // Järvi on vaakasuora.
    const lake=river.filter(p=>p.q[2]>40),y=min(...lake.map(p=>p.y));
    for(const p of river)if(p.q[2]>20)p.y=y;
    let hold=1e9;for(const p of river){p.y=min(p.y,hold);hold=p.y}
    for(const p of river)p.w=p.q[2];
  }

  /* ---- Tiet. laji 0 maantie, 1 kylän katu, 2 sorapolku ---- */
  // Uusi tie = uusi rivi loppuun. Päät liittyvät Solatiehen, tai alku tiehen from. waves = aallot, bumps = [kohta, töyssyn korkeus], ford = kahlaamo.
  const roads=[
    {name:'Solatie',kind:0,w:3.7,pts:[[-262,-806],[-236,-752],[-196,-694],[-112,-652],[-2,-622],[76,-562],[92,-480],[52,-398],[-14,-336],[-38,-252],[6,-172],[68,-108],[100,-34],[108,48],[112,140],[110,222],[114,292],[146,352],[108,414],[-8,436],[-112,454],
      [-152,484],[-118,516],[-6,520],[104,536],[146,568],[112,602],[4,606],[-88,622],[-124,654],[-90,686],[2,694],[62,724],[80,784],[66,850],[58,930]]},
    {name:'Rantatie',kind:0,w:3.2,pts:[[100,-34],[30,-18],[-58,-26],[-116,-88],[-134,-186],[-122,-276],[-84,-338],[-14,-336]]},
    {name:'Peltotie',kind:0,w:3.3,waves:1,pts:[[100,-34],[182,-52],[282,-86],[356,-168],[348,-286],[262,-384],[166,-446],[92,-480]]},
    {name:'Metsäpolku',kind:2,w:1.9,from:2,ford:[334,264],bumps:[[118,2.1],[188,1.9],[470,2.0],[540,2.3]],pts:[[356,-168],[392,-92],[404,10],[376,104],[352,186],[334,264],[348,334],[306,400],[298,470],[238,522],[146,568]]}
  ];
  const bridge={x:110,z:222,half:21,w:4.4};
  const lineY=(line,s)=>{let a=0,b=line.length-1;while(b-a>1){const m=a+b>>1;if(line[m].s<=s)a=m;else b=m}const u=line[a],v=line[b],t=sat((s-u.s)/(v.s-u.s||1));return {x:lerp(u.x,v.x,t),z:lerp(u.z,v.z,t),y:lerp(u.y,v.y,t),dx:lerp(u.dx,v.dx,t),dz:lerp(u.dz,v.dz,t),i:a}};
  const nearest=(line,x,z)=>{let k=0,m=1e9;line.forEach((p,i)=>{const d=(p.x-x)**2+(p.z-z)**2;if(d<m){m=d;k=i}});return k};
  for(const [n,r] of roads.entries()){
    const l=r.line=curve(r.pts,3);r.id=n;r.length=l[l.length-1].s;
    let y=l.map(p=>land(p.x,p.z));
    const pins=new Map();
    if(n){const a=roads[r.from||0].line,b=roads[0].line;pins.set(0,a[nearest(a,l[0].x,l[0].z)].y);pins.set(l.length-1,b[nearest(b,l[l.length-1].x,l[l.length-1].z)].y)}
    if(r.ford){const k=nearest(l,...r.ford),q=river[nearest(river,...r.ford)].y-.30;for(let i=-2;i<=2;i++)pins.set(k+i,q)}
    const span=r.kind===2?90:420;
    for(let k=0;k<span;k++){
      const e=y.slice();
      for(let i=1;i<y.length-1;i++)e[i]=(y[i-1]+y[i]*2+y[i+1])/4;
      for(const [i,v] of pins)e[i]=v;
      if(!n){e[0]=e[1]}
      y=e;
    }
    // Peltotien aallot ja polun töyssyt heittävät pyörän ilmaan.
    if(r.waves)y=y.map((v,i)=>v+1.7*sin((l[i].s-96)*.105)*smooth((l[i].s-96)/40)*(1-smooth((l[i].s-l[l.length-1].s+130)/60)));
    if(r.bumps)for(const [s,h] of r.bumps)y=y.map((v,i)=>v+h*exp(-(((l[i].s-s)/6.2)**2)));
    l.forEach((p,i)=>{p.y=y[i];p.r=r;p.k=r.kind===0&&hypot(p.x-town[0],p.z-town[1])<112?1:r.kind;p.i=i});
    l.forEach((p,i)=>{const a=l[max(0,i-4)],b=l[min(l.length-1,i+4)];p.bend=wrap(atan2(b.dx,b.dz)-atan2(a.dx,a.dz))/((b.s-a.s)||1)});
  }
  {
    const l=roads[0].line,k=nearest(l,bridge.x,bridge.z),a=l[k];bridge.y=a.y;bridge.x=a.x;bridge.z=a.z;bridge.dx=a.dx;bridge.dz=a.dz;
    for(const p of l){const d=abs((p.x-a.x)*a.dx+(p.z-a.z)*a.dz);p.bridge=hypot(p.x-a.x,p.z-a.z)<bridge.half;if(hypot(p.x-a.x,p.z-a.z)<bridge.half+16)p.y=lerp(a.y,p.y,smooth((d-bridge.half+2)/18))}
  }

  /* ---- Ruudukko: korkeus, tien paino, polku, pelto ja metsä kahden metrin välein ---- */
  const X0=-640,Z0=-830,cell=2,NX=641,NZ=881,X1=X0+cell*(NX-1),Z1=Z0+cell*(NZ-1);
  const H=new Float32Array(NX*NZ),tar=new Uint8Array(NX*NZ),dirt=new Uint8Array(NX*NZ),crop=new Uint8Array(NX*NZ),woods=new Uint8Array(NX*NZ);
  const wet=new Float32Array(NX*NZ).fill(99),level=new Float32Array(NX*NZ).fill(-99),roadD=new Float32Array(NX*NZ).fill(99),roadP=new Array(NX*NZ);
  {
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)H[j*NX+i]=land(X0+i*cell,Z0+j*cell);
    // Etäisyys rantaviivasta. Jana kerrallaan vain lähiruutuihin.
    const each=(a,b,r,f)=>{
      const x0=max(0,floor((min(a.x,b.x)-r-X0)/cell)),x1=min(NX-1,ceil((max(a.x,b.x)+r-X0)/cell)),z0=max(0,floor((min(a.z,b.z)-r-Z0)/cell)),z1=min(NZ-1,ceil((max(a.z,b.z)+r-Z0)/cell));
      const ux=b.x-a.x,uz=b.z-a.z,l=ux*ux+uz*uz||1;
      for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
        const x=X0+i*cell,z=Z0+j*cell,t=sat(((x-a.x)*ux+(z-a.z)*uz)/l),d=hypot(x-a.x-ux*t,z-a.z-uz*t);
        if(d<=r)f(j*NX+i,d,t,x,z);
      }
    };
    for(let k=1;k<river.length;k++){
      const a=river[k-1],b=river[k];
      each(a,b,max(a.w,b.w)+34,(o,d,t)=>{const e=d-lerp(a.w,b.w,t);if(e<wet[o]){wet[o]=e;level[o]=lerp(a.y,b.y,t)}});
    }
    for(let o=0;o<H.length;o++)if(wet[o]<34){
      const y=level[o],e=wet[o]+1.6*(fbm((o%NX)*.21,floor(o/NX)*.21,2)-.5);
      H[o]=e<0?y-.12-1.5*(1-exp(e*.42)):lerp(y-.05,max(H[o],y+.5),smooth(e/(5+1.3*max(0,H[o]-y))));
    }
    // Tie leikkaa rinteen: tasainen ajorata ja luiska kahta puolta.
    const w=new Float32Array(NX*NZ),v=new Float32Array(NX*NZ),best=new Float32Array(NX*NZ);
    for(const r of roads){
      const reach=r.kind===2?9:19;
      for(let k=1;k<r.line.length;k++){
        const a=r.line[k-1],b=r.line[k];
        each(a,b,r.w+reach,(o,d,t)=>{
          if(d-r.w<roadD[o]){roadD[o]=d-r.w;roadP[o]=t<.5?a:b}
          const e=d-r.w-(r.kind===2?.3:1.3);
          if(!(a.bridge||b.bridge)){
            const q=e<=0?1:1-smooth(e/(reach-1.3)),f=(q+1e-4)**3/(1+d*d*.02);
            if(q>0){w[o]+=f;v[o]+=f*lerp(a.y,b.y,t);best[o]=max(best[o],q)}
          }
          const n=.5*(noise((o%NX)*.8,floor(o/NX)*.8)-.5);
          if(r.kind===2)dirt[o]=max(dirt[o],255*sat(1.25-(d-r.w*.75)*.75+n));
          else{tar[o]=max(tar[o],255*sat(1-(d-r.w+.4)*.8));dirt[o]=max(dirt[o],255*sat(1.15-(d-r.w-.6)*.62+n))}
        });
      }
    }
    for(let o=0;o<H.length;o++)if(best[o]>0)H[o]=lerp(H[o],v[o]/w[o],best[o]);
  }
  const taps=new Float32Array(6);
  // Toisen asteen B-splini: pinta ja sen kaltevuus ovat jatkuvia.
  function sampleH(x,z){
    const u=(x-X0)/cell,v=(z-Z0)/cell,i=clamp(Math.round(u),1,NX-2),j=clamp(Math.round(v),1,NZ-2),a=u-i,b=v-j;
    const p0=.5*(.5-a)**2,p2=.5*(.5+a)**2,p1=1-p0-p2,q0=.5*(.5-b)**2,q2=.5*(.5+b)**2,q1=1-q0-q2,o=j*NX+i;
    return q0*(p0*H[o-NX-1]+p1*H[o-NX]+p2*H[o-NX+1])+q1*(p0*H[o-1]+p1*H[o]+p2*H[o+1])+q2*(p0*H[o+NX-1]+p1*H[o+NX]+p2*H[o+NX+1]);
  }
  const rim=40;
  function height(x,z){
    const e=min(x-X0,X1-x,z-Z0,Z1-z);
    if(e<=2)return land(x,z);
    const h=sampleH(x,z);
    return e<rim?lerp(land(x,z),h,smooth((e-2)/(rim-2))):h;
  }
  const grid=(A,x,z,out=0)=>{
    const u=(x-X0)/cell,v=(z-Z0)/cell;if(u<0||v<0||u>=NX-1||v>=NZ-1)return out;
    const i=floor(u),j=floor(v),a=u-i,b=v-j,o=j*NX+i;
    return lerp(lerp(A[o],A[o+1],a),lerp(A[o+NX],A[o+NX+1],a),b);
  };
  const onBridge=(x,z,m=0)=>{const a=(x-bridge.x)*bridge.dx+(z-bridge.z)*bridge.dz,b=(x-bridge.x)*bridge.dz-(z-bridge.z)*bridge.dx;return abs(a)<bridge.half+m&&abs(b)<bridge.w};
  // Lankkurampit: kiila maanpinnan päällä. Rekan perässä oleva vie auton yli.
  const ramps=[];
  function ramp_(x,z,a,len,w,h){ramps.push({x,z,a,len,w,h,s:sin(a),c:cos(a),y:0})}
  // Nykyhetken luettelot. Ajan vaihto (alempana) vaihtaa ne, paikat ja maasto pysyvät.
  let nyt={ramps};
  const rampAt=(x,z)=>{for(const r of nyt.ramps){const f=(x-r.x)*r.s+(z-r.z)*r.c;if(f<0||f>r.len)continue;if(abs((x-r.x)*r.c-(z-r.z)*r.s)<r.w)return r.y+r.h*pow(f/r.len,1.18)}return -1e9};
  // Lattia, jolla kuljetaan. from estää putoamisen sillan läpi ja nousun sille alta.
  const ground=(x,z,from=1e9)=>{const h=height(x,z);if(onBridge(x,z,3)&&from>bridge.y-2.4)return max(h,bridge.y);const r=rampAt(x,z);return r>h&&from>r+.35?r:h};
  const slope=(x,z,from)=>[(ground(x+.35,z,from)-ground(x-.35,z,from))/.7,(ground(x,z+.35,from)-ground(x,z-.35,from))/.7];
  const water=(x,z)=>grid(wet,x,z,99)<1?grid(level,x,z,-99):-99;
  const roadNear=(x,z)=>{const i=Math.round((x-X0)/cell),j=Math.round((z-Z0)/cell);return i<0||j<0||i>=NX||j>=NZ?null:roadP[j*NX+i]};
  function surface(x,z){
    if(onBridge(x,z,3))return {tar:1,dirt:0,grip:1};
    const t=grid(tar,x,z)/255,d=grid(dirt,x,z)/255;
    return {tar:sat(t*1.6),dirt:sat(d*1.4),grip:lerp(lerp(.50,.70,sat(d*1.4)),1,sat(t*1.6))};
  }

  /* ---- Rakennukset ja tavarat ---- */
  const blocks=[],round=[],builds=[],props=[],lamps=[],fires=[],rails=[],posts=[],poles=[];
  const place=(road,s,side,off)=>{const p=lineY(roads[road].line,s),x=p.x+p.dz*side*off,z=p.z-p.dx*side*off;return {x,z,y:height(x,z),a:atan2(-p.dz*side,p.dx*side),road:atan2(p.dx,p.dz)}};
  const sizes={talo:[5.2,4.4,7.6],kerros:[11.5,5.6,14],kauppa:[7.5,5.2,5.4],kirkko:[5.6,11,12],kioski:[5.2,3.4,4],lato:[6.2,9.4,8],siilo:[2.7,2.7,15],torni:[3.4,3.4,26],vaja:[2.9,2.3,3.4]};
  const roadGap=(x,z,skip)=>{let m=1e9;for(const r of roads)for(let i=0;i<r.line.length;i+=2){const p=r.line[i];m=min(m,hypot(p.x-x,p.z-z)-r.w)}return m};
  function box(x,z,a,hw,hd,h,why,extra={}){const y=height(x,z);blocks.push({x,z,a,hw,hd,y,h,why,c:cos(a),s:sin(a),r:hypot(hw,hd),...extra})}
  function build(type,x,z,a,tint=0,aika){
    const [hw,hd,h]=sizes[type],c=cos(a),s=sin(a);
    // Talo seisoo rinteessä korkeimman nurkkansa mukaan; kivijalka jatkuu alas.
    let y=-1e9;for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0]])y=max(y,height(x+u*hw*c+v*hd*s,z-u*hw*s+v*hd*c));
    const b={type,x,z,y:y-.05,a,tint};builds.push(b);
    if(aika&&sarjat[type])seinatKohteelle(blocks,b,aika);
    else{box(x,z,a,hw,hd,h,'Seinä',{type});blocks[blocks.length-1].y=y}
    return b;
  }
  const main=roads[0].line,at=(x,z)=>main[nearest(main,x,z)].s;
  const station=(()=>{
    // Huoltoasema kadun itäpuolella, katos kadun suuntaan.
    const q=place(0,at(108,48),1,15.5),c=cos(q.a),s=sin(q.a);
    const k={x:q.x,z:q.z,a:q.a,y:height(q.x,q.z)};
    build('kioski',q.x-s*9.5,q.z-c*9.5,q.a,3);
    for(const e of [-1,1]){round.push({x:q.x+c*e*5.2,z:q.z-s*e*5.2,r:.32,h:4.6,why:'Pylväs'})}
    box(q.x,q.z,q.a,1.0,.42,1.7,'Mittari');
    k.pump=[q.x,q.z];lamps.push({x:q.x,y:k.y+4.4,z:q.z,r:17,k:1});
    return k;
  })();
  const free=(x,z,r)=>roadGap(x,z)>min(r,6.2)&&!builds.some(b=>hypot(b.x-x,b.z-z)<r+hypot(...sizes[b.type].slice(0,2))*.92)&&hypot(x-station.x,z-station.z)>r+13;
  function lantern(q,on){
    props.push({k:'valo',x:q.x,z:q.z,y:q.y,a:q.a+PI,tint:on?1:0,h:6});round.push({x:q.x,z:q.z,r:.16,h:6,why:'Lyhtypylväs'});
    if(on)lamps.push({x:q.x-sin(q.a)*-1.5,y:q.y+5.4,z:q.z-cos(q.a)*-1.5,r:15,k:.8});
  }
  {
    const row=[['kerros',-1,16,1],['kauppa',1,14.5,0],['talo',-1,13,1],['talo',1,13,2],['kauppa',-1,14.5,2],['kerros',1,16,0],['talo',-1,13,0],['talo',1,14,3],['kauppa',-1,14.5,1],['talo',-1,13,2],['talo',1,13,1],['talo',-1,14,3]];
    const s0=at(68,-108)-46;
    let n=0;
    for(const [road,from,to,gap] of [[0,s0,at(112,140)+26,23],[1,24,176,24],[2,30,196,26]])for(const side of [-1,1])for(let s=from+(side>0?9:0);s<to;s+=gap){
      const [type,,off,tint]=row[(n*5+(side>0?2:0))%row.length],q=place(road,s,side,off+(road?1.5:0)),[hw,hd]=sizes[type];n++;
      if(free(q.x,q.z,max(hw,hd)))build(type,q.x,q.z,q.a+rand(-.03,.03),tint);
      else{const v=place(road,s,side,11.5);if(free(v.x,v.z,4))build('talo',v.x,v.z,v.a,n%4)}
    }
    // Kirkko mäellä kylän laidalla näkyy koko laaksoon.
    const k=[[34,58],[30,66],[24,74],[18,90],[176,28],[186,40]].find(([x,z])=>free(x,z,11));
    if(k){const [x,z]=k;build('kirkko',x,z,atan2(104-x,6-z)+PI)}
    // Takapihojen talot, lato ja siilot pelloille, vesitorni.
    for(const [x,z,t,a,i] of [[196,-112,'talo',.4,1],[52,-72,'talo',2.2,3],[158,-86,'talo',-.6,0],[60,34,'talo',1.4,2],[176,92,'talo',-1.2,1],[60,116,'vaja',.3,0]])if(free(x,z,5))build(t,x,z,a,i);
    build('lato',300,-222,.5,0);build('siilo',314,-236,0,0);build('siilo',321,-231,0,0);build('vaja',286,-206,.5,1);
    build('lato',-74,-430,1.2,1);build('talo',-104,-408,.6,2);
    build('talo',-96,-206,PI/2,0);build('vaja',-104,-190,PI/2,2);build('torni',214,30,0,0);
  }
  // Romuautot, linja-auto ja sulut. Lateraali metreinä tien keskeltä.
  const wreck=(road,s,e,a,type,tint)=>{const q=place(road,s,1,e),[hw,hd,h]=type==='bussi'?[1.3,5.2,2.7]:type==='rekka'?[1.35,6.4,3.4]:[.92,2.15,1.42];const y=ground(q.x,q.z);props.push({k:type,x:q.x,z:q.z,y,a:q.road+a,tint,h});box(q.x,q.z,q.road+a,hw,hd,h,type==='bussi'?'Bussi':type==='rekka'?'Rekka':'Auto');blocks[blocks.length-1].y=y};
  const barrel=(road,s,e)=>{const q=place(road,s,1,e),y=ground(q.x,q.z);fires.push({x:q.x,y,z:q.z});round.push({x:q.x,z:q.z,r:.42,h:1.1,why:'Tynnyri'});props.push({k:'tynnyri',x:q.x,z:q.z,y,a:0,tint:0,h:1});lamps.push({x:q.x,y:y+1.3,z:q.z,r:11,k:2,fire:1})};
  {
    const b=at(110,222);
    wreck(0,b-47,3.4,1.05,'bussi',0);wreck(0,b-21,-2.4,.35,'auto',2);wreck(0,b+6,2.6,-.2,'auto',4);wreck(0,b+34,-2.2,.5,'auto',1);
    const c=at(100,-34);
    for(const [s,e,a,t] of [[c-92,2.5,.18,1],[c-63,-2.7,3.0,3],[c-24,2.8,.5,0],[c+22,-2.6,.1,4],[c+38,2.4,2.8,2],[c+112,-1.9,.8,3]])wreck(0,s,e,a,'auto',t);
    wreck(0,at(76,-562),-2.2,.7,'auto',0);wreck(0,at(-14,-336)-70,2.3,.25,'auto',3);wreck(0,at(-38,-252)+24,-2.1,2.6,'auto',1);wreck(0,at(-38,-252)+62,2.2,.5,'auto',4);
    wreck(1,150,-1.8,.4,'auto',2);wreck(1,330,1.9,2.7,'auto',0);wreck(2,120,2.2,.3,'auto',1);wreck(2,404,-2.0,1.0,'rekka',0);
    wreck(0,at(-8,436)+8,-2.1,.2,'auto',3);wreck(0,at(104,536)-20,2.0,2.9,'auto',2);wreck(0,at(-88,622)-34,-1.9,.6,'auto',4);wreck(0,at(62,724)-8,4.4,1.15,'rekka',1);
    for(const [s,e] of [[c-40,5.6],[c+58,-5.4],[b-58,-4.6],[b+27,4.9],[at(80,784)+6,-4.8]])barrel(0,s,e);
    for(const [road,s,e,w,len,h,back] of [[2,404-15.4,-2.0,1.35,8.2,2.9,0],[0,at(-14,-336)-34,2.2,1.3,7.4,2.2,0],[1,232,1.6,1.3,7.4,2.3,0],[3,620,0,1.35,7,2.2,0],[2,610,-1.4,1.3,7.4,2.3,0]]){
      const q=place(road,s,1,e);ramp_(q.x,q.z,q.road,len,w,h);const r=ramps[ramps.length-1];r.y=height(q.x,q.z)-.05;
      const X=q.x+r.s*(len+.12),Z=q.z+r.c*(len+.12);box(X,Z,q.road,w,.10,h-.55,'Ramppi');blocks[blocks.length-1].y=r.y;
      // Korkean pään kyljet ovat umpinaiset, jottei rampin alle voi ajaa sivusta.
      for(const i of [-1,1]){const f=len*.76,g=i*(w-.06);box(q.x+r.s*f+r.c*g,q.z+r.c*f-r.s*g,q.road,.06,len*.24,.5,'Ramppi');blocks[blocks.length-1].y=r.y}props.push({k:'ramppi',x:q.x,z:q.z,y:r.y,a:q.road,tint:0,h,ramp:r});
    }
    // Paalit pellolla.
    for(let i=0;i<26;i++){const x=rand(150,335),z=rand(-400,-130);if(roadGap(x,z)>9&&!blocks.some(q=>hypot(q.x-x,q.z-z)<q.r+3)){const y=height(x,z);props.push({k:'paali',x,z,y,a:rand(0,PI),tint:0,h:1.4});round.push({x,z,r:.85,h:1.4,why:'Paali',soft:1})}}
  }
  {
    // Sähkölinja, katuvalot, kaiteet ja aurausmerkkien kaltaiset reunapaalut.
    for(const [road,side,from,to] of [[0,-1,34,at(110,222)-30],[2,1,60,roads[2].length-24]])for(let s=from,last=null;s<to;s+=43){
      const q=place(road,s,side,road?6.2:7.4);
      if(blocks.some(b=>hypot(b.x-q.x,b.z-q.z)<b.r+1.4)||roadGap(q.x,q.z)<2.2){last=null;continue}
      const p={x:q.x,z:q.z,y:q.y,a:q.road,to:last};poles.push(p);round.push({x:q.x,z:q.z,r:.2,h:8,why:'Sähkötolppa'});last=p;
    }
    for(const [road,from,to] of [[0,at(68,-108)-20,at(112,140)],[1,18,120],[2,20,120]])for(let s=from,i=0;s<to;s+=29,i++){
      const q=place(road,s,i&1?1:-1,6.1);
      if(blocks.some(b=>hypot(b.x-q.x,b.z-q.z)<b.r*.8+.8)||roadGap(q.x,q.z)<1.6)continue;
      lantern(q,(i*7+road*3)%3!==0);
    }
    for(const r of roads)if(r.kind!==2)for(const side of [-1,1]){
      const l=r.line;
      for(let i=3;i<l.length-3;i+=1){
        const p=l[i],e=r.w+1.05,x=p.x+p.dz*side*e,z=p.z-p.dx*side*e,out=height(p.x+p.dz*side*(e+9),p.z-p.dx*side*(e+9)),drop=p.y-out;
        const near=roads.some(o=>o!==r&&o.line.some((q,k)=>k%2===0&&hypot(q.x-x,q.z-z)<o.w+2.6));
        p.rail=p.rail||{};p.rail[side]=!near&&!p.bridge&&p.k!==1&&hypot(p.x-bridge.x,p.z-bridge.z)>bridge.half+1&&drop>3.1;
        if(p.rail[side]&&l[i-1].rail?.[side]){
          const q=l[i-1],X=q.x+q.dz*side*e,Z=q.z-q.dx*side*e,n=hypot(x-X,z-Z);
          rails.push({x0:X,z0:Z,y0:height(X,Z),x1:x,z1:z,y1:height(x,z)});
          blocks.push({x:(x+X)/2,z:(z+Z)/2,a:atan2(x-X,z-Z),hw:.09,hd:n/2+.12,y:(height(X,Z)+height(x,z))/2,h:.82,why:'Kaide',rail:1,r:n/2+.2,c:cos(atan2(x-X,z-Z)),s:sin(atan2(x-X,z-Z))});
        }else if(i%8===0&&!near&&!p.bridge&&p.k!==1&&!p.rail[side]){posts.push({x,z,y:height(x,z),a:atan2(p.dx,p.dz),t:-1})}
      }
    }
    for(const side of [-1,1]){
      const e=bridge.w-.12,x=bridge.x+bridge.dz*side*e,z=bridge.z-bridge.dx*side*e;
      box(x,z,atan2(bridge.dx,bridge.dz),.12,bridge.half+2.4,1.05,'Kaide',{rail:1});blocks[blocks.length-1].y=bridge.y;
    }
  }
  // Tunnelin suu etelässä ja vartiopaikka solassa.
  const start=(()=>{const p=lineY(main,66);return {x:p.x+p.dz*1.4,z:p.z-p.dx*1.4,yaw:atan2(p.dx,p.dz)}})();
  const tunnel=(()=>{const p=lineY(main,40);return {x:p.x,z:p.z,y:p.y,a:atan2(p.dx,p.dz)}})();
  const goal=(()=>{const s=at(66,850)-6,p=lineY(main,s);return {x:p.x,z:p.z,y:p.y,s,a:atan2(p.dx,p.dz)}})();
  for(const e of [-1,1]){
    const p=(o,f,u)=>[o.x+cos(o.a)*e*f+sin(o.a)*u,o.z-sin(o.a)*e*f+cos(o.a)*u];
    {const [x,z]=p(tunnel,8.6,0);box(x,z,tunnel.a,3.9,3,8,'Tunnelin suu');blocks[blocks.length-1].y=tunnel.y}
    {const [x,z]=p(goal,5.4,0);round.push({x,z,r:.5,h:7,why:'Portti'})}
  }
  {const p=lineY(main,30);box(p.x,p.z,atan2(p.dx,p.dz),5.2,1.2,6,'Sortuma')}

  /* ---- Lisätyt kylät ---- */
  // [nimi, tie, alku s, loppu s, talojen väli m, talotyypit vuorotellen]. Ohje ja esimerkki: MAAILMA.md.
  const hamlets=[];

  /* ---- Pellot ja metsä ---- */
  const field=(x,z)=>{
    const a=smooth((x-120)/34)*(1-smooth((x-372)/30))*smooth((z+430)/34)*(1-smooth((z+112)/26));
    const b=smooth((x+150)/30)*(1-smooth((x-34)/30))*smooth((z+520)/40)*(1-smooth((z+372)/30))*.9;
    return max(a,b);
  };
  const trees=[];
  {
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
      const o=j*NX+i,x=X0+i*cell,z=Z0+j*cell,h=H[o];
      const f=field(x,z);crop[o]=255*f;
      const sx=(H[o+(i<NX-1?1:0)]-H[o-(i?1:0)])/4,sz=(H[o+(j<NZ-1?NX:0)]-H[o-(j?NX:0)])/4,steep=hypot(sx,sz);
      const n=fbm(x/92+5,z/92+2,3),side=smooth((abs(x-axis(z))-width(z)*.62)/90),grove=smooth((x-300)/60)*smooth((z+130)/60)*(1-smooth((z-560)/60));
      let d=smooth((n+.26*side+.34*grove-.50)/.16);
      d*=1-smooth((steep-.80)/.35);d*=1-smooth((h-215)/90);d*=1-f;
      d*=smooth((hypot(x-town[0],z-town[1])-132)/50);d*=smooth((wet[o]-3)/7);
      woods[o]=255*sat(d);
    }
    const far=blocks.filter(b=>!b.rail);
    for(let z=Z0+12;z<Z1-12;z+=8.2)for(let x=X0+12;x<X1-12;x+=8.2){
      const u=x+rand(-3.7,3.7),v=z+rand(-3.7,3.7),d=grid(woods,u,v)/255,r=random(),k=random();
      const lone=d<.12&&random()<.045*(1-field(u,v))*smooth((hypot(u-town[0],v-town[1])-30)/70);
      if(r>d*.80+(lone?1:0))continue;
      const gap=grid(roadD,u,v,99),path=roadNear(u,v)?.r.kind===2;
      if(gap<(path?1.5:lone?3.4:5)||grid(wet,u,v,99)<2.2)continue;
      if(far.some(b=>abs(b.x-u)<b.r+2&&abs(b.z-v)<b.r+2)||hypot(u-station.x,v-station.z)<20)continue;
      const y=height(u,v);if(y>262)continue;
      const birch=lone?.55:.17+.38*smooth((noise(u/60,v/60)-.5)/.2),t=k<birch?1:k<.93?0:k<.965?2:3;
      if(t===3){trees.push({k:3,x:u,z:v,y,h:rand(.9,2.6),i:floor(random()*3),a:rand(0,TAU)});continue}
      trees.push({k:t,x:u,z:v,y,h:(t===1?rand(7,11.5):t===2?rand(6,10):rand(9,17))*(1-.35*smooth((y-120)/120)),i:floor(random()*3),a:rand(0,TAU)});
    }
    // Lisätyt kylät syntyvät viimeisenä eivätkä käytä satunnaislukuja, joten muu maailma pysyy paikallaan.
    for(const [,road,from,to,every,types] of hamlets){
      let n=0;const first=blocks.length;
      for(const side of [-1,1])for(let s=from+(side>0?every*.4:0);s<=to;s+=every,n++){
        const type=types[n%types.length],[hw,hd]=sizes[type],q=place(road,s,side,roads[road].w+hd+5),[gx,gz]=slope(q.x,q.z);
        if(free(q.x,q.z,max(hw,hd))&&hypot(gx,gz)<.28&&grid(wet,q.x,q.z,99)>hw+3)build(type,q.x,q.z,q.a+.03*sin(n*2.3),n%4);
      }
      for(let s=from+every*.7,i=0;s<to;s+=every*1.4,i++){const q=place(road,s,i&1?1:-1,roads[road].w+2.5);if(!blocks.some(b=>gap(b,q.x,q.z)[0]<.8))lantern(q,i%3!==2)}
      const fresh=blocks.slice(first);for(let i=trees.length-1;i>=0;i--)if(fresh.some(b=>gap(b,trees[i].x,trees[i].z)[0]<4.5))trees.splice(i,1);
    }
    for(const t of trees)round.push({x:t.x,z:t.z,r:t.k===3?t.h*.46:.16+t.h*.013,h:t.k===3?t.h*.7:t.h,why:t.k===3?'Kivi':'Puu',tree:t});
  }

  /* ---- Törmäysten haku ruuduittain ---- */
  const side=12,key=(i,j)=>i*4096+j;
  function hashOf({blocks,round}){
    const hash=new Map();
    for(const o of [...blocks,...round]){
      const r=o.r+(o.seina?1:0);
      for(let i=floor((o.x-r+2048)/side);i<=floor((o.x+r+2048)/side);i++)for(let j=floor((o.z-r+2048)/side);j<=floor((o.z+r+2048)/side);j++){
        const k=key(i,j);let l=hash.get(k);if(!l)hash.set(k,l=[]);l.push(o);
      }
    }
    return hash;
  }

  /* ---- Aika on kytkin ----
     Maasto, tiet ja paikat ovat yhteiset. Ajan omat erot paikassa ovat luettelossa osat/ajat/<aika>/erot.js ja
     sen matalammat törmäyskorkeudet tiedostossa mitat.js. Puuttuva tieto tarkoittaa samaa kuin nykyajassa. */
  const Erot={},Mitat={};
  /*EROT*/
  /*SARJAT*/
  const lists={blocks,round,builds,props,lamps,fires,rails,posts,poles,trees,ramps};
  const ages={nyky:koe?koealue('nyky'):{nimi:'nyky',...lists,hash:hashOf(lists)}};
  nyt=ages.nyky;
  function add(q,nimi){
    if(sizes[q.k])build(q.k,q.x,q.z,q.a||0,q.savy||0,nimi);
    else if(['auto','bussi','rekka'].includes(q.k))wreck(q.tie,q.s,q.sivu||0,q.kulma||0,q.k,q.savy||0);
    else if(q.k==='tynnyri')barrel(q.tie,q.s,q.sivu||0);
    else if(q.k==='valo')lantern(place(q.tie,q.s,(q.sivu||1)<0?-1:1,abs(q.sivu||6.1)),q.palaa!==false);
    else throw Error('erot: tuntematon laji '+q.k);
  }
  function age(nimi){
    const {uudet=[],pois=[]}=Erot[nimi]||{},from={},own={},fixed=/^(Kaide|Tunnelin suu|Sortuma|Mittari|Portti|Pylväs)$/;
    Object.assign(sizes,Mitat[nimi]?.tyypit);
    for(const k in lists)from[k]=lists[k].length;
    for(const q of uudet)add(q,nimi);
    for(const k in lists)own[k]=lists[k].splice(from[k]);
    const gone=(o,k)=>!fixed.test(o.why)&&pois.some(p=>hypot(o.x-p.x,o.z-p.z)<p.r&&(k!=='trees'&&!o.tree||p.puut)),a={nimi};let same=true;
    for(const k in lists){const kept=lists[k].filter(o=>!gone(o,k));if(kept.length===lists[k].length&&!own[k].length)a[k]=lists[k];else{a[k]=[...kept,...own[k]];same=false}}
    a.hash=same?ages.nyky.hash:hashOf(a);return a;
  }
  function vaihda(nimi='nyky'){
    if(nyt.nimi===nimi)return;
    sarjamitat(nimi);
    nyt=ages[nimi]||(ages[nimi]=koe?koealue(nimi):age(nimi));
    for(const b of nyt.blocks)if(b.type)b.h=Mitat[nimi]?.korkeus?.[b.type]??sizes[b.type][2];
  }
  const none=[],around=(x,z)=>nyt.hash.get(key(floor((x+2048)/side),floor((z+2048)/side)))||none;
  // Lyhin etäisyys kappaleeseen ja sen normaali. Negatiivinen on sisällä.
  function gap(o,x,z){
    const dx=x-o.x,dz=z-o.z;
    if(!o.hw){const d=hypot(dx,dz)||1e-6;return [d-o.r,dx/d,dz/d]}
    const u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c,p=abs(u)-o.hw,q=abs(v)-o.hd;
    let d,a=0,b=0;
    if(p>0&&q>0){d=hypot(p,q);a=p/d*sign(u);b=q/d*sign(v)}else if(p>q){d=p;a=sign(u)||1}else{d=q;b=sign(v)||1}
    return [d,a*o.c+b*o.s,-a*o.s+b*o.c];
  }
  // Kuinka pitkälle säde pääsee ennen taloa. Kamera ei mene seinän läpi.
  function clear(x,z,y,dx,dz,dy,far,r=.35){
    for(let t=.4;t<far;t+=.35){
      const X=x+dx*t,Z=z+dz*t,Y=y+dy*t;
      for(const o of around(X,Z))if(o.hw&&!o.rail&&Y<o.y+o.h&&gap(o,X,Z)[0]<r)return max(.6,t-.35);
    }
    return far;
  }
  const laakso={clamp,sat,lerp,smooth,follow,wrap,noise,fbm,ridge,land,height,ground,slope,surface,water,grid,roadNear,roads,river,bridge,lineY,nearest,town,station,start,tunnel,goal,place,
    get builds(){return nyt.builds},get props(){return nyt.props},get lamps(){return nyt.lamps},get fires(){return nyt.fires},get rails(){return nyt.rails},get posts(){return nyt.posts},get poles(){return nyt.poles},
    get trees(){return nyt.trees},get blocks(){return nyt.blocks},get round(){return nyt.round},get ramps(){return nyt.ramps},get aika(){return nyt.nimi},vaihda,erot:Erot,get korkeudet(){return Mitat[nyt.nimi]?.korkeus},
    sizes,hamlets,around,gap,clear,onBridge,field,axis,width,sarjat,koe,
    ...(koe?{ground:()=>0,height:()=>0,slope:()=>[0,0],surface:()=>({tar:1,dirt:0,grip:1}),water:()=>-99,roadNear:()=>null,onBridge:()=>false}:{}),
    maps:{H,tar,dirt,crop,woods,wet,level,roadD,NX,NZ,X0,Z0,X1,Z1,cell},PI,TAU,random,rand,main};
  laakso.maailmakoe=/*CKAYTOSSA*/;
  if(koe||!globalThis.location?.search)return laakso;
  const valinta=new URLSearchParams(location.search),maailma=valinta.get('maailma');
  const c=maailma==='c'&&laakso.maailmakoe;
  if(maailma!=='iso'&&!c)return laakso;

  /*ISOMAA*/
  // Sijainnit ovat aina metrejä. Ainoastaan piirto vähentää liikkuvan nollakohdan.
  const verkko=teeVerkko(laakso,c?cLuettelo():null),alueet=teePalat(laakso,verkko);
  const iso={verkko,palat:alueet.palat,paivita:alueet.paivita};
  const metsikko=new WeakMap();
  if(c){
    iso.c=true;
    const p=verkko.paikat.find(o=>o.laji==='keskus'&&o.id===valinta.get('kohde'))||
      verkko.paikat.find(o=>o.id==='tahkarivi');
    // Alku eteläportin puolelta kohti kylän keskustaa.
    iso.alku={x:p.x,z:p.z-82,dx:0,dz:1,id:p.id};
  }
  return Object.setPrototypeOf({
    iso,land:verkko.height,height:verkko.height,ground:verkko.ground,slope:verkko.slope,
    surface:verkko.surface,water:verkko.water,roadNear:verkko.roadNear,
    around:alueet.around,clear:alueet.clear,
    ...(c?{builds:[],props:[],lamps:[],fires:[],rails:[],posts:[],poles:[],blocks:[],round:[],ramps:[],
      onBridge:()=>false,vaihda(nimi){laakso.vaihda(nimi);alueet.vaihda()}}:{}),
    get trees(){
      const t=laakso.trees;
      if(!metsikko.has(t))metsikko.set(t,t.filter(alueet.puut));
      return metsikko.get(t);
    }
  },laakso);
})();
if(typeof module!=="undefined")module.exports=Maa;
