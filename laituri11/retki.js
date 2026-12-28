/* Lautturi. Vain vapaan tutkimisen alueet. Kaikki etäisyydet metrejä. */
(function(root){
'use strict';
const {min,max,cos,sin,atan2,hypot,abs,PI}=Math,clamp=(x,a,b)=>max(a,min(b,x));
const pair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const walkable=new Set(['rug','mat','paper','book','cup','poster','window']);
const models=new Set([...walkable,'table','chair','sofa','bed','shelf','counter','desk','cabinet','crate','plant','sink','stove','lamp']);
const color=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
function free(room,x,z,r=.32){
 const [w,h]=room.size;
 if(!Number.isFinite(x+z)||x<r||z<r||x>w-r||z>h-r)return false;
 for(const [x1,z1,x2,z2] of room.walls){
   const u=x2-x1,v=z2-z1,t=clamp(((x-x1)*u+(z-z1)*v)/(u*u+v*v||1),0,1);
   if((x-x1-u*t)**2+(z-z1-v*t)**2<(r+.08)**2)return false
 }
 // Pystyt kehykset ulottuvat kulkutilaan, vaikka ne piirretään somistekerroksessa.
 for(const [type,a,b,width,depth] of room.items)if(!walkable.has(type)||type==='poster'||type==='window'){
   const dx=max(0,abs(x-a)-width/2),dz=max(0,abs(z-b)-depth/2);
   if(dx*dx+dz*dz<r*r)return false
 }
 return true
}
// Näkymä ei muuta kerroksen seiniä, paikkaviitteitä tai törmäyksiä.
// Jaa suorakulmainen pohja täsmälleen seinien päistä. Saman linjan
// vastakkaiset vapaat päät ovat kynnys, ellei niiden välissä ole risteystä.
// Irralliset väliseinät ja saarekkeet voi edelleen kiertää samassa tilassa.
const plans=new WeakMap();
function indoorPlan(room){
 if(plans.has(room))return plans.get(room);
 const [w,h]=room.size;
 const axis=(i,end)=>[...new Set([0,end,...room.walls.flatMap(a=>[a[i],a[i+2]])])].sort((a,b)=>a-b);
 const X=axis(0,w),Z=axis(1,h),cols=X.length-1,rows=Z.length-1;
 const cells=new Array(rows*cols);
 // Raja on 0 = avoin, 1 = seinä, 2 = mahdollinen aukko. Indeksit
 // ovat metreistä muodostettuja välejä, eivät tasavälisiä pikseleitä.
 function lines(i,across,along){
   return across.map((v,k)=>{
     if(!k||k===across.length-1)return new Uint8Array(along.length-1).fill(1);
     const segments=[],cross=[];
     for(const a of room.walls){
       const x=a[i],z=a[1-i],u=a[i+2],b=a[3-i];
       if(x===u&&x===v)segments.push([min(z,b),max(z,b)]);
       else if(x!==u&&v>=min(x,u)&&v<=max(x,u))cross.push(z)
     }
     const line=new Uint8Array(along.length-1);
     let last;
     for(const [a,b] of segments.sort((a,b)=>a[0]-b[0])){
       if(last!=null&&a>last&&min(v,across.at(-1)-v)>.8&&!cross.some(u=>u>=last&&u<=a)){
         line.fill(2,along.indexOf(last),along.indexOf(a))
       }
       line.fill(1,along.indexOf(a),along.indexOf(b));
       last=max(last||0,b)
     }
     // Vierekkäisten porrastettujen huoneiden päätyseinät voivat
     // päättyä eri kohtiin. Molempien pitää päättyä tähän linjaan ja
     // jatkua siitä vastakkaisiin suuntiin. Säilytä avoimet myyntisalit.
     if(segments.length&&room.zones?.length){
       for(const dir of [-1,1]){
         const end=segments[dir<0?0:segments.length-1][dir<0?0:1];
         const [a,b]=cross.filter(u=>(u-end)*dir>=0).sort((a,b)=>(a-b)*dir);
         if(b==null||end===a||a===b||abs(b-a)>1.6)continue;
         function points(u,d){
           return room.walls.some(e=>e[1-i]===u&&e[3-i]===u&&
             (e[i]===v&&(e[2+i]-v)*d>0||e[2+i]===v&&(e[i]-v)*d>0))
         }
         if(points(a,1)&&points(b,-1)||points(a,-1)&&points(b,1))
           line.fill(2,along.indexOf(min(end,b)),along.indexOf(max(end,b)))
       }
     }
     return line
   });
 }
 const V=lines(0,X,Z),H=lines(1,Z,X),parts=new Map(),areas=[];
 for(let start=0;start<cells.length;start++){
   if(cells[start])continue;
   const pending=[start],i=start%cols,j=Math.floor(start/cols);
   const area=room.portals?room.zones.find(({box:[l,t,r,b]})=>X[i]>=l&&X[i]<r&&Z[j]>=t&&Z[j]<b):
     {id:'view-'+areas.length,box:[w,h,0,0],floor:room.floor};
   areas.push(area);parts.set(area,{rects:[],walls:[],open:[]});
   while(pending.length){
     const n=pending.pop();
     if(cells[n])continue;
     cells[n]=area;
     const x=n%cols,z=Math.floor(n/cols);
     if(!V[x][z])pending.push(n-1);
     if(!V[x+1][z])pending.push(n+1);
     if(!H[z][x])pending.push(n-cols);
     if(!H[z+1][x])pending.push(n+cols)
   }
 }
 // Seinien risteyksessä voi olla kulkukelvoton, suljettu nurkka.
 // Piirrä se ympäröivän tilan mukana, säilytä senkin seinät ennallaan.
 for(const area of areas.slice()){
   const n=cells.indexOf(area),x=n%cols,z=Math.floor(n/cols);
   if(cols<2||cells.lastIndexOf(area)!==n||min(X[x+1]-X[x],Z[z+1]-Z[z])>=.72)continue;
   if([V[x][z],V[x+1][z],H[z][x],H[z+1][x]].every(e=>e===1)&&areas.length>1){
     cells[n]=cells[x?n-1:n+1];
     parts.delete(area);areas.splice(areas.indexOf(area),1)
   }
 }
 const index=(axis,v)=>axis.findIndex(x=>x>v)-1;
 function at(x,z){
   if(!(x>=0&&z>=0&&x<w&&z<h))return null;
   return cells[index(X,x)+cols*index(Z,z)]
 }
 // Yhdistä saman tilan vierekkäiset kaistat. Käytävä voi kiertää
 // huoneen, haarautua tai vaihtaa leveyttä kesken matkan.
 for(let j=0;j<rows;j++){
   for(let i=0,end;i<cols;i=end){
     const a=cells[j*cols+i],{rects}=parts.get(a);
     end=i+1;
     while(end<cols&&cells[j*cols+end]===a)end++;
     const prev=rects.find(([l,,r,b])=>l===X[i]&&r===X[end]&&b===Z[j]);
     if(prev)prev[3]=Z[j+1];else rects.push([X[i],Z[j],X[end],Z[j+1]])
   }
 }
 // Kerää seinä kerran kummallekin puolelle. Normaali osoittaa sisään.
 // Vain eri tiloja yhdistävä aukko on ovi.
 function boundaries(edges,across,along,vertical){
   const cell=(k,j)=>k<0||k>=across.length-1?null:cells[vertical?j*cols+k:k*cols+j];
   edges.forEach((line,k)=>{
     const v=across[k];
     for(let j=0,end;j<line.length;j=end){
       const a=cell(k-1,j),b=cell(k,j);
       end=j+1;
       if(!line[j]||line[j]===2&&a===b)continue;
       while(end<line.length&&line[end]===line[j]&&cell(k-1,end)===a&&cell(k,end)===b)end++;
       const l=along[j],r=along[end],mid=(l+r)/2;
       // Merkki vain kuljettavaan aukkoon. Kaluste voi peittää
       // aukon keskikohdan tai koko aukon. Älä siirrä sitä.
       const gaps=[];
       if(line[j]===2){
         const clear=(u,d)=>vertical?free(room,v+d,u):free(room,u,v+d);
         const n=Math.ceil((r-l)/.05),step=(r-l)/n;
         let first=null;
         // Yhtenäinen vapaa kaista myös kynnyksen edessä ja takana.
         for(let q=0;q<=n;q++){
           const u=l+q*step;
           if(q<n&&clear(u,0)&&clear(u,-.32)&&clear(u,.32)){first??=u;continue}
           if(first==null)continue;
           const last=u-step;
           const whole=first-l<.46&&r-last<.46&&clear(mid,0);
           gaps.push(whole?[mid,r-l]:[(first+last)/2,last-first+.8]);
           first=null
         }
       }
       function add(here,to,dir){
         if(!here)return;
         const part=parts.get(here),dx=vertical?dir:0,dz=vertical?0:dir;
         if(line[j]===1)part.walls.push(vertical?[v,l,v,r,dx,dz]:[l,v,r,v,dx,dz]);
         else for(const [center,width] of gaps)
           part.open.push({x:vertical?v:center,z:vertical?center:v,width,dx,dz,to})
       }
       add(a,b,a===b?0:-1);
       if(a!==b)add(b,a,1)
     }
   })
 }
 boundaries(V,X,Z,true);boundaries(H,Z,X,false);
 if(!room.portals)for(const [a,{rects,open}] of parts){
   for(const [l,t,r,b] of rects){
     const q=a.box;
     q[0]=min(q[0],l);q[1]=min(q[1],t);q[2]=max(q[2],r);q[3]=max(q[3],b)
   }
   const [l,t,r,b]=a.box;
   const places=(room.zones||[]).filter(p=>at(...p.at)===a);
   a.rects=rects;
   a.name=(places.find(p=>p.id==='aula')||places[0])?.name||
     (areas.length===1?'Sisätila':open.length>=3?'Käytävä':'Huone');
   a.zoom=clamp(1.7-max(r-l,b-t)*.026,1.08,1.55)
 }
 const plan={areas,parts,at};
 plans.set(room,plan);
 return plan
}
// Sama seinä- ja kynnystarkistus lähellä olevalle toiminnolle ja esineelle.
function indoorSight(room,p,q){
 const {at}=indoorPlan(room),a=at(p.x,p.z);
 if(!a||at(q.x,q.z)!==a)return false;
 const n=Math.ceil(hypot(q.x-p.x,q.z-p.z)/.06);
 for(let i=1;i<n;i++){
   const x=p.x+(q.x-p.x)*i/n,z=p.z+(q.z-p.z)*i/n;
   if(at(x,z)!==a||!free(room,x,z,.02))return false
 }
 return true
}
function roomsOf(data,id,city){
 if(data.schema!==1||data.city!==city||data.id!==id||!Array.isArray(data.rooms))throw Error('Sisätilat '+id);
 const keys=new Set();
 const groups=new Map();
 const rooms=data.rooms.map(r=>{
   if(!r.id||keys.has(r.id)||typeof r.name!=='string'||!pair(r.size)||!pair(r.door)||!pair(r.entry)||
      !r.size.every(v=>v>0&&v<=40)||!['wood','tile','concrete','carpet'].includes(r.floor)||
      !r.walls.every(row=>row.length===4&&row.every(Number.isFinite))||
      !r.items.every(([type,x,z,w,h,tint])=>models.has(type)&&[x,z,w,h].every(Number.isFinite)&&w>0&&h>0&&color(tint))||
      !free(r,...r.entry))throw Error('Sisätila '+id+'/'+r.id);
   // Ikkuna tai juliste kuuluu seinäpintaan. Vanha syvyys saattoi viedä
   // suuren osan reunakäytävästä. Käytä samaa ohutta kehystä sekä kuvassa
   // että törmäyksessä. Keskellä tilaa seisova taulu pitää oman jalkansa.
   const [w,h]=r.size;
   r={...r,items:r.items.map(o=>{
     const [m,x,z,u,v,c]=o;
     if(m!=='poster'&&m!=='window')return o;
     const l=min(x,w-x),t=min(z,h-z);
     if(min(l,t)>1)return o;
     return l<t?[m,x<w/2?.045:w-.045,z,.07,v,c]:[m,x,z<h/2?.045:h-.045,u,.07,c]
   })};
   keys.add(r.id);
   const zones=r.zones||r.spaces?.map(([id,name,x,z])=>({id,name,at:[x,z]}))||[];
   if(new Set(zones.map(o=>o.id)).size!==zones.length||zones.some(o=>!o.id||!o.name||!pair(o.at)||!free(r,...o.at)))throw Error('Paikat '+r.id);
   const building=id+'/'+(r.buildingId||r.id),level=r.level??0;
   const room={...r,building,level,zones,x:r.door[0],z:r.door[1],id:id+'/'+r.id,kind:'door'};
   if(!groups.has(building))groups.set(building,[]);
   groups.get(building).push(room);
   return room
 });
 for(const levels of groups.values()){
   levels.sort((a,b)=>a.level-b.level);
   if(levels.some((r,i)=>r.level!==i||dist(r,levels[0])!==0||
     (levels.length>1&&(!pair(r.stairs)||!free(r,...r.stairs)||!r.levelLabel))))throw Error('Kerrokset '+levels[0].id)
 }
 return rooms
}
const ends={
 'hki-tre':[['hki','hki-asema/toolonlahdenkatu'],['tre','tre/hatanpaa-etela']],
 'tre-jyv':[['tre','tre-ita/teiskontie-ita'],['jyv','jyv/rantavayla-etela']]
};
function routeOf(row,city){
 const pairEnds=ends[row.id];
 if(!pairEnds||row.from!==pairEnds[0][1]||row.to!==pairEnds[1][1]||!Array.isArray(row.points)||row.points.length<2||!row.points.every(pair))throw Error('Reitti '+row.id);
 const reverse=city===pairEnds[1][0],points=reverse?[...row.points].reverse():row.points;
 return {id:row.id,link:pairEnds[+reverse][1],to:pairEnds[+!reverse][0],...pathOf(points)}
}
function pathOf(points){
 const cumulative=new Float64Array(points.length);
 for(let i=1;i<points.length;i++)cumulative[i]=cumulative[i-1]+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
 const length=cumulative.at(-1);
 if(!length)throw Error('Tyhjä reitti');
 function at(s){
   s=clamp(s,0,length);
   let i=0,j=points.length-1;
   while(i+1<j){const k=(i+j)>>1;if(cumulative[k]<=s)i=k;else j=k}
   const f=(s-cumulative[i])/(cumulative[j]-cumulative[i]||1);
   return [points[i][0]+f*(points[j][0]-points[i][0]),points[i][1]+f*(points[j][1]-points[i][1])]
 }
 return {points,length,at}
}
function openPoint(world,t,x,z,margin=1.7){
 x=clamp(x,t.left+margin,t.right-margin);z=clamp(z,t.top+margin,t.bottom-margin);
 for(let i=0;i<=36;i++)for(let j=0;j<=i*6;j++){
   const a=j/(i*6+1)*PI*2,q=x+.35*i*cos(a),b=z+.35*i*sin(a);
   if(q>t.left+1&&q<t.right-1&&b>t.top+1&&b<t.bottom-1&&world.free(q,b,.47))return [q,b]
 }
 return null
}
function gatesFor(city,points,world,t,cities){
 if(!points)return [];
 if(points.schema!==1||points.crs!==3067||!points.credit||!points.licenseUrl)throw Error('Liittymien lähteet');
 const out=[];
 for(const [id,pairEnds] of Object.entries(ends)){
   const other=pairEnds.find(([key])=>key!==city);
   if(!other||!pairEnds.some(([key])=>key===city))continue;
   const to=other[0],key=city+'7-'+to;
   const gate=t.city.links.find(l=>l.id.endsWith('/'+key)),row=points.links.find(x=>x.id===key);
   if(!gate||!row)continue;
   const entry=gate.entry,p=openPoint(world,city==='hki'?{left:-1500,right:1500,top:-500,bottom:500}:t,gate.x,gate.z,3.5);
   if(!p||!Array.isArray(entry)||entry.length!==3||!entry.every(Number.isFinite)||!world.free(entry[0],entry[1],.32)||
      !Array.isArray(row.points)||row.points.length<2||!row.points.every(pair))throw Error('Liittymä '+key);
   out.push({id:key,pair:id,kind:'road',short:true,to,x:p[0],z:p[1],entry,name:cities[to].name,source:gate.name,...pathOf(row.points)})
 }
 return out
}
function prepare(t,world,packs,roadData,cities,gates){
 const id=t.city.id,rooms=packs.flatMap(p=>roomsOf(p,p.id,id)),routes=[];
 for(const r of rooms)if(!world.free(r.x,r.z,.32))throw Error('Ovi esteessä '+r.id);
 if(roadData){
   if(roadData.schema!==1||roadData.crs!==3067)throw Error('Tien koordinaatit');
   for(const row of roadData.routes){
     if(!ends[row.id]?.some(([city])=>id===city))continue;
     const r=routeOf(row,id),link=t.city.links.find(a=>a.id===r.link);
     if(!link)throw Error('Liitos '+r.link);
     const p=openPoint(world,t,link.x,link.z,3);
     if(!p)throw Error('Liitos tukossa '+r.link);
     routes.push({...r,kind:'road',x:p[0],z:p[1],name:cities[r.to].name,source:link.name})
   }
 }
 routes.push(...gatesFor(id,gates,world,t,cities));
 return {rooms,routes,gates,credit:roadData?.credit,license:roadData?.licenseUrl}
}
const km=d=>(d/1000).toLocaleString('fi-FI',{minimumFractionDigits:1,maximumFractionDigits:1})+' km';
const metres=d=>d>=1000?km(d):Math.round(d)+' m';
function state(t,S,data,saved,B){
 const {rooms,routes}=data,{P,W}=S,doors=rooms.filter(o=>!o.level);
 const levels=()=>inside?.stairs?rooms.filter(o=>o.building===inside.building).sort((a,b)=>a.level-b.level):[];
 const found=new Set(Array.isArray(saved?.found)?saved.found.filter(id=>rooms.some(r=>r.id===id)):[]);
 const access=(x,z,r)=>x>t.left+1&&x<t.right-1&&z>t.top+1&&z<t.bottom-1&&W.free(x,z,r);
 const spawn=openPoint(W,t,t.start.x+1.57,t.start.z+.48)||[t.start.x,t.start.z];
 let old=saved?.bike;
 if(!old||!Number.isFinite(old.x+old.z+old.a)||!access(old.x,old.z,.25))old=null;
 const bike=B?B.create(old,spawn):null;
 if(bike?.riding)B.sync(bike,P);
 let inside,road,person,trip,surface,arrived=false;
 const bicycle=()=>bike&&!bike.riding?{...bike,id:'pyora',kind:'bike',name:'Polkupyörä'}:null;
 const parkedCar=()=>S.car&&!S.car.riding()&&!road?{...S.car.pose(),kind:'car',id:'auto',name:'Auto'}:null;
 const find=id=>id==='pyora'?bicycle():id==='auto'?parkedCar():rooms.find(o=>o.id===id)||routes.find(o=>o.id===id);
 const local=()=>!!(inside||road);
 function enter(r,s){
   inside=r;person={x:r.entry[0],z:r.entry[1],a:-PI/2};
   if(s&&Number.isFinite(s.a)&&free(r,s.x,s.z))Object.assign(person,{x:s.x,z:s.z,a:s.a});
   person.ta=person.a;person.mv=person.ph=0;
   if(S.C)Object.assign(S.C,{x:person.x,z:person.z,ds:0,back:0});
   S.pack?.changeSpace?.(person,r);S.voima?.changeSpace?.();
   S.want=S.aim=S.attack=null;P.cd=0;P.cast=9;
   found.add(r.id);surface=null;S.pin=''
 }
 function depart(r,s){
   const driving=!!S.car?.riding();
   if(driving&&!S.car.toggle())return false;
   road=r;trip={d:0,side:0,riding:!!bike?.riding,park:null};
   if(r.short&&s?.inbound===true){
     trip.inbound=true;
     road={...r,...pathOf([...r.points].reverse()),name:t.city.name}
   }
   if(driving)trip.auto=true;
   if(s&&Number.isFinite(s.d+s.side)){
     trip.d=clamp(s.d,0,r.length);trip.side=clamp(s.side,-3.2,3.2);
     trip.riding=!!(bike&&s.riding);
     if(!trip.riding&&Number.isFinite(s.park))trip.park=clamp(s.park,0,r.length);
     if(!trip.riding&&!bike?.riding&&trip.park==null){
       const a=s.autoPark;
       if(s.auto===true){trip.auto=true;trip.side=clamp(trip.side,-2.35,2.35)}
       else if(a&&Number.isFinite(a.x+a.d+a.a))trip.autoPark={d:clamp(a.d,0,r.length),x:clamp(a.x,-2.35,2.35),a:a.a}
     }
   }
   person={x:trip.side,z:-trip.d,a:trip.auto&&Number.isFinite(s?.angle)?s.angle:-PI/2,mv:0};S.pin='';return true
 }
 const prior=saved?.inside,journey=saved?.trip;
 const room=rooms.find(r=>r.id===prior?.id),way=routes.find(r=>r.id===journey?.id);
 if(room&&!bike?.riding)enter(room,prior);else if(way)depart(way,journey);
 function leave(){
   if(road&&bike)bike.riding=trip.riding;
   if(inside){
     if(S.C)Object.assign(S.C,{x:P.x,z:P.z,ds:0,back:0});
     S.pack?.changeSpace?.(P,null);S.voima?.changeSpace?.();
     S.want=S.aim=S.attack=null;P.cd=0;P.cast=9
   }
   inside=road=trip=surface=person=null;
   P.inv=max(P.inv,1.5);P.kx=P.kz=P.mv=0
 }
 // Tulo-osuus kuljetaan toisin päin. Vanhat pitkät matkat säilyttävät kilometrinsä.
 function approach(ticket){
   const gate=routes.find(o=>o.short&&o.id===ticket.entry);
   if(!gate||ticket.mode==='pyora'&&!bike)return false;
   leave();arrived=true;S.pin='';
   const [x,z,a]=gate.entry;
   Object.assign(P,{x,z,a,ta:a,inv:3});Object.assign(S.C,{x,z});
   if(bike){bike.riding=ticket.mode==='pyora';if(bike.riding)B.sync(bike,P)}
   return depart(gate,{inbound:true,d:0,side:0,auto:ticket.mode==='auto',riding:ticket.mode==='pyora'})
 }
 function finish(Auto){
   if(!road?.short||!trip.inbound)return false;
   const [x,z,a]=road.entry,c=cos(a),s=sin(a);
   const riding=!!trip.auto,cycle=!!trip.riding;
   let spot;
   for(const d of [0,3,-3,6,-6,9,12])for(const side of [0,-1.8,1.8]){
     if(spot)break;
     const u=x+d*c-side*s,v=z+d*s+side*c;
     if(!access(u,v,.38))continue;
     if(riding){
       if(!Auto)return false;
       const check={...S,P:{...P,x:u,z:v},trip:{bike,local:()=>false,cycling:()=>false}};
       const car=Auto.create(check,t.city.id,{v:1,city:t.city.id,x:u,z:v,a,riding:false});
       if(!car||!car.canEnter()||car.pose().x!==u||car.pose().z!==v)continue
     }else if(S.car&&dist({x:u,z:v},S.car.pose())<2.7)continue;
     spot={x:u,z:v}
   }
   if(!spot)return false;
   leave();arrived=true;S.pin='';
   Object.assign(P,spot,{a,ta:a,inv:3,mv:0});Object.assign(S.C,spot);
   if(bike){bike.riding=cycle;if(cycle)B.sync(bike,P)}
   if(riding)S.car=Auto.create(S,t.city.id,{v:1,city:t.city.id,...spot,a,riding:true});
   return true
 }
 function arrive(id,cycling){
   const target=routes.find(r=>r.id===id);
   if(!target)return false;
   leave();arrived=true;S.pin='';Object.assign(P,{x:target.x,z:target.z,inv:3});
   Object.assign(S.C,{x:P.x,z:P.z});
   if(bike){
     bike.riding=!!cycling;
     if(bike.riding)B.sync(bike,P)
   }
   return true
 }
 function save(){
   const out={found:[...found]};
   if(bike)out.bike={x:bike.x,z:bike.z,a:bike.a,riding:bike.riding&&!P.dead};
   if(inside)out.inside={id:inside.id,x:person.x,z:person.z,a:person.a};
   if(road)out.trip={id:road.id,...trip,...(trip.auto?{angle:person.a}:{})};
   return out
 }
 const cycling=()=>road?trip.riding:!!bike?.riding;
 function bikeAction(){
   if(!bike||inside||P.dead||trip?.auto||S.car?.riding())return '';
   if(cycling())return 'Jätä pyörä';
   if(road?trip.park!=null&&abs(trip.d-trip.park)<=1.9:(B.canMount?B.canMount(bike,P,access):dist(P,bike)<=1.9))return 'Nouse pyörälle';
   return ''
 }
 function toggle(){
   if(!bikeAction())return false;
   if(road){trip.riding=!trip.riding;trip.park=trip.riding?null:trip.d;return true}
   if(!B.toggle(bike,P,access))return false;
   if(S.pin==='pyora')S.pin='';
   S.want=S.attack=S.aim=null;P.cd=P.aimT=0;P.cast=9;return true
 }
 function changeFloor(id){
   if(nearby()?.kind!=='stairs')return false;
   const next=levels().find(r=>r.id===id);
   if(!next||next===inside)return false;
   enter(next,{x:next.stairs[0],z:next.stairs[1],a:person.a});
   return true
 }
 function nearby(){
   if(P.dead)return null;
   if(inside){
     const close=([x,z],d)=>hypot(person.x-x,person.z-z)<=d&&indoorSight(inside,person,{x,z});
     if(inside.stairs&&close(inside.stairs,1.55))return {kind:'stairs',label:'Portaat · valitse kerros'};
     return !inside.level&&close(inside.entry,1.6)?{kind:'out',label:'Takaisin kadulle'}:null
   }
   if(road)return {kind:'travel',label:road.short?(trip.inbound?'Kaupunki · ':'Aikahyppy · ')+road.name:'Matka · '+road.name};
   let match=null,d=Infinity;
   for(const o of [...routes,...doors]){
     const a=dist(P,o);
     if(a<d&&a<=(o.kind==='door'?1.75:o.short?14:4.5)&&W.sight(P,o)){match=o;d=a}
   }
   if(!match)return null;
   return {kind:match.kind,o:match,label:match.kind==='road'?'Tie · '+match.name:'Sisään · '+match.name}
 }
 // Tiellä sama lähtökaupungin auto näkyy vain matkan näkymässä.
 // Kaupunkiin palatessa sen pysäköintipaikka on edelleen lähtöportilla.
 function carNear(){
   const a=trip?.autoPark;
   return !!(a&&!trip.auto&&!trip.riding&&hypot(a.d-trip.d,a.x-trip.side)<2.4)
 }
 function carToggle(){
   if(trip?.auto){
     if(person.mv>.28)return false;
     trip.autoPark={d:trip.d,x:trip.side,a:person.a};
     trip.side+=trip.side>0?-1.5:1.5;
     trip.auto=false
   }else if(carNear()){
     trip.d=trip.autoPark.d;trip.side=trip.autoPark.x;
     person.a=trip.autoPark.a;trip.autoPark=null;trip.auto=true
   }else return false;
   person.x=trip.side;person.z=-trip.d;person.drive=person.mv=0;return true
 }
 function driveRoad(dt,u,v,throttle){
   const a=person,gas=throttle??(Math.sign(v)*clamp((abs(v)-.055)/.945,0,1));
   const last=a.drive||0,goal=gas*(gas<0?4:100/3.6);
   const rate=last*goal>=0&&abs(goal)>abs(last)?7.5:18;
   let pace=last+clamp(goal-last,-rate*dt,rate*dt);
   if(last*pace<0)pace=0;
   // Tie kulkee aina kohti näkymän yläreunaa. Kori säilyttää suuntansa peruuttaessa.
   const side=Math.sign(u)*clamp((abs(u)-.055)/.945,0,1);
   if(gas||side)a.a=-PI/2+.68*side;
   const x=trip.side,d=trip.d;
   trip.d=clamp(d-sin(a.a)*pace*dt,0,road.length);
   trip.side=clamp(x+cos(a.a)*pace*dt,-2.35,2.35);
   a.mv=min(100/3.6,hypot(trip.side-x,trip.d-d)/dt);
   a.drive=a.mv<.00001?0:Math.sign(pace)*a.mv;
   a.x=trip.side;a.z=-trip.d;S.t+=dt
 }
 function step(dt,I){
   if(trip?.auto){const x=I.lx||0,y=I.ly||0;driveRoad(dt,x,y,I.gas);return}
   const u=I.lx||0,v=I.ly||0,m=hypot(u,v);let speed=(cycling()?B.speed({riding:true}):3.25*(I.pace??1))*clamp((m-.1)/.75,0,1);
   person.mv=0;S.t+=dt;
   if(m<=.14)return;
   const dx=u/m*dt*speed,dz=-v/m*dt*speed;
   if(inside){
     // Jaa myös pitkän ruudun liike ohuimman seinän puolikkaan mittaan.
     const n=Math.ceil(hypot(dx,dz)/.08),x=person.x,z=person.z;
     for(let i=0;i<n;i++){
       if(free(inside,person.x+dx/n,person.z))person.x+=dx/n;
       if(free(inside,person.x,person.z+dz/n))person.z+=dz/n
     }
     if(person.x===x&&person.z===z)speed=0
   }else{
     trip.d=clamp(trip.d-dz,0,road.length);trip.side=clamp(trip.side+dx,-3.2,3.2);
     person.x=trip.side;person.z=-trip.d
   }
   person.a=atan2(dz,dx);person.mv=speed;person.ph=(person.ph||0)+speed*dt*3.5
 }
 function after(){
   if(bike?.riding){
     if(P.dead)bike.riding=false;
     else B.sync(bike,P)
   }
 }
 return {rooms,doors,levels,changeFloor,routes,found,find,bike,bicycle,parkedCar,carNear,carToggle,get arrived(){return arrived},enter,leave,depart,arrive,approach,finish,bikeAction,toggle,cycling,after,step,local,save,nearby,
   get inside(){return inside},get road(){return road},get trip(){return trip},get person(){return person},
   get surface(){return surface},set surface(v){surface=v},
   get speed(){return bike?.riding?B.speed(bike):null}}
}
// A single off-screen floor at a time. Wall outlines and furniture use the collision dimensions.
function box(c,x,z,w,h,fill){
 c.fillStyle=fill;c.fillRect(x,z,w,h)
}
function dot(c,x,z,r,color){
 c.beginPath();c.arc(x,z,r,0,2*PI);c.fillStyle=color;c.fill()
}
function line(c,points,width,color){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();
 for(const p of points)c.lineTo(...p);c.stroke()
}
function glow(c,x,z,r,fill){
 const g=c.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,fill);g.addColorStop(1,'#ffeab000');box(c,x-r,z-r,r*2,r*2,g)
}
function furniture(c,[model,x,z,w,d,tint]){
 c.save();c.translate(x,z);
 if(w<d&&model!=='bed'){c.rotate(PI/2);[w,d]=[d,w]}
 const left=-w/2,top=-d/2;
 const rect=(l,t,a,b,fill)=>box(c,left+w*l,top+d*t,w*a,d*b,fill);
 const dark='#09121b88',light='#f9f2d344';
 if(!walkable.has(model)){
   c.shadowColor='#040b12c0';c.shadowBlur=8;c.shadowOffsetY=6;c.shadowOffsetX=4;
   rect(0,0,1,1,'#101822');c.shadowColor='transparent';
   rect(0,0,1,.94,tint);rect(0,.87,1,.13,dark);rect(0,0,1,.06,light)
 }else if(!['cup','window'].includes(model))rect(0,0,1,1,tint);
 switch(model){
   case 'rug':case 'mat':
     rect(.03,.06,.94,.88,dark);rect(.055,.1,.89,.8,tint);
     for(let i=0;i<7;i++)rect(.08+i*.135,.14,.036,.72,light);
     break;
   case 'sofa':case 'chair':
     rect(.03,.04,.94,.28,dark);rect(.06,.06,.88,.16,light);
     rect(.04,.24,.11,.62,light);rect(.85,.24,.11,.62,light);
     if(model==='sofa'){rect(.38,.32,.018,.55,dark);rect(.62,.32,.018,.55,dark)}
     break;
   case 'bed':
     rect(.06,.04,.88,.87,'#d9cfb8');rect(.09,.09,.6,.16,'#f4e8d6');
     rect(.06,.31,.88,.6,tint);rect(.06,.3,.88,.07,light);rect(.06,.83,.88,.02,dark);break;
   case 'shelf':case 'cabinet':
     rect(.04,.13,.92,.66,dark);
     if(model==='shelf')for(let j=0;j<10;j++)rect(.06+j*.09,.2+(j%3)*.04,.074,.5-(j%3)*.04,['#a6614d','#aa935e','#53737e','#aab2a0','#677669'][j%5]);
     else for(let j=0;j<2;j++){rect(.05+.46*j,.15,.44,.6,tint);rect(.21+.46*j,.44,.12,.035,light)}
     break;
   case 'crate':
     line(c,[[left,top],[-left,-top]],.07,dark);line(c,[[-left,top],[left,-top]],.07,light);break;
   case 'counter':case 'table':case 'desk':
     for(let j=1;j<5;j++)rect(.02,.16*j,.96,.012,dark);
     rect(.04,.1,.012,.7,light);
     if(model==='desk'){rect(.2,.1,.4,.25,dark);rect(.23,.46,.35,.18,'#475058');rect(.26,.51,.28,.04,light)}
     break;
   case 'stove':
     for(const a of [-1,1])for(const b of [-1,1]){dot(c,a*w*.23,b*d*.21,min(w,d)*.16,dark);dot(c,a*w*.23,b*d*.21,min(w,d)*.11,'#242c34')}break;
   case 'sink':
     rect(.15,.2,.7,.6,'#293444');rect(.2,.26,.6,.43,'#758489');dot(c,0,0,.05,dark);rect(.46,.08,.09,.3,'#d9e6dc');break;
   case 'lamp':
     dot(c,0,0,min(w,d)*.46,'#ffd38a');dot(c,0,0,min(w,d)*.23,'#fff2ba');break;
   case 'plant':
     dot(c,0,0,min(w,d)*.38,'#684632');
     for(let i=0;i<10;i++){c.rotate(2.4);c.beginPath();c.ellipse(w*.19,0,w*.25,d*.11,.3,0,2*PI);c.fillStyle=['#45533e','#709061','#364d40'][i%3];c.fill()}break;
   case 'cup':dot(c,0,0,min(w,d)*.5,tint);dot(c,0,0,min(w,d)*.31,dark);break;
   case 'book':rect(.06,.1,.06,.8,dark);rect(.23,.36,.52,.08,light);break;
   case 'paper':case 'poster':for(let i=0;i<4;i++)rect(.12,.18+.16*i,.68-.09*(i%3),.055,dark);break;
   case 'window':
     rect(0,0,1,1,'#5c8da1');rect(.04,.17,.92,.68,'#a6d9dc');rect(.48,0,.04,1,dark);break
 }
 c.restore()
}
function roomImage(room){
 const [w,h]=room.size,m=min(48,Math.floor(1400/max(w,h))),cv=document.createElement('canvas');
 cv.width=Math.ceil(m*w);cv.height=Math.ceil(m*h);
 const c=cv.getContext('2d');c.scale(m,m);
 const timber=room.floor==='wood',step=timber?.22:room.floor==='tile'?.5:1.4;
 box(c,0,0,w,h,({tile:'#687982',wood:'#856954',concrete:'#697076',carpet:'#585569'})[room.floor]);
 for(let j=0;j*step<h;j++){
   const z=j*step;
   box(c,0,z,w,.022,'#0e181f66');
   for(let i=timber?j%4*.45:0;i<w;i+=timber?2:step){
     box(c,i,z,.021,step,'#13182055');box(c,i+.02,z+.02,(timber?2:step)-.02,step-.02,'rgba(0,0,0,'+abs(.09*sin(i*47+j*33))+')')
   }
 }
 for(const o of room.items)if(o[0]==='rug'||o[0]==='mat')furniture(c,o);
 for(const [a,b,x,y] of [...room.walls,[0,0,w,0],[w,0,w,h],[w,h,0,h],[0,h,0,0]]){
   c.lineCap='square';
   line(c,[[a+.05,b+.15],[x+.05,y+.15]],.28,'#09142388');
   line(c,[[a,b],[x,y]],.25,'#0b151c');line(c,[[a,b],[x,y]],.16,'#9d9082');
   line(c,[[a,b-.04],[x,y-.04]],.035,'#f2d6a8')
 }
 for(const o of room.items)if(!walkable.has(o[0]))furniture(c,o);
 for(const o of room.items)if(walkable.has(o[0])&&!['rug','mat'].includes(o[0]))furniture(c,o);
 box(c,0,0,w,h,'#05142953');
 for(const [kind,x,z] of room.items){
   if(kind==='lamp')glow(c,x,z,4,'#ffc4668a');
   if(kind==='window')glow(c,x,z,3.7,'#b2e9fa77')
 }
 if(room.stairs){
   const [a,b]=room.stairs;
   glow(c,a,b,2,'#79f0ef94');box(c,a-.68,b-.68,1.36,1.36,'#0e2632');
   for(let i=0;i<4;i++)box(c,a-.49+i*.15,b+.33-i*.26,1-i*.15,.14,'#a4fbf4')
 }
 if(room.level)return cv;
 const [x,z]=room.entry;
 glow(c,x,z,2,'#ffc16e77');dot(c,x,z,.49,'#141f29');c.strokeStyle='#ffd18a';c.lineWidth=.055;c.stroke();
 line(c,[[x,z-.26],[x,z+.24],[x+.17,z+.05],[x,z+.24],[x-.17,z+.05]],.056,'#ffc979');
 return cv
}
function walker(c,p,bike,time){
 c.save();c.translate(p.x,p.z);c.rotate(p.a+PI/2);
 const step=bike?.1:p.mv?.18*sin(p.ph||0):0;
 c.lineCap='round';
 for(const s of [-1,1]){
   line(c,[[.12*s,.02],[.13*s,.2+s*step]],.16,'#151d27');
   line(c,[[.2*s,0],[.3*s,bike?-.32:-s*step-.06]],.15,'#46556a');
   dot(c,.3*s,bike?-.32:-s*step-.06,.073,'#ae7953')
 }
 box(c,-.23,-.12,.46,.35,'#324561');box(c,-.21,.07,.42,.07,'#c8904a');
 dot(c,0,-.07,.195,'#1d1717');dot(c,0,-.135,.156,'#b6815d');dot(c,0,-.05,.159,'#4e362a');
 dot(c,-.04,-.05,.113,'#684737');c.restore()
}
function street(c,road,d,half){
 const [e,n]=road.at(d),a=road.at(d-6),b=road.at(d+6);
 const angle=atan2(b[1]-a[1],b[0]-a[0]);
 const proj=s=>{const [x,y]=road.at(s);return [(x-e)*sin(angle)-(y-n)*cos(angle),-(x-e)*cos(angle)-(y-n)*sin(angle)]};
 const u=min(road.length,d+half*2),l=max(0,d-half*2),p=[proj(l)];
 for(let s=Math.ceil(l/2)*2;s<u;s+=2)p.push(proj(s));p.push(proj(u));
 c.lineJoin='round';c.lineCap='round';
 line(c,p,8.6,'#716855');line(c,p,8,'#2f373d');line(c,p,7.66,'#a9a18a');line(c,p,7.51,'#424c56');
 for(let s=Math.ceil(l/8)*8;s<=u;s+=8){
   line(c,[proj(s),proj(min(u,s+3))],.095,'#cfcaab');
   const [x,z]=proj(s),[x2,z2]=proj(s<road.length?s+1:s-1),len=hypot(x-x2,z-z2)||1;
   for(const side of [-1,1]){
     const seed=sin(s*27+side*111);
     for(let i=0;i<4;i++){
       const o=side*(6+i*3+1.3*sin(i+seed));
       const X=x+(z2-z)/len*o,Z=z-(x2-x)/len*o;
       if(i===0&&s%32===0){box(c,X,Z,.16,.44,'#d4d6c6');dot(c,X,Z,.09,'#fabc63');continue}
       dot(c,X+.62,Z+.72,1.8,'#0d192378');
       for(let j=0;j<7;j++)dot(c,X+.86*cos(2.4*j+seed),Z+.86*sin(2.4*j+seed),.87+.16*seed,j%2?'#243e34':'#33493d');
       dot(c,X-.28,Z-.1,1,'#455a44')
     }
   }
 }
 for(const s of [0,road.length])if(abs(s-d)<half){const [x,z]=proj(s);dot(c,x,z,.7,'#ffc665');dot(c,x,z,.43,'#2d3c43')}
}
// Sama okranvärinen auto myös maantien ylhäältä piirretyssä näkymässä.
function roadCar(c,x,z,a){
 c.save();c.translate(x,z);c.rotate(a+PI/2);
 box(c,-.76,-1.76,1.78,3.84,'#10131ab0');
 for(const side of [-1,1])for(const end of [-1,1])box(c,.78*side-.12,end*1.18-.34,.24,.68,'#161b20');
 c.beginPath();c.roundRect(-.85,-1.9,1.7,3.8,.2);c.fillStyle='#e59834';c.fill();
 box(c,-.19,-1.86,.38,3.7,'#ffe1a0');box(c,-.72,-1.07,1.44,2.45,'#22313c');
 box(c,-.63,-.44,1.26,1.38,'#ecab4f');box(c,-.19,-.44,.38,1.38,'#ffe1a0');
 for(const side of [-1,1]){
   box(c,.51*side-.19,-1.88,.38,.14,'#fffbc9');box(c,.56*side-.18,1.7,.36,.14,'#c04135');
   box(c,.87*side-.1,-.74,.2,.16,'#edc37d')
 }
 c.restore()
}
function activeBox(r){
 const {inside:room,person:p}=r;
 return room&&indoorPlan(room).at(p.x,p.z)
}
function paint(c,w,h,r,B,time,overview=false,whole=false){
 const p=r.person,room=r.inside;
 box(c,0,0,w,h,room?'#101c25':'#364438');
 const speed=r.trip?.auto?clamp(p.mv*.036,0,1):0;
 const area=overview&&!whole&&activeBox(r);
 const [e,b]=room?.size||[0,0];
 const m=overview?min((w-14)/e,(h-14)/b):clamp(min(w,h)/10.5,23,67)/(1+.22*speed);
 c.save();c.translate(w/2,h/2);c.scale(m,m);
 let hero=p;
 if(room){
   const [rw,rh]=room.size;
   c.translate(overview?-rw/2:-p.x,overview?-rh/2:-p.z);
   const plan=indoorPlan(room);
   if(area){
     // Koko kerroksen reitti säilyy pienkartalla. Naapurit ovat pelkkää
     // viivakarttaa. Piirrä kalusteet ja valo vain nykyiseen tilaan.
     box(c,0,0,rw,rh,'#20313e');
     for(const [x,z,u,v] of room.walls)line(c,[[x,z],[u,v]],max(.16,1.8/m),'#697987');
     c.save();c.beginPath();
     for(const [x,z,u,v] of plan.parts.get(area).rects)c.rect(x,z,u-x,v-z);
     c.clip()
   }
   if(!r.surface)r.surface=roomImage(room);
   c.drawImage(r.surface,0,0,rw,rh);
   glow(c,p.x,p.z,3.6,'#fff0bd56');
   if(area)c.restore();
   for(const a of plan.areas)for(const {x,z,width:d,dx,dz} of plan.parts.get(a).open){
     if(dx<0||dz<0)continue;
     const thick=max(.46,2.4/m),rw=dx?thick:d,rh=dx?d:thick;
     box(c,x-rw/2,z-rh/2,rw,rh,'#5fffe1')
   }
   if(area){
     const size=max(.54,6/m);
     if(room.stairs){
       const [x,z]=room.stairs;
       box(c,x-size,z-size,2*size,2*size,'#0e2632');
       for(let i=0;i<3;i++)box(c,x-size*(.8-.35*i),z+size*(.35-.5*i),size*(1.6-.35*i),size*.28,'#a4fbf4')
     }
     if(!room.level){
       const [x,z]=room.entry;
       dot(c,x,z,size,'#ffd18a');dot(c,x,z,.56*size,'#513620')
     }
     dot(c,p.x,p.z,max(.42,4.6/m),'#fff3d4')
   }
 }else{
   const lead=p.drive<0?-speed:speed;
   c.translate(-p.x-cos(p.a)*lead*1.5,-sin(p.a)*lead*2.3);street(c,r.road,r.trip.d,hypot(w,h)/m);
   const car=r.trip.autoPark;
   if(car&&abs(car.d-r.trip.d)<hypot(w,h)/m)roadCar(c,car.x,r.trip.d-car.d,car.a);
   hero={...p,z:0};
   if(B&&r.trip.park!=null)B.draw(c,{x:0,z:r.trip.d-r.trip.park,a:-PI/2,riding:false},time);
   if(r.cycling())B.draw(c,{...hero,riding:true},time)
 }
 if(r.trip?.auto)roadCar(c,hero.x,hero.z,hero.a);
 else{dot(c,hero.x+.06,hero.z+.08,.36,'#0007');walker(c,hero,r.cycling(),time)}
 c.restore();
 if(!overview){
   const g=c.createRadialGradient(w/2,h/2,min(w,h)*.22,w/2,h/2,hypot(w,h)*.52);
   g.addColorStop(0,'#08132100');g.addColorStop(1,'#030c1bbd');box(c,0,0,w,h,g)
 }
}
function controller({t,area,S,data,B,ui}){
 const {$,button,para,menu,row,resume,say,el,body,store}=ui;
 const cur=()=>S().trip;
 const key='laituri11:saapuminen:v1';
 const gateKey='laituri11:siirtyma:v1';
 // Käytä pelitilan omaa osoitetta myös kertakäyttöisen matkalipun jälkeen.
 const cityUrl=id=>ui.cityUrl?ui.cityUrl(id):'?alue='+id;
 let pending=null,going=false;
 function attach(saved){
   const s=S(),token=root.location&&new URL(root.location.href).searchParams.get('matka');
   let ticket;
   if(token&&area&&root.LautturiSiirtyma)try{
     ticket=root.LautturiSiirtyma.accept(JSON.parse(sessionStorage.getItem(gateKey)),area,token);
     if(!data.routes.some(o=>o.short&&o.id===ticket?.entry))ticket=null
   }catch{ticket=null}
   const snapshot=ticket?{found:saved?.found,bike:saved?.bike&&{...saved.bike,riding:false}}:saved;
   const r=s.trip=state(t,s,data,snapshot,B);
   if(ticket&&r.approach(ticket)){pending=ticket;return}
   try{
     if(token){
       const j=JSON.parse(sessionStorage.getItem(key));
       if(j&&j.token===token&&j.to===area&&r.arrive(j.id,j.ride)){
         sessionStorage.removeItem(key);
         history.replaceState(null,'',cityUrl(area))
       }
     }
   }catch{}
 }
 // Kuluta lippu vasta kun tulokaupungin matka on tallennettu.
 function confirmArrival(){
   if(!pending)return false;
   if(!store()){say('Saapuminen odottaa tallennustilaa.',3600);return true}
   try{
     const raw=JSON.parse(sessionStorage.getItem(gateKey));
     if(raw?.token===pending.token)sessionStorage.removeItem(gateKey);
     history.replaceState(null,'',cityUrl(area))
   }catch{}
   pending=null;
   say('Aikaa kului · '+t.city.name+' lähestyy. Jatka eteenpäin.',3500);
   return true
 }
 function jump(road){
   if(going)return;
   const r=cur(),mode=r.trip?.auto||S().car?.riding()?'auto':r.cycling()?'pyora':'jalka';
   const token=root.crypto.randomUUID?.()||Date.now().toString(36)+'-'+performance.now().toString(36);
   const ticket=root.LautturiSiirtyma.plan({from:area,to:road.to,mode,token});
   if(!ticket||!r.routes.some(o=>o.short&&o.id===ticket.exit))return;
   try{
     sessionStorage.setItem(gateKey,JSON.stringify(ticket));
     if(!store()){sessionStorage.removeItem(gateKey);para('Matkaa ei voitu tallentaa. Jatka lähtökaupungissa.');return}
     going=true;
     location.assign(cityUrl(road.to)+'&matka='+encodeURIComponent(token))
   }catch{
     going=false;try{sessionStorage.removeItem(gateKey)}catch{}
     para('Tarkista selaimen tallennusoikeus. Voit jatkaa tästä paikasta.')
   }
 }
 function enterCity(){
   if(!cur().finish(root.LautturiAuto)){say('Tulokaista on varattu. Kokeile hetken päästä.',2400);return}
   resume();say(t.city.name+' · Jatka keskustaan',2300)
 }
 function transfer(road){
   const r=cur(),ride=r.cycling();
   if((r.trip?.auto||S().car?.riding())&&r.routes.some(o=>o.short&&o.pair===road.id))return jump(road);
   if(S().car?.riding()&&!S().car.toggle()){say('Pysähdy ensin vapaaseen kohtaan.');return}
   if(r.local())r.leave();
   S().pin='';
   if(!store()){say('Tallenna ensin matkasi.');return}
   const token=Date.now().toString(36);
   try{sessionStorage.setItem(key,JSON.stringify({token,to:road.to,id:road.id,ride}))}
   catch{para('Siirtyminen edellyttää selaimen tallennusoikeutta.');return}
   location.assign(cityUrl(road.to)+'&matka='+token)
 }
 function routeMenu(road,path=[]){
   const r=cur(),trip=r.trip;
   menu((road.short?'Liittymä   /   '+metres(road.length):'Maantie   /   '+km(road.length)),trip?.inbound?'Tulo · '+t.city.name:t.city.name+' – '+road.name,'map',path);
   const m=el('canvas','Reitti · pohjoinen ylhäällä');m.width=680;m.height=406;m.style.width='100%';m.style.borderRadius='10px';body.append(m);
   const c=m.getContext('2d');
   let l=Infinity,u=Infinity,h=-Infinity,b=-Infinity;
   for(const [x,y] of road.points){l=min(l,x);h=max(h,x);u=min(u,y);b=max(b,y)}
   const k=min(605/(h-l||1),337/(b-u||1)),xy=([x,y])=>[340+(x-(l+h)/2)*k,203-(y-(u+b)/2)*k];
   box(c,0,0,680,406,'#10252e');
   for(let i=0;i<680;i+=48)for(let j=0;j<406;j+=48)dot(c,i,j,1.6,'#50777e');
   const pts=road.points.map(xy),at=xy(road.at(trip?.d||0));
   line(c,pts,10,'#07151f');line(c,pts,5,'#eeb76c');
   dot(c,...pts[0],8,'#7adcce');dot(c,...pts.at(-1),9,'#eeae53');dot(c,...at,14,'#182535');dot(c,...at,9,'#fff5cc');
   c.fillStyle='#bcd4d7';c.font='bold 24px system-ui';c.fillText('↑ P',22,38);
   const scale=(road.short?100:10000)*k;
   if(scale<230){line(c,[[25,365],[25+scale,365]],4,'#bcd4d7');c.fillText(road.short?'100 m':'10 km',25,350)}
   if(road.short){
     const inbound=trip?.inbound;
     const heading=inbound?t.city.name:road.name;
     para((inbound?'Tuloväylä · '+t.city.name:'Lähtö · '+road.source)+' · '+metres(road.length-(trip?.d||0))+' jäljellä');
     if(inbound){
       button('Jatka kaupunkiin · '+heading,enterCity,'primary');
     }else{
       button('Aikahyppy · '+heading,()=>jump(road),'primary');
       if(trip){
         button('Palaa lähtöpaikkaan',()=>{r.leave();resume()})
       }else{
         button('Lähde liittymälle',()=>{if(!r.depart(road)){say('Tarvitset tilaa lähtöön.',1800);return}resume()});
       }
       para('Aikahyppy vie tulotielle samalla kulkutavalla. Kullakin kaupungilla on oma auto ja pyörä. Saapuessa käytössä oleva ajoneuvo siirtyy tulokaistalle.','muted');
       if(!trip){
         const long=r.routes.find(o=>o.id===road.pair);
         if(long)button('Pitkä reitti · '+km(long.length),()=>routeMenu(long,[...path,['Liittymä',()=>routeMenu(road,path)]]))
       }
     }
     const p=el('p',data.gates.credit+' · ','muted');
     for(const [label,url] of [['Lisenssi',data.gates.licenseUrl],['Karttatiedot','./maailma/tiet7/liittymat.json'],['Lähteet','https://github.com/Kasibanaani/P-iv-kartta/blob/main/laituri11/maailma/tiet7/LAHTEET.md']]){
       const a=el('a',label);a.href=url;a.rel='noopener';a.target='_blank';a.style.color='#a9d6dc';p.append(a,' ')
     }
     body.append(p);return
   }
   if(trip){
     para('Kuljettu '+metres(trip.d)+' · jäljellä '+metres(road.length-trip.d));
     button('Palaa lähtöpaikkaan',()=>{r.leave();resume()})
   }else{
     para('Lähtö · '+road.source);
     button('Lähde tielle',()=>{if(!r.depart(road)){say('Pysähdy ensin vapaaseen kohtaan.');return}resume();say('Eteenpäin ylös, takaisin alas.',3000)},'primary');
   }
   if(S().car?.riding()||trip?.auto)para('Jatkat autolla kohdekaupungin tulotielle. Kullakin kaupungilla on yksi auto.','muted');
   if(trip?.autoPark)para('Jos haluat jatkaa autolla, nouse takaisin kyytiin ennen siirtymistä.','muted');
   button('Siirry perille · '+road.name,()=>transfer(road));
   para('Voit taittaa matkan itse tai siirtyä suoraan toisen kaupungin rajalle. Siirtyminen jatkaa kohdekaupungin omaa peliä tulokohdasta.','muted');
   para('Reittiviiva on karttamitassa. Tien ympäristö on kuvitteellinen.','muted');
   const p=el('p',data.credit+' · ','muted'),a=el('a','Lisenssi'),src=el('a','Lähteet');
   a.href=data.license;src.href='https://github.com/Kasibanaani/P-iv-kartta/blob/main/laituri11/maailma/tiet3/LAHTEET.md';
   for(const link of [a,src]){link.target='_blank';link.rel='noopener';link.style.color='#a9d6dc'}
   p.append(a,' · ',src);body.append(p)
 }
 function insideMap(path=[]){
   const r=cur();
   if(r.road){routeMenu(r.road,path);return}
   const area=activeBox(r);
   menu(area?'Sisällä   /   '+area.name:'Sisällä   /   '+r.inside.size.join(' × ')+' m',r.inside.name,'map',path);
   const m=el('canvas','Pohjakuva');m.width=680;m.height=510;m.style.width='100%';body.append(m);
   paint(m.getContext('2d'),680,510,r,B,0,true,true);
   para('Turkoosi viiva merkitsee kynnystä. '+(r.inside.stairs?'Turkoosit askelmat osoittavat portaat. ':'')+
     (r.inside.level?'Palaa katukerrokseen portaita.':'Kultainen merkki näyttää ulko-oven.'),'muted');
   if(!r.inside.level)button('Palaa kadulle',()=>{r.leave();resume()})
 }
 function places(path=[]){
   const r=cur(),s=S(),distance=o=>dist(o,s.P);
   menu(t.city.name+'   /   Tutki','Ovet ja kulku','menu',path);
   para('Valitse kohde karttamerkiksi ja seuraa sitä kartalla. Ovet avautuvat jalan.','muted');
   function target(p){
     const active=p.id===s.pin;
     button(p.name+(r.found.has(p.id)?' ✓':'')+' · '+(active?'Poista merkki':metres(distance(p))),()=>{
       s.pin=active?'':p.id;resume()
     },active?'primary':'')
   }
   if(r.bicycle())target(r.bicycle());
   if(r.parkedCar())target(r.parkedCar());
   if(r.routes.some(p=>p.short))para('Lähtöväylät · valitse karttamerkki. Aikahyppy on vapaaehtoinen.','muted');
   for(const p of r.routes)if(p.short)target({...p,name:p.name+' · '+p.source});
   if(r.routes.length)para('Pitkät maantiereitit','muted');
   for(const p of r.routes)if(!p.short)target({...p,name:p.name+' · '+km(p.length)});
   if(r.doors.length){
     para('Sisätilat · '+r.doors.filter(o=>r.found.has(o.id)).length+' / '+r.doors.length+' löydetty. Tilat ovat kuvitteellisia.','muted');
     for(const p of [...r.doors].sort((a,b)=>distance(a)-distance(b)))target(p)
   }
 }
 let hint=null;
 function interaction(r){
   const opt=r?.nearby();
   if(!opt||!ui.inView)return opt;
   const point=opt.kind==='door'?[opt.o.x,opt.o.z]:opt.kind==='stairs'?r.inside.stairs:opt.kind==='out'?r.inside.entry:null;
   return !point||ui.inView(...point)?opt:null
 }
 function actions(){
   const r=cur(),s=S(),btn=$('ride');
   $('turn').hidden=!!r?.road;
   const label=r?.bikeAction()||'';
   btn.hidden=!label;
   if(label&&btn.textContent!==label)btn.textContent=label;
   if(!r)return;
   if(s.drill&&r.cycling())$('beat').textContent='Aja · 20 km/h';
   if(r.local()){
     $('use').hidden=true;
     const status=r.inside?r.inside.name:r.road.name+' · '+metres(r.road.length-r.trip.d);
     if($('goal').textContent!==status)$('goal').textContent=status
   }
   const opt=hint=interaction(r);
   if(opt){
     const u=$('use');u.hidden=false;
     if(u.textContent!==opt.label)u.textContent=opt.label
   }
 }
 function toggle(){
   const r=cur();if(!r?.bikeAction())return;
   if(!r.toggle()){say('Tarvitset lisää tilaa.',1800);return}
   resume();say(r.cycling()?'Polkupyörä · 20 km/h':'Pyörä jää tähän.',1700)
 }
 function act(){
   const r=cur(),a=interaction(r);if(!a)return false;
   if(a.kind==='door'){
     if(S().car?.riding()){say('Nouse autosta ensin.',1800);return true}
     if(r.cycling()){say('Jätä pyörä ennen sisäänmenoa.',1800);return true}
     r.enter(a.o);resume();say(a.o.name,1800)
   }else if(a.kind==='out'){r.leave();resume()}
   else if(a.kind==='stairs'){
     menu('Portaat · '+r.inside.levelLabel,'Valitse kerros');
     for(const o of r.levels()){
       if(o===r.inside)continue;
       button(o.levelLabel,()=>{
         if(!r.changeFloor(o.id)){resume();return}
         menu('Portaat',o.level<current?'Laskeudut portaita…':'Nouset portaita…','stairs');
         para(o.levelLabel);
         setTimeout(()=>{if(cur()===r&&r.inside===o){resume();say(o.name,1800)}},470)
       })
     }
     const current=r.inside.level;
     button('Jää tähän kerrokseen',resume)
   }else routeMenu(r.road||a.o);
   return true
 }
 function pins(c,unit){
   const r=cur();if(!r)return;
   for(const o of [...r.doors,...r.routes,r.bicycle(),r.parkedCar()]){
     if(!o)continue;
     const size=unit*(o.kind==='door'?2.4:4);
     const tint=o.kind==='door'?(r.found.has(o.id)?'#8cb7ab':'#88dded'):o.kind==='road'?'#f9c075':o.kind==='car'?'#ffac46':'#92eead';
     box(c,o.x-size,o.z-size,size*2,size*2,'#0a161c');
     box(c,o.x-size*.7,o.z-size*.7,size*1.4,size*1.4,tint);
     if(o.id===S().pin){c.beginPath();c.arc(o.x,o.z,unit*7,0,2*PI);c.strokeStyle='#ffba57';c.lineWidth=unit*1.5;c.stroke()}
   }
 }
 function streetView(c,pos,time,cycle3d=false){
   const r=cur(),p=S().P;
   if(!cycle3d&&r.bike&&dist(p,r.bike)<55){
     const b=r.bike,[x,z]=pos(b.x,b.z),[x1,z1]=pos(b.x+1,b.z),[x2,z2]=pos(b.x,b.z+1);
     c.save();c.transform(x1-x,z1-z,x2-x,z2-z,x,z);
     c.translate(-b.x,-b.z);B.draw(c,b,time);c.restore()
   }
   const door=$('use').hidden?null:hint;
   for(const o of [...r.doors,...r.routes]){
     if(o.kind==='door'?o!==door?.o:dist(o,p)>18)continue;
     const [a,b]=pos(o.x,o.z,.08),col=o.kind==='road'?'#ffc36b':'#91deeb';
     dot(c,a,b,8,'#0d2028dd');c.strokeStyle=col;c.lineWidth=1.6;c.stroke();
     line(c,[[a-2.8,b+4],[a-2.8,b-4],[a+2.8,b-4],[a+2.8,b+4]],1.65,col)
   }
 }
 return {attach,confirmArrival,act,actions,toggle,places,insideMap,streetView,pins,
   get hint(){return $('use').hidden?null:hint},
   overview:(c,w,h)=>paint(c,w,h,cur(),B,0,true),
   paint:(c,w,h,time)=>paint(c,w,h,cur(),B,time)}
}
const api={free,indoorPlan,indoorSight,prepare,roomsOf,routeOf,state,controller};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.LautturiRetki=api
})(globalThis);
