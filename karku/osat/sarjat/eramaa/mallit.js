  // Eräkämppä. Sama salvos, ovi ja piipun paikka säilyvät kummassakin ajassa.
  function kamppa(sheet,aika){
    const s=sheet(),tuhka=aika==='tuleva',lahi=sheet!==plainSheet;
    const [hw,hd,h]=Maa.sarjat['eramaa/kamppa'][aika].mitat;
    const w=hw-.26,d=hd-.26,sokkeli=.26,raystas=2.86,harja=4.18;
    const hiili=0x373249,hirsi=tuhka?0x66546a:tint(wall.wood,wall.board,.28);
    const paa=tuhka?wall.stone2:tint(wall.board,wall.white,.32);
    const lista=tuhka?wall.board:tint(wall.white,wall.board,.24);
    const katto=tuhka?wall.tar:tint(0x24504d,0x3f6f52,.56);
    const ovi=tuhka?tint(wall.red,hiili,.55):wall.red;

    // Yhtenäinen runko jää näkyviin myös kaukana. Pitkänurkissa päätyhirret
    // ja sivuhirret ulottuvat vuorotellen toistensa ohi.
    s.box(at0,0,sokkeli-1,0,2*w+.12,2,2*d+.12,wall.stone2);
    s.box(at0,0,(sokkeli+raystas)/2,0,2*w,raystas-sokkeli,2*d,hirsi);
    for(const e of [-1,1])s.tri([-w,raystas,e*d],[w,raystas,e*d],[0,harja,e*d],hirsi,[0,0,e]);
    if(lahi){
      const korkeus=(raystas-sokkeli)/8,sauma=tuhka?hiili:tint(hirsi,wall.dark,.48);
      for(const k of [0,1,2,3]){
        const b=face(k,w,d),r=k%2?d:w;
        for(let i=1;i<8;i++){
          const y=sokkeli+i*korkeus;
          s.quad(pt(b,-r,y,.01),pt(b,r,y,.01),pt(b,r,y+.03,.01),pt(b,-r,y+.03,.01),sauma,b.z);
        }
      }
      for(let i=0;i<8;i++){
        const y=sokkeli+(i+.5)*korkeus;
        for(const e of [-1,1])for(const j of [-1,1]){
          const c=tuhka&&i>4&&e===1&&j===1?hiili:paa;
          if(i%2)s.box(at0,e*(w-.08),y,j*d,.3,korkeus-.02,.52,c);
          else s.box(at0,e*w,y,j*(d-.08),.52,korkeus-.02,.3,c);
        }
      }
    }

    // Sammalenvihreä huopa ja vaaleat tuulilaudat. Tuhkatuulessa toiselta
    // lappeelta on palanut eturäystäs. Hiiltyneet kattolaudat jäävät näkyviin.
    const kulma=atan((harja-raystas)/w),pituus=(w+.52)/cos(kulma);
    for(const e of [-1,1]){
      const lape=turn(basis([0,harja,0]),0,0,-e*kulma);
      const palanut=tuhka&&e===1,etu=d+(palanut?.06:.69),taka=d+.46;
      s.box(lape,e*pituus/2,.132,(etu-taka)/2,pituus,.27,etu+taka,katto);
      for(const z of [-taka,etu]){
        if(palanut&&z===etu)continue;
        s.box(lape,e*(pituus-.1)/2,.13,z,pituus+.18,.26,.12,lista);
      }
      if(palanut&&lahi){
        const leveys=pituus/8;
        for(const [i,uloke,kallistus] of [[0,.56,0],[1,.36,-.18],[3,.66,-.76],[6,.32,-.24],[7,.55,-.12]]){
          const lauta=turn(shift(lape,(i+.5)*leveys,.11,etu-.05),0,kallistus);
          s.box(lauta,0,0,uloke/2,leveys-.02,.21,uloke,hiili);
        }
      }
    }
    s.box(at0,0,harja+.26,.12,.32,.16,2*d+1.24,wall.dark);
    const piippu=tuhka?0x88473e:wall.red;
    // Piippu säilyttää korkeuden myös kaukomallissa, jossa ohut laatikko putoaisi pois.
    const reuna=[[1.25,-.73],[1.83,-.73],[1.83,-.15],[1.25,-.15]];
    for(let i=0;i<4;i++){
      const [x,z]=reuna[i],[u,v]=reuna[(i+1)%4];
      s.quad([x,3.18,z],[x,h,z],[u,h,v],[u,3.18,v],piippu);
    }
    s.quad(...reuna.map(([x,z])=>[x,h,z]),wall.dark,Y);
    if(!tuhka)s.box(at0,1.54,h-.09,-.44,.78,.16,.78,wall.tar);
    else s.box(at0,1.54,h-.12,-.44,.60,.21,.6,hiili);

    const f=face(0,w,d);
    if(tuhka&&lahi){
      // Noki jatkuu rikkoutuneelta lappeelta oven vieressä oleviin hirsiin.
      const jaljet=[[.16,.06],[.72,.38],[.94,.27],[1.27,.72],[1.58,.53],[2.09,.92],[2.31,.75],[2.58,1.31],[w,.88]];
      const piste=([x,pudotus],alas)=>pt(f,x,harja-x*(harja-raystas)/w-(alas?pudotus:0),.006);
      for(let i=1;i<jaljet.length;i++){
        const a=jaljet[i-1],b=jaljet[i];
        s.quad(piste(a,false),piste(b,false),piste(b,true),piste(a,true),hiili,f.z);
      }
    }
    s.box(f,1.24,1.39,.06,1.48,2.38,.14,lista);
    s.quad(pt(f,.65,.23,.15),pt(f,1.83,.23,.15),pt(f,1.83,2.45,.15),pt(f,.65,2.45,.15),ovi,f.z);
    for(const y of [.57,2.07])s.box(f,1.55,y,.166,.58,.095,.04,wall.dark);
    s.box(f,.82,1.35,.2,.1,.32,.085,wall.dark);
    s.box(f,1.24,.115,.08,1.66,.25,.36,wall.stone);
    for(const [k,x] of [[0,-1.06],[1,-.28],[2,.54]]){
      const b=face(k,w,d);
      windowOn(s,b,x,1.69,1.26,.98,tuhka?(k===0?2:0):(k===0?1:0),lista);
      if(!tuhka||k!==0)s.box(b,x,1.69,.112,1.26,.064,.03,lista);
      s.box(turn(shift(b,x,1.07,.08),0,0,k===0?-.035:0),0,0,0,1.68,.09,.26,paa);
    }
    return [model(s,1)];
  }
  mallit.kamppa={nyky:sheet=>kamppa(sheet,'nyky'),tuleva:sheet=>kamppa(sheet,'tuleva')};
