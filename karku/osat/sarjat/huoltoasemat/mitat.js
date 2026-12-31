// Koko asemarakennus on suljettu myös Tuhkatuulessa. Korkeus kyltin yläreunaan.
sarja.tienvarsi={
  nyky:{mitat:[6.6,4,6.6]},
  tuleva:{mitat:[6.6,4,6.6]}
};

// Puolileveys, puolisyvyys, korkein kohta. Kaikissa yksi umpinainen pohja.
for(const [nimi,w,d,korkeus,jaljella] of [
  ['funkis',      5.8,3.7,7.4,6.9],
  ['kahvila',     6.4,4.2,6.7,5.8],
  ['korjaamo',    7.8,5.5,6.3,5.6],
  ['pesuhalli',   4.5,6.5,6.2,6.2],
  ['rengasliike', 7.0,4.8,6.6,6.6],
  ['grilli',      3.5,2.7,4.5,4.5],
  ['taukotupa',   7.2,4.4,5.9,5.9]
]){
  sarja[nimi]={nyky:{mitat:[w,d,korkeus]},tuleva:{mitat:[w,d,jaljella]}};
}
