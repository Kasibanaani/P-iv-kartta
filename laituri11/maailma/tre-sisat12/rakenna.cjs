'use strict';
// Aja node rakenna.cjs. Selaimeen tarvitaan vain sisat.json.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {talot,pienet}=require('./talot.cjs');
const {scenes,palettes,num,seed,group}=require('./kalusteet.cjs');
const id='tre-sisat12',rooms=[];

function make(building,[level,label,floor,plan,use],multi){
 const [key,name,door,[w,h],palette]=building;
 const buildingId='tre12-'+key,code=key+'-'+level;
 const colors=palettes[palette], [a,b,oak,light]=colors;
 const cx=w/2,cz=h/2, walls=[],items=[],zones=[];
 const entry=[cx,h-1.2],stairs=[cx,h-5.5];
 const put=(type,x,z,width,depth,tint)=>items.push([type,num(x),num(z),num(width),num(depth),tint]);
 const layout=use.split(' ');
 const borders=new Map();
 // Yhteinen seinä muodostetaan vain kerran. Molemmilta puolilta avatut
 // 1,6–2,4 metrin kulkuaukot leikataan ennen seinien kirjoittamista.
 function border(axis,pos,start,end,opening){
  if(pos===0||pos===(axis==='x'?w:h))return;
  const k=axis+pos;
  if(!borders.has(k))borders.set(k,{axis,pos,spans:[],gaps:[]});
  const {spans,gaps}=borders.get(k);
  spans.push([start,end]);
  if(opening){
   const m=(start+end)/2,r=Math.min(1.2,(end-start)*.115);
   gaps.push([num(m-r),num(m+r)]);
  }
 }
 function zone(key,x,z,u,v,open){
  const type=layout.shift();
  assert(scenes[type],code+' '+type);
  const [name,style]=scenes[type];
  const width=u-x,depth=v-z,X=(x+u)/2,Z=(z+v)/2;
  assert(Math.min(width,depth)>=7,code+' '+key+' '+width+'×'+depth);
  zones.push({id:key,name,box:[x,z,u,v],at:[num(X),num(Z)]});
  border('x',x,z,v,open.includes('w'));border('x',u,z,v,open.includes('e'));
  border('z',z,x,u,open.includes('n'));border('z',v,x,u,open.includes('s'));
  const n=seed(code+'-'+key),kinds=style.split(' ');
  const show=type==='cinema'||type==='lecture';
  const bay=type==='dance'||type==='gym'||type==='rehearsal';
  const bare=['concrete','tile'].includes(floor);
  if(!bare&&!show&&!bay)put('rug',X,Z,Math.min(4,width*.43),Math.min(3,depth*.37),n%2?a:b);
  // Väljä keskikäytävä ja avoin ristilinja läpi kaikkien neljän sivun.
  if(show){
   const seats=type==='cinema';
   put('poster',X,z+.32,Math.min(9,width*.6),.42,'#d7decd');
   put('rug',X,z+1.6,Math.min(10,width*.58),1.7,a);
   for(const sign of [-1,1]){
    const count=Math.min(7,Math.floor((width/2-1.5)/.88));
    for(let j=0;j<count;j++)for(let i=0;i<Math.min(5,Math.floor((depth-3)/1.28));i++){
     const q=z+2.85+i*1.28;
     if(Math.abs(q-Z)<1.05)continue;
     put('chair',X+sign*(1.65+j*.88),q,.59,.59,seats?a:oak);
    }
    for(let j=0;j<3;j++)put('lamp',X+sign*(width/2-.55),z+1.2+(depth-2.4)*j/2,.35,.35,light);
   }
   if(!seats)put('desk',X-2.3,z+1.43,1.7,.73,oak);
  }else{
   let q=0;
   for(const sz of [1,-1])for(const sx of [1,-1]){
    const dx=Math.min(width*.5-2.05,1.48+((n+q)%4)*.21);
    const dz=Math.min(depth*.5-2.05,1.48+((n+q*2)%4)*.19);
    group(put,kinds[(q+n)%4],sx===1?x+dx:u-dx,sz===1?z+dz:v-dz,sx,sz,colors);
    q++;
   }
   if(bay){
    put('mat',X,Z,Math.min(11,width*.56),Math.min(6,depth*.42),a);
    if(type==='gym')for(let i=-2;i<=2;i++)put('mat',X+i*1.7,Z,.84,1.88,i%2?b:'#a9c7b0');
   }
   if(width>=14){
    for(const side of [-1,1])for(const end of [-1,1]){
     const px=X+side*2.42,pz=Z+end*(depth/2-1.12);
     if(['library','stock','file','storage','cloth','store','drape'].includes(type)){
      put(type==='stock'?'cabinet':'shelf',px,pz,2.12,.54,oak);
     }else if(['dining','cafe','school','meeting','oven','kitchen','bench','art','breakfast'].includes(type)){
      put('table',px,pz,1.68,.78,oak);
      put(end===1?'paper':'cup',px+.26,pz,end===1?.32:.15,end===1?.24:.15,'#eee6ce');
      if(!['oven','kitchen','bench'].includes(type))put('chair',px-.35,pz-.85*end,.54,.52,a);
     }else put(side===end?'plant':'lamp',px,pz,.45,.45,side===end?'#63946a':light);
    }
   }
   // Etusaleihin omat saarekkeet. Istuimien ja hyllyjen väliin jää kiertoreitti.
   if(width>24&&depth>10)for(const side of [-1,1]){
    const px=X+side*width*.26;
    if(type==='gym'||type==='dance'){
     for(const j of [-1,1])put('lamp',px,Z+j*(depth/2-.61),.39,.39,light);
    }else{
     for(const end of [-1,1]){
      put('table',px,Z+end*2.2,2,.89,oak);
      put(type==='oven'?'cup':'book',px-.5,Z+end*2.2,.22,.23,b);
      put('chair',px+.35,Z+end*3.09,.58,.53,a);
     }
    }
   }
   if(depth>=14){
    for(const side of [-1,1])for(const end of [-1,1]){
     const px=X+side*(width/2-.71),pz=Z+end*2.45;
     put(['office','file','library','post','maps','bedroom'].includes(type)?'shelf':'counter',px,pz,.46,1.96,oak);
    }
   }
   // Mahdollinen ikkunaton keskushuone saa oman valon.
   if(!items.some(o=>o[0]==='lamp'&&o[1]>x&&o[1]<u&&o[2]>z&&o[2]<v))
    put('lamp',X+(width>=14?0.91:.66),z+.39,.33,.33,light);
  }
  const sky='#abd3df';
  if(!show&&type!=='film'&&type!=='photo'&&type!=='steam'){
   if(z===0)put('window',X,.12,Math.min(3.9,width*.35),.19,sky);
   if(x===0)put('window',.12,Z,.19,Math.min(3.2,depth*.34),sky);
   if(u===w)put('window',w-.12,Z,.19,Math.min(3.2,depth*.34),sky);
   if(v===h&&Math.abs(X-cx)>3)put('window',X,h-.12,Math.min(3,width*.31),.19,sky);
  }
 }
 const aisle=2.5+(seed(key)%4)*.25,west=cx-aisle,east=cx+aisle;
 function wing(left,start,pieces){
  const [l,r]=left?[0,west]:[east,w],step=(h-start)/pieces;
  for(let i=0;i<pieces;i++){
   const side=left?'w':'e',opening=(left?'e':'w')+(i>0&&((i+level)%2===0||plan==='B')?'n':'');
   zone(side+(i+1),l,num(start+i*step),r,num(start+(i+1)*step),opening);
  }
 }
 function north(count,v){
  for(let i=0;i<count;i++)zone('n'+(i+1),num(w*i/count),0,num(w*(i+1)/count),v,i>0&&plan==='C'?'sw':'s');
 }
 switch(plan){
 case 'A':case 'B':wing(true,0,plan==='A'?2:3);wing(false,0,3);break;
 case 'C':case 'D':case 'F':case 'G':{
  const top=plan==='F'?10:plan==='G'?num(h*.54):num(h*.42);
  north(plan==='G'?1:plan==='D'?2:3,top);
  wing(true,top+3.5,plan==='F'?2:1);wing(false,top+3.5,plan==='F'?2:1);
  if(plan==='G')for(const sign of [-1,1])put('sofa',cx+sign*(w/2-2),top+1.75,2,.78,a);
  break;
 }
 case 'E':{
  const v=Math.max(7,num(h*.26)),l=num(w*.31),r=w-l;
  zone('nw',0,0,west,v,'es');zone('ne',east,0,w,v,'ws');
  zone('sw',0,h-v,west,h,'en');zone('se',east,h-v,w,h,'wn');
  zone('middle',l,v+2.35,r,h-v-2.35,'ew');
  break;
 }
 case 'P':zone('back',0,0,w,cz,'s');zone('front',0,cz,w,h,'n');break;
 case 'Y':zone('left',0,0,cx,cz,'se');zone('right',cx,0,w,cz,'sw');zone('front',0,cz,w,h,'');break;
 case 'L':{
  const u=w-3.15;
  zone('back',0,0,u,cz,'es');zone('front',0,cz,w,h,'');
  put('plant',w-1.05,1,.75,.75,'#567657');put('window',w-.14,cz*.45,.19,2,'#afc8db');
  break;
 }
 case 'U':zone('shop',0,0,w,h,'');walls.push([0,cz,num(w*.29),cz]);break;
 default:throw Error(plan);
 }
 assert(!layout.length,code+' ylimääräisiä huoneita');
 for(const {axis,pos,spans,gaps}of borders.values()){
  const stops=Array.from(new Set([...spans,...gaps].flat())).sort((a,b)=>a-b);
  const contained=(rows,k)=>rows.some(([l,r])=>k>l&&k<r);
  for(let i=1;i<stops.length;i++){
   const l=stops[i-1],r=stops[i],at=(l+r)/2;
   if(contained(spans,at)&&!contained(gaps,at))walls.push(axis==='x'?[pos,l,pos,r]:[l,pos,r,pos]);
  }
 }
 if(multi){
  // Porrastasanne on avoin kohta. Vaalea askelmerkintä on ylitettävä matto.
  for(let i=-2;i<=2;i++)put('mat',cx,stairs[1]+i*.32,1.95,.24,i%2?a:b);
  put('lamp',east-.55,h-3.12,.36,.36,light);
  put('plant',west+.63,h-1.12,.65,.65,'#567650');
  if(['A','B'].includes(plan)){
   put('window',cx,.14,3,.2,'#a8cfda');
   put('mat',cx,cz,2.65,4.5,b);
   for(let i=1;i<=3;i++){
    const sign=i%2?1:-1;
    const z=num(i*(h-8)/3-2),x=cx+sign*(aisle-.7);
    const nearGap=borders.get('x'+(sign===1?east:west)).gaps.some(([l,r])=>z>=l-1.25&&z<=r+1.25);
    if(!nearGap)put(i===2?'sofa':'lamp',x,z,i===2?.78:.4,i===2?1.91:.4,i===2?a:light);
   }
  }
 }
 put('mat',cx,h-.81,1.86,1.18,b);
 const room={id:code,name:level?name+' · '+label:name,buildingId,level,
  levelLabel:(level+1)+'. krs · '+label,door,size:[w,h],entry,
  ...(multi?{stairs}:{}),floor,walls:walls.map(s=>s.map(num)),items,zones};
 rooms.push(room);
}
for(const b of talot)for(const row of b[5])make(b,row,true);
for(const b of pienet)make(b,[0,'Katutasossa',...b.slice(5)],false);
const pack={schema:1,id,city:'tre',rooms};
const text=JSON.stringify(pack)+'\n';
if(require.main===module){
 const out=__dirname+'/sisat.json';
 if(process.argv.includes('--check'))assert.equal(fs.readFileSync(out,'utf8'),text);
 else fs.writeFileSync(out,text);
 console.log(rooms.length,'kerrosta,',rooms.flatMap(r=>r.zones).length,'huonetta,',Buffer.byteLength(text),'tavua');
}
module.exports=pack;
