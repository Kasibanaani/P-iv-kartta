  /* ---- Ruutu ---- */
  // Muut kuskit tarkkuuden mukaan: lähin saa keskimallin, muut kevyen, kaukaiset yhden mallin.
  function muutKuskit(muut,cam,dt){
    const l=[];blots=0;
    for(const q of muut){const b=q.g.bike,d=hypot(b.x-cam.eye[0],b.y-cam.eye[1],b.z-cam.eye[2]);if(d<700)l.push([d,q])}
    l.sort((a,b)=>a[0]-b[0]);
    for(const [n,[d,{g,nro}]] of l.entries()){
      const b=g.bike,p=g.boy,x=p.on?b.x:p.x,z=p.on?b.z:p.z,near=d<34*(.6+.4*detail);
      vaihda(g,nro,near&&(n<1||n<2&&d<13)?1:2);
      if(!sees(cam,b.x,b.y+.9,b.z,2.2)&&!sees(cam,p.x,p.y+.9,p.z,2.2)){me.p=null;me.joints=null;continue}
      if(d>75*(.55+.45*detail))kaukokuski(g,dt);else{drawBike(g,dt);boy(g,clock,dt);if(d<60)emit(g,dt)}
      if(d<130){shade(b.x,floorAt(b.x,b.z,b.y+1),b.z,.85,.42*smooth((130-d)/40)*(b.air?.6:1));if(!p.on)shade(x,floorAt(x,z,p.y+1),z,.5,.36)}
    }
  }
  let previous=null,shot=null,air=1;
  // muut: [{g,nro}], nro on värin numero (pelaaja 0).
  function draw(g,menu,dt,look=0,real=dt,muut=[],kierto=false){
    if(gl.isContextLost())return;
    if(previous!==g){previous=g;reset()}
    clock+=dt;blink=real;kick*=exp(-5.5*real);punch*=exp(-7*real);shove=shove.map(n=>n*exp(-8*real));if(reduced.matches){kick=punch=0;shove=[0,0]}
    shown.tris=shown.calls=0;for(const m of models){m.count=m.own=0;m.near=-1}
    const b=g.bike,p=g.boy;
    vaihda(g,0,0);drawBike(g,dt);
    shot=camera(g,menu,dt,look,kierto);const {eye,view,lens}=shot;
    boy(g,clock,dt);daylight(g);
    // Korkealla sumu ohenee ja laakso avautuu. Maan tasalla se on ennallaan.
    air=1-.5*max(smooth((eye[1]-floorAt(eye[0],eye[2],eye[1]+1)-7)/75),smooth((eye[1]-110)/260));
    if(!menu){emit(g,dt);mark(g)}
    muutKuskit(muut,shot,dt);vaihda(g,0,0);
    scenery(g,shot,dt);const at=[p.x+sin(cam.yaw)*10,floorAt(p.x,p.z,p.y+1),p.z+cos(cam.yaw)*10];grass(shot,at);
    // Oma varjo kertoo korkeuden ja laskeutumispaikan.
    if(p.on&&(b.wing||b.air)){
      const far=p.y-max(floorAt(p.x,p.z,p.y+1),water(p.x,p.z));
      // Lennossa varjo kulkee edellä, jotta se mahtuu kuvaan, ja liukuu pyörän alle, kun maa lähestyy.
      if(far>.7){const e=b.wing?far*1.6:0,X=p.x+sin(cam.yaw)*e,Z=p.z+cos(cam.yaw)*e;shade(X,max(floorAt(X,Z,p.y+1),water(X,Z)),Z,b.wing?2.7+.03*far:.8+.02*far,(.62-.14*sat(far/90))*smooth((far-.7)/2),b.wing?10+wrap(atan2(bikeAt.R.z[0],bikeAt.R.z[2])):0)}
    }
    crows(g,dt);moveMotes(dt,eye);lampsNear(at);
    pack();
    const F=p.fall?.o,center=F?[F[0],F[1]-.1,F[2]]:p.on?[p.x,p.y+.8,p.z]:[p.x,p.y+.75,p.z];
    gl.bindFramebuffer(gl.FRAMEBUFFER,depthFrame);gl.viewport(0,0,mapSize,mapSize);
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shadow.p);gl.uniform3fv(shadow.u.center,center);gl.uniform1f(shadow.u.clock,clock);paintModels(1,true);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clear(gl.DEPTH_BUFFER_BIT);
    const textures=[grain,ground,depthMap,cover,skies[0],skies[0],roofs[0],roofs[0]];
    textures.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});
    const units={grain:0,ground:1,veil:2,cover:3,far:4,far2:5,roof:6,roof2:7};
    function use({p:prog,u}){
      gl.useProgram(prog);gl.uniform2fv(u.lens,lens);gl.uniformMatrix3fv(u.view,false,view);
      if(u.eye)gl.uniform3fv(u.eye,eye);if(u.clock)gl.uniform1f(u.clock,clock);if(u.near1)gl.uniform1f(u.near1,detail);if(u.air)gl.uniform1f(u.air,air*haze);
      if(u.mood)gl.uniform4fv(u.mood,mood);if(u.MIST)gl.uniform3fv(u.MIST,MIST);if(u.GLOW)gl.uniform3fv(u.GLOW,GLOW);
      if(u.lampP)gl.uniform3fv(u.lampP,lampAt);if(u.lampD)gl.uniform3fv(u.lampD,lampTo);if(u['spot[0]'])gl.uniform4fv(u['spot[0]'],spots);
      for(const k in units)if(u[k])gl.uniform1i(u[k],units[k]);
      return u;
    }
    let u;
    {
      const gap=max(0,center[1]-.8-floorAt(p.x,p.z,center[1]+1)),under=[p.x,p.z,2.0/(1+gap*gap*.2),.5/(1+.3*gap)];
      u=use(landProgram);gl.uniform3fv(u.center,center);gl.uniform4fv(u.under,under);
      const speed=p.on?b.v:0;terrain(shot,[p.x+sin(b.yaw)*speed*1.2,eye[1],p.z+cos(b.yaw)*speed*1.2]);
      u=use(roadProgram);gl.uniform3fv(u.center,center);gl.uniform4fv(u.under,under);
      for(const q of roadParts)if(sees(shot,q.x,q.y,q.z,q.r)){gl.bindVertexArray(q.v);gl.drawElements(gl.TRIANGLES,q.n,q.type,0);shown.calls++;shown.tris+=q.n/3}
      if(lakePart.n){u=use(waterProgram);gl.bindVertexArray(lakePart.v);gl.drawElements(gl.TRIANGLES,lakePart.n,lakePart.type,0);shown.calls++}
    }
    // Maisema saa auringon valon, hahmot osin kameran suunnasta: ne erottuvat vastavalossa.
    u=use(solid);gl.uniform3fv(u.KEY,lamp);paintModels(0,false);
    const fill=unit([-.62*view[0]+.55*view[1]-.50*view[2],-.62*view[3]+.55*view[4]-.50*view[5],-.62*view[6]+.55*view[7]-.50*view[8]]);
    gl.uniform3fv(u.KEY,unit(mix(lamp,fill,.55)));paintModels(1,false);
    u=use(inkProgram);gl.uniform2f(u.pixel,2.7/w,2.7/h);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);paintModels(0,false,true);paintModels(1,false,true);gl.disable(gl.CULL_FACE);
    {
      u=use(sky);gl.uniform1f(u.sink,.012);gl.uniform1f(u.part,0);gl.uniformMatrix3fv(u.back,false,[view[0],view[3],view[6],view[1],view[4],view[7],view[2],view[5],view[8]]);
      gl.depthFunc(gl.LEQUAL);gl.bindVertexArray(plain);gl.drawArrays(gl.TRIANGLES,4,3);
    }
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    if(blots||!warm){gl.bindBuffer(gl.ARRAY_BUFFER,blotBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,blotArray.subarray(0,max(1,blots)*8));use(blot);gl.bindVertexArray(blotVao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,max(1,blots))}
    if(trailCount&&!menu||!warm){use(trackProgram);gl.bindVertexArray(trailVao);gl.drawArrays(gl.TRIANGLES,0,trailCount||6)}
    {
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
  function reset(){cam=null;motes=[];trail=[];trailCount=0;kick=punch=0;shove=[0,0];budget=1e9;birds()}
  resize();
  // Mitä ruudulla on, osittain eriteltynä: testit ja säätö.
  const debug=()=>{
    const name=new Map(),n=(k,v)=>{if(v&&v.vao)name.set(v,k);else if(Array.isArray(v))v.forEach((q,i)=>n(k+i,q));else if(v&&typeof v==='object')for(const i in v)n(k+'.'+i,v[i])},o={};
    n('puu',flora);n('heina',tufts);n('talo',houses);n('talokauk',housesFar);for(const q of [0,1,2])n('kuski'+q,puku(Ajo.Kuskit.perus,q));for(const k in Kulkuneuvot){for(const q of [0,1,2])n('kuski'+q,osatOf(Kulkuneuvot[k],q));n('kaukokuski',kerran(Kulkuneuvot[k].kauko))}n('pallo',ball);n('muu',{...things,wires,kite,crow,wing,flame,ember});for(const c of groves.values())name.set(c.model,'metsa');
    for(const m of models){const k=(name.get(m)||'?').replace(/^(kuski\d).*/,'$1'),q=o[k]||(o[k]={n:0,t:0,c:0});if(m.count){q.n+=m.count;q.t+=m.n/3*m.count*(m.ink?2:1);q.c+=m.ink?2:1}}
    return Object.entries(o).filter(e=>e[1].n).sort((a,b)=>b[1].t-a[1].t).map(([k,q])=>k+' kpl '+q.n+' kolm '+(q.t/1000).toFixed(0)+'k kutsut '+q.c).join('\n');
  };
  // Kuskit ja kulkuneuvot veistetään valmiiksi ennen lähtöä, ettei mikään nykäise, kun joku tulee ensi kertaa lähelle.
  const varaa=l=>{for(const g of l){const K=kulkuneuvo(g);for(const q of [0,1,2]){osatOf(K,q);puku(g.boy.kortti,q)}kerran(K.kauko)}};
  // Radan vaihto: kaikki tämän maailman näytönohjaimesta pois, jotta uusi mahtuu tilalle.
  function vapauta(){
    gl.bindVertexArray(null);gl.useProgram(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);for(let i=0;i<8;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,null)}
    for(const [n,o] of luodut)gl['delete'+n](o);luodut.length=0;for(const n of ['Texture','Buffer','VertexArray','Framebuffer','Program'])delete gl['create'+n];
  }
  return {vapauta,varaa,draw,resize,reset,events,project,shown,debug,get yaw(){return cam?cam.yaw+cam.side:0},get cam(){return shot},counts:()=>({models:models.length,tiles:tiles.size,chosen:chosen.length}),
    adapt(level){quality=level;detail=lerp(.45,1,sat((level-.62)/.38));moteLimit=Math.round(lerp(150,320,sat((level-.62)/.38)));resize()}};
}
