  /* ---- Pöly, savu, tuli ja kipinät ---- */
  const dust=8,smoke=9,pale=10,soot=11,hot=12,yolk=13,white=14,drop=15;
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
      const away=hypot(o[0]-eye[0],o[1]-eye[1],o[2]-eye[2]),r=m.r*smooth(f/.22+.25)*(1-smooth((f-.34)/.66))*smooth((away-3.0)/3.0);
      if(r<.006)continue;
      if(m.e===1)put(m.m,basis(o),r,r,r,0,m.c,.85);
      else{const a=unit(v),x=unit(cross(a,abs(a[1])>.95?X:Y)),e=1+(m.e-1)*(1-f);put(m.m,basis(o,x,a,cross(x,a)),r/sqrt(e),r*e,r/sqrt(e),0,m.c,.85)}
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
  let kick=0,jolt=0,punch=0,shove=[0,0],blink=0;
  const shakeUp=k=>{if(k>kick){kick=k;jolt=0}};
  // oma on pelaajan pyörä: vain se tärisyttää kuvaa.
  function events(list,g,oma=true){
    const b=g.bike,u=sin(b.yaw),v=cos(b.yaw),vel=[u*b.v,0,v*b.v],shake=k=>{if(oma)shakeUp(k)};
    if(!oma&&shot&&hypot(b.x-shot.eye[0],b.z-shot.eye[2])>90)return;
    for(const e of list){
      if(e.k==='liidin'){const B=tilat.get(g)?.at?.B;shake(.35);puff([e.x-u*.9,e.y+.3,e.z-v*.9],.55,[-u*7,0,-v*7],pale,1.3);if(B)for(let i=0;i<12;i++)mote(pt(B,0,.97,-1),[-u*rand(5,16)+rand(-2,2),rand(-1,2),-v*rand(5,16)+rand(-2,2)],rand(.03,.07),rand(.2,.5),i%3?hot:yolk,2,.8,2.2,ember)}
      else if(e.k==='kaatui'){shake(.5+.8*e.power);puff([e.x,e.y+.2,e.z],.4+.6*e.power,[u*22*e.power,0,v*22*e.power]);for(let i=0;i<14;i++)mote([e.x,e.y+.5,e.z],[u*18*e.power*rand(.2,1)+rand(-4,4),rand(1,6),v*18*e.power*rand(.2,1)+rand(-4,4)],rand(.03,.07),rand(.3,.8),i%2?yolk:hot,9,.6,2.2,ember)}
      else if(e.k==='alastulo'){const s=surface(e.x,e.z);puff([e.x,e.y+.05,e.z],.15+.7*e.power,vel,s.tar>.6?pale:dust,1.2);shake(.75*e.power)}
      else if(e.k==='kolahti'){shake(.55*e.power);for(let i=0;i<4+16*e.power;i++)mote([e.x,e.y+.1,e.z],[vel[0]*.3+rand(-4,4),rand(.5,4.5),vel[2]*.3+rand(-4,4)],rand(.02,.055),rand(.2,.6),i%3?yolk:white,9,.7,2.6,ember)}
      else if(e.k==='tonaisy'){shake(.15+.45*e.power);for(let i=0;i<3+9*e.power;i++)mote([e.x,e.y,e.z],[vel[0]*.7+rand(-2.5,2.5),rand(.3,3),vel[2]*.7+rand(-2.5,2.5)],rand(.02,.045),rand(.15,.4),i%3?yolk:white,9,.7,2.6,ember)}
      else if(e.k==='paalu')puff([e.x,e.y+.3,e.z],.05,vel,pale,.5);
    }
  }
  function emit(g,dt){
    const b=g.bike,K=kulkuneuvo(g),u=sin(b.yaw),v=cos(b.yaw),fast=abs(b.v),at=bikeAt.R,sivu=K.jaljet[random()*K.jaljet.length|0],rear=[at.o[0]+at.z[0]*K.taka+at.x[0]*sivu,b.y+.08,at.o[2]+at.z[2]*K.taka+at.x[2]*sivu],vel=[u*b.v+v*b.slide,b.vy||0,v*b.v-u*b.slide],p=g.boy;
    if(b.down&&b.down.still<.3){const s=hypot(...b.down.v);me.owed+=dt*min(60,s*4);while(me.owed>1){me.owed--;mote(around3([b.x,b.y+.1,b.z],.4),[b.down.v[0]*rand(.1,.6)+rand(-1,1),rand(.4,2),b.down.v[2]*rand(.1,.6)+rand(-1,1)],rand(.12,.36),rand(.5,1.1),random()<.2?soot:dust,1,2)}}
    if(b.wing){
      // Rakettimoottorin liekki, kipinät ja ohut vana.
      const B=bikeAt.B,o=pt(B,0,.984,-.95),f=.55+.75*b.gas+.10*sin(clock*61)+.08*sin(clock*97),d=(r,l,c)=>put(flame,basis(o,B.x,mul(B.z,-1),B.y),r,l*f,r,0,c,1);
      d(.098,.50,hot);d(.068,.36,yolk);d(.040,.21,white);
      const W=b.wing.way,back=(k,s)=>W.map((n,i)=>n*b.v*k+rand(-s,s));
      me.owed+=dt*(12+26*b.gas);while(me.owed>1){me.owed--;if(random()<.6)mote(pt(B,rand(-.04,.04),.984+rand(-.03,.03),-1.25),back(.80,.7),rand(.018,.038),rand(.18,.45),random()<.5?hot:yolk,1,.6,2.4,ember);else mote(pt(B,rand(-.05,.05),.984,-1.7),back(.70,.35),rand(.05,.12),rand(.35,.7),pale,-.3,1.4)}
      return;
    }
    if(p.on&&!b.air&&fast>1.5){
      const tar=b.tar??1,loose=1-tar,n=sat(fast/24);
      if(b.wet>.4){me.owed+=dt*90*n;while(me.owed>1){me.owed--;const s=random()<.5?-1:1;mote([rear[0]+v*s*.2,rear[1]+.2,rear[2]-u*s*.2],[vel[0]*.5+v*s*rand(1,4),rand(1.5,4.6),vel[2]*.5-u*s*rand(1,4)],rand(.05,.16),rand(.3,.7),drop,9,.8,1.6)}}
      else{
        // Hiekalla jää pitkä pölypilvi, kaarteessa pöly lentää ulkoreunalle.
        me.owed+=dt*loose*(LUONTO.polya??1)*(8+72*n+60*sat(abs(b.slide)/4+abs(b.drift)*2)+30*b.gas+55*b.spin)*(b.grip<.6?.8:1);
        while(me.owed>1){
          me.owed--;const s=clamp(-b.slide*.4-b.drift*9-b.steer*1.4*n,-4.5,4.5),big=random()<.6,side=random()<.5?-1:1;
          mote([rear[0]+rand(-.15,.15),rear[1]+(big?.10:0),rear[2]+rand(-.15,.15)],[vel[0]*(big?.10:.42)+v*(s+side*rand(.6,2.6)),rand(.3,big?1.1:3.6),vel[2]*(big?.10:.42)-u*(s+side*rand(.6,2.6))],big?rand(.14,.36)*(.6+.7*n):rand(.025,.06),big?rand(.7,1.5):rand(.3,.6),big?dust:soot,big?-.15:9,big?1.9:.8,big?1:1.5);
        }
        me.owedSkid+=dt*tar*sat(b.skid-.25)*85*max(n,.6*b.spin);
        while(me.owedSkid>1){me.owedSkid--;mote(around3(rear,.12),[vel[0]*.25+rand(-1,1),rand(.3,1.2),vel[2]*.25+rand(-1,1)],rand(.09,.24),rand(.45,1.0),pale,-.3,2)}
      }
    }
    if(K.pako&&p.on&&(me.puffAt-=dt*(1+4*b.gas))<0){const [px,py,pz]=K.pako;me.puffAt=.34;mote([b.x+u*pz+v*px,b.y+py,b.z+v*pz-u*px],[vel[0]*.7-u*1.4,.5,vel[2]*.7-v*1.4],rand(.05,.09)*(1+b.gas),.42,smoke,-.6,1.4)}
    if(!p.on&&!p.fall&&p.v>3.6&&random()<dt*9){const s=surface(p.x,p.z);if(s.tar<.5)mote([p.x,p.y+.05,p.z],[-p.vx*.1,.7,-p.vz*.1],.11,.45,dust,.4,2)}
  }
  /* ---- Renkaanjäljet ---- */
  const trailLimit=300,trailVao=gl.createVertexArray(),trailBuffer=gl.createBuffer(),trailArray=new Float32Array(trailLimit*6*6*2);
  gl.bindVertexArray(trailVao);gl.bindBuffer(gl.ARRAY_BUFFER,trailBuffer);gl.bufferData(gl.ARRAY_BUFFER,trailArray.byteLength,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);gl.bindVertexArray(null);
  let trail=[],trailCount=0;
  function mark(g){
    const b=g.bike,last=trail[trail.length-1],tar=b.tar??1,k=b.air||b.wing||b.down||!g.boy.on?0:tar>.5?sat(b.skid*1.5-.45)*.75:.34+.4*sat(b.skid);
    if(k<.05){if(last)last.cut=true;return}
    const K=kulkuneuvo(g),R=bikeAt.R,x=R.o[0]+R.z[0]*K.taka,z=R.o[2]+R.z[2]*K.taka;
    if(last&&!last.cut&&hypot(x-last.x,z-last.z)<.45)return;
    // Yksi jälki pyörälle, kaksi kartingille.
    const w=K.jalki*(1+.66*sat(b.skid)),c=cos(b.yaw),s=sin(b.yaw),rows=K.jaljet.map(o=>[-1,1].map(e=>{const X=x+c*(o+e*w),Z=z-s*(o+e*w);return [X,floorAt(X,Z,b.y+1)+.03,Z]}));
    trail.push({x,z,rows,k,t:tar>.5?0:1,cut:false});if(trail.length>trailLimit)trail.shift();
    let n=0;
    for(let i=1;i<trail.length;i++){
      const A=trail[i-1],B=trail[i];if(A.cut||hypot(A.x-B.x,A.z-B.z)>3)continue;
      const f=sat(i/40);
      for(let j=0;j<A.rows.length;j++){const [a,p]=A.rows[j],[q,d]=B.rows[j];
      for(const [v,e,o] of [[a,-1,A],[p,1,A],[d,1,B],[a,-1,A],[d,1,B],[q,-1,B]]){trailArray[n++]=v[0];trailArray[n++]=v[1];trailArray[n++]=v[2];trailArray[n++]=e;trailArray[n++]=o.k*f;trailArray[n++]=o.t}}
    }
    trailCount=n/6;gl.bindBuffer(gl.ARRAY_BUFFER,trailBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,trailArray.subarray(0,n));
  }

