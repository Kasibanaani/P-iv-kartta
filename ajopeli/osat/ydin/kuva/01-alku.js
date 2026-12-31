// Piirto. Säännöt päättävät sijainnin ja tapahtumat, tämä lohko näyttää ne.
function maisemakuva(canvas,prefs){
  'use strict';
  const {min,max,sin,cos,sqrt,abs,hypot,atan,atan2,floor,pow,exp,sign}=Math;
  const {clamp,sat,smooth,follow,lerp,wrap,PI,TAU,height,ground:floorAt,slope,surface,maps,water}=Maa;
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL 2');
  // Kaikki näytönohjaimeen tehty kirjataan, jotta radan vaihto vapauttaa sen (vapauta).
  const luodut=[];
  for(const n of ['Texture','Buffer','VertexArray','Framebuffer','Program']){const tee=Object.getPrototypeOf(gl)['create'+n];gl['create'+n]=function(){const o=tee.call(gl);luodut.push([n,o]);return o}}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let seed=67135;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rand=(a,b)=>a+(b-a)*random();
  // Sama tekijä samoilla tiedoilla tekee työn vain kerran. 
  const done=new Map();
  function kerran(f,...a){
    let l=done.get(f);if(!l)done.set(f,l=[]);
    let e=l.find(e=>e.a.length===a.length&&e.a.every((v,i)=>v===a[i]));if(!e)l.push(e={a,v:f(...a)});return e.v;
  }
