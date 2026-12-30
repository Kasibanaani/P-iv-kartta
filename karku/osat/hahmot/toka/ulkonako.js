  // Haalistunut kuoritakki vain tulevaisuuden toisen hahmon kokeilussa.
  Ulkonako.toka=base=>{
    const q=new URLSearchParams(location.search);
    if(q.get('aika')!=='tuleva'||q.get('hahmo')!=='toka')return Ulkonako.eka(base);
    const parts={},cloth={...base,hair:0x2d2330,jeans:0x364059,knee:0x414a60,cuff:0x2d3449,shoe:0x273446,sole:0xd9cfb8};
    const green=0x147457,shadow=0x114836,edge=0x112d31,zip=0x172031,pull=0xf28a35;
    const faded=0x45916e,mud=0x574b3e;
    // Kulumat on sidottu kankaaseen. Hartiat vaalenevat ja helma likaantuu epätasaisesti.
    function fabric(x,y,z){
      const ridge=.017*sin(x*63+z*28)+.009*sin(x*111-z*87);
      const sun=y+ridge+abs(x)*.32+(z<0?.02:0)-.326;
      const dirt=-.022+ridge-.22*x-y;
      if(dirt>0)return dirt>.018?mud:tint(green,mud,.6);
      if(sun>0)return sun>.028?faded:tint(green,faded,.6);
      return y<-.011?shadow:green;
    }
    // Kuoren leikkaukset alhaalta ylös [korkeus, puolileveys, puolipaksuus, siirto eteen].
    // Kaksi osaa limittäin vyötärön kiertoa varten. Etupuoli on +z, kulma 0.
    function shell(rows,upper){
      const s=sheet(),steps=36;
      const point=(j,a)=>{
        const [y,rx,rz,z]=rows[j],t=y+(upper?.13:0);
        const fold=.0035*sin(t*63+a*3)+.002*sin(t*81-a*6);
        return [(rx+fold)*sin(a),y,z+(rz+fold)*cos(a)];
      };
      for(let j=0;j<rows.length;j++)for(let i=0;i<steps;i++){
        const a=i*TAU/steps,p=point(j,a),[x,y,z]=p,t=y+(upper?.13:0);
        const normal=unit(cross(sub(point(j,a+.03),point(j,a-.03)),sub(point(min(j+1,rows.length-1),a),point(max(0,j-1),a))));
        let col=fabric(x,t,z);
        if(upper&&y>.212)col=y>.258?edge:shadow;
        if(!upper&&j===0)col=edge;
        const k=s.v(p,normal,col);
        if(j){const next=i===steps-1?k-steps+1:k+1;s.i.push(k-steps,next-steps,k,k,next-steps,next)}
      }
      // Vetoketju, oranssi vedin ja taskujen viistot suut ovat vain etukappaleella.
      const seam=(a,b,r,c)=>s.tube(a,b,r,c,r,5);
      const front=(j,a=0)=>add(point(j,a),[0,0,.002]);
      for(let j=1;j<rows.length;j++)seam(front(j-1),front(j),.006,zip);
      if(upper){
        const top=front(rows.length-2),tip=add(top,[.002,-.044,.018]);
        for(const side of [-1,1]){
          const loop=add(top,[side*.008,-.034,.016]);seam(top,loop,.0038,pull);seam(loop,tip,.0038,pull);
        }
      }else for(const side of [-1,1]){
        const pocket=j=>front(j,side*(.91-.081*j));
        for(let j=3;j<=6;j++)seam(pocket(j-1),pocket(j),.006,edge);
        seam(pocket(6),pocket(5),.004,0x657472);
      }
      return cast(s);
    }
    parts.coat=shell([[-.046,.151,.117,-.005],[-.038,.161,.127,-.004],[-.018,.158,.125,-.003],
      [.004,.155,.120,-.002],[.028,.149,.113,0],[.052,.143,.111,0],[.077,.137,.107,0],
      [.102,.131,.105,0],[.132,.128,.103,0],[.152,.113,.09,0]],false);
    parts.chest=shell([[-.053,.109,.084,0],[-.023,.128,.099,0],[.003,.131,.105,0],[.027,.134,.106,0],
      [.053,.138,.109,.002],[.078,.143,.114,.004],[.104,.151,.117,.005],[.128,.158,.112,.005],
      [.153,.169,.103,.002],[.178,.176,.092,0],[.198,.160,.085,0],[.219,.100,.078,.003],
      [.23,.084,.080,.004],[.264,.081,.078,.004],[.268,.065,.060,.005]],true);
    // Huppu käyttää selässä rintakehän mukana kääntyvää osaa.
    parts.pack=cast(sculpt([el(0,.177,-.108,.109,.072,.054,shadow),
      cap(-.08,.219,-.097,.08,.219,-.097,.044,.044,green,.03),
      cut(el(0,.255,-.115,.086,.04,.055,edge),edge)],G));
    // Hartioiden ja hihansuiden haalistumat jatkuvat hihoihin.
    const sleeve=(x,y,z)=>{
      const h=y+.15*x+.011*sin(65*z+35*x);
      if(h<.034)return faded;
      return h>.183?shadow:green;
    };
    parts.arm=cast(sculpt([folds(cap(0,-.005,0,0,.2,.004,.064,.052,sleeve),.005)],G));
    parts.fore=cast(sculpt([folds(cap(0,0,0,0,.168,0,.054,.043,(x,y,z)=>{
      const h=y+.012*sin(86*x-45*z);
      if(h>.154)return mud;
      if(abs(x)>.036&&h<.035)return faded;
      return green;
    }),.005),cap(0,.172,0,0,.196,0,.044,.041,edge)],G));

    // Tumma tukka ja korkea poninhäntä seuraavat samaa päätä kuin ennen.
    const hair=cloth.hair,light=0x5d4140;
    parts.hat=cast(sculpt([el(0,.145,-.025,.092,.075,.093,hair),
      el(0,.105,-.069,.082,.09,.062,hair,.025),
      both(cap(.018,.174,.047,.074,.142,.030,.023,.021,hair,.014)),
      both(cap(.072,.144,.038,.078,.082,.044,.014,.006,hair,.011)),
      cap(.004,.162,-.079,-.014,.193,-.147,.039,.059,hair,.015),
      cap(-.014,.194,-.148,-.049,.101,-.205,.057,.061,hair,.024),
      cap(-.049,.102,-.207,-.083,.004,-.213,.05,.034,hair,.016),
      cap(-.065,.105,-.2,-.127,.053,-.194,.036,.023,light,.012),
      cap(-.127,.053,-.194,-.118,-.003,-.179,.023,.008,light,.006),
      cap(-.083,.004,-.213,-.131,-.036,-.254,.034,.007,hair,.018),
      cap(-.007,.17,-.191,-.012,.045,-.229,.027,.035,light,.012),
      cap(-.011,.047,-.229,.011,-.008,-.251,.035,.008,hair,.01)],.014,
      (c,x,y,z,n)=>n[1]>.55&&sin(121*x+56*z+42*y)>.24?light:c));

    // Sama kasvomalli, kädet, jalkojen mittasuhteet ja maila kuin pelin pohjassa.
    parts.hips=cast(sculpt([folds(el(0,-.016,-.007,.128,.094,.1,cloth.jeans),.003),both(cap(.05,-.02,0,.085,-.075,.01,.084,.076,cloth.jeans,.03))],G));
    parts.thigh=cast(sculpt([folds(cap(0,-.01,0,0,.30,.004,.082,.064,cloth.jeans),.005),el(0,.30,.026,.053,.056,.048,cloth.knee,.03)],G));
    parts.shin=cast(sculpt([folds(cap(0,0,.002,0,.205,-.004,.065,.058,(x,y)=>y<.05?cloth.knee:cloth.jeans),.005),ring(0,.222,-.004,.050,.015,.026,cloth.cuff,.012)],G));
    // Kuluminen muuttaa vain värejä. Pohjan reunaan tarttuu maata ja
    // kärjen ja kannan kangas vaalenee kohdista, joihin osuu hankausta.
    function wornShoe(c,x,y,z,n){
      const grit=.007*sin(147*x+94*z)+.005*sin(121*z-56*y);
      const rim=y+grit,tip=z+.24*x+grit,heel=z-.28*x-grit;
      if(y<-.071){
        if(n[1]<-.8)return 0x584d45;
        return rim<-.084||heel<-.036||tip>.12?0x876d52:0xbfa780;
      }
      if(tip>.091&&rim<-.008){
        if(tip>.118||rim<-.049)return 0xa78d6b;
        return 0x7b8077;
      }
      if(heel<-.031&&rim<-.008)return rim<-.048?0x86694e:0x918d7c;
      if(rim<-.052)return 0x665341;
      if(abs(x)>.032&&abs(y+.023+.30*z+grit)<.009)return 0x7a807d;
      return c===cloth.sole?0xbfae8f:c;
    }
    parts.boot=cast(sculpt([cap(0,.03,-.012,0,-.02,-.008,.046,.050,cloth.shoe),cap(0,-.034,-.012,0,-.044,.085,.043,.038,cloth.shoe,.04),
      el(0,-.045,.112,.036,.024,.030,cloth.sole,.01),box(0,-.082,.036,.046,.014,.108,.012,cloth.sole,.004),
      ...[0,1,2].map(i=>cap(-.022,.004-.014*i,.030+.022*i,.022,.004-.014*i,.030+.022*i,.0065,.0065,cloth.sole)),cap(0,.045,-.01,0,.065,-.01,.036,.036,cloth.sole)],.0155,wornShoe));
    {const s=sculpt([box(0,.045,.004,.036,.040,.030,.024,cloth.skin),cap(.038,.03,.012,.022,.055,.036,.014,.013,cloth.skin,.01),
      ...[-.024,-.008,.008,.024].map(x=>cap(x,.075,.012,x,.05,.034,.0105,.0105,cloth.cheek,.006)),cap(0,-.012,0,0,.008,0,.034,.033,cloth.skin,.01)],.0130);parts.fist=[mine(s),mine(reflect_(s))]}
    {const s=sculpt([box(0,.04,0,.035,.037,.017,.016,cloth.skin),cap(.034,.026,.004,.062,.058,.012,.0125,.0105,cloth.skin,.012),
      ...[[-.027,.108],[-.009,.122],[.009,.12],[.026,.106]].map(([x,y])=>cap(x,.07,0,x*1.32,y,.004,.0115,.009,cloth.skin,.006)),cap(0,-.012,0,0,.008,0,.034,.033,cloth.skin,.01)],.0130);parts.palm=[mine(s),mine(reflect_(s))]}
    parts.neck=cast(sculpt([cap(0,-.06,0,0,.09,.008,.048,.045,cloth.skin)],.018));
    parts.head=cast(sculpt([
      el(0,.106,-.012,.082,.092,.090,(x,y,z)=>z>.036&&abs(x)>.030&&abs(x)<.066&&y>.044&&y<.076?cloth.cheek:cloth.skin),
      el(0,.050,.016,.062,.048,.060,(x,y,z)=>z>.045&&abs(x)<.028&&abs(y-.034-x*x*12)<.0040?cloth.lip:y<.036&&z>.01?0xd9a07c:cloth.skin,.035),
      el(0,.020,.050,.026,.018,.020,0xd9a07c,.022),el(0,.072,.084,.0135,.0125,.0145,cloth.cheek,.010),
      both(el(.031,.099,.064,.0195,.0165,.0145,eyeWhite)),both(el(.0305,.0985,.0725,.0120,.0136,.0085,cloth.eye)),both(el(.0345,.1040,.0797,.0034,.0036,.003,eyeWhite)),
      both(cap(.015,.1215,.0760,.047,.1265,.062,.0066,.0050,cloth.hair,.003)),
      el(0,.070,-.064,.074,.052,.046,cloth.hair,.012),cap(-.03,.05,-.095,-.038,.012,-.108,.020,.007,cloth.hair,.01),cap(.02,.05,-.097,.03,.006,-.106,.020,.007,cloth.hair,.01),
      ...[[-.044,.055],[.020,.073],[.048,.052]].map(([x,z],i)=>cap(x*.9,.146,z*.98,x+.008,.122-.006*(i&1),z+.008,.0125,.004,cloth.hair,.006)),
      both(el(.072,.090,.004,.014,.044,.030,cloth.hair,.008)),both(el(.083,.080,-.006,.011,.020,.014,cloth.skin,.004))],.0090));
    // Yhden käden miekka. Origo on kämmenessä, kärki ylöspäin, leikkaava puoli +z. Terä kaartuu selkää kohti.
    const teras=(x,y,z)=>z+.075*(y*y)>.0065?0xf2f6f8:abs(x)>.0028?0xb9c4cc:0x8d98a3,punos=(x,y,z)=>(abs((y*30+(abs(x)>abs(z)?.5:0))%1)<.36?0xd9cfb6:0x2c3a35);
    {const M=9,pala=i=>{const t=i/M,y=.068+.632*t;return [0,y,-.075*y*y]},osa=[];
      for(let i=0;i<M;i++){const a=pala(i),b=pala(i+1),w=i===M-1?.004:.0125;osa.push(bump(cap(...a,...b,.0125,w,teras,.004),(x,y,z)=>-abs(x)*1.15,.002))}
      parts.miekka=cast(sculpt([...osa,cap(0,-.085,-.001,0,.050,-.001,.0145,.0140,punos),el(0,-.092,-.001,.0165,.010,.0175,0xb08a4a),el(0,.057,-.001,.034,.0060,.038,(x,y,z)=>hypot(x,z)<.024?0x4a4038:0xb08a4a),box(0,.067,-.001,.0085,.008,.0150,.003,0xc9a55e)],.0082));
      const huotra=[];for(let i=0;i<M;i++){const a=pala(i),b=pala(i+1);huotra.push(cap(a[0],a[1]+.012,a[2],b[0],b[1]+.012,b[2],.0205,.0195,(x,y)=>y<.115?0xb08a4a:abs(y-.23)<.016||abs(y-.27)<.010?0x7d5b3c:0x26332f,.004))}
      parts.tuppi=cast(sculpt(huotra,.0125))}
    return parts;
  };
