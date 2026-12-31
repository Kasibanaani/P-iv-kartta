// Ratapihan rakennukset. Sama väritys, rakenne ja vauriot molemmille etäisyyksille.
function ratapiha(nimi,piirra){
  function aika(a){
    return sheet=>{
      const s=sheet(),kauko=sheet===plainSheet,vanha=a==='tuleva';
      const [w,d,h]=Maa.sarjat['rautatie/'+nimi][a].mitat;
      const hiili=0x373249,lista=vanha?0xbaab99:wall.white;
      const maali=c=>vanha?tint(c,0x675367,.45):c;

      // Leveydet ja syvyydet rungolle puolimittana, korkeudet maanpinnasta.
      function runko(u,v,y,c,sokkeli=.44){
        s.box(at0,0,(sokkeli-2)/2,0,2*u+.08,sokkeli+2,2*v+.08,wall.stone2);
        s.box(at0,0,(y+sokkeli)/2,0,2*u,y-sokkeli,2*v,c);
      }
      function levy(f,x,y,l,k,c,z=.04){
        s.quad(pt(f,x-l/2,y-k/2,z),pt(f,x+l/2,y-k/2,z),
          pt(f,x+l/2,y+k/2,z),pt(f,x-l/2,y+k/2,z),c,f.z);
      }
      function ikkuna(f,x,y,l,k,rikki=false){
        if(!kauko&&!rikki)windowOn(s,f,x,y,l,k,0,lista);
        else{
          if(!vanha)levy(f,x,y,l+.24,k+.24,lista,.02);
          levy(f,x,y,l,k,rikki?hiili:wall.glass,.06);
          if(!kauko)levy(turn(shift(f,x,y,.08),0,0,.46),0,0,l+.4,.18,wall.board);
        }
      }
      function ovi(f,x,c){
        levy(f,x,1.34,1.5,2.48,lista);
        levy(f,x,1.28,1.23,2.36,c,.07);
        if(!kauko){
          levy(f,x,1.89,.87,.8,vanha?hiili:wall.glass,.09);
          s.box(f,x-.44,1.06,.13,.22,.07,.12,wall.metal);
          s.box(f,x,.09,.2,1.64,.24,.45,wall.stone);
        }
      }

      // Lape kahden vaakasuoran reunan välillä. Myös peltien alta näkyy tumma laudoitus.
      function lape(x1,x2,z1,z2,y1,y2,c){
        const a=[x1,y1,z1],b=[x2,y1,z1],p=[x2,y2,z2],q=[x1,y2,z2];
        const n=unit([0,abs(z2-z1),sign(z1-z2)*(y2-y1)]),alas=v=>sub(v,[0,.18,0]);
        s.quad(a,b,p,q,c,n);
        s.quad(alas(a),alas(b),alas(p),alas(q),hiili,mul(n,-1));
        s.quad(a,b,alas(b),alas(a),wall.dark,[0,0,sign(z1-z2)]);
        for(const [u,v,e] of [[a,q,-1],[b,p,1]])
          s.quad(u,v,alas(v),alas(u),lista,[e,0,0]);
        if(!kauko)for(let x=x1+.65;x<x2-.25;x+=1.18){
          const u=[x,y1,z1],v=[x,y2,z2];
          const pituus=hypot(...sub(v,u));
          s.box(bone(u,v,n),0,pituus/2,-.017,.05,pituus-.16,.05,wall.roof);
        }
      }

      // Eri puolilla seinää köynnös haarautuu eri suuntaan. Negatiivinen
      // korkeus valuttaa kasvun räystäältä alas. Sama siluetti näkyy kaukaa.
      function kasvu(f,x,y,l,k){
        if(!vanha)return;
        const suunta=x<0?-1:1,leveys=abs(k)>3?.37:.26;
        const p=(a,b,z=.16)=>pt(f,x+suunta*l*a,y+k*b,z);
        s.quad(p(-leveys,0),p(.45,0),p(.13,.69),p(-.32,.48),0x457345,f.z);
        s.tri(p(-.32,.48),p(.13,.69),p(-leveys,1),0x719442,f.z);
        if(kauko)return;
        const ryhmat=[[-.14,.24,.32],[.18,.44,.22],[-.17,.58,.24],[-.25,.88,.14],[.06,.1,.36]];
        for(const [a,b,r] of ryhmat){
          const u=p(a-r,b,.19),v=p(a+r,b+.04,.19),t=p(a-.06,b+.12,.21),m=p(a+.04,b+.03,.32);
          s.tri(u,m,t,0x97b951,f.z);s.tri(t,m,v,0x719442,f.z);
          s.quad(u,p(a-r*.42,b-.11,.23),v,m,0x457345,f.z);
        }
        s.tri(p(.07,.54,.21),p(.23,.41,.21),p(.39,.75,.21),0x719442,f.z);
        s.tri(p(.14,.59,.23),p(.35,.76,.23),p(.43,.62,.23),0x97b951,f.z);
      }

      // Painuneen katon saumasta noussut taimi.
      function taimi(x,y,z,k){
        if(!vanha||kauko)return;
        const p=(a,b,c)=>[x+a*k,y+b*k,z+c*k];
        s.tube(p(0,-.16,0),p(.12,.78,0),.05,wall.board,.025,4);
        for(const [a,b,c,r] of [[-.17,.48,0,.29],[.29,.63,.06,.32],[.09,.79,-.09,.21]]){
          const reuna=i=>p(a+r*cos(i*TAU/4),b,c+r*sin(i*TAU/4));
          for(let i=0;i<4;i++){
            s.tri(reuna(i+1),reuna(i),p(a,b+r,c),i%2?0x719442:0x97b951);
            s.tri(reuna(i),reuna(i+1),p(a,b-.64*r,c),0x457345);
          }
        }
      }
      piirra({s,w,d,h,kauko,vanha,hiili,lista,maali,runko,levy,ikkuna,ovi,lape,kasvu,taimi});
      return [model(s,1)];
    };
  }
  mallit[nimi]={nyky:aika('nyky'),tuleva:aika('tuleva')};
}
