'use strict';
(()=>{
  const {min,max,abs,round,sign,hypot,atan2,PI,exp}=Math,{clamp,sat,lerp,smooth,wrap}=Maa;
  const $=id=>document.getElementById(id),canvas=$('scene');
  const text=(id,v)=>{const a=typeof id==='string'?$(id):id;v=String(v);if(a.textContent!==v)a.textContent=v};
  const show=(id,on)=>{const a=typeof id==='string'?$(id):id;if(a.hidden===!!on)a.hidden=!on};
  const decimal=(n,k=1)=>n.toFixed(k).replace('.',','),clockText=s=>{s=max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

  /* ---- Tallennus: säädöt, valinnat, paras aika ja sillan tallennuspiste ---- */
  const storeKey='karku:v1',defaults={steer:3,camera:3,follow:4,distance:3,flySteer:3,flyFollow:3,flyTilt:3};
  const labels={steer:'Ohjausherkkyys',camera:'Kameran herkkyys',follow:'Suunnan seuranta',distance:'Kameran etäisyys'},flight={flySteer:'Ohjausherkkyys',flyFollow:'Kameran nopeus',flyTilt:'Kameran kallistus'},tunes={...labels,...flight};
  const prefs={...defaults},store={level:2,sound:true,best:{},saved:null};
  try{
    const s=JSON.parse(localStorage.getItem(storeKey))||{};
    for(const k in defaults)if(Number.isInteger(s.prefs?.[k])&&s.prefs[k]>=1&&s.prefs[k]<=5)prefs[k]=s.prefs[k];
    if([0,1,2,3].includes(s.level))store.level=s.level;
    if(typeof s.sound==='boolean')store.sound=s.sound;
    for(const n of [0,1,2,3])if(s.best?.[n]>0)store.best[n]=Number(s.best[n]);
    if([0,1,2,3].includes(s.saved?.level)&&s.saved.hour>=0&&s.saved.hour<=1)store.saved={level:s.saved.level,hour:s.saved.hour,time:Number(s.saved.time)||0};
  }catch{}
  // Koetiloihin pääsee aloitusvalikosta ja suoraan osoitteella. Ne eivät kirjoita päätallennukseen.
  const parametrit=new URLSearchParams(location.search);
  const hahmo=parametrit.get('hahmo');
  const trial={aika:parametrit.get('aika')==='tuleva'?'tuleva':'nyky',hahmo:Object.hasOwn(Karku.hahmot,hahmo)?hahmo:'eka'};
  // Myös vielä puuttuvan sarjan tai laitoksen kokeiluosoite säilyttää tallenteen.
  const trying=!!Maa.iso||parametrit.has('sarja')||parametrit.has('kohtaus')||parametrit.get('paikka')==='laitos'||trial.aika!=='nyky'||trial.hahmo!=='eka';
  const save=()=>{if(trying)return;try{localStorage.setItem(storeKey,JSON.stringify({v:1,prefs,...store}))}catch{}};

  const sound=laaksoaanet();sound.set(store.sound,false);
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let g=Karku.fresh('vapaa',1,'alku',trial),view=null,mode='home',back='home',byTouch=matchMedia('(pointer:coarse)').matches;
  const controls={steer:0,set:undefined,brake:0,pull:0,x:0,y:0,look:0,chase:1.35},contacts=new Map(),keys=new Set();
  let stamp=0,rem=0,dirty=true,painted=0,quality=1,settled=false,firstFps=60,frames=0,elapsed=0,layoutDirty=false,tempo=1,slow=0,slowTo=1,freeze=0,stretched=-9,hudAt=0,dial=null;

  function clear(){contacts.clear();taps.clear();keys.clear();Object.assign(controls,{steer:0,set:undefined,brake:0,pull:0,x:0,y:0,look:0,slide:0});dial=null;show('gas',false);show('lataus',false)}
  function display(name){
    clear();mode=name;stamp=0;dirty=true;
    show('home',name==='home');show('hud',name==='play');show('modal',name!=='home'&&name!=='play');
    if(name==='play'){if(document.activeElement instanceof HTMLElement)document.activeElement.blur()}
  }

  /* ---- Alku ja loppu ---- */
  // Kokeilusta tavalliseen peliin palataan aina puhtaalla osoitteella.
  function home(){
    if(Maa.koe||Maa.iso){location.assign(location.pathname);return}
    g=Karku.fresh('pako',max(1,store.level),'alku',trial);Karku.reset();view?.reset();display('home');$('hurt').style.opacity=0;
    show('resumeSaved',!!store.saved);
    if(store.saved)text('savedInfo',daylight(store.saved.hour)[0].toUpperCase()+daylight(store.saved.hour).slice(1));
    $('escape').classList.toggle('lead',!store.saved);
    const b=store.best[store.level];text('escapeInfo',b?'Paras aika '+clockText(b):'Kylän läpi ja solan yli ennen yötä');
    crowd();
  }
  const daylight=h=>h<Karku.dusk?'pimeään '+clockText((Karku.dusk-h)*Karku.day):'pimeää';
  function crowd(){for(const b of $('crowd').children)b.setAttribute('aria-pressed',String(Number(b.dataset.n)===store.level))}
  function start(kind,from='alku'){
    if(!view)return;
    if(!Maa.koe)sound.wake();Karku.reset();const saved=from==='silta'?store.saved:null;
    g=Karku.fresh(kind,saved?saved.level:store.level,from,trial);
    if(saved){g.hour=saved.hour;g.time=saved.time;g.savedHour=saved.hour}
    if(kind==='pako'&&!saved){store.saved=null;save()}
    rem=0;tempo=1;slow=freeze=0;view.reset();display('play');
  }
  function dialog(name,title,html,buttons,wide=false){
    text('heading',title);$('info').innerHTML=html;$('actions').replaceChildren(...buttons.map(([label,fn,lead])=>{const b=document.createElement('button');b.className=lead?'main':'dark';b.textContent=label;b.onclick=fn;return b}));
    document.querySelector('.panel').classList.toggle('wide',wide);show('defaults',false);show('help',false);
    display(name);$('actions').firstChild?.focus({preventScroll:true});document.querySelector('.panel').scrollTop=0;
  }
  function tuneHtml(){
    const rows=(o,extra='')=>Object.entries(o).map(([k,l])=>'<label class="tune" for="t-'+k+'">'+l+'<output id="o-'+k+'">'+prefs[k]+' / 5</output><input id="t-'+k+'" type="range" min="1" max="5" step="1" value="'+prefs[k]+'"'+(extra?' aria-label="'+l+extra+'"':'')+'></label>').join('');
    return rows(labels)+'<div role="group" aria-labelledby="tuneFly"><h3 id="tuneFly">Lentäminen</h3>'+rows(flight,', lentäminen')+'</div>'+
      '<button class="flip" id="flipSound" aria-pressed="'+store.sound+'">Ääni<b>'+(store.sound?'Päällä':'Pois')+'</b></button>';
  }
  function bindTune(){
    for(const k in tunes)$('t-'+k).oninput=e=>{prefs[k]=Number(e.target.value);text('o-'+k,prefs[k]+' / 5');save();dirty=true};
    $('flipSound').onclick=()=>{toggleSound();$('flipSound').setAttribute('aria-pressed',String(store.sound));text($('flipSound').firstElementChild,store.sound?'Päällä':'Pois')};
    show('defaults',true);
    $('defaults').onclick=()=>{Object.assign(prefs,defaults);save();for(const k in tunes){$('t-'+k).value=prefs[k];text('o-'+k,prefs[k]+' / 5')}dirty=true};
  }
  function toggleSound(){store.sound=!store.sound;save();sound.set(store.sound);paintSound()}
  function paintSound(){for(const b of document.querySelectorAll('.sound')){b.setAttribute('aria-pressed',String(store.sound));b.querySelector('.off').style.display=store.sound?'none':''}}
  function pause(){
    if(mode!=='play')return;
    if(Maa.koe){
      dialog('pause','Tauko','<div id="tune">'+tuneHtml()+'</div>',
        [['Jatka',()=>display('play'),1],['Alusta',()=>start('vapaa')],['Valikko',home]]);
      bindTune();sound.hush();return;
    }
    dialog('pause','Tauko','<div class="split"><canvas id="map" aria-label="Laakson kartta"></canvas><div id="tune">'+tuneHtml()+'</div></div>',
      [['Jatka',()=>display('play'),1],['Alusta',()=>start(g.mode)],['Valikko',home]],true);
    bindTune();drawMap($('map'));show('help',true);sound.hush();
  }
  function tuneHome(){back='home';dialog('tune','Säädöt','<div id="tune">'+tuneHtml()+'</div>',[['Takaisin',close,1]]);bindTune()}
  function guide(){
    back=mode;const potku=t=>g?.boy.kortti?.kasin?.sivupotku?[[t,'Ladattu sivupotku, kun ase on selässä']]:[],list=(t,r)=>'<h3>'+t+'</h3><dl class="moves">'+r.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>';
    dialog('guide','Näin ajetaan',byTouch?
      list('Pyörällä',[['Vasen peukalo','Ohjaa. Vedä alas: keula nousee, ilmassa takavoltti'],['Oikea ylös','Nosta nopeutta, enintään 100'],['Uudelleen ylös','100–180 km/h'],['Oikea alas','Laske nopeutta, mistä vain nollaan'],['Nopeasti alas','Jarru. Pidä: peruutus'],['Oikea irti','Asetettu nopeus pysyy'],['Oikea vastakkain','Kaarteessa: perä irtoaa sladiin'],['Pyörän kuva','Kyytiin ja pois']])+
      list('Riippuliidin, vapaa ajo',[['Liitimen kuva','Näkyy, kun vauhtia on 150. Ilmaan, uudelleen kiinni'],['Vasen alas, ylös','Keula nousee, laskee. Pohjassa silmukka'],['Vasen sivulle','Kaarto. Reilusti yli renkaan: kierre'],['Oikea','Nopeus 150–500, sivulle katse'],['Laskeutuminen','Hiljennä 150:een, loivasti ja suorassa']])+
      list('Jalan',[['Vasen peukalo','Kävele. Reunaan asti: juokse'],['Oikea yläosa','Käännä kameraa'],['Oikea alaosa','Lyö:'],['Napautus','Kaari'],['Nopea ylös','Nousu'],['Nopea alas','Lasku'],['Nopea sivulle','Pyörre'],['Nappi yläkulmassa','Ase käteen tai selkään'],...potku('Alas, hetki pohjassa, ylös')]):
      list('Pyörällä',[['W tai ↑','Nosta nopeutta sataan, uudelleen 180:een'],['S tai ↓','Jarru ja peruutus'],['A D tai ← →','Ohjaa'],['K, I','Keula ylös, alas'],['J, L','Kaarteessa vastakkain: sladi'],['F','Kyytiin ja pois']])+
      list('Riippuliidin, vapaa ajo',[['R','Auki, kun vauhtia on 150. Uudelleen kiinni'],['K, I','Keula ylös, alas. Shift ja K: silmukka'],['A D','Kaarto. Shift: kierre'],['W, S','Nopeus 150–500'],['J, L','Katso sivulle'],['Laskeutuminen','Hiljennä 150:een, loivasti ja suorassa']])+
      list('Jalan',[['WASD','Kävele, Shift juoksee'],['Q, E','Käännä kameraa'],['Välilyönti','Kaari'],['1, 2, 3','Nousu, Lasku, Pyörre'],['X','Ase käteen tai selkään'],...potku('Pidä 2 pohjassa')])+list('Muut',[['F tai Enter','Selkään, pois kyydistä'],['Esc','Tauko ja kartta']]),
      [['Takaisin',close,1]]);
    $('info').insertAdjacentHTML('beforeend','<p>Moottorin ääni kantaa kauas ja herättää lauman. Jalan olet hiljainen. Jos kaadut, lauma kääntyy katsomaan: raivaa tie pyörälle ja jatka matkaa.</p>');
  }
  // Yksi valikko, samat osoitteet kuin suoraan avattaessa. Paluu pääpeliin poistaa koetilan.
  function kokeilut(){
    const kohteet=[
      ['','Nykyinen laakso','Pääpeli · tallennus käytössä'],
      ['?aika=tuleva','Tuhkatuuli','Laakso tulevaisuudessa'],
      ['?maailma=iso','Koetie','49,64 km ja metsäinen sivutie'],
      ['?sarja=malli','Lato','Kävele sisään latoon'],
      ['?sarja=malli&aika=tuleva','Ladon raunio','Lato Tuhkatuulessa'],
      ['?paikka=laitos','Kahdeksikko','Tutki laitoksen 30 huonetta'],
      ['?kohtaus=tupa','Tupakoe','Kävele talolle ja avaa ovi'],
      ['?aika=tuleva&hahmo=toka','Naishahmo','Vapaa ajo → Pois kyydistä']
    ];
    if(Maa.maailmakoe)kohteet.push(
      ['?maailma=c','Maailmakoe C','Lähde nykyajassa'],
      ['?maailma=c&aika=tuleva','Maailmakoe C · Tuhkatuuli','Lähde tulevaisuudessa']
    );
    dialog('kokeilut','Koetilat','<nav id="trialList" aria-label="Valitse peli tai koetila"></nav>',[['Takaisin',close,1]],true);
    for(const [haku,nimi,ohje] of kohteet){
      const linkki=document.createElement('a'),vihje=document.createElement('small');
      linkki.href=location.pathname+haku;
      if(haku===location.search)linkki.setAttribute('aria-current','page');
      text(vihje,ohje);linkki.append(nimi,vihje);$('trialList').append(linkki);
    }
    // Lähtöpaikka kuuluu vain näihin kahteen koelinkkiin. Sitä ei
    // tallenneta eikä valinta siirrä jo käynnissä olevaa peliä.
    if(Maa.maailmakoe){
      const laatikko=document.createElement('label'),valinta=document.createElement('select');
      const linkit=[...$('trialList').querySelectorAll('a')].filter(a=>a.search.startsWith('?maailma=c'));
      const haku=linkit.map(a=>a.search),lahdot=/*CLAHDOT*/;
      laatikko.style.cssText='grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px 12px;align-items:center;color:var(--gold);font-weight:650;font-size:14px;margin-top:6px';
      valinta.id='cLahto';
      valinta.style.cssText='flex:1;min-height:44px;min-width:145px;border:1px solid #fbeede44;border-radius:6px;padding:6px;color:#fff9ef;background:#412b45;font-size:16px';
      for(const [id,nimi] of lahdot)valinta.add(new Option(nimi,id));
      valinta.onchange=()=>linkit.forEach((a,i)=>{
        a.href=location.pathname+haku[i]+(valinta.selectedIndex?'&kohde='+encodeURIComponent(valinta.value):'');
      });
      laatikko.append('Maailmakoe C · lähtöpaikka',valinta);
      linkit[0].before(laatikko);
    }
    $('trialList').firstChild.focus({preventScroll:true});
  }
  function close(){
    if(mode==='pause')display('play');
    else if(mode==='guide'&&back==='pause'){display('play');pause()}
    else if(mode==='kokeilut'){display('home');$('trials').focus({preventScroll:true})}
    else if(mode==='guide'||mode==='tune')display('home');
  }
  function finish(){
    if(Maa.koe){
      dialog('end','Kokeilu päättyi','',[['Uudestaan',()=>start('vapaa'),1],['Valikko',home]]);
      return;
    }
    const won=g.over.why==='sola',f=(a,b)=>'<dt>'+a+'</dt><dd>'+b+'</dd>';
    let lead='';
    if(won){
      const old=store.best[g.level],record=!old||g.time<old;if(record)store.best[g.level]=round(g.time*10)/10;store.saved=null;save();
      lead='<strong class="total">'+clockText(g.time)+'</strong><p>'+(record?(old?'Uusi paras aika':'Ensimmäinen pako'):'Paras aika '+clockText(old))+(g.hour<Karku.dusk?' · valoa jäi vielä':'')+'</p>';
    }else lead='<p>'+(g.saved?'Voit jatkaa sillalta.':'Matkaa solaan jäi '+decimal(hypot(Maa.goal.x-g.boy.x,Maa.goal.z-g.boy.z)/1000)+' km.')+'</p>';
    const stats='<dl class="figures">'+f('Matka',decimal(g.travel/1000)+' km')+f('Huippunopeus',round(g.top*3.6)+' km/h')+f('Pisin ilmalento',decimal(g.air)+' s')+f('Zombeja kaadettu',g.knocked)+'</dl>';
    dialog('end',won?'Solan yli!':'Lauma sai kiinni',lead+stats,
      won?[['Uudestaan',()=>start('pako'),1],['Vapaa ajo',()=>start('vapaa')],['Valikko',home]]:
      g.saved&&store.saved?[['Jatka sillalta',()=>start('pako','silta'),1],['Alusta',()=>start('pako')],['Valikko',home]]:[['Uudestaan',()=>start(g.mode),1],['Valikko',home]]);
  }

  /* ---- Kartta ---- */
  let sheetMap=null;
  function paintMap(){
    const {H,tar,dirt,crop,woods,wet,NX,NZ}=Maa.maps,c=document.createElement('canvas');c.width=NX;c.height=NZ;const x=c.getContext('2d'),d=x.createImageData(NX,NZ);
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
      const o=j*NX+i,k=((NZ-1-j)*NX+i)*4,s=clamp(.72+(H[o]-H[o-(i?1:0)])*.16+(H[o]-H[o-(j?NX:0)])*-.16,.38,1.05),up=smooth((H[o]-60)/240);
      let q=[lerp(226,176,up),lerp(196,140,up),lerp(142,142,up)];const m=(a,t)=>{q=q.map((v,n)=>lerp(v,a[n],t))};
      m([232,184,92],crop[o]/255*.8);m([112,124,84],woods[o]/255*.72);if(wet[o]<.2)q=[108,146,164].map(v=>v/s);
      d.data[k]=q[0]*s;d.data[k+1]=q[1]*s;d.data[k+2]=q[2]*s;d.data[k+3]=255;void tar;void dirt;
    }
    x.putImageData(d,0,0);
    const P=(a,b)=>[(a-Maa.maps.X0)/2,NZ-1-(b-Maa.maps.Z0)/2];x.lineJoin=x.lineCap='round';
    for(const {kind,line} of [...Maa.roads].sort((a,b)=>b.kind-a.kind||b.id-a.id))for(const [w,col] of kind===2?[[3.4,'#7a5540']]:[[8,'#5b4152'],[4.6,'#f7e3c4']]){x.lineWidth=w;x.strokeStyle=col;x.setLineDash(kind===2?[7,6]:[]);x.beginPath();line.forEach((p,i)=>x[i?'lineTo':'moveTo'](...P(p.x,p.z)));x.stroke()}
    x.setLineDash([]);x.fillStyle='#74384a';for(const b of Maa.builds){const [w,h]=Maa.sizes[b.type],[a,e]=P(b.x,b.z);x.save();x.translate(a,e);x.rotate(b.a);x.fillRect(-w/2-1,-h/2-1,w+2,h+2);x.restore()}
    return c;
  }
  /*ISOKARTTA*/
  function drawMap(c){
    if(Maa.iso?.c)return cKartta(c);
    if(Maa.iso)return isoKartta(c);
    sheetMap=sheetMap||paintMap();const w=sheetMap.width,h=sheetMap.height;c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(sheetMap,0,0);
    const P=(a,b)=>[(a-Maa.maps.X0)/2,h-1-(b-Maa.maps.Z0)/2],k=w/(c.clientWidth||w)/2.6;
    const label=(t,a,b)=>{const [u,v]=P(a,b);x.font='700 '+(31*k).toFixed(0)+'px -apple-system,system-ui,sans-serif';x.lineWidth=8*k;x.strokeStyle='#2a1826';x.fillStyle='#fff4e2';const wide=x.measureText(t).width,at=u+22*k+wide>w-8?u-22*k-wide:u+22*k;x.strokeText(t,at,v+10*k);x.fillText(t,at,v+10*k)};
    const dot=(a,b,r,f)=>{const [u,v]=P(a,b);x.beginPath();x.arc(u,v,r*k,0,PI*2);x.fillStyle=f;x.fill();x.lineWidth=4*k;x.strokeStyle='#2a1826';x.stroke()};
    dot(Maa.bridge.x,Maa.bridge.z,11,'#ffb04a');label('Silta',Maa.bridge.x,Maa.bridge.z);dot(Maa.goal.x,Maa.goal.z,11,'#7fe7c8');label('Sola',Maa.goal.x,Maa.goal.z);for(const [name,road,from,to] of Maa.hamlets){const q=Maa.lineY(Maa.roads[road].line,(from+to)/2);label(name,q.x,q.z)}
    if(!g.boy.on)dot(g.bike.x,g.bike.z,9,'#2fa79c');
    const [u,v]=P(g.boy.x,g.boy.z);x.save();x.translate(u,v);x.rotate(g.boy.on?g.bike.yaw:g.boy.yaw);x.scale(k,k);x.beginPath();x.moveTo(0,-23);x.lineTo(15,16);x.lineTo(0,8);x.lineTo(-15,16);x.closePath();x.fillStyle='#e5452f';x.fill();x.lineWidth=5;x.strokeStyle='#fff4e2';x.stroke();x.restore();
  }

  /* ---- Mittarit ---- */
  // Ovi on vertailutalon etuseinässä. Kohtaus saa oman juuren vasta
  // napautuksesta. Keskeytyksen ajan maailma, äänet ja kosketukset seisovat.
  const Kohtaukset=Object.create(null);
  if(Maa.koe?.kohtaus){
    /*KOHTAUKSET*/
  }
  const kohtaus=Kohtaukset[Maa.koe?.kohtaus];
  function ovella(){
    const p=g.boy;
    return kohtaus&&!p.on&&!p.fall&&!g.over&&p.z>=4.4&&hypot(p.x+.2,p.z-4.4)<2.8;
  }
  function avaaKohtaus(){
    if(mode!=='play'||!ovella())return;
    clear();mode='kohtaus';show('hud',false);sound.hush();
    const ikkuna=document.createElement('dialog'),juuri=document.createElement('div');
    ikkuna.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;border:0;margin:0;background:#211c2c;color:inherit';
    juuri.style.cssText='position:absolute;inset:0';
    ikkuna.setAttribute('aria-label',kohtaus.teksti);
    ikkuna.append(juuri);document.body.append(ikkuna);
    let siivoa,suljettu=false;
    function palaa(){
      if(suljettu)return;
      suljettu=true;
      try{siivoa?.()}finally{
        ikkuna.close();ikkuna.remove();display('play');hud();
      }
    }
    ikkuna.oncancel=e=>{e.preventDefault();palaa()};
    ikkuna.showModal();
    try{
      const lopeta=kohtaus.avaa({juuri,palaa,aika:g.aika,hahmo:trial.hahmo});
      if(typeof lopeta==='function'){if(suljettu)lopeta();else siivoa=lopeta}
    }catch(e){palaa();throw e}
  }
  // Sama paikka, eri kuva: pyörä kyytiin ja pois, liidin kun vauhtia on 150. Ne eivät näy yhtä aikaa.
  const deeds={pois:'Pois kyydistä',selkaan:'Pyörän selkään'};
  let deedNow=null,deedSince=0,clock=0;
  function place(el,p,label){
    const on=p&&p.d>1&&p.x>.02&&p.x<.98&&p.y>.12&&p.y<.92;show(el,on);if(!on)return;
    text(el.firstElementChild,label);el.style.transform='translate('+(p.x*innerWidth).toFixed(1)+'px,'+(p.y*canvas.clientHeight).toFixed(1)+'px) translate(-50%,-100%)';
  }
  function hud(){
    const p=g.boy,b=g.bike,ride=p.on&&!p.fall,t=Karku.target(g);
    const yaw=view.yaw;
    if(Maa.iso?.c)cOpaste();
    else if(Maa.iso)isoOpaste();
    else if(t){
      const d=hypot(t.x-p.x,t.z-p.z);$('needle').style.transform='rotate('+(wrap(atan2(t.x-p.x,t.z-p.z)-yaw)*180/PI).toFixed(1)+'deg)';
      place($('goalMark'),d>16&&d<900?view.project(t.x,(Maa.ground(t.x,t.z)+(t.name==='Sola'?9:11)),t.z):null,t.name);
      if(clock>hudAt){text('goal',t.name);text('goalInfo',(d>995?decimal(d/1000)+' km':round(d/5)*5+' m')+' · '+daylight(g.hour))}
    }else{$('needle').style.transform='rotate('+(wrap(-yaw)*180/PI).toFixed(1)+'deg)';show('goalMark',false);if(clock>hudAt){text('goal',Maa.koe?(Maa.koe.laitos?'Laitos':Maa.koe.kohtaus?'Kohtaus':'Mallikatselu'):b.wing?'Korkeus '+round(max(0,b.y-Maa.ground(b.x,b.z,b.y+1)))+' m':'Vapaa ajo');text('goalInfo',decimal(g.travel/1000)+' km')}}
    const away=hypot(b.x-p.x,b.z-p.z);place($('bikeMark'),!g.jalan&&!ride&&!p.fall&&away>3?view.project(b.x,b.y+1.75,b.z):null,round(away)+' m');
    if(clock>hudAt){hudAt=clock+.1;text('speed',round((ride?abs(b.v):p.v)*3.6));show('aim',ride)}if(ride)text('aim','→ '+settles(b));
    $('life').firstElementChild.style.transform='scaleX('+p.hp.toFixed(3)+')';$('life').classList.toggle('low',p.hp<.3);
    $('hurt').style.opacity=max(min(1,p.pain*1.5),sat((.42-p.hp)*1.7)*(.75+.2*Math.sin(clock*5))).toFixed(3);
    // Nappi ilmestyy hetken viiveellä, jottei se vilahda liikkeessä.
    show('sail',Karku.canGlide(g));$('sail').setAttribute('aria-pressed',String(!!b.wing));
    show('ase',!p.on&&!p.fall&&!p.mount);$('ase').setAttribute('aria-pressed',String(!p.paljas));
    const deed=$('deed');deed.classList.toggle('teksti',!!kohtaus);if(kohtaus){text(deed.lastElementChild,kohtaus.teksti);show('deed',ovella());return}
    const k=Karku.action(g);if(k!==deedNow){deedNow=k;deedSince=clock}
    const ready=k&&clock-deedSince>(k==='pois'?.45:.08);if(ready){deed.setAttribute('aria-label',deeds[k]);deed.setAttribute('aria-pressed',String(k==='pois'))}show('deed',ready);
  }
  function happened(list){
    for(const e of list){
      if(e.k==='silta'){store.saved={level:g.level,hour:g.hour,time:g.time};save()}
      else if(e.k==='kaatui'){slowTo=.42;slow=.55;navigator.vibrate?.(60)}
      // Osuma pysäyttää kuvan silmänräpäykseksi. Puhdas osuma venyttää vielä hetken sen jälkeen.
      else if(e.k==='mailaosuma'&&e.why!=='pyora'){freeze=max(freeze,e.kill?.085:e.good?.065:.03);if(e.good&&clock-stretched>1.3){stretched=clock;slowTo=e.kill?.20:.30;slow=e.kill?.24:.15}navigator.vibrate?.(e.good?30:12)}
      else if(e.k==='mailaosuma'){freeze=max(freeze,.02);slowTo=.5;slow=.07}
      else if(e.k==='osuma'){freeze=max(freeze,.05);navigator.vibrate?.(60)}
    }
  }

  /* ---- Nopeuden säätö ----
     Asetettu nopeus pysyy, kun peukalo on irti. Yksi liuku ylös vie enintään sataan,
     uusi liuku sadasta 180:een. Alas pääsee yhdellä liu'ulla mistä vain nollaan. */
  // Liidin auki sama liuku, mutta asteikko on 150–500: ensin 250:een, uusi liuku 500:aan.
  const five=v=>round(v/5)*5,aloft=()=>!!g.bike.wing,middle=()=>aloft()?250:100,full=()=>aloft()?500:180,least=()=>aloft()?150:0;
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
     Jalan: vasen liikuttaa. Oikean puolen yläosasta alkava ote kääntää vain kameraa, alaosasta alkava vain lyö. */
  const riding=()=>g.boy.on&&!g.boy.fall;
  function begin(c){
    c.x0=c.x;c.y0=c.y;c.sx=c.sy=0;c.ride=riding();c.aloft=aloft();c.lx=0;c.stop=false;c.low=c.y;c.trail=[[c.t,c.y]];c.x1=c.x;c.used=false;c.grab=null;c.axis=null;c.value=c.sent=undefined;c.yla=c.y;c.xla=c.x;c.lataa=false;c.kamera=c.y<innerHeight*.5;c.sivu=0;
  }
  function move(e,up=false){
    const c=contacts.get(e.pointerId);if(!c||mode!=='play')return;
    const px=c.x,py=c.y,now=e.timeStamp,x=c.x=e.clientX,y=c.y=e.clientY;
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
      }else{
        const r=clamp(min(innerWidth,innerHeight)*.15,46,68),d=hypot(x-c.x0,y-c.y0);if(d>r){c.x0=x-(x-c.x0)/d*r;c.y0=y-(y-c.y0)/d*r}
        c.sx=(x-c.x0)/r;c.sy=(c.y0-y)/r;c.r=r;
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
        const dead=c.axis==='y'?30:12,full=clamp(innerWidth*.085,48,76);c.x0=clamp(c.x0,x-dead-full,x+dead+full);const dx=x-c.x0;c.sivu=sign(dx)*max(0,abs(dx)-dead)/full;
      }
    }else{
      if(c.kamera){
        if(!c.turning&&hypot(x-c.x0,y-c.y0)>7){c.turning=true;c.x1=x}
        if(c.turning)g.boy.look=wrap(g.boy.look+(x-c.x1)*.0068*[.55,.76,1,1.34,1.85][prefs.camera-1]);c.x1=x;return;
      }
      if(y<c.yla){c.yla=y;c.xla=x}
      // Ladattava potku: veto alas alkaa ladata, pohjassa voi kävellä, liuku ylös potkaisee. Nopea nykäisy alas on yhä oma iskunsa.
      if(c.lataa){
        c.ala=max(c.ala,y);
        if(c.ala-y>=24){c.lataa=false;c.yla=y;c.xla=x;Karku.laukaise(g)}
        else if(up){const lyhyt=now-c.lt<280;c.lataa=false;Karku.peruLataus(g);if(lyhyt)hit('lasku')}
        return;
      }
      if(!up&&y-c.yla>=30&&abs(x-c.xla)<(y-c.yla)*.6&&Karku.lataa(g)){c.lataa=c.used=true;c.lt=now;c.ala=y;c.x1=x;return}
      const age=now-c.t,dy=y-c.y0,d=hypot(x-c.x0,dy);
      if(!c.used&&(age<260&&d>=30||up&&age<340&&d>=24)){c.used=true;const h=x-c.x0;hit(abs(h)>abs(dy)?h>0?'pyorre':'pyorre-':dy<0?'nousu':'lasku')}
      if(up&&!c.used&&d<16&&age<340)hit('kaari');
    }
    void px;
  }
  const hit=k=>{if(!riding())Karku.strike(g,k)};
  const taps=new Map();
  function wing(){if(mode==='play'){sound.wake();Karku.glide(g)}}
  function teko(){if(mode!=='play')return;sound.wake();if(ovella())avaaKohtaus();else Karku.act(g)}
  function press(e){
    if(mode!=='play'||e.button!==0)return;e.preventDefault();byTouch=e.pointerType!=='mouse';sound.wake();
    const left=e.clientX<innerWidth*.5;for(const c of contacts.values())if(c.left===left)return;
    const c={left,x:e.clientX,y:e.clientY,t:e.timeStamp};begin(c);contacts.set(e.pointerId,c);try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
  }
  // Sama ote toimii kuvan ja kuvanapin päällä: napautus painaa nappia, liuku napin päältä on tavallinen ele.
  function grip(el){
    el.addEventListener('pointermove',e=>{for(const q of e.getCoalescedEvents?.()||[])if(q.timeStamp<e.timeStamp)move(q);move(e)});
    el.addEventListener('pointerup',e=>{const q=taps.get(e.pointerId);if(q&&e.timeStamp-q.t<450&&hypot(e.clientX-q.x,e.clientY-q.y)<13)q.f();else move(e,true);taps.delete(e.pointerId);contacts.delete(e.pointerId)});
    for(const n of ['pointercancel','lostpointercapture'])el.addEventListener(n,e=>{taps.delete(e.pointerId);contacts.delete(e.pointerId)});
  }
  canvas.addEventListener('pointerdown',press);grip(canvas);
  for(const [id,f] of [['sail',wing],['deed',teko]]){
    const el=$(id);let at=-9e9;
    el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||mode!=='play')return;at=e.timeStamp;taps.set(e.pointerId,{f,x:e.clientX,y:e.clientY,t:e.timeStamp});press(e)});
    grip(el);el.addEventListener('click',e=>{if(e.timeStamp-at>900)f()});el.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  }
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  for(const n of ['gesturestart','gesturechange','gestureend','dblclick','touchmove','touchstart','touchend'])canvas.addEventListener(n,e=>{if(mode==='play'&&e.cancelable)e.preventDefault()},{passive:false});
  function sample(dt){
    let steer=0,set,brake=0,pull=0,x=0,y=0,look=0,sivu=0,G=null;const ride=riding(),b=g.bike,p0=g.boy;
    for(const c of contacts.values()){
      if(c.ride!==ride){const t=c.t;c.t=performance.now();begin(c);c.used=c.done=true;c.t=t}
      // Liidin auki tai kiinni kesken otteen: ohjaus jatkuu, mutta korkeus ja nopeusasteikko alkavat tästä.
      if(ride&&c.aloft!==aloft()){c.aloft=aloft();c.y0=c.y;c.sy=0;if(c.left){const k=c.r||54;c.x0=c.x-clamp(c.sx,-1,1)*k;c.sx=clamp(c.sx,-1,1)}else{c.x0=c.x;c.lx=c.sivu=0;c.grab=c.axis=null;c.stop=false;c.value=c.sent=undefined;c.trail=[[performance.now(),c.y]]}}
      if(c.left){if(ride){steer=c.sx;pull=c.sy}else{x=c.sx;y=c.sy}}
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
    else{const k=shift?1:.6;x+=turn*k;y+=ahead*k;g.boy.look=wrap(g.boy.look+(has('KeyE')-has('KeyQ'))*2.2*dt)}
    controls.steer=aloft()?clamp(steer,-1.75,1.75):clamp(steer,-1,1);controls.set=set===undefined?undefined:set/3.6;controls.brake=brake;controls.pull=clamp(pull,-1,1);controls.x=x;controls.y=y;controls.look=look;controls.slide=clamp(sivu,-1,1);controls.quick=[.66,.82,1,1.22,1.5][prefs.flySteer-1];controls.chase=[.35,.7,1.05,1.45,2.0][prefs.follow-1];
    // Asetettava nopeus näkyy peukalon vieressä, liikkumisen keskipiste peukalon alla.
    // Lataus elää vain otteen tai näppäimen mukana. Rengas täyttyy peukalon ympärillä.
    let L=null;for(const c of contacts.values())if(c.lataa)L=c;
    if(p0.lataus!==null&&!L&&!keys.has('Digit2'))Karku.peruLataus(g);
    show('lataus',!!L&&byTouch&&p0.lataus!==null);
    if(L&&p0.lataus!==null){const k=sat(p0.lataus/Karku.latausRaja),e=$('lataus');e.style.transform='translate('+L.x.toFixed(0)+'px,'+L.y.toFixed(0)+'px)';e.classList.toggle('valmis',k>=1);e.querySelectorAll('circle')[1].style.strokeDashoffset=(100-100*k).toFixed(1)}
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
  quick('ase',()=>{if(mode==='play'){sound.wake();Karku.vaihdaAse(g)}});
  quick('pause',pause);
  $('escape').onclick=()=>start('pako');$('free').onclick=()=>start('vapaa');$('resumeSaved').onclick=()=>start('pako','silta');
  $('trials').onclick=kokeilut;
  $('guide').onclick=guide;$('help').onclick=guide;$('tuneHome').onclick=tuneHome;
  for(const b of document.querySelectorAll('.sound'))b.onclick=toggleSound;paintSound();
  $('crowd').onclick=e=>{const n=e.target.closest('button')?.dataset.n;if(n===undefined)return;store.level=Number(n);save();crowd();const b=store.best[store.level];text('escapeInfo',b?'Paras aika '+clockText(b):'Kylän läpi ja solan yli ennen yötä')};
  const modal=$('modal');let outside=null;
  modal.addEventListener('pointerdown',e=>{outside=e.target===modal&&e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY}:null});
  modal.addEventListener('pointercancel',()=>outside=null);
  modal.addEventListener('pointerup',e=>{const o=outside;outside=null;if(!o||o.id!==e.pointerId||e.target!==modal||hypot(e.clientX-o.x,e.clientY-o.y)>10)return;e.preventDefault();e.stopPropagation();if(mode!=='end')close()});
  modal.addEventListener('touchend',e=>{if(e.cancelable&&e.target===modal)e.preventDefault()},{passive:false});
  const strikesByKey={Space:'kaari',Digit1:'nousu',Digit2:'lasku',Digit3:'pyorre'};
  addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||!view||mode==='kohtaus')return;const k=e.code;
    if(k==='Escape'){e.preventDefault();if(!e.repeat){if(mode==='play')pause();else if(mode==='end')home();else close()}return}
    if(mode!=='play')return;
    if(!/^(Key[WASDQEIJKLFRX]|Arrow\w+|Shift\w+|Space|Enter|Digit[123])$/.test(k))return;
    e.preventDefault();byTouch=false;sound.wake();if(e.repeat)return;keys.add(k);
    if(k==='Enter'&&ovella())avaaKohtaus();else if(k==='KeyR')wing();else if(k==='KeyX')Karku.vaihdaAse(g);else if(k==='KeyF'||k==='Enter')Karku.act(g);else if(k==='Digit2'&&!riding()&&Karku.lataa(g));else if(strikesByKey[k])hit(k==='Digit3'&&(keys.has('KeyA')||keys.has('ArrowLeft'))?'pyorre-':strikesByKey[k]);
  });
  addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Digit2'&&mode==='play'&&g.boy.lataus!==null){if(g.boy.lataus<.25)hit('lasku');else Karku.laukaise(g)}});
  addEventListener('blur',()=>{clear();pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();sound.hush()}stamp=0});
  const resize=()=>{layoutDirty=true;dirty=true};
  for(const n of ['resize','orientationchange','pageshow'])addEventListener(n,resize);
  window.visualViewport?.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();view=null});
  canvas.addEventListener('webglcontextrestored',()=>{const kept=g,m=mode;init(true);g=kept;if(m==='home')home()});

  /* ---- Ruutu ---- */
  function simulate(dt){
    sample(dt);
    // Isku ja kaatuminen venyttävät hetkeä. Askelia otetaan yhtä monta, ne vain lyhenevät: liike pysyy tasaisena.
    if(freeze>0)freeze-=dt;else if(slow>0)slow-=dt;const goal=calm.matches?1:freeze>0?.03:slow>0?slowTo:1;tempo=goal<tempo?goal:lerp(tempo,1,1-exp(-9*dt));
    rem+=dt;const h=Karku.step;let askeleet=0;
    while(rem>=h-1e-6){Karku.advance(g,h*tempo,controls);rem-=h;askeleet++}
    const list=g.events.splice(0);
    if(list.length){happened(list);view.events(list,g);sound.events(list,g,view.yaw)}
    if(g.over&&g.over.t>(g.over.why==='sola'?1.1:2.3)&&mode==='play')finish();
    return askeleet*h*tempo;
  }
  let density=devicePixelRatio;
  function tick(t){
    if(!view)return;
    if(mode==='kohtaus'){requestAnimationFrame(tick);return}
    if(devicePixelRatio!==density){density=devicePixelRatio;resize()}
    const title=mode==='home'||mode==='tune'||mode==='guide'&&back==='home',playing=mode==='play';
    if(dirty||playing||title&&t-painted>=32){
      let dt=stamp?min(.1,max(0,(t-stamp)/1000)):0;
      for(const n of [120,60,30])if(abs(dt-1/n)<.0016)dt=1/n;
      stamp=t;painted=t;dirty=false;clock+=dt;
      if(layoutDirty){view.resize();layoutDirty=false}
      let piirtoDt=title?dt:0;
      if(playing){
        const ajettu=simulate(dt);
        // Koetiellä pyörä liikkuu kokonaisin 1/120 s askelin. Jos kamera jakaa
        // saman matkan ruudun kestolla, se tulkitsee askelten vaihtelun
        // kiihdytykseksi ja jarrutukseksi. Käytä ajossa samaa aikaa molemmille.
        piirtoDt=Maa.iso&&g.boy.on&&!g.bike.wing?ajettu:dt*tempo;
        frames++;elapsed+=dt;
        if(elapsed>1.1){
          const fps=frames/elapsed;
          // Kevennys tehdään vain alaspäin: edestakainen vaihtelu näkyisi nykäyksinä.
          if(fps<53&&quality>.6&&!settled){if(quality<.8&&fps<firstFps*1.08){settled=true;quality=1}else{if(quality===1)firstFps=fps;quality=max(.6,quality-.14)}view.adapt(quality)}
          elapsed=frames=0;
        }
      }
      // Tehosteiden ja tarkoituksellisen tärinän kello käy todellista aikaa.
      view.draw(g,title||mode==='kokeilut',piirtoDt,controls.look,dt);
      if(mode==='play')hud();
      sound.frame(g,playing,dt,view.yaw);
    }
    requestAnimationFrame(tick);
  }
  function init(restored=false){
    try{view=laaksokuva(canvas,prefs);if(!restored){if(Maa.koe||Maa.iso)start('vapaa');else home()}dirty=true;requestAnimationFrame(tick)}
    catch(error){view=null;display('home');show('menu',false);show('problem',true);console.warn('Laaksoa ei voitu piirtää.',error)}
  }
  init();
  // Testit lukevat tilan tästä.
  window.karkuTila=()=>({g,mode,quality,controls,view,prefs,store});
})();
