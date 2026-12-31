'use strict';
(()=>{
  /* ---- Valinnat ja tallennus: rata, kulkuneuvo, säädöt, ääni ja parhaat ajat ---- */
  const storeKey='ajopeli:v1';
  const radat={kanjoni:'Kanjoni',tunturi:'Tunturi',laakso:'Laakso'},koneet={pyora:'Moottoripyörä',karting:'Karting-auto',skuutti:'Sähköskuutti'};
  const store={aani:true,rata:'kanjoni',kone:'pyora',paras:{}};let luettu={};
  try{
    const s=luettu=JSON.parse(localStorage.getItem(storeKey))||{};
    if(typeof s.aani==='boolean')store.aani=s.aani;if(Object.hasOwn(radat,s.rata))store.rata=s.rata;if(Object.hasOwn(koneet,s.kone))store.kone=s.kone;
    // Ensimmäisessä versiossa oli yksi rata ja yksi pyörä, ja paras aika oli pelkkä luku.
    if(s.paras>0)store.paras['laakso/pyora']=Number(s.paras);
    else for(const r in radat)for(const k in koneet){const v=s.paras?.[r+'/'+k];if(v>0)store.paras[r+'/'+k]=Number(v)}
  }catch{luettu={}}
  lataaRata(store.rata);
  const {min,max,abs,round,sign,hypot,atan2,PI,exp}=Math,{clamp,sat,lerp,smooth,wrap}=Maa;
  const $=id=>document.getElementById(id),canvas=$('scene');
  const text=(id,v)=>{const a=typeof id==='string'?$(id):id;v=String(v);if(a.textContent!==v)a.textContent=v};
  const show=(id,on)=>{const a=typeof id==='string'?$(id):id;if(a.hidden===!!on)a.hidden=!on};
  const decimal=(n,k=1)=>n.toFixed(k).replace('.',',');
  // Kisa-aika suomalaisittain: 1.52,3
  const clockText=(t,k=1)=>{const e=10**k,n=Math.floor(max(0,t)*e+1e-6),m=Math.floor(n/e/60),s=(n/e-m*60).toFixed(k);return m+'.'+s.padStart(k+3,'0').replace('.',',')};

  /* ---- Säädöt ---- */
  const groups=[['Sladi',{kulma:'Sladin kulma',herkkyys:'Sladin herkkyys',kaanto:'Kääntöapu',suora:'Suoristuminen',palautus:'Vauhdin palautus'}],
    ['Ajaminen',{steer:'Ohjausherkkyys',camera:'Kameran herkkyys',follow:'Suunnan seuranta',distance:'Kameran etäisyys'}],
    ['Lentäminen',{flySteer:'Ohjausherkkyys',flyFollow:'Kameran nopeus',flyTilt:'Kameran kallistus'}]];
  const defaults={kulma:3,herkkyys:3,kaanto:3,suora:3,palautus:3,steer:3,camera:3,follow:4,distance:3,flySteer:3,flyFollow:3,flyTilt:3};
  const prefs={...defaults};
  for(const k in defaults){const v=luettu.saadot?.[k];if(Number.isInteger(v)&&v>=1&&v<=5)prefs[k]=v}
  const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify({v:1,saadot:prefs,...store}))}catch{}};

  const sound=pelinaanet();sound.set(store.aani,false);
  let k=null,g=null,view=null,mode='home',back='home',byTouch=matchMedia('(pointer:coarse)').matches;
  const controls={steer:0,set:undefined,brake:0,pull:0,x:0,y:0,look:0,slide:0},contacts=new Map(),keys=new Set();
  let stamp=0,rem=0,dirty=true,painted=0,quality=1,settled=false,firstFps=60,frames=0,elapsed=0,layoutDirty=false,hudAt=0,dial=null,clock=0,maalissa=0,kierrosAika=null,siemen=(Date.now()%9973)+1;

  function clear(){contacts.clear();taps.clear();keys.clear();Object.assign(controls,{steer:0,set:undefined,brake:0,pull:0,x:0,y:0,look:0,slide:0});dial=null;show('gas',false)}
  function display(name){
    clear();mode=name;stamp=0;dirty=true;
    show('home',name==='home');show('hud',name==='play');show('modal',name!=='home'&&name!=='play');
    if(name==='play'){if(document.activeElement instanceof HTMLElement)document.activeElement.blur()}
  }

  /* ---- Alku ja loppu ---- */
  // Sladin säädöt koskevat vain pelaajaa. Botit ajavat oletuksilla.
  const tuntuma=()=>{if(g)g.tuntuma=Ajo.tuntuma(prefs)};
  function uusi(laji){Ajo.reset();k=Kisa.luo({laji,ajoneuvo:store.kone,saadot:prefs,siemen:siemen++});g=k.pelaaja.g;rem=0;maalissa=0;kierrosAika=null;view?.varaa(k.kuskit.map(q=>q.g));view?.reset()}
  function home(){
    uusi('kisa');display('home');paintValinnat();
  }
  /* Rata ja kulkuneuvo valitaan alussa, ja taustalla näkyy se, mikä on valittu. Radan vaihto rakentaa maailman uudestaan:
     valinta näkyy heti, tausta häivytetään ja uusi tulee tilalle, kun se on valmis. */
  const ennatys=()=>store.paras[store.rata+'/'+store.kone]||null;
  function paintValinnat(){
    for(const [id,arvo] of [['rata',store.rata],['kone',store.kone]])for(const b of $(id).children)b.setAttribute('aria-pressed',String(b.dataset.v===arvo));
    const e=ennatys();show('bestInfo',!!e);if(e)text('bestInfo','Paras aika '+clockText(e));canvas.setAttribute('aria-label',radat[store.rata]);
  }
  let odottaa=0;
  function rakenna(){
    if(!odottaa)return;clearTimeout(odottaa);odottaa=0;
    view?.vapauta();view=null;sheetMap=null;lataaRata(store.rata);init(true);home();canvas.classList.remove('vaihtuu');show('lataa',false);
  }
  function valitse(id,v){
    if(store[id]===v)return;store[id]=v;save();paintValinnat();
    // Uusi kulkuneuvo veistetään vasta, kun valinta on jo ruudulla.
    if(id==='kone'){setTimeout(()=>{if(mode==='home'&&!odottaa&&g.ajoneuvo.id!==store.kone){uusi('kisa');dirty=true}},30);return}
    canvas.classList.add('vaihtuu');show('lataa',true);clearTimeout(odottaa);odottaa=setTimeout(rakenna,90);
  }
  function start(laji){
    rakenna();if(!view)return;
    sound.wake();uusi(laji);display('play');show('place',laji==='kisa');show('lap',laji==='kisa'&&!!Maa.rata);$('gas').querySelector('s').style.height=((1-middle()/full())*100).toFixed(1)+'%';show('count',false);hudAt=0;hud();
  }
  function dialog(name,title,html,buttons,wide=false){
    text('heading',title);$('info').innerHTML=html;$('actions').replaceChildren(...buttons.map(([label,fn,lead])=>{const b=document.createElement('button');b.className=lead?'main':'dark';b.textContent=label;b.onclick=fn;return b}));
    document.querySelector('.panel').classList.toggle('wide',wide);for(const id of ['defaults','copy','help'])show(id,false);
    display(name);$('actions').firstChild?.focus({preventScroll:true});document.querySelector('.panel').scrollTop=0;
  }

  /* ---- Säätöjen ikkuna ---- */
  function tuneHtml(){
    return groups.map(([otsikko,o])=>'<div class="tr th"><b>'+otsikko+'</b>'+[1,2,3,4,5].map(n=>'<span>'+n+'</span>').join('')+'</div>'+
      Object.entries(o).map(([a,l])=>'<div class="tr" role="group" aria-label="'+l+(otsikko==='Lentäminen'?', lentäminen':'')+'" data-k="'+a+'"><span>'+l+'</span>'+[1,2,3,4,5].map(n=>'<button type="button" data-n="'+n+'" aria-label="'+n+'" aria-pressed="'+(prefs[a]===n)+'"></button>').join('')+'</div>').join('')).join('')+
      '<button class="flip" id="flipSound" aria-pressed="'+store.aani+'">Ääni<b>'+(store.aani?'Päällä':'Pois')+'</b></button>';
  }
  function paintTune(){for(const r of document.querySelectorAll('#tune .tr[data-k]'))for(const b of r.querySelectorAll('button'))b.setAttribute('aria-pressed',String(prefs[r.dataset.k]===Number(b.dataset.n)))}
  const saadotTekstina=()=>'Ajopelin säädöt\n'+groups.map(([otsikko,o])=>otsikko+': '+Object.entries(o).map(([a,l])=>l+' '+prefs[a]).join(', ')).join('\n');
  // Leike. Jos selain estää sen, sama valitun tekstin kautta.
  async function copy(){
    const b=$('copy'),t=saadotTekstina();let ok=true;
    try{await navigator.clipboard.writeText(t)}catch{
      const a=document.createElement('textarea');a.value=t;a.readOnly=true;a.style.cssText='position:fixed;left:0;top:0;opacity:0;font-size:16px';document.querySelector('.panel').append(a);a.select();a.setSelectionRange(0,t.length);
      try{ok=document.execCommand('copy')}catch{ok=false}a.remove();b.focus({preventScroll:true});
    }
    const s=ok?'Kopioitu':'Ei onnistunut';text(b,s);text('tip',s);clearTimeout(copy.t);copy.t=setTimeout(()=>{text(b,'Kopioi säädöt');text('tip','')},1800);
  }
  function bindTune(){
    $('tune').onclick=e=>{const b=e.target.closest('button[data-n]');if(!b)return;prefs[b.parentElement.dataset.k]=Number(b.dataset.n);muuttui()};
    let ennen=null;const nappi=$('defaults'),muuttui=(sailyta=false)=>{paintTune();save();tuntuma();dirty=true;if(!sailyta){ennen=null;text(nappi,'Palauta oletukset')}};
    $('flipSound').onclick=()=>{toggleSound();$('flipSound').setAttribute('aria-pressed',String(store.aani));text($('flipSound').firstElementChild,store.aani?'Päällä':'Pois')};
    text(nappi,'Palauta oletukset');text('copy','Kopioi säädöt');show('defaults',true);show('copy',true);$('copy').onclick=copy;
    // Sama nappi kumoaa vahinkopainalluksen.
    nappi.onclick=()=>{if(ennen){Object.assign(prefs,ennen);muuttui();return}ennen={...prefs};Object.assign(prefs,defaults);muuttui(true);text(nappi,'Kumoa')};
  }
  function toggleSound(){store.aani=!store.aani;save();sound.set(store.aani);paintSound()}
  function paintSound(){for(const b of document.querySelectorAll('.sound')){b.setAttribute('aria-pressed',String(store.aani));b.querySelector('.off').style.display=store.aani?'none':''}}
  function pause(){
    if(mode!=='play'||k.tila==='maali')return;
    dialog('pause','Tauko','<div class="split"><canvas id="map" aria-label="Reitin kartta"></canvas><div id="tune">'+tuneHtml()+'</div></div>',
      [['Jatka',()=>display('play'),1],['Alusta',()=>start(k.laji)],['Valikko',home]],true);
    bindTune();drawMap($('map'));show('help',true);sound.hush();
  }
  function tuneHome(){back='home';dialog('tune','Säädöt','<div id="tune">'+tuneHtml()+'</div>',[['Takaisin',close,1]],true);bindTune()}
  function guide(){
    back=mode;const list=(t,r)=>'<h3>'+t+'</h3><dl class="moves">'+r.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>';
    const M=g.ajoneuvo,F=full(),H=middle(),keula=M.keula>.3,liidin=M.liidin,ei=l=>l.filter(Boolean);
    dialog('guide','Näin ajetaan',byTouch?
      list(koneet[M.id],[['Vasen peukalo',keula?'Ohjaa. Vedä alas: keula nousee':'Ohjaa'],['Oikea ylös','Nosta nopeutta, enintään '+H],['Uudelleen ylös',H+'–'+F+' km/h'],['Oikea alas','Laske nopeutta'],['Nopeasti alas','Jarru. Pidä: peruutus'],['Oikea irti','Asetettu nopeus pysyy'],['Oikea vastakkain','Kaarteessa: perä irtoaa sladiin'],['Tien kuva','Palauta reitille']])+
      (liidin?list('Riippuliidin, harjoittelu',[['Liitimen kuva','Näkyy, kun vauhtia on 150. Ilmaan, uudelleen kiinni'],['Vasen alas, ylös','Keula nousee, laskee. Pohjassa silmukka'],['Vasen sivulle','Kaarto. Reilusti yli renkaan: kierre'],['Oikea','Nopeus 150–500, sivulle katse'],['Laskeutuminen','Hiljennä 150:een, loivasti ja suorassa']]):''):
      list(koneet[M.id],ei([['W tai ↑','Nosta nopeutta '+H+':een, uudelleen '+F+':een'],['S tai ↓','Jarru ja peruutus'],['A D tai ← →','Ohjaa'],['J, L','Kaarteessa vastakkain: sladi'],keula&&['K, I','Keula ylös, alas'],['T','Palauta reitille'],['Esc','Tauko, säädöt ja kartta']]))+
      (liidin?list('Riippuliidin, harjoittelu',[['R','Auki, kun vauhtia on 150. Uudelleen kiinni'],['K, I','Keula ylös, alas. Shift ja K: silmukka'],['A D','Kaarto. Shift: kierre'],['W, S','Nopeus 150–500'],['J, L','Katso sivulle'],['Laskeutuminen','Hiljennä 150:een, loivasti ja suorassa']]):''),
      [['Takaisin',close,1]]);
  }
  function close(){
    if(mode==='pause')display('play');
    else if(mode==='guide'&&back==='pause'){display('play');pause()}
    else if(mode==='guide'||mode==='tune')display('home');
  }
  /* Tulokset. Kisa jatkuu taustalla, joten muiden ajat täyttyvät riveille sitä mukaa kun he tulevat maaliin. */
  function finish(){
    const q=k.pelaaja,kisa=k.laji==='kisa',vanha=ennatys(),uusi=kisa&&(!vanha||q.aika<vanha);if(uusi){store.paras[store.rata+'/'+store.kone]=round(q.aika*100)/100;save()}
    const rivi='<tr><td></td><td><i></i><span></span></td><td></td></tr>';
    dialog('end',kisa?q.sija+'. sija':'Maalissa','<table class="results"><tbody>'+rivi.repeat(k.kuskit.length)+'</tbody></table>'+(kisa?'<p id="best">'+(uusi?'Uusi paras aika':'Paras aika '+clockText(vanha,2))+'</p>':''),
      [['Uudestaan',()=>start(k.laji),1],['Valikko',home]]);
    paintResults();
  }
  function paintResults(){
    const l=[...k.kuskit].sort((a,b)=>a.sija-b.sija);
    document.querySelectorAll('.results tr').forEach((r,i)=>{const q=l[i],[a,b,c]=r.children;r.classList.toggle('me',q===k.pelaaja);text(a,q.sija);b.firstElementChild.style.background=vari(q);text(b.lastElementChild,q.nimi);
      text(c,q.aika===null?matka(q):q.liitanyt?'Lentäen':clockText(q.aika,2))});
  }
  // Matkaa jäljellä: viimeinen kilometri kymmenen metrin välein.
  const matka=q=>{const C=Maa.reitti.kierros,m=k.laji==='harjoitus'&&C?Kisa.jaljella(q)%C.matka:Kisa.jaljella(q);return m>=995?decimal(m/1000)+' km':Math.ceil(m/10)*10+' m'};
  const vari=q=>'#'+(q.vari??0xebaf49).toString(16).padStart(6,'0');

  /* ---- Kartta ---- */
  let sheetMap=null;
  function paintMap(){
    const {H,crop,woods,wet,NX,NZ}=Maa.maps,c=document.createElement('canvas');c.width=NX;c.height=NZ;const x=c.getContext('2d'),d=x.createImageData(NX,NZ);
    // Alava maa, korkea maa ja metsä radan omissa väreissä.
    const [ala,yla,puut,h0,h1]={laakso:[[226,196,142],[176,140,142],[112,124,84],60,300],kanjoni:[[232,164,112],[190,92,66],[150,130,80],26,64],tunturi:[[246,238,242],[206,214,238],[150,172,186],20,130]}[Maa.id];
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
      const o=j*NX+i,k=((NZ-1-j)*NX+i)*4,s=clamp(.72+(H[o]-H[o-(i?1:0)])*.16+(H[o]-H[o-(j?NX:0)])*-.16,.38,1.05),up=smooth((H[o]-h0)/(h1-h0));
      let q=ala.map((v,n)=>lerp(v,yla[n],up));const m=(a,t)=>{q=q.map((v,n)=>lerp(v,a[n],t))};
      m([232,184,92],crop[o]/255*.8);m(puut,woods[o]/255*.72);if(wet[o]<.2)q=[108,146,164].map(v=>v/s);
      d.data[k]=q[0]*s;d.data[k+1]=q[1]*s;d.data[k+2]=q[2]*s;d.data[k+3]=255;
    }
    x.putImageData(d,0,0);
    const P=(a,b)=>[(a-Maa.maps.X0)/2,NZ-1-(b-Maa.maps.Z0)/2];x.lineJoin=x.lineCap='round';
    for(const {kind,line} of [...Maa.roads].sort((a,b)=>b.kind-a.kind||b.id-a.id))for(const [w,col] of kind===2?[[3.4,'#7a5540']]:[[8,'#5b4152'],[4.6,'#f7e3c4']]){x.lineWidth=w;x.strokeStyle=col;x.setLineDash(kind===2?[7,6]:[]);x.beginPath();line.forEach((p,i)=>x[i?'lineTo':'moveTo'](...P(p.x,p.z)));x.stroke()}
    x.setLineDash([]);x.fillStyle='#74384a';for(const b of Maa.builds){const [w,h]=Maa.sizes[b.type],[a,e]=P(b.x,b.z);x.save();x.translate(a,e);x.rotate(b.a);x.fillRect(-w/2-1,-h/2-1,w+2,h+2);x.restore()}
    return c;
  }
  function drawMap(c){
    const k0=k;{
    sheetMap=sheetMap||paintMap();const w=sheetMap.width,h=sheetMap.height;c.style.aspectRatio=w+'/'+h;c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(sheetMap,0,0);
    const P=(a,b)=>[(a-Maa.maps.X0)/2,h-1-(b-Maa.maps.Z0)/2],k=w/(c.clientWidth||w)/2.6;
    const label=(t,a,b)=>{const [u,v]=P(a,b);x.font='700 '+(31*k).toFixed(0)+'px -apple-system,system-ui,sans-serif';x.lineWidth=8*k;x.strokeStyle='#2a1826';x.fillStyle='#fff4e2';const wide=x.measureText(t).width,at=u+22*k+wide>w-8?u-22*k-wide:u+22*k;x.strokeText(t,at,v+10*k);x.fillText(t,at,v+10*k)};
    const dot=(a,b,r,f)=>{const [u,v]=P(a,b);x.beginPath();x.arc(u,v,r*k,0,PI*2);x.fillStyle=f;x.fill();x.lineWidth=4*k;x.strokeStyle='#2a1826';x.stroke()};
    const R=Maa.reitti,l=R.line.filter(p=>p.s>=R.alku&&p.s<=(R.kierros?R.alku+R.kierros.matka+R.vali:R.maali));x.lineJoin=x.lineCap='round';
    for(const [w,col] of [[13,'#2a1826'],[7,'#ff8a3d']]){x.lineWidth=w*k;x.strokeStyle=col;x.beginPath();l.forEach((p,i)=>x[i?'lineTo':'moveTo'](...P(p.x,p.z)));x.stroke()}
    const A=l[0],B=l[l.length-1];if(!R.kierros){dot(A.x,A.z,10,'#fff4e2');label('Lähtö',A.x,A.z)}dot(B.x,B.z,10,'#fff4e2');label('Maali',B.x,B.z);
    for(const q of k0.kuskit)if(q!==k0.pelaaja)dot(q.g.bike.x,q.g.bike.z,10,vari(q));
    const [u,v]=P(g.boy.x,g.boy.z);x.save();x.translate(u,v);x.rotate(g.boy.on?g.bike.yaw:g.boy.yaw);x.scale(k,k);x.beginPath();x.moveTo(0,-23);x.lineTo(15,16);x.lineTo(0,8);x.lineTo(-15,16);x.closePath();x.fillStyle='#ebaf49';x.fill();x.lineWidth=5;x.strokeStyle='#fff4e2';x.stroke();x.restore();
  }}

  /* ---- Mittarit ---- */
  function hud(){
    const p=g.boy,b=g.bike,ride=p.on&&!p.fall,q=k.pelaaja;
    if(clock>=hudAt){
      hudAt=clock+.1;text('speed',round((ride?abs(b.v):p.v)*3.6));show('aim',ride);if(k.laji==='kisa'){text($('place').firstElementChild,q.sija);if(Maa.rata)text($('lap').lastElementChild,Kisa.kierros(q)+'/'+Maa.reitti.kierros.n)}
      text('left',b.wing?'↑ '+round(max(0,b.y-Maa.ground(b.x,b.z,b.y+1)))+' m':matka(q));
    }
    // Harjoittelussa kello mittaa kierrosta. Maaliviivalla kierroksen aika jää hetkeksi näkyviin.
    const kesken=kierrosAika&&clock-kierrosAika.at<2.6;$('time').classList.toggle('pysyy',!!kesken);
    text('time',clockText(kesken?kierrosAika.t:q.aika??max(0,k.t-(k.laji==='harjoitus'?q.kierrokset.reduce((a,b)=>a+b,0):0))));if(ride)text('aim','→ '+settles(b));
    const n=k.tila==='lahto'&&k.laji==='kisa'?Math.ceil(-k.t):0;show('count',n>0&&n<4);if(n>0&&n<4)text('count',n);
    // Sama paikka, eri kuva. Ne eivät näy yhtä aikaa.
    const liidin=Ajo.canGlide(g)&&k.tila==='ajo';show('sail',liidin);$('sail').setAttribute('aria-pressed',String(!!b.wing));show('palaa',!liidin&&Kisa.eksynyt(k,q));
  }
  function happened(list){for(const e of list)if(e.k==='kaatui')navigator.vibrate?.(60)}

  /* ---- Nopeuden säätö ----
     Asetettu nopeus pysyy, kun peukalo on irti. Yksi liuku ylös vie noin puoleen huipusta (pyörällä 100),
     uusi liuku siitä huippuun (180). Alas pääsee yhdellä liu'ulla mistä vain nollaan. */
  // Liidin auki sama liuku, mutta asteikko on 150–500: ensin 250:een, uusi liuku 500:aan.
  const five=v=>round(v/5)*5,aloft=()=>!!g.bike.wing,kymmen=v=>round(v/10)*10,full=()=>aloft()?500:kymmen(g.ajoneuvo.huippu.tie*3.6),middle=()=>aloft()?250:kymmen(full()*.55),least=()=>aloft()?150:0;
  // Nopeus, johon vauhti asettuu: maasto voi rajoittaa asetettua.
  const settles=b=>max(least(),min(five(b.set*3.6),Math.floor((b.cap*3.6+1.5)/5)*5));
  const ceiling=from=>from>=middle()-3?full():middle();
  const reach=()=>clamp(min(innerWidth,innerHeight)*.34,104,160);
  // Jarrutuksen jälkeen säätö jatkuu todellisesta vauhdista.
  const origin=b=>b.set<.5?max(least(),five(max(0,b.v)*3.6)):settles(b);
  function slide(c,y){
    const q=c.grab,R=reach(),up=q.y-y,low=least();let v;
    if(up>=0){
      v=q.from+up/R*(q.high===full()?full()-middle():middle());
      const top=min(q.high,max(q.from,settles({set:full(),cap:g.bike.cap})));if(v>=top){v=q.from=top;q.y=y}
    }else{
      v=q.from+up/R*max(middle(),q.from);
      if(v<low){
        // Alarajan alla: pieni liuku vielä alas jarruttaa, liuku ylös aloittaa rajalta.
        q.low=max(q.low??y,y);if(q.under===undefined)q.under=y;
        if(y-q.under>26){c.stop=true;c.low=y;c.grab=null}
        else if(q.low-y>5){q.y=q.low;q.from=low;q.high=middle();q.under=q.low=undefined}
        v=low;
      }
    }
    c.value=five(v);
  }

  /* ---- Kosketus ----
     Pyörällä: vasen ohjaa, oikea säätää nopeutta ja jarruttaa, sivulle irrottaa perän sladiin (ilmassa katsoo sivulle).
     Kaatumisen jälkeen ote alkaa alusta, kun kuski on taas kyydissä. */
  const riding=()=>g.boy.on&&!g.boy.fall;
  function begin(c){
    c.x0=c.x;c.y0=c.y;c.sx=c.sy=0;c.ride=riding();c.aloft=aloft();c.lx=0;c.stop=false;c.low=c.y;c.trail=[[c.t,c.y]];c.x1=c.x;c.used=false;c.grab=null;c.axis=null;c.value=c.sent=undefined;c.sivu=0;
  }
  function move(e){
    const c=contacts.get(e.pointerId);if(!c||mode!=='play')return;
    const now=e.timeStamp,x=c.x=e.clientX,y=c.y=e.clientY;
    if(c.ride!==riding()){const t=c.t;c.t=now;begin(c);c.used=true;c.t=t}
    if(c.left){
      if(c.ride){
        const r=clamp(min(innerWidth,innerHeight)*.136,40,67)/(c.aloft?[.74,.86,1,1.15,1.32][prefs.flySteer-1]:[.65,.82,1,1.24,1.52][prefs.steer-1]),norm=(d,q,dead)=>sign(d)*sat((abs(d)-dead)/max(12,q-dead));
        if(c.aloft){
          // Ilmassa sama herkkyys, mutta liuku jatkuu renkaan yli: sivulle kierre, alas silmukka. Ruudun alareunassa matka lyhenee, jotta silmukkaan yltää.
          c.x0=clamp(c.x0,x-r*1.75,x+r*1.75);c.y0=clamp(c.y0,y-r*1.5,y+r*1.5);const dx=x-c.x0,dy=y-c.y0;c.r=r;
          c.sx=abs(dx)<r?norm(dx,r,3):dx/r;c.sy=abs(dy)>abs(dx)*.3?norm(dy,dy>0?clamp(innerHeight-10-c.y0,r,r*1.4):r*1.4,9):0;return;
        }
        c.x0=clamp(c.x0,x-r,x+r);c.y0=clamp(c.y0,y-r*1.5,y+r*1.5);c.sx=norm(x-c.x0,r,3);c.sy=abs(y-c.y0)>abs(x-c.x0)*.55?norm(y-c.y0,r*1.4,16):0;
      }
    }else if(c.ride){
      c.trail.push([now,y]);while(c.trail.length>2&&now-c.trail[0][0]>75)c.trail.shift();
      const [t0,y0]=c.trail[0],fast=now-t0>4?(y-y0)/(now-t0):0;
      if(c.stop){c.low=max(c.low,y);if(c.low-y>18){c.stop=false;c.trail=[[now,y]];const from=five(max(0,g.bike.v)*3.6);c.grab={y,from,high:ceiling(from)};c.value=from}}
      else if(fast>.68&&y-y0>21){c.stop=true;c.low=y;c.grab=null}
      else if(c.grab)slide(c,y);
      else{
        // Ensimmäinen suunta ratkaisee: sivulle vedettäessä pieni pystyliike ei muuta nopeutta, eikä nopeuden säätö sladita.
        if(!c.axis&&hypot(x-c.x0,y-c.y0)>11)c.axis=abs(x-c.x0)>abs(y-c.y0)?'x':'y';
        const dead=c.axis==='x'?36:8;
        if(c.axis&&abs(y-c.y0)>dead){const from=origin(g.bike);c.grab={y:c.y0+sign(y-c.y0)*dead,from,high:ceiling(from)};slide(c,y)}
      }
      if(c.aloft){const dx=x-c.x0;c.lx=sign(dx)*max(0,abs(dx)-13)/clamp(innerWidth*.17,64,124)}
      else{
        // Ote kulkee peukalon mukana ääriasennon yli, joten paluu suoraan vaikuttaa heti.
        const dead=c.axis==='y'?30:12,full=clamp(innerWidth*.085,48,76)*[1.5,1.22,1,.82,.66][prefs.herkkyys-1];c.x0=clamp(c.x0,x-dead-full,x+dead+full);const dx=x-c.x0;c.sivu=sign(dx)*max(0,abs(dx)-dead)/full;
      }
    }
  }
  const taps=new Map();
  function wing(){if(mode==='play'&&k.tila==='ajo'){sound.wake();Ajo.glide(g)}}
  function palaa(){if(mode==='play'&&Kisa.eksynyt(k,k.pelaaja)){sound.wake();Kisa.palauta(k,k.pelaaja)}}
  function press(e){
    if(mode!=='play'||e.button!==0)return;e.preventDefault();byTouch=e.pointerType!=='mouse';sound.wake();
    const left=e.clientX<innerWidth*.5;for(const c of contacts.values())if(c.left===left)return;
    const c={left,x:e.clientX,y:e.clientY,t:e.timeStamp};begin(c);contacts.set(e.pointerId,c);try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
  }
  // Sama ote toimii kuvan ja kuvanapin päällä: napautus painaa nappia, liuku napin päältä on tavallinen ele.
  function grip(el){
    el.addEventListener('pointermove',e=>{for(const q of e.getCoalescedEvents?.()||[])if(q.timeStamp<e.timeStamp)move(q);move(e)});
    el.addEventListener('pointerup',e=>{const q=taps.get(e.pointerId);if(q&&e.timeStamp-q.t<450&&hypot(e.clientX-q.x,e.clientY-q.y)<13)q.f();else move(e);taps.delete(e.pointerId);contacts.delete(e.pointerId)});
    for(const n of ['pointercancel','lostpointercapture'])el.addEventListener(n,e=>{taps.delete(e.pointerId);contacts.delete(e.pointerId)});
  }
  canvas.addEventListener('pointerdown',press);grip(canvas);
  for(const [id,f] of [['sail',wing],['palaa',palaa]]){
    const el=$(id);let at=-9e9;
    el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||mode!=='play')return;at=e.timeStamp;taps.set(e.pointerId,{f,x:e.clientX,y:e.clientY,t:e.timeStamp});press(e)});
    grip(el);el.addEventListener('click',e=>{if(e.timeStamp-at>900)f()});el.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  }
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  for(const n of ['gesturestart','gesturechange','gestureend','dblclick','touchmove','touchstart','touchend'])canvas.addEventListener(n,e=>{if(mode==='play'&&e.cancelable)e.preventDefault()},{passive:false});
  function sample(dt){
    let steer=0,set,brake=0,pull=0,look=0,sivu=0,G=null;const ride=riding(),b=g.bike;
    for(const c of contacts.values()){
      if(c.ride!==ride){const t=c.t;c.t=performance.now();begin(c);c.used=c.done=true;c.t=t}
      // Liidin auki tai kiinni kesken otteen: ohjaus jatkuu, mutta korkeus ja nopeusasteikko alkavat tästä.
      if(ride&&c.aloft!==aloft()){c.aloft=aloft();c.y0=c.y;c.sy=0;if(c.left){const k=c.r||54;c.x0=c.x-clamp(c.sx,-1,1)*k;c.sx=clamp(c.sx,-1,1)}else{c.x0=c.x;c.lx=c.sivu=0;c.grab=c.axis=null;c.stop=false;c.value=c.sent=undefined;c.trail=[[performance.now(),c.y]]}}
      if(c.left){if(ride){steer=c.sx;pull=c.sy}}
      else if(ride){
        // Törmäys tai seisahdus nollaa nopeuden: ote alkaa alusta.
        if(c.sent>0&&b.set<.5&&!c.stop){c.grab=null;c.axis=null;c.value=c.sent=undefined;c.x0=c.x;c.y0=c.y}
        if(c.stop){brake=1;set=c.sent=least()}else if(c.value!==c.sent)set=c.sent=c.value;
        if(c.aloft)look=c.lx;else sivu=c.sivu;G=c;
      }
    }
    const has=(...k)=>k.some(q=>keys.has(q))?1:0,shift=has('ShiftLeft','ShiftRight');
    const turn=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),ahead=has('KeyW','ArrowUp')-has('KeyS','ArrowDown');
    if(ride){steer+=turn*(shift&&aloft()?1.75:1);pull+=(has('KeyK')-has('KeyI'))*(aloft()&&!shift?.72:1);if(ahead>0){if(!dial){const from=origin(b);dial={v:from,high:ceiling(from),aloft:aloft()}}if(dial.aloft!==aloft())dial={v:origin(b),high:ceiling(origin(b)),aloft:aloft()};dial.v=max(dial.v,min(shift?full():dial.high,dial.v+(shift?130:85)*(aloft()?2:1)*dt));set=five(dial.v)}else{dial=null;if(ahead<0){brake=1;set=least()}}{const k=has('KeyL')-has('KeyJ');if(aloft())look+=k;else sivu+=k}}
    controls.steer=aloft()?clamp(steer,-1.75,1.75):clamp(steer,-1,1);controls.set=set===undefined?undefined:set/3.6;controls.brake=brake;controls.pull=clamp(pull,-1,1);controls.look=look;controls.slide=clamp(sivu,-1,1);controls.quick=[.66,.82,1,1.22,1.5][prefs.flySteer-1];
    // Asetettava nopeus näkyy peukalon vieressä.
    const el=$('gas');show(el,!!G&&byTouch);
    if(G&&byTouch){
      const v=G.stop?least():min(G.value??999,settles(G.value===undefined?b:{set:full(),cap:b.cap}));
      el.classList.toggle('stop',G.stop);el.classList.toggle('more',(G.grab?G.grab.high:ceiling(origin(b)))===full());el.classList.toggle('air',aloft());text(el.firstElementChild,v);
      const [i,m]=el.lastElementChild.children;i.style.transform='scaleY('+(v/full()).toFixed(3)+')';m.style.transform='translateY('+(-sat(abs(b.v)*3.6/full())*148).toFixed(1)+'px)';
      // Vaakaruudulla mittari on peukalon vieressä, pystyruudulla sen yläpuolella reunassa: pyörä jää näkyviin.
      const tall=innerHeight>innerWidth,beside=G.x0-118>innerWidth*.5+44?G.x0-118:min(innerWidth-76,G.x0+50);
      el.style.transform='translate('+(tall?innerWidth-78:beside).toFixed(0)+'px,'+(tall?clamp(G.y0-334,92,innerHeight-204):clamp(G.y0-134,64,max(64,innerHeight-204))).toFixed(0)+'px)';
    }
  }

  /* ---- Napit ---- */
  // Peukalo osuu nappiin pelin aikana: toimi heti kosketuksesta, älä odota klikkausta.
  function quick(id,fn){const el=$(id);let at=-9e9;el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;e.preventDefault();at=e.timeStamp;fn()});el.addEventListener('click',e=>{if(e.timeStamp-at>700)fn()});el.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false})}
  quick('pause',pause);
  $('race0').onclick=()=>start('kisa');$('practice').onclick=()=>start('harjoitus');
  $('guide').onclick=guide;$('help').onclick=guide;$('tuneHome').onclick=tuneHome;
  for(const id of ['rata','kone'])$(id).onclick=e=>{const b=e.target.closest('button');if(b)valitse(id,b.dataset.v)};
  for(const b of document.querySelectorAll('.sound'))b.onclick=toggleSound;paintSound();
  const modal=$('modal');let outside=null;
  modal.addEventListener('pointerdown',e=>{outside=e.target===modal&&e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY}:null});
  modal.addEventListener('pointercancel',()=>outside=null);
  modal.addEventListener('pointerup',e=>{const o=outside;outside=null;if(!o||o.id!==e.pointerId||e.target!==modal||hypot(e.clientX-o.x,e.clientY-o.y)>10)return;e.preventDefault();e.stopPropagation();if(mode!=='end')close()});
  modal.addEventListener('touchend',e=>{if(e.cancelable&&e.target===modal)e.preventDefault()},{passive:false});
  addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||!view)return;const c=e.code;
    if(c==='Escape'){e.preventDefault();if(!e.repeat){if(mode==='play')pause();else if(mode==='end')home();else close()}return}
    if(mode!=='play')return;
    if(!/^(Key[WASDIJKLRT]|Arrow\w+|Shift\w+|Space)$/.test(c))return;
    e.preventDefault();byTouch=false;sound.wake();if(e.repeat)return;keys.add(c);
    if(c==='KeyR')wing();else if(c==='KeyT')palaa();
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{clear();pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();sound.hush()}stamp=0});
  const resize=()=>{layoutDirty=true;dirty=true};
  for(const n of ['resize','orientationchange','pageshow'])addEventListener(n,resize);
  window.visualViewport?.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();view=null});
  canvas.addEventListener('webglcontextrestored',()=>{const m=mode;init(true);if(m==='home')home()});

  /* ---- Ruutu ---- */
  function simulate(dt){
    if(mode==='play')sample(dt);
    rem+=dt;const h=Ajo.step;while(rem>=h-1e-6){Kisa.advance(k,h,controls);rem-=h}
    // Jokaisen kuskin omat tapahtumat ja kisan yhteiset. Vain pelaajan pyörä tärisyttää kuvaa.
    const yaw=view.yaw,soi=mode==='play';
    for(const q of k.kuskit){const list=q.g.events.splice(0),oma=q===k.pelaaja;if(!list.length)continue;if(oma)happened(list);view.events(list,q.g,oma);if(soi)sound.events(list,q.g,yaw,oma,g)}
    const list=k.events.splice(0);
    for(const e of list){if(e.k==='kierros'){if(e.q===k.pelaaja&&k.laji==='harjoitus')kierrosAika={t:e.aika,at:clock};continue}if(e.k==='maali'&&e.q!==k.pelaaja)continue;if(e.k==='tonaisy')view.events([e],e.p.g,e.p===k.pelaaja||e.q===k.pelaaja);if(soi)sound.events([e],g,yaw)}
    if(k.tila==='maali'){maalissa+=dt;if(mode==='play'&&maalissa>1.3)finish();else if(mode==='end')paintResults()}
  }
  let density=devicePixelRatio,kaynnissa=false;
  const silmukka=()=>{if(!kaynnissa){kaynnissa=true;requestAnimationFrame(tick)}};
  function tick(t){
    if(!view){kaynnissa=false;return}
    if(devicePixelRatio!==density){density=devicePixelRatio;resize()}
    const title=mode==='home'||mode==='tune'||mode==='guide'&&back==='home',playing=mode==='play',loppu=mode==='end';
    if(dirty||playing||loppu||title&&t-painted>=32){
      let dt=stamp?min(.1,max(0,(t-stamp)/1000)):0;
      for(const n of [120,60,30])if(abs(dt-1/n)<.0016)dt=1/n;
      stamp=t;painted=t;dirty=false;clock+=dt;
      if(layoutDirty){view.resize();layoutDirty=false}
      if(playing||loppu)simulate(dt);
      if(playing){
        frames++;elapsed+=dt;
        if(elapsed>1.1){
          const fps=frames/elapsed;
          // Kevennys tehdään vain alaspäin: edestakainen vaihtelu näkyisi nykäyksinä.
          if(fps<53&&quality>.6&&!settled){if(quality<.8&&fps<firstFps*1.08){settled=true;quality=1}else{if(quality===1)firstFps=fps;quality=max(.6,quality-.14)}view.adapt(quality)}
          elapsed=frames=0;
        }
      }
      view.draw(g,title,title||playing||loppu?dt:0,controls.look,dt,k.kuskit.filter(q=>q!==k.pelaaja).map(q=>({g:q.g,nro:q.nro})),loppu);
      if(playing&&mode==='play')hud();
      sound.frame(g,playing,dt,view.yaw,k.kuskit.filter(q=>q!==k.pelaaja).map(q=>q.g));
    }
    requestAnimationFrame(tick);
  }
  function init(restored=false){
    try{view=maisemakuva(canvas,prefs);if(!restored)home();dirty=true;settled=false;quality=1;silmukka()}
    catch(error){view=null;display('home');show('menu',false);show('problem',true);console.warn('Peliä ei voitu piirtää.',error)}
  }
  init();
  // Testit lukevat tilan tästä.
  window.ajoTila=()=>({k,g,mode,quality,controls,view,prefs,store});
})();
