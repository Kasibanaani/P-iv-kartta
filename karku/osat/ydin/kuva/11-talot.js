  /* ---- Rakennukset. Etuseinä katsoo z-suuntaan, origo maassa. ---- */
  const wall={base:0xffffff,shade:0xe2e2e2,white:0xf2ead8,stone:0x8a8390,stone2:0x716a7c,roof:0x54465a,roof2:0x6b5563,glass:0x3c4c6c,lit:0xffca62,dark:0x3a323c,wood:0x9a6a48,board:0xb08a5e,red:0xb23c30,metal:0x9aa3ae,tar:0x4c4656};
  const at0=basis([0,0,0]);
  const face=(k,w,d)=>k===0?basis([0,0,d]):k===1?basis([w,0,0],[0,0,-1],Y,X):k===2?basis([0,0,-d],[-1,0,0],Y,[0,0,-1]):basis([-w,0,0],Z,Y,[-1,0,0]);
  function windowOn(s,b,x,y,w,h,state=0,trim=wall.white){
    s.box(b,x,y,.02,w+.24,h+.24,.12,trim);
    s.quad(pt(b,x-w/2,y-h/2,.09),pt(b,x+w/2,y-h/2,.09),pt(b,x+w/2,y+h/2,.09),pt(b,x-w/2,y+h/2,.09),state===1?wall.lit:wall.glass,b.z);
    if(state===2){for(const [e,r] of [[-.25,.12],[.08,-.10],[.32,.06]]){const q=turn(shift(b,x,y+h*e,.13),0,0,r);s.box(q,0,0,0,w+.3,.2,.05,wall.board)}}
    else{s.box(b,x,y,.11,.055,h,.03,trim);if(h>1.2)s.box(b,x,y+h*.12,.11,w,.055,.03,trim)}
  }
  // Harjakatto, harja x-suuntaan. Räystäät ylittävät seinän.
  function gable(s,w,d,y,top,color,over=.55,thick=.20){
    const r=(top-y)/d,o=over;
    for(const e of [-1,1]){
      const a=[-w-o,y-r*o,e*(d+o)],b=[w+o,y-r*o,e*(d+o)],c=[w+o,top,0],f=[-w-o,top,0],up=[0,thick,0],n=unit([0,1,e*r]);
      s.quad(add(a,up),add(b,up),add(c,up),add(f,up),color,n);s.quad(a,b,add(b,up),add(a,up),tint(color,0,.25),[0,0,e]);s.quad(a,b,c,f,wall.dark,mul(n,-1));
      for(let i=1;i<5;i++){const t=i/5,p=mix(a,f,t),q=mix(b,c,t);s.box(basis(mul(add(p,q),.5),X,n,unit(cross(X,n))),0,thick+.02,0,2*(w+o),.05,.10,tint(color,0,.18))}
      for(const x of [-w-o,w+o])s.quad([x,y-r*o,e*(d+o)],[x,y-r*o+thick,e*(d+o)],[x,top+thick,0],[x,top,0],wall.white,[sign(x),0,0]);
    }
    for(const x of [-w,w])s.tri([x,y,-d],[x,y,d],[x,top,0],wall.base,[sign(x),0,0]);
  }
  // Kaukaa sama talo ilman karmeja, listoja ja muuta ohutta.
  const plainSheet=()=>{const s=sheet(),box=s.box;s.box=(b,x,y,z,w,h,d,...r)=>{const q=[w,h,d].sort((a,b)=>b-a);if(q[1]>1&&q[2]>.25)box.call(s,b,x,y,z,w,h,d,...r)};return s};
  const raise=sheet=>({
    talo:[0,1].map(v=>{
      const s=sheet(),w=5.2,d=4.4,y=4.1;
      s.box(at0,0,-1.6,0,w*2+.12,4.1,d*2+.12,wall.stone);s.box(at0,0,2.35,0,w*2,3.6,d*2,wall.base);
      for(const x of [-w,w])for(const z of [-d,d])s.box(at0,x,2.35,z,.26,3.6,.26,wall.white);
      gable(s,w,d,y,7.4,v?wall.roof2:wall.roof);
      s.box(at0,1.7,7.2,-.9,.85,2.3,.85,wall.red);s.box(at0,1.7,8.35,-.9,1.05,.18,1.05,wall.stone2);
      const f=face(0,w,d),b=face(2,w,d);
      for(const x of [-3.3,3.1])windowOn(s,f,x,2.3,1.5,1.5,v?(x<0?1:0):(x<0?2:0));
      s.box(f,-.2,1.55,.04,1.35,2.35,.14,wall.white);s.box(f,-.2,1.5,.10,1.05,2.15,.08,v?0x2f6a66:0x7a3b34);
      s.box(f,-.2,.15,.9,2.7,.32,1.7,wall.board);for(const x of [-1.4,1.0])s.box(f,x,1.6,1.65,.13,2.7,.13,wall.white);s.box(turn(shift(f,-.2,3.05,.95),0,.24,0),0,0,0,3.0,.14,1.9,wall.roof);
      for(const x of [-2.8,2.4])windowOn(s,b,x,2.3,1.4,1.4,x>0&&v?1:0);
      for(const k of [1,3]){const e=face(k,w,d);windowOn(s,e,-1.6,2.3,1.3,1.4,0);windowOn(s,e,1.6,2.3,1.3,1.4,k===1?2:0);windowOn(s,e,0,5.2,1.1,1.1,v&&k===3?1:0)}
      return model(s,1);
    }),
    kerros:[0,1].map(v=>{
      const s=sheet(),w=11.5,d=5.6,h=13.2;
      s.box(at0,0,-1.4,0,w*2+.1,4,d*2+.1,wall.stone);s.box(at0,0,h/2+.3,0,w*2,h-.6,d*2,wall.base);s.box(at0,0,h+.25,0,w*2+.7,.55,d*2+.7,wall.roof);s.box(at0,4,h+1.4,-1.5,3,2.0,2.6,wall.stone2);
      s.tube([-6,h,1],[-6,h+4.2,1],.05,wall.metal,.04,4);for(const y of [2.6,3.3,4])s.box(at0,-6,h+y,1,1.5-.25*(y-2.6),.05,.05,wall.metal);
      for(const k of [0,2]){
        const f=face(k,w,d);
        for(let r=0;r<4;r++)for(let i=0;i<6;i++){
          const x=-9.4+i*3.75,y=1.95+r*3.1,lit=(i*7+r*5+v*3+k)%13;if(k===0&&r===0&&i===2)continue;
          windowOn(s,f,x,y,1.75,1.55,lit===0||lit===6?1:lit===4?2:0,wall.shade);
          if(k===0&&r&&(i===0||i===3||i===5)){s.box(f,x,y-1.15,.75,2.7,.16,1.4,wall.stone);s.box(f,x,y-.55,1.42,2.7,1.0,.07,v?0x3c7a7a:wall.red);for(const e of [-1.33,1.33])s.box(f,x+e,y-.55,.75,.06,1.0,1.35,v?0x3c7a7a:wall.red)}
        }
        for(let r=1;r<4;r++)s.box(f,0,.2+r*3.1+.05,.02,w*2+.06,.14,.10,wall.shade);
      }
      const f=face(0,w,d);s.box(f,-1.9,1.55,.06,2.0,2.7,.16,wall.dark);s.box(f,-1.9,3.15,.9,3.2,.2,1.9,wall.roof);s.box(f,-1.9,1.5,.12,1.6,2.4,.1,wall.glass);
      for(const k of [1,3]){const e=face(k,w,d);for(let r=0;r<4;r++)windowOn(s,e,0,1.95+r*3.1,1.2,1.4,r===2&&k===1?1:0,wall.shade)}
      return model(s,1);
    }),
    kauppa:[0,1].map(v=>{
      const s=sheet(),w=7.5,d=5.2,h=4.7;
      s.box(at0,0,-1.4,0,w*2+.1,3.4,d*2+.1,wall.stone);s.box(at0,0,h/2+.1,0,w*2,h-.2,d*2,wall.base);s.box(at0,0,h+.12,0,w*2+.4,.5,d*2+.4,wall.roof);s.box(at0,-3,h+.9,-1.6,2.2,1.2,1.6,wall.metal);
      const f=face(0,w,d);
      for(const [x,q,st] of [[-4.7,4.2,v?1:0],[4.4,4.6,v?0:2]]){s.box(f,x,1.75,.03,q+.3,2.6,.14,wall.dark);s.quad(pt(f,x-q/2,.6,.12),pt(f,x+q/2,.6,.12),pt(f,x+q/2,2.95,.12),pt(f,x-q/2,2.95,.12),st===1?wall.lit:wall.glass,f.z);for(const e of [-.17,.17])s.box(f,x+q*e,1.75,.14,.07,2.4,.05,wall.dark);if(st===2)for(const [e,r] of [[-.5,.1],[.3,-.08],[.8,.12]])s.box(turn(shift(f,x,1.75+e,.2),0,0,r),0,0,0,q+.2,.28,.06,wall.board)}
      s.box(f,-.3,1.5,.05,1.7,2.6,.16,wall.dark);s.box(f,-.3,1.45,.13,1.3,2.3,.08,wall.glass);
      // Raidallinen markiisi ja kyltti ilman oikeita nimiä.
      for(let i=0;i<14;i++)s.box(turn(shift(f,-6.75+i*1.04,3.25,.75),0,.42,0),0,0,0,1.04,.07,1.7,i&1?wall.white:v?0x2f7f78:wall.red);
      s.box(f,0,4.15,.14,7.4,.95,.22,v?0x2f5a68:0x7e2f2c);for(let i=0;i<5;i++)s.box(f,-2.4+i*1.2,4.15,.28,.72,.46+.12*(i%2),.06,wall.white);
      const b=face(2,w,d);windowOn(s,b,-3,2.1,1.6,1.2,0);windowOn(s,b,3,2.1,1.6,1.2,0);
      for(const k of [1,3])windowOn(s,face(k,w,d),1,2.2,1.8,1.3,k===3&&v?1:0);
      return model(s,1);
    }),
    kirkko:[(()=>{
      const s=sheet(),w=5.6,d=11;
      s.box(at0,0,-1.6,-1.6,w*2+.3,4.4,d*2-3,wall.stone);s.box(at0,0,3.9,-1.8,w*2,6.6,d*2-3.6,wall.white);
      // Kattoharja pituussuuntaan.
      for(const e of [-1,1]){const a=[e*(w+.6),6.7,-d-.4],b=[e*(w+.6),6.7,d-3.4],c=[0,12.2,d-3.4],f=[0,12.2,-d-.4],n=unit([5.5,w+.6,0].map((q,i)=>i?q:q*e));s.quad(a,b,c,f,wall.roof,n);s.quad(add(a,[0,.25,0]),add(b,[0,.25,0]),add(c,[0,.25,0]),add(f,[0,.25,0]),wall.roof,n)}
      s.tri([-w,7.1,-d],[w,7.1,-d],[0,12,-d],wall.white,[0,0,-1]);
      const z=d-2.6;s.box(at0,0,7,z,4.8,17,4.8,wall.white);s.box(at0,0,15.6,z,5.3,.4,5.3,wall.stone);
      const p=[[-2.7,15.8,z-2.7],[2.7,15.8,z-2.7],[2.7,15.8,z+2.7],[-2.7,15.8,z+2.7]],t=[0,27.5,z];for(let i=0;i<4;i++)s.tri(p[i],p[(i+1)%4],t,0x4f7a74,unit([[0,.25,-1],[1,.25,0],[0,.25,1],[-1,.25,0]][i]));
      s.box(at0,0,28.5,z,.16,2.4,.16,0xe2b64f);s.box(at0,0,28.9,z,1.2,.16,.16,0xe2b64f);
      const f=basis([0,0,z+2.4]);s.box(f,0,1.7,.05,2.0,3.2,.2,wall.dark);s.box(f,0,1.6,.15,1.6,2.8,.1,wall.wood);
      for(let i=0;i<14;i++){const a=i*TAU/14,b=(i+1)*TAU/14;s.tri([0,12.6,z+2.46],[cos(a)*1.15,12.6+sin(a)*1.15,z+2.46],[cos(b)*1.15,12.6+sin(b)*1.15,z+2.46],wall.lit,Z)}
      s.box(f,.0,12.95,.12,.10,.8,.05,wall.dark);s.box(f,.28,12.6,.12,.6,.10,.05,wall.dark);
      for(const k of [1,3]){const e=face(k,w,0);for(let i=0;i<4;i++){windowOn(s,e,(k===1?1:-1)*(8.2-i*4),4.3,1.0,3.0,i===1?1:0,wall.stone)}windowOn(s,basis([k===1?2.4:-2.4,0,z],e.x,Y,e.z),0,9.5,.9,2.2,0,wall.stone)}
      return model(s,1);
    })()],
    kioski:[(()=>{
      const s=sheet(),w=5.2,d=3.4,h=3.7;
      s.box(at0,0,-1.4,0,w*2+.1,3.3,d*2+.1,wall.stone);s.box(at0,0,h/2+.1,0,w*2,h-.2,d*2,wall.white);s.box(at0,0,h+.1,0,w*2+1,.6,d*2+1,wall.red);
      const f=face(0,w,d);for(const [x,q] of [[-3,3.2],[3,3.2]]){s.box(f,x,1.7,.03,q+.3,2.3,.14,wall.dark);s.quad(pt(f,x-q/2,.7,.12),pt(f,x+q/2,.7,.12),pt(f,x+q/2,2.7,.12),pt(f,x-q/2,2.7,.12),wall.lit,f.z);s.box(f,x,1.7,.14,.07,2.1,.05,wall.dark)}
      s.box(f,0,1.45,.06,1.5,2.5,.14,wall.dark);s.box(f,0,1.4,.13,1.15,2.2,.08,wall.lit);windowOn(s,face(1,w,d),0,2,1.6,1.1,0);windowOn(s,face(3,w,d),0,2,1.6,1.1,1);
      s.box(f,4.4,.6,.5,.8,1.2,.7,0x3f6f74);return model(s,1);
    })()],
    lato:[(()=>{
      const s=sheet(),w=6.2,d=9.4,red=0xb0463a;
      s.box(at0,0,-1.5,0,w*2+.1,3.6,d*2+.1,wall.stone);s.box(at0,0,2.4,0,w*2,4.4,d*2,red);
      const prof=[[w+.5,4.3],[w*.62,7.4],[0,9]];
      for(const e of [-1,1])for(let i=0;i<2;i++){const [a,y]=prof[i],[b,q]=prof[i+1],n=unit([e*(q-y),a-b,0]);for(const up of [0,.24])s.quad([e*a,y+up,-d-.6],[e*a,y+up,d+.6],[e*b,q+up,d+.6],[e*b,q+up,-d-.6],wall.roof2,n)}
      for(const e of [-1,1]){const z=e*d,n=[0,0,e];s.quad([-w,4.4,z],[w,4.4,z],[w*.6,7.4,z],[-w*.6,7.4,z],red,n);s.tri([-w*.6,7.4,z],[w*.6,7.4,z],[0,9,z],red,n)}
      const f=face(0,w,d);s.box(f,0,2.1,.06,4.6,3.9,.16,wall.white);for(const x of [-1.1,1.1]){s.box(f,x,2.1,.14,2.05,3.6,.10,0x8e362d);for(const r of [.98,-.98])s.box(turn(shift(f,x,2.1,.2),0,0,r),0,0,0,3.9,.16,.06,wall.white)}
      windowOn(s,f,0,6.2,1.4,1.3,0);for(const k of [1,3])for(const x of [-5,0,5])windowOn(s,face(k,w,d),x,2.6,1.1,1.0,x?0:2);
      return model(s,1);
    })()],
    siilo:[(()=>{const s=sheet(),r=2.7;s.tube([0,-2,0],[0,13,0],r,0xa9b0b8,r,14);for(let y=1;y<13;y+=1.9)s.tube([0,y,0],[0,y+.16,0],r+.07,0x858d99,r+.07,14);s.tube([0,13,0],[0,14.4,0],r+.06,0xc4c9cf,r*.62,14);s.tube([0,14.4,0],[0,15,0],r*.62,0xc4c9cf,.1,14);
      for(const x of [-.25,.25])s.tube([x,0,r+.12],[x,13,r+.12],.04,wall.dark,.04,4);for(let y=.4;y<13;y+=.7)s.box(at0,0,y,r+.12,.5,.05,.05,wall.dark);return model(s,1)})()],
    torni:[(()=>{const s=sheet();for(const x of [-1,1])for(const z of [-1,1]){s.tube([x*3.2,-2,z*3.2],[x*2.3,17,z*2.3],.22,wall.metal,.18,6);for(const y of [3,8,13]){const k=q=>3.2-.9*q/17;s.tube([x*k(y),y,z*k(y)],[-x*k(y+4),y+4,z*k(y+4)],.06,wall.metal,.06,4);s.tube([x*k(y),y,z*k(y)],[x*k(y+4),y+4,-z*k(y+4)],.06,wall.metal,.06,4)}}
      s.tube([0,16.4,0],[0,18,0],2.2,wall.red,4.1,14);s.tube([0,18,0],[0,23,0],4.1,wall.white,4.1,14);s.tube([0,19.6,0],[0,21,0],4.14,wall.red,4.14,14);s.tube([0,23,0],[0,26,0],4.3,wall.red,.15,14);s.tube([0,17.6,0],[0,17.75,0],4.8,wall.metal,4.8,14);s.tube([0,-1,0],[0,17,0],.35,wall.metal,.35,6);s.box(at0,0,26.4,0,.3,.5,.3,0xff5a3c);return model(s,1)})()],
    vaja:[0,1].map(()=>{const s=sheet(),w=2.9,d=2.3;s.box(at0,0,-1,0,w*2,2.4,d*2,wall.stone);s.box(at0,0,1.35,0,w*2,2.5,d*2,wall.base);gable(s,w,d,2.55,3.7,wall.roof2,.35,.14);const f=face(0,w,d);s.box(f,-.6,1.15,.05,1.4,2.1,.12,wall.white);s.box(f,-.6,1.1,.1,1.15,1.9,.1,wall.wood);windowOn(s,f,1.6,1.5,.8,.8,0);return model(s,1)})
  });
  const houses=raise(sheet),housesFar=raise(plainSheet);

