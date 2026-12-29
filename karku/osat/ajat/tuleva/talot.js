  /* Tulevaisuuden rakennukset. Tässä on vain ne, jotka ovat toisin: muut tulevat nykyajasta (ajat/nyky/talot.js).
     Samat ehdot kuin nykyajassa: pohja Maa.sizes, etuseinä z-suuntaan, sheet on arkki, eikä kolmioita saa olla enempää kuin ehjässä.
     Näkyvä korkeus kirjataan tiedostoon mitat.js, jotta törmäys ja varjo täsmäävät. */
  Ajat.tuleva.talot={
    // Tekninen esimerkki, ei hyväksytty ulkonäkö: katto on romahtanut, seinät ovat eri korkuisia ja ikkunat on laudoitettu.
    talo:sheet=>[0,1].map(v=>{
      const s=sheet(),w=5.2,d=4.4,old=tint(wall.wood,0x5a4a44,.45),f=face(0,w,d),b=face(2,w,d);
      s.box(at0,0,-1.6,0,w*2+.12,4.1,d*2+.12,wall.stone);s.box(at0,0,.52,0,w*2-.5,.18,d*2-.5,wall.dark);
      // Seinä pätkinä: [seinä, kohta, leveys, korkeus]. Reuna on rikki, nurkat seisovat.
      const broken=v?[[0,-3.9,2.6,2.2],[0,3.1,4.2,3.6],[2,-2.6,5.2,3.6],[2,2.6,5.2,1.5],[1,-2.4,4,3.6],[1,2,4.4,2.6],[3,0,8.6,1.8]]
                    :[[0,-3.1,4.2,3.6],[0,2.9,4.6,2.6],[2,-2.6,5.2,1.9],[2,2.6,5.2,3.6],[1,0,8.6,1.6],[3,-2.2,4.4,3.6],[3,2.2,4.4,2.9]];
      for(const [k,x,n,h] of broken){const e=face(k,w,d);s.box(e,x,.5+h/2,-.14,n,h,.28,wall.base);s.box(e,x+n*.28,.5+h+.14,-.14,n*.34,.34,.24,wall.base)}
      for(const x of [-w,w])for(const z of [-d,d])s.box(at0,x*.985,.5+(x*z>0===!v?2.15:1.4),z*.985,.28,x*z>0===!v?4.3:2.8,.28,wall.white);
      // Katon puolikas nojaa takaseinään ja lattiaan, kattotuolit ovat paljaina.
      const lie=turn(basis([v?1.4:-1.4,1.9,-.6]),0,.62,v?.16:-.16);s.box(lie,0,0,0,6.6,.24,4.6,v?wall.roof2:wall.roof);
      for(let i=0;i<4;i++)s.box(turn(basis([-3.6+i*2.4,2.5+.3*(i%2),.4]),0,i%2?-.72:.66,.10-.07*i),0,0,0,.18,.20,5.4,old);
      // Piippu jäi pystyyn.
      s.box(at0,1.7,3.4,-.9,.95,5.8,.95,wall.red);s.box(at0,1.55,6.35,-1.0,.6,.4,.7,wall.red);
      windowOn(s,f,v?3.1:-3.3,2.3,1.5,1.5,2);windowOn(s,b,v?-2.8:2.4,2.3,1.4,1.4,2);
      s.box(f,-.2,.15,.9,2.7,.32,1.7,old);s.box(turn(shift(f,.5,.75,1.5),0,.35,.5),0,0,0,2.6,.12,.5,old);
      for(const [x,z,r,t] of [[-4.2,5.0,.7,.4],[2.6,5.2,.5,1.1],[4.7,-4.6,.8,.2]])s.box(turn(basis([x,r*.24,z]),t,.12,.1),0,0,0,r*1.5,r*.7,r,v?wall.stone2:wall.red);
      return model(s,1);
    })
  };
