// Piirto. Säännöt päättävät sijainnin ja tapahtumat, tämä lohko näyttää ne.
function laaksokuva(canvas,prefs){
  'use strict';
  const {min,max,sin,cos,sqrt,abs,hypot,atan,atan2,floor,pow,exp,sign}=Math;
  const {clamp,sat,smooth,follow,lerp,wrap,PI,TAU,height,ground:floorAt,slope,surface,maps,water}=Maa;
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL 2');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let seed=67135;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rand=(a,b)=>a+(b-a)*random();
