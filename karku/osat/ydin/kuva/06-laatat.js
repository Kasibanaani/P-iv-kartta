  /* ---- Maaston laatat. Sivu 16–8192 m, aina 24 × 24 ruutua. Isoimmat seuraavat kameraa: oikea maa jatkuu joka suuntaan. ---- */
  const cells=iso?20:24,row=cells+1,levels=iso?7:9,tileBytes=12*row*row;
  const tileGrid=gl.createBuffer(),tileIndex=gl.createBuffer(),tileCount=cells*cells*6;
  {
    const v=new Uint8Array(row*row*2),q=new Uint16Array(tileCount);
    for(let j=0,k=0;j<row;j++)for(let i=0;i<row;i++){
      v[(j*row+i)*2]=i;v[(j*row+i)*2+1]=j;
      if(i<cells&&j<cells){const a=j*row+i;q.set([a,a+row+1,a+1,a,a+row,a+row+1],k);k+=6}
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,tileGrid);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,tileIndex);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,q,gl.STATIC_DRAW);
  }
  const tiles=new Map(),spare=[],heights=new Float32Array((row+2)**2),four=4,part=cells/four;
  function bake(x,z,size,key){
    const d=size/cells,w=row+2,raw=new ArrayBuffer(tileBytes),f=new Float32Array(raw),b=new Int8Array(raw);
    let low=1e9,high=-1e9;const lows=new Float32Array(four*four).fill(1e9);
    for(let j=0;j<w;j++)for(let i=0;i<w;i++)heights[j*w+i]=height(x+(i-1)*d,z+(j-1)*d);
    for(let j=0;j<row;j++)for(let i=0;i<row;i++){
      const o=(j+1)*w+i+1,h=heights[o],k=j*row+i;
      const p=i&1,q=j&1,e=p?(q?w+1:1):q?w:0;
      f[k*3]=h;f[k*3+1]=e?(heights[o-e]+heights[o+e])/2:h;
      const u=(heights[o-1]-heights[o+1])/(2*d),v=(heights[o-w]-heights[o+w])/(2*d),n=127/hypot(u,1,v);
      b[k*12+8]=u*n;b[k*12+9]=n;b[k*12+10]=v*n;
      low=min(low,h);high=max(high,h);
      for(let n=Math.ceil(j/part)-1;n<=j/part;n++)for(let m=Math.ceil(i/part)-1;m<=i/part;m++)if(n>=0&&m>=0&&n<four&&m<four)lows[n*four+m]=min(lows[n*four+m],h);
    }
    let t=spare.pop();
    if(t){gl.bindBuffer(gl.ARRAY_BUFFER,t.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,raw)}
    else{
      t={vao:gl.createVertexArray(),buffer:gl.createBuffer()};
      gl.bindVertexArray(t.vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,tileIndex);
      gl.bindBuffer(gl.ARRAY_BUFFER,tileGrid);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.UNSIGNED_BYTE,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,t.buffer);gl.bufferData(gl.ARRAY_BUFFER,raw,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,12,0);
      gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.BYTE,true,12,8);
      gl.bindVertexArray(null);
    }
    Object.assign(t,{x,z,size,key,lows,high,mid:(low+high)/2,r:hypot(size*.71,(high-low)/2),used:turnCount});
    tiles.set(key,t);return t;
  }
  let turnCount=0,budget=1e9,chosen=[],wanted=[];
  const reach=l=>(l>5?30.6:36)*2**l,tileKey=(x,z,l)=>iso?l+','+x+','+z:l*1e13+(x/16+1e6)*4e6+z/16+1e6;
  // Puuttuva laatta menee jonoon; siihen asti sen paikalla on karkeampi.
  function choose(t,l,eye,cam){
    if(cam&&!sees(cam,t.x+t.size/2,t.mid,t.z+t.size/2,t.r))return;
    t.used=turnCount;
    const d=hypot(max(t.x-eye[0],0,eye[0]-t.x-t.size),max(t.z-eye[2],0,eye[2]-t.z-t.size),max(0,eye[1]-t.mid-t.r*.5));
    if(l&&d<reach(l-1)){
      const h=t.size/2,four=[];
      for(const [a,b] of [[0,0],[h,0],[0,h],[h,h]]){
        const key=tileKey(t.x+a,t.z+b,l-1),c=tiles.get(key);
        if(c){if(iso)c.used=turnCount;four.push(c)}else wanted.push({x:t.x+a,z:t.z+b,size:h,key,d:(cam?0:1e4)+d});
      }
      if(four.length===4){for(const c of four)choose(c,l-1,eye,cam);return}
    }
    if(cam){t.level=l;t.d=d;chosen.push(t)}
  }
  function sees({eye,view:v,lens:[a,b]},x,y,z,r){
    x-=eye[0];y-=eye[1];z-=eye[2];
    const f=v[2]*x+v[5]*y+v[8]*z;if(f< -r)return false;
    if((abs(v[0]*x+v[3]*y+v[6]*z)*a-f)>r*hypot(1,a))return false;
    return (abs(v[1]*x+v[4]*y+v[7]*z)*b-f)<=r*hypot(1,b);
  }
  // Vuoren takana oleva laatta jää piirtämättä. Ympyrä on jaettu lohkoihin, ja kustakin muistetaan korkein varma este ja sen etäisyys.
  // Este on neljänneslaatan matalin kohta kauimmaisessa kulmassaan, joten mitään näkyvää ei voi jäädä pois.
  const crestBins=256,crest=new Float32Array(crestBins),crestAt=new Float32Array(crestBins),crestArc=[0,0,0,0];
  function outline(eye,x,z,size){
    const X=x+size/2-eye[0],Z=z+size/2-eye[2],c=atan2(X,Z);let lo=9,hi=-9,far=0;
    for(let k=0;k<4;k++){const u=X+(k&1?.5:-.5)*size,v=Z+(k&2?.5:-.5)*size,a=wrap(atan2(u,v)-c);lo=min(lo,a);hi=max(hi,a);far=max(far,u*u+v*v)}
    crestArc[0]=(c+lo)/TAU*crestBins;crestArc[1]=(c+hi)/TAU*crestBins;crestArc[2]=hypot(max(abs(X)-size/2,0),max(abs(Z)-size/2,0));crestArc[3]=sqrt(far);
  }
  function behind(t,eye){
    outline(eye,t.x,t.z,t.size);const [a,b,near,far]=crestArc;if(near<60)return false;
    const up=t.high+1-eye[1],k=up/(up>0?near:far);
    for(let i=Math.floor(a);i<=b;i++){const j=i&crestBins-1;if(crest[j]<=k||crestAt[j]>near+1)return false}
    return true;
  }
  function addCrest(t,eye){
    const size=t.size/four;if(t.high<eye[1])return;
    for(let n=0;n<four;n++)for(let m=0;m<four;m++){
      const up=t.lows[n*four+m]-1-eye[1];if(up<=0)continue;
      outline(eye,t.x+m*size,t.z+n*size,size);const [a,b,near,far]=crestArc;if(near<30)continue;
      const k=up/far;for(let i=Math.ceil(a);i+1<=b;i++){const j=i&crestBins-1;if(k>crest[j]){crest[j]=k;crestAt[j]=far}}
    }
  }
  const roots=[],big=16*2**levels;let rootAt='';
  function centre(eye){
    const X=Math.round(eye[0]/big),Z=Math.round(eye[2]/big),k=X+','+Z;if(k===rootAt)return;
    rootAt=k;roots.length=0;for(let i=-2;i<2;i++)for(let j=-2;j<2;j++)roots.push([(X+i)*big,(Z+j)*big]);
  }
  function terrain(cam,ahead){
    turnCount++;centre(cam.eye);
    do{
      chosen=[];wanted=[];
      for(const [x,z] of roots)choose(tiles.get(tileKey(x,z,levels))||bake(x,z,big,tileKey(x,z,levels)),levels,cam.eye,cam);
      // Sama kysely sekunnin päästä joka suuntaan: käännös tai vauhti ei paljasta keskeneräistä maastoa.
      for(const [x,z] of roots)choose(tiles.get(tileKey(x,z,levels)),levels,ahead);
      wanted.sort((a,b)=>a.d-b.d);
      for(const q of wanted){if(budget<=0)break;if(!tiles.has(q.key)){bake(q.x,q.z,q.size,q.key);budget--}}
    }while(wanted.length&&budget>1e3);
    budget=iso?6:2;
    if(iso&&tiles.size>720){
      for(const [k,t] of tiles)if(t.used!==turnCount){tiles.delete(k);spare.push(t)}
      while(spare.length>192){const t=spare.pop();gl.deleteVertexArray(t.vao);gl.deleteBuffer(t.buffer)}
    }else if(!iso&&tiles.size>520&&turnCount%30===0)for(const [k,t] of tiles)if(turnCount-t.used>240){tiles.delete(k);spare.push(t)}
    // Lähin ensin: kumpareen taakse jäävää ei maalata turhaan.
    chosen.sort((a,b)=>a.d-b.d);
    const {u}=landProgram;
    crest.fill(-9);
    for(const t of chosen){
      if(behind(t,cam.eye))continue;addCrest(t,cam.eye);
      const r=reach(t.level);
      gl.uniform4f(u.tile,t.x-ox,t.z-oz,t.size/cells,0);
      gl.uniform2f(u.fade,r*.74,t.level===levels?0:1/(r*.24));
      gl.bindVertexArray(t.vao);gl.drawElements(gl.TRIANGLES,tileCount,gl.UNSIGNED_SHORT,0);
    }
  }


