  /* ---- Rakentamisen työkalut: värit, seinät, ikkunat ja harjakatto. Itse talot ovat tiedostossa maisema/talot.js. ---- */
  const wall={base:0xffffff,shade:0xe2e2e2,white:0xf2ead8,stone:0x8a8390,stone2:0x716a7c,roof:0x54465a,roof2:0x6b5563,glass:0x3c4c6c,lit:0xffca62,dark:0x3a323c,wood:0x9a6a48,board:0xb08a5e,red:0xb23c30,metal:0x9aa3ae,tar:0x4c4656};
  const at0=basis([0,0,0]);
  const face=(k,w,d)=>k===0?basis([0,0,d]):k===1?basis([w,0,0],[0,0,-1],Y,X):k===2?basis([0,0,-d],[-1,0,0],Y,[0,0,-1]):basis([-w,0,0],Z,Y,[-1,0,0]);
  function windowOn(s,b,x,y,w,h,state=0,trim=wall.white){
    s.box(b,x,y,.02,w+.24,h+.24,.12,trim);
    s.quad(pt(b,x-w/2,y-h/2,.09),pt(b,x+w/2,y-h/2,.09),pt(b,x+w/2,y+h/2,.09),pt(b,x-w/2,y+h/2,.09),state===1?wall.lit:wall.glass,b.z);
    if(state===2){for(const [e,r] of [[-.25,.12],[.08,-.10],[.32,.06]]){const q=turn(shift(b,x,y+h*e,.13),0,0,r);s.box(q,0,0,0,w+.3,.2,.05,wall.board)}}
    else{s.box(b,x,y,.11,.055,h,.03,trim);if(h>1.2)s.box(b,x,y+h*.12,.11,w,.055,.03,trim)}
  }
  // Harjakatto, harja x-suuntaan. Räystäät ylittävät seinän.
  function gable(s,w,d,y,top,color,over=.55,thick=.20){
    const r=(top-y)/d,o=over;
    for(const e of [-1,1]){
      const a=[-w-o,y-r*o,e*(d+o)],b=[w+o,y-r*o,e*(d+o)],c=[w+o,top,0],f=[-w-o,top,0],up=[0,thick,0],n=unit([0,1,e*r]);
      s.quad(add(a,up),add(b,up),add(c,up),add(f,up),color,n);s.quad(a,b,add(b,up),add(a,up),tint(color,0,.25),[0,0,e]);s.quad(a,b,c,f,wall.dark,mul(n,-1));
      for(let i=1;i<5;i++){const t=i/5,p=mix(a,f,t),q=mix(b,c,t);s.box(basis(mul(add(p,q),.5),X,n,unit(cross(X,n))),0,thick+.02,0,2*(w+o),.05,.10,tint(color,0,.18))}
      for(const x of [-w-o,w+o])s.quad([x,y-r*o,e*(d+o)],[x,y-r*o+thick,e*(d+o)],[x,top+thick,0],[x,top,0],wall.white,[sign(x),0,0]);
    }
    for(const x of [-w,w])s.tri([x,y,-d],[x,y,d],[x,top,0],wall.base,[sign(x),0,0]);
  }
  // Kaukaa sama talo ilman karmeja, listoja ja muuta ohutta.
  const plainSheet=()=>{const s=sheet(),box=s.box;s.box=(b,x,y,z,w,h,d,...r)=>{const q=[w,h,d].sort((a,b)=>b-a);if(q[1]>1&&q[2]>.25)box.call(s,b,x,y,z,w,h,d,...r)};return s};
