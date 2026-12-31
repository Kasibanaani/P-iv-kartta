// Umpivarasto. Molemmissa ajoissa koko pohja on este, myös nosto-oven kohdalla.
sarja.varasto={
  nyky:  {mitat:[7.2,5.4,7.2]},
  tuleva:{mitat:[7.2,5.4,7.2]}
};

// Puolileveys, puolisyvyys ja ylimmän näkyvän osan korkeus.
// Umpinaiset myös Tuhkatuulessa. Mikään ovista ei ole kulkuaukko.
function umpinainen(w,d,h,jaljella){
  return {nyky:{mitat:[w,d,h]},tuleva:{mitat:[w,d,jaljella]}};
}
sarja.konepaja    =umpinainen(9.6,5.6,7.5,7.5);
sarja.puuverstas  =umpinainen(4.8,7,6.9,6.25);
sarja.lampokeskus =umpinainen(5.1,4.2,11.8,8.8);
sarja.kaarihalli  =umpinainen(6.5,8.6,6.7,6.1);
sarja.konttori    =umpinainen(7.8,3.8,7.8,7.35);
sarja.muuntamo    =umpinainen(2.25,2.25,7.6,6.85);
sarja.lahettamo   =umpinainen(10.2,4.8,5.4,4.95);
