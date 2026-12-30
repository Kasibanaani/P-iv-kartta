  /* Karting-auto massiivisilla renkailla. Matala ja vakaa: ei kallistu mutkaan eikä keuli, kestää osumia ja pitää hiekallakin.
     Huippu on pyörää matalampi, joten ero tehdään mutkissa. */
  Ajoneuvot.karting={
    nimi:'Karting-auto',
    paino:360,kapseli:{puoli:.42,sade:.74},osuma:{eteen:.78,taakse:-.72,sade:.62},
    // Huiput: asfaltti 150, hiekkatie 135 ja pelto 112 km/h.
    huippu:{tie:41.7,hiekka:37.5,pelto:31.1,taakse:3},
    veto:{alku:17,loppu:4.6,kayra:.70,pohja:.68,pito:.32,moottorijarru:-6.6,vaste:12},
    jarru:{pito:14.5,pohja:1.6},
    ohjaus:{vaste:17,hidas:2.9,raja:3.1},
    // Kori kallistuu hieman ulospäin, joten näkyvä kallistus on negatiivinen.
    kallistus:{hidas:.16,nopea:.80,vauhti:13,vaste:10,hidastuu:2,nakyva:-.07,nakyvaVaste:8},
    kaarre:2.05,
    pito:{raja:28,jarrussa:13,kaasulla:4},
    sladi:{kulma:[.86,.56],pehmea:.10,sivu:[4.2,.11],vauhti:[.6,.05],kaanto:.28},
    kestaa:{kaide:19,pehmea:27,muu:15,kylki:13,pera:17},
    // kyljelleen 0: vierähdyksen jälkeen auto jää pyörilleen.
    kyljelleen:0,keula:0,horju:.35,liidin:false,botti:{pito:1.12,tila:.45},
    // Kuskin nivelet istuimessa, kun hän lentää kyydistä: metrejä maasta, z eteenpäin.
    keho:[[0,1.12,-.30],[0,.97,-.32],[.15,.92,-.33],[-.15,.92,-.33],[.085,.48,-.34],[-.085,.48,-.34],[.29,.74,-.14],[-.29,.74,-.14],[.17,.70,.10],[-.17,.70,.10],[.17,.62,.10],[-.17,.62,.10],[.16,.36,.40],[-.16,.36,.40]]
  };
