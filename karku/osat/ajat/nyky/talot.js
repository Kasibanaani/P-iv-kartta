  /* Nykyajan rakennukset. Tulevaisuuden raunio samasta talosta on ajat/tuleva/talot.js. Mitä sieltä puuttuu, tulee täältä.
     Etuseinä katsoo z-suuntaan, origo on maassa ja pohja mahtuu mittoihin Maa.sizes. sheet on tyhjä arkki: samasta reseptistä
     tehdään tarkka talo ja kaukomalli, joten arkkia ei luoda itse muulla nimellä. Tulos on luettelo muunnelmista. */
  Ajat.nyky.talot={
    // Neljä seinämaalia. Seinä, jonka väri on wall.base, saa maalin.
    varit:[0xb5483a,0xd8b36a,0x7f9a94,0xd9cbb4],
    talo:sheet=>[0,1].map(v=>{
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
    kerros:sheet=>[0,1].map(v=>{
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
    kauppa:sheet=>[0,1].map(v=>{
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
    kirkko:sheet=>[(()=>{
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
    kioski:sheet=>[(()=>{
      const s=sheet(),w=5.2,d=3.4,h=3.7;
      s.box(at0,0,-1.4,0,w*2+.1,3.3,d*2+.1,wall.stone);s.box(at0,0,h/2+.1,0,w*2,h-.2,d*2,wall.white);s.box(at0,0,h+.1,0,w*2+1,.6,d*2+1,wall.red);
      const f=face(0,w,d);for(const [x,q] of [[-3,3.2],[3,3.2]]){s.box(f,x,1.7,.03,q+.3,2.3,.14,wall.dark);s.quad(pt(f,x-q/2,.7,.12),pt(f,x+q/2,.7,.12),pt(f,x+q/2,2.7,.12),pt(f,x-q/2,2.7,.12),wall.lit,f.z);s.box(f,x,1.7,.14,.07,2.1,.05,wall.dark)}
      s.box(f,0,1.45,.06,1.5,2.5,.14,wall.dark);s.box(f,0,1.4,.13,1.15,2.2,.08,wall.lit);windowOn(s,face(1,w,d),0,2,1.6,1.1,0);windowOn(s,face(3,w,d),0,2,1.6,1.1,1);
      s.box(f,4.4,.6,.5,.8,1.2,.7,0x3f6f74);return model(s,1);
    })()],
    lato:sheet=>[(()=>{
      const s=sheet(),w=6.2,d=9.4,red=0xb0463a;
      s.box(at0,0,-1.5,0,w*2+.1,3.6,d*2+.1,wall.stone);s.box(at0,0,2.4,0,w*2,4.4,d*2,red);
      const prof=[[w+.5,4.3],[w*.62,7.4],[0,9]];
      for(const e of [-1,1])for(let i=0;i<2;i++){const [a,y]=prof[i],[b,q]=prof[i+1],n=unit([e*(q-y),a-b,0]);for(const up of [0,.24])s.quad([e*a,y+up,-d-.6],[e*a,y+up,d+.6],[e*b,q+up,d+.6],[e*b,q+up,-d-.6],wall.roof2,n)}
      for(const e of [-1,1]){const z=e*d,n=[0,0,e];s.quad([-w,4.4,z],[w,4.4,z],[w*.6,7.4,z],[-w*.6,7.4,z],red,n);s.tri([-w*.6,7.4,z],[w*.6,7.4,z],[0,9,z],red,n)}
      const f=face(0,w,d);s.box(f,0,2.1,.06,4.6,3.9,.16,wall.white);for(const x of [-1.1,1.1]){s.box(f,x,2.1,.14,2.05,3.6,.10,0x8e362d);for(const r of [.98,-.98])s.box(turn(shift(f,x,2.1,.2),0,0,r),0,0,0,3.9,.16,.06,wall.white)}
      windowOn(s,f,0,6.2,1.4,1.3,0);for(const k of [1,3])for(const x of [-5,0,5])windowOn(s,face(k,w,d),x,2.6,1.1,1.0,x?0:2);
      return model(s,1);
    })()],
    siilo:sheet=>[(()=>{const s=sheet(),r=2.7;s.tube([0,-2,0],[0,13,0],r,0xa9b0b8,r,14);for(let y=1;y<13;y+=1.9)s.tube([0,y,0],[0,y+.16,0],r+.07,0x858d99,r+.07,14);s.tube([0,13,0],[0,14.4,0],r+.06,0xc4c9cf,r*.62,14);s.tube([0,14.4,0],[0,15,0],r*.62,0xc4c9cf,.1,14);
      for(const x of [-.25,.25])s.tube([x,0,r+.12],[x,13,r+.12],.04,wall.dark,.04,4);for(let y=.4;y<13;y+=.7)s.box(at0,0,y,r+.12,.5,.05,.05,wall.dark);return model(s,1)})()],
    torni:sheet=>[(()=>{const s=sheet();for(const x of [-1,1])for(const z of [-1,1]){s.tube([x*3.2,-2,z*3.2],[x*2.3,17,z*2.3],.22,wall.metal,.18,6);for(const y of [3,8,13]){const k=q=>3.2-.9*q/17;s.tube([x*k(y),y,z*k(y)],[-x*k(y+4),y+4,z*k(y+4)],.06,wall.metal,.06,4);s.tube([x*k(y),y,z*k(y)],[x*k(y+4),y+4,-z*k(y+4)],.06,wall.metal,.06,4)}}
      s.tube([0,16.4,0],[0,18,0],2.2,wall.red,4.1,14);s.tube([0,18,0],[0,23,0],4.1,wall.white,4.1,14);s.tube([0,19.6,0],[0,21,0],4.14,wall.red,4.14,14);s.tube([0,23,0],[0,26,0],4.3,wall.red,.15,14);s.tube([0,17.6,0],[0,17.75,0],4.8,wall.metal,4.8,14);s.tube([0,-1,0],[0,17,0],.35,wall.metal,.35,6);s.box(at0,0,26.4,0,.3,.5,.3,0xff5a3c);return model(s,1)})()],
    vaja:sheet=>[0,1].map(()=>{const s=sheet(),w=2.9,d=2.3;s.box(at0,0,-1,0,w*2,2.4,d*2,wall.stone);s.box(at0,0,1.35,0,w*2,2.5,d*2,wall.base);gable(s,w,d,2.55,3.7,wall.roof2,.35,.14);const f=face(0,w,d);s.box(f,-.6,1.15,.05,1.4,2.1,.12,wall.white);s.box(f,-.6,1.1,.1,1.15,1.9,.1,wall.wood);windowOn(s,f,1.6,1.5,.8,.8,0);return model(s,1)}),
    /* Isot yksittäiset rakennelmat */
    // Huoltoaseman katos, mittari ja iso valokyltti.
    asema:()=>{const s=sheet();for(const e of [-5.2,5.2])s.box(at0,e,2.2,0,.42,4.9,.42,wall.white);s.box(at0,0,4.85,0,12.8,.75,6.6,wall.white);s.box(at0,0,4.85,0,12.9,.30,6.7,wall.red);s.box(at0,0,4.44,0,9.5,.06,2.4,wall.lit);
    s.box(at0,0,.10,0,3.4,.24,1.3,wall.stone);for(const x of [-.62,.62]){s.box(at0,x,.95,0,.72,1.55,.60,wall.red);s.box(at0,x,1.35,0,.56,.42,.64,wall.lit);s.box(at0,x,1.86,0,.80,.28,.66,wall.white);s.tube([x+.40,1.2,.1],[x+.52,.5,.16],.035,wall.dark,.035,5);s.tube([x+.52,.5,.16],[x+.42,1.05,.22],.035,wall.dark,.035,5)}
    s.box(at0,8.4,3.6,2.6,.34,8.2,.34,wall.metal);s.box(at0,8.4,7.6,2.6,.36,2.6,3.0,wall.red);s.box(at0,8.4,7.6,2.6,.42,1.5,1.9,wall.lit);
    // Pisara kyltissä.
    for(const x of [8.19,8.61]){s.tube([x,7.35,2.6],[x+.02*sign(x-8.4),7.35,2.6],.42,wall.dark,.42,10);s.tri([x+.02*sign(x-8.4),7.5,2.22],[x+.02*sign(x-8.4),7.5,2.98],[x+.02*sign(x-8.4),8.25,2.6],wall.dark,[sign(x-8.4),0,0])}
    return model(s,1)},
    // Kaarisilta: teräksiset kaaret näkyvät kauas laaksoon.
    silta:()=>{
    const s=sheet(),L=Maa.bridge.half+2.6,w=Maa.bridge.w,c=0x9c4a3c,arch=z=>8.4*(1-(z/L)**2)-.4;
    s.box(at0,0,-.62,0,w*2+1.4,1.1,L*2,0x8d8790);s.box(at0,0,-.02,0,w*2+1.0,.06,L*2,0x6d6672);
    for(const x of [-w-.35,w+.35]){
      for(let i=0;i<14;i++){const a=-L+i*L/7,b=a+L/7;s.box(basis(mix([x,arch(a),a],[x,arch(b),b],.5),X,unit(cross(unit([0,arch(b)-arch(a),b-a]),X)),unit([0,arch(b)-arch(a),b-a])),0,0,0,.42,.62,hypot(arch(b)-arch(a),b-a)+.12,c);if(i)s.box(at0,x,(arch(a)-.3)/2,a,.16,arch(a)+.4,.16,c)}
      s.box(at0,x*.985,.98,0,.10,.12,L*2,0xd8cfc0);s.box(at0,x*.985,.55,0,.08,.08,L*2,0xd8cfc0);for(let z=-L+1;z<L;z+=2.4)s.box(at0,x*.985,.45,z,.10,1.0,.10,0xd8cfc0);
    }
    for(const z of [-6,6])s.box(at0,0,arch(z)-.1,z,w*2+.7,.3,.3,c);
    for(const z of [-L+3.4,L-3.4])s.box(at0,0,-6,z,w*2+.4,10.8,2.4,0x7e7884);
    return model(s,1);
  },
    tunneli:()=>{
    const s=sheet(),c=0x8b8492,n=12,R=4.95;
    for(const e of [-1,1])s.box(at0,e*8.75,3,-.2,7.6,10.5,5.6,c);s.box(at0,0,9.0,-.2,9.94,4.2,5.6,c);s.box(at0,0,11.2,.2,26,.6,6.4,0x746d7c);
    for(let i=0;i<n;i++){const a=i*PI/n,b=(i+1)*PI/n,p=(t,r,z)=>[cos(t)*r,2.2+sin(t)*r,z];s.quad(p(a,R+.75,2.75),p(b,R+.75,2.75),p(b,R-.10,2.75),p(a,R-.10,2.75),i&1?0xa79f9f:0x968e94,Z);s.quad(p(a,R-.1,2.75),p(b,R-.1,2.75),p(b,R-.1,-3),p(a,R-.1,-3),0x4a4356,[-cos((a+b)/2),-sin((a+b)/2),0])}
    s.quad([-6,-3,-2.6],[6,-3,-2.6],[6,8,-2.6],[-6,8,-2.6],0x1c1826,Z);
    for(const [x,y,z,r] of [[-3,.3,-1.4,1.5],[-1,.5,-1.9,1.9],[1.6,.4,-1.5,1.7],[3.4,.2,-1.0,1.2],[.2,1.8,-2.2,1.6]])s.box(turn(basis([x,y,z]),x,.4,y),0,0,0,r,r,r,0x5e5868);
    return model(s,1);
  },
    // Solan vartio: portti, puomi pystyssä, koppi ja korkea masto. Turvallinen paikka hehkuu vihreänä.
    vartio:()=>{
    const s=sheet();
    for(const x of [-5.4,5.4]){s.box(at0,x,3,0,.8,8,.8,0x8a8390);s.box(at0,x,7.1,0,1.0,.4,1.0,wall.stone2);s.box(at0,x,5.6,.42,.34,.9,.06,0x7fe7c8)}
    s.box(at0,0,6.5,0,11,.75,.5,0x3f5a5c);for(let i=0;i<7;i++)s.box(at0,-4.2+i*1.4,6.5,-.29,.62,.34,.06,0x7fe7c8);
    s.box(turn(basis([4.6,1.1,-.6]),0,0,1.25),2.6,0,0,5.6,.16,.12,wall.white);for(let i=0;i<4;i++)s.box(turn(basis([4.6,1.1,-.6]),0,0,1.25),.9+i*1.35,0,0,.62,.17,.13,wall.red);
    s.box(at0,8.8,1.4,1.5,3.2,3.6,3.0,wall.wood);s.box(at0,8.8,3.35,1.5,3.9,.3,3.7,wall.roof);s.box(at0,8.8,1.8,-.03,1.6,1.0,.08,wall.lit);s.box(at0,7.17,1.8,1.5,.08,1.0,1.6,wall.lit);
    const X=-12,Zz=4,H=44;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){s.tube([X+a*1.5,-3,Zz+b*1.5],[X+a*.3,H,Zz+b*.3],.13,wall.red,.09,5);for(let y=0;y<H-4;y+=4){const k=q=>1.5-1.2*(q+3)/(H+3);s.tube([X+a*k(y),y,Zz+b*k(y)],[X-b*k(y+4),y+4,Zz+a*k(y+4)],.05,y%8?wall.white:wall.red,.05,4)}}
    s.box(at0,X,H+.4,Zz,.9,.9,.9,0xff5a3c);s.box(at0,X,H*.5,Zz,.5,.5,.5,0xff5a3c);
    return model(s,1);
  },
    laituri:()=>{const s=sheet();for(let i=0;i<16;i++)s.box(at0,0,.42,.4+i*.72,1.9,.10,.62,[0xb08a62,0xa07a55,0xbd976c][i%3]);for(let i=0;i<4;i++)for(const x of [-.95,.95])s.tube([x,-2.4,.6+i*3.4],[x,.95,.6+i*3.4],.10,0x7a5c46,.10,6);
    const b=turn(basis([2.3,.05,8]),.2);s.box(b,0,.12,0,1.0,.16,3.0,0x8d4a34);for(const e of [-1,1])s.box(turn(shift(b,e*.62,.32,0),0,0,-e*.35),0,0,0,.09,.52,3.3,0xc05a3c);s.box(b,0,.34,-.5,1.2,.07,.32,0xd8b98a);s.box(b,0,.34,.8,1.0,.07,.32,0xd8b98a);s.box(b,0,.32,1.68,.8,.5,.1,0xc05a3c);s.box(b,0,.32,-1.66,1.2,.5,.1,0xc05a3c);return model(s,1)}
  };
