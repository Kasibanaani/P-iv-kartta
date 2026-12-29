  /* ---- Kamera: Kuuran jousitettu kamera ja samat säädöt, mutta vapaaseen maastoon ---- */
  let w=1,h=1,ratio=1,quality=1,cam=null,warm=false;
  function resize(){
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    w=rect.width;h=rect.height;ratio=w/h;
    const dpr=min(max(devicePixelRatio||1,1),2.5,sqrt(1350000/(w*h)))*quality,a=Math.round(w*dpr),b=Math.round(h*dpr);
    if(canvas.width!==a)canvas.width=a;if(canvas.height!==b)canvas.height=b;
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
  }
  // Lentokamera on kiinni pyörän asennossa, mutta kääntyy viiveellä: silmukassa ja kierteessä horisontti menee ympäri perässä.
  const look3=q=>{const r=Karku.spun(q,X),u=Karku.spun(q,Y),f=Karku.spun(q,Z);return [r[0],u[0],f[0],r[1],u[1],f[1],r[2],u[2],f[2]]};
  function quatOf(m){
    const [a,b,c,d,e,f,g,h,i]=m,t=a+e+i;let q;
    if(t>0){const s=sqrt(t+1)*2;q=[(h-f)/s,(c-g)/s,(d-b)/s,s/4]}
    else if(a>e&&a>i){const s=sqrt(1+a-e-i)*2;q=[s/4,(b+d)/s,(c+g)/s,(h-f)/s]}
    else if(e>i){const s=sqrt(1+e-a-i)*2;q=[(b+d)/s,s/4,(f+h)/s,(c-g)/s]}
    else{const s=sqrt(1+i-a-e)*2;q=[(c+g)/s,(f+h)/s,s/4,(d-b)/s]}
    return q;
  }
  // Lyhin kierto asennosta toiseen, osuus k.
  function turnTo(a,b,k){
    let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=1;if(d<0){d=-d;s=-1}
    const t=Math.acos(min(1,d)),n=sin(t),u=n<1e-4?1-k:sin((1-k)*t)/n,v=(n<1e-4?k:sin(k*t)/n)*s,q=a.map((e,i)=>e*u+b[i]*v),l=hypot(...q);return q.map(e=>e/l);
  }
  // Yksi pehmeä käyrä ilman kynnyksiä: kuvan kallistus = pyörän kallistus − osuus·sin(kallistus). Vaakatason lähellä kuva kääntyy noin puolet pyörästä,
  // kyljellään jo enemmän, ja selällään kuva ja pyörä ovat samassa asennossa. Sama sääntö nousulle, kaarrolle, kierteelle ja silmukalle.
  // Viive on kaksi peräkkäistä tasausta: kuva lähtee pehmeästi, seuraa aina samalla nopeudella ja pysähtyy pehmeästi.
  function flyCamera(b,W,dt,calm,wide,distance){
    const c=cam,share=[.86,.72,.55,.36,.12][prefs.flyTilt-1],k=1-exp(-[3.2,4.4,6,8.2,11.5][prefs.flyFollow-1]*dt);
    if(!c.q)c.q=c.aim=Karku.frame(c.yaw,0,0);
    let to;
    if(!W||calm)to=Karku.frame(b.yaw,W?clamp(b.pitch,-.8,.8)*.35:b.pitch,0);
    else{const q=W.q,n=hypot(q[1],q[3])||1e-6,t=2*Math.acos(min(1,n));to=turnTo([0,q[1]/n,0,q[3]/n],q,t<1e-3?1-share:1-share*sin(t)/t)}
    c.aim=turnTo(c.aim,to,k);c.q=turnTo(c.q,c.aim,k);
    const f=Karku.spun(c.q,Z);if(W&&hypot(f[0],f[2])>.35)c.yaw=atan2(f[0],f[2]);
    const back=distance*1.02+(wide?1.7:3.9)+1.5*sat((b.v-28)/110),q=Karku.compose(c.q,Karku.rotation(0,c.side,0)),e=Karku.spun(q,[0,wide?1.95:2.25,-back]);
    return {q:Karku.compose(q,Karku.rotation(.03,0,0)),eye:[c.x+e[0],c.y+.9+e[1],c.z+e[2]]};
  }
  // Vain sarjaseinät. Tarkista jana hahmosta kameran lopulliseen paikkaan
  // jousituksen ja sivusiirtymän jälkeen. Älä muuta kameran omaa liiketilaa.
  function rajaaSarjaseinat(eye,x,y,z,ride){
    const dx=eye[0]-x,dz=eye[2]-z,d=hypot(dx,dz),dy=eye[1]-y-1.3;
    let raja=1;
    // Seinien hakualue ulottuu metrin seinän ulkopuolelle. Muunna
    // jana seinän paikallisiin akseleihin, myös vinossa oviaukossa.
    const n=max(1,Math.ceil(d));
    for(let i=0;i<=n;i++){
      const t=i/n;
      for(const o of Maa.around(x+t*dx,z+t*dz)){
        if(iso?!o.koetalo:!o.seina||!Maa.sarjat[o.malli])continue;
        let alku=0,loppu=raja;
        function osuu(a,b,r){
          if(abs(b)<1e-8)return abs(a)<=r;
          const u=(-r-a)/b,v=(r-a)/b;
          alku=max(alku,min(u,v));loppu=min(loppu,max(u,v));
          return alku<=loppu;
        }
        const u=x-o.x,v=z-o.z;
        if(osuu(u*o.c-v*o.s,dx*o.c-dz*o.s,o.hw+.12)&&
           osuu(u*o.s+v*o.c,dx*o.s+dz*o.c,o.hd+.12)&&
           osuu(y+1.3-o.y-o.h/2,dy,o.h/2+.12))raja=alku;
      }
    }
    if(raja<1){
      eye[0]=x+dx*raja;eye[2]=z+dz*raja;
      // Aivan seinässä nosta katselupiste hartioiden yläpuolelle.
      eye[1]=max(eye[1],y+(ride?2.2:1.93)-.45*d*raja);
    }
  }
  function camera(g,menu,dt,look){
    const p=g.boy,b=g.bike,wide=ratio>1,calm=reduced.matches,ride=p.on&&!p.fall,A=ride?b.air:null,W=ride?b.wing:null,kind=menu?'menu':ride?'ride':p.fall?'fall':'foot';
    const fall=p.fall?.o,px=fall?fall[0]:p.x,pz=fall?fall[2]:p.z,py=fall?fall[1]-.55:p.y;
    const fast=ride?clamp((abs(b.v)-8)/34,0,1.12):0,left=A?A.total-A.t:0,high=A?smooth(max(0,p.y-floorAt(p.x,p.z,p.y+1))/5):0,down=A?smooth(1-left/.9):0,big=A?smooth((A.total-.5)/1.1):0;
    const response=[.55,.76,1,1.34,1.85][prefs.camera-1],chase=[1.5,2.3,3.4,4.8,7.4][prefs.follow-1],distance=[4.5,4.95,5.45,6.7,8.6][prefs.distance-1];
    let heading=kind==='ride'?(abs(b.v)>2&&b.v>0?b.yaw+clamp(atan2(b.slide,b.v),-.6,.6)*.5:b.yaw):kind==='foot'?p.look:kind==='menu'?p.yaw+(wide?-.46:-.30):cam?cam.yaw:p.yaw;
    if(g.over&&cam)heading=cam.yaw+.12;
    const u0=sin(cam?cam.yaw:heading),v0=cos(cam?cam.yaw:heading);
    const drop=clamp((floorAt(px-5*u0,pz-5*v0,py+2)-floorAt(px+20*u0,pz+20*v0,py+4))/25,-.42,.85),angle=atan(drop);
    const base=kind==='menu'?(wide?.02:.05):kind==='ride'?.100+.62*angle:kind==='fall'?.23+.5*angle:.155+.60*angle;
    const pitch=A?lerp(base,lerp(base-.05,base+.13,down),high):base;
    const back=kind==='menu'?(wide?4.3:6.0):kind==='ride'?distance*1.02+.85*fast+high*.3+big*.7*(1-.5*down):kind==='fall'?distance+.6:distance*.86;
    const zoom=menu?0:(.13*fast+.25*fast*fast+.03*big+(W?.16*sat((b.v-42)/95):0))*(calm?.35:1);
    const roll=menu||calm||!ride?0:clamp(-.105*b.lean*(.35+.65*fast)*(1-high),-.12,.12);
    const aim={pitch,back,roll,zoom,high};
    if(Maa.koe?.kamera&&kind==='foot'){
      const oma=Maa.koe.kamera({back,pitch,prefs,g,dt});
      if(Number.isFinite(oma?.back))aim.back=max(.5,oma.back);
      if(Number.isFinite(oma?.pitch))aim.pitch=oma.pitch;
    }
    if(!cam||cam.menu!==menu||hypot(px-cam.x,pz-cam.z)>14+abs(b.v)*.25)cam={...aim,yaw:heading,side:0,x:px,y:py,z:pz,vx:0,vy:0,vz:0,px,py,pz,menu,free:aim.back};
    else if(dt>0){
      const rate={pitch:kind==='foot'?4:4.6,back:3.2,roll:5,zoom:3,high:4};for(const k in rate)cam[k]=follow(cam[k],aim[k],rate[k],dt);
      const turnRate=kind==='foot'?14:kind==='ride'?chase*(.55+.45*smooth(abs(b.v)/7))*(A?.4:1):1;
      cam.yaw=wrap(cam.yaw+wrap(heading-cam.yaw)*(1-exp(-turnRate*dt)));
      cam.side=follow(cam.side,kind==='ride'?1.15*clamp(look*response,-1,1):0,response*7.5,dt);
      const mx=(px-cam.px)/dt,my=(py-cam.py)/dt,mz=(pz-cam.pz)/dt,n=max(1,Math.ceil(dt/.01)),e=dt/n;
      // Kameralla on massa: kiihdytys, jarrutus ja alastulo näkyvät viiveenä.
      if(calm){cam.x=px;cam.y=py;cam.z=pz;cam.vx=mx;cam.vy=my;cam.vz=mz}
      else for(let i=1;i<=n;i++){
        const f=i/n;cam.vx+=(150*(lerp(cam.px,px,f)-cam.x)+17*(mx-cam.vx))*e;cam.x+=cam.vx*e;cam.vz+=(150*(lerp(cam.pz,pz,f)-cam.z)+17*(mz-cam.vz))*e;cam.z+=cam.vz*e;cam.vy+=(122*(lerp(cam.py,py,f)-cam.y)+14*(my-cam.vy))*e;cam.y+=cam.vy*e;
      }
      cam.x=clamp(cam.x,px-1.1,px+1.1);cam.y=clamp(cam.y,py-1.2,py+1.0);cam.z=clamp(cam.z,pz-1.1,pz+1.1);cam.px=px;cam.py=py;cam.pz=pz;
    }
    const c=cam,rumble=menu||calm||A||!ride?0:.0035*fast*fast+.006*(1-(b.tar??1))*sat(abs(b.v)/16);
    jolt+=blink;const j=jolt,ly=((wide?1.88:1.5)-c.zoom*(wide?1:.72)+(menu?0:.15*punch))*(kind==='menu'?1.12:1),lx=ly/ratio,turnBy=c.yaw+c.side,u=sin(turnBy),v=cos(turnBy);
    const anchor=menu?(wide?.63:(h<660?.44:.50)):(wide?.705:.655)-.10*c.high,offset=atan(2*(anchor-.5)/ly),mid=(kind==='foot'?.92:.88)+.2*c.high;
    // Seinä tai mäki kameran takana lyhentää matkaa heti ja palauttaa sen hitaasti.
    const rise=Math.tan(c.pitch+offset),open=menu?c.back:Maa.clear(c.x,c.z,c.y+1.3,-u,-v,rise*.6,c.back+.4)-.4;
    c.free=open<c.free?max(1.3,open):follow(c.free,max(1.3,open),3,dt||.01);
    const reach=min(c.back,c.free),side=reach*(menu?(wide?.42:0):.02)/lx,up=mid+reach*rise,lift=menu?0:kick*.15*sin(j*31)*exp(-j*2)+rumble*sin(j*83);
    
    const eye=[c.x-reach*u-v*side+(menu?0:kick*.07*sin(j*27)+shove[0]),c.y+up+lift,c.z-reach*v+u*side+(menu?0:shove[1])];
    for(let i=0;i<6;i++){const f=i*.14,x=lerp(eye[0],px,f),z=lerp(eye[2],pz,f);eye[1]=max(eye[1],(floorAt(x,z,py+3)+(i?.14:.45)-c.y*f)/(1-f))}
    const wet=water(eye[0],eye[2]);if(wet>-90)eye[1]=max(eye[1],wet+.4);
    if(menu||!ride)c.fly=0;else c.fly=follow(c.fly||0,W?1:0,W?2.3:3.4,dt);
    const tilt=max(c.pitch,atan((eye[1]-c.y-mid-lift)/reach)-offset),st=sin(tilt),ct=cos(tilt),bank=c.roll+(menu?0:kick*.03*sin(j*24)*exp(-j*2)+rumble*.22*sin(j*71)),cr=cos(bank),sr=sin(bank);
    const view=[v*cr+u*st*sr,u*st*cr-v*sr,u*ct,ct*sr,ct*cr,-st,-u*cr+v*st*sr,v*st*cr+u*sr,v*ct],to=[px-eye[0],0,pz-eye[2]];
    if(c.fly>.003){const f=flyCamera(b,W,dt,calm,wide,distance),k=smooth(c.fly);
      const q=turnTo(quatOf(view),f.q,k),n=look3(q);for(let i=0;i<9;i++)view[i]=n[i];
      for(let i=0;i<3;i++)eye[i]=lerp(eye[i],f.eye[i],k);eye[1]=max(eye[1],floorAt(eye[0],eye[2],py+3)+.45);to[0]=px-eye[0];to[2]=pz-eye[2];
    }else c.q=c.aim=null;
    if(!menu&&(iso||Maa.koe?.sarja)){
      rajaaSarjaseinat(eye,px,py,pz,ride);
      to[0]=px-eye[0];to[2]=pz-eye[2];
    }
    return {eye,view,lens:[lx,ly],to,gap:hypot(to[0],to[2])};
  }

