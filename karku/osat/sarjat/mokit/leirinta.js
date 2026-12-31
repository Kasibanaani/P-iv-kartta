// Yksi arkki rakennusta kohti. Kutsutaan vasta, kun rakennus on kuvassa.
function leirinta(nimi,piirra){
  function resepti(aika){
    return tee=>{
      const [hw,hd,h]=Maa.sarjat['mokit/'+nimi][aika].mitat;
      const s=tee(),kauko=tee===plainSheet,vanha=aika==='tuleva';
      const w=hw-.16,d=hd-.16,sivut=[0,1,2,3].map(k=>face(k,w,d));
      const [etu,oikea,taka,vasen]=sivut;
      const hiili=0x373249,tuhka=0x66546a;
      const maali=(c,t=.38)=>vanha?tint(c,tuhka,t):c;
      const lista=maali(wall.white),lasi=vanha?0x2f2538:wall.glass;
      function levy(f,x,y,z,b,l,c){
        const p=(u,v)=>pt(f,x+u*b/2,y+v*l/2,z);
        s.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,f.z);
      }
      function seinat(y,c,pysty=false){
        s.box(at0,0,-.78,0,w*2+.06,2.16,d*2+.06,maali(wall.stone));
        s.box(at0,0,(y+.30)/2,0,w*2,y-.30,d*2,c);
        if(kauko)return;
        for(let k=0;k<4;k++){
          const f=sivut[k],r=k%2?d:w;
          if(pysty)for(let x=-r+.42;x<r-.22;x+=.48)
            levy(f,x,(y+.30)/2,.008,.035,y-.30,tint(c,hiili,.22));
          for(const e of [-1,1])s.box(f,e*(r-.07),(.3+y)/2,.023,.16,y-.30,.09,lista);
        }
      }
      function ikkuna(f,x,y,b,l,tila=0,karmi=lista){
        windowOn(s,f,x,y,b,l,vanha?(tila===2?2:0):tila===1?1:0,karmi);
        if(vanha)levy(f,x,y,.098,b,l,lasi);
      }
      function ovi(f,x,c,ruutu=true){
        const väri=maali(c,.52);
        levy(f,x,1.35,.07,1.02,2.12,väri);
        if(kauko)return;
        s.box(f,x,1.41,.012,1.26,2.32,.10,lista);
        s.box(f,x,.17,.072,1.36,.29,.17,maali(wall.stone2));
        if(ruutu){
          levy(f,x,1.92,.08,.71,.59,lista);
          levy(f,x,1.92,.09,.58,.46,lasi);
        }
        s.box(f,x-.33,1.25,.092,.22,.07,.045,wall.metal);
      }
      // Harja syvyyssuuntaan. Taitepisteet ovat katon yläpinnalla, pääty
      // täytetään räystääseen asti myös loivassa ja kaksiharjaisessa katossa.
      function profiili(y,pisteet,c,kate,reuna=lista){
        const z=d+.35,t=.18;
        for(let i=1;i<pisteet.length;i++){
          const [x,a]=pisteet[i-1],[u,b]=pisteet[i];
          const alku=max(x,-w),loppu=min(u,w),k=(b-a)/(u-x),korkeus=v=>a+(v-x)*k;
          const n=unit([-k,1,0]);
          s.quad([x,a,-z],[x,a,z],[u,b,z],[u,b,-z],kate,n);
          s.quad([x,a-t,-z],[x,a-t,z],[u,b-t,z],[u,b-t,-z],wall.dark,mul(n,-1));
          for(const e of [-1,1]){
            const p=(v,h)=>[v,h,e*d],m=[0,0,e];
            s.quad(p(alku,y),p(loppu,y),p(loppu,korkeus(loppu)),p(alku,korkeus(alku)),c,m);
            s.quad([x,a,e*z],[u,b,e*z],[u,b-t,e*z],[x,a-t,e*z],reuna,m);
          }
        }
        for(const [x,a] of [pisteet[0],pisteet.at(-1)]){
          const e=sign(x);
          s.quad([x,a-t,-z],[x,a,-z],[x,a,z],[x,a-t,z],kate,[e,0,0]);
        }
        for(const e of [-1,1]){
          const i=e<0?0:pisteet.length-2;
          const [x,a]=pisteet[i],[u,b]=pisteet[i+1];
          const v=e*w,ylä=a+(b-a)*(v-x)/(u-x);
          s.quad([v,y,-d],[v,y,d],[v,ylä,d],[v,ylä,-d],c,[e,0,0]);
        }
      }
      // Kasvusto lähtee sokkelista. Lähellä lehdet taittuvat kahteen suuntaan,
      // kaukana säilyy vain vihreä siluetti. Ei kuluta pelin satunnaislukuja.
      function verso(f,x,dx,y,r,alku=.04){
        if(!vanha)return;
        const reuna=(f===etu||f===taka?w:d)+.07;
        const p=(u,v,z=.12)=>pt(f,max(-reuna,min(x+u,reuna)),v,z);
        const sammal=0x174b40,lehti=0x309a42,silmu=0x8bc641;
        if(kauko){s.tri(p(-r,alku),p(r,alku),p(dx,y),sammal,f.z);return}
        let a=p(-r,alku),b=p(r,alku);
        const n=4+Math.round(y);
        for(let i=1;i<=n;i++){
          const t=i/n,q=sin(2.62*i+x),k=r*(1-.74*t),u=dx*t+q*k*.56,v=alku+t*(y-alku);
          const c=p(u-k,v),g=p(u+k,v);
          s.quad(a,b,g,c,tint(sammal,lehti,.37+q*.25),f.z);
          for(const e of [-1,1]){
            const j=sin(4*i+e+x),l=k*e*(1.55+.60*j);
            const ruoti=p(u,v-.10,.13),kärki=p(u+l,v+.18+.18*j,.155);
            s.tri(ruoti,p(u+l*.56,v+.47*k,.16),kärki,tint(lehti,silmu,.52+.4*j),unit(vec(f,e*.45,1,1)));
            s.tri(ruoti,kärki,p(u+l*.59,v-.44*k,.15),lehti,f.z);
          }
          a=c;b=g;
        }
      }
      // Sammal kasvaa räystään yli. Katon kaltevuus on nousu metriä kohti.
      function sammal(x,y,z,b,nousu){
        if(!vanha)return;
        const vari=0x28593e;
        const p=(u,v)=>[x+u,y+.025+nousu*v,z-v];
        s.quad(p(-b,0),p(b,0),p(b*.61,.71),p(-b*.8,.49),vari,unit([0,1,nousu]));
        if(kauko)return;
        for(let i=0;i<9;i++){
          const u=b*(i-4)/4,r=b*.16,t=.41+.26*sin(i*2.1+x);
          const lehti=tint(vari,0x8bc641,.25+.32*t);
          s.tri(p(u-r,0),p(u+r,0),[x+u+.04,y-t,z+.06],lehti,Z);
          s.tri(p(u-r,0),p(u+r,0),[x+u,y+.09+.16*t,z-.1],lehti,unit([.4,1,.5]));
        }
      }
      piirra({s,w,d,h,vanha,kauko,etu,oikea,taka,vasen,lista,lasi,maali,levy,seinat,ikkuna,ovi,profiili,verso,sammal});
      return [model(s,1)];
    };
  }
  mallit[nimi]={nyky:resepti('nyky'),tuleva:resepti('tuleva')};
}

// Harmaantunut saunarakennus. Leveä, seinästä nouseva kiuaspiippu
// ja korkealla oleva löylyhuoneen nauhaikkuna erottavat sen tuvasta.
leirinta('sauna',({s,w,d,h,vanha,kauko,etu,oikea,taka,vasen,maali,levy,seinat,ikkuna,ovi,verso,sammal})=>{
  const hirsi=maali(0x858993),kivi=maali(wall.stone2);
  seinat(2.76,hirsi);
  gable(s,w,d,2.76,3.62,maali(0x354746),.38,.17);
  for(const f of [oikea,vasen])
    s.tri(pt(f,-d,2.76,.01),pt(f,d,2.76,.01),pt(f,0,3.62,.01),hirsi,f.z);
  if(!kauko)for(const f of [etu,taka,vasen,oikea])for(let i=1;i<9;i++)
    levy(f,0,.3+.27*i,.012,2*(f===etu||f===taka?w:d),.046,maali(wall.tar));
  const x=-1.72;
  const y=kauko||vanha?h:h-.16;
  s.box(at0,x,(y+.22)/2,.64,1.04,y-.22,1.02,kivi);
  if(!kauko){
    if(!vanha)s.box(at0,x,h-.10,.64,1.23,.20,1.21,wall.tar);
    for(let i=0;i<3;i++)s.box(at0,x,h-.35-i*.26,.64,1.06,.045,1.04,maali(wall.metal));
  }
  ovi(etu,1.48,wall.wood,false);
  ikkuna(etu,-.89,1.93,2.20,.46,1,wall.tar);
  ikkuna(vasen,-.16,1.93,1.54,.46,2,wall.tar);
  ikkuna(oikea,.62,1.8,.9,.8);
  ikkuna(taka,.9,1.91,1.42,.48);
  sammal(-.89,2.93-.38*.86/d,d+.39,1.31,.86/d);
  verso(etu,-1.97,1.38,2.60,.63);
  verso(vasen,1.31,-.72,2.79,.43);
  verso(taka,-1.47,.88,2.01,.47);
});

// Keltaisen mökin yläikkunat seuraavat pulpettikaton kaltevuutta.
leirinta('pulpettimokki',({s,w,h,vanha,etu,oikea,taka,vasen,lista,lasi,maali,levy,seinat,ikkuna,ovi,profiili,verso})=>{
  const keltainen=maali(0xe3b64e,.30),vihrea=maali(0x245952);
  seinat(2.63,keltainen,true);
  profiili(2.63,[[-w-.42,h],[w+.34,2.87]],keltainen,vihrea,vihrea);
  for(let i=0;i<3;i++){
    const x=-2.45+1.42*i;
    ikkuna(etu,x,1.51,1.18,1.70,i===1?2:0,vihrea);
    const y=3.86-.16*(x+3.04);
    s.quad(pt(etu,x-.59,2.78,.025),pt(etu,x+.59,2.78,.025),
      pt(etu,x+.59,y-.2,.025),pt(etu,x-.59,y,.025),lasi,etu.z);
  }
  levy(etu,-1.03,.54,.06,4.53,.13,lista);
  ovi(etu,2.46,0x245952);
  ikkuna(vasen,.65,1.52,2.15,1.7,0,vihrea);
  ikkuna(oikea,-.13,1.75,1.34,.8);
  for(const x of [-2.33,1.92])ikkuna(taka,x,1.56,1.38,1.1);
  if(vanha)for(const t of [-.28,.07,.34])
    s.box(turn(shift(etu,2.46,1.46+t,.12),0,0,t*.67),0,0,0,1.49,.16,.06,wall.wood);
  verso(etu,-3.04,2.05,3.34,.59);
  verso(etu,1.46,-.69,2.48,.42);
  verso(vasen,1.66,-1.05,3.68,.42);
  verso(taka,2.8,-1.22,3.00,.60);
});

// Valkoinen taitekattoinen huvila. Siniset listat ja ullakon vinoruutu.
leirinta('huvila',({s,w,d,h,vanha,kauko,etu,oikea,taka,vasen,lasi,maali,levy,seinat,ikkuna,ovi,profiili,verso})=>{
  const puu=maali(wall.white,.27),sini=maali(0x4b7188),tiili=maali(0x994631);
  seinat(3.12,puu,true);
  profiili(3.12,[[-w-.35,3.17],[-2.56,5.42],[0,6.40],[2.56,5.42],[w+.35,3.17]],puu,tiili,sini);
  if(!vanha){
    s.box(at0,1.4,kauko?5.96:5.88,-1.27,1.06,kauko?1.44:1.28,1.02,tiili);
    s.box(at0,1.4,h-.10,-1.27,1.16,.20,1.12,wall.tar);
  }
  for(const f of [etu,taka]){
    levy(f,0,3.1,.03,2*w,.16,sini);
    for(const e of [-1,1]){
      ikkuna(f,e*2.44,1.79,1.28,1.62,e<0?2:0,sini);
      ikkuna(f,e*1.49,4.17,1.05,1.38,0,sini);
    }
    if(!kauko){
      const q=turn(shift(f,0,5.42,.04),0,0,PI/4);
      s.box(q,0,0,0,.80,.80,.07,sini);
      levy(q,0,0,.052,.58,.58,lasi);
    }
  }
  ovi(etu,0,0x466779);
  levy(etu,0,2.76,.04,1.22,.24,sini);
  for(const f of [vasen,oikea])for(const x of [-d*.52,d*.52])ikkuna(f,x,1.79,1.25,1.62,0,sini);
  if(vanha)s.box(turn(shift(etu,-1.46,3.45,.13),0,0,-.22),0,0,0,1.62,.14,.06,wall.wood);
  verso(etu,1.53,-1.15,5.32,.79);
  verso(etu,-3.10,.61,2.94,.46);
  verso(vasen,1.84,-2.65,3.04,.86);
  verso(taka,-2.42,1.09,4.59,.71);
});

// Kaksi majoitushuonetta samassa umpinaisessa rungossa.
leirinta('pariaitta',({s,w,h,vanha,kauko,etu,oikea,taka,vasen,lista,maali,levy,seinat,ikkuna,ovi,profiili,verso})=>{
  const sininen=maali(0x386179),listaovi=0xdfa344;
  seinat(2.62,sininen,true);
  profiili(2.62,[[-w-.28,2.79],[-2.15,h],[0,2.95],[2.15,h],[w+.28,2.79]],sininen,maali(wall.tar));
  for(const e of [-1,1]){
    ovi(etu,e*1.08,listaovi);
    ikkuna(etu,e*2.94,1.64,1.31,1.08,e<0?1:2);
    ikkuna(taka,e*2.1,1.6,1.42,1.07);
    if(!kauko)for(let i=0;i<3;i++)levy(etu,e*2.15,3.13+i*.13,.03,.79-.14*i,.067,lista);
  }
  levy(etu,0,1.58,.05,.19,2.58,lista);
  for(const f of [oikea,vasen])ikkuna(f,-.43,1.68,1.08,.94);
  if(vanha)s.box(turn(shift(etu,1.15,1.36,.11),0,0,.58),0,0,0,1.7,.22,.06,wall.board);
  verso(etu,-.14,-1.87,3.49,.65);
  verso(etu,3.48,-.71,2.57,.49);
  verso(vasen,.24,.68,2.42,.59);
  verso(taka,-3.64,1.23,2.95,.5);
});

// Pesutuvan nauhaikkunat ja korotetut poistohormit.
leirinta('pesutupa',({s,w,d,h,vanha,kauko,etu,oikea,taka,vasen,lista,maali,levy,seinat,ikkuna,ovi,verso,sammal})=>{
  const tiili=maali(0xac503c,.29),sauma=maali(0xe1ae8b),kupari=maali(0x54887f);
  seinat(3.17,tiili);
  s.box(at0,0,3.28,0,2*w+.58,.32,2*d+.58,maali(wall.tar));
  s.box(at0,0,3.08,0,2*w+.48,.17,2*d+.48,lista);
  for(const x of [-2.62,2.62]){
    const y=kauko?h:h-.09;
    s.box(at0,x,(y+3.36)/2,-.38,1.22,y-3.36,1.16,maali(wall.metal));
    if(!kauko){
      s.box(at0,x,h-.06,-.38,1.32,.12,1.26,maali(wall.tar));
      levy(etu,x,h-.35,-d+.21,.91,.33,maali(wall.tar));
    }
  }
  for(const f of [etu,oikea,taka,vasen]){
    const r=f===etu||f===taka?w:d;
    if(!kauko)for(let i=0;i<11;i++){
      const y=.46+i*.24;
      levy(f,0,y,.01,2*r,.026,sauma);
      for(let x=-r+.29+(i%2)*.38;x<r-.12;x+=.76)levy(f,x,y+.12,.015,.024,.21,sauma);
    }
    if(r===d)ikkuna(f,0,2.34,3.42,.64,0,lista);
  }
  for(const e of [-1,1]){
    ovi(etu,e*1.01,kupari,false);
    ikkuna(etu,e*3.11,2.31,2.19,.63,e>0?2:0);
    ikkuna(taka,e*2.14,2.31,3.40,.63);
    levy(etu,e*1.01,2.00,.094,.44,.22,lista);
    levy(etu,e*1.01,.71,.093,.68,.35,maali(wall.tar));
  }
  sammal(2.55,3.44,d+.30,1.97,0);
  sammal(-3.78,3.44,d+.30,.64,0);
  verso(etu,3.76,-1.36,3.14,.70);
  verso(etu,-.23,-1.87,2.34,.53);
  verso(taka,-3.75,2.14,2.95,.61);
  verso(vasen,1.87,-2.24,2.98,.80);
});

// Vaalea rapattu vastaanotto. Matala aumakatto ja lasitettu kulma.
leirinta('vastaanotto',({s,w,d,h,vanha,kauko,etu,oikea,taka,vasen,maali,levy,seinat,ikkuna,ovi,verso,sammal})=>{
  const rappaus=maali(0xf0d9ab,.32),karmi=maali(0x2c625e),kate=maali(0x9f4936);
  seinat(3.24,rappaus);
  const x=w+.39,z=d+.39;
  s.box(at0,0,3.24,0,2*x,.30,2*z,karmi);
  for(const e of [-1,1]){
    s.quad([-x,3.39,e*z],[x,3.39,e*z],[1.54,h,0],[-1.54,h,0],kate,unit([0,z,e*(h-3.39)]));
    s.tri([e*x,3.39,-z],[e*x,3.39,z],[e*1.54,h,0],kate,unit([e*(h-3.39),x-1.54,0]));
  }
  for(const f of [etu,taka,vasen,oikea]){
    const r=f===etu||f===taka?w:d;
    levy(f,0,.58,.023,2*r,.54,karmi);
  }
  for(const [f,u,b] of [[etu,-1.52,4.52],[vasen,1.18,2.72]]){
    ikkuna(f,u,1.88,b,1.63,0,karmi);
    if(!kauko)for(const e of [-1,1])s.box(f,u+b*.25*e,1.88,.11,.086,1.66,.044,karmi);
    s.box(f,u,.98,.067,b+.39,.14,.18,maali(wall.board));
  }
  ovi(etu,1.87,0x8a4035);
  ikkuna(oikea,.4,1.88,1.35,1.50,2,karmi);
  for(const u of [-2.33,1.93])ikkuna(taka,u,1.91,1.55,1.18,0,karmi);
  if(!kauko){
    // Kellotaulu ilman tekstiä. Tuhkatuulessa toinen viisari puuttuu.
    const f=shift(etu,3.07,2.14,.055);
    s.tube(f.o,pt(f,0,0,.068),.41,karmi,.41,12);
    for(let i=0;i<12;i++){
      const p=a=>pt(f,.35*cos(a),.35*sin(a),.075);
      s.tri(pt(f,0,0,.075),p(i*PI/6),p((i+1)*PI/6),maali(wall.white),f.z);
    }
    for(const a of vanha?[2.62]:[.33,-1.47])
      s.box(turn(f,0,0,a),0,.14,.09,.047,.28,.02,wall.dark);
  }
  if(vanha)for(const u of [-2.9,-.7])s.box(turn(shift(etu,u,1.85,.12),0,0,u< -1?.52:-.18),0,0,0,.28,2.12,.07,wall.wood);
  sammal(-1.75,3.39,z+.01,1.56,(h-3.39)/z);
  verso(etu,-3.34,1.68,3.24,.79);
  verso(etu,3.56,-.61,1.84,.56);
  verso(vasen,1.68,-1.93,2.91,.70);
  verso(taka,-2.47,1.63,3.08,.69);
});

// Paikallaan tuettu kausivaunu. Viistetyt yläkulmat, raita ja pyöränkaaret.
leirinta('kausivaunu',({s,w,d,h,vanha,kauko,etu,oikea,taka,vasen,maali,levy,ikkuna,verso})=>{
  const kuori=maali(wall.white,.29),raita=maali(0xd26c36),teräs=maali(wall.metal);
  s.box(at0,0,.44,0,2*w-.23,.33,2*d-.09,maali(wall.tar));
  for(const x of [-w+.38,w-.38]){
    if(kauko)levy(etu,x,.18,.96-d,.28,.36,maali(wall.stone2));
    else s.box(at0,x,.18,0,.28,.36,1.92,maali(wall.stone2));
  }
  s.box(at0,0,1.38,0,2*w,1.78,2*d,kuori);
  const katto=2.69;
  s.box(at0,0,2.47,0,2*w-.89,.44,2*d,kuori);
  for(const e of [-1,1]){
    const a=e*w,b=e*(w-.44);
    for(const z of [-d,d])s.tri([a,2.27,z],[b,2.27,z],[b,katto,z],kuori,[0,0,sign(z)]);
    s.quad([a,2.27,-d],[a,2.27,d],[b,katto,d],[b,katto,-d],teräs,unit([e,1,0]));
  }
  s.box(at0,0,katto-.04,0,2*w-.85,.09,2*d+.14,teräs);
  for(const f of [etu,taka,vasen,oikea]){
    const r=f===etu||f===taka?w:d;
    levy(f,0,1.04,.019,2*r,.32,raita);
    levy(f,0,.76,.022,2*r,.085,raita);
  }
  for(const e of [-1,1]){
    const z=e*(d-.02);
    s.tube([-.28,.39,z-.145],[-.28,.39,z+.145],.39,wall.dark,.39,16);
    const osat=kauko?[[.39,wall.dark,.145]]:[[.39,wall.dark,.145],[.245,teräs,.151],[.11,wall.tar,.16]];
    for(const [r,c,t] of osat){
      const p=a=>[-.28+r*cos(a),.39+r*sin(a),z+e*t];
      for(let i=0;i<16;i++)s.tri([-.28,.39,z+e*t],p(i*PI/8),p((i+1)*PI/8),c,[0,0,e]);
    }
    // Kattoluukku säilyy kaukomallissakin.
    const v=e*.47,u=e>0?.54:-1;
    s.quad([u,h,-.47],[u,h,.47],[u,katto,.47],[u,katto,-.47],teräs,[e,0,0]);
    s.quad([-1,h,v],[.54,h,v],[.54,katto,v],[-1,katto,v],teräs,[0,0,e]);
  }
  s.quad([-1,h,-.47],[-1,h,.47],[.54,h,.47],[.54,h,-.47],teräs,Y);
  for(const f of [vasen,oikea])ikkuna(f,0,1.73,1.73,.71,0,wall.tar);
  for(const x of [-1.67,.43])ikkuna(etu,x,1.74,x<0?1.75:1.21,.74,x<0?2:0,wall.tar);
  ikkuna(taka,1.47,1.78,1.49,.72,0,wall.tar);
  levy(etu,1.99,1.46,.046,1.02,1.98,wall.tar);
  levy(etu,1.99,1.46,.054,.89,1.85,kuori);
  levy(etu,1.99,1.82,.065,.56,.54,vanha?wall.dark:wall.glass);
  if(!kauko)s.box(etu,1.69,1.34,.084,.12,.08,.046,wall.dark);
  verso(etu,-2.44,1.44,2.32,.50,.12);
  verso(vasen,.73,-.55,1.81,.37,.10);
  verso(taka,1.62,-1.32,2.22,.60,.09);
});
