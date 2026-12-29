  /* Tuhkatuuli. Maailma määrää runkojen paikat, kierrot ja korkeudet. */
  Ajat.tuleva.luonto=(()=>{
    const nyky=Ajat.nyky.luonto,hiili=0x373249,tuhka=0x66546a;
    // Sama kuusi lähellä, kaukana ja metsälohkoissa. Oksat pisimmistä alkaen.
    const oksat=[
      // korkeus, suunta, ulottuma, pudotus
      [.56,0,.148,.085],[.72,2.9,.121,.064],[.39,4.2,.135,.078],
      [.83,1.3,.085,.044],[.50,2.3,.104,.083],[.64,4.9,.090,.043],
      [.31,1.1,.053,.025],[.90,4.0,.049,.034],[.76,5.7,.054,.013]
    ];
    function hiilikuusi(s,v,l,o=[0,0,0],h=1,shade=0){
      const p=(y,r=0,a=0)=>[o[0]+h*r*cos(a),o[1]+h*y,o[2]+h*r*sin(a)];
      const kuori=tint(hiili,tuhka,.14*v+.28*shade),n=[8,6,4,4,3][l];
      s.tube(p(-.04),p(1.012),(l>=3?.030:.026)*h,kuori,.006*h,n);
      if(l===4)return;
      for(let i=0;i<[9,7,4,2][l];i++){
        const [y0,a0,r0,d0]=oksat[i],k=i*2.7+v*1.9;
        const y=y0+.045*sin(k),a=a0+v*1.6+.43*cos(k),r=r0*(.92+.19*cos(k)),d=d0*(.85+.36*sin(k));
        const R=(.013-.006*y)*h,tyvi=p(y),paa=p(y-d,r,a);
        if(l>=2){s.tube(tyvi,paa,R,kuori,.002*h,3);continue}
        const taite=p(y-d*.27,r*.55,a+.12*sin(k));
        s.tube(tyvi,taite,R,kuori,R*.68,4);
        s.tube(taite,paa,R*.68,kuori,.002*h,3);
        if(!l&&(i+v)%3===0)s.tube(taite,p(y-d*.65,r*.82,a+.39),R*.52,tuhka,.001*h,3);
      }
      if(!l){
        // Epätasaisesti palanut tyvi. Muutama pitkä säle katkaisee tumman pinnan.
        for(let j=0;j<5;j++){
          const a=j*TAU/5,y=.16+.10*sin(j*2.4+v);
          s.tube(p(-.035,.037,a),p(y,.015,a+.24),.017,j===v?0xa94b35:tuhka,.002,4);
        }
      }
    }
    function kuusi(v){
      const g=[0,1,2].map(l=>{const s=sheet();hiilikuusi(s,v,l);return s});
      const m=g.map((s,l)=>model(s,l?0:1));
      towards(m[0],g[0],g[1],treeNear);
      towards(m[1],g[1],g[2],plantMid);
      return m;
    }
    return {
      varjo:{kuusi:.30},kuusi,
      kaukopuu:(s,k,v,o,h,shade)=>k===0?hiilikuusi(s,v,3,o,h,shade):nyky.kaukopuu(s,k,v,o,h,shade),
      kaukometsa:(s,k,o,h,shade)=>k===0?hiilikuusi(s,0,4,o,h,shade):nyky.kaukometsa(s,k,o,h,shade)
    };
  })();
