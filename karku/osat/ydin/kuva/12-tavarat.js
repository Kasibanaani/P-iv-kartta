  /* ---- Yhteinen tavara: johdot, liekit, pallot ja linnut. Romut ja katutavara ovat kansiossa ajat/. ---- */
  const wiresOf=(poles,color)=>{
    const s=sheet();
    for(const p of poles)if(p.to)for(const x of [-.95,.95]){
      const q=o=>[o.x+cos(o.a)*x,o.y+7.86,o.z-sin(o.a)*x],a=q(p.to),b=q(p),n=7,l=t=>add(mix(a,b,t),[0,-3.2*t*(1-t),0]);
      for(let i=0;i<n;i++)s.tube(l(i/n),l((i+1)/n),.016,color,.016,3);
    }
    return model(s);
  };
  // Liekki: kolme sisäkkäistä hehkuvaa kielekettä, jotka elävät omaan tahtiinsa.
  const flame=(()=>{const s=sheet();s.shine=()=>-1;s.tube([0,0,0],[0,.36,0],.62,A1,1,7);s.tube([0,.36,0],[0,1.0,0],1,A1,.52,7);s.tube([0,1.0,0],[0,2.0,0],.52,A1,.02,7);return model(s)})();
  const ember=(()=>{const s=sheet();s.shine=()=>-1;s.tube([0,-1,0],[0,0,0],.02,A1,.8,5);s.tube([0,0,0],[0,1,0],.8,A1,.02,5);return model(s)})();
  // Pöly ja savu ovat kiinteitä palloja kuten Kuuran lumi.
  const ball=(()=>{
    const g=(1+sqrt(5))/2,v=[[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(unit),s=sheet();
    const f=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],at=q=>s.v(q,q,A1,.86);
    for(let i=0;i<f.length;i+=3){const [a,b,c]=[f[i],f[i+1],f[i+2]].map(k=>v[k]),d=unit(add(a,b)),e=unit(add(b,c)),h=unit(add(c,a)),k=[a,b,c,d,e,h].map(at);s.i.push(k[0],k[3],k[5],k[3],k[1],k[4],k[5],k[4],k[2],k[3],k[4],k[5])}
    return model(s);
  })();
  // Pisara: pyöreä pää ja kapeneva häntä, 24 kolmiota.
  const bead=(()=>{const s=sheet();s.tube([0,.95,0],[0,.35,0],.25,A1,.95,6);s.tube([0,.35,0],[0,-1.3,0],.95,A1,.04,6);return model(s)})();
  const crow=(()=>{const s=sculpt([el(0,0,0,.08,.085,.17,0x2b2731),el(0,.06,.16,.05,.05,.06,0x2b2731,.03),cap(0,.05,.2,0,.04,.27,.016,.004,0x4a4450),cap(0,0,-.14,0,.01,-.30,.03,.055,0x2b2731,.02)],.05);return model(s)})();
  const wing=(()=>{const s=sheet();s.quad([0,0,-.10],[.34,.02,-.12],[.31,.02,.06],[0,0,.11],0x2b2731,Y);s.tri([.34,.02,-.12],[.62,0,-.14],[.31,.02,.06],0x3a3542,Y);return model(s)})();
  const clods=model((()=>{const s=sheet();s.box(at0,0,0,0,1,1,1,0x8a6a4c);return s})());

