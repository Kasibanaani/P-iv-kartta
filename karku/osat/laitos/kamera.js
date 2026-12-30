// Sisällä seinä voi tulla katselusuuntaan myös sivulta kesken käännöksen.
// Mittaa koko kameran kääntöympyrä, jotta nurkan tai karmin ohitus ei
// pudota etäisyyttä yhtäkkiä. M1:n jousitus hoitaa varsinaisen liikkeen.
Laitos.kamera=({back,pitch,g})=>{
  const p=g.boy;
  // Ytimen törmäysruutu on 12 m. Kolme näytettä akselilla kattaa
  // pisimmänkin kameran ja sen jarrutusmatkan, myös ruudun rajalla.
  const tila=(x,z)=>{
    let d2=100;
    for(let i=-10;i<=10;i+=10)for(let j=-10;j<=10;j+=10)
      for(const o of Maa.around(x+i,z+j)){
        if(o.h<1)continue; // matalat sokkelit jäävät kameran alle
        const a=max(0,abs(x-o.x)-o.hw),b=max(0,abs(z-o.z)-o.hd);
        d2=min(d2,a*a+b*b);
      }
    return sqrt(d2);
  };
  // Ennakoi jousen viive juostessa. Varaa reunaan tila myös sivuttaiselle
  // siirtymälle ja lähipinnalle. Etäisyyssäätö säilyy ahtaassakin tilassa.
  let vapaa=tila(p.x,p.z);
  if(p.v>0)vapaa=min(vapaa,tila(p.x+p.vx*.43,p.z+p.vz*.43));
  const lyhin=1.15,vara=max(.01,vapaa-1.35-lyhin),toive=back-lyhin;
  const matka=lyhin+toive*vara/Math.cbrt(toive**3+vara**3);
  // Oven hartia alkaa 3,2 m korkeudelta. Kuvasuhteesta tuleva lisäkulma
  // on enintään 0,215 rad. Pidä silmä senkin kanssa aukon alapuolella.
  const kulma=min(pitch,Math.atan(2.02/back)-.216)+.22*(1-smooth((matka-lyhin)/1.5));
  return {back:matka,pitch:kulma};
};
