// Puolileveys ja -syvyys hirsien päihin saakka, korkeus piipun ylimpään tiileen.
sarja.kesamokki={
  nyky:{mitat:[3.35,2.55,5.23]},
  tuleva:{mitat:[3.35,2.55,4.78]}
};

// Puolileveys, puolisyvyys ja korkein kohta metreinä. Kaikki pohjat umpinaisia.
for(const [nimi,w,d,h,vanha=h] of [
  ['sauna',2.85,2.20,4.72,4.31],
  ['pulpettimokki',3.95,2.50,4.22],
  ['huvila',3.90,3.20,6.68,6.40],
  ['pariaitta',4.40,2.40,4.08],
  ['pesutupa',4.80,2.90,4.40,4.06],
  ['vastaanotto',4.30,3.10,4.92],
  ['kausivaunu',3.20,1.35,2.94,2.78]
]){
  sarja[nimi]={nyky:{mitat:[w,d,h]},tuleva:{mitat:[w,d,vanha]}};
}
