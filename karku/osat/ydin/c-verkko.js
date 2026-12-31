  // Luettelo ja paikkakohtaiset korttelit pakataan HTML:ään. Ne luetaan
  // vasta maailmakokeessa. Reitin muokkaus ei muuta muiden paikkojen avaimia.
  function cLuettelo(){
    const {siemen,paikat,tiet,jarvet=[],kohteet=[]}=/*CLUETTELO*/;
    const korttelit=/*CPAIKAT*/,polut=[],solmut=new Map();
    for(const p of paikat){
      const valissa=['yhtyma','vaijerikentta','kaikukuru'].includes(p.id);
      p.laji=valissa?'solmu':'keskus';p.r=valissa?80:200;
      p.data=korttelit[p.id];
      solmut.set(p.id,p);
    }
    // Portin suora lähestyminen jatkuu kylästä ulos. Keskustan keskipiste
    // kuuluu kaikkiin saapuviin reitteihin, myös vastakkaiseen ajosuuntaan.
    const etela=[0,-1],pohjoinen=[0,1],lansi=[-1,0],ita=[1,0];
    function portti(id,toinen){
      if(id==='tahkarivi'&&toinen==='viuluketo')return lansi;
      if(id==='viuluketo'&&toinen==='tahkarivi')return etela;
      if(id==='yhtyma'&&toinen==='riekkoaita')return lansi;
      if(id==='riekkoaita'&&toinen==='yhtyma')return pohjoinen;
      const poikki={kelloharju:'mutkaposti',ruuhinotko:'mittarinne',savikello:'turvelaituri'};
      if(poikki[id]===toinen)return ita;
      if(poikki[toinen]===id)return lansi;
      const rivi=['tahkarivi','viuluketo','kelloharju','ruuhinotko','savikello','riekkoaita',
        'mutkaposti','mittarinne','turvelaituri','yhtyma','vaijerikentta','kaikukuru','laboratorio'];
      return rivi.indexOf(id)<rivi.indexOf(toinen)?pohjoinen:etela;
    }
    const kapea=id=>id==='mittarinne'||id==='riekkoaita';
    function paaty(p,q){
      const [dx,dz]=portti(p.id,q.id);
      return [0,200,360].map(r=>[p.x+r*dx,p.z+r*dz]);
    }
    function lisaa(t){
      const {pts}=t;
      for(let i=1;i<pts.length;i++)if(hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])<.1)
        throw Error(t.id+': peräkkäiset tiepisteet ovat samat');
      polut.push(t);
    }
    for(const t of tiet){
      const a=solmut.get(t.alku),b=solmut.get(t.loppu);
      const pts=[...paaty(a,b),...t.pisteet,...paaty(b,a).reverse()];
      lisaa({id:t.id,nimi:t.nimi||b.nimi,alku:a.id,loppu:b.id,pts,w:/^t[1-7]$/.test(t.id)?3.4:2.85,kind:t.sora?2:0,
        kapeaAlku:kapea(a.id),kapeaLoppu:kapea(b.id)});
    }
    function katu(p,id,pts,w,sora){
      lisaa({id:p.id+'/'+id,nimi:p.nimi,paikallinen:true,kylassa:p.id,w,kind:sora?2:0,
        pts:pts.map(([x,z])=>[p.x+x,p.z+z])});
    }
    for(const p of paikat){
      if(p.id==='tahkarivi')katu(p,'alkutie',[[0,-200],[0,0]],3.4,false);
      if(p.id==='laboratorio')katu(p,'paatie',[[0,0],[0,200]],3.4,false);
      for(const t of p.data?.tiet||[])katu(p,t.id,t.pisteet,(t.leveys??5)/2,t.sora||kapea(p.id));
    }
    for(const j of jarvet)paikat.push({...j,laji:'jarvi'});
    return {siemen,paikat,polut,solmut,kohteet};
  }

  // Kapealle metsätielle vaihdetaan noin kuusi kilometriä ennen kylää.
  // Leveys kapenee vähitellen. Sama poikkileikkaus ohjaa renkaita ja piirtoa.
  function cPoikkileikkaus(tie,s,p){
    const matka=min(tie.kapeaAlku?s:Infinity,tie.kapeaLoppu?tie.length-s:Infinity);
    p.kind=matka<=6000?2:tie.kind;
    p.w=lerp(2.15,tie.w,smooth((matka-5950)/100));
    return p;
  }

  // Korkeuskäyrä leikataan molempiin ajosuuntiin ennen interpolointia.
  // Palauta solmujen tasot myös jyrkässä vaaranrinteessä. Kaikki liittyvät
  // ajoradat ja korttelin pinta pysyvät samassa tasossa.
  function cTasaaTie(A,alku,loppu){
    const raja=.08,n=A.length-1,s=A[n].s;
    for(let i=1;i<=n;i++){
      const p=A[i],q=A[i-1];
      p.h=min(p.h,q.h+raja*(p.s-q.s));
    }
    for(let i=n-1;i>=0;i--){
      const p=A[i],q=A[i+1];
      p.h=min(p.h,q.h+raja*(q.s-p.s));
    }
    for(const p of A)p.h=max(p.h,alku-raja*max(0,p.s-310),loppu-raja*max(0,s-p.s-310));
    const korkeus=A.map(p=>p.h);
    for(let i=1;i<n;i++){
      const p=A[i];
      if(min(p.s,s-p.s)>310)p.h=.5*p.h+.25*(korkeus[i-1]+korkeus[i+1]);
    }
  }

  // Erikokoisten taitepistevälien tangentit. Lyhyt katu ei saa taipua
  // kilometrejä edellisen pitkän välin pituuden takia.
  function cKaari(a,p,q,b){
    const suunta=(u,v)=>{
      const x=v[0]-u[0],z=v[1]-u[1],d=hypot(x,z)||1;
      return [x/d,z/d];
    };
    const A=suunta(a,p),B=suunta(p,q),D=suunta(q,b);
    const alku=suunta([0,0],[A[0]+B[0],A[1]+B[1]]),loppu=suunta([0,0],[B[0]+D[0],B[1]+D[1]]);
    const d=hypot(q[0]-p[0],q[1]-p[1]);
    return [alku.map(x=>x*d),loppu.map(x=>x*d)];
  }

  // Paikat ja rantaviivat indeksoidaan kilometreittäin. Näytteestä ei tehdä
  // hakua läpi kaikkien järvien jokaista ruohotupsua ja maaston kärkeä varten.
  function cRuudukko(osat,sade){
    const haku=new Map(),tyhja=[];
    for(const o of osat){
      const r=sade(o);
      for(let i=floor((o.x-r)/1024);i<=floor((o.x+r)/1024);i++){
        let rivi=haku.get(i);
        if(!rivi)haku.set(i,rivi=new Map());
        for(let j=floor((o.z-r)/1024);j<=floor((o.z+r)/1024);j++){
          if(!rivi.has(j))rivi.set(j,[]);
          rivi.get(j).push(o);
        }
      }
    }
    return (x,z)=>haku.get(floor(x/1024))?.get(floor(z/1024))||tyhja;
  }

  function cTienvarsi(C,V){
    // Kilpi menosuuntaan jokaisen portin jälkeen. Matka on tietä
    // määränpään keskustaan, ei linnuntie eikä luettelon arvio.
    for(const t of V.polut)if(!t.paikallinen){
      for(const e of [1,-1]){
        const s=e>0?215:t.length-215,q=t.piste(s),d=e*(q.w+3.2);
        const x=q.x+q.dz*d,z=q.z-q.dx*d,kohde=C.solmut.get(e>0?t.loppu:t.alku);
        const m=e>0?t.length-s:s,nimi=kohde.nimi+' '+Math.round(m/1000);
        V.viitat.push({x,z,y:V.height(x,z),a:atan2(e*q.dx,e*q.dz),nimi,nuoli:0,r:.13,h:2.75,why:'Tienviitta'});
      }
    }
  }
