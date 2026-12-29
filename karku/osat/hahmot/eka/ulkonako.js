  // Ensimmäisen hahmon vaatteet, pää, reppu ja maila. Värit tulevat kortista, mitat ovat kortin luiden mukaiset.
  // Osat: hips coat chest arm fore thigh shin boot neck head hat pack bat sekä fist ja palm (oikea ja vasen).
  Ulkonako.eka=cloth=>{
  const parts={};
  parts.hips=cast(sculpt([folds(el(0,-.01,-.012,.128,.10,.108,cloth.jeans),.003),both(cap(.05,-.02,0,.085,-.075,.01,.084,.076,cloth.jeans,.03)),
    ring(0,.055,-.004,.118,.016,.018,cloth.grip,.01,.9)],G));
  parts.coat=cast(sculpt([folds(el(0,.055,-.004,.150,.125,.122,(x,y)=>y<-.030?cloth.dark:cloth.hood),.005),
    both(el(.075,.035,.085,.06,.045,.04,cloth.seam,.02)),cut(el(0,-.135,0,.13,.07,.10,cloth.dark),cloth.dark)],G));
  parts.chest=cast(sculpt([folds(el(0,.085,0,.160,.155,.118,cloth.hood),.005),both(el(.108,.165,-.004,.075,.062,.08,cloth.hood,.05)),
    both(el(.055,.12,-.075,.075,.085,.045,cloth.hood,.04)),
    cap(-.066,.225,-.095,.066,.225,-.095,.054,.054,cloth.seam,.04),el(0,.18,-.13,.095,.085,.055,cloth.hood,.035),
    cut(el(0,.262,-.055,.062,.035,.052,cloth.dark),cloth.dark),ring(0,.232,.006,.070,.024,.030,cloth.seam,.02,.95),
    both(cap(.028,.205,.100,.034,.085,.118,.0075,.0075,0xfdf8ee))],G));
  parts.arm=cast(sculpt([folds(cap(0,-.005,0,0,.2,.004,.064,.052,cloth.hood),.005)],G));
  parts.fore=cast(sculpt([folds(cap(0,0,0,0,.165,0,.054,.043,cloth.hood),.004),cap(0,.172,0,0,.196,0,.042,.040,cloth.dark)],G));
  parts.thigh=cast(sculpt([folds(cap(0,-.01,0,0,.30,.004,.082,.064,cloth.jeans),.005),el(0,.30,.026,.053,.056,.048,cloth.knee,.03)],G));
  parts.shin=cast(sculpt([folds(cap(0,0,.002,0,.205,-.004,.065,.058,(x,y)=>y<.05?cloth.knee:cloth.jeans),.005),ring(0,.222,-.004,.050,.015,.026,cloth.cuff,.012)],G));
  parts.boot=cast(sculpt([cap(0,.03,-.012,0,-.02,-.008,.046,.050,cloth.shoe),cap(0,-.034,-.012,0,-.044,.085,.043,.038,cloth.shoe,.04),
    el(0,-.045,.112,.036,.024,.030,cloth.sole,.01),box(0,-.082,.036,.046,.014,.108,.012,cloth.sole,.004),
    ...[0,1,2].map(i=>cap(-.022,.004-.014*i,.030+.022*i,.022,.004-.014*i,.030+.022*i,.0065,.0065,cloth.sole)),cap(0,.045,-.01,0,.065,-.01,.036,.036,cloth.sole)],.0155));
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
  parts.hat=cast(sculpt([rib(el(0,.150,-.016,.088,.092,.100,cloth.hat),24),el(.004,.226,-.050,.044,.040,.050,cloth.hat,.055),
    rib(ring(0,.146,-.012,.083,.0170,.031,cloth.brim,.006,1.13),24),el(.006,.262,-.066,.034,.032,.034,0xf0d9b0,.004),
    cut(el(0,.066,.012,.082,.072,.115,cloth.hat)),cut(box(0,.0,-.02,.2,.1,.2,.01,cloth.hat))],.0120));
  // Reppu ja hihnat. Maila on kyydissä repussa ja jalan kädessä.
  parts.pack=cast(sculpt([box(0,.075,-.175,.105,.145,.062,.05,cloth.pack),box(0,.02,-.238,.072,.065,.026,.022,0x64796f,.012),cap(-.05,.215,-.175,.05,.215,-.175,.020,.020,cloth.strap,.01),
    both(cap(.075,.205,-.10,.085,.215,.045,.017,.015,cloth.strap)),both(cap(.085,.215,.045,.098,.03,.100,.015,.014,cloth.strap)),both(cap(.095,.14,-.16,.108,.0,-.13,.016,.014,cloth.strap))],.0195));
  parts.bat=cast(sculpt([cap(0,-.03,0,0,.24,0,.0175,.0175,(x,y)=>abs(y*26%1)<.2?0x57484c:cloth.grip),el(0,-.045,0,.028,.016,.028,cloth.grip),
    cap(0,.24,0,0,.46,0,.018,.033,cloth.wood,.02),cap(0,.46,0,0,.80,0,.034,.043,(x,y)=>abs(y-.60)<.018?cloth.shoe:cloth.wood,.02)],.0165));
  return parts;
  };
