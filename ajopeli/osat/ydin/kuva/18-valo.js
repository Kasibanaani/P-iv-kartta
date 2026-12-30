  /* ---- Valo ----
     Aina sama iltarusko: aurinko matalalla, ajovalo vain hieman näkyvissä. mood[0] on kellonaika 0–1 ja pysyy nollassa. */
  const mood=[0,0,0,0],{mist:MIST,glow:GLOW}=hours[0];let lampAt=[0,0,0],lampTo=[0,0,1];
  function daylight(g){
    const p=g.boy,ride=p.on&&!p.fall;mood[2]=ride?.10:0;
    if(ride){lampAt=bikeAt.lamp;const a=bikeAt.aim;lampTo=unit([a.z[0]-a.y[0]*.06,a.z[1]-a.y[1]*.06,a.z[2]-a.y[2]*.06])}
  }
  // Neljä lähintä katuvaloa.
  const spots=new Float32Array(16);
  function lampsNear(at){
    const l=[];for(const q of Maa.lamps){const d=hypot(q.x-at[0],q.z-at[2]);if(d<72)l.push([d,q])}l.sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<4;i++){const q=l[i]?.[1];if(q)spots.set([q.x,q.y,q.z,q.r*(.35+.65*smooth((72-l[i][0])/18))],i*4);else spots.set([0,-999,0,1],i*4)}
  }
  const flakeVao=gl.createVertexArray(),flakes=130;
  gl.bindVertexArray(flakeVao);gl.bindBuffer(gl.ARRAY_BUFFER,quadBuffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:flakes*4},random),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,16,0);gl.vertexAttribDivisor(1,1);gl.bindVertexArray(null);

