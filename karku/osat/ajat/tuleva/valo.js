  /* Tuhkatuuli. Väriparit ovat järjestyksessä poispäin auringosta, aurinkoon päin. */
  {
    const rgb=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255];
    const hiili=rgb(0x373249),savu=rgb(0x66546a),ruoste=rgb(0xa94b35),kupari=rgb(0xe58443),kajo=rgb(0xfdd490);
    const ilta={
      mist:mix(savu,ruoste,.48),glow:mix(kupari,kajo,.36),
      taivas:{ala:[ruoste,kupari],keski:[savu,ruoste],yla:hiili},
      pilvi:{varjo:mix(hiili,savu,.42),valo:[mix(savu,ruoste,.76),kupari]},
      kansi:{varjo:hiili,valo:mix(savu,ruoste,.65)}
    };
    Ajat.tuleva.valo={
      hetket:[ilta,...Ajat.nyky.valo.hetket.slice(1)],
      aurinko:{hehku:mix(ruoste,kupari,.35),kiekko:mix(kajo,[1,1,1],.67)},
      pilvetonta:.55,usva:1.26,
      savy:{paiva:{harmaus:.28,kerroin:[1,.79,.78],lisa:[.008,.002,.033]}}
    };
  }
