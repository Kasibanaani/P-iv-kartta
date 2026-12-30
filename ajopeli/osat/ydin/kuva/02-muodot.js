  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
  const unit=a=>mul(a,1/(hypot(a[0],a[1],a[2])||1)), mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const tint=(a,b,t)=>{const q=s=>Math.round((a>>s&255)+((b>>s&255)-(a>>s&255))*sat(t));return q(16)<<16|q(8)<<8|q(0)};
  /* ---- Paikalliset koordinaatistot mallien osille ---- */
  const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
  const basis=(o,x=X,y=Y,z=Z)=>({o,x,y,z});
  const vec=(b,x,y,z)=>[x*b.x[0]+y*b.y[0]+z*b.z[0],x*b.x[1]+y*b.y[1]+z*b.z[1],x*b.x[2]+y*b.y[2]+z*b.z[2]];
  const pt=(b,x,y,z)=>add(b.o,vec(b,x,y,z));
  const local=(b,p)=>{const d=sub(p,b.o);return [dot(d,b.x),dot(d,b.y),dot(d,b.z)]};
  const shift=(b,x,y,z)=>basis(pt(b,x,y,z),b.x,b.y,b.z);
  function turn(b,yaw=0,pitch=0,roll=0){
    const x=vec(b,cos(yaw),0,-sin(yaw)),z0=vec(b,sin(yaw),0,cos(yaw));
    const y=add(mul(b.y,cos(pitch)),mul(z0,-sin(pitch))),z=add(mul(b.y,sin(pitch)),mul(z0,cos(pitch)));
    return basis(b.o,add(mul(x,cos(roll)),mul(y,sin(roll))),add(mul(x,-sin(roll)),mul(y,cos(roll))),z);
  }
  function orient(b,[x,y,z,w]){
    return basis(b.o,
      vec(b,1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)),
      vec(b,2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)),
      vec(b,2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)));
  }
  // Luu osoittaa nivelestä seuraavaan. pole kertoo, mihin suuntaan etupuoli katsoo.
  function bone(a,b,pole){
    const y=unit(sub(b,a));
    let z=sub(pole,mul(y,dot(pole,y)));
    if(hypot(...z)<1e-3)z=cross(y,abs(y[0])<.8?X:Z);
    z=unit(z);
    return basis(a,cross(y,z),y,z);
  }

  /* ---- Pehmeät muodot etäisyyskentistä. Sama tapa kuin Lautturin hahmoissa. ---- */
  const el=(x,y,z,a,b,c,col,k=0)=>({f:(X,Y,Z)=>{const p=(X-x)/a,q=(Y-y)/b,r=(Z-z)/c,u=hypot(p,q,r),v=hypot(p/a,q/b,r/c);return v<1e-6?-min(a,b,c):u*(u-1)/v},c:col,k,b:[x-a,y-b,z-c,x+a,y+b,z+c]});
  const cap=(x,y,z,X,Y,Z,r,R,col,k=0)=>{
    const dx=X-x,dy=Y-y,dz=Z-z,l=dx*dx+dy*dy+dz*dz||1,m=max(r,R);
    return {f:(a,b,c)=>{const t=clamp(((a-x)*dx+(b-y)*dy+(c-z)*dz)/l,0,1);return hypot(a-x-dx*t,b-y-dy*t,c-z-dz*t)-r-(R-r)*t},c:col,k,
      b:[min(x,X)-m,min(y,Y)-m,min(z,Z)-m,max(x,X)+m,max(y,Y)+m,max(z,Z)+m]};
  };
  const box=(x,y,z,a,b,c,r,col,k=0)=>({f:(X,Y,Z)=>{const p=abs(X-x)-a+r,q=abs(Y-y)-b+r,s=abs(Z-z)-c+r;return hypot(max(p,0),max(q,0),max(s,0))+min(max(p,q,s),0)-r},c:col,k,b:[x-a,y-b,z-c,x+a,y+b,z+c]});
  const ring=(x,y,z,R,r,h,col,k=0,e=1)=>({f:(X,Y,Z)=>hypot(hypot(X-x,(Z-z)/e)-R,(Y-y)*r/h)-r,c:col,k,b:[x-R-r,y-h,z-(R+r)*e,x+R+r,y+h,z+(R+r)*e]});
  const cut=(p,col)=>({...p,cut:1,c:col??p.c});
  const bump=(p,g,m=.02)=>{const f=p.f;return {...p,f:(x,y,z)=>f(x,y,z)-g(x,y,z),b:p.b.map((v,i)=>i<3?v-m:v+m)}};
  const both=p=>[p,{...p,f:(x,y,z)=>p.f(-x,y,z),c:typeof p.c==='function'?(x,y,z)=>p.c(-x,y,z):p.c,b:[-p.b[3],p.b[1],p.b[2],-p.b[0],p.b[4],p.b[5]]}];
  const swing=(p,ax,o,a)=>{
    const f=p.f,c=cos(a),s=sin(a),m=max(...[0,1,2].map(i=>max(abs(p.b[i]-o[i]),abs(p.b[i+3]-o[i]))))*1.5;
    return {...p,b:[o[0]-m,o[1]-m,o[2]-m,o[0]+m,o[1]+m,o[2]+m],f:(x,y,z)=>{
      x-=o[0];y-=o[1];z-=o[2];
      return ax==='x'?f(o[0]+x,o[1]+c*y+s*z,o[2]-s*y+c*z):ax==='y'?f(o[0]+c*x-s*z,o[1]+y,o[2]+s*x+c*z):f(o[0]+c*x+s*y,o[1]-s*x+c*y,o[2]+z);
    }};
  };
  function field(ps,x,y,z){
    let d=9;
    for(const p of ps){
      const b=p.b,m=p.cut?.02:d+p.k;
      const u=x<b[0]?b[0]-x:x>b[3]?x-b[3]:0,v=y<b[1]?b[1]-y:y>b[4]?y-b[4]:0,w=z<b[2]?b[2]-z:z>b[5]?z-b[5]:0;
      if(u>=m||v>=m||w>=m)continue;
      const e=p.f(x,y,z);
      if(p.cut)d=max(d,-e);
      else if(p.k){const h=max(p.k-abs(d-e),0)/p.k;d=min(d,e)-h*h*p.k*.25}
      else d=min(d,e);
    }
    return d;
  }
  function hue(ps,x,y,z){
    let c=ps[0].c,m=9;
    for(const p of ps){
      const e=p.f(x,y,z);
      if(p.cut){if(abs(e)<.012){c=p.c;m=-.02}}
      else if(e<m){m=e;c=p.c}
    }
    return typeof c==='function'?c(x,y,z):c;
  }
  // Kentän pinta kolmioiksi, normaalit gradientista ja kevyt varjo koloihin. paint voi värjätä normaalin mukaan.
  function sculpt(ps,h,paint,ao=.05){
    ps=ps.flat(2);
    const b=[9,9,9,-9,-9,-9].map(v=>v*9);
    for(const p of ps)if(!p.cut)for(let i=0;i<3;i++){b[i]=min(b[i],p.b[i]);b[i+3]=max(b[i+3],p.b[i+3])}
    const x0=b[0]-h*2,y0=b[1]-h*2,z0=b[2]-h*2,nx=Math.ceil((b[3]-x0)/h)+3,ny=Math.ceil((b[4]-y0)/h)+3,nz=Math.ceil((b[5]-z0)/h)+3;
    const G=new Float32Array(nx*ny*nz),F=(x,y,z)=>field(ps,x,y,z),sy=nx*nz,sz=nx;
    for(let j=0;j<ny;j+=4)for(let k=0;k<nz;k+=4)for(let i=0;i<nx;i+=4){
      const d=F(x0+(i+1.5)*h,y0+(j+1.5)*h,z0+(k+1.5)*h),far=abs(d)>h*8;
      for(let y=j;y<min(j+4,ny);y++)for(let z=k;z<min(k+4,nz);z++)for(let x=i;x<min(i+4,nx);x++){
        G[(y*nz+z)*nx+x]=far?d:F(x0+x*h,y0+y*h,z0+z*h);
      }
    }
    const id=new Int32Array(nx*ny*nz).fill(-1),P=[],Q=[],v=new Float32Array(8);
    const sides=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[4,5],[4,6],[3,7],[5,7],[6,7]];
    for(let y=0;y<ny-1;y++)for(let z=0;z<nz-1;z++)for(let x=0;x<nx-1;x++){
      const o=(y*nz+z)*nx+x;let m=0;
      for(let k=0;k<8;k++){v[k]=G[o+(k&1)+(k>>1&1)*sy+(k>>2&1)*sz];if(v[k]<0)m|=1<<k}
      if(m===0||m===255)continue;
      let a=0,b=0,c=0,n=0;
      for(const [p,q] of sides){
        if((v[p]<0)===(v[q]<0))continue;
        const t=v[p]/(v[p]-v[q]);
        a+=(p&1)+((q&1)-(p&1))*t;b+=(p>>1&1)+((q>>1&1)-(p>>1&1))*t;c+=(p>>2&1)+((q>>2&1)-(p>>2&1))*t;n++;
      }
      id[o]=P.length;P.push([x0+(x+a/n)*h,y0+(y+b/n)*h,z0+(z+c/n)*h]);
      const s=G[o]<0;
      if(y&&z&&s!==(G[o+1]<0))Q.push([o,o-sy,o-sy-sz,o-sz]);
      if(x&&z&&s!==(G[o+sy]<0))Q.push([o,o-1,o-1-sz,o-sz]);
      if(x&&y&&s!==(G[o+sz]<0))Q.push([o,o-1,o-1-sy,o-sy]);
    }
    const out=sheet(),e=h*.55;
    for(const [x,y,z] of P){
      const n=unit([F(x+e,y,z)-F(x-e,y,z),F(x,y+e,z)-F(x,y-e,z),F(x,y,z+e)-F(x,y,z-e)]);
      let c=hue(ps,x-n[0]*h*.12,y-n[1]*h*.12,z-n[2]*h*.12);
      if(paint)c=paint(c,x,y,z,n);
      out.v([x,y,z],n,c,.5+.5*sat(F(x+n[0]*ao,y+n[1]*ao,z+n[2]*ao)/ao*1.1));
    }
    for(const q of Q){const [a,b,c,d]=q.map(o=>id[o]);out.i.push(a,b,c,a,c,d)}
    return out;
  }
  // Kärjet, normaalit ja värit samaan puskuriin.
  function sheet(){
    const p=[],i=[];
    const o={p,i,
      v(a,n,c,k=1,shine=0){p.push([a,n,c,k,shine]);return p.length-1},
      tri(a,b,c,col,n){n=n||unit(cross(sub(b,a),sub(c,a)));i.push(o.v(a,n,col),o.v(b,n,col),o.v(c,n,col))},
      quad(a,b,c,d,col,n){n=n||unit(cross(sub(b,a),sub(c,a)));const k=o.v(a,n,col);o.v(b,n,col);o.v(c,n,col);o.v(d,n,col);i.push(k,k+1,k+2,k,k+2,k+3)},
      box(b,x,y,z,w,h,d,c){
        const v=[];
        for(let k=0;k<8;k++)v.push(pt(b,x+(k&1?w:-w)*.5,y+(k&2?h:-h)*.5,z+(k&4?d:-d)*.5));
        const f=(a,b1,c1,d1,n)=>o.quad(v[a],v[b1],v[c1],v[d1],c,n);
        f(0,1,3,2,mul(b.z,-1));f(4,5,7,6,b.z);f(0,4,6,2,mul(b.x,-1));f(1,5,7,3,b.x);f(2,3,7,6,b.y);f(0,1,5,4,mul(b.y,-1));
      },
      tube(a,b,r,c,q=r,n=6){
        const d=unit(sub(b,a)),u=unit(cross(d,abs(d[1])>.9?X:Y)),w=cross(d,u),k=p.length;
        for(let j=0;j<=n;j++){
          const t=j*TAU/n,m=add(mul(u,cos(t)),mul(w,sin(t)));
          o.v(add(a,mul(m,r)),m,c);o.v(add(b,mul(m,q)),m,c);
          if(j){const e=k+2*j;i.push(e-2,e-1,e+1,e-2,e+1,e)}
        }
      }};
    return o;
  }


