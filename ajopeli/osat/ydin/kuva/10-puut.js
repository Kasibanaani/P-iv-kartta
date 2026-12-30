  /* ---- Puiden ja kasvien työkalut: tarkkuudet ja niiden liukuma. Itse kasvit ovat tiedostossa maisema/luonto.js. ---- */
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
  // Metriä, joiden sisällä puu, kivi ja molempien keskimmäinen tarkkuus piirretään. Malli on liukunut karkeampaan ennen rajaa, joten vaihto ei näy.
  const treeNear=25,stoneNear=40,plantMid=70;
  // Ohut runko katoaa ruudukkoon, joten se lisätään kaikkiin tarkkuuksiin putkena (stem) ja pysyy samana lähestyttäessä.
  const three=(make,h,paintBy,ao,stem)=>{const g=[1.1,1.9,3.3].map((k,i)=>{const s=sculpt(make(i),h*k,paintBy,ao);stem?.(s,i);return s}),m=g.map((q,i)=>model(q,i?0:1));towards(m[0],g[0],g[1],h===.062?stoneNear:treeNear);towards(m[1],g[1],g[2],plantMid);return m};
