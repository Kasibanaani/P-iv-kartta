// Avolato ja piha. Molempien aikojen ovet ovat samalla läpiajolinjalla.
// Paikallinen +z osoittaa pihalle. Maa jatkuu ovien läpi ilman kynnystä.
function avolato(sheet, raunio){
  const s=sheet(),far=sheet===plainSheet;
  const w=6.8,d=8,z0=-3,ovi=3,seina=.6,raystas=5.6;
  const hiili=0x373249,tuhka=0x66546a,tiili=0xa94b35,kupari=0xe58443,olki=0xfdd490;
  const punainen=raunio?tiili:0xb0463a,lista=raunio?olki:wall.white;
  const runko=raunio?hiili:wall.wood,kivi=raunio?tuhka:wall.stone;
  const talo=shift(at0,0,0,z0);
  function lauta(f,x,y,b,h,t,c){
    const p=(u,v)=>pt(f,x+u*b/2,y+v*h/2,t);
    s.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,f.z);
  }
  function vinopuu(f,x,y,a,b,t,paksuus,c){
    const v=turn(shift(f,(x+a)/2,(y+b)/2,t),0,0,atan2(b-y,a-x));
    lauta(v,0,0,hypot(a-x,b-y),paksuus,0,c);
  }
  // Kivijalka kulkee vain seinien kohdalla, ei aukkojen poikki.
  function seinama(f,x,b,h){
    const c=raunio?tint(tiili,tuhka,.38):punainen;
    if(far){
      lauta(f,x,(h-1.6)/2,b,h+1.6,0,c);
      for(const j of [-1,1]){
        const v=turn(shift(f,x+j*b/2,0,-seina/2),j*PI/2);
        lauta(v,0,(h-1.6)/2,seina,h+1.6,0,runko);
      }
      const q=(u,t)=>pt(f,x+u,h,t);
      s.quad(q(-b/2,0),q(b/2,0),q(b/2,-seina),q(-b/2,-seina),runko,Y);
      return;
    }
    s.box(f,x,(h-1.6)/2,-seina/2,b,h+1.6,seina,c);
    lauta(f,x,-.62,b,1.96,.008,kivi);
    lauta(f,x,-.62,b,1.96,-seina-.008,kivi);
    lauta(f,x,h-.115,b,.23,.012,runko);
    if(raunio){
      // Hiiltynyt, lohkeillut yläreuna erottuu myös sisältä.
      const p=(u,v)=>pt(f,x+u*b,h-v,-seina-.014);
      s.quad(p(-.5,.51),p(-.12,.16),p(.5,.27),p(.5,0),hiili,f.z);
      s.tri(p(-.5,0),p(-.5,.51),p(.5,0),hiili,f.z);
      s.tri(p(-.49,.1),p(-.45,min(h-.38,1.56)),p(-.26,.19),hiili,f.z);
    }
  }

  // Kaksilappeinen taitettu profiili. Myös lappeiden alapinnat näkyvät pihalta.
  if(!raunio){
    const profiili=[[w+.45,5.2],[4.1,8.0],[0,9.35]];
    for(const e of [-1,1])for(let i=0;i<2;i++){
      const [x,y]=profiili[i],[u,v]=profiili[i+1],n=unit([e*(v-y),x-u,0]);
      const p=(x,y,j)=>pt(talo,e*x,y,j*(d+.48));
      const a=p(x,y,-1),b=p(x,y,1),c=p(u,v,1),m=p(u,v,-1),up=[0,.25,0];
      s.quad(add(a,up),add(b,up),add(c,up),add(m,up),wall.roof2,n);
      if(!far){
        s.quad(a,b,c,m,wall.dark,mul(n,-1));
        for(const t of [.33,.66]){
          const q=(l,r,t)=>add(mix(l,r,t),[0,.265,0]);
          s.quad(q(a,m,t),q(b,c,t),q(b,c,t+.025),q(a,m,t+.025),wall.roof,n);
        }
      }
      if(!i)s.quad(a,b,add(b,up),add(a,up),wall.roof,[e,0,0]);
      for(const j of [-1,1]){
        const l=p(x,y,j),r=p(u,v,j);
        s.quad(l,r,add(r,up),add(l,up),lista,[0,0,j]);
      }
    }
  }

  for(const e of [-1,1]){
    const f=shift(face(e===1?0:2,w,d),0,0,e*z0);
    // Molemmat liukuovet ovat seinän päällä. Toisen ristikon tunnistaa vielä rauniossa.
    for(const j of [-1,1]){
      const x=j*(w+ovi)/2,h=raunio?(j<0?5.6:2.4):raystas;
      seinama(f,x,w-ovi,h);
      const ehja=!raunio||j<0;
      const korkeus=ehja?4.7:1.75,y=.22+korkeus/2;
      lauta(f,x,y,3.14,korkeus,.04,raunio?tint(tuhka,tiili,.36):0x8e362d);
      if(!far){
        for(const a of [-1,1]){
          lauta(f,x+1.51*a,y,.15,korkeus,.06,ehja?lista:hiili);
          lauta(f,x,y+(korkeus/2-.08)*a,3.14,.16,.07,ehja?lista:hiili);
        }
        lauta(f,j*(ovi+.1),h/2,.2,h,.08,runko);
        lauta(f,x-j*1.22,1.21,.12,.43,.095,raunio?hiili:wall.dark);
      }
      vinopuu(f,x-1.41,.4,x+1.41,korkeus+.04,.08,.17,lista);
      if(ehja)vinopuu(f,x+1.41,.4,x-1.41,korkeus+.04,.09,.17,lista);
      if(raunio&&!far){
        const q=(u,v)=>pt(f,x+u,v,.113);
        s.quad(q(-1.6,.18),q(-.73,.18),q(-1.1,.81),q(-1.6,1.37),hiili,f.z);
        s.tri(q(1.59,.18),q(.29,.18),q(1.59,.82),tuhka,f.z);
      }
    }
    const p=(x,y)=>pt(f,x,y,0);
    if(!raunio){
      if(far)lauta(f,0,5.4,2*ovi,.4,0,runko);
      else s.box(f,0,5.4,-seina/2,2*ovi,.4,seina,runko);
      s.quad(p(-w,raystas),p(w,raystas),p(4.1,8),p(-4.1,8),punainen,f.z);
      s.tri(p(-4.1,8),p(4.1,8),p(0,9.35),punainen,f.z);
      if(!far){
        lauta(f,0,5.34,2*w,.24,.085,wall.dark);
        lauta(f,0,5.45,2*w,.12,.10,lista);
        windowOn(s,f,0,6.91,1.53,1.44,0);
        for(const a of [-1,1])for(const x of [1.32,2.7,4.08]){
          const top=9.35-1.35*x/4.1;
          lauta(f,a*x,(top+raystas)/2,.095,top-raystas,.02,0x92382f);
        }
      }
    }else{
      // Yhdestä päädyn kulmasta jäi repaleinen kolmio. Ei palkkia kulkureitin ylle.
      if(e>0){
        s.quad(p(-w,5.6),p(-ovi,5.6),p(-4.18,6.13),p(-4.1,8),tuhka,f.z);
        s.tri(p(-4.1,8),p(-4.18,6.13),p(-3.75,7.08),hiili,f.z);
      }else vinopuu(f,-4.2,5.53,-4.17,7.9,.025,.32,hiili);
      vinopuu(f,-w+.14,5.5,-4.08,7.88,.055,.32,hiili);
      // Kattotuolin vinojalka on yhä kiinni seinän yläjuoksussa.
      const pala=shift(f,0,0,-4.76),karki=e>0?-3.51:-4.8;
      vinopuu(pala,-6.56,5.41,karki,e>0?7.53:6.64,0,.37,hiili);
      if(!far){
        vinopuu(f,-6.51,.39,-6.51,5.54,.11,.21,hiili);
        vinopuu(f,-6.69,5.69,-4.36,7.76,.11,.085,kupari);
        s.box(f,-6.45,5.51,-2.61,.38,.25,5.16,hiili);
        vinopuu(pala,-6.32,5.48,karki-.08,e>0?7.32:6.46,.018,.075,kupari);
        if(e>0)s.tri(p(-4.14,8),p(-4.1,7.4),p(-3.12,7.76),hiili,f.z);
        vinopuu(f,-6.42,5.39,-3.04,5.08,.14,.23,hiili);
        lauta(f,-4.5,5.21,1.53,.08,.155,kupari);
      }
    }
  }

  for(const e of [-1,1]){
    const f=shift(face(e===1?1:3,w,d),-e*z0,0,0),r=d-seina;
    if(raunio){
      // Toiselta pitkältä sivulta puuttuu keskimmäinen seinäkenttä kokonaan.
      seinama(f,-5,4.8,2.4);
      if(e<0){
        seinama(f,0,5.2,1.65);
        if(!far){
          // Romahtanut juoksu nojaa matalaan seinään, sisätila jää tyhjäksi.
          const a=pt(f,-2.36,1.56,-.3),b=pt(f,2.72,4.76,-.3),l=hypot(...sub(b,a));
          s.box(bone(a,b,f.z),0,l/2,0,.32,l,.31,hiili);
          vinopuu(f,-2.31,1.59,2.59,4.67,-.136,.055,kupari);
        }
      }
      seinama(f,5,4.8,5.6);
      const p=(x,y)=>pt(f,x,y,.018);
      s.quad(p(2.6,.38),p(4.4,.38),p(5.55,5.6),p(2.6,5.6),tuhka,f.z);
      if(!far){
        s.tri(p(4.7,5.6),p(5.3,1.8),p(6.6,5.6),hiili,f.z);
        s.tri(p(-6.9,2.4),p(-4.3,.51),p(-2.6,2.4),tuhka,f.z);
        // Katkenneet laudat, eri pituiset samassa rivissä.
        for(const [x,y,t] of [[-5.92,2.4,.74],[-5.47,2.4,.27],[-4.82,2.4,.51],[3.58,5.6,.57],[3.95,5.6,.98],[4.32,5.6,.42]]){
          const a=pt(f,x-.16,y,-.18),b=pt(f,x+.15,y,-.18),m=pt(f,x+.13,y+t,-.18);
          s.tri(a,b,m,hiili,f.z);
        }
        lauta(f,5.17,3.21,1.76,1.24,.04,tuhka);
        lauta(f,5.17,3.21,1.52,1,.06,hiili);
        vinopuu(f,4.36,2.68,6.17,2.36,.08,.12,kupari);
        lauta(f,2.81,2.8,.31,5.6,.03,hiili);
        lauta(f,3.43,3.12,.15,4.95,.03,hiili);
        vinopuu(f,4.98,5.43,3.37,2.25,.04,.17,hiili);
        vinopuu(f,-7.22,2.2,-4.04,1.04,.04,.22,runko);
        const j=shift(f,0,0,-seina-.03);
        vinopuu(j,2.92,.5,6.27,5.4,0,.24,hiili);
      }
    }else{
      seinama(f,0,2*r,raystas);
      if(!far){
        for(const x of [-4.8,0,4.8]){
          lauta(f,x,3.21,1.76,1.24,.04,lista);
          lauta(f,x,3.21,1.52,1,.06,wall.glass);
          lauta(f,x,3.21,.07,1,.08,lista);
        }
        for(const x of [-7.21,-2.4,2.4,7.21]){
          lauta(f,x,2.94,.18,5.14,.017,0x92382f);
          lauta(f,x,2.94,.26,5.14,-seina-.02,runko);
        }
        lauta(f,0,4.96,2*r,.21,-seina-.03,runko);
      }
    }
  }
  if(!raunio&&!far)for(const z of [-2.4,2.4]){
    s.box(talo,0,5.43,z,2*(w-seina),.36,.3,runko);
    for(const j of [-1,1])vinopuu(shift(talo,0,0,z),j*3.27,5.6,0,9.25,0,.24,runko);
  }

  // Aita ja sidottu olkipaali rajaavat pihan. Niiden ja seinien välistä mahtuu kiertämään.
  const aita=shift(face(1,5.9,0),-9,0,0);
  for(const j of [-1,1]){
    const h=raunio?(j<0?.84:1.32):1.47;
    if(far)lauta(aita,j*1.65,(h-1.6)/2,.3,h+1.6,0,runko);
    else s.box(aita,j*1.65,(h-1.6)/2,0,.3,h+1.6,.3,runko);
    if(!far)s.box(aita,j*1.65,h-.085,0,.32,.17,.32,raunio?tiili:lista);
  }
  for(const h of (raunio?[.53]:[.53,1.11])){
    if(far)lauta(aita,0,h,3.3,.24,0,runko);
    else s.box(aita,0,h,0,3.3,.24,.14,raunio?tuhka:wall.board);
  }
  if(raunio)vinopuu(aita,.15,.22,1.66,1.08,-.13,.22,hiili);

  const paali=shift(at0,-5.34,0,8.5);
  const h=raunio?.76:1.32;
  s.box(paali,0,(h-1.6)/2,0,2.46,h+1.6,1.48,raunio?tuhka:0xd19a48);
  for(const j of [-1,1]){
    const f=shift(paali,0,0,j*.752);
    if(!far)lauta(f,0,h*.81,2.46,h*.36,0,raunio?hiili:0xebb85c);
    if(!far)for(const x of [-.68,.68]){
      lauta(f,x,h/2,.095,h,.01*j,raunio?tiili:wall.wood);
      if(j>0)s.quad(pt(paali,x-.048,h+.01,-.74),pt(paali,x+.048,h+.01,-.74),
        pt(paali,x+.048,h+.01,.74),pt(paali,x-.048,h+.01,.74),raunio?tiili:wall.wood,Y);
    }
  }
  if(!far)for(const [x,z] of [[-6.57,9.3],[-4.23,9.35],[5.74,10.6],[6.16,7.46]]){
    for(const j of [-1,0,1]){
      const korkeus=(raunio?.24:.57)*(.8+.24*cos(x+j*2));
      s.tri([x+j*.1-.065,-.14,z],[x+j*.1+.065,-.14,z],[x+j*.29,korkeus,z+.1],
        raunio?hiili:j?0xc08c40:0xe3b454,Z);
    }
  }
  return [model(s,1)];
}

mallit.lato={
  nyky:sheet=>avolato(sheet,false),
  tuleva:sheet=>avolato(sheet,true)
};
