  // Kansion nimi on osa tunnusta. Mittatiedot toimivat myös ilman DOMia ja WebGL:ää.
  const sarjat=Object.create(null);
  function rekisteroi(nimi,sarja){
    for(const [k,ajat] of Object.entries(sarja)){
      const id=nimi+'/'+k;
      if(!/^[a-z][a-z0-9-]*$/.test(k))throw Error('Virheellinen malli '+id);
      for(const aika of ['nyky','tuleva']){
        const {mitat,seinat}=ajat[aika]||{};
        const mittoja=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&x>0);
        if(!mittoja(mitat,3))throw Error(id+' '+aika+': mitat');
        for(const [x,z,w,d,h,a=0] of seinat||[])
          if(![x,z,a].every(Number.isFinite)||!mittoja([w,d,h],3))throw Error(id+' '+aika+': seinä');
      }
      sarjat[id]=ajat;
    }
  }
  /*SARJAMITAT*/
  function sarjamitat(aika){
    for(const id in sarjat)sizes[id]=(sarjat[id][aika]||sarjat[id].nyky).mitat;
  }
  sarjamitat('nyky');

  // Yksi tavallinen törmäyskappale seinää kohti. Piirto tarvitsee vain rakennuksen.
  function seina(x,y,z,w,d,h,a,malli){
    return {x,y,z,a,c:cos(a),s:sin(a),hw:w/2,hd:d/2,h,r:hypot(w,d)/2,why:'Seinä',malli,seina:true};
  }
  function seinatKohteelle(kohde,b,aika){
    const {x,y,z,a,type}=b,c=cos(a),s=sin(a),[hw,hd,h]=sizes[type];
    const korkeus=Mitat[aika]?.korkeus?.[type]??h;
    const osat=sarjat[type]?.[aika]?.seinat??[[0,0,hw*2,hd*2,korkeus]];
    for(const [u,v,w,d,k,kierto=0] of osat)
      kohde.push(seina(x+c*u+s*v,y,z-s*u+c*v,w,d,k,a+kierto,type));
  }

  // Kokeilun törmäyshaku ja piirrettävät kohteet korvaavat laakson vain kokeiluosoitteissa.
  function kokeilu(){
    if(!globalThis.location?.search)return null;
    const q=new URLSearchParams(location.search);
    if(q.get('paikka')==='laitos'){
      const Laitos={};
      /*LAITOS*/
      /*SISAKAMERA*/
      if(Laitos.pohja)return {laitos:Laitos.pohja(),kamera:Laitos.kamera};
    }
    const kohtaus=q.get('kohtaus');
    if(kohtaus)return {kohtaus,tyypit:['talo']};
    const sarja=q.get('sarja'),malli=q.get('malli');
    if(!sarja)return null;
    const tyypit=Object.keys(sarjat).filter(id=>id.startsWith(sarja+'/')&&(!malli||id===sarja+'/'+malli));
    if(!tyypit.length)return null;
    return {sarja,tyypit:[...tyypit,'talo'],ajo:q.get('ajo')==='1',zombit:q.get('zombit')==='1'};
  }
  const koe=kokeilu();
  function koealue(nimi){
    const a={nimi};
    for(const k in lists)a[k]=[];
    if(koe.laitos){
      const {seinat,valot=[]}=koe.laitos;
      for(const [x,z,w,d,h,k=0] of seinat)
        a.blocks.push(seina(x,0,z,w,d,h,k,'laitos'));
      a.lamps=valot.map(([x,y,z,r])=>({x,y,z,r}));
    }else{
      let x=0,edellinen=0;
      for(const type of koe.tyypit){
        const leveys=sarjat[type]?max(sarjat[type].nyky.mitat[0],sarjat[type].tuleva.mitat[0]):sizes[type][0];
        if(edellinen)x-=edellinen+leveys+7;
        const b={type,x,y:0,z:0,a:0,tint:0};
        a.builds.push(b);seinatKohteelle(a.blocks,b,nimi);edellinen=leveys;
      }
    }
    a.hash=hashOf(a);return a;
  }
