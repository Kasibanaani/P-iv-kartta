// Koko pohja on umpinainen. Toinen ilmanvaihtohormi jää pystyyn.
sarja.navetta={
  nyky:  {mitat:[9.5,4.8,9.6]},
  tuleva:{mitat:[9.5,4.8,9.6]}
};

// Puolileveys, puolisyvyys ja ylin kohta metreinä. Koko pohja säilyy
// törmäyskappaleena myös katon tai savupiipun painuttua.
function umpinainen(w,d,h,jäljellä){
  return {nyky:{mitat:[w,d,h]},tuleva:{mitat:[w,d,jäljellä]}};
}
sarja.paatalo=umpinainen(7.6,4.4,9.4,8.45);
sarja.aitta=umpinainen(2.65,2.45,5.3,5.3);
sarja.paja=umpinainen(5.2,3.5,7.9,5.95);
sarja.kaarihalli=umpinainen(6.2,8.6,7.1,7.1);
sarja.kuivuri=umpinainen(4.8,3.9,13.2,10.8);
sarja.kasvihuone=umpinainen(5.5,7.4,4.6,4.6);
