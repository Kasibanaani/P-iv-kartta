  /* ---- Kolme taivasta kuviksi. hours on ajan kolme hetkeä. ---- */
  const skiesOf=(panorama,hours)=>hours.map((q,i)=>{
    const w=min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)),h=640,t=texture(w,h,null,{plain:1,clamp:1,round:1}),f=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);
    gl.useProgram(panorama.p);gl.uniform1i(panorama.u.hour,i);gl.uniform3fv(panorama.u.MIST,q.mist);gl.uniform3fv(panorama.u.GLOW,q.glow);
    gl.bindVertexArray(plain);gl.drawArrays(gl.TRIANGLES,4,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);
    return t;
  });
  const roofsOf=(dome,hours)=>hours.map((q,i)=>{
    const w=1024,t=texture(w,w,null,{plain:1,clamp:1}),f=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    gl.viewport(0,0,w,w);gl.disable(gl.DEPTH_TEST);gl.useProgram(dome.p);gl.uniform1i(dome.u.hour,i);
    gl.bindVertexArray(plain);gl.drawArrays(gl.TRIANGLES,4,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);
    return t;
  });

  /* ---- Auringon näkyvyys maalle: vuorten, puiden ja talojen varjot samaan kuvaan ---- */
  // trees, blocks, poles ja props ovat ajan omat luettelot. width on puun latvan leveys maassa.
  const groundOf=(trees,blocks,poles,props,width)=>{
    const {H,NX,NZ,cell}=maps,flat=hypot(lamp[0],lamp[2]),ux=lamp[0]/flat,uz=lamp[2]/flat,rise=lamp[1]/flat;
    // Varjon korkeus valuu auringosta poispäin rivi riviltä: aurinko on pohjoisessa, joten aloitetaan pohjoisreunasta.
    const S=new Float32Array(NX*NZ),shiftX=ux/uz,down=cell/uz*rise,image=new ImageData(NX,NZ);
    if(Maa.koe)image.data.fill(255);
    else for(let j=NZ-1;j>=0;j--)for(let i=0;i<NX;i++){
      const o=j*NX+i;let s=-1e9;
      if(j<NZ-1){const u=clamp(i+shiftX,0,NX-1.001),a=floor(u),t=u-a,p=(j+1)*NX+a;s=S[p]*(1-t)+S[p+1]*t-down}
      const h=H[o];S[o]=max(s,h);
      image.data[o*4]=255*(1-.92*smooth((s-h+.1)/2.2));image.data[o*4+3]=255;
    }
    const small=document.createElement('canvas');small.width=NX;small.height=NZ;small.getContext('2d').putImageData(image,0,0);
    const W=1280,D=1760,c=document.createElement('canvas');c.width=W;c.height=D;
    const g=c.getContext('2d'),kx=W/(X1-X0),kz=D/(Z1-Z0);
    g.imageSmoothingEnabled=true;g.drawImage(small,0,0,W,D);
    g.setTransform(kx,0,0,kz,-X0*kx,-Z0*kz);
    g.globalCompositeOperation='lighter';g.fillStyle='rgb(0,52,0)';
    for(const t of trees)if(t.k<3){g.beginPath();g.arc(t.x,t.z,t.h*(t.k===1?.17:.16)+1.1,0,TAU);g.fill()}
    for(const b of blocks)if(!b.rail){g.save();g.translate(b.x,b.z);g.rotate(-b.a);g.fillRect(-b.hw-.9,-b.hd-.9,b.hw*2+1.8,b.hd*2+1.8);g.restore()}
    g.globalCompositeOperation='multiply';
    for(const t of trees){
      const [sx,sz]=slope(t.x,t.z),l=t.h/max(.35,rise-(ux*sx+uz*sz)),r=t.k===3?t.h*.45:t.k===2?.35:t.h*(t.k===1?.155*width.koivu:.15*width.kuusi),ex=t.x-ux*l,ez=t.z-uz*l,nx=-uz*r,nz=ux*r;
      for(const [f,q] of [[1.1,150],[.82,96]]){
        g.fillStyle='rgb('+(t.k===2?q+60:q)+',255,255)';g.beginPath();
        if(t.k===3)g.ellipse((t.x+ex)/2,(t.z+ez)/2,l*.5+r*.7,r*f,atan2(-uz,-ux),0,TAU);
        else if(t.k===1)g.ellipse(t.x-ux*l*.62,t.z-uz*l*.62,l*.40,r*f*1.15,atan2(-uz,-ux),0,TAU);
        else{g.moveTo(t.x+nx*f,t.z+nz*f);g.quadraticCurveTo(t.x+nx*f-ux*l*.55,t.z+nz*f-uz*l*.55,ex,ez);g.quadraticCurveTo(t.x-nx*f-ux*l*.55,t.z-nz*f-uz*l*.55,t.x-nx*f,t.z-nz*f)}
        g.fill();
      }
    }
    // Rakennuksen varjo: pohja, siirretty pohja ja niiden väli.
    g.fillStyle='rgb(92,255,255)';
    const cast=(x,z,a,hw,hd,h)=>{
      const cs=cos(a),sn=sin(a),q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*hw*cs+v*hd*sn,z-u*hw*sn+v*hd*cs]),l=h/rise,X=-ux*l,Z=-uz*l;
      const poly=p=>{g.beginPath();p.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fill()};
      poly(q);poly(q.map(([a,b])=>[a+X,b+Z]));for(let i=0;i<4;i++){const m=q[i],n=q[(i+1)%4];poly([m,n,[n[0]+X,n[1]+Z],[m[0]+X,m[1]+Z]])}
    };
    for(const b of blocks)if(!b.rail)cast(b.x,b.z,b.a,b.hw,b.hd,min(b.h,14)*(b.why==='Seinä'?.82:1));
    for(const p of poles)cast(p.x,p.z,p.a,.14,.14,8);
    for(const p of props)if(p.k==='valo')cast(p.x,p.z,p.a,.09,.09,6);else if(p.k==='paali'||p.k==='tynnyri')cast(p.x,p.z,p.a,.6,.6,1.1);
    if(!Maa.koe)cast(Maa.station.x,Maa.station.z,Maa.station.a,6.4,3.4,4.7);
    const t=texture(W,D,null,{inner:gl.RG8,format:gl.RG,clamp:1,plain:1});
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,gl.RG,gl.UNSIGNED_BYTE,c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    if(sharp)gl.texParameterf(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,2);
    c.width=c.height=small.width=small.height=1;
    return t;
  };
  // Pintalajit: asfaltti, viljapelto, metsänpohja ja sora.
  const cover=(()=>{
    const {tar,crop,woods,dirt,NX,NZ}=maps,d=new Uint8Array(NX*NZ*4);
    for(let o=0;o<NX*NZ;o++){d[o*4]=tar[o];d[o*4+1]=crop[o];d[o*4+2]=woods[o];d[o*4+3]=dirt[o]}
    return texture(NX,NZ,d,{clamp:1});
  })();
