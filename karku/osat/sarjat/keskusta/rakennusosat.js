// Yksi arkki taloa kohti. Pinta on 16 cm sokkelin sisällä listoja varten.
function rakenna(nimi,resepti){
  const tee=aika=>arkki=>{
    const [leveys,syvyys,h]=Maa.sarjat['keskusta/'+nimi][aika].mitat;
    const s=arkki(),w=leveys-.16,d=syvyys-.16;
    const lahikuva=arkki!==plainSheet,vanha=aika==='tuleva';
    const maali=c=>vanha?tint(c,0x54465a,.32):c;
    const lista=maali(wall.white),lasi=vanha?0x292539:wall.glass;
    const [etu,oikea,taka,vasen]=[0,1,2,3].map(i=>face(i,w,d));
    const sivut=[oikea,vasen],julkisivut=[etu,taka];
    function runko(y,c){
      s.box(at0,0,-.92,0,2*leveys,2.56,2*syvyys,wall.stone2);
      s.box(at0,0,(y+.36)/2,0,2*w,y-.36,2*d,maali(c));
    }
    function ruutu(f,x,y,l,k,vari=lasi,z=.085){
      const p=(a,b)=>pt(f,x+a*l/2,y+b*k/2,z);
      s.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),vari,f.z);
    }
    function ovi(f,x,c,l=1.28,pari=false){
      s.box(f,x,1.46,.02,l+.25,2.52,.12,lista);
      ruutu(f,x,1.44,l,2.32,maali(c),.09);
      for(const u of pari?[-l*.25,l*.25]:[0]){
        const a=x+u;
        ruutu(f,a,1.82,(pari?l/2:l)-.2,1.28,lasi,.11);
        s.box(f,a+(pari?-u*.71:l*.32),1.23,.14,.065,.44,.04,lista);
      }
      if(pari)s.box(f,x,1.44,.12,.045,2.3,.05,wall.dark);
      s.box(f,x,.145,.04,l+.54,.29,.44,wall.stone);
    }
    function laudat(f,x,y,l,kierto){
      s.box(turn(shift(f,x,y,.17),0,0,kierto),0,0,0,l,.23,.065,wall.board);
    }
    function nayte(f,x,y,l,k,kehys,osat=2,valaistu=false){
      s.box(f,x,y,.015,l+.22,k+.21,.12,kehys);
      ruutu(f,x,y,l,k,valaistu&&!vanha?wall.lit:lasi);
      if(lahikuva){
        if(!vanha&&!valaistu){
          const p=(u,v)=>pt(f,x+u*l,y+v*k,.093);
          s.quad(p(-.35,-.5),p(-.24,-.5),p(.08,.5),p(-.03,.5),tint(lasi,wall.metal,.45),f.z);
        }
        for(let i=1;i<osat;i++)s.box(f,x-l/2+l*i/osat,y,.112,.082,k,.052,kehys);
        s.box(f,x,y-k/2-.1,.09,l+.36,.13,.18,kehys);
      }
    }
    function kasvu(f,x,y,dx,dy,r){
      if(vanha)koynnos(s,lahikuva,f,x,y,dx,dy,r);
    }
    resepti({s,w,d,h,etu,taka,sivut,julkisivut,vanha,lahikuva,maali,lista,lasi,
      runko,ruutu,ovi,laudat,nayte,kasvu});
    return [model(s,1)];
  };
  mallit[nimi]={nyky:tee('nyky'),tuleva:tee('tuleva')};
}

// R2:n elävät vihreät. Peittävä lehtimassa näkyy kauas, erilliset
// taitetut lehdet ja sivuversot vasta läheltä. Ei satunnaislukujonon käyttöä.
function koynnos(s,lahella,f,x,y,dx,dy,r){
  const tyvi=0x174b40,lehti=0x309a42,karki=0x8bc641;
  const syvyys=.008*sin(x);
  const piste=(u,v,z=.18)=>pt(f,x+u,y+v,z+syvyys);
  if(!lahella){
    if(hypot(dx,dy)>1.4)s.tri(piste(-r,0),piste(r,0),piste(dx,dy),tyvi,f.z);
    return;
  }
  const n=Math.ceil(hypot(dx,dy)*(2.54+.49*sin(x)));
  let a=piste(-r,0),b=piste(r,0);
  for(let i=1;i<=n;i++){
    const t=i/n,k=sin(3.7*i+x),u=t*dx+.28*r*k,v=t*dy,m=r*(1-.69*t);
    const c=piste(u-m*.61,v),e=piste(u+m*.61,v);
    s.quad(a,b,e,c,tint(tyvi,lehti,.26+.18*k),f.z);
    for(const j of [-1,1]){
      const q=sin(2.58*i+j+x),l=j*m*(1.07+.39*q),rise=(.61*q+.25)*m;
      const o=v-dy/n*(.46+.22*j),p=piste(u,o,.19),tip=piste(u+l,o+rise,.215);
      s.tri(p,piste(u+l*.48,o+rise*.5+.31*m,.255),tip,tint(lehti,karki,.5+.42*j*k),unit(vec(f,j*.4,.85,1)));
      s.tri(p,tip,piste(u+l*.43,o+rise*.5-.39*m,.227),tint(tyvi,lehti,.56+.28*q),f.z);
    }
    a=c;b=e;
  }
}

// Aumakaton harjan puolipituus voi olla nolla, jolloin syntyy pyramidikatto.
function auma(s,w,d,y,h,harja,vari){
  s.box(at0,0,y-.09,0,2*w,.18,2*d,wall.roof);
  for(const e of [-1,1]){
    const p=[-w,y,e*d],q=[w,y,e*d],k=[harja,h,0],v=[-harja,h,0];
    const n=unit([0,d,e*(h-y)]);
    if(harja)s.quad(p,q,k,v,vari,n);
    else s.tri(p,q,k,vari,n);
    s.tri([e*w,y,-d],[e*w,y,d],[e*harja,h,0],vari,unit([e*(h-y),w-harja,0]));
  }
}
