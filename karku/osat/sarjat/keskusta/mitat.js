// Koko pohja on umpinainen. Harjan ehjä pää jää samaan korkeuteen.
sarja.liiketalo={
  nyky:{mitat:[7.2,4.8,8.4]},
  tuleva:{mitat:[7.2,4.8,8.4]}
};

// Puolileveys, puolisyvyys ja korkein kohta metreinä. Koko pohja suljettu.
// Järjestys on sama kuin katselukadulla. Rännit ja räystäät ovat koristelua.
function talo(nimi,w,d,nyky,tuleva=nyky){
  sarja[nimi]={nyky:{mitat:[w,d,nyky]},tuleva:{mitat:[w,d,tuleva]}};
}
talo('puoti',4.2,5.2,7.2,6.65);
talo('kulmatalo',7.6,5.2,9.9,9.45);
talo('tiilikonttori',6.6,4.7,6.7);
talo('puutalo',8.5,4.2,6.8);
talo('liikerivi',9.6,4.6,4.55,4.1);
talo('kioski',2.5,2.2,4.65,4.05);
talo('elokuvateatteri',5.5,7,8.4,7.7);
