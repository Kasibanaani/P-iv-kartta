  /* ---- Kiinteät nauhat: tiet ja vesi ---- */
  function strip(data,index,layout,stride){
    const v=gl.createVertexArray(),vertices=gl.createBuffer(),indices=gl.createBuffer(),big=data.length/(stride/4)>65535;
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    layout.forEach(([n,at],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride,at)});
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,big?new Uint32Array(index):new Uint16Array(index),gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return {v,vertices,indices,n:index.length,type:big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};
  }
  const roadParts=Maa.koe||iso?.c?[]:(()=>{
    const out=[],joints=Maa.roads.slice(1).filter(r=>r.kind!==2).flatMap(r=>[r.line[0],r.line[r.line.length-1]]);
    for(const r of Maa.roads){
      if(r.kind===2)continue;
      const l=r.line;
      // Paloina, jotta vain näkyvä osa piirretään.
      for(let a=0;a<l.length-1;a+=52){
        const data=[],index=[],b=min(l.length-1,a+52);let cx=0,cz=0,cy=0;
        for(let i=a;i<=b;i++){
          const p=l[i],w=r.w,open=joints.some(q=>hypot(q.x-p.x,q.z-p.z)<9),kind=p.k===1&&!open?1:0;cx+=p.x;cz+=p.z;cy+=p.y;
          for(const e of [-w-2.25,-w,-w*.5,0,w*.5,w,w+2.25]){
            const x=p.x+p.dz*e,z=p.z-p.dx*e;data.push(x,floorAt(x,z,p.y+2)+.034-.006*r.id,z,e,p.s,w,kind);
          }
          if(i>a){const k=(i-a)*7;for(let j=0;j<6;j++)index.push(k+j,k+j+1,k+j-6,k+j,k+j-6,k+j-7)}
        }
        const n=b-a+1;cx/=n;cz/=n;cy/=n;
        out.push({...strip(data,index,[[3,0],[4,12]],28),x:cx,y:cy,z:cz,r:max(...l.slice(a,b+1).map(p=>hypot(p.x-cx,p.y-cy,p.z-cz)))+6});
      }
    }
    return out;
  })();
  const lakePart=Maa.koe||iso?.c?null:(()=>{
    const {wet,level,NX,NZ,cell}=maps,data=[],index=[],id=new Map();
    const at=(i,j)=>{const o=j*NX+i;let k=id.get(o);if(k===undefined){id.set(o,k=data.length/4);data.push(X0+i*cell,level[o]>-90?level[o]:0,Z0+j*cell,min(wet[o],4))}return k};
    const quad=(i,j,s)=>{const a=at(i,j),b=at(i+s,j),c=at(i+s,j+s),d=at(i,j+s);index.push(a,b,c,a,c,d)};
    for(let j=0;j<NZ-4;j+=4)for(let i=0;i<NX-4;i+=4){
      let deep=true,any=false;
      for(let v=0;v<=4;v++)for(let u=0;u<=4;u++){const e=wet[(j+v)*NX+i+u];if(e>-9)deep=false;if(e<1.4)any=true}
      if(deep)quad(i,j,4);else if(any)for(let v=0;v<4;v++)for(let u=0;u<4;u++){const o=(j+v)*NX+i+u;if(min(wet[o],wet[o+1],wet[o+NX],wet[o+NX+1])<1.4&&level[o]>-90&&level[o+1]>-90&&level[o+NX]>-90&&level[o+NX+1]>-90)quad(i+u,j+v,1)}
    }
    return strip(data,index,[[4,0]],16);
  })();

