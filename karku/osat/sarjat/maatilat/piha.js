// Yhteiset osat syntyvät vasta kun piirtäjä pyytää lähi- tai kaukomallin.
function piharakennus(nimi,piirrä){
  function rakenna(arkki,tuleva){
    const [hw,hd,h]=Maa.sarjat['maatilat/'+nimi][tuleva?'tuleva':'nyky'].mitat;
    const s=arkki(),lähi=arkki!==plainSheet,w=hw-.18,d=hd-.18;
    const hiili=0x373249,tuhka=0x66546a,lista=tuleva?0xb4a399:wall.white;
    const lauta=tuleva?0x775348:wall.wood,lasi=tuleva?hiili:wall.glass;
    const etu=face(0,w,d),kylki=face(1,w,d);
    function levy(f,x,y,z,a,b,c){
      const p=(u,v)=>pt(f,x+u*a/2,y+v*b/2,z);
      s.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,f.z);
    }
    function palkki(a,b,r,c){
      const l=hypot(...sub(b,a));
      s.box(bone(a,b,Z),0,l/2,0,r,l,r,c);
    }
    function ikkuna(f,x,y,a,b,laudat=false){
      if(lähi&&(!tuleva||laudat))windowOn(s,f,x,y,a,b,laudat?2:0,lista);
      else levy(f,x,y,.09,a,b,lasi);
    }
    // Harja kulkee paikallista x-akselia. Viimeinen mitta laskee toisen
    // päädyn harjaa, mutta ehjä kolmio ja molemmat lappeet sulkevat sen.
    function katto(f,a,b,y,ylin,pääty,pelti,lasku=0,sisäreuna=0){
      const o=.36;
      for(const e of [-1,1]){
        const p=(u,v,z)=>pt(f,u,v,z),k=ylin-.16-(e<0?lasku:0);
        s.tri(p(e*a,y,-b),p(e*a,y,b),p(e*a,k,0),pääty,mul(f.x,e));
        const ylitys=e===sisäreuna?0:o,z=e*(b+ylitys),r=y-ylitys*(ylin-.16-y)/b;
        const A=p(-a-o,r,z),B=p(a+o,r,z),C=p(a+o,ylin-.16,0),D=p(-a-o,ylin-.16-lasku,0);
        const n=unit(vec(f,0,b+ylitys,e*(ylin-.16-r)));
        const ylös=q=>add(q,[0,.16,0]);
        s.quad(ylös(A),ylös(B),ylös(C),ylös(D),pelti,n);
        s.quad(A,B,C,D,hiili,mul(n,-1));
        s.quad(A,B,ylös(B),ylös(A),pelti,mul(f.z,e));
        s.quad(A,D,ylös(D),ylös(A),lista,mul(f.x,-1));
        s.quad(B,C,ylös(C),ylös(B),lista,f.x);
        if(lähi&&!tuleva)for(const t of [.25,.5,.75]){
          const q=mix(ylös(A),ylös(D),t);
          s.box(basis(q,f.x,Y,f.z),a+o,0,0,2*(a+o),.05,.065,tint(pelti,hiili,.25));
        }
      }
    }
    // Tuhkatuulen talojen tapaan lehti taittuu kahdesta kolmiosta.
    // Varsi ja lehdet jäävät sokkelin sisäpuolelle, myös sivuversossa.
    function köynnös(f,x,r,k){
      if(!tuleva||!lähi)return;
      const sammal=0x174b40,lehti=0x309a42,verso=0x8bc641;
      const p=(u,v,z=.161)=>pt(f,x+u*r,.26+v*(k-.26),z);
      function varsi(alku,siirtymä,koko,n){
        let a=p(alku-.53*koko,0),b=p(alku+.53*koko,0);
        for(let i=1;i<=n;i++){
          const t=i/n,mutka=sin(x+i*3.8),rivi=t*koko,askel=koko/n;
          const leveys=koko*(.53-.29*t),u=alku+t*siirtymä+.34*leveys*mutka;
          const c=p(u-leveys/2,rivi),d=p(u+leveys/2,rivi);
          s.quad(a,b,d,c,tint(sammal,lehti,.4+.25*mutka),f.z);
          for(const e of [-1,1]){
            const j=sin(x+2.3*i+e*1.16),l=e*leveys*(1+.25*j);
            const v=rivi-askel*(.62+.17*e*mutka),nousu=askel*(.2+.71*j);
            const juuri=p(u,v,.165),kärki=p(u+l,v+nousu,.175);
            const y=v+.45*nousu;
            s.tri(juuri,p(u+.42*l,y+.48*askel,.178),kärki,tint(lehti,verso,.57+.4*e*mutka),unit(vec(f,e*.63,1,1)));
            s.tri(juuri,p(u+.54*l,y-.4*askel,.17),kärki,tint(sammal,lehti,.7+.29*j),f.z);
          }
          a=c;b=d;
        }
      }
      varsi(0,.24*sin(x),1,k>3.1?6:5);
      if(k>3.1)varsi(-.35,-.29,.56,3);
    }
    s.box(at0,0,-.82,0,2*hw,2.32,2*hd,tuleva?tuhka:wall.stone2);
    piirrä({s,w,d,h,lähi,tuleva,hiili,tuhka,lista,lauta,lasi,etu,kylki,levy,palkki,ikkuna,katto,köynnös});
    return [model(s,1)];
  }
  mallit[nimi]={nyky:arkki=>rakenna(arkki,false),tuleva:arkki=>rakenna(arkki,true)};
}

// Kaksikerroksinen lautatalo. Vihreä peltikatto, vaaleat nurkat ja lasikuistin
// päätykolmio. Tuhkatuulessa piippu on kaatunut ja pääty painuu.
piharakennus('paatalo',({s,w,d,h,lähi,tuleva,hiili,lista,etu,levy,ikkuna,katto,köynnös})=>{
  const okra=tuleva?0x997154:0xe5ac45,pelti=tuleva?0x495054:0x395c54;
  s.box(at0,0,3.2,0,2*w,5.8,2*d,okra);
  katto(at0,w,d,6.1,8.45,okra,pelti,tuleva?1.34:0);
  if(!tuleva){
    s.box(at0,3.7,8.35,0,1.07,1.92,1.06,wall.red);
    s.box(at0,3.7,h-.16,0,1.36,.32,1.36,wall.roof);
  }
  for(const k of [0,1,2,3]){
    const f=face(k,w,d),r=k%2?d:w;
    for(const x of k%2?[-2.25,0,2.25]:[-5.6,-2.8,0,2.8,5.6]){
      if(k||x)ikkuna(f,x,1.99,1.24,1.67,tuleva&&x===-2.8);
      ikkuna(f,x,4.67,1.24,1.52);
    }
    if(k%2)ikkuna(f,0,6.56,.8,.6);
    if(!lähi)continue;
    for(const e of [-1,1])s.box(f,e*(r-.15),3.2,.03,.31,5.8,.11,lista);
    s.box(f,0,3.3,.025,2*r,.2,.1,lista);
    for(let i=1;i<2*r/.39;i++)levy(f,i*.39-r,3.2,.01,.026,5.8,tint(okra,hiili,.22));
  }
  levy(etu,0,1.69,.06,3.03,2.71,lista);
  levy(etu,0,1.6,.08,1.58,2.51,pelti);
  for(const e of [-1,1]){
    ikkuna(shift(etu,0,0,.06),e*1.1,1.99,.42,1.43);
    levy(etu,e*.38,2.14,.11,.52,.98,tuleva?hiili:wall.glass);
    if(lähi)levy(etu,e*.38,.99,.11,.52,.87,tint(pelti,hiili,.3));
  }
  s.tri(pt(etu,-1.82,2.99,.17),pt(etu,1.82,2.99,.17),pt(etu,0,3.82,.17),lista,Z);
  if(lähi)for(const e of [-1,1]){
    const f=turn(shift(etu,.91*e,3.42,.17),0,0,-e*.43);
    s.box(f,0,0,0,2.2,.15,.75,pelti);
  }
  köynnös(etu,5.04,2.25,5.47);
  köynnös(face(3,w,d),-1.6,2.2,3.8);
});

// Harmaantuneen vilja-aitan salvokset, pienet ilmanvaihtoraot ja vinoruutu.
piharakennus('aitta',({s,w,d,h,lähi,tuleva,hiili,lista,lauta,etu,levy,katto,köynnös})=>{
  const hirsi=tuleva?0x665d61:0x938981,ovi=tuleva?lauta:0xd59a47;
  s.box(at0,0,1.79,0,2*w,2.94,2*d,hirsi);
  katto(turn(at0,-TAU/4),d,w,3.26,h,hirsi,wall.tar,tuleva?1.3:0);
  for(const k of [0,1,2,3]){
    const f=face(k,w,d),r=k%2?d:w;
    if(k)for(const x of [-1,1])levy(f,x,2.38,.025,.84,.19,hiili);
    if(!lähi)continue;
    for(let i=0;i<10;i++){
      const y=.5+i*.29;
      levy(f,0,y+.14,.02,2*r,.034,hiili);
      if(i%2===k%2)for(const e of [-1,1])s.box(f,e*(r-.13),y,.065,.28,.27,.23,lauta);
    }
  }
  const ruutu=turn(shift(etu,0,3.74,.04),0,0,TAU/8);
  levy(ruutu,0,0,0,.78,.78,lista);
  levy(ruutu,0,0,.025,.58,.58,hiili);
  levy(etu,0,1.57,.06,1.94,2.46,hiili);
  levy(etu,0,1.52,.08,1.61,2.36,ovi);
  if(lähi){
    for(let i=-2;i<=2;i++)levy(etu,i*.29,1.52,.094,.03,2.36,lauta);
    for(const y of [.72,2.39])levy(etu,-.42,y,.11,1.02,.13,hiili);
    levy(etu,.59,1.48,.11,.24,.24,hiili);
    if(tuleva)levy(turn(shift(etu,0,1.67,.12),0,0,.24),0,0,0,2.16,.28,wall.board);
  }
  köynnös(etu,1.32,1.1,2.75);
  köynnös(face(1,w,d),-.38,1.6,3.1);
});

// Muurattu pihapaja. Holvattu pariovi ja kapeneva, porrastettu savupiippu.
piharakennus('paja',({s,w,d,h,lähi,tuleva,hiili,tuhka,lista,etu,levy,ikkuna,katto,köynnös})=>{
  const tiili=tuleva?0x8d493c:0xbc593b,ovi=tuleva?hiili:0x345957;
  s.box(at0,0,2,0,2*w,3.36,2*d,tiili);
  katto(at0,w,d,3.68,5.95,tiili,tuleva?hiili:wall.roof2,tuleva?1.04:0);
  const savupiippu=tuleva?5.45:h;
  s.box(at0,-3.52,3.54,.94,1.46,2.42,1.5,tiili);
  s.box(at0,-3.52,(4.72+savupiippu)*.5,.94,1.04,savupiippu-4.72,1.08,tiili);
  if(!tuleva){
    s.box(at0,-3.52,h-.2,.94,1.45,.4,1.49,tiili);
    s.box(at0,-3.52,h-.53,.94,1.2,.26,1.24,wall.roof);
  }
  for(const k of [0,1,2,3]){
    const f=face(k,w,d),r=k%2?d:w;
    for(const x of k%2?[-1.5,1.5]:k?[-3.32,0,3.32]:[-3.32,3.32]){
      ikkuna(f,x,1.96,1.58,1.42,tuleva&&x===-3.32);
      if(lähi)levy(f,x,1.08,.06,2,.18,tuleva?tuhka:wall.roof2);
    }
    if(k%2)ikkuna(f,0,4.31,1.1,.7);
    if(!lähi)continue;
    s.box(f,0,3.43,.01,2*r,.18,.18,tuleva?tuhka:0x914033);
    for(let j=0;j<8;j++){
      const e=j%2?1:-1;
      levy(f,e*(r-.46),.57+j*.35,.026,.69,.22,0x934236);
      levy(f,-e*(r-.86),.57+j*.35,.026,.72,.22,tuleva?0xb66343:0xd68055);
    }
  }
  for(const [r,c,z] of [[1.83,lista,.075],[1.57,ovi,.1]]){
    levy(etu,0,1.38,z,r*2,2.08,c);
    const arc=a=>pt(etu,r*cos(a),2.41+(r-.83)*sin(a),z);
    for(let i=0;i<8;i++)s.tri(pt(etu,0,2.41,z),arc(i*TAU/16),arc((i+1)*TAU/16),c,Z);
  }
  if(lähi){
    levy(etu,0,1.74,.12,.073,2.79,hiili);
    for(const e of [-1,1]){
      for(const y of [.64,2.21])levy(etu,1.26*e,y,.12,.73,.12,hiili);
      levy(etu,e*.77,2.11,.13,1.08,.56,tuleva?tuhka:wall.glass);
      levy(etu,e*.77,2.11,.14,.058,.56,lista);
    }
    if(tuleva)levy(turn(shift(etu,0,1.46,.14),0,0,-.26),0,0,0,3.57,.26,wall.board);
  }
  köynnös(etu,-3.27,1.69,3.26);
  köynnös(face(1,w,d),.97,2.13,3.55);
});

// Sinkitty kaarihalli. Perä painuu kasaan, mutta yhtenäinen peltikuori
// sekä molempien päätyjen umpinainen viuhka säilyvät.
piharakennus('kaarihalli',({s,w,d,h,lähi,tuleva,hiili,tuhka,lista,lasi,etu,levy,palkki,köynnös})=>{
  const pelti=tuleva?0x806060:0x607e91,sauma=tuleva?0xa94b35:0x91a9b4;
  s.box(at0,0,.75,0,2*w,.90,2*d,pelti);
  const piste=(i,z)=>{
    const a=i*TAU/24,taipuma=tuleva?max(0,.5-z/(2*d))*2.8:0;
    return [w*cos(a),1.2+(h-1.2-taipuma)*sin(a),z];
  };
  for(let i=0;i<12;i++){
    const a=piste(i,d),b=piste(i+1,d),c=piste(i+1,-d),q=piste(i,-d);
    const väri=tuleva&&i%3===1?sauma:pelti;
    s.quad(a,b,c,q,väri,unit(cross(sub(q,a),sub(b,a))));
    for(const e of [-1,1])s.tri([0,1.2,e*d],piste(i,e*d),piste(i+1,e*d),pelti,[0,0,e]);
    if(lähi)for(let j=-3;j<=3;j++){
      if(tuleva&&j%2)continue;
      const z=j*d/3;
      const k=t=>add(piste(t,z),[0,-.055*sin(t*TAU/24),0]);
      palkki(k(i),k(i+1),.11,sauma);
    }
  }
  levy(etu,0,2.44,.05,7.93,4.62,hiili);
  for(const e of [-1,1]){
    levy(etu,1.91*e,2.46,.07,3.75,4.35,lista);
    if(lähi){
      for(let i=1;i<=8;i++)levy(etu,e*i*.44,2.46,.083,.05,4.35,tuleva?tuhka:wall.metal);
      for(const x of [.75,1.91,3.07])levy(etu,e*x,3.74,.10,1.06,.68,lasi);
      levy(etu,e*.24,1.61,.11,.16,.61,hiili);
    }
  }
  levy(etu,0,4.82,.12,9.48,.19,hiili);
  if(lähi)for(let i=0;i<4;i++)levy(etu,0,5.42+i*.17,.08,1.59,.1,hiili);
  köynnös(etu,3.55,2.13,3.76);
  köynnös(etu,-4.57,1.32,2.33);
});

// Viljankuivurin korkean koneosan rinnalla matala vastaanottosiipi.
// Elevaattoriputki säilyy seinässä myös tornin ylimmän kerroksen hajottua.
piharakennus('kuivuri',({s,w,d,h,lähi,tuleva,hiili,tuhka,lista,etu,kylki,levy,ikkuna,katto,köynnös})=>{
  const punainen=tuleva?0x7e4039:wall.red,pelti=tuleva?tuhka:0x647482;
  const pesä=2.39,x=pesä-w,siipi=w-pesä;
  s.box(at0,0,1.76,0,2*w,2.88,2*d,lista);
  s.box(at0,x,(h+1.38)/2,0,2*pesä,h-5.02,2*d,punainen);
  s.box(at0,pesä,4,0,2*siipi,1.6,2*d,lista);
  katto(turn(shift(at0,x,0,0),-TAU/4),d,pesä,h-1.82,h,punainen,pelti,tuleva?.67:0);
  katto(turn(shift(at0,pesä,0,0),-TAU/4),d,siipi,4.8,6.23,lista,pelti);
  for(const k of [0,2]){
    const f=face(k,w,d),u=k?-x:x;
    levy(f,-u,1.96,.06,3.54,3.4,hiili);
    levy(f,-u,1.94,.08,3.32,3.17,punainen);
    levy(f,u,h-3.09,.08,2.71,1.56,hiili);
    if(!lähi)continue;
    for(let j=0;j<5;j++)levy(f,u,h-3.64+j*.27,.11,2.71,.12,pelti);
    for(let j=-5;j<=5;j++)levy(f,-u+j*.29,1.92,.09,.036,3.1,hiili);
    for(let j=-6;j<=6;j++)levy(f,u+j*.35,(h+1.38)/2,.025,.041,h-5.1,0x692f32);
  }
  for(const z of [-2.36,0,2.36]){
    ikkuna(kylki,z,2.19,1.33,1.04);
    ikkuna(face(3,w,d),z,h-3.1,1.33,1.04);
  }
  if(lähi){
    for(const z of [-1,1])s.box(etu,x-1.55+.28*z,(h-.94)/2,.09,.07,h-3.2,.08,lista);
    for(let j=1.32;j<h-2.11;j+=.41)levy(etu,x-1.55,j,.15,.64,.067,lista);
    for(const [a,b] of [[[.74,6.29,2.15],[.74,h-2.12,2.15]],[[.74,h-2.12,2.15],[0,h-2.12,2.15]]])
      s.tube(a,b,.33,wall.metal,.33,8);
    s.box(etu,x+.46,1.58,.05,1.56,2.48,.13,pelti);
    levy(etu,x+.46,2.07,.13,1.15,.63,hiili);
  }
  köynnös(etu,-1.62,2.46,5.18);
  köynnös(kylki,1.02,2.58,4.21);
});

// Kaksi lasiharjaa ja yhteinen valkaistu kivijalka. Samentuneet ja
// rikkoutuneet ruudut peittyvät sisältä päin kasvustoon.
piharakennus('kasvihuone',({s,w,d,h,lähi,tuleva,hiili,lista,etu,levy,katto,köynnös})=>{
  const lasi=tuleva?0x486461:0x74a4a5,kattoLasi=tuleva?0x4f6b68:0x91bab7;
  s.box(at0,0,.64,0,2*w,.66,2*d,lista);
  s.box(at0,0,1.99,0,2*w,2.08,2*d,lasi);
  // Harjat kohtaavat sisäkourussa. Kasvuston puoleinen katto on painunut.
  const korkeus=x=>tuleva&&x>0?h-1.04:h;
  for(const e of [-1,1]){
    const x=e*w/2,harja=korkeus(x);
    katto(turn(shift(at0,x,0,0),-TAU/4),d,w/2,3.03,harja,lasi,kattoLasi,0,e);
    if(lähi)for(const m of [-1,1]){
      const f=turn(shift(at0,x+m*w/4,(harja+3.2)/2,0),0,0,-m*atan2(harja-3.19,w/2));
      for(let j=-5;j<=5;j++){
        if(tuleva&&(j+m+e)%3===0)continue;
        s.box(f,0,0,j*d/5,hypot(w/2,harja-3.19)-.24,.095,.095,lista);
      }
    }
  }
  for(const k of [0,1,2,3]){
    const f=face(k,w,d),r=k%2?d:w,n=k%2?10:8;
    for(const y of [1,3.03])levy(f,0,y,.035,2*r,.12,lista);
    if(!lähi)continue;
    for(let j=0;j<=n;j++){
      const x=(2*j/n-1)*r;
      if(j<n&&(j+k)%3===1){
        const c=tuleva?0x334f44:0x99c1b6;
        levy(f,x+r/n,1.98,.012,2*r/n,2,c);
        if(tuleva)s.tri(pt(f,x,3,.02),pt(f,x+1.8*r/n,3,.02),pt(f,x+.46,1.69,.02),hiili,f.z);
      }
      const y=k%2?0:(korkeus(k?-x:x)-3.19)*(1-abs(abs(x)-r/2)/(r/2));
      s.box(f,x,2+y/2,.045,.09,2.11+y,.09,lista);
    }
    levy(f,0,2.26,.055,2*r,.07,lista);
  }
  levy(etu,-w/2,1.65,.10,2.16,2.67,lista);
  levy(etu,-w/2,1.59,.115,1.87,2.49,tuleva?hiili:wall.glass);
  for(const e of [-1,1])levy(etu,-w/2+e*.46,2.07,.13,.79,1.32,lasi);
  köynnös(etu,1.84,3.26,3.72);
  köynnös(face(1,w,d),-2,4.67,3.24);
  köynnös(face(2,w,d),-2.36,2.65,3.28);
});
