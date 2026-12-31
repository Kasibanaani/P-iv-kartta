  // Kasvillisuus, pihapiirit ja niiden törmäykset jakavat saman 256 metrin palan.
  function teePalat(L,V){
    const koko=256, palat=new Map(), haut=new Map(), tyhja=[];
    const avain=(i,j)=>i+','+j;
    const paikat=V.c?teeCPihat(L,V,koko,avain):null;
    const puut=t=>!paikat&&V.laakso(t.x,t.z)===1;
    // Arvot syntyvät maailman ruudusta. Sama puu palaa, vaikka naapuri jäisi tekemättä.
    function sekoita(a){
      a=Math.imul(a^(a>>>16),0x7feb352d);
      a=Math.imul(a^(a>>>15),0x846ca68b);
      return (a^(a>>>16))>>>0;
    }
    const ox=floor(V.origo.x/8),oz=floor(V.origo.z/8);
    const arpa=(i,j)=>sekoita(sekoita((i+ox)^V.siemen)^(j+oz));
    const kylat=V.paikat.filter(p=>p.laji==='kyla'||p.laji==='paa');
    function pihat(x0,z0){
      const talot=[];
      for(const p of kylat){
        if(abs(p.x-x0-128)>p.r+180||abs(p.z-z0-128)>p.r+180)continue;
        const tie=V.polut.find(t=>t.id===p.tie),luku=arpa(floor(p.x/8),floor(p.z/8));
        const tila=p.laji==='paa',maaseutu=p.r<200;
        const tyypit=maaseutu?['talo','lato','talo','talo','vaja']:['talo','kauppa','talo','kioski','talo'];
        // Pihat katsovat tielle. Harvempi puoli avaa välähdyksiä maisemaan.
        for(const puoli of [-1,1]){
          const vali=puoli<0?26:34,n=tila?0:min(5,floor(p.r/vali));
          for(let i=-n;i<=n;i++){
            const h=sekoita(luku+17*puoli+i);
            if(i&&(h&7)===0)continue;
            if(tila&&tie.kind===2&&puoli<0)continue;
            const s=tila?p.s-(puoli<0?40:14):p.s+i*vali+(puoli<0?0:12)+((h&255)/64-2);
            if(s<10||s>tie.length-10)continue;
            const q=tie.piste(s),type=tila?(puoli<0?'lato':'vaja'):tyypit[(i+n+(puoli<0?0:2))%tyypit.length];
            const [hw,hd]=L.sizes[type],r=hypot(hw,hd),d=puoli*(tie.w+hd+(tila?3:4+(h>>>8&7)));
            const x=q.x+q.dz*d,z=q.z-q.dx*d,a=atan2(-q.dz*puoli,q.dx*puoli),c=cos(a),sn=sin(a);
            if(talot.some(b=>hypot(b.x-x,b.z-z)<b.r+r+2))continue;
            let y=V.height(x,z),low=y;
            for(const u of [-hw,hw])for(const v of [-hd,hd]){
              const X=x+u*c+v*sn,Z=z-u*sn+v*c,H=V.height(X,Z),tieAlla=V.roadNear(X,Z);
              if(H<V.water(X,Z)+.3||tieAlla&&tieAlla.d<tieAlla.w+2)low=-Infinity;
              y=max(y,H);low=min(low,H);
            }
            if(y-low>1.25)continue;
            talot.push({type,x,z,y:y-.05,a,tint:h>>>30,c,s:sn,hw,hd,r,koetalo:true,why:'Seinä',
              get h(){return L.korkeudet?.[type]??L.sizes[type][2]}});
          }
        }
      }
      return talot;
    }

    function luo(i,j){
      const x0=koko*i,z0=koko*j,trees=[],builds=[],ruudut=[];
      // 16 metrin ruudut. Ulotetaan haku reunojen yli myös latvuksen ja pyörän verran.
      function lisaa(o,oma=false){
        const r=o.r+(o.tree?.k<3?2.5:1),x=o.x-x0,z=o.z-z0;
        // C-piha voi olla monessa palassa. Kukin vastaa omista ruuduistaan,
        // jotta suurikaan seinä ei katkea eikä sama törmäys tule kahdesti.
        const alku=oma?0:-1,loppu=oma?15:16;
        for(let a=max(alku,floor((x-r)/16));a<=min(loppu,floor((x+r)/16));a++)
          for(let b=max(alku,floor((z-r)/16));b<=min(loppu,floor((z+r)/16));b++)
            (ruudut[(a+1)*18+b+1]??=[]).push(o);
      }
      for(const t of V.viitat)if(floor(t.x/koko)===i&&floor(t.z/koko)===j)lisaa(t);
      const piha=paikat?.kokoa(i,j,trees,builds,lisaa);
      const talot=paikat?tyhja:pihat(x0,z0);
      for(const b of talot)if(floor(b.x/koko)===i&&floor(b.z/koko)===j){builds.push(b);lisaa(b)}
      for(let a=i*32;a<i*32+32;a++)for(let b=j*32;b<j*32+32;b++){
        const u=arpa(a,b),v=sekoita(u+1),x=8*a+.8+6.4*(u&65535)/65536,z=8*b+.8+6.4*(u>>>16)/65536;
        if(paikat?piha?.raivattu(x,z):V.laakso(x,z)===1)continue;
        const {metsa,suo,pohjoinen,pelto}=V.alue(x,z);
        const kivi=(v&31)===0,peitto=kivi?.57:.8*metsa*(1-.68*suo)*(1-pelto);
        if((v>>>16)/65536>=peitto)continue;
        const tie=V.roadNear(x,z);
        if(tie&&tie.d<tie.w+(tie.kind===2?3:5))continue;
        if(talot.some(t=>abs(t.x-x)<t.r+5&&abs(t.z-z)<t.r+5))continue;
        const y=V.height(x,z);
        // Laakson ulkopuolella järvien pinta on nollassa. Tunturipaljakalla on vain kiviä.
        if(y<(kivi?.05:.42)||!kivi&&y>210+35*(v&255)/255)continue;
        const laji=(v>>>5&2047)/2048,jakauma=sekoita(v),mitta=(jakauma&1023)/1024;
        const k=kivi?3:laji<.18+.32*suo+.19*pohjoinen?1:laji>.95-.15*suo?2:0;
        const h=kivi?.85+mitta*1.65:((k===0?10:6)+mitta*(k===0?7:5))*(1-.34*pohjoinen)*(1-.39*suo);
        const t={x,z,y,h,k,a:(jakauma>>>16)*TAU/65536,i:(jakauma>>>10&63)%3};
        trees.push(t);
        lisaa({x,z,y,r:kivi?h*.46:.16+h*.013,h:kivi?h*.7:h,why:kivi?'Kivi':'Puu',tree:t});
      }
      const pala={x:x0+128,z:z0+128,trees,builds,ruudut};
      if(piha)pala.reunat=piha.reunat;
      return pala;
    }

    // Ennakointi ja irrallinen törmäyskysely eivät pidennä näkyvien palojen elinikää.
    function hae(i,j,k){
      const p=haut.get(k);
      if(p)return p;
      if(haut.size>=9)haut.delete(haut.keys().next().value);
      const uusi=luo(i,j);haut.set(k,uusi);return uusi;
    }
    function around(x,z){
      let vastaus=tyhja;
      // Vanhan laakson numeerinen avain pätee vain sen omassa ruudukossa.
      if(!paikat&&x>L.maps.X0-32&&x<L.maps.X1+32&&z>L.maps.Z0-32&&z<L.maps.Z1+32)
        vastaus=L.around(x,z).filter(o=>!o.tree||puut(o.tree));
      const a=floor(x/16),b=floor(z/16);
      for(let i=floor((x-16)/koko);i<=floor((x+16)/koko);i++)
        for(let j=floor((z-16)/koko);j<=floor((z+16)/koko);j++){
          const k=avain(i,j),p=palat.get(k)||hae(i,j,k),osumat=p.ruudut[(a-i*16+1)*18+b-j*16+1];
          if(osumat)vastaus=vastaus.length?vastaus.concat(osumat):osumat;
        }
      return vastaus;
    }
    function clear(x,z,y,dx,dz,dy,far,r=.35){
      for(let t=.4;t<far;t+=.35){
        const X=x+dx*t,Z=z+dz*t,Y=y+dy*t;
        for(const o of around(X,Z))if(o.hw&&!o.rail&&Y<o.y+o.h&&L.gap(o,X,Z)[0]<r)return max(.6,t-.35);
      }
      return far;
    }

    let edellinen='',jono=[];
    function paivita(x,z){
      const I=floor(x/koko),J=floor(z/koko),k=avain(I,J);
      if(k!==edellinen){
        edellinen=k;jono=[];
        for(const [id,p] of palat)if(abs(floor(p.x/koko)-I)>3||abs(floor(p.z/koko)-J)>3)palat.delete(id);
        for(let i=I-3;i<=I+3;i++)for(let j=J-3;j<=J+3;j++){
          const id=avain(i,j);
          if(!palat.has(id)){
            const dx=max(0,abs(x-(i+.5)*koko)-128),dz=max(0,abs(z-(j+.5)*koko)-128);
            jono.push({id,i,j,d:hypot(dx,dz)});
          }
        }
        jono.sort((a,b)=>a.d-b.d);
      }
      if(!jono.length)return;
      const alku=globalThis.performance?.now();
      for(let n=0;jono.length;n++){
        if(jono[0].d>96&&(n>=2||alku!=null&&performance.now()-alku>3))break;
        const {i,j,id}=jono.shift();
        palat.set(id,haut.get(id)||luo(i,j));haut.delete(id);
      }
      // Myös päällekkäisten varjojen piirtojärjestys pysyy samana palattaessa.
      if(!jono.length){
        const rivit=[...palat].sort(([,a],[,b])=>a.z-b.z||a.x-b.x);
        palat.clear();
        for(const [id,p] of rivit)palat.set(id,p);
      }
    }
    // Kutsu laakson aikavaihdon jälkeen. Uusi pala päivittää myös piirron varjot.
    let aika=L.aika;
    function vaihda(){
      if(!paikat||aika===L.aika)return;
      aika=L.aika;haut.clear();
      for(const [k,p] of palat)if(paikat.taloja(k))
        palat.set(k,luo(floor(p.x/koko),floor(p.z/koko)));
    }
    return {around,clear,paivita,palat,puut,vaihda};
  }
