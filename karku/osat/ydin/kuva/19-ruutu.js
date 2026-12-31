  /* ---- Ruutu ---- */
  // Vauhtiviuhka lasketaan samasta mailasta kuin osuma: se näyttää reitin, jonka maila todella kulki.
  const fanSteps=16,fanArray=new Float32Array(fanSteps*6*5*2),fanVao=gl.createVertexArray(),fanBuffer=gl.createBuffer();
  gl.bindVertexArray(fanVao);gl.bindBuffer(gl.ARRAY_BUFFER,fanBuffer);gl.bufferData(gl.ARRAY_BUFFER,fanArray.byteLength,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,16);gl.bindVertexArray(null);
  function whoosh(p){
    const s=p.strike;let n=0;
    if(s){
      const now=Karku.viivat(p,s.t),tail=s.key==='pyorre'||s.w.kierros?.085:.070;
      now.forEach((l,nro)=>{
        const a=max((l.on??s.w.on)-.01,s.t-tail),b=min(s.t,(l.off??s.w.off)+.01);if(b<=a+.002||nro>1)return;
        const row=i=>{const f=i/fanSteps,t=lerp(a,b,f),l=Karku.viivat(p,t)[nro],e=l.long,at=k=>[l.o[0]+l.d[0]*e*k,l.o[1]+l.d[1]*e*k,l.o[2]+l.d[2]*e*k];return [at(l.alku),at(1.03),sat((t-s.t+tail)/tail)]};
        let A=row(0);for(let i=1;i<=fanSteps;i++){const B=row(i);for(const [v,u,k] of [[A[0],A[2],0],[A[1],A[2],1],[B[1],B[2],1],[A[0],A[2],0],[B[1],B[2],1],[B[0],B[2],0]]){fanArray[n++]=v[0]-ox;fanArray[n++]=v[1];fanArray[n++]=v[2]-oz;fanArray[n++]=u;fanArray[n++]=k}A=B}
      });
    }
    if(!n&&warm)return;
    gl.useProgram(smear.p);gl.uniform2fv(smear.u.lens,shot.lens);gl.uniformMatrix3fv(smear.u.view,false,shot.view);gl.uniform3fv(smear.u.eye,paikallinen(shot.eye));if(smear.u.mood)gl.uniform4fv(smear.u.mood,mood);
    gl.bindVertexArray(fanVao);gl.bindBuffer(gl.ARRAY_BUFFER,fanBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,fanArray.subarray(0,max(n,30)));gl.drawArrays(gl.TRIANGLES,0,max(n/5,6));shown.calls++;
  }
  let previous=null,shot=null,air=1;
  function draw(g,menu,dt,look=0,real=dt){
    if(gl.isContextLost())return;
    // Aika vaihtuu kesken pelinkin: paikka säilyy, vain ulkoasu vaihtuu.
    if(asu.nimi!==(g.aika||'nyky'))pue(g.aika||'nyky');
    if(previous!==g){previous=g;reset()}
    clock+=dt;blink=real;kick*=exp(-5.5*real);punch*=exp(-7*real);shove=shove.map(n=>n*exp(-8*real));if(reduced.matches){kick=punch=0;shove=[0,0]}
    shown.tris=shown.calls=0;leikeN=0;for(const m of models){m.count=m.own=0;m.near=-1}
    const b=g.bike,p=g.boy;
    if(iso)siirra(p);
    const sisalla=!!Maa.koe?.laitos;
    if(!g.jalan)drawBike(b,dt);
    shot=camera(g,menu,dt,look);const {eye,view,lens}=shot;
    boy(g,clock,dt,eye,menu);verivanat(g,dt);daylight(g,dt,menu);
    // Korkealla sumu ohenee ja laakso avautuu. Maan tasalla se on ennallaan.
    air=1-.5*max(smooth((eye[1]-floorAt(eye[0],eye[2],eye[1]+1)-7)/75),smooth((eye[1]-110)/260));
    if(!menu&&!g.jalan){emit(g,dt);mark(g)}
    scenery(g,shot,dt);const at=[p.x+sin(cam.yaw)*10,floorAt(p.x,p.z,p.y+1),p.z+cos(cam.yaw)*10];if(!Maa.koe)grass(shot,at);horde(g,shot,dt);
    if(Maa.koe){
      if(!p.on)shade(p.x,p.y,p.z,.47,.35);
      if(!g.jalan&&!b.air&&!b.wing)shade(b.x,b.y,b.z,.88,.36);
    }
    // Oma varjo kertoo korkeuden ja laskeutumispaikan.
    if(p.on&&(b.wing||b.air)){
      const far=p.y-max(floorAt(p.x,p.z,p.y+1),water(p.x,p.z));
      // Lennossa varjo kulkee edellä, jotta se mahtuu kuvaan, ja liukuu pyörän alle, kun maa lähestyy.
      if(far>.7){const e=b.wing?far*1.6:0,X=p.x+sin(cam.yaw)*e,Z=p.z+cos(cam.yaw)*e;shade(X,max(floorAt(X,Z,p.y+1),water(X,Z)),Z,b.wing?2.7+.03*far:.8+.02*far,(.62-.14*sat(far/90))*smooth((far-.7)/2),b.wing?10+wrap(atan2(bikeAt.R.z[0],bikeAt.R.z[2])):0)}
    }
    movePieces(dt,eye);if(!Maa.koe&&!iso?.c){crows(g,dt);flames(eye)}moveMotes(dt,eye);lampsNear(at);
    pack();
    const F=p.fall?.o,center=F?[F[0],F[1]-.1,F[2]]:p.on?[p.x,p.y+.8,p.z]:[p.x,p.y+.75,p.z];
    gl.bindFramebuffer(gl.FRAMEBUFFER,depthFrame);gl.viewport(0,0,mapSize,mapSize);
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shadow.p);gl.uniform3fv(shadow.u.center,paikallinen(center));gl.uniform1f(shadow.u.clock,clock);paintModels(1,true);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clear(gl.DEPTH_BUFFER_BIT);
    if(sisalla){gl.clearColor(...MIST,1);gl.clear(gl.COLOR_BUFFER_BIT)}
    const textures=sisalla?[grain,ground,depthMap]:[grain,ground,depthMap,cover,skies[skyAt[0]],skies[skyAt[0]+1],roofs[skyAt[0]],roofs[skyAt[0]+1]];
    if(iso)textures.push(pohja,laaksoraja);
    textures.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});
    const units={grain:0,ground:1,veil:2,cover:3,far:4,far2:5,roof:6,roof2:7};
    function use({p:prog,u}){
      gl.useProgram(prog);gl.uniform2fv(u.lens,lens);gl.uniformMatrix3fv(u.view,false,view);
      if(u.eye)gl.uniform3fv(u.eye,paikallinen(eye));if(u.clock)gl.uniform1f(u.clock,clock);if(u.near1)gl.uniform1f(u.near1,detail);if(u.air)gl.uniform1f(u.air,air*haze);
      if(u.mood)gl.uniform4fv(u.mood,mood);if(u.MIST)gl.uniform3fv(u.MIST,MIST);if(u.GLOW)gl.uniform3fv(u.GLOW,GLOW);
      if(u.lampP)gl.uniform3fv(u.lampP,paikallinen(lampAt));if(u.lampD)gl.uniform3fv(u.lampD,lampTo);if(u['spot[0]'])gl.uniform4fv(u['spot[0]'],spots);
      if(u.origo)gl.uniform2f(u.origo,ox,oz);
      if(u.sijainti)gl.uniform2f(u.sijainti,-ox,-oz);
      if(u.pohja)gl.uniform1i(u.pohja,8);
      if(u.laaksoraja)gl.uniform1i(u.laaksoraja,9);
      for(const k in units)if(u[k])gl.uniform1i(u[k],units[k]);
      if(u['leike[0]'])gl.uniform4fv(u['leike[0]'],leikkeet);
      return u;
    }
    let u;
    if(!Maa.koe){
      const gap=max(0,center[1]-.8-floorAt(p.x,p.z,center[1]+1)),under=[p.x-ox,p.z-oz,2.0/(1+gap*gap*.2),.5/(1+.3*gap)];
      u=use(landProgram);gl.uniform3fv(u.center,paikallinen(center));gl.uniform4fv(u.under,under);
      const speed=p.on?b.v:0;terrain(shot,[p.x+sin(b.yaw)*speed*1.2,eye[1],p.z+cos(b.yaw)*speed*1.2]);
      u=use(roadProgram);gl.uniform3fv(u.center,paikallinen(center));gl.uniform4fv(u.under,under);
      if(!iso||!iso.c&&hypot(ox,oz)<3000)for(const q of roadParts)if(sees(shot,q.x,q.y,q.z,q.r)){gl.bindVertexArray(q.v);gl.drawElements(gl.TRIANGLES,q.n,q.type,0);shown.calls++;shown.tris+=q.n/3}
      if(iso)piirraTiet(u,shot);
      u=use(waterProgram);
      if(!iso||!iso.c&&hypot(ox,oz)<3000){gl.bindVertexArray(lakePart.v);gl.drawElements(gl.TRIANGLES,lakePart.n,lakePart.type,0);shown.calls++}
      if(iso)piirraJarvet(u);
    }
    // Maisema saa auringon valon, hahmot osin kameran suunnasta: ne erottuvat vastavalossa.
    u=use(solid);gl.uniform3fv(u.KEY,lamp);paintModels(0,false);
    const fill=unit([-.62*view[0]+.55*view[1]-.50*view[2],-.62*view[3]+.55*view[4]-.50*view[5],-.62*view[6]+.55*view[7]-.50*view[8]]);
    gl.uniform3fv(u.KEY,unit(mix(lamp,fill,.55)));paintModels(1,false);
    u=use(inkProgram);gl.uniform2f(u.pixel,2.7/w,2.7/h);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);paintModels(0,false,true);paintModels(1,false,true);gl.disable(gl.CULL_FACE);
    if(!sisalla){
      u=use(sky);gl.uniform1f(u.sink,.012);gl.uniform1f(u.part,skyAt[1]);gl.uniformMatrix3fv(u.back,false,[view[0],view[3],view[6],view[1],view[4],view[7],view[2],view[5],view[8]]);
      gl.depthFunc(gl.LEQUAL);gl.bindVertexArray(plain);gl.drawArrays(gl.TRIANGLES,4,3);
    }
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    if(blots||!warm){gl.bindBuffer(gl.ARRAY_BUFFER,blotBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,blotArray.subarray(0,max(1,blots)*8));use(blot);gl.bindVertexArray(blotVao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,max(1,blots))}
    if(splatDirty){splatDirty=false;gl.bindBuffer(gl.ARRAY_BUFFER,splatBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,splatArray)}
    if(splats&&!menu){use(trackProgram);gl.bindVertexArray(splatVao);gl.drawArrays(gl.TRIANGLES,0,splats*splatSides*3);shown.calls++}
    whoosh(p);
    if(vanaN||!warm){use(roiske);gl.bindVertexArray(vanaVao);gl.bindBuffer(gl.ARRAY_BUFFER,vanaBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,vanaArray.subarray(0,max(vanaN,48)));gl.drawArrays(gl.TRIANGLES,0,max(6,vanaN/8));shown.calls++}
    if(trailCount&&!menu||!warm){use(trackProgram);gl.bindVertexArray(trailVao);gl.drawArrays(gl.TRIANGLES,0,trailCount||6)}
    if(!sisalla&&(mood[3]>.02||!warm)){u=use(beam);const z=lampTo,x=unit(cross(Y,z)),y=cross(z,x);gl.uniformMatrix3fv(u.aim,false,[...x,...y,...z]);gl.bindVertexArray(beamPart.v);gl.drawElements(gl.TRIANGLES,beamPart.n,beamPart.type,0)}
    if(!sisalla){
      u=use(streak);const k=menu||reduced.matches||!p.on?0:.015,s=p.on?sat((abs(b.v)-14)/24):0;
      const way=b.wing?mul(b.wing.way,min(75,b.v)*k):[sin(b.yaw)*b.v*k,0,cos(b.yaw)*b.v*k];gl.uniform3f(u.wind,-way[0],-way[1],-way[2]);gl.uniform2f(u.thin,1.1+.5*s,.55+.25*s);
      gl.bindVertexArray(flakeVao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,flakes);
    }
    warm=true;gl.disable(gl.BLEND);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.bindVertexArray(null);
  }
  // Maailman piste ruudun osuutena: x, y välillä 0–1 ja syvyys.
  function project(x,y,z){
    if(!shot)return null;const {eye,view:v,lens}=shot,a=x-eye[0],b=y-eye[1],c=z-eye[2],d=v[2]*a+v[5]*b+v[8]*c;
    return {x:.5+.5*(v[0]*a+v[3]*b+v[6]*c)*lens[0]/max(.01,abs(d)),y:.5-.5*(v[1]*a+v[4]*b+v[7]*c)*lens[1]/max(.01,abs(d)),d};
  }
  function reset(){cam=null;motes=[];pieces=[];pools=[];splats=splatAt=0;trail=[];trailCount=0;kick=punch=0;shove=[0,0];me=boyState();budget=1e9;if(!Maa.koe)birds()}
  pue(Maa.aika);
  resize();
  return {valmistele,get aika(){return asu.nimi},draw,resize,reset,events,project,shown,debug:()=>{const name=new Map();const n=(k,v)=>{if(v&&v.vao)name.set(v,k);else if(Array.isArray(v))v.forEach((q,i)=>n(k+i,q));else if(v&&typeof v==='object')for(const i in v)n(k+'.'+i,v[i])};n('tree',flora);n('tuft',tufts);n('house',houses);n('talokauk',housesFar);n('car',cars);n('boy',parts);n('dead',dead);n('bike',bikeModel);n('far',farUndead);n('ball',ball);n('lamp',lampPost);n('misc',{...things,wires,kite,crow,wing,flame,ember,bead,stub});for(const c of groves.values())name.set(c.model,'grove');const o={};for(const m of models){const k=(name.get(m)||'?').replace(/^(boy|dead\d).*/,'$1'),q=o[k]||(o[k]={n:0,t:0,c:0,each:m.n/3|0});if(m.count){q.n+=m.count;q.t+=m.n/3*m.count*(m.ink?2:1);q.c+=m.ink?2:1}}return Object.entries(o).filter(e=>e[1].n).sort((a,b)=>b[1].t-a[1].t).map(([k,q])=>k+' kpl '+q.n+' kolm '+(q.t/1000).toFixed(0)+'k kutsut '+q.c+' yksi '+q.each).join('\n')},get yaw(){return cam?cam.yaw+cam.side:0},get cam(){return shot},counts:()=>({trees:models.length,tiles:tiles.size,chosen:chosen.length,...(iso?{ox,oz,palat:iso.palat.size,nauhat:nauhat.size,varalla:spare.length,heina:meadow.size}:{}),sarjat:[...valmiit.keys()]}),
    adapt(level){quality=level;detail=lerp(.45,1,sat((level-.62)/.38));moteLimit=Math.round(lerp(150,320,sat((level-.62)/.38)));resize()}};
}
