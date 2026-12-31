  /* ---- Valo ja kellonaika ---- */
  const mood=[0,0,0,0];let MIST=[0,0,0],GLOW=[0,0,0],skyAt=[0,0],lampAt=[0,0,0],lampTo=[0,0,1],beamOn=0;
  function daylight(g,dt,menu){
    if(Maa.koe?.laitos){
      mood[0]=.45;mood[1]=1;mood[2]=mood[3]=0;MIST=[.16,.16,.22];GLOW=MIST;
      return;
    }
    const x=menu?0:smooth((g.hour-.06)/.88),i=x<.5?0:1,t=x*2-i;
    mood[0]=x;mood[1]=smooth((x-.16)/.30);
    MIST=mix(hours[i].mist,hours[i+1].mist,t);GLOW=mix(hours[i].glow,hours[i+1].glow,t);skyAt=[i,t];
    const p=g.boy,ride=p.on&&!p.fall,near=!g.jalan&&hypot(g.bike.x-p.x,g.bike.z-p.z)<9&&!g.bike.down;
    let o,d;
    if(ride||near){o=bikeAt.lamp;const a=bikeAt.aim;d=unit([a.z[0]-a.y[0]*.06,a.z[1]-a.y[1]*.06,a.z[2]-a.y[2]*.06])}
    else{const n=me.joints?me.joints[1]:[p.x,p.y+1.2,p.z],a=p.fall?p.yaw:p.look;o=[n[0]+sin(a)*.2,n[1],n[2]+cos(a)*.2];d=unit([sin(a),-.14,cos(a)])}
    const jump=hypot(...sub(o,lampAt))>3;if(jump)beamOn=0;beamOn=follow(beamOn,ride||near?1:.72,6,iso?dt:dt||.02);lampAt=o;lampTo=d;
    const on=1;
    mood[2]=beamOn*on*(.10+.90*smooth((x-.10)/.42));mood[3]=beamOn*on*smooth((x-.30)/.35)*(ride||near?1:.5);
  }
  const spots=new Float32Array(16);
  function lampsNear(at){
    const l=[];for(const q of Maa.lamps){const d=hypot(q.x-at[0],q.z-at[2]);if(d<72)l.push([d,q])}l.sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<4;i++){const q=l[i]?.[1];if(!q){spots.set([0,-999,0,1],i*4);continue}const r=q.r*(.35+.65*smooth((72-l[i][0])/18))*(q.fire?1+.05*sin(clock*13+i)+.04*sin(clock*23):1);spots.set([q.x-ox,q.y,q.z-oz,q.fire?-r:r],i*4)}
  }
  const beamPart=(()=>{const d=[],ix=[];for(const [k,q] of [[.255,1],[.13,1]]){const o=d.length/3;d.push(0,0,.1);for(let i=0;i<=16;i++){const a=i*TAU/16;d.push(cos(a)*k*15,sin(a)*k*15,15)}for(let i=1;i<=16;i++)ix.push(o,o+i,o+i+1);void q}return strip(d,ix,[[3,0]],12)})();
  const flakeVao=gl.createVertexArray(),flakes=130;
  gl.bindVertexArray(flakeVao);gl.bindBuffer(gl.ARRAY_BUFFER,quadBuffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:flakes*4},random),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,16,0);gl.vertexAttribDivisor(1,1);gl.bindVertexArray(null);

