  /* Tuhkatuuli. Väriparit ovat järjestyksessä poispäin auringosta, aurinkoon päin. */
  {
    const rgb=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255];
    const hiili=rgb(0x373249),savu=rgb(0x66546a),ruoste=rgb(0xa94b35),kupari=rgb(0xe58443),kajo=rgb(0xfdd490);
    const sysi=rgb(0x0d0e20),tuhka=mix(hiili,savu,.42),yonsini=mix(sysi,hiili,.55);
    const ilta={
      mist:mix(savu,ruoste,.48),glow:mix(kupari,kajo,.36),
      taivas:{ala:[ruoste,kupari],keski:[savu,ruoste],yla:hiili},
      pilvi:{varjo:tuhka,valo:[mix(savu,ruoste,.76),kupari]},
      kansi:{varjo:hiili,valo:mix(savu,ruoste,.65)}
    };
    // Viimeinen kuparinen valo jää savun alareunaan. Yöllä sama suunta erottuu vielä usvassa.
    const hamara={
      mist:tuhka,glow:mix(ruoste,kupari,.36),
      taivas:{ala:[savu,mix(ruoste,kupari,.22)],keski:[hiili,mix(savu,ruoste,.52)],yla:yonsini},
      pilvi:{varjo:mix(yonsini,hiili,.56),valo:[savu,ruoste]},
      kansi:{varjo:yonsini,valo:tuhka}
    };
    const yo={
      mist:yonsini,glow:mix(hiili,ruoste,.22),
      taivas:{ala:[hiili,mix(hiili,ruoste,.28)],keski:[yonsini,hiili],yla:sysi},
      pilvi:{varjo:mix(sysi,yonsini,.48),valo:[mix(yonsini,hiili,.52),tuhka]},
      kansi:{varjo:sysi,valo:mix(yonsini,hiili,.52)}
    };
    Ajat.tuleva.valo={
      hetket:[ilta,hamara,yo],
      aurinko:{hehku:mix(ruoste,kupari,.35),kiekko:mix(kajo,[1,1,1],.67)},
      kuu:{hehku:mix(yonsini,savu,.28),kiekko:mix(kajo,[1,1,1],.55)},
      pilvetonta:.55,usva:1.26,
      // Hämärä ja yö sävyttävät jo iltavalossa olevan pinnan. Ajovalo lisätään vasta sen jälkeen.
      savy:{
        paiva:{harmaus:.28,kerroin:[1,.79,.78],lisa:[.008,.002,.033]},
        hamara:{harmaus:.18,kerroin:[.67,.645,.90],lisa:[.012,.009,.030]},
        yo:{harmaus:.50,kerroin:[.205,.25,.475],lisa:[.016,.016,.051]}
      },
      vesi:{keski:[mix(savu,ruoste,.48),hiili],yla:[tuhka,yonsini],kimallus:kajo},
      lehdet:[mix(savu,kajo,.68),kupari,mix(savu,[1,1,1],.44)]
    };
  }
