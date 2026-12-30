  /* ---- Kuviot ---- */
  const grain=(()=>{
    const n=256,h=new Float32Array(n*n);let low=9,high=-9;
    for(let cells=4,a=.5;cells<=64;cells*=2,a*=.56){
      const v=Float32Array.from({length:cells*cells},random),k=cells/n;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const i=floor(x*k),j=floor(y*k),u=smooth(x*k-i),w=smooth(y*k-j),I=(i+1)%cells,J=(j+1)%cells;
        h[y*n+x]+=a*lerp(lerp(v[j*cells+i],v[j*cells+I],u),lerp(v[J*cells+i],v[J*cells+I],u),w);
      }
    }
    for(const v of h){low=min(low,v);high=max(high,v)}
    const d=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const g=(a,b)=>h[(b+n)%n*n+(a+n)%n],i=(y*n+x)*4;
      d[i]=128+clamp((g(x-1,y)-g(x+1,y))*2300,-127,127);d[i+1]=128+clamp((g(x,y-1)-g(x,y+1))*2300,-127,127);
      d[i+2]=255*(h[y*n+x]-low)/(high-low);d[i+3]=random()*255;
    }
    const t=texture(n,n,d);
    if(sharp)gl.texParameterf(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,2);
    return t;
  })();
  const quadBuffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,quadBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1,-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const plain=gl.createVertexArray();
  gl.bindVertexArray(plain);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);

  const mapSize=512;
  const depthMap=texture(mapSize,mapSize,null,{inner:gl.DEPTH_COMPONENT24,format:gl.DEPTH_COMPONENT,type:gl.UNSIGNED_INT,plain:1,clamp:1});
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  const depthFrame=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,depthFrame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depthMap,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);


