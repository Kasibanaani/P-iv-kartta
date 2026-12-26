/* Lautturi – yhden pyörän pysyvä tila. Mitat metreinä, x itään, z etelään.
 * Kulma kuten pelaajalla, 0 itään ja -π/2 pohjoiseen. Ei omaa tallennusavainta. */
(function(root){
'use strict';
const {cos,sin,hypot,PI}=Math;
const SPEED=20/3.6, RADIUS=.32, REACH=1.9;
const finite=Number.isFinite;
const rotation=new WeakMap(); // Renkaiden vaihe ei ole pelitilaa.

function create(saved,spawn){
  if(saved&&finite(saved.x)&&finite(saved.z)&&finite(saved.a)&&typeof saved.riding==='boolean'){
    return {...saved};
  }
  if(!Array.isArray(spawn)||!finite(spawn[0])||!finite(spawn[1]))throw TypeError('Pyörältä puuttuu lähtöpaikka');
  return {x:spawn[0],z:spawn[1],a:-PI/2,riding:false};
}

function speed(bike){return bike?.riding?SPEED:null}
function canUseBat(bike){return !bike?.riding}

// Kutsu moottorin törmäysratkaisun jälkeen. Paikallaan oleva pyörä ei seuraa pelaajaa.
function sync(bike,P){
  if(!bike.riding)return;
  const d=hypot(P.x-bike.x,P.z-bike.z);
  rotation.set(bike,((rotation.get(bike)||0)+d/.32)%(6*PI));
  bike.x=P.x;bike.z=P.z;bike.a=P.a;
}

// Moottorin resolve voi jättää kosketuspisteen liukuluvun pyöristyksen
// verran esteen sisään. Sama tarkistus kumpaankin suuntaan.
function clear(free,x,z){return free(x,z,RADIUS)||free(x,z,RADIUS-1e-9)}

// Lyhyt siirtymä satulaan tai sen viereen ei saa ohittaa seinää tai kaidetta.
function accessible(P,x,z,free){
  if(!clear(free,x,z))return false;
  const n=Math.ceil(hypot(x-P.x,z-P.z)/.1);
  for(let i=1;i<n;i++){
    if(!clear(free,P.x+(x-P.x)*i/n,P.z+(z-P.z)*i/n))return false;
  }
  return true;
}

function canMount(bike,P,free){
  return !bike.riding&&!P.dead&&hypot(bike.x-P.x,bike.z-P.z)<=REACH&&accessible(P,bike.x,bike.z,free);
}

// Paluuarvo kertoo onnistuiko vaihto kumpaan tahansa suuntaan.
// Jätä aina sama pyörä sen viimeiseen ajopisteeseen. Vain pelaaja siirtyy sivuun.
function toggle(bike,P,free){
  if(P.dead)return false;
  if(!bike.riding){
    if(!canMount(bike,P,free))return false;
    P.x=bike.x;P.z=bike.z;P.a=P.ta=bike.a;
    bike.riding=true;
    return true;
  }
  // Kulmapisteessä jätettävä pyörä pitää voida ottaa myös takaisin.
  if(!clear(free,P.x,P.z))return false;
  for(const r of [.74,.53])for(const angle of [PI/2,-PI/2,PI*3/4,-PI*3/4,PI/4,-PI/4,PI,0]){
    const x=P.x+r*cos(P.a+angle),z=P.z+r*sin(P.a+angle);
    if(!accessible(P,x,z,free))continue;
    sync(bike,P);
    bike.riding=false;
    P.x=x;P.z=z;
    return true;
  }
  return false;
}

// Kutsu onnistuneen vaihdon yhteydessä pelaajan omasta syötteestä.
// Painike ja piirto ilmaisevat tilan myös laitteilla, joista värinä puuttuu.
function feedback(bike,enabled){
  if(enabled&&typeof root.navigator?.vibrate==='function'){
    try{root.navigator.vibrate(bike.riding?[12,35,18]:15)}catch{}
  }
}

// Piirto maailman x,z-koordinaateissa. Pelikamera asettaa muunnoksen ennen kutsua.
// Kuvassa renkaat ja runko näkyvät hiukan sivusta, ajajan keskikohta jää vapaaksi.
function draw(ctx,bike,time=0){
  const ink='#101d26',rubber='#172027',metal='#afc7c4',paint='#44dcc7',warm='#ffbf66';
  const phase=rotation.get(bike)||0;
  ctx.save();
  try{
    ctx.translate(bike.x,bike.z);
    ctx.rotate(bike.a);
    ctx.lineCap=ctx.lineJoin='round';
    const line=(color,width,...p)=>{
      ctx.beginPath();ctx.moveTo(p[0],p[1]);
      for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    };
    const oval=(x,y,rx,ry,color,width=0)=>{
      ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*PI);
      if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
      else{ctx.fillStyle=color;ctx.fill()}
    };
    const tube=(...p)=>{line(ink,.092,...p);line(paint,.051,...p)};
    const stride=cos(phase/3)*.09;
    oval(.01,.115,.94,.155,'rgba(4,12,20,.35)');
    for(const x of [-.54,.54]){
      oval(x,0,.315,.124,rubber,.087);
      oval(x,0,.283,.099,metal,.023);
      for(let k=0;k<6;k++){
        const a=phase+k*PI/3;
        line(k===0?warm:'#819596',k===0?.041:.013,x,0,x+.27*cos(a),.091*sin(a));
      }
      oval(x,0,.055,.045,ink);
    }
    if(!bike.riding){
      line(metal,.035,-.54,0,-.035,.07,-.035,-.055,-.54,0);
      tube(-.54,0,-.17,-.21,-.04,.065,-.54,0);
      tube(-.17,-.21,.36,-.20,-.04,.065);
      line(ink,.063,-.17,-.21,-.21,-.29);
      oval(-.22,-.29,.164,.088,ink);
      oval(-.22,-.30,.141,.061,'#b37044');
      oval(-.035,.055,.079,.057,metal,.029);
      line(ink,.042,-.035+stride,-.16,-.035-stride,.24);
      line(metal,.045,-.10-stride,.24,.025-stride,.24);
    }else{
      tube(-.54,0,-.27,-.035);
      tube(.24,0,.42,-.105);
      line(metal,.045,-stride,-.25,stride,.25);
    }
    tube(.54,0,.36,-.20,.39,-.255);
    line(ink,.075,.29,-.36,.40,-.24,.40,.18,.30,.29);
    line(metal,.036,.29,-.36,.40,-.24,.40,.18,.30,.29);
    line(ink,.075,.29,-.36,.36,-.28);
    line(ink,.075,.30,.29,.37,.21);
    oval(-.66,-.115,.064,.047,'#ff6252');
    oval(.54,-.17,.082,.06,ink);
    oval(.54,-.17,.056,.041,'#fff2b4');
    if(!bike.riding){
      const k=.92+.08*sin(time*3);
      oval(0,0,1.06*k,.54*k,'rgba(113,247,218,.48)',.025);
    }
  }finally{ctx.restore()}
}

const api={create,toggle,speed,sync,draw,canMount,canUseBat,feedback};
root.LautturiPyora=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
