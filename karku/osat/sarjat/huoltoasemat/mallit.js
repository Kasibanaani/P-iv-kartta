// Pieni tienvarsiasema. Molemmat ajat käyttävät samaa runkoa ja aukotusta.
function tienvarsi(aika){
  return sheet=>{
    const s=sheet(),kauas=sheet===plainSheet,raunio=aika==='tuleva';
    const [w,d,h]=Maa.sarjat['huoltoasemat/tienvarsi'][aika].mitat;
    const hiili=0x373249,tuhka=0x66546a,tiili=0xa94b35;
    const pelti=raunio?tint(tiili,tuhka,.38):wall.red;
    const karmi=raunio?hiili:wall.dark,lasi=raunio?tint(hiili,wall.dark,.45):wall.glass;
    const lista=raunio?tint(wall.white,tuhka,.42):wall.white;
    const rappaus=raunio?tint(tuhka,wall.white,.30):0xd9cbb4;
    const etu=face(0,w-.2,d-.2),taka=face(2,w-.2,d-.2);

    // Ohuet väripinnat jäävät myös kaukomalliin.
    function pinta(f,x,y,z,leveys,korkeus,vari){
      const a=leveys/2,b=korkeus/2;
      s.quad(pt(f,x-a,y-b,z),pt(f,x+a,y-b,z),pt(f,x+a,y+b,z),pt(f,x-a,y+b,z),vari,f.z);
    }
    s.box(at0,0,-1.4,0,2*w,2.96,2*d,raunio?tuhka:wall.stone2);
    s.box(at0,0,1.66,0,2*w-.4,3.26,2*d-.4,rappaus);
    s.box(at0,0,3.29,0,2*w-.12,.36,2*d-.14,karmi);
    if(!raunio){
      for(const e of [-1,1]){
        s.box(at0,0,.32,e*(d-.17),2*w-.35,.45,.09,wall.stone2);
        s.box(at0,e*(w-.17),.32,0,.09,.45,2*d-.35,wall.stone2);
      }
    }

    // Punavalkoinen räystäs. Korjaamon päässä pelti on painunut mutkalle.
    function reuna(f,pituus){
      s.box(f,0,0,0,pituus-(raunio?0:.02),.72,2*d-.04,pelti);
      s.box(f,0,.33,0,pituus,.12,2*d,raunio?tuhka:wall.roof);
      for(const e of [-1,1]){
        pinta(turn(shift(f,0,0,e*(d-.01)),e>0?0:PI),0,-.16,0,pituus,.15,lista);
      }
    }
    if(!raunio){
      reuna(basis([0,3.8,0]),2*w);
      for(const k of [1,3])pinta(face(k,w,d),0,3.64,0,2*d-.04,.15,lista);
      // Katolla huippuimuri. Tuhkatuulessa se on pudonnut taittuneen levyn mukana.
      s.box(at0,4.87,4.46,-1.14,1.54,.69,1.34,wall.metal);
      s.box(at0,4.87,4.8,-1.14,1.72,.15,1.5,wall.roof);
      for(const y of [4.4,4.56])pinta(at0,4.87,y,-.46,1.16,.08,karmi);
    }else{
      reuna(basis([-2.4,3.8,0]),8.4);
      reuna(turn(basis([4.18,3.5,0]),0,0,-.125),4.76);
      if(!kauas){
        // Kolme näkyviin jäänyttä kattotuolia ja irti kiertynyt peltikaista.
        for(const x of [3.7,4.6,5.5])s.box(turn(basis([x,3.95,-.4]),0,.13),0,0,0,.16,.17,6.6,hiili);
        s.box(turn(shift(etu,4.14,3.22,.13),0,0,-.18),0,0,0,4.39,.24,.1,tiili);
      }
    }

    // Tekstitön mittarin kuva kotelokyltissä. Runko, näyttö ja letku.
    const kyltti=basis([-4.72,h-1.23,d-.45],[-1,0,0],Y,Z);
    s.box(kyltti,0,0,0,2.52,2.46,.50,karmi);
    pinta(kyltti,0,0,.26,2.30,2.24,pelti);
    pinta(kyltti,-.23,0,.27,1.03,1.49,lista);
    pinta(kyltti,-.23,.31,.28,.69,.50,karmi);
    pinta(kyltti,-.23,-.76,.28,1.36,.18,lista);
    if(!kauas){
      const letku=[[.25,.04],[.48,-.04],[.48,-.46],[.59,-.60],[.78,-.60],[.88,-.43],[.88,.34],[.54,.68]];
      for(let i=1;i<letku.length;i++){
        const [x,y]=letku[i-1],[u,v]=letku[i];
        const l=hypot(u-x,v-y),osa=turn(shift(kyltti,x,y,.285),0,0,atan2(v-y,u-x));
        pinta(osa,l/2,0,0,l+.045,.14,lista);
      }
      pinta(kyltti,.78,.28,.29,.26,.27,lista);
    }

    // Kahvion ikkunanauha jatkuu kulman ympäri. Ovi on lasien ja huolto-oven välissä.
    function ikkunat(f,x,leveys,n){
      s.box(f,x,1.71,.04,leveys+.24,2.11,.12,karmi);
      pinta(f,x,1.71,.11,leveys,1.89,lasi);
      if(kauas)return;
      s.box(f,x,.65,.1,leveys+.42,.15,.18,lista);
      for(let i=1;i<n;i++)s.box(f,x+leveys*(i/n-.5),1.71,.13,.105,1.98,.05,lista);
      s.box(f,x,2.28,.13,leveys,.09,.05,lista);
      if(!raunio){
        pinta(f,x,2.49,.12,leveys,.31,wall.lit);
        const heijastus=tint(lasi,wall.metal,.37);
        for(let i=0;i<n;i++){
          const a=x-leveys/2+i*leveys/n+.08;
          const p=(u,v)=>pt(f,a+u,v,.115);
          s.quad(p(.08,.81),p(.36,.81),p(1.13,2.21),p(.85,2.21),heijastus,f.z);
        }
      }
    }
    ikkunat(etu,-3.11,5.52,3);
    ikkunat(face(3,w-.2,d-.2),1.61,3.42,2);
    s.box(etu,.78,1.37,.07,1.67,2.58,.12,karmi);
    pinta(etu,.78,1.32,.14,1.42,2.37,pelti);
    pinta(etu,.78,1.57,.15,1.16,1.56,raunio?lasi:wall.lit);
    if(!raunio)s.box(etu,1.31,1.15,.17,.08,.51,.06,lista);

    // Umpinainen nosto-ovi, kolme pikkuruutua ja peltisaumat.
    s.box(etu,4.04,1.59,.065,4.14,3.05,.12,karmi);
    pinta(etu,4.04,1.5,.134,3.83,2.82,raunio?tuhka:pelti);
    for(const x of [2.91,4.04,5.17]){
      pinta(etu,x,2.09,.145,.98,.53,lista);
      pinta(etu,x,2.09,.155,.83,.39,lasi);
    }
    if(!kauas)for(const y of [.57,1.16,1.75,2.44])pinta(etu,4.04,y,.145,3.83,.045,karmi);
    const sivu=face(1,w-.2,d-.2);
    for(const x of [-3.6,3.6]){
      if(raunio)pinta(taka,x,2.08,.04,1.72,1.03,lasi);
      else windowOn(s,taka,x,2.08,1.72,1.03,0,lista);
    }
    for(const x of [-1.77,1.77]){
      if(raunio)pinta(sivu,x,2.32,.04,1.84,.76,lasi);
      else windowOn(s,sivu,x,2.32,1.84,.76,0,lista);
    }

    if(!kauas&&raunio){
      // Saman sortuman jäljet etuseinässä. Tumma lasitausta jää ehjäksi lautojen taakse.
      for(const [x,y,l,r] of [[-4.1,1.59,4.29,-.22],[-2.08,1.91,4.04,.28],[-1.95,1.13,3.92,.1]])
        pinta(turn(shift(etu,x,y,.18),0,0,r),0,0,0,l,.24,tint(wall.board,tuhka,.34));
      for(const [x,y,u,v] of [[-5.67,2.64,-5.24,2.01],[-2.92,2.64,-2.36,2.31],[.35,.8,.67,1.49]]){
        s.tri(pt(etu,x,y,.16),pt(etu,x+.47,y,.16),pt(etu,u,v,.16),tuhka,etu.z);
      }
      for(const [x,y,l] of [[5.12,.15,1.63],[5.41,.4,1.12],[5.23,.65,.47],[3.32,1.54,.5],[3.12,1.36,.57]])
        pinta(etu,x,y,.157,l,.21,tiili);
    }
    return [model(s,1)];
  };
}
mallit.tienvarsi={nyky:tienvarsi('nyky'),tuleva:tienvarsi('tuleva')};
