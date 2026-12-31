  /* Ison maailman liikkuva lähialue. Maailman metrejä ei kirjoiteta sellaisenaan
     liukulukupuskuriin. Vähennys tehdään vasta kun tiedetään tämän ruudun origo. */
  const nauhat=new Map(),pohja=iso?texture(1024,1024,null,{plain:1}):null;
  const laaksoraja=iso?(()=>{
    const {X0,Z0,NX,NZ,cell}=maps,a=new Uint8Array(NX*NZ);
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)
      a[j*NX+i]=iso.verkko.laakso(X0+i*cell,Z0+j*cell)===1?255:0;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    const t=texture(NX,NZ,a,{inner:gl.R8,format:gl.RED,plain:1,clamp:1});
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);return t;
  })():null;
  const jarvet=iso?strip([-8192,0,-8192,-99,8192,0,-8192,-99,8192,0,8192,-99,-8192,0,8192,-99],
    [0,1,2,0,2,3],[[4,0]],16):null;
  let alueAvain='',peiteAika='';
  const peitteet=new Map();
  function siirra(p){
    const x=floor(p.x/256)*256,z=floor(p.z/256)*256;
    if(x!==ox||z!==oz){
      if(abs(x-ox)>256||abs(z-oz)>256)budget=1e9;
      // Jo piirretyt jäljet säilyvät myös rajan ylityksessä.
      for(const [a,n] of [[splatArray,splats*splatSides*18],[trailArray,trailCount*6]]){
        for(let i=0;i<n;i+=6){a[i]+=ox-x;a[i+2]+=oz-z}
      }
      if(splats)splatDirty=true;
      if(trailCount){
        gl.bindBuffer(gl.ARRAY_BUFFER,trailBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,trailArray.subarray(0,6*trailCount));
      }
      ox=x;oz=z;
    }
    iso.paivita(p.x,p.z);
    const avain=ox+','+oz;
    if(avain!==alueAvain){alueAvain=avain;tiesto()}
    if(peiteAika!==asu.nimi){peitteet.clear();peiteAika=asu.nimi}
    for(const k of peitteet.keys())if(!iso.palat.has(k))peitteet.delete(k);
    for(const [k,a] of iso.palat)if(peitteet.get(k)!==a){
      peitteet.set(k,a);maalaaPala(a);
    }
  }

  // R, G, B, A = auringonvalo, viljapelto, metsänpohja ja suo.
  // 2 m / näyte. Palan sijainti 8x8 tekstuurissa kiertää, naapurit pysyvät vierekkäin.
  function maalaaPala(a){
    a.keskikorkeus=height(a.x,a.z)+8;
    const x=a.x-128,z=a.z-128,kuva=new Uint8Array(128*128*4);
    for(let j=0;j<128;j+=4)for(let i=0;i<128;i+=4){
      const q=iso.verkko.alue(x+i*2+4,z+j*2+4);
      for(let b=0;b<4;b++)for(let c=0;c<4;c++){
        const k=((j+b)*128+i+c)*4;
        kuva[k]=255;kuva[k+1]=q.pelto*255;kuva[k+2]=q.metsa*255;kuva[k+3]=q.suo*255;
      }
    }
    function varjo(t,r,h){
      const dx=-lamp[0]*h/lamp[1],dz=-lamp[2]*h/lamp[1],n=Math.ceil(h/1.5);
      for(let i=0;i<=n;i++){
        const s=i/n,u=(t.x+dx*s-x)*.5-.5,v=(t.z+dz*s-z)*.5-.5;
        const w=t.hw?r*.5:max(.62,r*.5*(1-.68*s));
        for(let j=max(0,Math.ceil(v-w));j<=min(127,v+w);j++)for(let k=max(0,Math.ceil(u-w));k<=min(127,u+w);k++)
          if((j-v)**2+(k-u)**2<w*w)kuva[(j*128+k)*4]=46;
      }
    }
    for(const t of a.trees)varjo(t,t.k===3?t.h*.6:t.k===2?.9:t.h*.22,t.h);
    for(const t of a.builds)varjo(t,max(t.hw,t.hd),t.h);
    if(a.reunat)for(const t of a.reunat)
      varjo(t,t.hw?max(t.hw,t.hd):t.k===3?t.h*.6:t.k===2?.9:t.h*.22,t.h);
    gl.bindTexture(gl.TEXTURE_2D,pohja);
    gl.texSubImage2D(gl.TEXTURE_2D,0,(x/2)&1023,(z/2)&1023,128,128,gl.RGBA,gl.UNSIGNED_BYTE,kuva);
  }
  // Haku karkeasta tieverkosta. Vain lähiosuus tarvitsee tarkan ajopinnan ja viivat.
  function tiesto(){
    const pidetaan=new Set();
    for(const {tie,alku,loppu} of iso.verkko.valit(ox+128,oz+128,1050)){
      for(let s=floor(alku/256)*256;s<loppu;s+=256){
        const k=tie.id+','+s;
        pidetaan.add(k);
        if(!nauhat.has(k))nauhat.set(k,nauha(tie,s));
      }
    }
    for(const [k,t] of nauhat)if(!pidetaan.has(k)){
      gl.deleteVertexArray(t.v);gl.deleteBuffer(t.vertices);gl.deleteBuffer(t.indices);nauhat.delete(k);
    }
  }
  function nauha(tie,alku){
    const loppu=min(tie.length,alku+256),keskus=tie.piste((alku+loppu)/2),{x,y,z}=keskus;
    const data=[],index=[],tolpat=[],{w}=tie,sora=tie.kind===2;
    // Pientareen ja ajoradan sauma piirretään kerran. Sama poikkileikkaus palan molemmin puolin.
    const reunat=sora?[-w-.9,0,w+.9]:[-w-1.25,-w+.15,0,w-.15,w+1.25];
    const n=reunat.length,m=Math.ceil((loppu-alku)/4);
    for(let i=0;i<=m;i++){
      const s=lerp(alku,loppu,i/m),p=tie.piste(s);
      const leveys=p.w??w,hiekka=(p.kind??tie.kind)===2;
      for(let j=0;j<n;j++){
        const e=reunat[j]+sign(reunat[j])*(leveys-w),X=p.x+p.dz*e,Z=p.z-p.dx*e;
        data.push(X-x,height(X,Z)+(hiekka?.024:.043),Z-z,e,s,leveys,hiekka?2:3);
        if(i&&j){const k=i*n+j;index.push(k-1,k,k-n,k-1,k-n,k-n-1)}
      }
      if(!hiekka&&!tie.paikallinen&&i<m&&i%16===0&&(!iso.c||min(s,tie.length-s)>240))for(const puoli of [-1,1]){
        const d=puoli*(w+1.7),X=p.x+p.dz*d,Z=p.z-p.dx*d;
        const r=iso.verkko.roadNear(X,Z);
        if(r&&r.id===tie.id)tolpat.push(turn(basis([X,height(X,Z),Z]),atan2(p.dx,p.dz)));
      }
    }
    return {...strip(data,index,[[3,0],[4,12]],28),x,y,z,tolpat};
  }
  function piirraTiet(u,shot){
    for(const t of nauhat.values())if(sees(shot,t.x,t.y,t.z,145)){
      gl.uniform2f(u.sijainti,t.x-ox,t.z-oz);
      gl.bindVertexArray(t.v);gl.drawElements(gl.TRIANGLES,t.n,t.type,0);shown.calls++;shown.tris+=t.n/3;
    }
  }
  function piirraJarvet(u){
    gl.uniform2f(u.sijainti,0,0);
    gl.bindVertexArray(jarvet.v);gl.drawElements(gl.TRIANGLES,jarvet.n,jarvet.type,0);shown.calls++;
  }

  // Maalattu teksti muuttuu vaakaviivoiksi kerran. Kilpi käyttää talojen
  // varjostinta, joten myös ajovalo ja molempien aikojen iltavalo osuvat siihen.
  const viitat=iso?iso.verkko.viitat.map(t=>{
    const s=sheet(),o=basis([0,0,0]),b=document.createElement('canvas');
    b.width=138;b.height=26;
    const c=b.getContext('2d');
    c.font='bold 20px sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText(t.nimi,69,13,130);
    const kuva=c.getImageData(0,0,138,26).data;
    const vaalea=0xf9e7bd,tumma=0x38465b;
    s.box(o,0,1.36,.07,.19,2.8,.16,0x76554a);
    s.box(o,0,2.29,-.08,3.88,.94,.15,tumma);
    s.box(o,0,2.29,-.16,3.77,.83,.025,vaalea);
    s.box(o,0,2.29,-.18,3.69,.75,.025,tumma);
    const piste=(x,y)=>[(x-69)*.022-t.nuoli*.23,2.29+(13-y)*.022,-.202];
    for(let y=0;y<26;y++)for(let x=0;x<138;){
      const kirjain=i=>kuva[(y*138+i)*4+3]>108;
      if(!kirjain(x)){x++;continue}
      const u=x++;while(x<138&&kirjain(x))x++;
      s.quad(piste(u,y),piste(x,y),piste(x,y+1),piste(u,y+1),vaalea);
    }
    if(t.nuoli){
      const p=(x,y)=>[t.nuoli*(1.48+x),2.29+y,-.205];
      s.box(o,1.40*t.nuoli,2.29,-.205,.30,.10,.025,vaalea);
      s.tri(p(-.02,.20),p(.26,0),p(-.02,-.20),vaalea,[0,0,-1]);
    }
    return {t,m:model(s),o:turn(basis([t.x,t.y,t.z]),t.a)};
  }):[];
  function maisema(eye,cam){
    for(const {t,m,o} of viitat)if(hypot(t.x-eye[0],t.z-eye[2])<230&&sees(cam,t.x,t.y+2,t.z,3))put(m,o);

    for(const t of nauhat.values())for(const b of t.tolpat){
      const [x,y,z]=b.o;
      if(hypot(x-eye[0],z-eye[2])<190&&sees(cam,x,y+.5,z,1))put(post,b,1,1,1,0,0,.3);
    }
    // Tuhannet puut jakavat kameran tasot. Laske reunojen kertoimet kerran.
    const v=cam.view,[lx,ly]=cam.lens,leveys=hypot(1,lx),korkeus=hypot(1,ly);
    for(const a of iso.palat.values()){
      if(!sees(cam,a.x,a.keskikorkeus,a.z,224))continue;
      for(const b of a.builds){
        const d=hypot(b.x-eye[0],b.z-eye[2]);
        if(iso.c){
          const r=hypot(b.r,b.h/2)+1,sarja=Maa.sarjat[b.type];
          if(sarja)sailytaSarja(b,d);
          if(d>570||!sees(cam,b.x,b.y+b.h/2,b.z,r))continue;
          const kauas=d>125*detail,m=(kauas?housesFar:houses)[b.type];
          const talo=sarja?sarjamalli(b,kauas):m[b.i%m.length];
          put(talo,turn(basis([b.x,b.y,b.z]),b.a),1,1,1,0,13+b.tint,.30);
          continue;
        }
        if(d>700||!sees(cam,b.x,b.y+6,b.z,18))continue;
        const m=(d>140?housesFar:houses)[b.type],i=floor(abs(b.x*7+b.z*3))%m.length;
        put(m[i],turn(basis([b.x,b.y,b.z]),b.a),1,1,1,0,13+b.tint,.30);
      }
      for(const t of a.trees){
        const x=t.x-eye[0],z=t.z-eye[2],d2=x*x+z*z;
        if(d2>650*650||t.k===3&&d2>180*180)continue;
        const y=t.y+t.h*.5-eye[1],r=t.h*.58,f=v[2]*x+v[5]*y+v[8]*z;
        if(f< -r||abs(v[0]*x+v[3]*y+v[6]*z)*lx-f>r*leveys||
           abs(v[1]*x+v[4]*y+v[7]*z)*ly-f>r*korkeus)continue;
        const d=sqrt(d2);
        if(t.k<3&&d<cam.gap+1.5&&t.y+t.h>eye[1]-1.5){
          const s=sat((x*cam.to[0]+z*cam.to[2])/(cam.gap*cam.gap));
          if(hypot(x-cam.to[0]*s,z-cam.to[2]*s)<(t.k===2?.5:.075*t.h+.35))continue;
        }
        const l=d<(t.k===3?stoneNear:treeNear)*detail?0:d<plantMid*detail?1:d<132*detail?2:3;
        stamp(flora[t.k][l===3?0:t.i][l],treeMatrix(t));
      }
    }
  }
