// Matala odotussalisiipi kummallakin puolella korkeampaa kellopäätyä.
function asema(aika){
  return sheet=>{
    const s=sheet(),kauko=sheet===plainSheet,raunio=aika==='tuleva';
    const [w,d,h]=Maa.sarjat['rautatie/asema'][aika].mitat;
    const runko=w-.4,paaty=2.55,syvyys=3.8,ovi=d-.45;
    const hiili=0x373249,savu=0x66546a,ruoste=0xa94b35;
    const maali=raunio?tint(0xfdd490,ruoste,.48):0xd8b36a;
    const lista=raunio?tint(wall.white,savu,.43):wall.white;
    const katto=raunio?hiili:wall.roof,vihrea=raunio?hiili:0x2f6a66;

    // Lappeen alapinta, pinta, otsa ja vaaleat tuulilaudat.
    function lape(f,x1,x2,z,y,korkeus){
      const a=pt(f,x1,y,z),b=pt(f,x2,y,z),c=pt(f,x2,korkeus,0),e=pt(f,x1,korkeus,0);
      const n=unit(vec(f,0,z,korkeus-y)),ylos=p=>add(p,[0,.22,0]);
      s.quad(a,b,c,e,hiili,mul(n,-1));
      s.quad(ylos(a),ylos(b),ylos(c),ylos(e),katto,n);
      s.quad(a,b,ylos(b),ylos(a),wall.dark,f.z);
      for(const [u,v,k] of [[a,e,-1],[b,c,1]])
        s.quad(u,v,ylos(v),ylos(u),lista,mul(f.x,k));
      if(!kauko)for(let x=x1+.85;x<x2-.2;x+=1.35){
        const p=pt(f,x,y+.22,z),q=pt(f,x,korkeus+.22,0);
        const l=hypot(...sub(p,q));
        s.box(bone(p,q,n),0,l/2,0,.055,l-.10,.05,wall.dark);
      }
    }

    // Kello erottuu myös kaukomallissa. Vain lähikuvassa tuntimerkit ja viisarit.
    function kello(f){
      const keski=shift(f,0,5.58,.04),n=kauko?10:20;
      for(const [r,z,vari] of [[1.04,.04,hiili],[.88,.08,raunio?0xfdd490:lista]]){
        const reuna=i=>pt(keski,r*cos(i*TAU/n),r*sin(i*TAU/n),z);
        for(let i=0;i<n;i++)s.tri(pt(keski,0,0,z),reuna(i),reuna(i+1),vari,f.z);
      }
      if(kauko)return;
      s.tube(keski.o,pt(keski,0,0,.04),1.04,hiili,1.04,n);
      for(let i=0;i<12;i++)
        s.box(turn(keski,0,0,i*TAU/12),0,.74,.1,.07,i%3?.1:.2,.03,hiili);
      for(const [r,l] of [[-.95,.5],[1.04,.67]])
        s.box(turn(keski,0,0,r),0,l/2,.13,.105,l+.12,.04,hiili);
      if(raunio){
        const p=(x,y)=>pt(keski,x,y,.15);
        s.quad(p(-.8,-.4),p(-.38,-.8),p(-.45,-.58),p(-.28,-.32),hiili,f.z);
        s.tri(p(-.43,-.39),p(-.28,-.32),p(-.1,-.07),hiili,f.z);
      }
    }

    function ikkuna(f,x,rikki=false,valo=false){
      if(rikki){
        s.quad(pt(f,x-.64,1,.05),pt(f,x+.64,1,.05),pt(f,x+.64,3.2,.05),pt(f,x-.64,3.2,.05),hiili,f.z);
        s.box(turn(shift(f,x,2.1,.09),0,0,.7),0,0,0,1.8,.22,.07,savu);
      }else windowOn(s,f,x,2.1,1.16,1.94,valo?1:0,lista);
      if(!kauko)s.box(f,x,3.29,.07,1.62,.14,.16,rikki?hiili:lista);
    }
    function sisaan(f,etu){
      s.box(f,0,1.91,.04,2.88,3.1,.12,lista);
      for(const e of [-1,1]){
        const q=shift(f,e*.63,2.48,.16);
        s.quad(pt(q,-.61,-2.06,0),pt(q,.61,-2.06,0),pt(q,.61,.84,0),pt(q,-.61,.84,0),vihrea,f.z);
        s.quad(pt(q,-.49,-.65,.018),pt(q,.49,-.65,.018),pt(q,.49,.65,.018),pt(q,-.49,.65,.018),raunio?wall.dark:wall.glass,f.z);
        s.box(q,0,.22,.041,1.18,.11,.04,vihrea);
        s.box(q,-e*.47,-.96,.04,.06,.36,.06,lista);
      }
      s.box(f,0,3.58,.12,3.27,.22,.31,vihrea);
      s.box(f,0,.21,.2,3.22,.42,.49,wall.stone2);
      // Seinän aikataulukaappi, ei nimeä eikä tekstiä.
      if(etu&&!kauko){
        const taulu=turn(shift(f,-1.94,1.89,.08),0,0,raunio?-.18:.035);
        s.box(taulu,0,0,0,.78,1.16,.14,vihrea);
        s.box(taulu,0,0,.074,.62,.98,.025,raunio?savu:lista);
        if(!raunio)for(const y of [.28,.08,-.12,-.32])
          s.box(taulu,0,y,.10,.46,.057,.02,wall.glass);
      }
      if(raunio)for(const r of [-.21,.12])
        s.box(turn(shift(f,0,1.98+r*2,.23),0,0,r),0,0,0,3.1,.27,.07,wall.wood);
      kello(f);
    }

    // Kivijalka, yhtenäinen suljettu runko sekä poikittainen keskiosa.
    s.box(at0,0,-1.34,0,2*runko+.12,3.6,2*syvyys+.12,wall.stone2);
    s.box(at0,0,2.25,0,2*runko,3.6,2*syvyys,maali);
    s.box(at0,0,-1.35,0,2*paaty+.12,3.6,2*ovi+.12,wall.stone2);
    s.box(at0,0,3.15,0,2*paaty,5.42,2*ovi,maali);
    for(const k of [0,2]){
      const f=face(k,runko,syvyys),g=face(k,paaty,ovi),e=k?-1:1;
      s.tri(pt(g,-paaty,5.86,0),pt(g,paaty,5.86,0),pt(g,0,h-.22,0),maali,g.z);
      for(const puoli of [-1,1]){
        const rikki=raunio&&puoli===e;
        for(const x of [3.96,6.34,8.72])
          ikkuna(f,puoli*x,rikki&&x>4,!raunio&&puoli===-1&&x===3.96);
        s.box(f,puoli*runko,2.22,0,.26,3.6,.26,rikki?hiili:lista);
        s.box(g,puoli*paaty,3.14,0,.27,5.42,.27,lista);
      }
      s.box(f,0,.64,.04,2*runko,.15,.13,lista);
      s.box(g,0,4,.04,2*paaty,.17,.13,lista);
      sisaan(g,k===0);
    }

    for(const k of [1,3]){
      const f=face(k,runko,syvyys);
      lape(face(k,0,0),-d,d,paaty+.32,5.63,h-.22);
      if(!raunio||k===3){
        s.tri(pt(f,-syvyys,4.05,0),pt(f,syvyys,4.05,0),pt(f,0,5.38,0),maali,f.z);
        s.box(f,0,4.49,.045,1.08,.56,.11,vihrea);
      }
      for(const x of [-1.57,1.57])ikkuna(f,x,raunio&&k===1);
      s.box(f,0,.64,.04,2*syvyys,.15,.13,lista);
      const e=k===1?1:-1;
      if(raunio&&e===1)continue;
      for(const puoli of [0,2]){
        const suunta=puoli?-e:e;
        lape(face(puoli,0,0),suunta>0?paaty:-w,suunta>0?w:-paaty,4.22,3.90,5.38);
      }
      s.box(at0,e*6.28,5.63,-.58,.83,2.38,.83,ruoste);
      s.box(at0,e*6.28,6.83,-.58,1.06,.22,1.06,katto);
    }

    // Sortuneen siiven kattotuolit lyhenevät päätyä kohti. Välipohja pysyy ummessa.
    if(raunio){
      s.box(at0,6.31,4.04,0,7.58,.23,7.8,hiili);
      for(const [x,pituus] of [[3.46,1],[5.01,.66],[6.68,.34],[8.93,.21]]){
        for(const e of [-1,1]){
          const a=[x,4.07,e*4.12],b=[x,4.07+1.35*pituus,e*4.12*(1-pituus)];
          const l=hypot(...sub(b,a)),f=bone(a,b,X);
          if(kauko)s.quad(pt(f,-.13,0,0),pt(f,.13,0,0),pt(f,.13,l,0),pt(f,-.13,l,0),hiili,f.z);
          else s.box(f,0,l/2,0,.24,l,.26,hiili);
        }
      }
      for(const k of [0,2]){
        const f=face(k,runko,syvyys),e=k?-1:1;
        const p=(x,y)=>pt(f,e*x,y,.022);
        s.quad(p(4.5,4.05),p(6.8,2.59),p(10,1.49),p(10,4.05),savu,f.z);
        if(!kauko){
          s.tri(p(6.8,2.59),p(7.33,1.47),p(8.32,2.07),savu,f.z);
          s.tri(p(7.01,2.03),p(7.19,.97),p(7.56,1.67),savu,f.z);
          s.tri(p(9.12,1.78),p(10,1.49),p(10,.47),savu,f.z);
        }
      }
      s.box(turn(basis([7.24,4.43,-1.34]),.09,-.13,-.09),0,0,0,4.95,.18,4.17,tint(ruoste,savu,.57));
    }
    return [model(s,1)];
  };
}
mallit.asema={nyky:asema('nyky'),tuleva:asema('tuleva')};
