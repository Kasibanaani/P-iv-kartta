  /* ---- Ympäristö ruudulle ---- */
  function stamp(m,a){if((m.count+1)*16>m.data.length){const d=new Float32Array(m.data.length*2);d.set(m.data);m.data=d}const n=m.count++*16;m.data.set(a,n);
    if(iso){m.data[n+3]=a[3]-ox;m.data[n+11]=a[11]-oz}
  }
  const matrix=(b,s,sway,f,lit)=>Matriisi.of(b.x[0]*s,b.y[0]*s,b.z[0]*s,b.o[0],b.x[1]*s,b.y[1]*s,b.z[1]*s,b.o[1],b.x[2]*s,b.y[2]*s,b.z[2]*s,b.o[2],sway,f,lit,0);
  const treeMatrix=t=>t.m||(t.m=matrix(turn(basis([t.x,t.y-t.h*(t.k===3?0:.012),t.z]),t.a,.05*sin(t.a*7),.05*sin(t.a*5)),t.h*(t.k===3?1.35:1),t.k<2?-.012*t.h/12:0,0,0));
  const whole=basis([0,0,0]),wholeMatrix=matrix(whole,1,0,0,0);
  // Laituri siihen kohtaan, missä rantatie on lähimpänä järveä.
  const jettyAt=Maa.koe||iso?.c?null:(()=>{
    let best=null,m=1e9;
    for(const p of Maa.roads[1].line)for(let a=0;a<TAU;a+=.26)for(let d=6;d<46;d+=2){const x=p.x+sin(a)*d,z=p.z+cos(a)*d,w=water(x,z);if(w>-90&&w-height(x,z)>.05&&d<m&&water(x+sin(a)*10,z+cos(a)*10)-height(x+sin(a)*10,z+cos(a)*10)>.7){m=d;best=[x-sin(a)*2.5,w,z-cos(a)*2.5,a]}}
    return best;
  })();
  // Kaikki paikallaan pysyvä yhden ajan malleilla. Mallit tulevat ajan asusta (12b-ajat.js).
  function staticsOf({houses,housesFar,cars,lampPost,things}){
  if(iso?.c)return [];
  const statics=Maa.koe?[...kerran(pinnat)]:[];
  for(const b of Maa.builds){
    const i=floor(abs(b.x*7+b.z*3));
    if(Maa.sarjat[b.type]){
      const [w,d,h]=Maa.sizes[b.type],o=turn(basis([b.x,b.y,b.z]),b.a);
      statics.push({type:b.type,n:i,x:b.x,y:b.y+h/2,z:b.z,r:hypot(w,d,h/2)+1,far:1400,k:matrix(o,1,0,13+b.tint,.30)});
      continue;
    }
    const n=i%houses[b.type].length;statics.push({m:houses[b.type][n],thin:housesFar[b.type][n],o:turn(basis([b.x,b.y,b.z]),b.a),f:13+b.tint,x:b.x,y:b.y+6,z:b.z,r:16,far:1400})}
  for(const p of Maa.props){
    const o=turn(basis([p.x,p.y,p.z]),p.a),q={o,x:p.x,y:p.y+1,z:p.z,r:7,far:420,f:0};
    if(p.k==='auto'||p.k==='bussi'||p.k==='rekka'){
      // Romu istuu maan muotoon.
      const [gx,gz]=slope(p.x,p.z,p.y+1),y=unit([-gx,1,-gz]),x=unit(cross(y,o.z)),z=cross(x,y);q.o=basis(o.o,x,y,z);q.f=8+p.tint;q.car=p.k==='auto';q.m=cars[p.k][0];
    }else if(p.k==='tynnyri')q.m=things.tynnyri;else if(p.k==='paali'){q.m=things.paali;q.o=shift(o,0,.86,0);q.s=1.0}
    else if(p.k==='ramppi'){q.m=things.ramppi;q.size=[p.ramp.w,p.h,p.ramp.len]}
    else if(p.k==='valo'){q.lamp=p.tint;q.m=lampPost[0];q.far=330}
    if(q.m)statics.push(q);
  }
  for(const p of Maa.poles)statics.push({m:things.pylvas,o:turn(basis([p.x,p.y,p.z]),p.a),x:p.x,y:p.y+4,z:p.z,r:5,far:520,f:0});
  for(const r of Maa.rails){
    const a=[r.x0,r.y0,r.z0],d=[r.x1-r.x0,r.y1-r.y0,r.z1-r.z0],l=hypot(...d),z=mul(d,1/l),x=unit(cross(Y,z));statics.push({m:things.kaide,o:basis(a,x,cross(z,x),z),size:[1,1,l],x:r.x0,y:r.y0,z:r.z0,r:l+1,far:420,f:0});
  }
  if(!Maa.koe){
  {const q=Maa.station;statics.push({m:things.asema,o:turn(basis([q.x,q.y,q.z]),q.a),x:q.x,y:q.y+5,z:q.z,r:13,far:1200,f:0})}
  {const q=Maa.bridge;statics.push({m:things.silta,o:turn(basis([q.x,q.y,q.z]),atan2(q.dx,q.dz)),x:q.x,y:q.y,z:q.z,r:36,far:1600,f:0})}
  {const q=Maa.tunnel;statics.push({m:things.tunneli,o:turn(basis([q.x,q.y,q.z]),q.a),x:q.x,y:q.y+5,z:q.z,r:16,far:900,f:0})}
  {const q=Maa.goal;statics.push({m:things.vartio,o:turn(basis([q.x,q.y,q.z]),q.a),x:q.x,y:q.y+20,z:q.z,r:36,far:2400,f:0})}
  }
  for(const q of statics){if(q.k)continue;const s=q.size||[1,1,1],b=q.o;q.k=matrix(basis(b.o,mul(b.x,s[0]),mul(b.y,s[1]),mul(b.z,s[2])),1,0,q.f,.30)}
  if(jettyAt)statics.push({m:things.laituri,k:matrix(turn(basis([jettyAt[0],jettyAt[1]+.12,jettyAt[2]]),jettyAt[3]),1,0,0,.30),x:jettyAt[0],y:jettyAt[1],z:jettyAt[2],r:14,far:500});
  return statics;
  }

  // Heinä, vilja ja horsma kameran ympärillä. Paikat lasketaan kerran ja muistetaan.
  const tuftCell=1.75;
  function tuft(i,j){
    const h=n=>{const s=sin(i*127.1+j*311.7+n*74.7)*43758.5453;return s-floor(s)},x=(i+h(1))*tuftCell,z=(j+h(2))*tuftCell,s=surface(x,z);
    if(s.tar>.05||s.dirt>.35||height(x,z)>240||water(x,z)>height(x,z)-.15)return null;
    const alue=iso&&iso.verkko.laakso(x,z)<1?iso.verkko.alue(x,z):null;
    const crop=alue?alue.pelto:Maa.grid(maps.crop,x,z)/255,wood=alue?alue.metsa:Maa.grid(maps.woods,x,z)/255,road=alue?99:Maa.grid(maps.roadD,x,z,99);
    if(crop<.4&&h(3)>(road<3.5?.80:.62-.3*wood)||road<.35)return null;
    const [gx,gz]=slope(x,z);if(hypot(gx,gz)>.9)return null;
    if(around0(x,z))return null;
    const y=unit([-gx*.6,1,-gz*.6]),a=h(4)*TAU,q=unit(cross(y,[sin(a),0,cos(a)])),b=basis([x,height(x,z),z],q,y,cross(q,y)),k=crop>.4?1.05+.25*h(5):.85+.75*h(5);
    return {x,z,m:tufts[crop>.4?1:h(6)<.10&&wood<.4?2:0],k:matrix(basis(b.o,mul(b.x,crop>.4?1.9:1.15),b.y,mul(b.z,crop>.4?1.9:1.15)),k,-.075,0,0)};
  }
  const around0=(x,z)=>Maa.around(x,z).some(o=>o.hw&&Maa.gap(o,x,z)[0]<.35);
  const scratch=new Matriisi(16);
  function grass(cam,at){
    const lift=cam.eye[1]-at[1],R=(20+16*detail)*(1-smooth((lift-12)/22)),v=cam.view,cx=at[0],cz=at[2],i0=floor((cx-R)/tuftCell),i1=floor((cx+R)/tuftCell),j0=floor((cz-R)/tuftCell),j1=floor((cz+R)/tuftCell);
    if(R<2)return;
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const mx=(i+.5)*tuftCell-cx,mz=(j+.5)*tuftCell-cz,d=hypot(mx,mz);if(d>R)continue;
      const ex=(i+.5)*tuftCell-cam.eye[0],ez=(j+.5)*tuftCell-cam.eye[2],f=v[2]*ex-v[5]*lift+v[8]*ez;
      if(f<.6||abs(v[0]*ex-v[3]*lift+v[6]*ez)*cam.lens[0]>f*1.1+2.5)continue;
      const key=iso?i+','+j:(i+4096)*8192+j+4096;let t=meadow.get(key);if(t===undefined){t=tuft(i,j);meadow.set(key,t)}
      if(!t)continue;
      const s=smooth((R-d)/(R*.34));if(s<.05)continue;
      if(s>.98)stamp(t.m,t.k);
      else{scratch.set(t.k);for(let r=0;r<12;r+=4){scratch[r]*=s;scratch[r+1]*=s;scratch[r+2]*=s}stamp(t.m,scratch)}
    }
    if(meadow.size>9000)meadow.clear();
  }

  // Varikset: parvi pelästyy pyörää, muutama kiertää kirkon tornia.
  let flock=[];
  function birds(){
    flock=[];if(iso?.c)return;const l=Maa.roads;
    for(const [r,s] of [[0,150],[0,420],[0,640],[2,240],[2,500],[3,190],[3,500],[1,260],[0,1330],[0,1760]]){const n=l[r].line,p=n[min(n.length-1,Maa.nearest(n,Maa.lineY(n,s).x,Maa.lineY(n,s).z))];for(let i=0;i<6;i++){const x=p.x+rand(-4,4),z=p.z+rand(-4,4);flock.push({x,z,y:floorAt(x,z,p.y+2),q:random()*9,t:0,v:null,a:rand(0,TAU)})}}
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

  // Zombi kaukana on yksi yhtenäinen hahmo.
  const farUndead=[0,1].map(v=>mineFar(v));
  function mineFar(v){
    const s=v?1:-1;
    return model(sculpt([el(0,.60,0,.13,.12,.11,B1,.02),cap(0,.66,.02,.02*s,.92,.09,.13,.14,A1,.05),el(.03*s,1.13,.15,.085,.105,.10,C1),el(.03*s+.03,1.14,.235,.018,.014,.012,glowEye),el(.03*s-.03,1.14,.235,.018,.014,.012,glowEye),el(.03*s,1.20,.12,.09,.06,.09,0x43353a),
      cap(.16,.95,.08,.19,.78,v?.30:.16,.05,.045,A1,.02),cap(.19,.78,v?.30:.16,.16,v?.86:.56,v?.52:.18,.038,.03,C1),cap(-.16,.95,.08,-.19,.76,v?.28:.10,.05,.045,A1,.02),cap(-.19,.76,v?.28:.10,-.16,v?.80:.54,v?.48:.16,.038,.03,C1),
      cap(.09,.55,0,.10,.30,.06*s+.03,.07,.055,B1,.02),cap(.10,.30,.06*s+.03,.10,.04,.12*s,.05,.045,B1),cap(-.09,.55,0,-.10,.30,-.05*s+.03,.07,.055,B1,.02),cap(-.10,.30,-.05*s+.03,-.10,.04,-.12*s,.05,.045,B1),cap(.10,.03,.12*s,.10,.02,.12*s+.10,.04,.035,0x3b343c),cap(-.10,.03,-.12*s,-.10,.02,-.12*s+.10,.04,.035,0x3b343c)],.068));
  }
  const blotLimit=90,blotVao=gl.createVertexArray(),blotBuffer=gl.createBuffer(),blotArray=new Float32Array(blotLimit*8);let blots=0;
  gl.bindVertexArray(blotVao);gl.bindBuffer(gl.ARRAY_BUFFER,quadBuffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,blotBuffer);gl.bufferData(gl.ARRAY_BUFFER,blotArray.byteLength,gl.DYNAMIC_DRAW);
  for(let k=1;k<3;k++){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,4,gl.FLOAT,false,32,(k-1)*16);gl.vertexAttribDivisor(k,1)}gl.bindVertexArray(null);
  function shade(x,y,z,r,k,form=0){if(blots>=blotLimit)return;const s=slope(x,z,y+1);blotArray.set([x-ox,y,z-oz,r,-s[0],form,-s[1],k],blots++*8)}
  function horde(g,cam,dt){
    const {eye}=cam,p=g.boy,list=[];blots=0;
    for(const q of g.zombies){const d=hypot(q.x-eye[0],q.z-eye[2],max(0,eye[1]-q.y-4));if(d<190*(.55+.45*detail)&&!(q.gone>40)&&sees(cam,q.x,q.y+.9,q.z,1.6))list.push([d,q]);else q.A=null}
    list.sort((a,b)=>a[0]-b[0]);
    // Yksityiskohdat jaetaan lähimmästä alkaen, joten kuorma ei kasva lauman mukana.
    let full=0;const most=Math.round(20*(.6+.4*detail));
    for(const [d,q] of list){
      if(!q.toward)q.toward=[0,0,1];
      q.toward[0]=p.x-q.x;q.toward[1]=p.y+(p.on?1.5:1.3)-q.y-1.4*q.k;q.toward[2]=p.z-q.z;
      const sink=q.gone>30?(q.gone-30)*.06:0;
      if(!q.limp)shade(q.x,q.y,q.z,.46*q.k,.42*smooth((90-d)/40));else shade(q.x,floorAt(q.x,q.z,q.y+1),q.z,.62*q.k,.36*smooth((90-d)/40));
      if(d<(q.limp?64:40)*(.6+.4*detail)&&full<most){
        // Kaukaisten asento lasketaan joka kolmannella ruudulla, paikka joka ruudulla.
        const A=q.A;let f;
        if(full>=8&&A?.f&&!q.limp&&!sink&&A.mode===q.state&&A.skip>0){
          A.skip--;A.owed+=dt;f=A.f;const m=[q.x-A.at[0],q.y-A.at[1],q.z-A.at[2]];A.at=[q.x,q.y,q.z];
          const by=v=>{v[0]+=m[0];v[1]+=m[1];v[2]+=m[2]};
          by(f.H.o);by(f.C.o);by(f.N.o);for(const a of f.arms){by(a.a);by(a.b);by(a.c)}for(const a of f.legs){by(a.a);by(a.b);by(a.c);if(a.foot.o!==a.c)by(a.foot.o)}
        }else{f=undeadFigure(q,clock,dt+(A?.owed||0));const B=q.A;B.owed=0;B.f=f;B.at=[q.x,q.y,q.z];B.skip=2;B.mode=q.state}
        if(sink)for(const a of [f.H,f.C,f.N])a.o=add(a.o,[0,-sink,0]);
        const tarkkuus=full<3&&d<12?0:full<9&&d<17?1:2;drawUndead(q,f,tarkkuus);full++;
        if(q.osa){
          const o=puolikas(q.osa,q.k,q.A,dt);if(sink)for(const a of [o.H,o.C,o.N])a.o=add(a.o,[0,-sink,0]);drawUndead(q,o,tarkkuus);full++;
          // Kumpikin leikkauspinta tihkuu hetken ja jättää oman lammikkonsa.
          const A=q.A;if((A.gush||0)<.7&&random()<dt*46)for(const [t,s] of [[f.taso,1],[o.taso,1]]){const e=mul(t.n,-s);drip(around3(add(t.p,mul(t.n,.03)),.07),[e[0]*rand(.5,2)+rand(-.4,.4),e[1]*rand(.5,2)+rand(-.2,.9),e[2]*rand(.5,2)+rand(-.4,.4)],rand(.020,.045),1,q.y)}
          if(q.osa.still>.3&&!A.pool2){A.pool2=true;pools.push({x:o.taso.p[0],z:o.taso.p[2],y:q.y+.4,r:rand(.40,.62),t:0,n:0})}
        }
        if(q.limp&&!q.alive){
          // Kaula tai olkapää suihkuaa hetken, sitten alle leviää lammikko.
          const A=q.A;A.gush=(A.gush||0)+dt;
          if(A.gush<.9&&(A.next=(A.next||0)-dt)<0){A.next=.03;const n=q.lost.head?pt(f.C,0,.24*q.k,0):q.lost.arm0?f.arms[0].a:q.lost.arm1?f.arms[1].a:null;if(n){const e=q.lost.head?f.C.y:f.C.x;drip(n.slice(),[e[0]*2.6+rand(-.6,.6),e[1]*2.6+rand(.2,1.4),e[2]*2.6+rand(-.6,.6)],rand(.024,.05),1,q.y)}}
          if(q.limp.still>.3&&!A.pool){A.pool=true;const c=f.taso?f.taso.p:f.C.o;pools.push({x:c[0],z:c[2],y:q.y+.4,r:rand(.55,.85),t:0,n:0})}
        }
      }else if(!q.limp){
        q.A=null;const s=sin(q.walk*(q.run?3.2:5.2)+q.q*9),o=turn(basis([q.x,q.y,q.z]),q.yaw+.10*s,q.run?.22:.04,.10*s);
        put(farUndead[q.state==='idle'?0:1],o,q.k,q.k,q.k,0,q.kind,.3);
      }
    }
  }
  function scenery(g,cam,dt){
    // Puu jätetään pois vasta, kun sen ympärille piirretty pallo on kokonaan kuvan ulkopuolella.
    const {eye,view:v,lens}=cam,brim=hypot(1,lens[0]);
    if(iso)maisema(eye,cam);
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
        // Kameran ja jäbän väliin osuva puu väistyy.
        if(t.k<3&&e<cam.gap+1.5&&t.y+t.h>cam.eye[1]-1.5){const s=clamp((x*cam.to[0]+z*cam.to[2])/(cam.gap*cam.gap),0,1);if(hypot(x-cam.to[0]*s,z-cam.to[2]*s)<(t.k===2?.5:.075*t.h+.35))continue}
        const l=e<(t.k===3?stoneNear:treeNear)*detail?0:e<plantMid*detail?1:e<165*detail?2:3;
        stamp(flora[t.k][l===3?0:t.i][l],treeMatrix(t));
      }
    }
    // Ääriviiva piirretään vain lähellä oleville: ne menevät puskuriin ensin.
    const lit=mood[1]>.3,later=[];
    for(const q of statics){
      const d=hypot(q.x-eye[0],q.z-eye[2],max(0,eye[1]-q.y-q.r));
      if(q.type)sailytaSarja(q,d);
      if(d>q.far||!sees(cam,q.x,q.y,q.z,q.r))continue;
      const m=q.type?sarjamalli(q,d>165):q.car&&d>46?cars.auto[1]:q.thin&&d>165?q.thin:q.lamp!==undefined?lampPost[q.lamp&&lit?1:0]:q.m;
      if(d<62+q.r)stamp(m,q.k);else later.push(m,q);
    }
    for(let i=0;i<later.length;i+=2){const m=later[i];if(m.near<0)m.near=m.count;stamp(m,later[i+1].k)}
    if(valmiit.size)vapautaSarjat();
    if(Maa.koe||iso?.c)return;
    if(!iso||hypot(ox,oz)<2400)stamp(wires,wholeMatrix);
    for(const o of Maa.posts){
      const d=hypot(o.x-eye[0],o.z-eye[2]);if(d>170||!sees(cam,o.x,o.y+.5,o.z,1.2)&&o.t<0)continue;
      if(o.t<0){if(!o.m)o.m=matrix(turn(basis([o.x,o.y,o.z]),o.a),1,0,0,.3);stamp(post,o.m)}
      else if(o.q&&o.t<14)put(post,shift(orient(basis(o.o),o.q),0,-.45,0));
    }
  }

