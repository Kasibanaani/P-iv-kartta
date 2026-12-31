  // Koetien viitta käyttää samaa tilaa kuin vapaan ajon kompassi.
  function isoOpaste(){
    const V=Maa.iso.verkko,p=g.boy,b=g.bike,R=V.roadNear(p.x,p.z);
    const tie=R&&V.polut.find(t=>t.id===R.id);
    let suunta=0,nimi='Vapaa ajo',info=decimal(g.travel/1000)+' km',viitta=null;
    const matka=m=>m>=995?decimal(m/1000)+' km':round(m/5)*5+' m';
    if(b.wing){
      nimi='Korkeus '+round(max(0,b.y-Maa.ground(b.x,b.z,b.y+1)))+' m';
    }else if(tie){
      // Suunta valitaan kulkijan, ei sivulle käännetyn kameran mukaan.
      const a=atan2(R.dx,R.dz),eteen=abs(wrap(a-(p.on?b.yaw:p.yaw)))<=PI/2,k=eteen?1:-1;
      suunta=a+(eteen?0:PI);
      const [paa,haara]=V.polut,haaroitus=V.paikat.find(q=>q.laji==='risteys');
      let kohde,metrit=Infinity;
      for(const q of V.paikat)if(q.tie===tie.id){
        const d=(q.s-R.s)*k;
        if(d>=-q.r&&d<metrit){kohde=q;metrit=d}
      }
      if(!kohde&&!eteen){
        kohde=tie===paa?{nimi:'Laakso',r:0}:haaroitus;metrit=R.s;
      }
      nimi=kohde?.nimi||tie.nimi;
      info=kohde&&metrit>kohde.r?matka(metrit):tie.nimi;
      if(haara&&kohde===haaroitus&&tie===paa&&metrit>=0&&metrit<350){
        const sivu=V.paikat.find(q=>q.tie===haara.id&&q.laji==='paa'),alku=haara.piste(10);
        viitta=view.project(alku.x,alku.y+4,alku.z);
        place($('goalMark'),viitta,(sivu?.nimi||haara.nimi)+(eteen?' →':' ←'));
      }
    }else if(R?.r){
      nimi=R.r.name;
      if(R.r===Maa.roads[0]){suunta=atan2(R.dx,R.dz);info='Koetie '+matka(R.r.length-R.s)}
    }else if(V.laakso(p.x,p.z)>.5){
      const alku=V.polut[0].piste(0);suunta=atan2(alku.x-p.x,alku.z-p.z);
      nimi='Koetie';info=matka(hypot(alku.x-p.x,alku.z-p.z));
    }
    if(!viitta)show('goalMark',false);
    $('needle').style.transform='rotate('+(wrap(suunta-view.yaw)*180/PI).toFixed(1)+'deg)';
    if(clock>hudAt){text('goal',nimi);text('goalInfo',info)}
  }

  // Kartan palat ovat maailman koordinaateissa, eivät piirron vaihtuvasta nollasta.
  // Lähialue ja yleiskuva käyttävät yhteistä rajattua välimuistia.
  const karttapalat=Maa.iso?new Map():null;
  function isoPala(V,i,j,askel){
    const avain=[askel,i,j].join(',');
    let c=karttapalat.get(avain);
    if(c)karttapalat.delete(avain);
    else{
      c=document.createElement('canvas');c.width=c.height=16;
      const ctx=c.getContext('2d'),kuva=ctx.createImageData(16,16),d=kuva.data;
      for(let v=0;v<16;v++)for(let u=0;u<16;u++){
        const x=(i*16+u+.5)*askel,z=(j*16+15.5-v)*askel,t=(v*16+u)*4;
        const h=V.height(x,z),laakso=V.laakso(x,z)===1;
        if(laakso?V.water(x,z)>h:h<0){d[t]=91;d[t+1]=148;d[t+2]=171}
        else{
          const {metsa,suo,pelto}=laakso
            ?{metsa:Maa.grid(Maa.maps.woods,x,z)/255,pelto:Maa.grid(Maa.maps.crop,x,z)/255,suo:0}
            :V.alue(x,z);
          const valo=clamp((h-14)*.48,-10,34);
          d[t]=183-75*metsa+28*suo+40*pelto+valo;
          d[t+1]=183-42*metsa-16*suo+5*pelto+valo;
          d[t+2]=134-29*metsa-16*suo-27*pelto+valo;
        }
        // Yleiskartalla pienet metsiköt ja pellot sulautuvat maaston sävyyn.
        if(askel>64){
          d[t]=lerp(145,d[t],.32);d[t+1]=lerp(160,d[t+1],.32);d[t+2]=lerp(128,d[t+2],.32);
        }
        d[t+3]=255;
      }
      ctx.putImageData(kuva,0,0);
      if(karttapalat.size>=192)karttapalat.delete(karttapalat.keys().next().value);
    }
    karttapalat.set(avain,c);return c;
  }

  function isoKartta(c){
    const V=Maa.iso.verkko,p=g.boy,kehys=document.createElement('div'),valinta=document.createElement('div');
    c.before(kehys);kehys.append(valinta,c);
    kehys.style.cssText='width:248px;max-width:100%;min-width:0;margin:0 auto';
    $('tune').style.minWidth='min(100%,262px)';
    valinta.className='seg';valinta.style.marginBottom='6px';valinta.setAttribute('role','group');valinta.setAttribute('aria-label','Kartan laajuus');
    c.style.cssText='width:100%;height:clamp(116px,100vh - 210px,300px);height:clamp(116px,100dvh - 210px,300px);aspect-ratio:auto';c.setAttribute('role','img');
    for(const nimi of ['Lähialue','Koetie']){
      const b=document.createElement('button');b.style.transition='none';text(b,nimi);valinta.append(b);
      b.onclick=()=>piirra(b===valinta.lastChild);
    }
    let yleiskuva=false;
    const korkeus=()=>clamp(round(240*c.clientHeight/max(1,c.clientWidth)),100,460);
    piirra(false);
    if(window.ResizeObserver){
      const koko=new ResizeObserver(()=>{
        if(!c.isConnected){koko.disconnect();return}
        if(c.clientWidth&&c.clientHeight&&c.height!==3*korkeus())piirra(yleiskuva);
      });
      koko.observe(c);
    }

    function piirra(koko){
      yleiskuva=koko;
      for(const b of valinta.children)b.setAttribute('aria-pressed',String(koko===(b===valinta.lastChild)));
      const W=240,H=korkeus(),x=c.getContext('2d'),muste='#331e36',paperi='#fff3db';
      c.width=W*3;c.height=H*3;x.scale(3,3);
      // Laajuus seuraa luettelon teitä. Lähikartta toimii myös kaukana niistä.
      let cx=p.x,cz=p.z,k=W/1280;
      if(koko){
        let l=Infinity,r=-Infinity,a=Infinity,b=-Infinity;
        for(const tie of V.polut)for(const [u,v] of tie.pts){l=min(l,u);r=max(r,u);a=min(a,v);b=max(b,v)}
        for(const q of V.paikat){l=min(l,q.x);r=max(r,q.x);a=min(a,q.z);b=max(b,q.z)}
        cx=(l+r)/2;cz=(a+b)/2;k=min((W-80)/(r-l),(H-50)/(b-a));
      }
      const X=u=>W/2+(u-cx)*k,Y=v=>H/2-(v-cz)*k;
      const askel=2**Math.ceil(Math.log2(1.8/k)),s=askel*16;
      // Piirrä viereiset palat samoihin kokonaispikseleihin, saumoitta.
      for(let i=Math.floor((cx-W/2/k)/s);i*s<cx+W/2/k;i++)
        for(let j=Math.floor((cz-H/2/k)/s);j*s<cz+H/2/k;j++){
          const u=round(X(i*s)),v=round(Y((j+1)*s));
          x.drawImage(isoPala(V,i,j,askel),u,v,round(X((i+1)*s))-u,round(Y(j*s))-v);
        }
      x.lineJoin=x.lineCap='round';
      function tie(pisteet,sora){
        x.beginPath();
        for(const p of pisteet)x.lineTo(X(p.x),Y(p.z));
        x.setLineDash(sora?[5,4]:[]);x.lineWidth=sora?3:5;x.strokeStyle=muste;x.stroke();
        if(!sora){x.lineWidth=2.4;x.strokeStyle='#ffcf87';x.stroke()}
        x.setLineDash([]);
      }
      if(!koko&&abs(cx)<1800&&abs(cz)<2100)for(const t of Maa.roads)tie(t.line,t.kind===2);
      for(const t of V.polut){
        const pisteet=[];
        // Etäisyys kartan reunasta antaa turvallisen hypyn tien kaarta pitkin.
        for(let m=0;m<t.length;){
          const q=t.piste(m);
          pisteet.push(q);
          const r=max(abs(q.x-cx)-W/(2*k),abs(q.z-cz)-H/(2*k));
          m+=koko?125:max(18,r*.8);
        }
        pisteet.push(t.piste(t.length));tie(pisteet,t.kind===2);
      }
      function teksti(n,u,v){
        x.font='bold 14px system-ui,sans-serif';x.lineWidth=3.5;x.strokeStyle=muste;x.fillStyle=paperi;
        x.strokeText(n,u,v);x.fillText(n,u,v);
      }
      function piste(u,v,vari){
        x.beginPath();x.arc(u,v,4.5,0,2*PI);x.fillStyle=vari;x.fill();x.strokeStyle=muste;x.lineWidth=2;x.stroke();
      }
      const nimet=[],U=X(p.x),B=Y(p.z),oma=U>=0&&U<=W&&B>=0&&B<=H;
      const kohteet=V.paikat.filter(q=>q.laji!=='jarvi');
      if(!koko)kohteet.push({...Maa.bridge,nimi:'Silta'},{...Maa.goal,nimi:'Sola'});
      for(const q of kohteet){
        const u=X(q.x),v=Y(q.z);
        if(u<0||u>W||v<0||v>H)continue;
        piste(u,v,q.laji==='risteys'?'#ffba57':'#fcf2dd');
        // Risteyksen ja sivutien päätteen nimet tulevat eri puolille.
        let oikea=u<W/2;
        if(koko){
          if(q.laji==='risteys'||H<145&&q.laji==='laakso')oikea=false;
          else if(q.tie===V.polut[1]?.id)oikea=true;
        }
        x.textAlign=oikea?'left':'right';
        const vieressa=abs(U-u)<23&&abs(B-v)<20;
        teksti(q.nimi,u+(oikea?1:-1)*(vieressa?20:9),clamp(v+5,16,H-6));
        nimet.push(q.nimi);
      }
      if(!p.on)piste(X(g.bike.x),Y(g.bike.z),'#72ede0');
      if(oma){
        x.save();x.translate(U,B);x.rotate(p.on?g.bike.yaw:p.yaw);
        x.beginPath();x.moveTo(0,-13);x.lineTo(9,9);x.lineTo(0,5);x.lineTo(-9,9);x.closePath();
        x.fillStyle='#df3d29';x.strokeStyle=paperi;x.lineWidth=2.5;x.fill();x.stroke();x.restore();
      }
      x.textAlign='left';teksti('↑ P',10,21);
      const perus=10**Math.floor(Math.log10(54/k)),asteikko=perus*([5,2,1].find(n=>perus*n*k<=54)||1),leveys=asteikko*k;
      x.fillStyle=muste;x.fillRect(8,H-12,leveys+2,5);x.fillStyle=paperi;x.fillRect(9,H-11,leveys,3);
      teksti(asteikko>=1000?asteikko/1000+' km':asteikko+' m',8,H-17);
      c.setAttribute('aria-label',(koko?'Koetien kartta. ':'Lähikartta. ')+(oma?'Punainen nuoli näyttää sijaintisi. ':'Olet kartan ulkopuolella. ')+nimet.join(', '));
    }
  }
