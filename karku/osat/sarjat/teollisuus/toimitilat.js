// Sarjan tavalliset rakennukset. Peltivaraston hyväksytty resepti on mallit.js:ssä.
// Tarkka ja kevyt malli käyttävät samaa runkoa ja samaa katon ylintä kohtaa.
function rakennus(nimi,piirra){
  function resepti(aika){
    return sheet=>{
      const s=sheet(),kauko=sheet===plainSheet,vanha=aika==='tuleva';
      const [w,d,h]=Maa.sarjat['teollisuus/'+nimi][aika].mitat;
      const a=w-.16,b=d-.16,sivut=[0,1,2,3].map(k=>face(k,a,b));
      const hiili=0x373249,tuhka=0x66546a,tiili=0xa94b35;
      const tumma=vanha?hiili:wall.roof,vaalea=vanha?0xe6ba8e:wall.white;
      const lasi=vanha?0x251f32:wall.glass;
      const maali=(vari,kuluminen=.42)=>vanha?tint(vari,tuhka,kuluminen):vari;
      // Ulkopinnan mitat sisältävät sokkelin ja 16 cm tilaa karmeille.
      function levy(k,x,y,w,h,c,z=.04){
        const f=sivut[k],p=(u,v)=>pt(f,x+u*w/2,y+v*h/2,z);
        s.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,f.z);
      }
      function runko(y,c){
        s.box(at0,0,-.78,-.08,2*w,2.48,2*d-.16,vanha?tuhka:wall.stone);
        s.box(at0,0,(y+.46)/2,0,2*a,y-.46,2*b,c);
      }
      function ikkuna(k,x,y,w,h,puitteet=vaalea){
        if(!vanha&&!kauko)windowOn(s,sivut[k],x,y,w,h,0,puitteet);
        else{
          if(!kauko)levy(k,x,y,w+.25,h+.25,puitteet,.046);
          levy(k,x,y,w,h,lasi,.082);
          if(!kauko)levy(k,x,y-h/2-.09,w+.34,.12,tiili,.115);
        }
      }
      function ovi(x,y,w,h,c,pari=false){
        const keskikohta=y+h/2;
        if(!kauko)levy(0,x,keskikohta+.07,w+.32,h+.14,vaalea,.05);
        levy(0,x,keskikohta,w,h,c,.085);
        if(kauko)return;
        if(pari)levy(0,x,keskikohta,.075,h,tumma,.11);
        else levy(0,x,y+.71*h,.64*w,.26*h,lasi,.11);
        levy(0,x+(pari ? .2 : .31*w),y+1,.23,.09,vaalea,.132);
      }
      // Päädyn murtoviiva kulkee vasemmalta oikealle. Eri korkuiset
      // taitokset muuttavat myös päätyseinää, joten katto ei jää leijumaan.
      function katto(y,pisteet,c){
        const t=.18;
        for(let i=1;i<pisteet.length;i++){
          const [x,m]=pisteet[i-1],[u,n]=pisteet[i],normaali=unit([m-n,u-x,0]);
          const p=(z,v=0)=>[x,m-v,z],q=(z,v=0)=>[u,n-v,z];
          s.quad(p(-d),p(d),q(d),q(-d),tumma,normaali);
          if(!kauko)s.quad(p(-d,t),p(d,t),q(d,t),q(-d,t),wall.dark,mul(normaali,-1));
          for(const e of [-1,1]){
            const z=e*b,N=[0,0,e],A=[x,y,z],B=[u,y,z];
            s.quad(p(e*d),p(e*d,t),q(e*d,t),q(e*d),vaalea,N);
            if(m>y)s.tri(A,p(z),q(z),c,N);
            if(n>y)s.tri(A,q(z),B,c,N);
          }
        }
      }
      function lauta(k,x,y,w,kulma){
        if(!kauko)s.box(turn(shift(sivut[k],x,y,.13),0,0,kulma),0,0,0,w,.23,.05,wall.board);
      }
      // Sama vihreä kuin laakson köynnöksissä. Lehtiryhmät kasvavat
      // sokkelista tai riippuvat katon reunalta.
      function kasvu(k,x,y,dx,dy,r){
        if(!vanha||kauko)return;
        const f=sivut[k],p=(x,y,z=.128)=>pt(f,x,y,z);
        const varjo=0x174b40,lehti=0x309a42,silmu=0x8bc641;
        let A=p(x-r,y),B=p(x+r,y);
        const n=max(3,Math.ceil(abs(dy)*1.15));
        for(let i=1;i<=n;i++){
          const t=i/n,u=x+dx*t+.32*r*sin(x+i*3.6),v=y+dy*t;
          const l=r*(1-.76*t),C=p(u-l*.65,v),D=p(u+l*.65,v);
          s.quad(A,B,D,C,tint(varjo,lehti,.35+.2*sin(i*3)),f.z);
          for(const e of [-1,1]){
            const j=sin(i*2.5+e+x),q=v-dy/n*.6;
            const root=p(u,q,.136),tip=p(u+e*l*(1.35+j*.21),q+j*.48*l,.15);
            s.tri(root,p(u+e*l*.7,q+.5*l,.155),tip,tint(lehti,silmu,.52+.42*j),unit(vec(f,e*.58,1,1)));
            s.tri(root,tip,p(u+e*l*.8,q-.43*l,.145),lehti,f.z);
          }
          A=C;B=D;
        }
      }
      piirra({s,kauko,vanha,w,d,h,a,b,sivut,tumma,vaalea,lasi,maali,levy,runko,ikkuna,ovi,katto,lauta,kasvu});
      return [model(s,1)];
    };
  }
  mallit[nimi]={nyky:resepti('nyky'),tuleva:resepti('tuleva')};
}

// Tiilikonepajan pohjoisvalokatossa on kolme hammasta.
// Keskimmäinen kattoristikko painuu, muiden rytmi säilyy.
rakennus('konepaja',({s,kauko,vanha,a,b,h,sivut,maali,vaalea,tumma,lasi,runko,katto,levy,ikkuna,ovi,kasvu,lauta})=>{
  const y=4.98,c=maali(0xb4563c,.27),leveys=2*a/3,pisteet=[[-a,y]];
  runko(y,c);
  for(let i=0;i<3;i++){
    const x=-a+i*leveys,u=x+leveys;
    pisteet.push([u-1.08,vanha&&i===1?y+.43:h],[u,y]);
    if(!kauko)for(const k of [0,2]){
      const seinanX=(k?-1:1)*(x+.17);
      s.box(sivut[k],seinanX,2.74,.06,.28,4.56,.16,maali(0x904332));
      levy(k,k?-(x+leveys/2):x+leveys/2,4.57,leveys,.16,vaalea);
    }
  }
  katto(y,pisteet,c);
  for(const x of [-7.6,-4.8,4.8,7.6]){
    for(const k of [0,2]){
      ikkuna(k,x,2.68,1.83,2.85);
    }
  }
  for(const k of [1,3])for(const x of [-3.5,0,3.5])ikkuna(k,x,2.68,1.96,2.85);
  ovi(0,0,4.54,4.06,maali(0x376577),true);
  for(const x of [-1.11,1.11])levy(0,x,3.14,1.79,.85,lasi,.112);
  if(!kauko)for(const x of [-6.3,0,6.3]){
    if(vanha&&x===0)continue;
    for(const k of [0,2])levy(k,(k?-1:1)*(x+.86),5.52,2.3,.45,lasi);
  }
  if(vanha){
    lauta(0,-4.8,2.53,2.14,.26);
    kasvu(0,-7.8,.44,2.4,4.62,1.32);
    kasvu(0,6.7,4.86,-1.5,-2.6,1.07);
    kasvu(3,3.5,.43,-1.51,3.86,1.21);
  }
});

// Pystylaudoitettu verstas, pariovi ja yläkerran vinttiluukku.
rakennus('puuverstas',({s,kauko,vanha,a,b,h,sivut,maali,vaalea,tumma,lasi,runko,katto,levy,ikkuna,ovi,kasvu,lauta})=>{
  const y=3.94,c=maali(0xac3f33,.31);
  runko(y,c);
  katto(y,vanha&&!kauko?[[-a,y],[-1.7,4.38],[.45,h],[a,y]]:[[-a,y],[vanha ? .45 : 0,h],[a,y]],c);
  for(const k of [1,3]){
    for(const x of [-4.5,0,4.5])ikkuna(k,x,2.3,1.94,1.34);
  }
  if(!kauko)for(let k=0;k<4;k++){
    const r=k%2?b:a;
    for(let x=-r+.48;x<r-.22;x+=.56)levy(k,x,2.18,.053,3.41,tint(c,tumma,.34),.015);
    for(const e of [-1,1])s.box(sivut[k],e*(r-.11),2.2,.042,.24,3.55,.16,vaalea);
  }
  ovi(-.46,0,3.36,3.11,maali(0x6a3734),true);
  if(!kauko)for(const e of [-1,1]){
    const x=-.46+e*.84;
    for(const y of [.36,2.88])levy(0,x,y,1.52,.13,vaalea,.115);
    s.box(turn(shift(sivut[0],x,1.61,.126),0,0,e*1.08),0,0,0,2.83,.14,.05,vaalea);
  }
  ikkuna(0,2.83,2.18,1.43,1.14);
  ikkuna(2,0,2.1,1.94,1.26);
  const x=vanha ? .4 : 0;
  levy(0,x,4.76,1.34,1.25,vaalea);
  levy(0,x,4.76,1.11,1.03,vanha?lasi:maali(0x74372e),.069);
  if(!kauko)levy(0,x,4.76,.072,1.01,tumma,.091);
  kasvu(0,3.09,.45,-.42,3.13,1.06);
  kasvu(0,-3.05,.45,-.46,1.92,.86);
  kasvu(3,-3.33,.44,2.31,3.4,1.4);
  kasvu(1,1.2,3.95,-1.38,-1.98,1.16);
});

// Kaukolämmön pieni lämpökeskus, rapattu seinä ja kaksi teräspiippua.
rakennus('lampokeskus',({s,kauko,vanha,w,d,h,a,b,sivut,vaalea,tumma,lasi,maali,runko,ovi,levy,kasvu})=>{
  const y=4.46;
  runko(y,maali(0xe8dfbc,.24));
  s.box(at0,0,y+.13,0,w*2,.3,d*2,tumma);
  for(const e of [-1,1]){
    const x=e*1.49,t=e<0?h:h-(vanha?2.85:1.46),r=.69;
    const putki=maali(wall.metal,.56),rengas=maali(wall.red,.43);
    s.box(at0,x,4.96,-.65,2.1,.76,2.1,wall.stone2);
    const kerrokset=vanha?[5.28,t-.39,t]:[5.28,t-2.05,t-1.31,t-.55,t];
    for(let i=1;i<kerrokset.length;i++)
      s.tube([x,kerrokset[i-1],-.65],[x,kerrokset[i],-.65],r,i%2?putki:rengas,r,kauko?6:10);
    s.tube([x,t-.16,-.65],[x,t,-.65],.79,tumma,.79,kauko?6:10);
    if(!kauko&&!vanha)for(let y=5.62;y<t-2.1;y+=1.35)
      s.tube([x,y,-.65],[x,y+.09,-.65],.73,wall.stone2,.73,10);
  }
  ovi(-2.75,0,1.66,2.51,maali(0x4d7577));
  for(const k of [0,1,2,3]){
    const x=k===0?1.56:0;
    levy(k,x,2.53,4.6,2.25,lasi);
    if(!kauko)for(let i=0;i<7;i++){
      if(vanha&&i===3)continue;
      s.box(sivut[k],x,1.58+i*.31,.087,4.75,.116,.13,maali(wall.metal));
    }
  }
  kasvu(0,3.19,.44,-1.48,3.83,1.15);
  kasvu(0,.36,4.44,.65,-2.84,.94);
  kasvu(3,2.06,.43,-1.8,3.43,1.21);
});

// Sinkitystä kaaripellistä koottu kaarihalli, keltainen pääty.
rakennus('kaarihalli',({s,kauko,vanha,a,b,d,h,sivut,maali,vaalea,lasi,tumma,runko,katto,levy,ikkuna,ovi,kasvu})=>{
  const y=1.33,c=maali(0xe3b052,.46);
  runko(y,c);
  const kaari=[];
  for(let i=0;i<=10;i++){
    const t=i*Math.PI/10;
    kaari.push([-a*cos(t),i===10?y:y+(h-y)*sin(t)-(vanha&&i===7?1.13:0)]);
  }
  katto(y,kaari,c);
  if(!kauko)for(let i=1;i<kaari.length;i++){
    const [x,p]=kaari[i-1],[u,q]=kaari[i];
    const n=unit([p-q,u-x,0]);
    for(const z of (vanha?[-6,2]:[-6,-2,2,6])){
      const A=add([x,p,z],mul(n,.02)),B=add([u,q,z],mul(n,.02));
      A[1]=min(A[1],h);B[1]=min(B[1],h);
      s.quad(A,B,add(B,[0,0,.12]),add(A,[0,0,.12]),maali(wall.metal),n);
    }
  }
  ovi(0,0,5.12,3.94,maali(0x315a72),true);
  if(!kauko)for(const x of [-1.29,1.29]){
    levy(0,x,2.83,1.9,.64,lasi,.111);
    for(const y of [.58,1.48,2.39,3.28])levy(0,x,y,2.45,.074,tumma,.109);
  }
  for(const k of [0,2])ikkuna(k,0,4.97,2.27,.61);
  for(const x of [-3.96,3.96])ikkuna(2,x,2.07,1.46,1.06);
  kasvu(0,-4.33,.45,.94,3.72,1.07);
  kasvu(0,4.41,.45,-.88,2.69,1.08);
  kasvu(2,.23,.46,1.42,4.35,1.16);
});

// Kaksikerroksinen rapattu konttori, porrashuoneen korkea ikkunanauha.
rakennus('konttori',({s,kauko,vanha,w,d,h,b,maali,vaalea,tumma,lasi,runko,levy,ikkuna,ovi,kasvu,lauta})=>{
  const y=6.46,c=maali(0xefe2bd),vihrea=maali(0x437873);
  runko(y,c);
  s.box(at0,0,y+.15,0,2*w,.34,2*d,tumma);
  s.box(at0,-4.73,(h+y)/2,b-1.48,3.12,h-y-.02,3.09,vihrea);
  s.box(at0,-4.73,h-.17,b-1.51,3.32,.34,3.31,tumma);
  levy(0,-4.73,(h+.15)/2,3.12,h-.77,vihrea,.08);
  levy(0,-4.73,4.68,1.76,3.58,lasi,.108);
  if(!kauko){
    for(let i=0;i<4;i++)levy(0,-4.73,3.16+i,1.78,.09,vaalea,.121);
    levy(0,-4.73,4.68,.092,3.59,vaalea,.123);
  }
  ovi(-4.73,0,1.67,2.45,maali(0xa46240));
  for(const y of [1.98,4.85]){
    for(const k of [0,2]){
      for(let i=0;i<(k?6:4);i++)ikkuna(k,6.11-i*2.46,y,1.79,1.48,vihrea);
    }
    for(const k of [1,3])for(const x of [-1.68,1.68])ikkuna(k,x,y,1.43,1.48,vihrea);
  }
  if(vanha){
    for(const x of [1.19,3.65])lauta(0,x,1.91,2.06,x===1.19?-.33:.15);
    kasvu(0,-6.04,.47,2.48,5.53,1.01);
    kasvu(0,-.52,6.43,1.63,-3.35,1.45);
    kasvu(0,5.26,.42,-2.62,3.61,1.87);
    kasvu(3,.91,.44,-1.89,5.67,1.54);
  }
});

// Vanha puuverhoiltu tornimuuntamo. Päädyssä on rivi posliinieristimiä.
rakennus('muuntamo',({s,kauko,vanha,a,b,h,sivut,maali,vaalea,tumma,lasi,runko,katto,levy,ovi,kasvu,lauta})=>{
  const y=5.72,c=maali(0xd7923b,.36);
  runko(y,c);
  katto(y,[[-a,y],[vanha?-.54:0,h],[a,y]],c);
  for(let k=0;k<4;k++){
    levy(k,0,4.52,2*a,.43,vaalea);
    if(!kauko){
      for(let i=-4;i<=4;i++)if(!vanha||i%2===0)levy(k,i*.43,2.42,.059,3.9,tint(c,tumma,.28),.017);
      for(const e of [-1,1]){
        if(vanha)levy(k,e*(a-.096),3.07,.19,5.21,vaalea);
        else s.box(sivut[k],e*(a-.096),3.07,.055,.19,5.21,.16,vaalea);
      }
    }
    if(!k)continue;
    levy(k,0,3.44,1.58,.95,lasi);
    if(!kauko)for(const y of [3.18,3.44,3.7])levy(k,0,y,1.58,.091,vaalea,.085);
  }
  ovi(0,0,1.52,2.47,maali(0x43584e));
  if(!kauko){
    levy(0,0,5.11,3.52,.25,tumma);
    for(const x of [-1.39,-.7,0,.7,1.39]){
      if(vanha&&abs(x)>.75)continue;
      s.tube([x,5.12,b],[x,5.12,b+.15],.17,vaalea,.19,8);
      const piste=i=>[x+.19*cos(i*TAU/8),5.12+.19*sin(i*TAU/8),b+.15];
      for(let i=0;i<8;i++)s.tri([x,5.12,b+.16],piste(i),piste(i+1),vaalea,Z);
    }
    for(const y of [.34,1.6])levy(0,0,y,1.43,.095,vaalea,.113);
  }
  if(vanha){
    lauta(0,0,1,1.98,-.39);
    kasvu(0,1.24,.43,-.92,4.53,.74);
    kasvu(0,-1.27,5.59,-.31,-2.18,.65);
    kasvu(3,.57,.42,-1.16,3.53,.97);
  }
});

// Matalan lähettämön lastausovet alkavat kuormatilan korkeudelta.
rakennus('lahettamo',({s,kauko,vanha,a,b,h,sivut,maali,vaalea,tumma,lasi,runko,katto,levy,ikkuna,ovi,kasvu})=>{
  const y=4.36,c=maali(0x4d7495,.55),keltainen=maali(0xf7bd42);
  runko(y,c);
  katto(y,[[-a,y],[-a+.22,h],[a,y]],c);
  for(let k=0;k<4;k++){
    const r=k%2?b:a;
    levy(k,0,.74,2*r,.64,vanha?wall.stone2:wall.stone);
    levy(k,0,4.13,2*r,.27,vaalea);
    if(!kauko)for(let x=-r+.52;x<r-.22;x+=.86)
      levy(k,x,2.53,.075,3,tint(c,tumma,.41),.02);
  }
  for(const x of [-7.32,-2.18,2.96]){
    const poikki=vanha&&x<0;
    levy(0,x,2.51,4.31,2.98,tumma,.06);
    levy(0,x,2.49,3.57,2.79,poikki?maali(wall.red):maali(wall.metal),.077);
    if(!kauko){
      for(let j=1;j<6;j++)levy(0,x,1.1+j*.46,3.57,.054,tumma,.092);
      for(const e of [-1,1]){
        levy(0,x+e*.88,2.69,1.36,.33,lasi,.106);
        if(!poikki)for(let i=0;i<3;i++)
          s.box(sivut[0],x+e*1.95,1.38+i*.51,.084,.31,.22,.14,keltainen);
      }
    }
  }
  ovi(7.57,0,1.41,2.46,keltainen);
  for(const k of [1,3])ikkuna(k,0,2.73,4.64,.89);
  for(const x of [-6.44,0,6.44])ikkuna(2,x,2.73,4.64,.89);
  kasvu(0,-8.2,.45,2.04,3.13,1.58);
  kasvu(0,-2.89,4.47,1.35,-2.14,1.21);
  kasvu(0,5.87,.48,-2.66,3.02,1.36);
  kasvu(3,-2.38,.42,3.31,3.65,1.58);
});
