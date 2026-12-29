  /* ---- Puut yksikön korkuisina. Kolme tarkkuutta samasta muodosta ja neljäs taivaanrantaan. ---- */
  const flora=[[],[],[],[]],leaf={low:0x24504d,mid:0x3f6f52,top:0x93a052,gold:0xe9a93c,gold2:0xf6cb5c,rust:0xc9742f,trunk:0x6a4a3f,white:0xe9e1da};
  // Tarkan mallin jokaiselle pisteelle etsitään lähin kohta karkeammasta pinnasta: paikka, suunta ja väri.
  function towards(m,a,b,far){
    const n=a.p.length,raw=new Float32Array(n*4),ex=new Uint8Array(n*8),bs=new Int8Array(ex.buffer),count=b.i.length/3,T=new Float32Array(count*13);
    for(let t=0;t<count;t++){
      const [A,B,C]=[0,1,2].map(k=>b.p[b.i[t*3+k]][0]),o=t*13;
      for(let k=0;k<3;k++){T[o+k]=A[k];T[o+3+k]=B[k]-A[k];T[o+6+k]=C[k]-A[k];T[o+9+k]=(A[k]+B[k]+C[k])/3}
      T[o+12]=max(...[A,B,C].map(p=>hypot(p[0]-T[o+9],p[1]-T[o+10],p[2]-T[o+11])));
    }
    for(let i=0;i<n;i++){
      const [P,N]=a.p[i],[x,y,z]=P;let best=1e9,U=0,V=0,hit=0;
      const spot=(o,u,v)=>{const X=T[o]+T[o+3]*u+T[o+6]*v-x,Y=T[o+1]+T[o+4]*u+T[o+7]*v-y,Z=T[o+2]+T[o+5]*u+T[o+8]*v-z;return X*X+Y*Y+Z*Z};
      for(let t=0;t<count;t++){
        const o=t*13,ex1=x-T[o+9],ey=y-T[o+10],ez=z-T[o+11],r=T[o+12],lim=sqrt(best)+r;if(ex1*ex1+ey*ey+ez*ez>lim*lim)continue;
        const ax=T[o+3],ay=T[o+4],az=T[o+5],cx=T[o+6],cy=T[o+7],cz=T[o+8],px=x-T[o],py=y-T[o+1],pz=z-T[o+2];
        const d1=ax*px+ay*py+az*pz,d2=cx*px+cy*py+cz*pz,aa=ax*ax+ay*ay+az*az,bb=ax*cx+ay*cy+az*cz,cc=cx*cx+cy*cy+cz*cz,D=aa*cc-bb*bb||1e-12;
        let u=(cc*d1-bb*d2)/D,v=(aa*d2-bb*d1)/D;
        if(u<0||v<0||u+v>1){
          const s=clamp(d1/(aa||1e-12),0,1),w=clamp(d2/(cc||1e-12),0,1),e=clamp((d2-d1+aa-bb)/(aa-2*bb+cc||1e-12),0,1);
          let q=spot(o,s,0);u=s;v=0;const q2=spot(o,0,w);if(q2<q){q=q2;u=0;v=w}if(spot(o,1-e,e)<q){u=1-e;v=e}
        }
        const g=b.p[b.i[t*3]][1],q=spot(o,u,v)+(N[0]*g[0]+N[1]*g[1]+N[2]*g[2]<-.2?.0004:0);if(q<best){best=q;hit=t;U=u;V=v}
      }
      const w=[1-U-V,U,V],at=[0,1,2].map(k=>b.p[b.i[hit*3+k]]),blend=f=>w[0]*f(at[0])+w[1]*f(at[1])+w[2]*f(at[2]);
      for(let k=0;k<3;k++){raw[i*4+k]=blend(p=>p[0][k]);bs[i*8+k]=clamp(blend(p=>p[1][k]),-1,1)*127;ex[i*8+4+k]=blend(p=>p[2]>>16-8*k&255)}
      raw[i*4+3]=far;
    }
    gl.bindVertexArray(m.vao);
    const load=(d,l)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);for(const [k,size,type,norm,stride,at] of l){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,size,type,norm,stride,at)}};
    load(raw,[[7,4,gl.FLOAT,false,16,0]]);load(ex,[[8,3,gl.BYTE,true,8,0],[9,3,gl.UNSIGNED_BYTE,true,8,4]]);gl.bindVertexArray(null);
  }
  gl.vertexAttrib4f(7,0,0,0,0);
  // Ohut runko katoaa ruudukkoon, joten se lisätään kaikkiin tarkkuuksiin putkena (stem) ja pysyy samana lähestyttäessä.
  const three=(make,h,paintBy,ao,stem)=>{const g=[1.1,1.9,3.3].map((k,i)=>{const s=sculpt(make(i),h*k,paintBy,ao);stem?.(s,i);return s}),m=g.map((q,i)=>model(q,i?0:1));towards(m[0],g[0],g[1],h===.062?40:25);towards(m[1],g[1],g[2],70);return m};
  // Taivaanrannan puu: pari kartiota. Samat kärjet leivotaan myös metsälohkoihin.
  function distantTree(s,k,v,o=[0,0,0],h=1,shade=0){
    const p=(x,y,z)=>[o[0]+x*h,o[1]+y*h,o[2]+z*h],c=(a,b)=>tint(a,b,shade);
    if(k===0){s.tube(p(0,-.03,0),p(0,.50,0),.150*h,c(0x274f4b,0x35604f),.085*h,5);s.tube(p(0,.36,0),p(0,1,0),.112*h,c(0x4d7650,0x6a8552),.003*h,5)}
    else if(k===1){s.tube(p(0,-.03,0),p(0,.42,0),.016*h,leaf.white,.012*h,3);s.tube(p(0,.24,0),p(0,.62,0),.075*h,c(0xc98a34,0xb97431),.180*h,5);s.tube(p(0,.62,0),p(0,.98,0),.180*h,c(0xe8ab40,0xf0c050),.030*h,5)}
    else s.tube(p(0,-.03,0),p(.03,.95,0),.026*h,0x7d6b68,.006*h,3);
  }
  for(let v=0;v<3;v++){
    const tiers=6+v,turnBy=v*1.3;
    const crown={c:0,k:0,b:[-.2,-.04,-.2,.2,1.02,.2],f:(x,y,z)=>{
      const a=atan2(z,x),t=(1-y)*tiers,i=floor(t),s=t-i,R=.186*max(0,1-y)**.80*(.44+.56*s)*(1+.20*sin(a*5+i*2.1+turnBy)+.05*sin(a*9-i*3.3));
      return max((hypot(x,z)-R-.006)*.62,-y+.05,y-1);
    }};
    flora[0].push(three(()=>[crown,cap(0,-.04,0,0,.12,0,.020,.018,leaf.trunk)],.026,(c,x,y,z,n)=>c||tint(tint(leaf.low,leaf.mid,smooth((n[1]+.25+.12*sin(x*44+y*30)*sin(z*41))/.5)),leaf.top,smooth((n[1]-.42+.16*sin(x*37+y*51))/.26)*.8),.05));
    {const s=sheet();distantTree(s,0,v);flora[0][v].push(model(s))}
    // Syyskoivu: valkoinen runko ja kultaiset lehtipilvet.
    const knobs=Array.from({length:9},(_,i)=>{const y=.40+.52*i/8,a=i*2.4+v*1.1,r=.115*(1-abs(y-.60)*1.5);return [cos(a)*r,y,sin(a)*r,rand(.075,.115)*(1.15-.55*smooth((y-.6)/.35))]});
    const lean=rand(-.03,.03),leafy=p=>bump(p,(x,y,z)=>.013*sin(x*71+y*23)*sin(y*67-z*31)*sin(z*73+x*19),.014);
    flora[1].push(three(()=>[
      ...knobs.map(([x,y,z,r])=>leafy(el(x+lean,y,z,r,r*.88,r,1,.035)))],.0290,(c,x,y,z,n)=>c>1?c:tint(tint(leaf.rust,leaf.gold,smooth((n[1]+.45)/.6)),leaf.gold2,smooth((n[1]-.25+.25*sin(x*40+z*33))/.4)),.06,(s,i)=>{
        const q=k=>[lean*k,-.04+.66*k,0],r=k=>.0160-.0065*k,part=(a,b,c,n)=>s.tube(q(a),q(b),r(a),c,r(b),n);if(i)return part(0,.74,tint(leaf.white,0x4a4246,.16),5-i);
        let k=0;for(const e of [.13,.30,.41,.58,.72]){part(k,e,leaf.white,6);part(e,k=e+.022,0x4a4246,6)}part(k,.95,leaf.white,6);
        s.tube(q(.62),[.09,.56,.03],.007,leaf.white,.004,3);s.tube(q(.56),[-.08,.52,-.04],.007,leaf.white,.004,3);
      }));
    {const s=sheet();distantTree(s,1,v);flora[1][v].push(model(s))}
    // Kivi: lohkeama, jonka laella on jäkälää.
    const cuts=Array.from({length:7},()=>[unit([rand(-1,1),rand(-.3,1),rand(-1,1)]),rand(.33,.47)]);
    const boulder={c:0,k:0,b:[-.62,-.25,-.62,.62,.9,.62],f:(x,y,z)=>{let d=hypot(x/.6,(y-.25)/.62,z/.56)*.56-.56;for(const [n,r] of cuts)d=max(d,(x*n[0]+(y-.25)*n[1]+z*n[2])-r);return d-.016*sin(x*17+v)*sin(y*15)*sin(z*19)}};
    flora[3].push(three(()=>[boulder],.062,(c,x,y,z,n)=>tint(tint(0x6f6a7e,0x968a92,smooth(.5+1.4*sin(y*23+x*9))),0xa09a58,smooth((n[1]-.62+.12*sin(x*13+z*11))/.10)*.8),.08));flora[3][v].push(flora[3][v][2]);
  }
  for(let v=0;v<3;v++){
    const start=seed;
    flora[2].push([0,1,2,3].map(l=>{
      seed=start+9;
      const s=sheet(),n=l>2?3:l?4:7;let a=[0,-.03,0],d=unit([rand(-.09,.09),1,rand(-.09,.09)]),r=.024;
      for(let i=0;i<7;i++){
        const b=add(a,mul(d,.13));
        s.tube(a,b,r,tint(0x7a6664,0x9b8580,random()),r*.86,n);
        if(i>1)for(let k=0;k<2;k++){const q=unit([rand(-1,1),rand(-.35,.5),rand(-1,1)]),e=add(b,mul(q,rand(.05,.17)*(1-i*.07)));if(l>2&&k)continue;s.tube(b,e,r*.36,0x8a7470,.0025,3)}
        a=b;r*=.87;d=unit([d[0]+rand(-.11,.11),1,d[2]+rand(-.11,.11)]);
      }
      return model(s,l?0:1);
    }));
  }
  // Heinätupsu, vilja ja kukkiva horsma: vauhti näkyy tien reunassa.
  const tufts=[0,1,2].map(v=>{
    const s=sheet(),n=v===1?11:9;
    for(let i=0;i<n;i++){
      const a=rand(0,TAU),r=rand(0,v===1?.26:.16),o=[cos(a)*r,-.05,sin(a)*r],h=v===1?rand(.72,.98):rand(.28,.62)*(v===2?1.25:1),bend=[cos(a)*rand(.05,.22),0,sin(a)*rand(.05,.22)],q=[-sin(a),0,cos(a)],w=v===1?.012:.020;
      const m=add(o,add(mul(bend,.35),[0,h*.6,0])),t=add(o,add(bend,[0,h,0])),up=[0,1,0];
      const lo=v===1?0x875f31:v===2?0x515f3a:0x575c36,hi=v===1?0xc18a42:v===2?0xa84c6a:random()<.5?0x9f8044:0x827c3e;
      const A=s.v(sub(o,mul(q,w)),up,lo,.7),B=s.v(add(o,mul(q,w)),up,lo,.7),C=s.v(sub(m,mul(q,w*.8)),up,tint(lo,hi,.6),.85),D=s.v(add(m,mul(q,w*.8)),up,tint(lo,hi,.6),.85),E=s.v(t,up,hi,.95);
      s.i.push(A,B,D,A,D,C,C,D,E);
      if(v===1){const k=mul(q,.026);s.i.push(s.v(sub(m,k),up,hi,.9),s.v(add(m,k),up,hi,.9),s.v(add(t,[0,.05,0]),up,0xcf9c4e,1))}
    }
    return model(s);
  });

