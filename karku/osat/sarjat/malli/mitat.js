// Ulkoseinät 13,6 × 16 m. Keskipiste on kohdassa (0, -3), pihan puoli +z.
// Päätyjen 6 m leveä kulkuväylä on auki koko matkalta. Seinä alkaa maasta,
// joten 5,2 m korkeudella alkava oven yläpuu ei ole törmäysseinä.
function piha(aita,paali){
  return [[5.9,9,.32,3.62,aita],[-5.34,8.5,2.46,1.48,paali]];
}
sarja.lato={
  nyky:{
    mitat:[7.25,11.48,9.6],
    seinat:[
      [-4.9,4.7,3.8,.6,5.6],[4.9,4.7,3.8,.6,5.6],
      [-4.9,-10.7,3.8,.6,5.6],[4.9,-10.7,3.8,.6,5.6],
      [-6.5,-3,.6,14.8,5.6],[6.5,-3,.6,14.8,5.6],
      ...piha(1.47,1.32)
    ]
  },
  tuleva:{
    mitat:[7.25,11.48,8],
    seinat:[
      [-4.9,4.7,3.8,.6,8],[4.9,4.7,3.8,.6,2.4],
      [-4.9,-10.7,3.8,.6,2.4],[4.9,-10.7,3.8,.6,8],
      [-6.5,-8,.6,4.8,2.4],[-6.5,-3,.6,5.2,1.65],[-6.5,2,.6,4.8,5.6],
      // Oikean sivun aukko yltää kohdasta z = -5,6 kohtaan -0,4.
      [6.5,-8,.6,4.8,5.6],[6.5,2,.6,4.8,2.4],
      ...piha(1.32,.76)
    ]
  }
};
