  // C-kokeen kartta. Katuja ei pidetä paikkojen välisinä oikoteinä.
  let cVerkko=null;
  function cReitit(){
    const V=Maa.iso.verkko;
    if(cVerkko?.V===V)return cVerkko;
    const solmut=new Map(),tiet=new Map(),varrella=new Map(),kadut=new Map();
    for(const p of V.paikat)if(p.laji==='keskus'||p.laji==='solmu')
      solmut.set(p.id,{...p,nro:solmut.size+1,haarat:[]});
    for(const t of V.polut){
      const a=solmut.get(t.alku),b=solmut.get(t.loppu);
      if(t.paikallinen){
        const asema=solmut.get(t.kylassa);
        if(!asema)continue;
        // Kyläkatu alkaa portin ja keskustan väliseltä suoralta.
        // Eteläinen tulotie puolestaan päättyy keskelle.
        const alku=t.piste(0),loppu=t.piste(t.length);
        const loppuun=hypot(loppu.x-asema.x,loppu.z-asema.z)<.1;
        if(loppuun||min(abs(alku.x-asema.x),abs(alku.z-asema.z))<.1)
          kadut.set(t.id,{asema,t,loppuun,jatko:hypot(alku.x-asema.x,alku.z-asema.z)});
        continue;
      }
      if(!a||!b)continue;
      const alku=t.piste(0),loppu=t.piste(t.length);
      const meno={t,kohde:b,kulma:atan2(alku.dx,alku.dz)},paluu={t,kohde:a,kulma:atan2(-loppu.dx,-loppu.dz)};
      a.haarat.push(meno);b.haarat.push(paluu);tiet.set(t.id,{t,a,b,meno,paluu});
    }
    for(const p of V.paikat)if(p.laji==='kohde'&&Number.isFinite(p.s)){
      if(!varrella.has(p.tie))varrella.set(p.tie,[]);
      varrella.get(p.tie).push(p);
    }
    // Pienen verkon lyhimmät tienpituudet kerran. Myös poikittaiset yhteydet
    // käyvät molempiin suuntiin. Solmujen järjestys on sama kartalla ja luettelossa.
    const paikat=[...solmut.values()],n=paikat.length;
    for(const p of paikat){
      p.matkat=new Float64Array(n+1).fill(Infinity);p.matkat[p.nro]=0;
      for(const h of p.haarat)p.matkat[h.kohde.nro]=min(p.matkat[h.kohde.nro],h.t.length);
    }
    for(const k of paikat)for(const a of paikat)for(const b of paikat)
      a.matkat[b.nro]=min(a.matkat[b.nro],a.matkat[k.nro]+k.matkat[b.nro]);
    return cVerkko={V,paikat,tiet,varrella,kadut};
  }
  const cMatka=m=>m>=1000?decimal(m/1000)+' km':round(m)+' m';
  const cNuoli=a=>['↑','↗','→','↘','↓','↙','←','↖'][(round(4*wrap(a)/PI)+8)%8];
  function cSijainti(){
    const {V,paikat,tiet,varrella,kadut}=cReitit(),p=g.boy,suunta=p.on?g.bike.yaw:p.yaw;
    const R=V.roadNear(p.x,p.z),tie=R&&tiet.get(R.id);
    if(tie){
      const {a,b,t,meno,paluu}=tie,s=clamp(R.s,0,t.length);
      const kulma=atan2(R.dx,R.dz),eteen=abs(wrap(kulma-suunta))<=PI/2;
      const edessa=eteen?b:a,takana=eteen?a:b,matka=eteen?t.length-s:s;
      const vasta=eteen?paluu:meno;
      // Aivan keskellä valitaan menosuunta keulan mukaan myös silloin, kun
      // lähimmän tien haku antaa vielä edellisen kadun.
      const keskella=min(s,t.length-s)<15;
      const asema=keskella&&s<t.length-s?a:keskella?b:edessa;
      const etaisyys=keskella?min(s,t.length-s):matka;
      const tulo=keskella?suunta:vasta.kulma+PI;
      const suora=kulma+(eteen?0:PI);
      let kohde,etappi=Infinity;
      for(const q of varrella.get(t.id)||[]){
        const d=(q.s-s)*(eteen?1:-1);
        if(d>=0&&d<etappi){kohde=q;etappi=d}
      }
      return {tie,s,edessa,takana,matka,asema,etaisyys,tulo,suora,keskella,kohde,etappi};
    }
    const katu=R&&kadut.get(R.id);
    if(katu){
      const {asema,t,loppuun,jatko}=katu;
      const etaisyys=loppuun?t.length-R.s:R.s+jatko;
      const suora=atan2(R.dx,R.dz)+(loppuun?0:PI);
      return {asema,etaisyys,kadulla:true,keskella:etaisyys<15,tulo:suunta,suora};
    }
    // Maastosta lähin keskus ilmoitetaan linnuntietä.
    let asema,etaisyys=Infinity;
    for(const q of paikat){
      const d=hypot(q.x-p.x,q.z-p.z);
      if(d<etaisyys){asema=q;etaisyys=d}
    }
    return {asema,etaisyys,tulo:suunta,keskella:etaisyys<15,suora:asema?atan2(asema.x-p.x,asema.z-p.z):0};
  }
  function cHaarat(s){
    return s.asema.haarat.map(h=>({...h,kulku:wrap(h.kulma-s.tulo)})).sort((a,b)=>a.kulku-b.kulku);
  }
  function cOpaste(){
    cReitit();
    if(!cVerkko.viitta){
      // Käytetään kompassin alaosaa. Mikään opaste ei vastaanota kosketuksia.
      const kotelo=$('goalBox'),viitta=document.createElement('div');
      kotelo.style.minWidth=kotelo.lastElementChild.style.minWidth='0';
      $('goal').style.cssText='display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      $('goalInfo').style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      viitta.id='cViitta';viitta.className='glass';
      viitta.style.cssText='position:absolute;top:calc(100% + 5px);left:0;padding:5px 9px;font-size:12px;font-weight:650;line-height:1.45;white-space:pre-line;pointer-events:none';
      $('strip').append(viitta);cVerkko.viitta=viitta;show('goalMark',false);
    }
    if(cVerkko.peli!==g||clock>=hudAt){
      cVerkko.peli=g;
      const s=cSijainti(),b=g.bike;
      let nimi='Vapaa ajo',info=cMatka(g.travel),haarat='',suora=s.suora;
      if(b.wing){
        nimi='Korkeus '+round(max(0,b.y-Maa.ground(b.x,b.z,b.y+1)))+' m';suora=0;
      }else if(s.asema){
        nimi=s.asema.nimi;
        info=cMatka(s.etaisyys)+(s.tie||s.kadulla?'':' suoraan');
        if(s.etaisyys<350&&(s.tie||s.etaisyys<225)){
          const lista=cHaarat(s).filter(h=>s.keskella||h.t!==s.tie?.t);
          if(s.keskella&&lista.length){
            const lahde=lista.reduce((a,b)=>abs(a.kulku)<=abs(b.kulku)?a:b);
            suora=lahde.kulma;info=lista.length>1?'Risteys':'Tien pää';
          }
          haarat=lista.map(h=>cNuoli(h.kulku)+'  '+h.kohde.nimi+'  '+cMatka(h.t.length)).join('\n');
        }else if(s.kohde&&s.etappi<800){
          nimi=s.kohde.nimi;info=cMatka(s.etappi);
        }
      }
      text('goal',nimi);text('goalInfo',info);text(cVerkko.viitta,haarat);show(cVerkko.viitta,!!haarat);
      cVerkko.suunta=suora;
    }
    $('needle').style.transform='rotate('+(wrap(cVerkko.suunta-view.yaw)*180/PI).toFixed(1)+'deg)';
  }

  function cKartta(c){
    const {paikat}=cReitit(),s=cSijainti(),p=g.boy;
    const tee=(tag,isanta,teksti)=>{const el=document.createElement(tag);isanta.append(el);if(teksti)text(el,teksti);return el};
    const kehys=c.parentElement;kehys.id='cTauko';
    const tyyli=tee('style',kehys);
    tyyli.textContent=`
      #cTauko{display:block}
      #cTauko .seg{margin-bottom:8px}
      #cTauko .seg button{font-size:13px;transition:none}
      #cTauko .cAukeama{display:grid;gap:12px;grid-template-columns:minmax(0,1fr) 38%;align-items:start}
      #cTauko #map{display:block;width:100%;height:clamp(116px,100vh - 212px,398px);height:clamp(116px,100dvh - 212px,398px);aspect-ratio:auto;margin:0}
      #cTauko .cTiet{font-size:13px;line-height:1.3;min-width:0}
      #cTauko .cTiet h3{margin:0 0 5px;color:var(--gold);font-size:13px}
      #cTauko .cTiet h3:not(:first-child){margin-top:12px}
      #cTauko .cTiet div{display:flex;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid #fbeede26}
      #cTauko .cTiet span{flex:none;display:grid;place-items:center;background:#fbeede;color:#291a31;font-size:11px;font-weight:760;width:19px;height:19px;border-radius:50%}
      #cTauko .cTiet b{font-weight:570;overflow-wrap:anywhere}
      #cTauko .cTiet small{margin-left:auto;white-space:nowrap;color:var(--gold);font-size:12px}
      #cTauko #tune{margin-top:14px;border-top:1px solid #fbeede4d;padding-top:8px}
      @media(max-width:539px){#cTauko .cAukeama{display:block}#cTauko .cTiet{margin-top:8px}}
      @media(max-width:539px) and (orientation:portrait){
        #cTauko #map{height:clamp(192px,40vh,340px);height:clamp(192px,40dvh,340px)}
      }
    `;
    const valinta=tee('div',kehys),sivu=tee('div',kehys);
    valinta.className='seg';valinta.setAttribute('role','group');valinta.setAttribute('aria-label','Kartan näkymä');
    sivu.className='cAukeama';sivu.append(c);
    const lista=tee('div',sivu),saadot=$('tune');lista.className='cTiet';kehys.append(saadot);
    c.setAttribute('role','img');
    const lahi=tee('button',valinta,'Lähialue'),yleis=tee('button',valinta,'Yleiskuva');
    tee('button',valinta,'Säädöt').onclick=()=>{saadot.scrollIntoView({block:'start'});saadot.querySelector('input')?.focus({preventScroll:true})};
    let koko=false;
    lahi.onclick=()=>vaihda(false);yleis.onclick=()=>vaihda(true);
    const otsikko=t=>tee('h3',lista,t);
    function rivi(q,m,nuoli=''){
      const r=tee('div',lista);
      if(q.nro)tee('span',r,String(q.nro));
      tee('b',r,nuoli+q.nimi);tee('small',r,cMatka(m));
    }
    function vaihda(kaikki){
      koko=kaikki;lahi.setAttribute('aria-pressed',String(!koko));yleis.setAttribute('aria-pressed',String(koko));
      lista.replaceChildren();
      if(koko){
        otsikko(s.tie||s.kadulla?'Lyhin matka tietä pitkin':'Linnuntietä');
        for(const q of paikat){
          const m=s.tie?min(s.s+s.tie.a.matkat[q.nro],s.tie.t.length-s.s+s.tie.b.matkat[q.nro]):
            s.kadulla?s.etaisyys+s.asema.matkat[q.nro]:hypot(q.x-p.x,q.z-p.z);
          if(Number.isFinite(m))rivi(q,m);
        }
      }else if(s.asema){
        if(s.tie&&!s.keskella){
          otsikko('Tietä pitkin');
          if(s.kohde)rivi(s.kohde,s.etappi,'↑ ');
          rivi(s.edessa,s.matka,'↑ ');rivi(s.takana,s.tie.t.length-s.matka,'↓ ');
        }else{
          otsikko(s.keskella?'Olet tässä':s.kadulla?'Keskustaan':'Lähin paikka linnuntietä');
          rivi(s.asema,s.etaisyys);
        }
        otsikko('Tiet · '+s.asema.nimi);
        for(const h of cHaarat(s))rivi(h.kohde,h.t.length,cNuoli(h.kulku)+' ');
      }
      piirra();
    }
    function piirra(){
      const w=c.clientWidth,h=c.clientHeight;
      if(!w||!h)return;
      c.width=w*2;c.height=h*2;
      const x=c.getContext('2d');x.scale(2,2);x.lineJoin=x.lineCap='round';
      if(koko)cKaavio(x,w,h,s);else cLahikuva(x,w,h);
      c.setAttribute('aria-label',(koko?'Reittikaavio. Numerot vastaavat luetteloa. ':'Lähikartta. Punainen nuoli osoittaa kulkusuunnan. ')+(s.asema?.nimi||''));
    }
    vaihda(false);
    if(window.ResizeObserver){
      const koonmuutos=new ResizeObserver(()=>{
        if(!c.isConnected){koonmuutos.disconnect();return}
        if(c.width!==c.clientWidth*2||c.height!==c.clientHeight*2)piirra();
      });
      koonmuutos.observe(c);
    }
  }

  function cLahikuva(x,w,h){
    const {V}=cReitit(),p=g.boy,k=min(w,h)/520;
    const X=u=>w/2+(u-p.x)*k,Y=v=>h/2-(v-p.z)*k;
    const askel=2**Math.ceil(Math.log2(2.5/k)),sivu=askel*16;
    for(let i=Math.floor((p.x-w/(2*k))/sivu);i*sivu<p.x+w/(2*k);i++)
      for(let j=Math.floor((p.z-h/(2*k))/sivu);j*sivu<p.z+h/(2*k);j++){
        const u=round(X(i*sivu)),v=round(Y((j+1)*sivu));
        x.drawImage(isoPala(V,i,j,askel),u,v,round(X((i+1)*sivu))-u,round(Y(j*sivu))-v);
      }
    // Sama haku kuin ajon aikana. Kartta ei rakenna kaukaisia tiepaloja.
    const viivat=V.valit(p.x,p.z,max(w,h)/(2*k)+10);
    for(const {tie,alku,loppu} of viivat){
      const reitti=new Path2D(),a=tie.piste(alku);
      reitti.moveTo(X(a.x),Y(a.z));
      for(let m=alku;m<loppu;){
        m=min(m+6,loppu);
        const q=tie.piste(m);reitti.lineTo(X(q.x),Y(q.z));
      }
      const sora=(a.kind??tie.kind)===2;
      x.lineWidth=max(2,(a.w||tie.w)*2*k);x.strokeStyle='#382434';x.stroke(reitti);
      if(sora)x.setLineDash([4,3]);
      x.lineWidth=max(1,x.lineWidth-1.8);x.strokeStyle=sora?'#f9c36d':'#fff0cb';x.stroke(reitti);
      x.setLineDash([]);
    }
    x.fillStyle='#67384b';
    for(const pala of Maa.iso.palat.values())for(const b of pala.builds){
      const u=X(b.x),v=Y(b.z);
      if(u< -25||u>w+25||v< -25||v>h+25)continue;
      x.save();x.translate(u,v);x.rotate(b.a);
      x.fillRect(-b.hw*k,-b.hd*k,b.hw*2*k,b.hd*2*k);x.restore();
    }
    function teksti(nimi,u,v){
      x.lineWidth=3;x.strokeStyle='#291a31';x.fillStyle='#fff1db';
      x.strokeText(nimi,u,v);x.fillText(nimi,u,v);
    }
    x.font='bold 12px system-ui,sans-serif';
    for(const q of V.paikat){
      const u=X(q.x),v=Y(q.z);
      if(!q.nimi||u<3||u>w-3||v<3||v>h-3)continue;
      const leveys=x.measureText(q.nimi).width;
      const alku=clamp(u+7,5,max(5,w-leveys-5));
      teksti(q.nimi,alku,clamp(v-13,16,h-6));
    }
    if(!p.on){
      x.beginPath();x.arc(X(g.bike.x),Y(g.bike.z),5,0,2*PI);
      x.fillStyle='#72ede0';x.fill();x.lineWidth=1.5;x.strokeStyle='#291a31';x.stroke();
    }
    x.save();x.translate(w/2,h/2);x.rotate(p.on?g.bike.yaw:p.yaw);
    x.beginPath();x.moveTo(0,-12);x.lineTo(8,9);x.lineTo(0,5);x.lineTo(-8,9);x.closePath();
    x.fillStyle='#df3926';x.strokeStyle='#fff6dd';x.lineWidth=2;x.fill();x.stroke();x.restore();
    const metri=k*100<76?100:50;
    x.fillStyle='#291a31';x.fillRect(7,h-11,metri*k+2,5);x.fillStyle='#fff1db';x.fillRect(8,h-10,metri*k,3);
    teksti(metri+' m',8,h-15);teksti('↑ P',8,18);
  }

  // Yleiskuva on kaavio. Pitkä pohjoinen osuus lyhenee vain piirroksessa.
  // Pisteiden ja luettelon numerot vastaavat toisiaan kummassakin ajassa.
  function cKaavio(x,w,h,s){
    const {paikat,tiet}=cReitit(),vaaka=w>h*1.18;
    x.fillStyle='#30434a';x.fillRect(0,0,w,h);
    const skaala=(avain,pituus)=>{
      const luvut=[...new Set(paikat.map(q=>q[avain]))].sort((a,b)=>a-b);
      const painot=[0];
      for(let i=1;i<luvut.length;i++)painot.push(painot[i-1]+Math.sqrt(min(40000,luvut[i]-luvut[i-1])));
      return q=>luvut.length<2?pituus/2:pituus*painot[luvut.indexOf(q[avain])]/painot.at(-1);
    };
    const lyhyt=skaala('x',(vaaka?h:w)-44),pitka=skaala('z',(vaaka?w:h)-44);
    const pisteet=paikat.map(q=>({q,x:22+(vaaka?pitka(q):lyhyt(q)),y:vaaka?22+lyhyt(q):h-22-pitka(q)}));
    // Lähekkäiset numerot erotellaan toisistaan myös puhelimen vaakaruudulla.
    for(let k=0;k<16;k++)for(const a of pisteet)for(const b of pisteet){
      if(a.q.nro>=b.q.nro)continue;
      const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy);
      if(d>=26)continue;
      const u=d?dx/d:1,v=d?dy/d:0;
      for(const q of [a,b]){
        const t=(q===a?-.5:.5)*(26-d);
        q.x=clamp(q.x+u*t,14,w-14);q.y=clamp(q.y+v*t,14,h-14);
      }
    }
    function viiva(r){
      const a=pisteet[r.a.nro-1],b=pisteet[r.b.nro-1];
      x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);
      x.lineWidth=r===s.tie?5:2.5;x.strokeStyle=r===s.tie?'#ffad61':'#abbab2';x.stroke();
    }
    for(const t of tiet.values())if(t!==s.tie)viiva(t);
    let oma=null;
    if(s.tie){
      viiva(s.tie);
      const a=pisteet[s.tie.a.nro-1],b=pisteet[s.tie.b.nro-1],f=s.s/s.tie.t.length;
      oma={x:lerp(a.x,b.x,f),y:lerp(a.y,b.y,f)};
    }else if(s.asema&&s.etaisyys<300)oma=pisteet[s.asema.nro-1];
    x.font='bold 11px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
    for(const {x:u,y:v,q} of pisteet){
      const lahella=oma&&hypot(oma.x-u,oma.y-v)<14;
      x.beginPath();x.arc(u,v,10,0,2*PI);x.fillStyle=q.laji==='solmu'?'#ffc078':'#fff0d6';x.fill();
      x.strokeStyle=lahella?'#ff5b43':'#292335';x.lineWidth=lahella?3:1.5;x.stroke();
      x.fillStyle='#291a31';x.fillText(String(q.nro),u,v+.5);
    }
    if(oma&&pisteet.every(q=>hypot(q.x-oma.x,q.y-oma.y)>=14)){
      x.beginPath();x.arc(oma.x,oma.y,5,0,2*PI);x.fillStyle='#df3926';x.fill();x.strokeStyle='#fff1db';x.lineWidth=2;x.stroke();
    }
    x.textAlign='left';x.fillStyle='#fff1db';x.fillText(vaaka?'P →':'↑ P',6,8);
  }
