/* Nyrkit, potkut, horjahdukset ja kaatumiset asentoina. Ei tilaa eikä piirtoa.
   Säännöt (toiminta.js) valitsevat iskun ja ajan, index.html piirtää. Kumpikin lukee saman asennon. */
(function(root){
'use strict';
const {sin,cos,PI,min,max,exp,abs}=Math,TAU=2*PI;
const clamp=x=>min(1,max(0,x)),ease=x=>x*x*(3-2*x),wrap=a=>a-TAU*Math.floor((a+PI)/TAU);
/* Asento lukujonona. Kädet ja jalat ovat hahmon omassa suunnassa: vasemmalle, korkeus maasta, eteen.
   twist ja turn + kääntävät oikealle, pitch + eteen, lean + oikealle. foot-kärki p on varpaiden kulma. */
const NAMES=['twist','pitch','lean','dip','fwd','hop','turn'];
const P=(twist,pitch,lean,dip,fwd,hop,turn,right,left,rf,lf,own=1)=>
  [twist,pitch,lean,dip,fwd,hop,turn,...right,...left,...rf,...lf,own];
const GR=[-.17,.98,.24],GL=[.17,.99,.35],FR=[-.15,0,-.17,0],FL=[.13,0,.2,0];
const guard=P(.34,.12,0,.06,0,0,0,GR,GL,FR,FL),loose=P(0,0,0,0,0,0,0,[-.3,.6,.1],[.3,.6,.1],[-.11,0,0,0],[.11,0,0,0],0);
/* hit ja span sekunteina. Avaimen aika 1 on osuma, 2 paluu suojaukseen. limb johtaa iskua.
   power: osuuden kerroin, throwBack: työntö, lunge: askel ilman kohdetta, seek: mistä asti tavoitellaan. */
const moves={
 jab:{kind:'hand',limb:'left',hit:.1,span:.31,power:.6,push:2.4,lunge:.08,seek:2.15,drag:.75,fall:false,keys:[
  [.42,P(.02,.06,.04,.09,-.05,0,0,[-.18,1,.2],[.24,.92,.06],FR,FL)],
  [1,P(.86,.16,.03,.07,.19,0,0,[-.15,1.02,.2],[.02,1.02,1.02],[-.15,.03,-.16,.35],[.12,0,.36,0])],
  [1.28,P(.94,.17,.03,.08,.2,0,0,[-.15,1.02,.2],[0,1.02,1.04],[-.15,.03,-.16,.35],[.12,0,.36,0])]]},
 cross:{kind:'hand',limb:'right',hit:.14,span:.37,power:.7,push:4,lunge:.14,seek:2.2,drag:.6,fall:false,keys:[
  [.48,P(1.02,.02,.1,.13,-.07,0,0,[-.4,.9,-.2],[.13,1.04,.32],[-.17,0,-.2,0],[.13,0,.24,0])],
  [1,P(-.96,.26,-.06,.1,.3,0,0,[.02,1.02,1.2],[.3,.94,.02],[-.13,.07,-.1,.75],[.13,0,.38,0])],
  [1.3,P(-1.08,.28,-.07,.12,.32,0,0,[.05,1,1.22],[.32,.92,0],[-.13,.08,-.08,.8],[.13,0,.38,0])]]},
 // Edellinen suora jätti vasemman kyljen taakse. Heijari vie sen vielä pidemmälle ja päästää irti.
 heijari:{kind:'hand',limb:'left',hit:.27,span:.68,power:1.2,push:6.5,lunge:.24,seek:2.3,drag:.35,fall:true,keys:[
  [.34,P(-1.35,.12,-.2,.2,-.14,0,-.38,[-.12,1,.3],[.5,.72,-.5],[-.16,0,-.02,0],[.18,0,-.22,0])],
  [.62,P(-1.6,.1,-.24,.23,-.12,0,-.5,[-.1,1.02,.28],[.62,.7,-.52],[-.16,0,.04,0],[.18,.03,-.2,.3])],
  [.84,P(-.35,.14,-.08,.1,.12,.02,-.12,[-.24,.94,.1],[.74,.96,.32],[-.16,0,.1,0],[.16,.06,.02,.4])],
  [1,P(.62,.2,.08,.04,.3,.05,.22,[-.36,.86,-.12],[.1,1.12,1.16],[-.16,.05,-.04,.5],[.13,0,.42,0])],
  [1.22,P(1.5,.24,.2,.09,.34,.02,.55,[-.42,.84,-.26],[-.52,1.2,.66],[-.18,.06,-.08,.7],[.12,0,.44,0])],
  [1.55,P(1.35,.2,.14,.13,.22,0,.4,[-.34,.8,-.1],[-.38,.95,.4],[-.17,0,-.1,.2],[.13,0,.36,0])]]},
 hyppy:{kind:'kick',limb:'right',hit:.3,span:.8,power:1.15,push:9,lunge:.85,seek:2.7,drag:.12,fall:true,keys:[
  [.38,P(.24,.42,0,.24,-.08,0,0,[-.42,.56,-.38],[.42,.56,-.38],[-.13,0,-.14,0],[.13,0,.12,0])],
  [.72,P(.1,.02,.02,0,.06,.27,0,[-.34,1.12,.16],[.36,1.16,.2],[-.1,.5,.24,.2],[.12,.2,-.16,.8])],
  [1,P(-.42,-.46,.06,0,.22,.42,0,[-.52,1.06,-.3],[.46,1.34,.3],[-.02,.84,1.2,-.95],[.13,.5,-.06,.9])],
  [1.3,P(-.46,-.44,.06,0,.24,.37,0,[-.54,1.02,-.28],[.48,1.3,.28],[-.02,.78,1.2,-.9],[.13,.46,-.06,.9])],
  [1.62,P(-.1,.36,0,.22,.14,0,0,[-.46,.72,.02],[.46,.76,.06],[-.13,0,.36,0],[.14,0,-.16,0])]]},
 kirves:{kind:'kick',limb:'right',hit:.38,span:.86,power:1.15,push:2,lunge:.3,seek:2.35,drag:.15,fall:true,slam:true,keys:[
  [.24,P(.4,.2,.05,.13,-.05,0,0,[-.36,.8,-.1],[.3,.94,.24],[-.15,.02,-.32,.5],[.13,0,.08,0])],
  [.56,P(-.12,-.34,.05,0,0,.07,0,[-.5,.98,-.18],[.48,1.02,.02],[-.06,1.3,.56,-1.3],[.13,.03,0,.4])],
  [.76,P(-.2,-.42,.05,0,.03,.1,0,[-.56,1.1,-.12],[.54,1.12,0],[-.03,1.52,.46,-1.45],[.13,.05,0,.5])],
  [1,P(-.36,.56,0,.17,.2,0,0,[-.52,.7,-.42],[.44,1.12,-.2],[-.02,.04,.94,-.35],[.14,0,-.1,.2])],
  [1.3,P(-.36,.5,0,.18,.2,0,0,[-.52,.68,-.4],[.42,1.04,-.12],[-.02,.03,.94,-.1],[.14,0,-.1,.2])]]},
 // Kirjoitettu vasemmalle kiertäväksi. Oikealle sama peilataan.
 kierto:{kind:'kick',limb:'right',hit:.36,span:.86,power:1.15,push:6.5,lunge:.22,seek:2.35,drag:.12,fall:true,wide:true,keys:[
  [.24,P(.85,.14,.05,.17,0,0,.55,[-.3,.86,.16],[.1,.9,.34],[-.17,0,-.1,0],[.13,0,.08,0])],
  [.55,P(-.5,.1,0,.04,0,.05,-2.5,[-.12,.9,.26],[.12,.92,.26],[-.16,.3,.1,.2],[.08,.02,.02,.4])],
  [.8,P(-.5,-.24,.14,0,.02,.1,-4.25,[-.44,.98,-.12],[.42,1.06,.12],[-.14,.82,1.06,-.5],[.07,.04,-.02,.6])],
  [1,P(-.42,-.3,.18,0,.05,.1,-TAU,[-.54,.96,-.3],[.5,1.14,.16],[-.06,.9,1.16,-.7],[.07,.04,-.02,.6])],
  [1.22,P(-.3,-.14,.12,.04,.05,.04,-7.5,[-.52,.9,-.24],[.5,1.02,.12],[-.12,.62,.96,-.4],[.08,0,0,.2])],
  [1.56,P(.24,.22,0,.18,.02,0,-6.75,[-.36,.78,.14],[.36,.84,.22],[-.17,0,-.08,0],[.13,0,.16,0])]]}
};
for(const m of Object.values(moves))m.turns=m.wide?-TAU:0;
const combo=['jab','cross','heijari'];
function mirror(v){
 const o=v.slice();
 for(const i of [0,2,6])o[i]=-v[i];
 for(let i=0;i<3;i++){o[7+i]=v[10+i];o[10+i]=v[7+i]}
 for(let i=0;i<4;i++){o[13+i]=v[17+i];o[17+i]=v[13+i]}
 for(const i of [7,10,13,17])o[i]=-o[i];
 return o
}
// Epätasavälinen Catmull–Rom: vauhti jatkuu avaimesta toiseen eikä liike nyi.
function track(keys,u){
 let i=0;while(i<keys.length-2&&u>keys[i+1][0])i++;
 const [t0,a]=keys[i],[t1,b]=keys[i+1],p=keys[i-1],n=keys[i+2],h=t1-t0,q=clamp((u-t0)/h),q2=q*q,q3=q2*q;
 return a.map((v,j)=>{
  const s=p?(b[j]-p[1][j])/(t1-p[0]):0,e=n?(n[1][j]-v)/(n[0]-t0):0;
  return (2*q3-3*q2+1)*v+(q3-2*q2+q)*h*s+(3*q2-2*q3)*b[j]+(q3-q2)*h*e
 })
}
/* Isku syntyy asennosta, jossa keho juuri on. gap on matka, joka ojennetaan piirrossa kohteeseen asti. */
function start(name,{from=loose,flip=false,slow=1,gap=0,...extra}={}){
 const m=moves[name],turn=(flip?-1:1)*m.turns,end=guard.slice();end[6]=turn;
 const head=from.slice();head[6]=wrap(head[6]);
 return {...extra,kind:m.kind,move:name,limb:flip?(m.limb==='left'?'right':'left'):m.limb,flip,gap,age:0,
  hit:m.hit*slow,span:m.span*slow,done:false,
  keys:[[0,head],...m.keys.map(([t,v])=>[t,flip?mirror(v):v]),[2,end]]}
}
const phase=(g,age=g.age)=>age<g.hit?age/g.hit:min(2,1+(age-g.hit)/(g.span-g.hit));
function vector(g,age=g.age){
 const u=phase(g,age),v=track(g.keys,u);
 if(g.gap){const k=g.gap*ease(clamp(u))*(1-ease(clamp((u-1.3)/.7)));v[4]+=k;for(const i of [9,12,15,19])v[i]+=k}
 for(const i of [14,18])v[i]=max(0,v[i]);
 v[21]=clamp(v[21]);return v
}
// Nyrkki ja jalkaterä kasvavat juuri osuman ympärillä.
const blow=u=>u<1?ease(clamp((u-.55)/.45)):1-ease(clamp((u-1.15)/.5));
function figure(v,g=null){
 const o={};NAMES.forEach((k,i)=>o[k]=v[i]);
 const own=clamp(v[21]),b=g?.limb?blow(phase(g)):0;
 return Object.assign(o,{turn:wrap(v[6]),right:v.slice(7,10),left:v.slice(10,13),feet:{right:v.slice(13,17),left:v.slice(17,21)},
  own,step:own,lead:1,limb:g?.limb||'',kick:g?.kind==='kick',blow:b,strike:!!g?.limb})
}
// Suojaus pysyy hetken pystyssä sarjan jatkoa varten ja laskee sitten.
const settle=(from,t)=>track([[0,from],[1,guard],[2.4,guard],[4,loose]],min(4,t/.2));
/* Lyövän nyrkin tai jalkaterän paikka hahmon suunnassa, kierros mukana. Ilmavana näytteistää tätä. */
function tip(g,age){
 const v=vector(g,max(0,age)),i=g.kind==='kick'?(g.limb==='right'?13:17):g.limb==='right'?7:10;
 const c=cos(v[6]),s=sin(v[6]),x=v[i],z=v[i+2];
 // turn kääntää oikealle, eli eteenpäin osoittava jalka siirtyy vasemmalta katsoen negatiiviseen.
 return [x*c-z*s,v[i+1],x*s+z*c]
}
/* Horjahdus ja kaatuminen. dir on maailman suunta, johon keho lentää. */
const FALL={drop:.34,lie:.58,rise:.62,sit:.6};
const fallTime=FALL.drop+FALL.lie+FALL.rise;
const stumbleTime=p=>.42+.24*p;
function react(kind,dir,power=1,extra={}){return {kind,dir,power,age:0,up:0,sit:0,jolt:0,...extra}}
/* held: voimat ovat lopussa. Kaatunut nousee istumaan ja odottaa siinä. Palauttaa false, kun on ohi. */
function advance(r,dt,held){
 r.jolt=max(0,r.jolt-dt/.3);
 if(r.kind!=='fall'){r.age+=dt;return r.age<stumbleTime(r.power)}
 const down=FALL.drop+FALL.lie;
 if(r.age<down){r.age=min(down,r.age+dt);return true}
 if(held&&!r.up){r.age+=dt;r.sit=min(1,r.sit+dt/FALL.sit);return true}
 r.up+=dt/FALL.rise;return r.up<1
}
const still={tilt:0,shift:0,lift:0,dip:0,pitch:0,nod:0,flail:0,flop:0,sit:0,roll:0,dir:0,wave:0,down:false};
function shape(r){
 if(!r)return still;
 const {power,dir}=r;
 if(r.kind!=='fall'){
  const u=clamp(r.age/stumbleTime(power)),w=u<.2?ease(u/.2):(1-ease((u-.2)/.8)),sway=sin(15*r.age)*(1-u)*w;
  return {...still,dir,tilt:(.4*w+.1*sway)*power,shift:.2*power*w,dip:.09*w*power,nod:w*power,flail:clamp(1.15*w*power),
   roll:.16*sway*power*(r.side||1),wave:r.age,pitch:-.1*w}
 }
 const q=clamp(r.age/FALL.drop),v=ease(clamp(r.up)),s=ease(r.sit)*(1-v),after=max(0,r.age-FALL.drop);
 // Selkä iskee maahan, pomppaa kerran ja jää. Voimakas isku nostaa jalat ilmaan.
 const bounce=after<.34?abs(sin(PI*after/.17))*exp(-9*after):0,flat=q**1.7,down=(1-ease(r.sit))*(1-v);
 const breath=.02*sin(2.6*r.age),up=sin(PI*clamp(r.up));
 return {dir,power,wave:r.age,down:true,
  tilt:1.44*flat*down-.2*bounce*down+.13*s,shift:.16*power*flat*(1-v),
  lift:(.3*power*sin(PI*q)*(r.slam?.25:1)+.13*flat+.07*bounce)*down,
  dip:.06*sin(PI*q)+.4*s+.22*up*(1-r.sit*.5),pitch:-.12*q*down+(.42+breath)*s+.4*up+.18*r.jolt,
  nod:sin(PI*q)*.8-.35*flat*down-.34*s+.5*r.jolt,flail:clamp(1.4*sin(PI*min(1,q*.62)))*down,
  flop:clamp(flat*1.1)*down*(1-.35*bounce),sit:s,roll:(r.side||1)*(.16*sin(PI*q)*down+.05*s)}
}
const api={moves,combo,guard,loose,start,phase,vector,figure,settle,tip,blow,react,advance,shape,FALL,fallTime,stumbleTime};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.LautturiTappelu=api
})(globalThis);
