// Molemmissa ajoissa suljettu rakennus. Kellopääty säilyy harjaan asti.
sarja.asema={
  nyky:{mitat:[10.5,4.75,7.9]},
  tuleva:{mitat:[10.5,4.75,7.9]}
};

// Puolileveys, puolisyvyys sekä ylin kohta nyt ja myöhemmin.
// Kiinteä pohja säilyy silloinkin kun osa katosta luhistuu.
for(const [nimi,w,d,h,jaljella=h] of [
  ['makasiini',  9,   4.4, 6.4],
  ['asetinlaite',4.2, 3.2, 8.6,7.1],
  ['vahtitupa',  5.1, 4.1, 6.6,5.7],
  ['vesitorni',  3.6, 3.6,14.6,12],
  ['sahkokeskus',3.25,2.6, 5.2,4.3],
  ['ratapaja',   8,   5.2, 7.2],
  ['vaakakoppi', 2.3, 1.9, 3.8,3.4]
]){
  sarja[nimi]={nyky:{mitat:[w,d,h]},tuleva:{mitat:[w,d,jaljella]}};
}
