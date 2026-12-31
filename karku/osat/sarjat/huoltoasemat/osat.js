// Yksi pohja ja aukotus per rakennus. Geometria syntyy vasta näkyvälle tarkkuudelle.
function rakennus(nimi,piirra){
  function resepti(aika){
    return sheet=>{
      const s=sheet(),kauas=sheet===plainSheet,vanha=aika==='tuleva';
      const [w,d,h]=Maa.sarjat['huoltoasemat/'+nimi][aika].mitat;
      const hiili=0x373249,tuhka=0x66546a;
      const kulunut=c=>vanha?tint(c,tuhka,.42):c;
      const vaalea=kulunut(wall.white),tumma=vanha?hiili:wall.dark,lasi=vanha?0x34354e:wall.glass;
      const etu=face(0,w-.25,d-.25),sivu=face(1,w-.25,d-.25);
      const taka=face(2,w-.25,d-.25),paa=face(3,w-.25,d-.25);

      // Väripinnat säilyvät kaukaa, syvät karmit ja pellitykset vain läheltä.
      function pinta(f,x,y,z,l,k,c){
        const a=l/2,b=k/2;
        s.quad(pt(f,x-a,y-b,z),pt(f,x+a,y-b,z),pt(f,x+a,y+b,z),pt(f,x-a,y+b,z),c,f.z);
      }
      function kiekko(f,x,y,z,r,c,n=12){
        const p=i=>pt(f,x+r*cos(TAU*i/n),y+r*sin(TAU*i/n),z);
        for(let i=1;i<n-1;i++)s.tri(p(0),p(i),p(i+1),c,f.z);
      }
      function runko(y,c){
        s.box(at0,0,-1.4,0,2*w,2.96,2*d,vanha?tuhka:wall.stone2);
        s.box(at0,0,y/2,0,2*w-.5,y,2*d-.5,c);
        if(!kauas&&!vanha)s.box(at0,0,.21,0,2*w-.42,.39,2*d-.42,wall.stone2);
      }
      // Päädyn murtoviiva antaa sekä umpinaisen seinän että katon muodot.
      // Poikittaisena harja kulkee pitkän julkisivun suuntaan.
      function katto(profiili,vari,pelti,poikittain=false){
        const b=poikittain?face(1,0,0):at0,p=poikittain?w:d-.14,seina=(poikittain?w:d)-.25;
        const pohja=min(...profiili.map(q=>q[1]))-.21,reuna=(poikittain?d:w)-.25;
        runko(pohja,vari);
        for(let i=1;i<profiili.length;i++){
          const [x,y]=profiili[i-1],[u,v]=profiili[i],n=unit(vec(b,y-v,u-x,0));
          const a=pt(b,x,y,-p),c=pt(b,u,v,-p),e=pt(b,u,v,p),j=pt(b,x,y,p);
          s.quad(a,c,e,j,pelti,n);
          const l=max(x,-reuna),r=min(u,reuna);
          const y1=y+(v-y)*(l-x)/(u-x),y2=y+(v-y)*(r-x)/(u-x);
          // Myös eri korkeudelle päättyvien lappeiden alla seinä jatkuu peltiin.
          function sivuseina(x,y,n){
            const q=seina;
            s.quad(pt(b,x,pohja,-q),pt(b,x,pohja,q),pt(b,x,y,q),pt(b,x,y,-q),vari,n);
          }
          if(i===1)sivuseina(l,y1-.03,mul(b.x,-1));
          if(i===profiili.length-1)sivuseina(r,y2-.03,b.x);
          for(const sign of [-1,1]){
            const z=sign*(seina),normal=mul(b.z,sign);
            s.quad(pt(b,l,pohja,z),pt(b,r,pohja,z),pt(b,r,y2-.03,z),pt(b,l,y1-.03,z),vari,normal);
            s.quad(pt(b,x,y-.21,sign*p),pt(b,u,v-.21,sign*p),pt(b,u,v,sign*p),pt(b,x,y,sign*p),vaalea,normal);
          }
          const alas=q=>add(q,[0,-.21,0]);
          s.quad(alas(a),alas(c),alas(e),alas(j),tumma,mul(n,-1));
          if(i===1)s.quad(a,j,alas(j),alas(a),pelti,mul(b.x,-1));
          if(i===profiili.length-1)s.quad(c,e,alas(e),alas(c),pelti,b.x);
        }
      }
      function ikkunat(f,x,y,l,k,n){
        pinta(f,x,y,.075,l+.24,k+.24,vaalea);
        pinta(f,x,y,.09,l,k,lasi);
        if(kauas)return;
        if(!vanha){
          s.box(f,x,y-k/2-.1,.12,l+.42,.15,.21,vaalea);
          pinta(f,x,y+k*.39,.099,l,k*.22,wall.lit);
          for(let i=0;i<n;i++){
            const a=x-l/2+l*i/n,b=l/n;
            const p=(u,v)=>pt(f,a+b*u,y+k*v,.1);
            s.quad(p(.08,-.5),p(.26,-.5),p(.84,.28),p(.66,.28),tint(lasi,wall.metal,.37),f.z);
          }
        }
        for(let i=1;i<n;i++)pinta(f,x+l*(i/n-.5),y,.11,.105,k,vaalea);
        pinta(f,x,y+.27*k,.11,l,.085,vaalea);
      }
      function ovi(x,c){
        pinta(etu,x,1.31,.07,1.49,2.51,tumma);
        pinta(etu,x,1.28,.09,1.25,2.39,c);
        pinta(etu,x,1.61,.1,.97,1.39,vanha?lasi:wall.lit);
        if(!kauas)s.box(etu,x+.44,1.15,.145,.08,.46,.08,tumma);
      }
      function nosto(x,l,k,c,n=3){
        pinta(etu,x,k/2,.06,l+.24,k+.21,tumma);
        pinta(etu,x,k/2,.08,l,k-.18,c);
        if(!kauas){
          for(let y=.64;y<k-.24;y+=.58)pinta(etu,x,y,.09,l,.043,tumma);
          if(!vanha)for(const e of [-1,1])s.box(etu,x+e*(l/2+.07),k/2,.105,.13,k,.16,vaalea);
        }
        for(let i=0;i<n;i++){
          const a=x+l*((i+.5)/n-.5);
          pinta(etu,a,k*.68,.105,l/n-.23,.61,vaalea);
          pinta(etu,a,k*.68,.12,l/n-.38,.44,lasi);
        }
      }
      function lauta(f,x,y,l,kulma){
        if(!kauas)pinta(turn(shift(f,x,y,.16),0,0,kulma),0,0,0,l,.27,kulunut(wall.board));
      }
      // Samaa lehtimuotoa ja vihreää kuin Tuhkatuulen taloissa. Seinän
      // köynnökset ovat listojen edessä mutta sokkelin rajojen sisällä.
      function verso(f,x,y,dx,k,r=.69){
        if(!vanha||kauas)return;
        const p=(u,v,z=.213)=>pt(f,x+u,y+v,z);
        let a=p(-r,0),b=p(r,0);
        for(let i=1;i<=5;i++){
          const t=i/5,m=sin(x+3.8*i),l=r*(1-.63*t);
          const u=t*dx+.41*l*m,v=t*k,c=p(u-l*.55,v),e=p(u+l*.55,v);
          s.quad(a,b,e,c,tint(0x174b40,0x309a42,.34+.23*m),f.z);
          for(const j of [-1,1]){
            const q=sin(x+2.3*i+1.16*j),v0=v-k*(.62+.27*j*m)/5;
            const root=p(u,v0,.217),tip=p(u+j*l*(1.15+.4*q),v0+.7*l*q,.237);
            const y0=v0+.31*l*q;
            s.tri(root,tip,p(u+j*l*.48,y0+.46*l,.244),tint(0x309a42,0x8bc641,.56+.39*m*j),unit(vec(f,j*.63,1,1)));
            s.tri(root,tip,p(u+j*l*.48,y0-.36*l,.224),tint(0x174b40,0x309a42,.69+.3*q),f.z);
          }
          a=c;b=e;
        }
      }
      piirra({s,w,d,h,kauas,vanha,vaalea,tumma,lasi,kulunut,etu,sivu,taka,paa,
        runko,katto,pinta,kiekko,ikkunat,ovi,nosto,lauta,verso});
      return [model(s,1)];
    };
  }
  mallit[nimi]={nyky:resepti('nyky'),tuleva:resepti('tuleva')};
}
