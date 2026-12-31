// Yksi umpinainen pohja kummassakin ajassa. Ylin kohta on kiukaan piippu.
sarja.rantasauna={
  nyky:{mitat:[2.8,2.15,5.08]},
  tuleva:{mitat:[2.8,2.15,4.52]}
};

// Puolileveys, puolisyvyys ja ylin kohta metreinä. Myös kumollaan oleva
// vene on umpinainen este. Rannalle ei vielä sijoiteta mitään.
function rantakohde(id,w,d,h,jaannos=h){
  sarja[id]={nyky:{mitat:[w,d,h]},tuleva:{mitat:[w,d,jaannos]}};
}
rantakohde('uimahuone',2.65,2.35,5.35,4.39);
rantakohde('verkkoaitta',2.35,3.25,5.36,4.92);
rantakohde('rantakahvila',4.65,2.9,3.98,3.98);
rantakohde('pumppaamo',3.3,2.45,6.25,5.7);
rantakohde('pukukopit',3.45,1.48,3.52,3.52);
rantakohde('soutuvene',2.43,.87,.99,.82);
rantakohde('sektoriloisto',1.24,1.24,6.6,6.15);
