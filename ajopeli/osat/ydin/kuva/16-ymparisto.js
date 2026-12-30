  /* ---- Ympäristö ruudulle ---- */
  function stamp(m,a){if((m.count+1)*16>m.data.length){const d=new Float32Array(m.data.length*2);d.set(m.data);m.data=d}const n=m.count++*16;m.data.set(a,n)}
  const matrix=(b,s,sway,f,lit)=>Float32Array.of(b.x[0]*s,b.y[0]*s,b.z[0]*s,b.o[0],b.x[1]*s,b.y[1]*s,b.z[1]*s,b.o[1],b.x[2]*s,b.y[2]*s,b.z[2]*s,b.o[2],sway,f,lit,0);
  const treeMatrix=t=>t.m||(t.m=matrix(turn(basis([t.x,t.y-t.h*(t.k===3?0:.012),t.z]),t.a,.05*sin(t.a*7),.05*sin(t.a*5)),t.h*(t.k===3?1.35:1),t.k<2?-.012*t.h/12:0,0,0));
  const whole=basis([0,0,0]),wholeMatrix=matrix(whole,1,0,0,0);
  // Laituri siihen kohtaan, missä rantatie on lähimpänä järveä.
  const jettyAt=(()=>{
    if(Maa.rata)return null;
    let best=null,m=1e9;
    for(const p of Maa.roads[1].line)for(let a=0;a<TAU;a+=.26)for(let d=6;d<46;d+=2){const x=p.x+sin(a)*d,z=p.z+cos(a)*d,w=water(x,z);if(w>-90&&w-height(x,z)>.05&&d<m&&water(x+sin(a)*10,z+cos(a)*10)-height(x+sin(a)*10,z+cos(a)*10)>.7){m=d;best=[x-sin(a)*2.5,w,z-cos(a)*2.5,a]}}
    return best;
  })();
  // Lähtö- ja maaliviiva: ruudukko tien pinnassa, maan muodon mukaan.
  const viiva=s0=>{
    const s=sheet(),l=Maa.reitti.line,i=min(l.length-2,floor(s0/Maa.reitti.vali)),p=l[i],e=s0-p.s,w=p.w-.15,n=2*Math.round(w/.55),k=w*2/n,at=(a,b)=>{const x=p.x+p.dx*(e+b)+p.dz*a,z=p.z+p.dz*(e+b)-p.dx*a;return [x,floorAt(x,z,p.y+2)+.075,z]};
    for(let j=0;j<2;j++)for(let i=0;i<n;i++){const a=-w+i*k,b=(j-1)*k;s.quad(at(a,b),at(a+k,b),at(a+k,b+k),at(a,b+k),(i+j)&1?0x35313c:0xf4f0e6,Y)}
    const m=model(s),c=at(0,0);return {m,k:wholeMatrix,x:c[0],y:c[1],z:c[2],r:7,far:260};
  };
  // Kaikki paikallaan pysyvä. f valitsee talon maalin värisarjasta (4–7).
  const statics=(()=>{
    const l=Maa.rata?[viiva(Maa.reitti.alku)]:[viiva(Maa.reitti.alku),viiva(Maa.reitti.maali)],paikka=(q,m,y,r,far)=>l.push({m,o:turn(basis([q.x,q.y,q.z]),q.a),x:q.x,y:q.y+y,z:q.z,r,far,f:0});
    for(const b of Maa.builds){const i=floor(abs(b.x*7+b.z*3)),n=i%houses[b.type].length;l.push({m:houses[b.type][n],thin:housesFar[b.type][n],o:turn(basis([b.x,b.y,b.z]),b.a),f:4+b.tint,x:b.x,y:b.y+6,z:b.z,r:16,far:1400})}
    for(const p of Maa.props){
      const o=turn(basis([p.x,p.y,p.z]),p.a);
      if(p.k==='paali')l.push({m:things.paali,o:shift(o,0,.86,0),x:p.x,y:p.y+1,z:p.z,r:7,far:420,f:0});
      else if(Maisema.tavarat[p.k]){
        paikka(p,things[p.k],p.h/2,p.h*1.1+2,p.h>5?1100:420);const q=things[p.k+'Pyorii'];
        if(q)l.push({m:q,o:shift(o,0,p.h,.62),pyorii:1.1,x:p.x,y:p.y+p.h,z:p.z,r:3,far:700});
      }
      else if(p.k==='valo')paikka(p,things.lamppu,1,7,330);
      else if(p.k==='puomi'){l.push({m:things.puomi,o,size:[p.w,1,1],x:p.x,y:p.y+1,z:p.z,r:p.w+1,far:420,f:0});if(p.suunta)paikka({...p,a:p.suunta<0?p.a+PI:p.a},things.puominuoli,1,3,420)}
    }
    for(const p of Maa.poles)paikka(p,things.pylvas,4,5,520);
    for(const r of Maa.rails){const a=[r.x0,r.y0,r.z0],d=[r.x1-r.x0,r.y1-r.y0,r.z1-r.z0],n=hypot(...d),z=mul(d,1/n),x=unit(cross(Y,z));l.push({m:things.kaide,o:basis(a,x,cross(z,x),z),size:[1,1,n],x:r.x0,y:r.y0,z:r.z0,r:n+1,far:420,f:0})}
    if(Maa.station){paikka(Maa.station,things.asema,5,13,1200);paikka(Maa.tunnel,things.tunneli,5,16,900)}
    paikka(Maa.goal,things.maali,4,10,1400);
    if(Maa.bridge){const q=Maa.bridge;paikka({...q,a:atan2(q.dx,q.dz)},things.silta,0,36,1600)}
    if(jettyAt)paikka({x:jettyAt[0],y:jettyAt[1]+.12,z:jettyAt[2],a:jettyAt[3]},things.laituri,0,14,500);
    for(const q of l)if(!q.k&&!q.pyorii){const s=q.size||[1,1,1],b=q.o;q.k=matrix(basis(b.o,mul(b.x,s[0]),mul(b.y,s[1]),mul(b.z,s[2])),1,0,q.f,.30)}
    return l;
  })();

  // Heinä, vilja ja horsma kameran ympärillä. Paikat lasketaan kerran ja muistetaan.
  const tuftCell=1.75;
  function tuft(i,j){
    const h=n=>{const s=sin(i*127.1+j*311.7+n*74.7)*43758.5453;return s-floor(s)},x=(i+h(1))*tuftCell,z=(j+h(2))*tuftCell,s=surface(x,z);
    if(s.tar>.05||s.dirt>.35||height(x,z)>240||water(x,z)>height(x,z)-.15)return null;
    const crop=Maa.grid(maps.crop,x,z)/255,wood=Maa.grid(maps.woods,x,z)/255,road=Maa.grid(maps.roadD,x,z,99);
    if(crop<.4&&h(3)>(road<3.5?.80:.62-.3*wood)*(LUONTO.tiheys??1)||road<.35)return null;
    const [gx,gz]=slope(x,z);if(hypot(gx,gz)>.9)return null;
    if(around0(x,z))return null;
    const y=unit([-gx*.6,1,-gz*.6]),a=h(4)*TAU,q=unit(cross(y,[sin(a),0,cos(a)])),b=basis([x,height(x,z),z],q,y,cross(q,y)),k=crop>.4?1.05+.25*h(5):.85+.75*h(5);
    return {x,z,m:tufts[crop>.4?1:h(6)<.10&&wood<.4?2:0],k:matrix(basis(b.o,mul(b.x,crop>.4?1.9:1.15),b.y,mul(b.z,crop>.4?1.9:1.15)),k,-.075,0,0)};
  }
  const around0=(x,z)=>Maa.around(x,z).some(o=>o.hw&&Maa.gap(o,x,z)[0]<.35);
  const scratch=new Float32Array(16);
  function grass(cam,at){
    const lift=cam.eye[1]-at[1],R=(20+16*detail)*(1-smooth((lift-12)/22)),v=cam.view,cx=at[0],cz=at[2],i0=floor((cx-R)/tuftCell),i1=floor((cx+R)/tuftCell),j0=floor((cz-R)/tuftCell),j1=floor((cz+R)/tuftCell);
    if(R<2)return;
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const mx=(i+.5)*tuftCell-cx,mz=(j+.5)*tuftCell-cz,d=hypot(mx,mz);if(d>R)continue;
      const ex=(i+.5)*tuftCell-cam.eye[0],ez=(j+.5)*tuftCell-cam.eye[2],f=v[2]*ex-v[5]*lift+v[8]*ez;
      if(f<.6||abs(v[0]*ex-v[3]*lift+v[6]*ez)*cam.lens[0]>f*1.1+2.5)continue;
      const key=(i+4096)*8192+j+4096;let t=meadow.get(key);if(t===undefined){t=tuft(i,j);meadow.set(key,t)}
      if(!t)continue;
      const s=smooth((R-d)/(R*.34));if(s<.05)continue;
      if(s>.98)stamp(t.m,t.k);
      else{scratch.set(t.k);for(let r=0;r<12;r+=4){scratch[r]*=s;scratch[r+1]*=s;scratch[r+2]*=s}stamp(t.m,scratch)}
    }
    if(meadow.size>9000)meadow.clear();
  }

  // Varikset: parvi tien vieressä pelästyy pyörää, muutama kiertää kirkon tornia.
  let flock=[];
  function birds(){
    flock=[];const l=Maa.roads;
    for(const [r,s] of Maa.rata?l.flatMap((q,r)=>[.25,.5,.75].map(t=>[r,Math.round(q.length*t/10)*10+(r&1)*5])):[[0,150],[0,420],[0,640],[2,240],[2,500],[3,190],[3,500],[1,260],[0,1330],[0,1760]]){const n=l[r].line,i0=min(n.length-2,Maa.nearest(n,Maa.lineY(n,s).x,Maa.lineY(n,s).z)),p=n[i0],q=n[i0+1],u=atan2(q.x-p.x,q.z-p.z),e=(s%20?-1:1)*11;for(let i=0;i<6;i++){const x=p.x+cos(u)*e+rand(-4,4),z=p.z-sin(u)*e+rand(-4,4);flock.push({x,z,y:floorAt(x,z,p.y+2),q:random()*9,t:0,v:null,a:rand(0,TAU)})}}
  }
  function crows(g,dt){
    const p=g.boy;
    for(const b of flock){
      if(b.t>9)continue;const d=hypot(b.x-p.x,b.z-p.z,max(0,p.y-b.y-6));if(d>150&&!b.v)continue;
      if(!b.v&&d<13+b.q+min(34,abs(p.on?g.bike.v:0)*.6)){const a=atan2(b.x-p.x,b.z-p.z)+rand(-.7,.7);b.v=[sin(a)*7,4.5+.3*b.q,cos(a)*7];b.y+=.1}
      if(b.v){b.t+=dt;b.x+=b.v[0]*dt;b.y+=b.v[1]*dt;b.z+=b.v[2]*dt;b.v[1]+=(1.5-b.v[1])*.5*dt;b.a=atan2(b.v[0],b.v[2])}
      const o=turn(basis([b.x,b.y+(b.v?0:.10),b.z]),b.a,b.v?.15:max(0,.6*sin(clock*2.2+b.q*3)-.3),0);put(crow,o,1.35,1.35,1.35,0,0,.6);
      if(b.v){const f=sin(b.t*21+b.q);for(const e of [-1,1]){const w=turn(shift(o,e*.08,.05,0),0,0,e*(.15+f*.8));put(wing,basis(w.o,mul(w.x,e),w.y,w.z),1.5,1.5,1.5,0,0,.6)}}
    }
    const c=Maa.builds.find(b=>b.type==='kirkko');
    if(c&&hypot(c.x-p.x,c.z-p.z)<420)for(let i=0;i<7;i++){
      const a=clock*(.32+.03*i)+i*1.7,r=11+4*sin(i*3.1),o=turn(basis([c.x+cos(a)*r,c.y+27+3*sin(a*.7+i*2),c.z-sin(a)*r]),-a+PI*(0)+PI,0,.35),f=sin(clock*9+i*2)*(sin(clock*.6+i)>-.2?1:.15);
      const h=turn(o,PI/2*0);put(crow,h,2.2,2.2,2.2,0,0,1);for(const e of [-1,1]){const w=turn(shift(h,e*.13,.08,0),0,0,e*(.1+f*.7));put(wing,basis(w.o,mul(w.x,e),w.y,w.z),2.6,2.6,2.6,0,0,1)}
    }
  }

  const blotLimit=90,blotVao=gl.createVertexArray(),blotBuffer=gl.createBuffer(),blotArray=new Float32Array(blotLimit*8);let blots=0;
  gl.bindVertexArray(blotVao);gl.bindBuffer(gl.ARRAY_BUFFER,quadBuffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,blotBuffer);gl.bufferData(gl.ARRAY_BUFFER,blotArray.byteLength,gl.DYNAMIC_DRAW);
  for(let k=1;k<3;k++){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,4,gl.FLOAT,false,32,(k-1)*16);gl.vertexAttribDivisor(k,1)}gl.bindVertexArray(null);
  function shade(x,y,z,r,k,form=0){if(blots>=blotLimit)return;const s=slope(x,z,y+1);blotArray.set([x,y,z,r,-s[0],form,-s[1],k],blots++*8)}
  function scenery(g,cam,dt){
    // Puu jätetään pois vasta, kun sen ympärille piirretty pallo on kokonaan kuvan ulkopuolella.
    const {eye,view:v,lens}=cam,brim=hypot(1,lens[0]);
    const near=[];
    for(const u of tracts.values()){
      if(!sees(cam,u.x,u.y,u.z,u.r))continue;
      if(hypot(max(0,abs(eye[0]-u.x)-u.size/2),max(0,abs(eye[2]-u.z)-u.size/2))>380*(.6+.4*detail)){stamp(u.model,wholeMatrix);continue}
      for(const q of u.parts){
        const d=hypot(max(0,abs(eye[0]-q.x)-patch),max(0,abs(eye[2]-q.z)-patch),max(0,eye[1]-q.y-14));
        if(d>130*(.55+.45*detail)){if(sees(cam,q.x,q.y,q.z,q.r)){stamp(q.model,wholeMatrix);if(d<220)for(const t of q.list)if(t.k===3&&hypot(t.x-eye[0],t.z-eye[2])<260)stamp(flora[3][0][3],treeMatrix(t))}}
        else near.push(...q.parts);
      }
    }
    for(const c of near){
      if(!sees(cam,c.x,c.y,c.z,c.r))continue;
      const dx=max(0,abs(eye[0]-c.x)-patch/2),dz=max(0,abs(eye[2]-c.z)-patch/2),d=hypot(dx,dz,max(0,eye[1]-c.y-14));
      if(d>(130*(.55+.45*detail))){stamp(c.model,wholeMatrix);for(const t of c.list)if(t.k===3&&d<220)stamp(flora[3][0][3],treeMatrix(t));continue}
      for(const t of c.list){
        const x=t.x-eye[0],y=t.y+t.h*.5-eye[1],z=t.z-eye[2],f=v[2]*x+v[5]*y+v[8]*z,r=t.h*.55;
        if(f<-r-4||abs(v[0]*x+v[3]*y+v[6]*z)*lens[0]>f*1.02+r*brim+1)continue;
        const e=hypot(x,z,max(0,-y-t.h*.5));
        // Kameran ja kuskin väliin osuva puu väistyy.
        if(t.k<3&&e<cam.gap+1.5&&t.y+t.h>cam.eye[1]-1.5){const s=clamp((x*cam.to[0]+z*cam.to[2])/(cam.gap*cam.gap),0,1);if(hypot(x-cam.to[0]*s,z-cam.to[2]*s)<(t.k===2?.5:.075*t.h+.35))continue}
        const l=e<(t.k===3?stoneNear:treeNear)*detail?0:e<plantMid*detail?1:e<165*detail?2:3;
        stamp(flora[t.k][l===3?0:t.i][l],treeMatrix(t));
      }
    }
    // Ääriviiva piirretään vain lähellä oleville: ne menevät puskuriin ensin.
    const later=[];
    for(const q of statics){
      const d=hypot(q.x-eye[0],q.z-eye[2],max(0,eye[1]-q.y-q.r));
      if(d>q.far||!sees(cam,q.x,q.y,q.z,q.r))continue;
      if(q.pyorii){put(q.m,turn(q.o,0,0,clock*q.pyorii),1,1,1,0,0,.3);continue}
      const m=q.thin&&d>165?q.thin:q.m;
      if(d<62+q.r)stamp(m,q.k);else later.push(m,q);
    }
    for(let i=0;i<later.length;i+=2){const m=later[i];if(m.near<0)m.near=m.count;stamp(m,later[i+1].k)}
    stamp(wires,wholeMatrix);
    for(const o of Maa.posts){
      const d=hypot(o.x-eye[0],o.z-eye[2]);if(d>170||!sees(cam,o.x,o.y+.5,o.z,1.2)&&o.t<0)continue;
      const m=o.nuoli?o.nuoli>0?things.nuoliO:things.nuoliV:post;
      if(o.t<0){if(!o.m)o.m=matrix(turn(basis([o.x,o.y,o.z]),o.a),1,0,0,.3);stamp(m,o.m)}
      else if(o.q&&o.t<14)put(m,shift(orient(basis(o.o),o.q),0,-.45,0));
    }
  }

