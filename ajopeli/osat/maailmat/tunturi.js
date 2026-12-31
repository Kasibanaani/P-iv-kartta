/* Luminen tunturi. Rata nousee koivurajan yli paljakalle ja laskee kuusikon läpi takaisin. Keskellä on sula lampi, ympärillä tunturit.
   Asfalttitie on aurattu, yläosa on tallattua lunta. Aurausviitat näyttävät tien kauas. */
Maailmat.tunturi=()=>teeLenkki({
  id:'tunturi',kierrokset:3,leveys:4.0,reuna:420,vaikutus:110,lahto:36,paalut:5,
  aurinko:[[-.58,.075,.81],[-.55,.52,.65]],
  pisteet:[[0,-160,20],[70,-180,22],[150,-160,27],[190,-90,34],[150,-34,40],[86,-20,44],[66,34,48],[118,74,52],[190,70,56],[236,120,60],[214,190,62],[140,206,58],[70,176,52],[14,196,46],[-50,238,40],[-126,222,34],[-148,150,28],[-104,96,24],[-112,34,20],[-170,-10,17],[-190,-84,15],[-140,-146,16],[-70,-150,18]],
  sora:[[360,1010]],hypyt:[[880,2.1],[1560,1.9]],
  lammet:[[-22,58,44,11]],
  pohja:({fbm,ridge,smooth})=>(x,z)=>{
    const {hypot,exp}=Math,r=hypot(x-20,z-30);let y=34+15*(fbm(x/190+3,z/190,3)-.5)*2+.095*(x*.75+z*.25);
    y=Math.max(y,10);
    // Loivat isot tunturit renkaana.
    const k=smooth((r-330)/620);y+=k*(170*(1-exp(-((r-330)/900)))+240*(ridge(x/1500+2.2,z/1500+.7,2)-.28)+26*(fbm(x/210,z/210,2)-.5));
    return y;
  },
  maasto:({fbm,noise,smooth,lerp})=>(x,z,d,y,out,far)=>{
    // Aurattu valli tien reunassa, sen takana kumpuileva hanki. Ulkona rinne nousee.
    const valli=1.15*Math.exp(-(((d-7.4)/1.5)**2))*(.6+.8*noise(x/9,z/9)),hanki=2.2*(fbm(x/34,z/34+5,2)-.42)*smooth((d-8)/14),t=smooth((d-16)/70);
    // Koivuraja: alhaalla kuusikko tien varressa, ylhäällä avointa.
    out.metsa=smooth((d-8)/9)*smooth((fbm(x/58+9,z/58+2,2)-.36)/.14)*(1-smooth((y-38)/16))*.95;
    return lerp(y,far,t)+valli+hanki+(1-t)*1.4*smooth((d-9)/22)*noise(x/60,z/60)*4;
  },
  kaukana:({fbm,smooth},x,z,h)=>smooth((fbm(x/75+9,z/75+2,2)-.44)/.14)*(1-smooth((h-46)/16)),
  tavarat:({},{kohta,box,props,poles,round,height})=>{
    // Tunturikämppä, puupino ja sähkölinja nousun varressa.
    const p=kohta(1500,-15);props.push({k:'kota',x:p.x,z:p.z,y:p.y,a:p.a+1.57,h:5});box(p.x,p.z,p.a+1.57,3.6,2.9,4.4,'Seinä');
    const q=kohta(1512,-12.5);props.push({k:'puupino',x:q.x,z:q.z,y:q.y,a:q.a,h:1.4});box(q.x,q.z,q.a,.6,1.6,1.3,'Puupino',{soft:1});
    for(let s=80,last=null;s<330;s+=42){const t=kohta(s,9.6),o={x:t.x,z:t.z,y:height(t.x,t.z),a:t.a,to:last};poles.push(o);round.push({x:t.x,z:t.z,r:.2,h:8,why:'Sähkötolppa'});last=o}
    // Huipun kivikasat (kummelit).
    for(const [s,e] of [[640,9.5],[820,-10],[905,10.5]]){const k=kohta(s,e);props.push({k:'kummeli',x:k.x,z:k.z,y:k.y,a:k.a,h:2.2});round.push({x:k.x,z:k.z,r:.95,h:2.1,why:'Kivi'})}
  },
  kasvit:({noise,smooth},{rand,random,puu,matkaTielle,grid,height,woods,blocks,slope})=>{
    const {hypot}=Math,M={NX:421,X0:-420,cell:2};
    const tiheys=(x,z)=>woods[Math.round((z-M.X0)/2)*M.NX+Math.round((x-M.X0)/2)]/255||0;
    for(let z=-410;z<410;z+=7.6)for(let x=-410;x<410;x+=7.6){
      const u=x+rand(-3.5,3.5),v=z+rand(-3.5,3.5),d=matkaTielle(u,v),r=random(),k=random(),m=tiheys(u,v),y=height(u,v);if(d<3)continue;
      const [sx,sz]=slope(u,v);if(hypot(sx,sz)>.9||blocks.some(b=>hypot(b.x-u,b.z-v)<b.r+1.6))continue;
      const yksin=m<.15&&random()<.05*(1-smooth((y-70)/40));if(r>m*.78+(yksin?1:0)){if(k>.988&&y>30)puu(3,u,v,rand(.7,2.3));continue}
      const koivu=.24+.5*smooth((y-26)/22);
      puu(k<koivu?1:k<.95?0:2,u,v,k<koivu?rand(3.2,6)*(1-.3*smooth((y-40)/30)):rand(6,12.5)*(1-.35*smooth((y-30)/30)));
    }
    void noise;void grid;
  }
});
