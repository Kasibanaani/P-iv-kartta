// Peltiverhoiltu pienvarasto. Tuhkatuulessa pitkä harjalyhty on katkennut
// painuneen kattotuolin kohdalta.
function varasto(aika){
  return sheet=>{
    const s=sheet(),kauko=sheet===plainSheet,raunio=aika==='tuleva';
    const [w,d,h]=Maa.sarjat['teollisuus/varasto'][aika].mitat;
    const hiili=0x373249,tuhka=0x66546a,ruoste=0xa94b35;
    const pelti=raunio?tint(tuhka,ruoste,.37):0x7f9a94;
    const katto=raunio?hiili:wall.roof,lista=raunio?0xe58443:wall.white;
    const ovi=raunio?ruoste:wall.red,lasi=raunio?0x241e30:wall.glass;
    const f=face(0,w,d),sauma=tint(pelti,katto,.34);
    function levy(b,x,y,z,leveys,korkeus,vari){
      const p=(u,v)=>pt(b,x+u*leveys/2,y+v*korkeus/2,z);
      s.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),vari,b.z);
    }

    // Sokkelin yläpinta on 44 cm lattiasta. Päädyt ja lappeet sulkevat
    // painuneenkin osan. Harja on x-suunnassa.
    s.box(at0,0,-.8,0,2*w,2.48,2*d,raunio?tuhka:wall.stone);
    // Kaukana painuma erottuu taitteista ilman pellin paksuutta.
    const ohut=kauko&&raunio,paksuus=ohut?0:.22,ylitys=ohut?0:.36;
    const r=5.02-paksuus,nousu=1.15;
    for(const e of [-1,1]){
      const x=e*w,n=[e,0,0];
      s.quad([x,.44,-d],[x,.44,d],[x,r,d],[x,r,-d],pelti,n);
      s.tri([x,r,-d],[x,r,d],[x,r+nousu,0],pelti,n);
    }
    const tuolit=raunio?[[-w,0],[.5,0],[4.5,-1.62],[w,0]]:[[-w,0],[w,0]];
    const reuna=d+ylitys,kulmakerroin=nousu/d;
    for(let i=1;i<tuolit.length;i++){
      const [x,a]=tuolit[i-1],[u,b]=tuolit[i];
      for(const e of [-1,1]){
        const n=[0,0,e],z=e*d;
        s.quad([x,.44,z],[u,.44,z],[u,r+b,z],[x,r+a,z],pelti,n);
        const A=[x,r+a-ylitys*kulmakerroin,e*reuna],B=[u,r+b-ylitys*kulmakerroin,e*reuna];
        const C=[u,r+nousu+b,0],D=[x,r+nousu+a,0],up=[0,paksuus,0];
        const normaali=unit([(a-b)/(u-x),1,e*kulmakerroin]);
        s.quad(add(A,up),add(B,up),add(C,up),add(D,up),katto,normaali);
        if(ohut)continue;
        s.quad(A,B,add(B,up),add(A,up),katto,n);
        s.quad(A,B,C,D,wall.dark,mul(normaali,-1));
        for(const [p,q] of [[A,D],[B,C]])if(abs(p[0])===w)
          s.quad(p,q,add(q,up),add(p,up),lista,[sign(p[0]),0,0]);
        if(!kauko&&!raunio)for(const t of [.25,.5,.75]){
          const p=mix(A,D,t),q=mix(B,C,t);
          s.box(at0,0,p[1]+.23,p[2],q[0]-p[0],.05,.08,wall.dark);
        }
      }
    }

    // Korotettu kattoikkuna. Toisen puoliskon lasit ja hattu ovat
    // romahtaneet alapuolisen lappeen mukana.
    const vasen=-4.9,oikea=raunio ? .5 : 4.7,ruutuja=raunio?3:6;
    const keski=(vasen+oikea)/2,pituus=oikea-vasen;
    s.box(at0,keski,h-.88,0,pituus,1.26,2.24,raunio?hiili:wall.metal);
    s.box(at0,keski,h-.14,0,pituus+.58,.28,2.88,katto);
    for(const k of [0,2]){
      const sivu=face(k,w,1.12),x=k?-keski:keski;
      levy(sivu,x,h-.73,.02,pituus-.34,.68,lasi);
      if(!kauko)for(let j=1;j<ruutuja;j++)
        s.box(sivu,x-pituus/2+j*pituus/ruutuja,h-.73,.04,.12,.76,.10,lista);
    }
    if(raunio&&!kauko){
      const vino=turn(basis([2.53,5.48,0]),0,0,-.385);
      s.box(vino,0,0,0,4.23,.32,2.75,ruoste);
      for(const x of [1.32,2.85])for(const z of [-1,1])
        s.box(turn(basis([x,6.12-(x-.5)*.405,z]),0,0,-.27),0,0,0,.15,1.43,.16,hiili);
    }

    // Korkeat sivuikkunat sekä etuseinän pieni toimisto.
    for(const k of [1,3]){
      const sivu=face(k,w,d);
      if(!kauko)for(const x of [-3.4,-1.7,0,1.7,3.4])
        levy(sivu,x,1.53,.022,.05,2.18,sauma);
      for(const x of [-3.4,0,3.4]){
        if(!kauko&&!raunio)windowOn(s,sivu,x,3.28,2.65,1.03);
        else levy(sivu,x,3.28,.04,2.65,1.03,lasi);
      }
    }
    if(!kauko&&!raunio)windowOn(s,f,4.25,1.95,3.86,1.15);
    else levy(f,4.25,1.95,.04,3.86,1.15,lasi);

    // Kiinni oleva nosto-ovi ja erillinen käyntiovi.
    for(const [x,leveys,korkeus] of [[-3.48,4.72,3.97],[.48,1.18,2.3]]){
      if(!kauko)levy(f,x,korkeus/2+.065,.04,leveys+.32,korkeus+.13,lista);
      levy(f,x,korkeus/2,.085,leveys,korkeus,ovi);
    }
    if(!kauko){
      for(const y of [.8,1.6,2.4,3.2])levy(f,-3.48,y,.105,4.72,.056,katto);
      for(const x of [-4.94,-3.48,-2.02])levy(f,x,2.8,.11,1.14,.42,lasi);
      levy(f,.48,1.68,.105,.76,.68,lasi);
      s.box(f,.86,1.02,.135,.27,.075,.09,wall.metal);
      // Peltien pystysaumat ja syöksytorvet. Etukulman alapää on vääntynyt.
      for(const k of [0,2]){
        const seinä=face(k,w,d);
        for(let i=-5;i<=5;i++){
          const x=i*1.22;
          const y=raunio?3.1:4.75;
          levy(seinä,x,(y+.44)/2,.019,.055,y-.44,sauma);
        }
        if(!raunio)for(const x of [-6.68,6.68]){
          const vino=!k&&x>0;
          s.box(seinä,x,vino?2.99:2.55,.09,.16,vino?3.55:4.38,.19,wall.metal);
          if(vino)s.box(turn(shift(seinä,x-.14,.8,.09),0,0,-.32),0,0,0,.16,.96,.19,wall.metal);
        }
      }
      if(!raunio){
        s.box(f,.48,2.78,.15,1.1,.23,.32,katto);
        levy(f,.48,2.76,.35,.91,.12,wall.lit);
        for(const x of [-6.1,-.86])s.box(f,x,.5,.16,.19,1,.28,0xd8b36a);
      }else{
        for(const [y,a] of [[1.82,.17],[2.16,-.09]])
          s.box(turn(shift(f,4.25,y,.12),0,0,a),0,0,0,4.3,.24,.085,wall.board);
        // Muutama palojälki seuraa taitosta, ei aukkoja ulkoseinään.
        const noki=tint(pelti,hiili,.7);
        for(const [x,pituus] of [[2.24,1.18],[2.65,.67],[3.32,.93],[4.12,.52]]){
          const y=r-(x-.5)*.405;
          s.tri([x-.19,y+.07,d+.03],[x+.14,y-.06,d+.03],[x-.13,y-pituus,d+.03],noki,Z);
        }
        levy(f,-3.48,.35,.115,4.72,.7,tint(ovi,tuhka,.54));
      }
    }
    return [model(s,1)];
  };
}
mallit.varasto={nyky:varasto('nyky'),tuleva:varasto('tuleva')};
