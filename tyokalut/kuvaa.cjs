'use strict';
/* Kuvaa pelin maailman ja liikkeen, jotta näkee mitä teki. Pelit: karku ja kuura.

   node tyokalut/kuvaa.cjs karku maisema                       kahdeksan mallipaikkaa yhteen kuvaan
   node tyokalut/kuvaa.cjs karku maisema tie:0:560 piste:300:-190:40 talo:kirkko
   node tyokalut/kuvaa.cjs karku talot | valo | kartta | juoksu | zombi | tormays | isku lasku
   node tyokalut/kuvaa.cjs karku lento auki | nousu | kaarto | kierre | silmukka | lasku | korkeus:60[:<km/h>]   riippuliidin
   node tyokalut/kuvaa.cjs kuura maisema [rinne:<s>:<x>[:<katse>]]
   node tyokalut/kuvaa.cjs kuura kaarre | temppu lento
   node tyokalut/kuvaa.cjs karku kuorma                        piirtokutsut ja kolmiot rajoja vasten

   --vertaa main          sama kuva myös toisesta versiosta (git-haara, commit tai tiedosto), ylärivi vanha
   --tiedosto <polku>     kuvattava index.html, oletus <peli>/index.html
   --aika tuleva          Karkun toinen aika, --hahmo toka toinen hahmo
   --ulos <kansio>        oletus järjestelmän tilapäiskansio. Ei repoon, ellei tee mallikuvia.
   --koko 844x390         ruudun koko (liikkeissä 440x340), --kamera 1-5 etäisyys, --valo 0-1 (0 ilta, .5 hämärä, 1 yö)
   --mittarit 1           näytä myös pelin napit ja mittarit
   --vaakaan 4            montako kuvaa rivillä, --leveys 640 yhden kuvan leveys koosteessa

   Kuva piirretään prosessorilla, joten yksi ruutu vie noin sekunnin. Se kertoo ulkoasun, ei nopeutta. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
let chromium;try{({chromium}=require('playwright'))}catch{console.error('Playwright puuttuu. Pilvi-istunnossa se on valmiina, muualla: npm i -g playwright ja NODE_PATH=$(npm root -g)');process.exit(1)}

/* ---- Valinnat ---- */
const root=path.resolve(__dirname,'..'),opt={},rest=[];
for(let i=2;i<process.argv.length;i++){const a=process.argv[i];if(a.startsWith('--'))opt[a.slice(2)]=process.argv[++i];else rest.push(a)}
const [game,what='maisema',...args]=rest;
const moves=['juoksu','isku','zombi','tormays','kaarre','temppu','lento'].includes(what),[W,H]=(opt.koko||(moves?'440x340':'844x390')).split('x').map(Number),near=Number(opt.kamera||0),light=opt.valo===undefined?null:Number(opt.valo);
const out=path.resolve(opt.ulos||path.join(os.tmpdir(),'pelikuvat'));
const fail=t=>{console.error(t);process.exit(1)};

/* ---- Selain: kello pysäytetään, ja välistä jätetyt ruudut lasketaan ilman piirtoa ---- */
async function open(b,file,button){
  const c=await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true,deviceScaleFactor:2}),page=await c.newPage();
  page.on('pageerror',e=>console.error('VIRHE',e.message));
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/piirt|laakso|rinne/i.test(m.text()))console.error(m.text().slice(0,900))});
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='tick'?(window.paint=f,1):raf(f);
    window.stamp=1;window.quiet=false;window.calls=0;window.tris=0;
    const G=WebGL2RenderingContext.prototype;
    for(const f of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const real=G[f];G[f]=function(...v){window.calls++;window.tris+=(f.startsWith('drawE')?v[1]:v[2])/3*(f.endsWith('Instanced')?v.at(-1):1);if(!window.quiet)real.apply(this,v)};
    }
    window.go=(n,each)=>{for(let i=0;i<n;i++){each?.();window.paint(window.stamp+=1000/60)}};
    // n ruutua ilman piirtoa ja kaksi piirrettyä: varjokartta ja taivas ehtivät mukaan.
    window.settle=(n,each)=>{window.quiet=true;window.go(n,each);window.quiet=false;window.go(2,each)};
  });
  await page.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
  const query=['aika','hahmo'].filter(k=>opt[k]).map(k=>k+'='+encodeURIComponent(opt[k])).join('&');
  await page.goto('file://'+file+(query?'?'+query:'')+(button.startsWith('#!')?button.replace('#!','#'):''));
  if(await page.isVisible('#problem'))fail('Peli ei käynnistynyt: katso virhe yltä.');
  await page.evaluate(()=>go(2));
  if(!opt.mittarit&&what!=='kartta')await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){opacity:0!important}'});
  if(!button.startsWith('#!'))await page.tap(button);
  return page;
}
const shot=page=>page.screenshot({type:'png'});

/* ---- Karku ---- */
const karku={
  places:[['tie:0:560','Peltojen maantie'],['tie:0:975','Kylän raitti'],['talo:kirkko','Kirkko'],['piste:70:196:52','Silta'],['tie:2:330','Peltotie'],['tie:1:380:5:62','Järven ranta'],['tie:3:250','Metsäpolku'],['tie:0:1500','Serpentiini']],
  open:(b,file)=>open(b,file,'#free'),
  // Paikka: tie:<nro>:<s>[:<sivu m>[:<käännös°>]] | piste:<x>:<z>[:<suunta°>] | talo:<tyyppi>[:<monesko>[:<kulma°>[:<etäisyys>]]]
  async stand(page,spec,o={}){
    const info=await page.evaluate(([spec,near,light,o])=>{
      const {g,view,prefs}=karkuTila(),b=g.bike,P=g.boy,[k,...v]=spec.split(':'),n=v.map(Number),rad=Math.PI/180;let x,z,yaw,ride=false;
      if(k==='tie'){const r=Maa.roads[n[0]];if(!r)return 'tietä '+v[0]+' ei ole';const q=Maa.lineY(r.line,n[1]);x=q.x+q.dz*(n[2]||0);z=q.z-q.dx*(n[2]||0);yaw=Math.atan2(q.dx,q.dz)+(n[3]||0)*rad;ride=v.length<3}
      else if(k==='piste'){[x,z]=n;yaw=(n[2]||0)*rad}
      else if(k==='talo'){const q=Maa.builds.filter(b=>b.type===v[0])[n[1]||0];if(!q)return 'taloa '+spec+' ei ole';const [w,d,h]=Maa.sizes[q.type],a=q.a+(v[2]===undefined?28:n[2])*rad,l=n[3]||Math.max(w,d)*1.5+(q.type==='kirkko'?29:h)*1.7+2;x=q.x+Math.sin(a)*l;z=q.z+Math.cos(a)*l;yaw=a+Math.PI}
      else return 'tuntematon paikka '+spec;
      g.zombies=o.zombies?g.zombies:[];prefs.distance=near||o.near||(ride?3:2);
      Object.assign(b,{x,z,y:Maa.ground(x,z),yaw,v:0,set:0,vx:0,vz:0});Object.assign(P,{x,z,y:b.y,yaw,look:yaw});
      if(P.on===!ride)Karku.act(g);
      if(!ride){Object.assign(P,{x,z,y:Maa.ground(x,z),yaw,look:yaw,mount:0});const s=o.bike?1.8:400;b.x=x+Math.cos(yaw)*s;b.z=z-Math.sin(yaw)*s;b.y=Maa.ground(b.x,b.z)}
      const hour=light??o.light??.06;g.time0=0;view.reset();
      settle(30,()=>{g.time=420*hour;g.hour=hour;P.hp=1;if(!ride){P.x=x;P.z=z}});
      return {x:Math.round(P.x),z:Math.round(P.z),y:+P.y.toFixed(1)};
    },[spec,near,light,o]);
    if(typeof info==='string')fail(info);return info;
  },
  // Kaksintaistelu maantiellä: yksi zombi suoraan edessä.
  async duel(page,dist,cam=2,side=.05){
    await this.stand(page,'tie:0:470',{near:cam,zombies:true});
    await page.evaluate(([dist,side])=>{
      const {g,view}=karkuTila(),P=g.boy,b=g.bike,q=Maa.lineY(Maa.main,470);if(P.on)Karku.act(g);b.x+=20;Object.assign(P,{x:q.x,z:q.z,y:q.y,yaw:Math.atan2(q.dx,q.dz),look:Math.atan2(q.dx,q.dz),mount:0});view.reset();
      const z=window.foe=g.zombies.find(z=>z.alive);g.zombies=[z];Object.assign(z,{run:0,hp:3,k:1.24,limp:null,q:.6,kind:2});
      window.place=()=>{z.x=P.x+Math.sin(P.look+side)*dist;z.z=P.z+Math.cos(P.look+side)*dist;z.y=Maa.ground(z.x,z.z);Object.assign(z,{yaw:P.look+side+Math.PI,state:'chase',seen:9,wake:99,t:1,pace:.02,v:0})};
      place();quiet=true;go(26);place();P.hp=1;P.pain=0;
    },[dist,side]);
  },
  async frames(page,list,label=f=>(f/60).toFixed(2)+' s'){
    const r=[];let at=0;for(const f of list){await page.evaluate(n=>{quiet=true;go(Math.max(0,n-1));quiet=false;go(1)},f-at);at=f;r.push([await shot(page),label(f)])}return r;
  },
  async maisema(page){
    const r=[];for(const [spec,name] of args.length?args.map(a=>[a,a]):this.places){const q=await this.stand(page,spec,{bike:true});r.push([await shot(page),name+(name===spec?'':'  '+spec)+'  ('+q.x+', '+q.z+')'])}return r;
  },
  async talot(page){const types=await page.evaluate(()=>Object.keys(Maa.sizes)),r=[];for(const t of types){await this.stand(page,'talo:'+t+(t==='talo'?':25':''),{near:1});r.push([await shot(page),t+'  '+(await page.evaluate(t=>Maa.sizes[t].map((v,i)=>(i<2?v*2:v).toFixed(1)).join(' × '),t))+' m'])}return r},
  async valo(page){const r=[];for(const [h,name] of [[0,'ilta 0'],[.35,'0,35'],[.5,'hämärä 0,5'],[1,'yö 1']]){for(const spec of args.length?args:['tie:0:760']){await this.stand(page,spec,{light:h});r.push([await shot(page),name])}}return r},
  async kartta(page){
    const url=await page.evaluate(()=>{document.getElementById('pause').click();go(1);return document.getElementById('map')?.toDataURL()||''});
    if(!url.startsWith('data:'))fail('karttaa ei löytynyt');return [[Buffer.from(url.split(',')[1],'base64'),'1 kuvapiste = 2 m, pohjoinen ylhäällä, x −640…640, z −830…930']];
  },
  async juoksu(page){
    await this.stand(page,'tie:0:1380:0:-90',{near:1});
    await page.evaluate(()=>{const real=Karku.advance;Karku.advance=(g,h,c)=>real(g,h,{...c,x:1,y:0,chase:0});quiet=true;go(70)});
    return this.frames(page,[4,8,12,16,20,24,28,32]);
  },
  async isku(page){const key=args[0]||'oikea',ok=await page.evaluate(()=>Object.keys(Karku.strikes));if(!ok.includes(key))fail('iskut: '+ok.join(', '));await this.duel(page,1.5);await page.evaluate(k=>Karku.strike(karkuTila().g,k),key);return this.frames(page,key==='pyorre'?[4,8,13,18,24,32,42,54]:[2,4,6,8,10,13,17,24])},
  async zombi(page){await this.duel(page,1.45,1,-.62);await page.evaluate(()=>{foe.pace=1;for(let i=0;i<200&&foe.state!=='attack';i++)go(1)});return this.frames(page,[4,10,17,22,26,32,40,52])},
  async tormays(page){
    await this.stand(page,'tie:0:1380',{near:3,zombies:true});
    await page.evaluate(kmh=>{const {g}=karkuTila(),b=g.bike,z=g.zombies.find(z=>z.alive);g.zombies=[z];b.v=b.set=kmh/3.6;const q=Maa.lineY(Maa.main,1380+b.v*.45);Object.assign(z,{x:q.x,z:q.z,y:q.y,run:0,limp:null,state:'idle',k:1.24})},Number(args[0])||70);
    return this.frames(page,[20,28,32,38,46,58,76,110]);
  },
  // Lento avoimen suoran yllä: ohjaus annetaan askelina [ruutua, ohjaus], kuvat otetaan annetuista ruuduista.
  flights:{
    auki:{up:0,v:0,by:[[999,{}]],at:[4,10,16,24,34,46,64,90]},nousu:{up:5,v:42,by:[[70,{pull:.6}],[999,{}]],at:[6,20,34,48,64,80,100,130]},
    kaarto:{up:35,v:42,by:[[110,{steer:1}],[999,{}]],at:[6,18,30,46,70,110,130,160]},kierre:{up:45,v:42,by:[[80,{steer:1.75}],[999,{}]],at:[8,18,28,38,48,58,70,100]},
    silmukka:{up:25,v:50,by:[[190,{pull:1}],[999,{}]],at:[10,32,56,80,104,128,152,176]},lasku:{up:7,v:30,by:[[40,{pull:-.3,set:28}],[999,{set:28}]],at:[4,40,80,110,125,135,145,170]}
  },
  async fly(page,x,z,yaw,up,v){
    await page.evaluate(([x,z,yaw,up,v,near,light])=>{
      const {g,view,prefs}=karkuTila(),b=g.bike;prefs.distance=near||3;g.zombies=[];g.hour=light??.06;g.time0=0;g.time=420*g.hour;
      if(!window.fly){window.fly={};const real=Karku.advance;Karku.advance=(g,h,c)=>real(g,h,{...c,...window.fly})}
      Object.assign(b,{x,z,y:Maa.ground(x,z)+up,yaw,v,set:v});Object.assign(g.boy,{x,z,y:b.y,yaw});view.reset();quiet=true;go(20);
      if(!b.wing)Karku.glide(g);if(up){fly={set:v};go(100);Object.assign(b,{x,z,y:Maa.ground(x,z)+up,v});Object.assign(g.boy,{x,z,y:b.y});go(3)}
      quiet=false;
    },[x,z,yaw,up,v,near,light]);
  },
  async lento(page){
    const r=[],list=args.length?args:['auki'];
    for(const a of list){
      const [name,h,v]=a.split(':');
      if(name==='korkeus'){await this.fly(page,150,-420,.05,Number(h)||50,(Number(v)||200)/3.6);r.push(...(await this.frames(page,[4],()=>(h||50)+' m')));continue}
      const f=this.flights[name];if(!f)fail('lennot: '+Object.keys(this.flights).join(', ')+', korkeus:<m>');
      await this.fly(page,208,-264,4.42,f.up,f.v);
      let at=0;for(const n of f.at){
        await page.evaluate(([n,at,by])=>{quiet=true;for(let i=at;i<n;i++){let k=0,c=by.at(-1)[1];for(const [m,q] of by){k+=m;if(i<k){c=q;break}}fly=c;if(i===n-1)quiet=false;go(1)}},[n,at,f.by]);
        at=n;r.push([await shot(page),name+' '+(n/60).toFixed(2)+' s']);
      }
    }
    return r;
  },
  // Kaukaisin kamera ja 34 zombin lauma ympärillä. Raja on nykyisen pelin raskain kohta ja vähän päälle, ei puhelimella mitattu.
  limits:[310,580000],
  async kuorma(page){
    const list=args.length?args:['tie:0:560','tie:0:760','tie:0:975','tie:0:1500','tie:2:330','tie:3:250'],r=[];
    for(const spec of list){
      await this.stand(page,spec,{near:5,zombies:true});
      r.push([spec,...await page.evaluate(()=>{
        const {g}=karkuTila(),P=g.boy;g.zombies=g.zombies.filter(z=>z.alive);g.zombies.slice(0,34).forEach((q,i)=>{const a=P.look+((i*2.399)%2.2-1.1),d=4+i*.8;q.x=P.x+Math.sin(a)*d;q.z=P.z+Math.cos(a)*d;q.y=Maa.ground(q.x,q.z,900);Object.assign(q,{limp:null,state:'chase',wake:99,seen:9,pace:.02})});
        quiet=true;let c=0,t=0;for(let i=0;i<30;i++){P.hp=1;calls=tris=0;go(1);if(i>9){c=Math.max(c,calls);t=Math.max(t,tris)}}return [c,Math.round(t)];
      })]);
    }return r;
  }
};

/* ---- Kuura ---- */
const kuura={
  places:[['rinne:40:0','Laki'],['rinne:300:0','Lippa'],['rinne:560:0','Kumpareikko'],['rinne:790:0','Tykkymetsä'],['rinne:930:0','Rotko'],['rinne:1240:0','Aallot'],['rinne:1740:22','Kelometsä'],['rinne:1960:0','Seinä'],['rinne:2290:0','Järvikylä'],['rinne:1000:-190','Lumikuru'],['rinne:1400:236','Harjut'],['rinne:1040:460','Itäseinä']]
};
// Kuura luo laskun heti käynnistyessä, joten tilan sieppaus tehdään ennen kuin käyttöliittymän lohko ajetaan.
kuura.open=async(b,file)=>{
  const id={kelkka:'rattikelkka',lauta:'lumilauta',sukset:'minisukset'}[opt.valine||'lauta'];if(!id)fail('--valine kelkka | lauta | sukset');
  const text=fs.readFileSync(file,'utf8'),mark='<script id="talvipelit">';if(!text.includes(mark))fail('Kuuran lohkoa #talvipelit ei löytynyt');
  const copy=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'kuura-')),'index.html');
  fs.writeFileSync(copy,text.replace(mark,()=>'<script>{const make=Rinne.fresh;Rinne.fresh=(...a)=>window.rider=make(...a)}'+'try{localStorage.setItem("kuura:rattikelkka:saadot:1",JSON.stringify({steer:3,camera:3,distance:'+(near||(what==='maisema'?3:1))+'}))}catch{}'+'</script>'+mark));
  return open(b,copy,'#!'+id);
};
Object.assign(kuura,{
  // Laskija pidetään paikallaan vauhdissa, joten asento ja lumipöly elävät. rinne:<s>:<x>[:<katse°>[:<vauhti m/s>]]
  async stand(page,spec){
    const [k,...v]=spec.split(':'),[s,x=0,look=0,speed=14]=v.map(Number);if(k!=='rinne'||!(s>=0&&s<=2400))fail('paikka on rinne:<0–2400>:<x>[:<katse°>[:<vauhti>]]');
    return page.evaluate(([s,x,look,v])=>{const yaw=look*Math.PI/180,p=rider;settle(50,()=>Object.assign(p,{s,x,y:Rinne.snow(s,x),v,track:yaw,yaw,air:null,crash:null,balance:null,brush:null,settle:null,done:false}));return {name:Rinne.district?.(s,x)}},[s,x,look,speed]);
  },
  frames:karku.frames,
  async maisema(page){const r=[];for(const [spec,name] of args.length?args.map(a=>[a,a]):this.places){await this.stand(page,spec);r.push([await shot(page),name+(name===spec?'':'  '+spec)])}return r},
  async kaarre(page){await this.stand(page,'rinne:1190:0:0:20');await page.keyboard.down('ArrowRight');const a=await this.frames(page,[6,14,26,44]);await page.keyboard.up('ArrowRight');await page.keyboard.down('ArrowLeft');const b=await this.frames(page,[6,14,26,44],f=>'toiseen '+(f/60).toFixed(2)+' s');await page.keyboard.up('ArrowLeft');return a.concat(b)},
  async temppu(page){
    const key=args[0]||'lento';await this.stand(page,'rinne:1870:0:0:30');
    const ok=await page.evaluate(key=>{quiet=true;for(let i=0;i<240;i++){go(1);if(rider.crash)return 'laskija kaatui ennen hyppyä';if(rider.air&&!rider.air.hop&&rider.air.t>.12)return Rinne.trick(rider,key,1,false)===false?'temppu '+key+' ei alkanut':rider.open?'':'temput: '+Object.keys(Rinne.moves).join(', ')}return 'ei ilmaan'},key);
    if(ok)fail(ok);return this.frames(page,[3,7,12,20,32,44,54,66]);
  },
  limits:[200,480000],
  async kuorma(page){const r=[];for(const [spec] of args.length?args.map(a=>[a]):this.places){await this.stand(page,spec);r.push([spec,...await page.evaluate(()=>{quiet=true;let c=0,t=0;for(let i=0;i<20;i++){calls=tris=0;go(1);c=Math.max(c,calls);t=Math.max(t,tris)}return [c,Math.round(t)]})])}return r}
});

/* ---- Kooste selaimessa: kuvat riveihin ja teksti kulmaan ---- */
async function sheet(b,rows,file){
  const n=Math.max(...rows.map(r=>r.length)),across=Number(opt.vaakaan||(rows.length>1?n:moves||what==='valo'?4:Math.min(n,2))),wide=Number(opt.leveys||(moves||what==='valo'||rows.length>1?420:640));
  const c=await b.newContext({viewport:{width:across*wide,height:60},deviceScaleFactor:1}),page=await c.newPage();
  const cell=([png,label])=>'<figure><img src="data:image/png;base64,'+png.toString('base64')+'"><figcaption>'+label.replace(/[&<]/g,'')+'</figcaption></figure>';
  await page.setContent('<style>*{margin:0}body{background:#17121c;display:grid;grid-template-columns:repeat('+across+','+wide+'px)}figure{position:relative}img{width:100%;display:block}figcaption{position:absolute;left:0;bottom:0;background:#17121ccc;color:#fff4e2;font:600 13px system-ui,sans-serif;padding:3px 8px}</style>'+rows.flat().map(cell).join(''));
  await page.screenshot({path:file,type:'jpeg',quality:84,fullPage:true});await c.close();
}

(async()=>{
  const kit={karku,kuura}[game];if(!kit||typeof kit[what]!=='function'||['open','stand','duel','frames','fly','flights','places','limits'].includes(what))fail(fs.readFileSync(__filename,'utf8').split('*/')[0].replace(/^[\s\S]*?\/\*/,''));
  const files=[path.resolve(opt.tiedosto||path.join(root,game,'index.html'))];
  if(opt.vertaa){
    let old=path.resolve(opt.vertaa);
    if(!fs.existsSync(old)||fs.statSync(old).isDirectory()){old=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'vanha-')),'index.html');fs.writeFileSync(old,execFileSync('git',['-C',root,'show',opt.vertaa+':'+game+'/index.html'],{maxBuffer:1<<26}))}
    files.unshift(old);
  }
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const all=await Promise.all(files.map(async f=>{const page=await kit.open(b,f);return kit[what](page)}));
    if(what==='kuorma'){
      const [c,t]=kit.limits;let over=false;
      all.forEach((r,i)=>{if(files.length>1)console.log(i?'nyt':'ennen');for(const [spec,a,q] of r){const bad=a>c||q>t;over||=bad&&i===files.length-1;console.log(spec.padEnd(20),String(a).padStart(4)+' kutsua',String(Math.round(q/1000)).padStart(5)+'k kolmiota',bad?'YLI':'')}});
      console.log('raja '+c+' kutsua, '+t/1000+'k kolmiota');if(over)process.exitCode=1;return;
    }
    fs.mkdirSync(out,{recursive:true});const file=path.join(out,game+'-'+[what,...args.filter(a=>!a.includes(':'))].join('-')+'.jpg');
    await sheet(b,all,file);console.log(file+'  '+Math.round(fs.statSync(file).size/1024)+' kt');
  }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)});
