  // Tuhkatuuli. Kolmen eripituisen aallon summa ohjaa pelin omaa tuulikohinaa.
  // Suodatin avautuu hieman ennen puuskaa. Peliaika live pysähtyy tauolla.
  {
    const puuska=t=>.5+.25*sin(.63*t)+.17*sin(1.37*t+.7)+.08*sin(.21*t);
    AjanAanet.tuleva={
      get ilma(){return .104+.074*puuska(live)},
      get savel(){return 155+140*puuska(live+.55)},
      sirkat:0
    };
  }
