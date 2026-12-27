/* Lautturi · kaupunkien auto. Etäisyydet metreinä, aika sekunteina.
 * +x itään, +z etelään. Kulma 0 osoittaa itään kuten pelaajalla.
 * Käyttöliittymä ohjaa vain yhtä kulkutapaa kerrallaan. */
(function(root){
'use strict';
const {abs,atan2,cos,hypot,min,max,sin,PI}=Math;
const TOP=100/3.6, ACCEL=12, BRAKE=36;
const HALF=1.90, SIDE=.85, PERSON=.32;
const parking={hki:[365.95,207.9],tre:[236.1,290.8],jyv:[374.6,321.3]};
const wrap=a=>atan2(sin(a),cos(a));
const clamp=(n,lo,hi)=>max(lo,min(hi,n));

// Etäisyys korin reunaan auton omassa koordinaatistossa.
function gap(p,x,z,c,s){
  const dx=p.x-x,dz=p.z-z;
  return hypot(max(0,abs(dx*c+dz*s)-HALF),max(0,abs(dz*c-dx*s)-SIDE))
}

function create(S,cityId,saved){
  if(!Object.hasOwn(parking,cityId)||S.drill)return null;
  const {P,W}=S;
  const street=()=>!P.dead&&!S.trip?.local?.()&&!S.trip?.cycling?.();
  // W.free sallii aivan kartan reunan, mutta siellä V1 ei kelpuuta pelaajaa.
  // Varmista että moottori hyväksyisi keskipisteen ja poistumispaikan sellaisinaan.
  function standing(x,z){
    return W.free(x,z,PERSON)&&!W.resolve?.({x,z},PERSON)
  }
  // W.free:n estehaku on tehty pienille säteille. Peitä koko 3,8 × 1,7 m
  // kori 6 × 3 limittäisellä kiekolla. Puolikas lävistäjä on 0,425 m.
  function fits(x,z,c,s,hits){
    if(hits?!W.free(x,z,PERSON,hits):!standing(x,z))return false;
    for(let i=-5;i<=5;i+=2){
      const u=i*HALF/6;
      for(let j=-1;j<=1;j++){
        const v=j*SIDE*2/3;
        if(!W.free(x+c*u-s*v,z+s*u+c*v,.50,hits))return false
      }
    }
    return true
  }
  function zombie(f){return f.t==='raato'&&f.hp>0}
  function occupied(x,z,c,s){
    for(const n of S.walkers||[])if(gap(n,x,z,c,s)<.51)return true;
    const b=S.trip?.bike;
    if(b&&!b.riding&&gap(b,x,z,c,s)<.43)return true;
    for(const n of S.robots||[])if(abs(n.x-x)<3&&abs(n.z-z)<3&&gap(n,x,z,c,s)<.73)return true;
    for(const n of S.foes||[])if(!n.dead&&!zombie(n)&&abs(n.x-x)<3&&abs(n.z-z)<3&&gap(n,x,z,c,s)<.40)return true;
    return false
  }
  function clear(x,z,a,hits){
    const c=cos(a),s=sin(a);
    return fits(x,z,c,s,hits)&&!occupied(x,z,c,s)
  }

  // V1: hyväksy vain saman kaupungin kelvollinen paikka. Pelkkä autokenttä
  // ei voi siirtää pelaajaa eikä ohittaa toista kulkutapaa. Paluu pysähdyksissä.
  let [x,z]=parking[cityId],a=0,v=0,driving=false;
  const debris=W.debris||new Map();
  W.restoreProps?.(saved);
  if(saved?.v===1&&saved.city===cityId&&typeof saved.riding==='boolean'&&
     [saved.x,saved.z,saved.a].every(Number.isFinite)&&abs(saved.a)<=PI&&
     fits(saved.x,saved.z,cos(saved.a),sin(saved.a))){
    ({x,z,a}=saved);
    driving=saved.riding&&street()&&hypot(x-P.x,z-P.z)<.01
  }else if(!clear(x,z,a)){
    // Vanha matka on voinut jättää pyörän juuri auton lähtöpaikkaan.
    for(const [dx,dz] of [[-2,0],[2,0],[0,2.5],[-3,2.5],[3,2.5],[0,5]]){
      if(clear(x+dx,z+dz,a)){x+=dx;z+=dz;break}
    }
  }
  function sync(){
    P.x=x;P.z=z;P.a=a;P.ta=v<0?wrap(a+PI):a;P.mv=abs(v)
  }
  if(driving)sync();
  const pose=()=>({x,z,a,riding:driving});
  const save=()=>({v:1,city:cityId,x,z,a,riding:driving&&!P.dead,
    ...(debris.size?{cleared:Array.from(debris.values(),({o,x,z})=>[o.m,o.x,o.z,x,z])}:{})});

  // Myös lyhyen siirtymän kaikki välipisteet tarkistetaan. Älä kulje
  // seinän tai kulkijan läpi sisään noustessa tai autosta poistuessa.
  function passable(tx,tz){
    const n=max(1,Math.ceil(hypot(tx-x,tz-z)/.1));
    for(let i=1;i<=n;i++){
      const u=x+(tx-x)*i/n,w=z+(tz-z)*i/n;
      if(!W.free(u,w,PERSON-1e-9))return false;
      for(const h of S.walkers||[])if(hypot(h.x-u,h.z-w)<.72)return false;
      const b=S.trip?.bike;
      if(b&&hypot(b.x-u,b.z-w)<.68)return false
    }
    return true
  }
  function canEnter(){
    return !driving&&street()&&hypot(P.x-x,P.z-z)<3.4&&
      gap(P,x,z,cos(a),sin(a))<=1.75&&clear(x,z,a)&&passable(P.x,P.z)
  }
  function exit(){
    const c=cos(a),s=sin(a);
    for(const u of [0,-.85,.85,-1.48,1.48])for(const side of [-1,1]){
      const tx=x+c*u-s*side*1.48,tz=z+s*u+c*side*1.48;
      if(!standing(tx,tz)||!passable(tx,tz))continue;
      if(S.foes?.some(f=>!f.dead&&hypot(f.x-tx,f.z-tz)<.8))continue;
      if(S.robots?.some(r=>hypot(r.x-tx,r.z-tz)<1.08))continue;
      P.x=tx;P.z=tz;
      return true
    }
    return false
  }
  function toggle(){
    if(!street())return false;
    if(driving){if(!exit())return false}
    else if(!canEnter())return false;
    driving=!driving;
    v=P.mv=P.kx=P.kz=P.cd=P.aimT=0;
    S.want=S.attack=S.aim=null;P.cast=9;
    if(driving)sync();else P.ta=a;
    return true
  }

  // Ajovaihde antaa kaasun etumerkin kameran suunnasta riippumatta.
  const marks=[];
  function contact(f,dir){
    f.hp=0;f.dead=true;f.seen=false;f.down=dir;f.fall=1;
    f.mv=f.kx=f.kz=f.flash=0;
    // Sama V1:n kaatunut tila kuin muilla zombeilla. Jälki on hetkellinen.
    if(marks.length>=12)marks.shift();
    marks.push({x:f.x,z:f.z,a:dir,time:S.t||0,len:0})
  }
  function trails(){
    while(marks.length&&(S.t||0)-marks[0].time>=2.2)marks.shift();
    return marks
  }
  // Ehdokkaita kerätään koko korin alueelta. Siirrä ne vasta kun
  // rakennukset, jalankulkijat ja muut kiinteät esteet on tarkistettu.
  function scatter(o,c,s,speed){
    W.moved.add(o);
    const side=(o.z-z)*c-(o.x-x)*s<0?-1:1,scale=min(1,abs(speed)/TOP);
    let u=o.x,w=o.z;
    for(let d=.2;d<=1;d+=.2){
      const f=(1.6+scale*3)*d*Math.sign(speed),r=side*(2+scale)*d;
      const nx=o.x+c*f-s*r,nz=o.z+s*f+c*r;
      if(!W.free(nx,nz,.24))break;
      u=nx;w=nz
    }
    debris.set(o,{o,x:u,z:w,time:S.t,lift:.64+scale*1.4,spin:side*(2+3*scale)})
  }
  function step(dt,forward=0,steer=0){
    if(!driving||!(dt>0)||!Number.isFinite(dt))return;
    if(!street()){driving=false;v=P.mv=0;return}
    const hits=new Set();
    const gas=Number.isFinite(forward)?clamp(forward,-1,1):0;
    const turn=Number.isFinite(steer)?clamp(steer,-1,1):0;
    if(!v&&!gas&&!turn)return;
    const wanted=gas*(gas<0?4:TOP);
    dt=min(dt,1);
    // Valitse mahdolliset kontaktit kerran. Tarkista sen jälkeen jokainen
    // hyväksytty väliaskel, jotta ruutukello ei vaikuta lopputulokseen.
    const range=TOP*dt+3,near=[];
    for(const f of S.foes||[])if(!f.dead&&zombie(f)&&abs(x-f.x)<range&&abs(z-f.z)<range)near.push(f);
    const count=Math.ceil(dt*max(60,(min(TOP,abs(v)+ACCEL*dt)+10)/.1)),h=dt/count;
    for(let i=0;i<count;i++){
      const rate=abs(wanted)>abs(v)&&wanted*v>=0?ACCEL:BRAKE;
      let speed=v+clamp(wanted-v,-rate*h,rate*h);
      if(speed*v<0)speed=0;
      const distance=(v+speed)*.5*h;
      const yaw=turn*(distance<0?-1:1)*(2.65-1.35*abs(speed)/TOP);
      const next=wrap(a+yaw*h);
      const c=cos(next),s=sin(next),tx=x+distance*c,tz=z+distance*s;
      hits.clear();
      if(!clear(tx,tz,next,distance?hits:null)){
        if(abs(v)>2)S.ev?.push({e:'crash',speed:abs(v),loose:false});
        v=0;break
      }
      if(hits.size){
        for(const o of hits)scatter(o,c,s,speed);
        S.ev?.push({e:'crash',speed:abs(speed),loose:true});
        for(const o of hits)if(o.m==='bench'||o.m==='bin'){speed*=.87;break}
      }
      x=tx;z=tz;a=next;v=speed;
      if(!distance)continue;
      for(const m of marks)if((S.t||0)-m.time<.85)m.len=min(3.1,m.len+abs(distance));
      for(const f of near)if(!f.dead&&gap(f,x,z,c,s)<.30)contact(f,distance<0?wrap(a+PI):a)
    }
    sync()
  }
  return {riding:()=>driving,canEnter,toggle,step,speed:()=>abs(v),reversing:()=>v<0,pose,save,trails,debris}

}
const api={create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.LautturiAuto=api;
})(globalThis);
