  /* ---- Ajoneuvot ja katutavara ---- */
  const cars={
    auto:[.085,.20].map((h,i)=>model(sculpt([box(0,.60,0,.88,.27,2.12,.16,(x,y,z)=>{
        if(z>2.0&&abs(x)>.48&&y>.56&&y<.76)return 0xe9e2cf;if(z<-2.0&&abs(x)>.50&&y>.58&&y<.76)return 0x9c2f2a;if(y<.44)return 0x34303a;return abs(z)>2.02&&abs(x)<.42&&y<.72?0x2b2a33:A1}),
      box(0,1.10,-.22,.74,.32,1.12,.20,(x,y,z)=>y>1.33?A1:abs(x)>.55&&abs(z+.22)<.07?A1:y>.90?0x33405c:A1,.10),
      ...[-1.32,1.32].flatMap(z=>[-.80,.80].map(x=>cap(x-.10*sign(x),.33,z,x+.06*sign(x),.33,z,.33,.33,0x27242c))),...[-1.32,1.32].flatMap(z=>[-.90,.90].map(x=>cap(x-.02*sign(x),.33,z,x,.33,z,.15,.15,0xaab0ba)))],h),i?0:1)),
    bussi:[(()=>{const s=sheet();s.box(at0,0,1.62,0,2.5,2.25,10.4,0xd98f3a);s.box(at0,0,.62,0,2.44,.5,10.2,0x4a4450);s.box(at0,0,2.86,0,2.3,.26,10.1,0xf0e4c8);s.box(at0,0,1.15,0,2.56,.18,10.44,0x7a3b34);
      for(const x of [-1,1]){const f=basis([x*1.25,0,0],[0,0,-x],Y,[x,0,0]);for(let i=0;i<7;i++)s.box(f,-4.1+i*1.32,2.05,.02,1.12,.95,.06,i===2&&x>0?wall.board:0x33405c);for(const z of [-3.2,3.3])s.tube([x*1.02,.48,z],[x*1.30,.48,z],.48,0x27242c,.48,12),s.tube([x*1.28,.48,z],[x*1.32,.48,z],.24,0xaab0ba,.24,10)}
      for(const z of [-1,1]){const f=basis([0,0,z*5.2],[z,0,0],Y,[0,0,z]);s.box(f,0,2.0,.02,2.1,1.25,.06,0x33405c);for(const x of [-.9,.9])s.box(f,x,.95,.03,.34,.22,.08,z>0?0xe9e2cf:0x9c2f2a)}return model(s,1)})()],
    rekka:[(()=>{const s=sheet();s.box(at0,0,2.1,-1.3,2.62,2.7,8.8,0xe5dcc8);s.box(at0,0,2.1,-1.3,2.66,.35,8.82,0x2f7f78);s.box(at0,0,.66,-1,1.5,.3,9.6,0x34303a);s.box(at0,0,1.75,4.95,2.4,2.4,1.9,wall.red);s.box(at0,0,1.05,5.95,2.42,1.0,.5,wall.red);s.box(at0,0,2.35,5.93,2.1,.95,.06,0x33405c);
      for(const x of [-1,1]){s.box(at0,x*1.21,2.3,5.1,.06,.9,1.1,0x33405c);for(const z of [-4.6,-3.4,5.1])s.tube([x*.95,.5,z],[x*1.32,.5,z],.5,0x27242c,.5,12),s.tube([x*1.30,.5,z],[x*1.34,.5,z],.25,0xaab0ba,.25,10);s.box(at0,x*.9,1.0,6.22,.36,.24,.06,0xe9e2cf)}
      for(const x of [-.65,.65])s.box(at0,x,2.1,-5.73,1.25,2.6,.08,0xd2c6ad);return model(s,1)})()]
  };
  const pole=(()=>{const s=sheet();s.tube([0,-1.2,0],[0,8.1,0],.15,0x7d6353,.10,7);s.box(at0,0,7.55,0,2.1,.14,.14,0x6d5548);for(const x of [-.95,.95])s.tube([x,7.6,0],[x,7.86,0],.06,0xd9e2df,.04,5);s.box(at0,.16,5.3,0,.10,.5,.4,wall.metal);return model(s,1)})();
  const wires=(()=>{
    const s=sheet();
    for(const p of Maa.poles)if(p.to)for(const x of [-.95,.95]){
      const q=o=>[o.x+cos(o.a)*x,o.y+7.86,o.z-sin(o.a)*x],a=q(p.to),b=q(p),n=7,l=t=>add(mix(a,b,t),[0,-3.2*t*(1-t),0]);
      for(let i=0;i<n;i++)s.tube(l(i/n),l((i+1)/n),.016,0x2e2832,.016,3);
    }
    return model(s);
  })();
  const lampPost=[0,1].map(on=>{const s=sheet();s.tube([0,-.8,0],[0,5.6,0],.085,0x4b4a58,.055,7);s.tube([0,5.5,0],[0,5.85,-1.35],.05,0x4b4a58,.045,6);s.box(at0,0,5.80,-1.5,.34,.14,.66,0x4b4a58);s.box(at0,0,5.70,-1.52,.26,.09,.52,on?wall.lit:0x6a6a78);return model(s,1)});
  const barrel=(()=>{const s=sheet();s.tube([0,-.1,0],[0,.98,0],.40,0x8f4f38,.40,12);for(const y of [.28,.62,.94])s.tube([0,y,0],[0,y+.05,0],.43,0x6e3a2e,.43,12);for(let i=0;i<12;i++){const a=i*TAU/12,b=(i+1)*TAU/12;s.tri([0,.9,0],[cos(a)*.39,.9,sin(a)*.39],[cos(b)*.39,.9,sin(b)*.39],0xffb04a,Y)}return model(s,1)})();
  // Liekki: kolme sisäkkäistä hehkuvaa kielekettä, jotka elävät omaan tahtiinsa.
  const flame=(()=>{const s=sheet();s.shine=()=>-1;s.tube([0,0,0],[0,.36,0],.62,A1,1,7);s.tube([0,.36,0],[0,1.0,0],1,A1,.52,7);s.tube([0,1.0,0],[0,2.0,0],.52,A1,.02,7);return model(s)})();
  const ember=(()=>{const s=sheet();s.shine=()=>-1;s.tube([0,-1,0],[0,0,0],.02,A1,.8,5);s.tube([0,0,0],[0,1,0],.8,A1,.02,5);return model(s)})();
  const bale=model(sculpt([swing(bump(ring(0,0,0,.36,.36,.60,0xe0b04c),(x,y,z)=>.012*sin(hypot(x,z)*60)),'z',[0,0,0],PI/2)],.155,(c,x,y,z,n)=>abs(n[0])>.7?tint(0xc58f38,0xf0c868,.5+.5*sin(hypot(y,z)*44)):0xe0b04c),1);
  const post=(()=>{const s=sheet();s.box(at0,0,.45,0,.11,1.1,.09,0xf1ece2);s.box(at0,0,.82,0,.125,.16,.10,0x34303a);s.box(at0,0,.82,.052,.06,.11,.012,0xffb04a);s.box(at0,0,.82,-.052,.06,.11,.012,0xffb04a);return model(s,1)})();
  const railPart=(()=>{const s=sheet();for(const [y,h,c] of [[.62,.16,0xb9bec8],[.46,.12,0x8f96a3]])s.box(at0,0,y,.5,.07,h,1.002,c);s.box(at0,0,.10,.02,.09,1.2,.035,0x79808e);return model(s,1)})();
  const rampModel=(()=>{const s=sheet(),n=9;for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,f=t=>pow(t,1.18),c=[0xc08a54,0xb27c49,0xcb9a62][i%3];s.quad([-1,f(a)+.012,a],[1,f(a)+.012,a],[1,f(b)+.004,b-.012],[-1,f(b)+.004,b-.012],c,unit([0,.4,-.3]));for(const x of [-1,1])s.quad([x,-.3,a],[x,-.3,b],[x,f(b),b],[x,f(a),a],0x8a5c3a,[sign(x),0,0])}
    s.quad([-1,-.3,1],[1,-.3,1],[1,1,1],[-1,1,1],0x7a5034,Z);return model(s,1)})();
  // Huoltoaseman katos, mittari ja iso valokyltti.
  const canopy=(()=>{const s=sheet();for(const e of [-5.2,5.2])s.box(at0,e,2.2,0,.42,4.9,.42,wall.white);s.box(at0,0,4.85,0,12.8,.75,6.6,wall.white);s.box(at0,0,4.85,0,12.9,.30,6.7,wall.red);s.box(at0,0,4.44,0,9.5,.06,2.4,wall.lit);
    s.box(at0,0,.10,0,3.4,.24,1.3,wall.stone);for(const x of [-.62,.62]){s.box(at0,x,.95,0,.72,1.55,.60,wall.red);s.box(at0,x,1.35,0,.56,.42,.64,wall.lit);s.box(at0,x,1.86,0,.80,.28,.66,wall.white);s.tube([x+.40,1.2,.1],[x+.52,.5,.16],.035,wall.dark,.035,5);s.tube([x+.52,.5,.16],[x+.42,1.05,.22],.035,wall.dark,.035,5)}
    s.box(at0,8.4,3.6,2.6,.34,8.2,.34,wall.metal);s.box(at0,8.4,7.6,2.6,.36,2.6,3.0,wall.red);s.box(at0,8.4,7.6,2.6,.42,1.5,1.9,wall.lit);
    // Pisara kyltissä.
    for(const x of [8.19,8.61]){s.tube([x,7.35,2.6],[x+.02*sign(x-8.4),7.35,2.6],.42,wall.dark,.42,10);s.tri([x+.02*sign(x-8.4),7.5,2.22],[x+.02*sign(x-8.4),7.5,2.98],[x+.02*sign(x-8.4),8.25,2.6],wall.dark,[sign(x-8.4),0,0])}
    return model(s,1)})();
  // Kaarisilta: teräksiset kaaret näkyvät kauas laaksoon.
  const bridgeModel=(()=>{
    const s=sheet(),L=Maa.bridge.half+2.6,w=Maa.bridge.w,c=0x9c4a3c,arch=z=>8.4*(1-(z/L)**2)-.4;
    s.box(at0,0,-.62,0,w*2+1.4,1.1,L*2,0x8d8790);s.box(at0,0,-.02,0,w*2+1.0,.06,L*2,0x6d6672);
    for(const x of [-w-.35,w+.35]){
      for(let i=0;i<14;i++){const a=-L+i*L/7,b=a+L/7;s.box(basis(mix([x,arch(a),a],[x,arch(b),b],.5),X,unit(cross(unit([0,arch(b)-arch(a),b-a]),X)),unit([0,arch(b)-arch(a),b-a])),0,0,0,.42,.62,hypot(arch(b)-arch(a),b-a)+.12,c);if(i)s.box(at0,x,(arch(a)-.3)/2,a,.16,arch(a)+.4,.16,c)}
      s.box(at0,x*.985,.98,0,.10,.12,L*2,0xd8cfc0);s.box(at0,x*.985,.55,0,.08,.08,L*2,0xd8cfc0);for(let z=-L+1;z<L;z+=2.4)s.box(at0,x*.985,.45,z,.10,1.0,.10,0xd8cfc0);
    }
    for(const z of [-6,6])s.box(at0,0,arch(z)-.1,z,w*2+.7,.3,.3,c);
    for(const z of [-L+3.4,L-3.4])s.box(at0,0,-6,z,w*2+.4,10.8,2.4,0x7e7884);
    return model(s,1);
  })();
  const tunnelModel=(()=>{
    const s=sheet(),c=0x8b8492,n=12,R=4.95;
    for(const e of [-1,1])s.box(at0,e*8.75,3,-.2,7.6,10.5,5.6,c);s.box(at0,0,9.0,-.2,9.94,4.2,5.6,c);s.box(at0,0,11.2,.2,26,.6,6.4,0x746d7c);
    for(let i=0;i<n;i++){const a=i*PI/n,b=(i+1)*PI/n,p=(t,r,z)=>[cos(t)*r,2.2+sin(t)*r,z];s.quad(p(a,R+.75,2.75),p(b,R+.75,2.75),p(b,R-.10,2.75),p(a,R-.10,2.75),i&1?0xa79f9f:0x968e94,Z);s.quad(p(a,R-.1,2.75),p(b,R-.1,2.75),p(b,R-.1,-3),p(a,R-.1,-3),0x4a4356,[-cos((a+b)/2),-sin((a+b)/2),0])}
    s.quad([-6,-3,-2.6],[6,-3,-2.6],[6,8,-2.6],[-6,8,-2.6],0x1c1826,Z);
    for(const [x,y,z,r] of [[-3,.3,-1.4,1.5],[-1,.5,-1.9,1.9],[1.6,.4,-1.5,1.7],[3.4,.2,-1.0,1.2],[.2,1.8,-2.2,1.6]])s.box(turn(basis([x,y,z]),x,.4,y),0,0,0,r,r,r,0x5e5868);
    return model(s,1);
  })();
  // Solan vartio: portti, puomi pystyssä, koppi ja korkea masto. Turvallinen paikka hehkuu vihreänä.
  const passModel=(()=>{
    const s=sheet();
    for(const x of [-5.4,5.4]){s.box(at0,x,3,0,.8,8,.8,0x8a8390);s.box(at0,x,7.1,0,1.0,.4,1.0,wall.stone2);s.box(at0,x,5.6,.42,.34,.9,.06,0x7fe7c8)}
    s.box(at0,0,6.5,0,11,.75,.5,0x3f5a5c);for(let i=0;i<7;i++)s.box(at0,-4.2+i*1.4,6.5,-.29,.62,.34,.06,0x7fe7c8);
    s.box(turn(basis([4.6,1.1,-.6]),0,0,1.25),2.6,0,0,5.6,.16,.12,wall.white);for(let i=0;i<4;i++)s.box(turn(basis([4.6,1.1,-.6]),0,0,1.25),.9+i*1.35,0,0,.62,.17,.13,wall.red);
    s.box(at0,8.8,1.4,1.5,3.2,3.6,3.0,wall.wood);s.box(at0,8.8,3.35,1.5,3.9,.3,3.7,wall.roof);s.box(at0,8.8,1.8,-.03,1.6,1.0,.08,wall.lit);s.box(at0,7.17,1.8,1.5,.08,1.0,1.6,wall.lit);
    const X=-12,Zz=4,H=44;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){s.tube([X+a*1.5,-3,Zz+b*1.5],[X+a*.3,H,Zz+b*.3],.13,wall.red,.09,5);for(let y=0;y<H-4;y+=4){const k=q=>1.5-1.2*(q+3)/(H+3);s.tube([X+a*k(y),y,Zz+b*k(y)],[X-b*k(y+4),y+4,Zz+a*k(y+4)],.05,y%8?wall.white:wall.red,.05,4)}}
    s.box(at0,X,H+.4,Zz,.9,.9,.9,0xff5a3c);s.box(at0,X,H*.5,Zz,.5,.5,.5,0xff5a3c);
    return model(s,1);
  })();
  const jetty=(()=>{const s=sheet();for(let i=0;i<16;i++)s.box(at0,0,.42,.4+i*.72,1.9,.10,.62,[0xb08a62,0xa07a55,0xbd976c][i%3]);for(let i=0;i<4;i++)for(const x of [-.95,.95])s.tube([x,-2.4,.6+i*3.4],[x,.95,.6+i*3.4],.10,0x7a5c46,.10,6);
    const b=turn(basis([2.3,.05,8]),.2);s.box(b,0,.12,0,1.0,.16,3.0,0x8d4a34);for(const e of [-1,1])s.box(turn(shift(b,e*.62,.32,0),0,0,-e*.35),0,0,0,.09,.52,3.3,0xc05a3c);s.box(b,0,.34,-.5,1.2,.07,.32,0xd8b98a);s.box(b,0,.34,.8,1.0,.07,.32,0xd8b98a);s.box(b,0,.32,1.68,.8,.5,.1,0xc05a3c);s.box(b,0,.32,-1.66,1.2,.5,.1,0xc05a3c);return model(s,1)})();
  // Pöly ja savu ovat kiinteitä palloja kuten Kuuran lumi.
  const ball=(()=>{
    const g=(1+sqrt(5))/2,v=[[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(unit),s=sheet();
    const f=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],at=q=>s.v(q,q,A1,.86);
    for(let i=0;i<f.length;i+=3){const [a,b,c]=[f[i],f[i+1],f[i+2]].map(k=>v[k]),d=unit(add(a,b)),e=unit(add(b,c)),h=unit(add(c,a)),k=[a,b,c,d,e,h].map(at);s.i.push(k[0],k[3],k[5],k[3],k[1],k[4],k[5],k[4],k[2],k[3],k[4],k[5])}
    return model(s);
  })();
  // Pisara: pyöreä pää ja kapeneva häntä, 24 kolmiota.
  const bead=(()=>{const s=sheet();s.tube([0,.95,0],[0,.35,0],.25,A1,.95,6);s.tube([0,.35,0],[0,-1.3,0],.95,A1,.04,6);return model(s)})();
  const crow=(()=>{const s=sculpt([el(0,0,0,.08,.085,.17,0x2b2731),el(0,.06,.16,.05,.05,.06,0x2b2731,.03),cap(0,.05,.2,0,.04,.27,.016,.004,0x4a4450),cap(0,0,-.14,0,.01,-.30,.03,.055,0x2b2731,.02)],.05);return model(s)})();
  const wing=(()=>{const s=sheet();s.quad([0,0,-.10],[.34,.02,-.12],[.31,.02,.06],[0,0,.11],0x2b2731,Y);s.tri([.34,.02,-.12],[.62,0,-.14],[.31,.02,.06],0x3a3542,Y);return model(s)})();
  const clods=model((()=>{const s=sheet();s.box(at0,0,0,0,1,1,1,0x8a6a4c);return s})());

