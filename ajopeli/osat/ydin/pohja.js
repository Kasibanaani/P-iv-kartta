'use strict';
/* Maailman työkalut ilman piirtoa. x itään, y ylös, z pohjoiseen, metrejä.
   Jokainen maailma (osat/maailmat) on funktio, joka tekee maaston, tiet, esteet ja kisareitin. lataaRata valitsee, missä ajetaan. */
const Maailmat={};
// Laskut, kohina ja käyrät. Jokainen maailma saa oman satunnaisjononsa.
function maanPohja(){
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
  const lineY=(line,s)=>{let a=0,b=line.length-1;while(b-a>1){const m=a+b>>1;if(line[m].s<=s)a=m;else b=m}const u=line[a],v=line[b],t=sat((s-u.s)/(v.s-u.s||1));return {x:lerp(u.x,v.x,t),z:lerp(u.z,v.z,t),y:lerp(u.y,v.y,t),dx:lerp(u.dx,v.dx,t),dz:lerp(u.dz,v.dz,t),i:a}};
  const nearest=(line,x,z)=>{let k=0,m=1e9;line.forEach((p,i)=>{const d=(p.x-x)**2+(p.z-z)**2;if(d<m){m=d;k=i}});return k};
  return {clamp,sat,lerp,smooth,follow,wrap,random,rand,noise,fbm,ridge,ramp,curve,lineY,nearest,PI,TAU};
}
// Kyselyt valmiista ruudukosta: korkeus, pinta, vesi ja lähin tie. bridge saa puuttua.
function maanPinta(P,{H,tar,dirt,wet,level,roadP,NX,NZ,X0,Z0,cell,land,bridge=null}){
  const {clamp,sat,lerp,smooth}=P,{min,max,abs,floor}=Math,X1=X0+cell*(NX-1),Z1=Z0+cell*(NZ-1);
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
  const onBridge=(x,z,m=0)=>{if(!bridge)return false;const a=(x-bridge.x)*bridge.dx+(z-bridge.z)*bridge.dz,b=(x-bridge.x)*bridge.dz-(z-bridge.z)*bridge.dx;return abs(a)<bridge.half+m&&abs(b)<bridge.w};
  // Lattia, jolla kuljetaan. from estää putoamisen sillan läpi ja nousun sille alta.
  const ground=(x,z,from=1e9)=>{const h=height(x,z);return onBridge(x,z,3)&&from>bridge.y-2.4?max(h,bridge.y):h};
  const slope=(x,z,from)=>[(ground(x+.35,z,from)-ground(x-.35,z,from))/.7,(ground(x,z+.35,from)-ground(x,z-.35,from))/.7];
  const water=(x,z)=>grid(wet,x,z,99)<1?grid(level,x,z,-99):-99;
  const roadNear=(x,z)=>{const i=Math.round((x-X0)/cell),j=Math.round((z-Z0)/cell);return i<0||j<0||i>=NX||j>=NZ?null:roadP[j*NX+i]};
  function surface(x,z){
    if(onBridge(x,z,3))return {tar:1,dirt:0,grip:1};
    const t=grid(tar,x,z)/255,d=grid(dirt,x,z)/255;
    return {tar:sat(t*1.6),dirt:sat(d*1.4),grip:lerp(lerp(.50,.70,sat(d*1.4)),1,sat(t*1.6))};
  }

  return {height,grid,onBridge,ground,slope,water,roadNear,surface};
}
// Törmäykset: esteet ruutuihin, etäisyys esteeseen ja vapaa näkymä kameralle.
function maanEsteet(P,blocks,round){
  const {min,max,abs,hypot,floor,sign}=Math;
  /* ---- Törmäysten haku ruuduittain ---- */
  const side=12,key=(i,j)=>i*4096+j;
  const hash=new Map();
  for(const o of [...blocks,...round])
    for(let i=floor((o.x-o.r+2048)/side);i<=floor((o.x+o.r+2048)/side);i++)for(let j=floor((o.z-o.r+2048)/side);j<=floor((o.z+o.r+2048)/side);j++){
      const k=key(i,j);let l=hash.get(k);if(!l)hash.set(k,l=[]);l.push(o);
    }
  const none=[],around=(x,z)=>hash.get(key(floor((x+2048)/side),floor((z+2048)/side)))||none;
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
  return {around,gap,clear};
}
