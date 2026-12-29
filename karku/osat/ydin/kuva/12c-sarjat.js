  // Uudet reseptit eivät mene kerran-välimuistiin. Jokaisella tarkkuudella on
  // omat puskurit, joita saman ajan ja tyypin kaikki esiintymät käyttävät.
  const reseptit=Object.create(null),valmiit=new Map();
  function rekisteroi(nimi,mallit){
    for(const [k,ajat] of Object.entries(mallit)){
      const id=nimi+'/'+k;
      if(!Maa.sarjat[id]||typeof ajat.nyky!=='function'||typeof ajat.tuleva!=='function')
        throw Error(id+': tarvitaan mitat ja molemmat ajat');
      reseptit[id]=ajat;
    }
  }
  /*SARJAMALLIT*/
  for(const id in Maa.sarjat)if(!reseptit[id])throw Error(id+': malli puuttuu');

  function sarjamalli(q,kauas){
    const id=asu.nimi+':'+q.type+(kauas?':kauko':':lähi');
    let valmis=valmiit.get(id);
    if(!valmis){
      const alku=models.length,tee=reseptit[q.type][asu.nimi];
      const osat=arpa(3816872917,()=>tee(kauas?plainSheet:sheet));
      if(!Array.isArray(osat)||!osat.length||osat.some(m=>!m?.vao))throw Error(id+': tyhjä malli');
      valmis={osat,omat:models.slice(alku),aika:asu.nimi};
      valmiit.set(id,valmis);
    }
    valmis.kaytossa=true;
    return valmis.osat[q.n%valmis.osat.length];
  }

  // Pieni päällekkäisyys estää sahaamisen tarkkuusrajan molemmin puolin.
  // Kauas siirryttäessä vapautetaan heti, myös kuvan taakse jääneistä malleista.
  function vapautaSarjat(){
    for(const [id,v] of valmiit){
      if(v.kaytossa||v.lahella&&v.aika===asu.nimi){v.kaytossa=v.lahella=false;continue}
      for(const m of v.omat){
        gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.vertices);gl.deleteBuffer(m.indices);
        models.splice(models.indexOf(m),1);
      }
      valmiit.delete(id);
    }
  }
  function sailytaSarja(q,d){
    const k=asu.nimi+':'+q.type;
    const tarkka=valmiit.get(k+':lähi'),kevyt=valmiit.get(k+':kauko');
    if(tarkka&&d<190)tarkka.lahella=true;
    if(kevyt&&d>145&&d<q.far+30)kevyt.lahella=true;
  }

  // Tasainen koealusta tai laitoksen oman pohjan pinnat. Niputa saman
  // lähialueen pinnat yhteen, jotta seinien määrä ei määrää piirtokutsuja.
  const sisavalo=()=>texture(1,1,new Uint8Array([255,0,0,255]));
  function pinnat(){
    const laitos=Maa.koe.laitos,osat=new Map();
    function laatta(x,y,z,w,h,d,a,vari){
      const k=floor(x/24)+','+floor(z/24);
      let q=osat.get(k);
      if(!q)osat.set(k,q={x,y,z,r:0,s:sheet()});
      q.r=max(q.r,hypot(q.x-x,q.y-y,q.z-z)+hypot(w,h,d)/2);
      q.s.box(turn(basis([x,y,z]),a),0,0,0,w,h,d,vari);
    }
    if(laitos){
      for(const [x,z,w,d,v] of laitos.lattiat)laatta(x,-.1,z,w,.2,d,0,v);
      for(const [x,z,w,d,h,a=0,v] of laitos.seinat)laatta(x,h/2,z,w,h,d,a,v);
      for(const [x,z,w,d,y,v] of laitos.katot)laatta(x,y+.1,z,w,.2,d,0,v);
    }else{
      // Riittävästi kärkiä rakennusten varjoille, kauemmas yksi pinta.
      const s=sheet(),x0=Maa.builds.at(-1).x-48;
      s.box(at0,0,-.17,0,6000,.3,6000,0x716a7c);
      for(let x=x0;x<48;x+=2)for(let z=-48;z<48;z+=2)
        s.quad([x,0,z],[x,0,z+2],[x+2,0,z+2],[x+2,0,z],0x716a7c,Y);
      osat.set('piha',{s,x:0,y:0,z:0,r:4500});
    }
    return Array.from(osat.values(),({s,x,y,z,r})=>({x,y,z,r,m:model(s),far:120+r,k:wholeMatrix}));
  }
