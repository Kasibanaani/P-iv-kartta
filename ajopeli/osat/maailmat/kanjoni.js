/* Punainen kanjoni. Rata kulkee kanjonin pohjalla: seinämät rajaavat sen molemmin puolin, ylhäällä on tasanko ja kaukana pöytävuoria.
   Pitkä pääsuora, nopea pohjoiskaarre, hiekkainen mutkajono, hyppy ja kaksi neulansilmää. */
Maailmat.kanjoni=()=>teeLenkki({
  id:'kanjoni',kierrokset:3,leveys:4.1,reuna:420,vaikutus:84,seinat:true,lahto:66,paalut:9,
  aurinko:[[-.42,.30,.86],[-.50,.98,.42]],
  pisteet:[[0,-230,8],[0,-120,8],[0,0,9],[-6,110,13],[-48,196,21],[-130,226,29],[-214,190,33],[-246,112,28],[-214,42,21],[-152,6,17],[-138,-50,14],[-186,-94,11],[-252,-120,7],[-282,-184,3],[-242,-246,1],[-170,-240,2],[-122,-192,5],[-90,-226,7],[-88,-292,8],[-40,-318,8],[-6,-290,8]],
  sora:[[760,1240]],hypyt:[[340,2.0],[1010,2.3]],
  runko:[.30,.42,.2],pehmeat:[1],
  // Tasanko ja pöytävuoret. Kaukaisuudessa vuoret kasvavat.
  pohja:({fbm,noise,smooth,sat})=>(x,z)=>{
    const {hypot}=Math,r=hypot(x+120,z+40);let y=52+9*(fbm(x/170+4,z/170,3)-.5)*2+2.4*(fbm(x/37,z/37+7,2)-.5)*2;
    const m=fbm(x/310+11.3,z/310+5.1,3),k=smooth((r-330)/260);
    // Porrastettu pöytävuori: jyrkkä seinä, hylly ja seinä.
    const p=smooth((m-.535)/.018)*.55+smooth((m-.565)/.016)*.45;y+=k*p*(95+80*noise(x/900+2,z/900));
    const q=fbm(x/120+40,z/120+9,2);y+=k*smooth((q-.70)/.012)*78*(1-p);
    // Kapea jokiuoma tasangolla.
    y-=26*k*smooth((.030-Math.abs(fbm(x/420+7,z/420+21,2)-.5))/.018);
    return y+sat((r-1500)/2500)*120*fbm(x/900,z/900,3);
  },
  maasto:({fbm,noise,smooth,sat,lerp})=>(x,z,d,y,out,far)=>{
    // Seinämän juuri aaltoilee 13–34 metrin päässä tien keskeltä. Kolme pengertä.
    const leveys=fbm(x/64+2,z/64+8,2),juuri=13+30*smooth((leveys-.38)/.30)+3.4*(fbm(x/13,z/13,2)-.5)*2,t=d-juuri,kork=Math.max(14,far-y);
    out.seina=-t;const pohja=y+1.2*(fbm(x/19,z/19+3,2)-.35)*smooth((d-5)/8)+2.6*smooth((t+9)/9);
    if(t<=-1)return pohja;
    const n=.5+.5*noise(x/21,z/21),a=smooth((t+1)/3.4),b=smooth((t-8-5*n)/3.6),c=smooth((t-19-7*n)/4);
    return lerp(pohja,y+kork*(.40*a+.32*b+.28*c)+1.6*(noise(x/7,z/7)-.5)*a,a);
  },
  tavarat:({noise},{kohta,box,props,rata,LAHTO,round})=>{
    // Kiviportti pääsuoran lopussa ja tuuliratas suoran varressa. Pylväät ovat reilusti tien ulkopuolella.
    const p=kohta(268);props.push({k:'kaari',x:p.x,z:p.z,y:p.y,a:p.a,h:14});for(const e of [-1,1]){const q=kohta(268,e*10.6);box(q.x,q.z,q.a,3.0,3.2,12,'Kallio')}
    const t=kohta(150,11.5);props.push({k:'tuuliratas',x:t.x,z:t.z,y:t.y,a:t.a+2.2,h:9});round.push({x:t.x,z:t.z,r:1.0,h:8,why:'Tuuliratas'});
    // Vanhat rengaspinot mutkien ulkoreunalla ovat pehmeitä.
    for(const [s,e] of [[1296,1],[1302,1],[1308,1],[1396,-1],[1402,-1],[1408,-1],[1478,-1],[1484,-1],[1490,-1]]){const q=kohta(s,e*(4.1+3.3));props.push({k:'renkaat',x:q.x,z:q.z,y:q.y,a:q.a,h:1.1});round.push({x:q.x,z:q.z,r:.75,h:1.1,why:'Renkaat',soft:1})}
    void noise;void rata;void LAHTO;
  },
  kasvit:({fbm,noise},{rand,random,puu,matkaTielle,grid,height,slope,blocks})=>{
    const {hypot}=Math;
    for(let z=-408;z<408;z+=7.4)for(let x=-408;x<408;x+=7.4){
      const u=x+rand(-3.4,3.4),v=z+rand(-3.4,3.4),d=matkaTielle(u,v),r=random(),k=random();if(d<2.4)continue;
      const [sx,sz]=slope(u,v);if(hypot(sx,sz)>.55||blocks.some(b=>hypot(b.x-u,b.z-v)<b.r+1.5))continue;
      const n=noise(u/38,v/38),lahella=d<44;if(r>(lahella?.20+.34*n:.10+.16*n))continue;
      if(k<.17){if(d>3.4)puu(0,u,v,rand(3.2,6.4))}else if(k<.66)puu(1,u,v,rand(.7,1.55));else if(k<.72)puu(2,u,v,rand(3,5));else if(d>3.2)puu(3,u,v,rand(.6,lahella?1.9:2.8));
    }
    void fbm;void grid;void height;
  }
});
