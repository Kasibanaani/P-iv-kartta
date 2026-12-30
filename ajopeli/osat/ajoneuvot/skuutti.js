  /* Sähköskuutti. Kevyt ja kerkeä: vääntö heti, tiukka mutka, mutta pienet pyörät ja vähän massaa. Pelto ja töniminen satuttavat. */
  Ajoneuvot.skuutti={
    nimi:'Sähköskuutti',
    paino:104,kapseli:{puoli:.50,sade:.36},osuma:{eteen:.60,taakse:-.45,sade:.29},
    // Huiput: asfaltti 110, hiekkatie 88 ja pelto 60 km/h.
    huippu:{tie:30.6,hiekka:24.4,pelto:16.7,taakse:1.8},
    veto:{alku:14.5,loppu:3.6,kayra:.60,pohja:.55,pito:.45,moottorijarru:-5.4,vaste:17},
    jarru:{pito:11.5,pohja:1},
    ohjaus:{vaste:18,hidas:3.7,raja:3.8},
    kallistus:{hidas:.18,nopea:.74,vauhti:11,vaste:10.5,hidastuu:1.5,nakyva:.56,nakyvaVaste:7.5},
    kaarre:1.75,
    pito:{raja:22.5,jarrussa:11,kaasulla:4},
    sladi:{kulma:[.68,.44],pehmea:.10,sivu:[3.6,.10],vauhti:[.5,.05],kaanto:.28},
    kestaa:{kaide:10.5,pehmea:13.5,muu:8.4,kylki:5.4,pera:9},
    keula:.6,horju:1.15,liidin:false,botti:{pito:.88,tila:-.1},
    keho:[[0,1.60,.02],[0,1.44,-.02],[.15,1.38,-.03],[-.15,1.38,-.03],[.085,1.00,-.10],[-.085,1.00,-.10],[.28,1.20,.10],[-.28,1.20,.10],[.24,1.10,.34],[-.24,1.10,.34],[.10,.66,.02],[-.10,.66,-.12],[.07,.26,.10],[-.07,.26,-.20]]
  };
