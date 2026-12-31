// Laakso ilman piirtoa: maasto, joki, tiet, kylä ja metsä. x itään, y ylös, z pohjoiseen. Metrejä.
Maailmat.laakso=()=>{
  const {min,max,sin,cos,sqrt,abs,hypot,atan2,floor,ceil,exp,pow,sign}=Math,P=maanPohja(),{clamp,sat,lerp,smooth,follow,wrap,random,rand,noise,fbm,ridge,ramp,curve,lineY,nearest,PI,TAU}=P;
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
    {name:'Metsätie',kind:2,w:2.7,from:2,ford:[334,264],bumps:[[118,2.1],[188,1.9],[770,1.9],[1110,2.2]],pts:[[356,-168],[392,-92],[404,10],[392,92],[332,126],[258,98],[200,132],[212,186],[288,182],[340,212],[334,264],[322,318],[284,348],[220,328],[190,376],[232,418],[296,424],[304,476],[238,522],[146,568]]}
  ];
  const bridge={x:110,z:222,half:21,w:4.4};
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
    // Peltotien aallot ja polun töyssyt heittävät pyörän ilmaan. Metsätien risteyksen ympärillä aallot tasoittuvat, jotta mutkaan ehtii jarruttaa.
    if(r.waves)y=y.map((v,i)=>v+1.7*sin((l[i].s-96)*.105)*smooth((l[i].s-96)/40)*(1-smooth((l[i].s-l[l.length-1].s+130)/60))*(1-smooth((l[i].s-196)/26)*(1-smooth((l[i].s-330)/40))));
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
  const {height,grid,onBridge,ground,slope,water,roadNear,surface}=maanPinta(P,{H,tar,dirt,wet,level,roadP,NX,NZ,X0,Z0,cell,land,bridge});

  /* ---- Rakennukset ja tavarat ---- */
  const blocks=[],round=[],builds=[],props=[],lamps=[],rails=[],posts=[],poles=[];
  const place=(road,s,side,off)=>{const p=lineY(roads[road].line,s),x=p.x+p.dz*side*off,z=p.z-p.dx*side*off;return {x,z,y:height(x,z),a:atan2(-p.dz*side,p.dx*side),road:atan2(p.dx,p.dz)}};
  const sizes={talo:[5.2,4.4,7.6],kerros:[11.5,5.6,14],kauppa:[7.5,5.2,5.4],kirkko:[5.6,11,12],kioski:[5.2,3.4,4],lato:[6.2,9.4,8],siilo:[2.7,2.7,15],torni:[3.4,3.4,26],vaja:[2.9,2.3,3.4]};
  const roadGap=(x,z,skip)=>{let m=1e9;for(const r of roads)for(let i=0;i<r.line.length;i+=2){const p=r.line[i];m=min(m,hypot(p.x-x,p.z-z)-r.w)}return m};
  function box(x,z,a,hw,hd,h,why,extra={}){const y=height(x,z);blocks.push({x,z,a,hw,hd,y,h,why,c:cos(a),s:sin(a),r:hypot(hw,hd),...extra})}
  function build(type,x,z,a,tint=0){
    const [hw,hd,h]=sizes[type],c=cos(a),s=sin(a);
    // Talo seisoo rinteessä korkeimman nurkkansa mukaan; kivijalka jatkuu alas.
    let y=-1e9;for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0]])y=max(y,height(x+u*hw*c+v*hd*s,z-u*hw*s+v*hd*c));
    const b={type,x,z,y:y-.05,a,tint};builds.push(b);
    box(x,z,a,hw,hd,h,'Seinä',{type});blocks[blocks.length-1].y=y;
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
  {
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
  // Tunnelin suu etelässä ja maaliportti solassa.
  const start=(()=>{const p=lineY(main,66);return {x:p.x+p.dz*1.4,z:p.z-p.dx*1.4,yaw:atan2(p.dx,p.dz)}})();
  const tunnel=(()=>{const p=lineY(main,40);return {x:p.x,z:p.z,y:p.y,a:atan2(p.dx,p.dz)}})();
  const goal=(()=>{const s=at(66,850)-24,p=lineY(main,s);return {x:p.x,z:p.z,y:p.y,s,a:atan2(p.dx,p.dz)}})();
  for(const e of [-1,1]){
    const p=(o,f,u)=>[o.x+cos(o.a)*e*f+sin(o.a)*u,o.z-sin(o.a)*e*f+cos(o.a)*u];
    {const [x,z]=p(tunnel,8.6,0);box(x,z,tunnel.a,3.9,3,8,'Tunnelin suu');blocks[blocks.length-1].y=tunnel.y}
    {const [x,z]=p(goal,5.4,0);round.push({x,z,r:.5,h:7,why:'Portti'})}
  }
  {const p=lineY(main,30);box(p.x,p.z,atan2(p.dx,p.dz),5.2,1.2,6,'Kivivyöry')}

  /* ---- Kisareitti ----
     Viisi pätkää samasta tieverkosta peräkkäin: Solatie alas, rantatie kylään, suora pelloille, metsätie ja serpentiinit solaan.
     line on sama muoto kuin teillä. alku ja maali ovat matkoja reitillä, portit tarkistuspisteiden matkat, joista kuljetaan järjestyksessä. */
  const reitti=(()=>{
    const L=roads.map(r=>r.line),n=(l,x,z)=>nearest(l,x,z),raw=[];
    const osa=(l,a,b)=>{const d=b>a?1:-1;for(let i=a;i!==b+d;i+=d){const q=l[i],p=raw[raw.length-1];if(!p||hypot(p.x-q.x,p.z-q.z)>1.2)raw.push({x:q.x,z:q.z,r:q.r})}};
    const liitos=[];
    osa(L[0],0,n(L[0],-14,-336));liitos.push(raw.length-1);osa(L[1],L[1].length-1,0);liitos.push(raw.length-1);
    osa(L[2],0,n(L[2],356,-168));liitos.push(raw.length-1);osa(L[3],0,L[3].length-1);liitos.push(raw.length-1);osa(L[0],n(L[0],146,568),L[0].length-1);
    // Risteyksissä linja oikaisee kaaressa, kuten sen ajaa.
    for(let k=0;k<90;k++){const e=raw.map(q=>({x:q.x,z:q.z}));for(const [n,j] of liitos.entries())for(let m=n===2?11:6,i=max(1,j-m);i<=min(raw.length-2,j+m)&&(n===2||k<26);i++){raw[i].x=(e[i-1].x+2*e[i].x+e[i+1].x)/4;raw[i].z=(e[i-1].z+2*e[i].z+e[i+1].z)/4}}
    // Tasavälein kolmen metrin pisteiksi.
    const line=[],K=3;let d=0,want=0;
    for(let i=1;i<raw.length;i++){const a=raw[i-1],b=raw[i],l=hypot(b.x-a.x,b.z-a.z);while(want<=d+l){const t=(want-d)/(l||1);line.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),s:want,r:a.r,i:line.length});want+=K}d+=l}
    line.forEach((p,i)=>{const u=line[min(i+1,line.length-1)],v=line[max(i-1,0)],l=hypot(u.x-v.x,u.z-v.z)||1;p.dx=(u.x-v.x)/l;p.dz=(u.z-v.z)/l;p.y=height(p.x,p.z);p.w=p.r.w;p.kind=p.r.kind});
    line.forEach((p,i)=>{const a=line[max(0,i-2)],b=line[min(line.length-1,i+2)];p.bend=wrap(atan2(b.dx,b.dz)-atan2(a.dx,a.dz))/((b.s-a.s)||1)});
    const alku=line[n(line,start.x,start.z)].s+30,maali=line[n(line,goal.x,goal.z)].s,portit=[],vali=(maali-alku)/Math.round((maali-alku)/105);
    for(let q=alku+vali;q<maali-1;q+=vali)portit.push(q);portit.push(maali);
    return {line,length:line[line.length-1].s,vali:K,alku,maali,portit,liitos:liitos.map(j=>line[n(line,raw[j].x,raw[j].z)].s)};
  })();
  {
    // Väärät haarat suljetaan näkyvällä lankkupuomilla: tie, matka siitä risteykseen, suunta, johon nuolet osoittavat (0 ei nuolia).
    const haara=(road,x,z,d,suunta)=>{
      const r=roads[road],k=r.line[nearest(r.line,x,z)].s+d,p=lineY(r.line,k),a=atan2(p.dx,p.dz)+(d>0?0:PI),y=height(p.x,p.z),w=r.w+.9;
      props.push({k:'puomi',x:p.x,z:p.z,y,a,tint:0,h:1.3,w,suunta});box(p.x,p.z,a,w,.22,1.25,'Puomi',{soft:1});
    };
    haara(0,-14,-336,25,-1);haara(0,100,-34,-25,0);haara(0,100,-34,25,0);haara(2,356,-168,25,-1);haara(0,146,568,-24,0);haara(2,92,-480,-26,0);
    // Nuolitaulut tiukkojen mutkien ulkoreunaan. Ne kaatuvat osumasta kuten reunapaalut.
    const l=reitti.line;let viime=-99;
    for(const p of l){
      if(abs(p.bend)<1/62||p.s-viime<9||p.s<reitti.alku||p.s>reitti.maali||reitti.liitos.some(q=>abs(q-p.s)<20))continue;
      const e=-sign(p.bend),o=p.w+2.1,x=p.x+p.dz*e*o,z=p.z-p.dx*e*o;
      if(blocks.some(b=>!b.rail&&hypot(b.x-x,b.z-z)<b.r+.6)||roadGap(x,z)<1.2)continue;
      viime=p.s;posts.push({x,z,y:height(x,z),a:atan2(p.dx,p.dz),t:-1,nuoli:sign(p.bend)});
    }
  }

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
      if(gap<(path?2.4:lone?3.4:5)||grid(wet,u,v,99)<2.2)continue;
      if(far.some(b=>abs(b.x-u)<b.r+2&&abs(b.z-v)<b.r+2)||hypot(u-station.x,v-station.z)<20)continue;
      const y=height(u,v);if(y>262)continue;
      const birch=lone?.55:.17+.38*smooth((noise(u/60,v/60)-.5)/.2),t=k<birch?1:k<.93?0:k<.965?2:3;
      if(t===3){trees.push({k:3,x:u,z:v,y,h:rand(.9,2.6),i:floor(random()*3),a:rand(0,TAU)});continue}
      trees.push({k:t,x:u,z:v,y,h:(t===1?rand(7,11.5):t===2?rand(6,10):rand(9,17))*(1-.35*smooth((y-120)/120)),i:floor(random()*3),a:rand(0,TAU)});
    }
    for(const t of trees)round.push({x:t.x,z:t.z,r:t.k===3?t.h*.46:.16+t.h*.013,h:t.k===3?t.h*.7:t.h,why:t.k===3?'Kivi':'Puu',tree:t});
  }

  const {around,gap,clear}=maanEsteet(P,blocks,round);
  return {clamp,sat,lerp,smooth,follow,wrap,noise,fbm,ridge,land,height,ground,slope,surface,water,grid,roadNear,roads,river,bridge,lineY,nearest,town,station,start,tunnel,goal,place,
    builds,props,lamps,rails,posts,poles,trees,blocks,round,sizes,around,gap,clear,onBridge,field,axis,width,reitti,
    maps:{H,tar,dirt,crop,woods,wet,level,roadD,NX,NZ,X0,Z0,X1,Z1,cell},PI,TAU,random,rand,main};
};
