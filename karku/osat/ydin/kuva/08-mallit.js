  /* ---- Mallit näytönohjaimelle ja ruudun kaikki kappaleet yhteen puskuriin ---- */
  const models=[],instances=gl.createBuffer();
  let packed=new Float32Array(16*2048);
  // Harmaa väri tarkoittaa värisarjaa A, melkein harmaat B ja C. Hehkuvat värit luetellaan.
  const glows=new Set([0xffca62,0xf6e86a,0xff5a3c,0xfff1c4,0x7fe7c8,0xffb04a]);
  const dyeOf=c=>{const r=c>>16&255,g=c>>8&255,b=c&255;return glows.has(c)?-.5:r===g&&g===b?1:r===g&&b===r-1?.85:g===b&&r===g+1?.7:0};
  function model(sheets,ink=0){
    // Usea malli samaan osaan: lähimmästä kaukaisimpaan.
    const s=sheets,n=s.p.length,raw=new ArrayBuffer(n*20),f=new Float32Array(raw),b=new Int8Array(raw),c=new Uint8Array(raw);
    s.p.forEach(([a,m,col,k,shine],i)=>{
      f.set(a,i*5);
      for(let j=0;j<3;j++)b[i*20+12+j]=clamp(m[j],-1,1)*127;
      const gloss=shine||s.shine?.(col)||dyeOf(col);
      b[i*20+15]=clamp(gloss,-1,1)*127;
      c[i*20+16]=col>>16&255;c[i*20+17]=col>>8&255;c[i*20+18]=col&255;c[i*20+19]=k*255;
    });
    // Kolmiot samaan kiertosuuntaan normaalin kanssa, jotta mustereuna löytää takapinnat.
    for(let i=0;i<s.i.length;i+=3){
      const [a,b,c]=[0,1,2].map(k=>s.p[s.i[i+k]]),m=cross(sub(b[0],a[0]),sub(c[0],a[0]));
      if(dot(m,add(a[1],add(b[1],c[1])))<0){const q=s.i[i+1];s.i[i+1]=s.i[i+2];s.i[i+2]=q}
    }
    const m={vao:gl.createVertexArray(),vertices:gl.createBuffer(),indices:gl.createBuffer(),n:s.i.length,big:n>65535,data:new Float32Array(16*4),count:0,own:0,ink,self:0,near:-1,low:null};
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,m.vertices);gl.bufferData(gl.ARRAY_BUFFER,raw,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.BYTE,true,20,12);
    gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,20,16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.big?new Uint32Array(s.i):new Uint16Array(s.i),gl.STATIC_DRAW);
    for(let k=3;k<7;k++){gl.enableVertexAttribArray(k);gl.vertexAttribDivisor(k,1)}
    gl.bindVertexArray(null);models.push(m);return m;
  }
  // Merkinnät: lepatus, värisarja, valoisuus (1 = ei maaston varjoa), oma varjokartta.
  function put(m,b,sx=1,sy=sx,sz=sx,e=0,f=0,g=1,h=0){
    if((m.count+1)*16>m.data.length){const d=new Float32Array(m.data.length*2);d.set(m.data);m.data=d}
    const d=m.data,o=m.count++*16,{x,y,z}=b;
    d[o]=x[0]*sx;d[o+1]=y[0]*sy;d[o+2]=z[0]*sz;d[o+3]=b.o[0]-ox;
    d[o+4]=x[1]*sx;d[o+5]=y[1]*sy;d[o+6]=z[1]*sz;d[o+7]=b.o[1];
    d[o+8]=x[2]*sx;d[o+9]=y[2]*sy;d[o+10]=z[2]*sz;d[o+11]=b.o[2]-oz;
    d[o+12]=e;d[o+13]=f;d[o+14]=g;d[o+15]=h;
    if(h>0){if(m.low)put(m.low,b,sx,sy,sz,e,f,g,2);else m.own++;}
  }
  function pack(){
    let n=0;
    for(const m of models)n+=m.count;
    if(n*16>packed.length)packed=new Float32Array(n*24);
    n=0;
    for(const m of models){m.at=n*64;packed.set(m.data.subarray(0,m.count*16),n*16);n+=m.count}
    gl.bindBuffer(gl.ARRAY_BUFFER,instances);
    gl.bufferData(gl.ARRAY_BUFFER,packed.subarray(0,n*16),gl.DYNAMIC_DRAW);
  }
  // self 0 maisema, 1 hahmot ja pyörä. own piirtää varjokarttaan.
  function paintModels(self,own,ink){
    gl.bindBuffer(gl.ARRAY_BUFFER,instances);
    for(const m of models){
      const many=own?m.own:ink&&m.near>=0?m.near:m.count;
      if((own?m.self<1:m.self!==self)||!many||ink&&!m.ink)continue;
      gl.bindVertexArray(m.vao);
      for(let k=0;k<4;k++)gl.vertexAttribPointer(3+k,4,gl.FLOAT,false,64,m.at+k*16);
      gl.drawElementsInstanced(gl.TRIANGLES,m.n,m.big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0,many);
      shown.tris+=m.n/3*many;shown.calls++;
    }
  }
  // Leikkaustasot tälle ruudulle. n osoittaa jäljelle jäävään puoleen, p on tason piste maailmassa. Tulos on put-kutsun viimeinen merkintä.
  const leikkeet=new Float32Array(24*4);let leikeN=0;
  function leikkaus(n,p){
    if(leikeN>=24)return null;
    leikkeet.set([n[0],n[1],n[2],-(n[0]*(p[0]-ox)+n[1]*p[1]+n[2]*(p[2]-oz))],leikeN*4);return -++leikeN;
  }
  const shown={tris:0,calls:0};

