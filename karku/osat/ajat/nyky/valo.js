  /* Nykyajan valo ja taivas. Värit ovat [punainen, vihreä, sininen] 0–1. Kahden värin pari on [auringosta poispäin, aurinkoon päin].
     Tulevaisuuden vastine on ajat/tuleva/valo.js. Mitä sieltä puuttuu, tulee täältä. Auringon suunta on sama kaikissa ajoissa. */
  Ajat.nyky.valo={
    // Kolme hetkeä, joiden väliä vuorokausi liukuu: iltarusko, sininen hetki ja yö. sumu ja hehku värjäävät kaukaisuuden.
    // taivas alhaalta ylös, pilvi taivaanrannassa, kansi pilvet pään päällä.
    hetket:[
      {mist:[.835,.625,.580],glow:[1,.755,.455],
        taivas:{ala:[[.855,.560,.500],[.985,.560,.330]],keski:[[.560,.440,.590],[.800,.490,.500]],yla:[.225,.300,.510]},
        pilvi:{varjo:[.500,.380,.520],valo:[[.960,.560,.470],[1,.760,.420]]},kansi:{varjo:[.520,.400,.560],valo:[1,.690,.480]}},
      {mist:[.345,.325,.490],glow:[.840,.435,.355],
        taivas:{ala:[[.410,.350,.530],[.900,.420,.310]],keski:[[.225,.265,.470],[.470,.310,.470]],yla:[.085,.140,.310]},
        pilvi:{varjo:[.175,.180,.340],valo:[[.400,.300,.470],[.930,.390,.330]]},kansi:{varjo:[.150,.165,.330],valo:[.480,.330,.480]}},
      {mist:[.072,.112,.212],glow:[.150,.185,.305],
        taivas:{ala:[[.105,.160,.290],[.220,.230,.360]],keski:[.060,.105,.225],yla:[.022,.045,.120]},
        pilvi:{varjo:[.040,.065,.150],valo:[.090,.130,.250]},kansi:{varjo:[.035,.060,.145],valo:[.090,.125,.240]}}
    ],
    aurinko:{hehku:[1,.62,.30],kiekko:[1,.93,.70]},kuu:{hehku:[.16,.20,.30],kiekko:[.98,.95,.84]},
    // Pienempi luku, enemmän pilviä: .50 lähes umpipilvi, .70 selkeä.
    pilvetonta:.60,
    // Usvan määrä: 1 on nykyinen, 2 kaksinkertainen. Vaikuttaa näkyvyyteen, joten yli 2,5 peittää tien.
    usva:1,
    /* Koko kuvan sävy. harmaus vie värejä pois (0–1), kerroin värjää, lisa nostaa mustaa. paiva on iltaruskon oma sävy, null tarkoittaa,
       että värit näkyvät sellaisinaan. hamara ja yo ovat illan ja yön sävyt. */
    savy:{paiva:null,hamara:{harmaus:.30,kerroin:[.66,.57,.80]},yo:{harmaus:.52,kerroin:[.185,.255,.450],lisa:[.006,.015,.038]}},
    // Taivas veden pinnassa: [iltarusko, yö].
    vesi:{keski:[[.62,.47,.60],[.10,.15,.28]],yla:[[.33,.40,.60],[.055,.09,.20]],kimallus:[1,.70,.38]},
    // Ilmassa leijuvat lehdet: kaksi väriä ja niiden yösävy.
    lehdet:[[1,.78,.46],[.86,.42,.18],[.62,.72,.95]]
  };
