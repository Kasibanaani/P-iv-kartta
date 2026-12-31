  /* ---- Pöly, savu, tuli ja kipinät ---- */
  const dust=17,smoke=18,pale=19,soot=20,hot=21,yolk=22,white=23,drop=24;
  let motes=[],moteLimit=320,detail=1,clock=0;
  // o paikka, v nopeus, r suurin koko, l kesto, c väri, w paino, d ilmanvastus, e venytys liikkeen suuntaan, m malli.
  function mote(o,v,r,l,c=dust,w=2,d=1.8,e=1,m=ball){if(motes.length<moteLimit)motes.push({o,v,r,l,t:0,c,w,d,e,m})}
  function moveMotes(dt,eye){
    let n=0;
    for(const m of motes){
      if((m.t+=dt)>=m.l)continue;
      motes[n++]=m;
      const k=exp(-m.d*dt),{o,v}=m,f=m.t/m.l;v[1]-=m.w*dt;
      for(let i=0;i<3;i++){v[i]*=k;o[i]+=v[i]*dt}
      if(m.low!==undefined&&v[1]<0&&o[1]<m.low+.04){if(m.r>.030||random()<.42){const k=m.r*rand(2.2,3.8);splat(o[0],o[2],m.low+.5,k,v);if(m.r>.034){const l=hypot(v[0],v[2])||1;for(let i=0;i<2;i++){const e=k*rand(1.8,4.2);splat(o[0]+v[0]/l*e+rand(-.05,.05),o[2]+v[2]/l*e+rand(-.05,.05),m.low+.5,k*rand(.16,.34),v)}}}n--;continue}
      const away=hypot(o[0]-eye[0],o[1]-eye[1],o[2]-eye[2]),r=m.r*(m.low!==undefined?1-.4*f:smooth(f/.22+.25)*(1-smooth((f-.34)/.66)))*smooth((away-3.0)/3.0);
      if(r<.006)continue;
      if(m.e===1)put(m.m,basis(o),r,r,r,0,m.c,.85);
      else{const a=unit(v),x=unit(cross(a,abs(a[1])>.95?X:Y)),e=m.low!==undefined?.62+(m.e-.62)*smooth(m.t/.16):1+(m.e-1)*(1-f);put(m.m,basis(o,x,a,cross(x,a)),r/sqrt(e),r*e,r/sqrt(e),0,m.c,.85)}
    }
    motes.length=n;
  }
  const around3=(o,k)=>[o[0]+rand(-k,k),o[1]+rand(-k*.5,k),o[2]+rand(-k,k)];
  function puff(o,power,vel,c=dust,wide=1){
    const n=Math.round(5+22*power);
    for(let i=0;i<n;i++){
      const a=random()*TAU,s=rand(.4,1)*(1.4+4.6*power)*wide,big=rand(.08,.20)*(1+1.3*power);
      mote(around3(o,.25),[vel[0]*rand(.2,.6)+cos(a)*s,rand(.5,1.4+3*power),vel[2]*rand(.2,.6)+sin(a)*s],big,rand(.45,.95)*(1+.5*power),c,1.2,2.4,1.2);
    }
  }
  /* ---- Veri: pisarat, läiskät maassa ja irtoavat kappaleet ---- */
  const red=25,wine=26,splatLimit=260,splatSides=10,splatArray=new Float32Array(splatLimit*splatSides*18),splatVao=gl.createVertexArray(),splatBuffer=gl.createBuffer();
  gl.bindVertexArray(splatVao);gl.bindBuffer(gl.ARRAY_BUFFER,splatBuffer);gl.bufferData(gl.ARRAY_BUFFER,splatArray.byteLength,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);gl.bindVertexArray(null);
  let splats=0,splatAt=0,splatDirty=false,pieces=[],pools=[];
  // Rosoreunainen läiskä. way venyttää sen lentosuuntaan. Vanhin väistyy, kun raja täyttyy.
  function splat(x,z,y0,r,way=null){
    const l=way?hypot(way[0],way[2])||1:1,u=way?way[0]/l:1,v=way?way[2]/l:0,e=way?1+min(1.9,l*.30):1,rim=[],base=floorAt(x,z,y0+.6);
    if(water(x,z)>base)return;
    for(let i=0;i<splatSides;i++){const a=i*TAU/splatSides,q=r*(i%3?rand(.72,1.0):rand(.80,1.42)),c=cos(a)*q*e,s=sin(a)*q/sqrt(e),X=x+c*u-s*v,Z=z+c*v+s*u,y=floorAt(X,Z,y0+.6);rim.push([X,abs(y-base)<.5?y+.035:base+.035,Z])}
    let n=splatAt*splatSides*18;const put3=(p,w)=>{splatArray[n++]=p[0]-ox;splatArray[n++]=p[1];splatArray[n++]=p[2]-oz;splatArray[n++]=w;splatArray[n++]=.93;splatArray[n++]=2},mid=[x,base+.035,z];
    for(let i=0;i<splatSides;i++){put3(mid,0);put3(rim[i],1);put3(rim[(i+1)%splatSides],1)}
    splatAt=(splatAt+1)%splatLimit;splats=min(splatLimit,splats+1);splatDirty=true;
  }
  function drip(o,v,r,l,low){if(motes.length<moteLimit+170)motes.push({o,v,r,l,t:0,c:random()<.7?red:wine,w:13,d:.35,e:1.7,m:bead,low})}
  function bleed(o,way,n,power,low){for(let i=0;i<n;i++){const s=rand(1,6.5)*power;drip(around3(o,.15),[way[0]*s+rand(-1.5,1.5)*power,rand(.4,4.4)*power,way[2]*s+rand(-1.5,1.5)*power],(random()<.22?rand(.06,.095):rand(.022,.05))*(.8+.35*power),rand(.7,1.3),low)}}
  function piece(e){
    const {q}=e,J=q.A?.joints,part=e.part.slice(0,3)==='hea'?'head':e.part.slice(0,3),i=+e.part.slice(3)||0,at=e.at?e.at:J?(part==='head'?J[0]:part==='arm'?J[6+i]:J[10+i]):[q.x,q.y+(part==='leg'?.4:part==='arm'?1.1:1.5)*q.k,q.z];
    if(pieces.length>=34)pieces.shift();
    const a=rand(0,TAU),ax=unit([rand(-1,1),rand(-.4,.4),rand(-1,1)]);
    pieces.push({k:part,puolikas:e.ylos===false,q:{k:q.k,kind:q.kind,run:q.run},b:turn(basis(at.slice()),a,rand(-.5,.5),0),v:e.v.slice(),ax,w:rand(7,15),t:0,rest:false,low:q.y,drip:0});
  }
  /* ---- Veriroiske terän radalla. Neste lähtee osumasta, kulkee terän rataa ohuena kalvona, repeilee säikeiksi ja irtoaa kärjestä erikokoisina pisaroina.
     Pisarat putoavat kaaren alle ja jättävät maahan kaaren suuntaan venyneen jonon. ---- */
  const vanaMax=9*46,vanaArray=new Float32Array(vanaMax*48),vanaVao=gl.createVertexArray(),vanaBuffer=gl.createBuffer();
  gl.bindVertexArray(vanaVao);gl.bindBuffer(gl.ARRAY_BUFFER,vanaBuffer);gl.bufferData(gl.ARRAY_BUFFER,vanaArray.byteLength,gl.DYNAMIC_DRAW);
  for(let k=0;k<2;k++){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,4,gl.FLOAT,false,32,k*16)}gl.bindVertexArray(null);
  let vanat=[],vanaN=0;
  // Paljon pieniä, muutama iso.
  const pisara=(k=1)=>k*(.014+.060*random()**2.8);
  function verivanat(g,dt){
    vanaN=0;const p=g.boy;
    for(const v of vanat){
      if(v.s===p.strike&&v.t<v.off){
        const end=min(v.s.t,v.off);
        while(v.t<end-1e-4){
          v.t=min(end,v.t+.005);const l=Karku.viivat(p,v.t)[v.osa],m=Karku.viivat(p,v.t+.004)[v.osa],at=(l,k)=>[0,1,2].map(i=>l.o[i]+l.d[i]*l.long*k),e=(v.t-v.t0)/(v.off-v.t0+.02),k=smooth(e/.22+.10)*(1-smooth((e-.30)/.70));
          const tip=at(l,1.04),vel=mul(sub(at(m,1.04),tip),1/.004),last=v.pts.at(-1);v.s0+=last?hypot(...sub(tip,last.b0)):0;
          v.pts.push({a:at(l,lerp(.97,max(.30,v.osuma-.10),k)),b:tip,b0:tip.slice(),v:vel.map((n,i)=>n*.075+.22*sin(v.s0*(5+i*2.3)+v.siemen+i*2)+(i===1?.30:0)),age:-.02*random(),w:.62+.55*k,s:v.s0});
          // Kärjestä irtoavat pisarat jatkavat tangentin suuntaan eri vauhdeilla: osa roikkuu jäljessä, osa sinkoaa edelle.
          for(let n=random()<.5+.5*k?1+(random()<.8*k):0;n>0;n--){const q=rand(.08,.46)**1.1,o=at(l,lerp(1.05,.45,random()**2));drip(o,vel.map(n=>n*q+rand(-.7,.7)),pisara(),rand(.6,1.2),v.low)}
        }
      }
      let last=null;
      for(const q of v.pts){
        q.age+=dt;const h=exp(-2.0*dt);q.v[1]-=8*dt;for(let i=0;i<3;i++){q.v[i]*=h;q.a[i]+=q.v[i]*dt*1.12;q.b[i]+=q.v[i]*dt*.94}
        const f=max(0,q.age/.46);
        if(f>=1){last=null;q.pois=true;continue}
        // Repeävä kalvo muuttuu oikeiksi pisaroiksi samassa kohdassa.
        if(f>.30&&!q.irti&&random()<dt*7){q.irti=random()<.4;const u=random();drip(mix(q.a,q.b,u),q.v.map(n=>n*rand(.8,1.3)+rand(-.3,.3)),pisara(.9),1,v.low)}
        const e=.16*smooth(f),A=mix(q.a,q.b,e),B=mix(q.b,q.a,e*.4),k=q.w*(1-smooth((f-.55)/.45)*.55),row=[k,q.s,f];
        if(last&&vanaN+48<=vanaArray.length)for(const [c,x,o] of [[last.A,-1,last.row],[last.B,1,last.row],[B,1,row],[last.A,-1,last.row],[B,1,row],[A,-1,row]]){vanaArray[vanaN++]=c[0]-ox;vanaArray[vanaN++]=c[1];vanaArray[vanaN++]=c[2]-oz;vanaArray[vanaN++]=x;vanaArray[vanaN++]=o[1];vanaArray[vanaN++]=o[2];vanaArray[vanaN++]=o[0];vanaArray[vanaN++]=v.siemen}
        last={A,B,row};
      }
    }
    vanat=vanat.filter(v=>v.pts.length?v.pts.some(q=>!q.pois):v.s===p.strike&&v.t<v.off);
  }
  // Leikkaushaava jää kehoon siihen kohtaan ja kulmaan, josta terä kulki.
  function haava(q,e){
    const C=q.A?.f?.C||turn(basis([q.x,q.y+.73*q.k,q.z]),q.yaw,.4);
    const n=[C.x,C.y,C.z].map(a=>dot(e.n,a)),at=local(C,[e.x,e.y,e.z]).map(v=>v/q.k),m=[C.x,C.y,C.z].map(a=>dot(e.m,a));
    (q.haavat||(q.haavat=[])).push({n,at,m});if(q.haavat.length>4)q.haavat.shift();
  }
  function movePieces(dt,eye){
    let n=0;
    for(const s of pieces){
      s.t+=dt;const o=s.b.o,far=hypot(o[0]-eye[0],o[2]-eye[2]);if(s.t>45||far>130)continue;pieces[n++]=s;
      if(!s.rest){
        s.v[1]-=14*dt;for(let i=0;i<3;i++)o[i]+=s.v[i]*dt;
        s.b=spinBasis(s.b,o,s.ax,s.w*dt);
        if(s.t<1.1&&(s.drip-=dt)<0){s.drip=.028;drip(o.slice(),[s.v[0]*.35+rand(-.5,.5),s.v[1]*.3,s.v[2]*.35+rand(-.5,.5)],rand(.022,.045),.9,s.low)}
        const y=floorAt(o[0],o[2],o[1]+.6)+(s.k==='head'?.13:.07)*s.q.k;
        if(o[1]<y){
          o[1]=y;if(s.v[1]<-1.6)splat(o[0],o[2],o[1],rand(.18,.34),s.v);
          s.v[1]=s.v[1]<-2?-s.v[1]*.34:0;s.v[0]*=.58;s.v[2]*=.58;s.w*=.45;
          // Raaja kellahtaa kyljelleen.
          if(s.k!=='head'){const d=unit([s.b.y[0],s.b.y[1]*.25,s.b.y[2]]),x=unit(cross(d,s.b.z));s.b=basis(o,x,d,cross(x,d))}
          if(hypot(...s.v)<.6)s.rest=true;
        }
      }
      if(sees(shot,o[0],o[1],o[2],.6))drawPiece(s.t>43?{...s,b:shift(s.b,0,0,0)}:s,far<11?0:far<22?1:2);
    }
    pieces.length=n;
    for(const p of pools){p.t+=dt;if(p.t>p.n*.22){const f=.45+.18*p.n++;splat(p.x+rand(-.08,.08),p.z+rand(-.08,.08),p.y,p.r*f)}}
    pools=pools.filter(p=>p.n<4);
  }

  let kick=0,jolt=0,punch=0,shove=[0,0],blink=0,owed=0,owedSkid=0,puffAt=0;
  const shakeUp=k=>{if(k>kick){kick=k;jolt=0}};
  function events(list,g){
    const b=g.bike,u=sin(b.yaw),v=cos(b.yaw),vel=[u*b.v,0,v*b.v];
    for(const e of list){
      if(e.k==='liidin'){shakeUp(.35);puff([e.x-u*.9,e.y+.3,e.z-v*.9],.55,[-u*7,0,-v*7],pale,1.3);for(let i=0;i<12;i++)mote(pt(bikeAt.B,0,.97,-1),[-u*rand(5,16)+rand(-2,2),rand(-1,2),-v*rand(5,16)+rand(-2,2)],rand(.03,.07),rand(.2,.5),i%3?hot:yolk,2,.8,2.2,ember)}
      else if(e.k==='kaatui'){shakeUp(.5+.8*e.power);puff([e.x,e.y+.2,e.z],.4+.6*e.power,[u*22*e.power,0,v*22*e.power]);for(let i=0;i<14;i++)mote([e.x,e.y+.5,e.z],[u*18*e.power*rand(.2,1)+rand(-4,4),rand(1,6),v*18*e.power*rand(.2,1)+rand(-4,4)],rand(.03,.07),rand(.3,.8),i%2?yolk:hot,9,.6,2.2,ember)}
      else if(e.k==='alastulo'){const s=surface(e.x,e.z);puff([e.x,e.y+.05,e.z],.15+.7*e.power,vel,s.tar>.6?pale:dust,1.2);shakeUp(.75*e.power)}
      else if(e.k==='kolahti'){shakeUp(.55*e.power);for(let i=0;i<4+16*e.power;i++)mote([e.x,e.y+.1,e.z],[vel[0]*.3+rand(-4,4),rand(.5,4.5),vel[2]*.3+rand(-4,4)],rand(.02,.055),rand(.2,.6),i%3?yolk:white,9,.7,2.6,ember)}
      else if(e.k==='mailaosuma'){
        if(e.laji==='tera'){
          const s=g.boy.strike,o=[e.x,e.y,e.z],l=s&&s.w.laji==='tera'?Karku.viivat(g.boy,s.t)[e.osa]:null;
          shakeUp(e.kill?.62:.36);punch=e.kill?.7:.4;shove=[e.dx*.06,e.dz*.06];
          if(!e.kill)haava(e.q,e);
          if(l&&vanat.length<9)vanat.push({s,osa:e.osa,t:max(l.on,s.t-.012),t0:s.t-.012,off:l.off+.05,osuma:clamp(e.part,.25,.9),low:e.q.y,pts:[],s0:0,siemen:random()*9});
          // Osumakohdan roiske: tiheä viuhka terän suuntaan leikkaustasossa, muutama iso pisara ja hieno sumu.
          const d=cross(e.n,e.m);
          for(let i=0;i<(e.kill?44:22);i++){const u=random(),k=lerp(1.0,8.5,u*u),w=rand(-1,1)*(1.2+.16*k);drip(around3(o,.07),e.m.map((n,j)=>n*k+d[j]*w+e.n[j]*rand(-.45,.45)+(j===1?rand(.1,1.9):0)),pisara(i<4?1.35:1),rand(.6,1.3),e.q.y)}
          for(let i=0;i<(e.kill?9:4);i++)mote(around3(o,.06),e.m.map((n,j)=>n*rand(.5,3.4)+d[j]*rand(-1,1)+(j===1?rand(0,.8):0)),rand(.03,.07),rand(.14,.30),random()<.5?red:wine,2,5,1.5);
          continue;
        }
        if(e.laji){
          // Nyrkki ja jalka: iskun pöllähdys ja vähän verta, ei irtopaloja.
          const o=[e.x,e.y,e.z],k=e.laji==='potku'?1:.7;shakeUp(e.kill?.62*k:e.good?.45*k:.2);punch=(e.kill?.8:.5)*k;shove=[e.dx*.10*k,e.dz*.10*k];
          bleed(o,[e.dx,0,e.dz],e.kill?9:e.good?5:2,.7,e.q.y);for(let i=0;i<8;i++)mote(o.slice(),[e.dx*rand(1,5)*k+rand(-2.4,2.4),rand(-.5,3),e.dz*rand(1,5)*k+rand(-2.4,2.4)],rand(.03,.075),rand(.18,.38),i%2?dust:pale,3,3,1.4);
          continue;
        }
        const ride=e.why==='pyora',way=[e.dx,0,e.dz],o=[e.x,e.y,e.z],low=e.q.y,hard=ride?sat(e.speed/28):0;
        shakeUp(ride?.45+.35*hard:e.kill?.95:e.good?.72:.26);if(!ride){punch=e.kill?1:e.good?.8:.2;const k=e.good?.16:.05;shove=[e.dx*k,e.dz*k]}
        bleed(o,way,ride?12+18*hard:e.kill?34:e.good?20:6,ride?.8+.7*hard:e.good?1.15:.6,low);
        if(e.good||e.kill)for(let i=0;i<(e.kill?3:2);i++){const d=rand(.5,1.9);splat(e.q.x+e.dx*d+rand(-.3,.3),e.q.z+e.dz*d+rand(-.3,.3),low+.5,rand(.22,.46),[e.dx*3,0,e.dz*3])}
        for(let i=0;i<5;i++)mote(o.slice(),[e.dx*rand(1,6)+rand(-2,2),rand(.5,3.5),e.dz*rand(1,6)+rand(-2,2)],rand(.03,.07),rand(.25,.5),i%2?dust:soot,8,1,1.6);
      }else if(e.k==='irtosi')piece(e);
      else if(e.k==='osuma'){shakeUp(1);shove=[e.dx*.26,e.dz*.26];bleed([g.boy.x,g.boy.y+1.25,g.boy.z],[e.dx,0,e.dz],7,.6,g.boy.y)}
      else if(e.k==='paalu')puff([e.x,e.y+.3,e.z],.05,vel,pale,.5);
    }
  }
  function emit(g,dt){
    const b=g.bike,u=sin(b.yaw),v=cos(b.yaw),fast=abs(b.v),at=bikeAt.R,rear=[at.o[0]+at.z[0]*axleB,b.y+.08,at.o[2]+at.z[2]*axleB],vel=[u*b.v+v*b.slide,b.vy||0,v*b.v-u*b.slide],p=g.boy;
    if(b.down&&b.down.still<.3){const s=hypot(...b.down.v);owed+=dt*min(60,s*4);while(owed>1){owed--;mote(around3([b.x,b.y+.1,b.z],.4),[b.down.v[0]*rand(.1,.6)+rand(-1,1),rand(.4,2),b.down.v[2]*rand(.1,.6)+rand(-1,1)],rand(.12,.36),rand(.5,1.1),random()<.2?soot:dust,1,2)}}
    if(b.wing){
      // Rakettimoottorin liekki, kipinät ja ohut vana.
      const B=bikeAt.B,o=pt(B,0,.984,-.95),f=.55+.75*b.gas+.10*sin(clock*61)+.08*sin(clock*97),d=(r,l,c)=>put(flame,basis(o,B.x,mul(B.z,-1),B.y),r,l*f,r,0,c,1);
      d(.098,.50,hot);d(.068,.36,yolk);d(.040,.21,white);
      const W=b.wing.way,back=(k,s)=>W.map((n,i)=>n*b.v*k+rand(-s,s));
      owed+=dt*(12+26*b.gas);while(owed>1){owed--;if(random()<.6)mote(pt(B,rand(-.04,.04),.984+rand(-.03,.03),-1.25),back(.80,.7),rand(.018,.038),rand(.18,.45),random()<.5?hot:yolk,1,.6,2.4,ember);else mote(pt(B,rand(-.05,.05),.984,-1.7),back(.70,.35),rand(.05,.12),rand(.35,.7),pale,-.3,1.4)}
      return;
    }
    if(p.on&&!b.air&&fast>1.5){
      const tar=b.tar??1,loose=1-tar,n=sat(fast/24);
      if(b.wet>.4){owed+=dt*90*n;while(owed>1){owed--;const s=random()<.5?-1:1;mote([rear[0]+v*s*.2,rear[1]+.2,rear[2]-u*s*.2],[vel[0]*.5+v*s*rand(1,4),rand(1.5,4.6),vel[2]*.5-u*s*rand(1,4)],rand(.05,.16),rand(.3,.7),drop,9,.8,1.6)}}
      else{
        // Hiekalla jää pitkä pölypilvi, kaarteessa pöly lentää ulkoreunalle.
        owed+=dt*loose*(8+72*n+60*sat(abs(b.slide)/4+abs(b.drift)*2)+30*b.gas+55*b.spin)*(b.grip<.6?.8:1);
        while(owed>1){
          owed--;const s=clamp(-b.slide*.4-b.drift*9-b.steer*1.4*n,-4.5,4.5),big=random()<.6,side=random()<.5?-1:1;
          mote([rear[0]+rand(-.15,.15),rear[1]+(big?.10:0),rear[2]+rand(-.15,.15)],[vel[0]*(big?.10:.42)+v*(s+side*rand(.6,2.6)),rand(.3,big?1.1:3.6),vel[2]*(big?.10:.42)-u*(s+side*rand(.6,2.6))],big?rand(.14,.36)*(.6+.7*n):rand(.025,.06),big?rand(.7,1.5):rand(.3,.6),big?dust:soot,big?-.15:9,big?1.9:.8,big?1:1.5);
        }
        owedSkid+=dt*tar*sat(b.skid-.25)*85*max(n,.6*b.spin);
        while(owedSkid>1){owedSkid--;mote(around3(rear,.12),[vel[0]*.25+rand(-1,1),rand(.3,1.2),vel[2]*.25+rand(-1,1)],rand(.09,.24),rand(.45,1.0),pale,-.3,2)}
      }
    }
    if(p.on&&(puffAt-=dt*(1+4*b.gas))<0){puffAt=.34;mote([b.x-u*.68+v*.29,b.y+.66,b.z-v*.68-u*.29],[vel[0]*.7-u*1.4,.5,vel[2]*.7-v*1.4],rand(.05,.09)*(1+b.gas),.42,smoke,-.6,1.4)}
    if(!p.on&&!p.fall&&p.v>3.6&&random()<dt*9){const s=surface(p.x,p.z);if(s.tar<.5)mote([p.x,p.y+.05,p.z],[-p.vx*.1,.7,-p.vz*.1],.11,.45,dust,.4,2)}
  }
  function flames(eye){
    for(const [i,f] of Maa.fires.entries()){
      const d=hypot(f.x-eye[0],f.z-eye[2]);if(d>240)continue;
      const t=clock*7+i*3,b=basis([f.x,f.y+.86,f.z]);
      const lick=(r,h,c,q)=>put(flame,turn(b,q,.10*sin(t*.9+q),.10*sin(t*1.1+q*2)),r*(1+.08*sin(t*1.7+q)),h*(1+.16*sin(t*1.3+q*3)),r*(1+.08*sin(t*2.1+q)),0,c,1);
      lick(.36,.62,hot,0);lick(.24,.44,yolk,1.4);lick(.13,.28,white,2.6);
      if(d<90&&random()<.10*detail)mote([f.x+rand(-.2,.2),f.y+1.5,f.z+rand(-.2,.2)],[rand(-.3,.5),rand(1.2,2.6),rand(-.3,.3)],rand(.02,.045),rand(.7,1.6),random()<.5?hot:yolk,-.6,.5,1.8,ember);
      if(d<120&&random()<.06)mote([f.x,f.y+2.1,f.z],[rand(.1,.5),rand(1.0,1.6),rand(-.1,.2)],rand(.25,.5),rand(1.8,3),soot,-.35,.4);
    }
    // Kylän takaa nousee savupatsas, joka näkyy koko laaksoon.
    for(const [x,z,y,s] of plumes)for(let i=0;i<15;i++){
      const f=(i/15+clock*.0135)%1,k=(i*2.4)%6.28,h=f*88;
      put(ball,turn(basis([x+h*.42+sin(k+f*5)*(1+5*f),y+h,z+h*.16+cos(k+f*4)*(1+4*f)]),k),(1.4+8.6*f)*s*smooth(f*9)*(1-smooth((f-.72)/.28)),undefined,undefined,0,soot,1);
    }
  }
  const plumes=[[150,-66,0,1],[-262,300,0,.8]].map(([x,z,,s])=>[x,z,height(x,z)+1,s]);

  /* ---- Renkaanjäljet ---- */
  const trailLimit=300,trailVao=gl.createVertexArray(),trailBuffer=gl.createBuffer(),trailArray=new Float32Array(trailLimit*6*6);
  gl.bindVertexArray(trailVao);gl.bindBuffer(gl.ARRAY_BUFFER,trailBuffer);gl.bufferData(gl.ARRAY_BUFFER,trailArray.byteLength,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);gl.bindVertexArray(null);
  let trail=[],trailCount=0;
  function mark(g){
    const b=g.bike,last=trail[trail.length-1],tar=b.tar??1,k=b.air||b.wing||b.down||!g.boy.on?0:tar>.5?sat(b.skid*1.5-.45)*.75:.34+.4*sat(b.skid);
    if(k<.05){if(last)last.cut=true;return}
    const R=bikeAt.R,x=R.o[0]+R.z[0]*axleB,z=R.o[2]+R.z[2]*axleB;
    if(last&&!last.cut&&hypot(x-last.x,z-last.z)<.45)return;
    const w=.075+.05*sat(b.skid),c=cos(b.yaw),s=sin(b.yaw),row=[-1,1].map(e=>{const X=x+c*e*w,Z=z-s*e*w;return [X,floorAt(X,Z,b.y+1)+.03,Z]});
    trail.push({x,z,row,k,t:tar>.5?0:1,cut:false});if(trail.length>trailLimit)trail.shift();
    let n=0;
    for(let i=1;i<trail.length;i++){
      const A=trail[i-1],B=trail[i];if(A.cut||hypot(A.x-B.x,A.z-B.z)>3)continue;
      const f=sat(i/40),[a,p]=A.row,[q,d]=B.row;
      for(const [v,e,o] of [[a,-1,A],[p,1,A],[d,1,B],[a,-1,A],[d,1,B],[q,-1,B]]){trailArray[n++]=v[0]-ox;trailArray[n++]=v[1];trailArray[n++]=v[2]-oz;trailArray[n++]=e;trailArray[n++]=o.k*f;trailArray[n++]=o.t}
    }
    trailCount=n/6;gl.bindBuffer(gl.ARRAY_BUFFER,trailBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,trailArray.subarray(0,n));
  }

