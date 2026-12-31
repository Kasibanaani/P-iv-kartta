  // Luettelon paikalliset metrit muuttuvat maailman metreiksi kerran.
  // Hakemisto pitää vain sijoitustiedot. Seinät syntyvät aktiivisissa paloissa.
  function teeCPihat(L,V,koko,avain){
    const hakemisto=new Map();
    function lisaa(x,z,r,laji,tieto){
      for(let i=floor((x-r)/koko);i<=floor((x+r)/koko);i++)
        for(let j=floor((z-r)/koko);j<=floor((z+r)/koko);j++){
          const k=avain(i,j);
          let piha=hakemisto.get(k);
          if(!piha)hakemisto.set(k,piha={alueet:[],talot:[],puut:[]});
          piha[laji].push(tieto);
        }
    }
    function tunnus(p,q){
      const id=p.id+'/'+q.id;
      let n=V.siemen;
      for(let i=0;i<id.length;i++)n=Math.imul(n^id.charCodeAt(i),16777619);
      return {id,x:p.x+q.x,z:p.z+q.z,n:n>>>0};
    }
    // Kilpi voi olla kapean metsätien pientareella juuri metsän rajalla.
    for(const {x,z} of V.viitat)lisaa(x,z,4,'alueet',{x,z,r:4});
    for(const p of V.paikat){
      const keskus=p.laji==='keskus';
      if(!keskus&&p.laji!=='kohde')continue;
      // Myös keskeneräisen paikan portit ja kääntötila jäävät vapaiksi.
      const r=keskus?204:(p.r??50);
      lisaa(p.x,p.z,r,'alueet',{x:p.x,z:p.z,r,keskus});
      for(const q of p.data?.talot||[]){
        const {x,z,id,n}=tunnus(p,q),type=q.malli,a=q.a??0;
        if(!L.sizes[type])throw Error(id+' tuntematon malli '+type);
        const pari=L.sarjat[type];
        const [w,d,h]=pari?.nyky.mitat||L.sizes[type];
        const [w2,d2,h2]=pari?.tuleva.mitat||[w,d,Mitat.tuleva?.korkeus?.[type]??h];
        const leveys=max(w,w2),syvyys=max(d,d2),sade=hypot(leveys,syvyys);
        // Molempien aikojen pohja, seinät ja viereiselle palalle ylettyvä varjo.
        const i=q.i??n;
        lisaa(x,z,sade+max(5,h,h2)+1,'talot',{id,x,z,a,c:cos(a),s:sin(a),type,i,n:i,
          tint:(n>>>5)&3,leveys,syvyys,sade});
      }
      for(const q of p.data?.puut||[]){
        const {x,z,id,n}=tunnus(p,q),k=q.laji,h=q.h;
        lisaa(x,z,2*h+2,'puut',{id,x,z,k,h,i:n%3,a:n*TAU/4294967296});
      }
    }

    function kokoa(i,j,trees,builds,este){
      const piha=hakemisto.get(avain(i,j));
      if(!piha)return;
      const oma=o=>floor(o.x/koko)===i&&floor(o.z/koko)===j;
      const reunat=[];
      for(const b of piha.talot){
        const {x,z,c,s,type,leveys,syvyys}=b;
        // Sama kivijalka ja sijainti molemmissa ajoissa. Mitta ja seinät voivat vaihtua.
        let y=V.height(x,z);
        for(const u of [-leveys,leveys])for(const v of [-syvyys,syvyys])
          y=max(y,V.height(x+u*c+v*s,z-u*s+v*c));
        const [hw,hd,k]=L.sizes[type],h=L.korkeudet?.[type]??k;
        const talo={...b,y:y-.05,hw,hd,h,r:hypot(hw,hd),koetalo:true,far:570,why:'Seinä'};
        (oma(talo)?builds:reunat).push(talo);
        if(L.sarjat[type]){
          const seinat=[];
          seinatKohteelle(seinat,talo,L.aika);
          for(const o of seinat){o.id=b.id;o.koetalo=true;este(o,true)}
        }else este(talo,true);
      }
      for(const p of piha.puut){
        const t={...p,y:V.height(p.x,p.z)},kivi=t.k===3;
        (oma(t)?trees:reunat).push(t);
        este({id:t.id,x:t.x,z:t.z,y:t.y,r:kivi?t.h*.46:.16+t.h*.013,
          h:kivi?t.h*.7:t.h,why:kivi?'Kivi':'Puu',tree:t},true);
      }
      function raivattu(x,z){
        for(const p of piha.alueet){
          const dx=abs(x-p.x),dz=abs(z-p.z);
          if(p.keskus?max(dx,dz)<=p.r:dx*dx+dz*dz<=p.r*p.r)return true;
        }
        for(const t of piha.talot)if(abs(t.x-x)<t.sade+5&&abs(t.z-z)<t.sade+5)return true;
        return false;
      }
      return {raivattu,reunat};
    }
    return {kokoa,taloja:k=>hakemisto.get(k)?.talot.length};
  }
