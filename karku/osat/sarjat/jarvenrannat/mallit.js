// Pieni hirsisauna. Tuhkatuulessa pukuhuoneen puoleinen harja on painunut.
function rantasauna(sheet,aika){
  const s=sheet(),kauko=sheet===plainSheet,tuhka=aika==='tuleva';
  const [hw,hd,h]=Maa.sarjat['jarvenrannat/rantasauna'][aika].mitat;
  const w=hw-.16,d=hd-.24,ala=.26,y=2.96,f=face(0,w,d);
  const hiili=0x373249,tomu=0x66546a,hirsi=tuhka?tint(tomu,wall.wood,.22):tint(wall.wood,wall.dark,.44);
  const lista=tuhka?tint(wall.board,tomu,.55):tint(wall.white,wall.board,.24);
  const puu=tuhka?tint(wall.wood,hiili,.55):wall.board;
  s.box(at0,0,(ala-1.6)/2,0,2*w,ala+1.6,2*d,wall.stone2);
  s.box(at0,0,(y+ala)/2,0,2*w,y-ala,2*d,hirsi);
  if(!kauko){
    // Joka toinen hirsi ulottuu ristinurkassa toista pidemmälle.
    for(let k=0;k<4;k++){
      const b=face(k,w,d),r=k%2?d:w,ulos=k%2?.16:.24;
      for(let i=0;i<9;i++){
        const a=ala+i*.3;
        if(i)s.quad(pt(b,-r,a,.012),pt(b,r,a,.012),pt(b,r,a+.025,.012),pt(b,-r,a+.025,.012),wall.dark,b.z);
        if((i+k)%2)for(const e of [-1,1])s.box(b,e*(r-.12),a+.15,ulos/2-.01,.25,.27,ulos+.02,puu);
      }
    }
  }

  // Suljettu harjakatto. Molemmat lappeet kohtaavat samassa taitteessa
  // myös kaukaa. Räystään alareuna ulottuu seinän yläreunan alle.
  const katto=tuhka?hiili:wall.roof,paaty=tuhka?hiili:hirsi;
  const r=w+.46,t=d+.44,lape=tuhka?[[-r,3.44],[-1.85,3.44],[-.65,4.12],[r,4.12]]:[[-r,4.12],[r,4.12]];
  for(const e of [-1,1]){
    const etu=[e*w,y,d],taka=[e*w,y,-d],korkeus=e<0?lape[0][1]:4.12;
    s.tri(etu,taka,[e*w,korkeus,0],paaty,[e,0,0]);
    const reuna=(x,a)=>[x,y-(a-y)*(t/d-1),e*t];
    const yla=p=>add(p,[0,.18,0]);
    for(let i=1;i<lape.length;i++){
      const [x0,h0]=lape[i-1],[x1,h1]=lape[i];
      const a=reuna(x0,h0),b=reuna(x1,h1),c=[x1,h1,0],u=[x0,h0,0];
      const n=mul(unit(cross(sub(b,a),sub(c,a))),e),vari=h1===h0?katto:tomu;
      s.tri(yla(a),yla(b),yla(c),vari,n);
      s.tri(yla(a),yla(c),yla(u),vari,mul(unit(cross(sub(c,a),sub(u,a))),e));
      s.quad(a,b,c,u,wall.dark,mul(n,-1));
      s.quad(a,b,yla(b),yla(a),katto,[0,0,e]);
      if(i===1)s.quad(a,u,yla(u),yla(a),lista,[-1,0,0]);
      if(i===lape.length-1)s.quad(b,c,yla(c),yla(b),lista,X);
      if(!kauko&&h0===h1)for(const q of [.25,.5,.75]){
        const v=yla(mix(a,u,q)),j=yla(mix(b,c,q));
        s.box(basis(mix(v,j,.5),X,n,unit(cross(X,n))),0,.02,0,x1-x0,.055,.09,wall.dark);
      }
    }
  }

  // Kiuasputki ja sadehattu pysyvät ohuinakin kaukomallissa.
  const p=a=>[1.23,a,.53],n=kauko?6:10;
  s.tube(p(y),p(h-.14),.215,tuhka?wall.dark:wall.tar,.215,n);
  s.tube(p(h-.16),p(h-.12),.41,hiili,.41,n);
  const lieri=i=>[1.23-.41*sin(i*TAU/n),h-.12,.53-.41*cos(i*TAU/n)];
  for(let i=0;i<n;i++)s.tri(lieri(i),lieri(i+1),p(h),tuhka?tomu:wall.stone2);
  if(!kauko)s.tube(p(h-.42),p(h-.32),.235,tuhka?wall.wood:wall.metal,.235,n);

  // Löylyhuoneen matala ikkuna ja pukuhuoneen umpiovi.
  windowOn(s,f,1.18,1.84,1.48,.65,tuhka?0:1,lista);
  windowOn(s,face(1,w,d),-.45,1.84,.85,.65,0,lista);
  if(kauko){
    s.quad(pt(f,-1.69,ala,.09),pt(f,-.61,ala,.09),pt(f,-.61,2.46,.09),pt(f,-1.69,2.46,.09),puu,f.z);
  }else{
    s.box(f,-1.15,1.4,.025,1.34,2.34,.12,lista);
    s.box(f,-1.15,1.36,.09,1.08,2.2,.09,puu);
    s.box(f,-1.15,.12,.06,1.62,.26,.36,wall.stone);
    s.box(f,-.76,1.22,.18,.09,.43,.12,wall.dark);
    s.box(f,-1.15,2,.15,.61,.47,.055,wall.dark);
    s.box(f,-1.15,2,.18,.49,.35,.03,wall.glass);
    const paa=face(1,w,d);
    for(const a of [3.16,3.3,3.44])s.box(paa,0,a,.035,.56,.075,.09,wall.dark);
    if(tuhka){
      for(const [a,k] of [[1.69,.13],[1.98,-.09]])
        s.box(turn(shift(f,1.18,a,.16),0,0,k),0,0,0,1.94,.18,.09,lista);
    }
  }
  return [model(s,1)];
}
mallit.rantasauna={nyky:sheet=>rantasauna(sheet,'nyky'),tuleva:sheet=>rantasauna(sheet,'tuleva')};
