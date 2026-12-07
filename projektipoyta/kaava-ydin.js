// Tuotettu Kaikki-apin engine-lohkosta. Päivitys: testit/paivita-kaavaydin.cjs.
globalThis.PROS_KAAVA=(function(){
function clean(s){return String(s==null?'':s).replace(/\s+/g,' ').trim();}

function noteSeparatorWeight(text){return text.replace(/[—―]/g,'--').length;}

function sepParts(text){text=String(text||'');var out=[],re=/[-\u2010-\u2015]+/g,m,at=0,any=false;
  function push(a,b){while(a<b&&/\s/.test(text.charAt(a)))a++;while(b>a&&/\s/.test(text.charAt(b-1)))b--;if(b>a)out.push({s:a,e:b,t:text.slice(a,b)});}
  while((m=re.exec(text))){if(noteSeparatorWeight(m[0])<3)continue;any=true;push(at,m.index);at=m.index+m[0].length;}
  if(!any)return null;push(at,text.length);return out;}

function noteBodyLines(text,visit){
  var fence='',start=0;
  String(text||'').split('\n').forEach(function(raw){
    var line=raw.replace(/\r$/,''),m=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if(m&&!fence)fence=m[1];
    else if(m&&m[1][0]===fence[0]&&m[1].length>=fence.length&&!m[2].trim())fence='';
    else if(!fence)visit(line,start,start+raw.length);
    start+=raw.length+1;
  });
}

function noteCodeRanges(text){
  var out=[],from=0;
  noteBodyLines(text,function(line,start,end){
    if(start>from)out.push([from,start]);
    for(var hit of line.matchAll(/(\x60+)(?!\x60)(.+?)\1(?!\x60)/g))out.push([start+hit.index,start+hit.index+hit[0].length]);
    from=end+1;
  });
  if(from<text.length)out.push([from,text.length]);
  return out;
}

function pad(n){return n<10?'0'+n:''+n;}

function isoD(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}

function dayOf(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate());}

function addDays(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);}

function fromIso(s){var p=String(s).split('-');return new Date(+p[0],+p[1]-1,+p[2]);}

var WD=['sunnuntai','maanantai','tiistai','keskiviikko','torstai','perjantai','lauantai'],WDS=['su','ma','ti','ke','to','pe','la'];

var NUMW={yhden:1,kahden:2,kolmen:3,neljän:4,viiden:5,kuuden:6,seitsemän:7,kahdeksan:8,yhdeksän:9,kymmenen:10},EVERYW={toinen:2,kolmas:3,'neljäs':4};

function mkDate(y,m,d){var x=new Date(y,m-1,d);return (x.getMonth()===m-1&&x.getDate()===d)?x:null;}

function yr(v){return v?(v.length===2?2000+(+v):+v):null;}

var MONP=['tammi','helmi','maalis','huhti','touko','kesä','heinä','elo','syys','loka','marras','joulu'];

function dayNoYear(b,m,d){var x=mkDate(b.getFullYear(),m,d);if(x&&x<b)x=mkDate(b.getFullYear()+1,m,d);return x;}

function oneDate(w,b){var m=/^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?$/.exec(w),x;
  if(m){x=m[3]?mkDate(yr(m[3]),+m[2],+m[1]):dayNoYear(b,+m[2],+m[1]);return x?{x:x,y:!!m[3],d:+m[1],m:+m[2]}:null;}
  m=/^(\d{2})(\d{2})(\d{2})$/.exec(w);if(m){x=mkDate(2000+(+m[3]),+m[2],+m[1]);return x?{x:x,y:true}:null;}
  return null;}

function rangeOf(l,r,b){var A=oneDate(l,b),B=oneDate(r,b);if(!A||!B)return null;var a=A.x,e=B.x;
  if(!A.y){a=mkDate(e.getFullYear(),A.m,A.d);if(a&&a>e)a=mkDate(e.getFullYear()-1,A.m,A.d);}
  return a&&a<=e?[a,e]:null;}

function timeOf(w){var m=/^(\d{1,2})(?:[.:](\d{2}))?(?:[-–](\d{1,2})(?:[.:](\d{2}))?)?$/.exec(w);if(!m||+m[1]>24||(m[3]&&+m[3]>24)||(m[2]&&+m[2]>59)||(m[4]&&+m[4]>59))return null;
  return {s:pad(+m[1])+':'+(m[2]||'00'),e:m[3]?pad(+m[3])+':'+(m[4]||'00'):''};}

var WDA=['su','ma','ti','ke','to','pe','la'];

function wdOf(w){var m=/^(maanantai|tiistai|keskiviikko|torstai|perjantai|lauantai|sunnuntai)(na|sin|isin|t|hin|sta|lta|lle|n|ksi)?$/.exec(w);if(m&&m[2]==='isin'&&m[1]!=='keskiviikko')m=null;return m?{d:WD.indexOf(m[1]),sin:m[2]==='sin'||m[2]==='isin',base:!m[2]}:null;}

function isoWeek(y,n){var j=new Date(y,0,4),mon=addDays(j,-((j.getDay()+6)%7));return addDays(mon,7*(n-1));}

function tokensOf(text){var out=[],re=/\S+/g,m,prev=0,src=String(text||'');
  while((m=re.exec(src))){var raw=m[0],s=m.index,e=s+raw.length,w=raw,brk=false,nl=/\n/.test(src.slice(prev,s));prev=e;
    /* Välimerkit ja erikoismerkit sanan ympäriltä eivät estä tunnistusta (Emil 22.10.2026). Pilkku ym. katkaisee sanaparin (klo, 14),
       mutta ei ajankohtaa: ”24.10., klo 14” on yksi ajankohta. Lause päättyy vain pisteeseen, huutoon tai kysymykseen (hard). */
    var hard=false;if(/[\p{L}\p{N}]/u.test(w)){
      while(/^[^\p{L}\p{N}+]/u.test(w)){w=w.slice(1);s++;}
      while(/[^\p{L}\p{N}.]$/u.test(w)){if(/[!?]$/.test(w))hard=true;w=w.slice(0,-1);e--;brk=true;}
      if(/\.{2,}$/.test(w)){w=w.replace(/\.+$/,function(x){e-=x.length;return '';});brk=hard=true;}
      if(/^\d{1,2}\.\d{1,2}\.(\d{2}|\d{4})\.$/.test(w)){w=w.slice(0,-1);e--;brk=hard=true;}
      /* 0.104: myös välin perässä oleva lauseen piste (1.12.2026–20.12.2026.) */
      else if(/[-–—]\d{1,2}\.\d{1,2}\.(\d{2}|\d{4})\.$/.test(w)){w=w.slice(0,-1);e--;brk=hard=true;}
      else if(/\.$/.test(w)&&!/^\d{1,2}\.\d{1,2}\.(\d{2}|\d{4})?$/.test(w)&&!/\d\.$/.test(w)){w=w.slice(0,-1);e--;brk=hard=true;}
      while(/[^\p{L}\p{N}.]$/u.test(w)){w=w.slice(0,-1);e--;brk=true;}}
    out.push({w:w.toLowerCase(),s:s,e:e,brk:brk,hard:hard,nl:nl});}
  return out;}

function specAt(tk,i,b){var w=tk[i].w,n1=tk[i+1]&&!tk[i].brk?tk[i+1].w:null,n2=n1!==null&&tk[i+2]&&!tk[i+1].brk?tk[i+2].w:null,n3=n2!==null&&tk[i+3]&&!tk[i+2].brk?tk[i+3].w:null,m,x,r;
  function R(a,e){return {R:[a,e||a]};}
  if(w==='ensi'&&(n1==='viikolla'||(n1==='viikon'&&n2==='aikana'))){x=addDays(b,((1-b.getDay()+7)%7)||7);return {n:n1==='viikolla'?2:3,sp:R(x,addDays(x,6))};}
  if((w==='tällä'&&n1==='viikolla')||(w==='tämän'&&n1==='viikon'&&n2==='aikana'))return {n:w==='tällä'?2:3,sp:R(b,addDays(b,(7-b.getDay())%7))};
  if((w==='ensi'&&n1==='kuussa')||(w==='ensi'&&n1==='kuun'&&n2==='aikana'))return {n:n1==='kuussa'?2:3,sp:R(new Date(b.getFullYear(),b.getMonth()+1,1),new Date(b.getFullYear(),b.getMonth()+2,0))};
  if((w==='tässä'&&n1==='kuussa')||(w==='tämän'&&n1==='kuun'&&n2==='aikana'))return {n:w==='tässä'?2:3,sp:R(b,new Date(b.getFullYear(),b.getMonth()+1,0))};
  if(w==='kuun'&&n1==='viimeinen'&&n2==='viikko')return {n:3,sp:{mon:'lw'}};
  if(w==='kuun'&&(n1==='viimeiset'||n1==='viimeisenä'||n1==='viimeisinä')){if(n2&&(m=/^(\d+)pv$/.exec(n2)))return {n:3,sp:{mon:+m[1]}};if(n2&&/^\d+$/.test(n2)&&(n3==='pv'||n3==='päivää'))return {n:4,sp:{mon:+n2}};}
  var num=null,k=0;if(/^\d+$/.test(w)){num=+w;k=1;}else if(NUMW[w]){num=NUMW[w];k=1;}
  var u=k?n1:w,rel=k?n2:n1;
  if(/^(päivän|vuorokauden|viikon|kuukauden|kuun)$/.test(u||'')&&/^(sisällä|sisään|aikana|päästä|kuluttua)$/.test(rel||'')){var nn=num||1,end;
    end=(u==='kuukauden'||u==='kuun')?new Date(b.getFullYear(),b.getMonth()+nn,b.getDate()):addDays(b,u==='viikon'?7*nn:nn);
    return {n:k+2,sp:(rel==='päästä'||rel==='kuluttua')?R(end):R(b,end)};}
  if(w==='joka'){var ev=1,j=1;if(n1&&EVERYW[n1]){ev=EVERYW[n1];j=2;}var ww=tk[i+j]&&(j===1||!tk[i+1].brk)?wdOf(tk[i+j].w):null;if(ww)return {n:j+1,sp:{wd:ww.d,rec:true,every:ev}};}
  if((w==='klo'||w==='kello')&&n1&&(x=timeOf(n1.replace(/\.$/,''))))return {n:2,sp:{time:x}};
  if((m=/^(?:klo|kello)(\d.*)$/.exec(w))&&(x=timeOf(m[1].replace(/\.$/,''))))return {n:1,sp:{time:x}};
  if(n1&&/^[-–—]$/.test(n1)&&n2&&(r=rangeOf(w,n2,b)))return {n:3,sp:R(r[0],r[1])};
  if((m=/^(.+?)[-–—](.+)$/.exec(w))&&(r=rangeOf(m[1],m[2],b)))return {n:1,sp:R(r[0],r[1])};
  if((x=oneDate(w,b)))return {n:1,sp:R(x.x)};
  if((m=/^(\d{1,2})\/(\d{4}|\d{2})$/.exec(w))&&+m[1]>=1&&+m[1]<=12){var y=yr(m[2]);return {n:1,sp:R(new Date(y,+m[1]-1,1),new Date(y,+m[1],0))};}
  /* 1.93 (Emil 26.10.2026): kuukauden nimi (marraskuun 1., 1. marraskuuta), viikko välilyönnillä (vk 50, viikko 50) ja pe:nä */
  if((m=/^(tammi|helmi|maalis|huhti|touko|kesä|heinä|elo|syys|loka|marras|joulu)kuun$/.exec(w))&&n1&&(r=/^(\d{1,2})\.?$/.exec(n1))&&(x=dayNoYear(b,MONP.indexOf(m[1])+1,+r[1])))return {n:2,sp:R(x)};
  if((m=/^(\d{1,2})\.$/.exec(w))&&n1&&(r=/^(tammi|helmi|maalis|huhti|touko|kesä|heinä|elo|syys|loka|marras|joulu)kuuta$/.exec(n1))&&(x=dayNoYear(b,MONP.indexOf(r[1])+1,+m[1])))return {n:2,sp:R(x)};
  if(/^(vk|viikko|viikon|viikolle|viikkoon)$/.test(w)&&n1&&/^\d{1,2}$/.test(n1)&&+n1>=1&&+n1<=53&&((n2&&(RB_S[n2]||RB_E[n2]))||(i>0&&(RB_S[tk[i-1].w]||RB_E[tk[i-1].w])))){x=isoWeek(b.getFullYear(),+n1);if(addDays(x,6)<b)x=isoWeek(b.getFullYear()+1,+n1);return {n:2,sp:R(x,addDays(x,6))};}
  if((m=/^(ma|ti|ke|to|pe|la|su):(nä|na|n|stä|sta|hin|lle|ksi)$/.exec(w)))return {n:1,sp:{wd:WDA.indexOf(m[1])}};
  if((m=/^vk(\d{1,2})$/.exec(w))&&+m[1]>=1&&+m[1]<=53){x=isoWeek(b.getFullYear(),+m[1]);if(addDays(x,6)<b)x=isoWeek(b.getFullYear()+1,+m[1]);return {n:1,sp:R(x,addDays(x,6))};}
  if(w==='eilen')return {n:1,sp:R(addDays(b,-1))};if(w==='tänään')return {n:1,sp:R(b)};if(w==='huomenna')return {n:1,sp:R(addDays(b,1))};if(w==='ylihuomenna')return {n:1,sp:R(addDays(b,2))};
  if((x=wdOf(w)))return {n:1,sp:{wd:x.d,rec:x.sin}};
  if(WDA.indexOf(w)>=0)return {n:1,sp:{wd:WDA.indexOf(w),abbr:true}}; // ma–su kelpaa vain toisen osan vieressä (parseDates)
  return null;}

function occursOn(o,iso){if(o.R&&(iso<o.R[0]||iso>o.R[1]))return false;if(!o.R&&o.from&&iso<o.from)return false;
  var d=fromIso(iso);if(o.wds&&o.wds.length&&o.wds.indexOf(d.getDay())<0)return false;
  if(o.every>1){var diff=Math.round((d-fromIso(o.anchor))/864e5);if(diff<0||Math.round(diff/7)%o.every)return false;}
  if(o.mon){var dim=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    if(o.mon==='lw'){var last=new Date(d.getFullYear(),d.getMonth(),dim),L=dim-last.getDay();if(d.getDate()>L||d.getDate()<L-6)return false;}
    else if(d.getDate()<=dim-o.mon)return false;}
  return true;}

function plain(o){return o.R&&!(o.wds&&o.wds.length)&&!o.mon;}

var RB_S={'alkaen':1,'lähtien':1},RB_E={'päättyen':1,'saakka':1,'asti':1},RB_F={'ja':1,'sekä':1};

function recBounds(out,tk,b,text){var drop={},mk={};
  function chunkAt(k,end){for(var q=0;q<out.length;q++){var P=out[q];if(!drop[q]&&(end?P.i1:P.i0)===k&&P.R&&plain(P)&&P.i0!==undefined)return q;}return -1;}
  function filler(w){return RB_S[w]||RB_E[w]||RB_F[w];}
  out.forEach(function(o,oi){if(drop[oi]||plain(o)||o.R||o.i0===undefined)return;var C=[],j,q;
    for(j=o.i1+1;j<tk.length;){if(tk[j-1].hard||tk[j].nl)break;if(filler(tk[j].w)){j++;continue;}q=chunkAt(j,false);if(q<0)break;C.push(q);j=out[q].i1+1;}
    for(j=o.i0-1;j>=0;){if(tk[j].hard||tk[j+1].nl)break;if(filler(tk[j].w)){j--;continue;}q=chunkAt(j,true);if(q<0)break;C.push(q);j=out[q].i0-1;}
    C.sort(function(x,y){return out[x].i0-out[y].i0;});var st=null,en=null,S=o.s,E=o.e;
    C.forEach(function(q){var P=out[q],bi=P.i0-1,ai=P.i1+1,bw=bi>=0&&!mk[bi]&&!tk[bi].hard&&!tk[P.i0].nl?tk[bi].w:'',aw=ai<tk.length&&!tk[P.i1].hard&&!tk[ai].nl?tk[ai].w:'',k='';
      if(RB_S[bw]||RB_E[bw]){k=RB_S[bw]?'s':'e';mk[bi]=1;}else if(RB_S[aw]||RB_E[aw]){k=RB_S[aw]?'s':'e';mk[ai]=1;}
      if(!k)return;if(k==='s'&&st===null)st=P.R[0];else if(k==='e'&&en===null)en=P.R[1];else return;drop[q]=1;
      S=Math.min(S,P.s,bi>=0&&mk[bi]?tk[bi].s:P.s);E=Math.max(E,P.e,ai<tk.length&&mk[ai]?tk[ai].e:P.e);});
    var a=st||o.from||isoD(b),e=en||(fromIso(a).getFullYear()+'-12-31');if(e<a)return;
    o.R=[a,e];delete o.from;if(en)o.end=1;else o.dflt=1;if(st)o.st=1;o.s=S;o.e=E;o.src=text.slice(S,E);if(o.every>1)o.anchor=nextOcc({R:o.R,wds:o.wds,mon:o.mon},a);o.a=nextOcc(o,a);if(!o.a){drop[oi]=1;return;}o.b=lastOcc(o);o.rec=true;});
  return out.filter(function(o,i){return !drop[i];});}

function nextOcc(o,from){var st=from;if(o.R&&o.R[0]>st)st=o.R[0];if(!o.R&&o.from&&o.from>st)st=o.from;
  if(plain(o))return st<=o.R[1]?st:null;
  var d=fromIso(st),lim=o.R?o.R[1]:isoD(addDays(d,800));
  for(var k=0;k<800;k++){var s=isoD(d);if(s>lim)return null;if(occursOn(o,s))return s;d=addDays(d,1);}return null;}

function lastOcc(o){if(!o.R)return null;var d=fromIso(o.R[1]);for(var k=0;k<800;k++){var s=isoD(d);if(s<o.R[0])return null;if(occursOn(o,s))return s;d=addDays(d,-1);}return null;}

function timePast(t,nm){if(!t||nm===null||nm===undefined)return false;var p=function(x){var q=String(x).split(':');return (+q[0])*60+(+q[1]||0);};return (t.e?p(t.e):p(t.s))<=nm;}

function finishChunk(c,b,text,nm){var bi=isoD(b),o={s:c.s,e:c.e,src:text.slice(c.s,c.e)},past=timePast(c.time,nm);
  if(c.R)o.R=[isoD(c.R[0]),isoD(c.R[1])];if(c.time){o.time=c.time;o.ts=c.ts;o.te=c.te;}if(c.mon)o.mon=c.mon;
  if(c.wds.length){o.wds=c.wds;var rec=c.rec||c.every>1;
    if(!rec&&!c.R&&!c.mon){var best=null;c.wds.forEach(function(d){var k=(d-b.getDay()+7)%7;if(k===0&&past)k=7;var x=addDays(b,k);if(!best||x<best)best=x;});o.R=[isoD(best),isoD(best)];delete o.wds;}
    else if(c.every>1){o.every=c.every;}}
  if(!o.R&&!o.wds&&!o.mon){if(past)bi=isoD(addDays(b,1));o.R=[bi,bi];o.bare=true;} // pelkkä kellonaika: pohjapäivä, mennyt huomenna
  if(!o.R)o.from=bi;
  if(o.every>1)o.anchor=nextOcc({R:o.R,from:o.from,wds:o.wds,mon:o.mon},o.R?o.R[0]:bi);
  o.a=nextOcc(o,o.R?o.R[0]:bi);if(!o.a)return null;
  o.b=o.R?(plain(o)?o.R[1]:lastOcc(o)):null;o.rec=!plain(o)&&!(o.R&&o.a===o.b);
  return o;}

var PDC=new Map();

function pdClone(v){if(Array.isArray(v))return v.map(pdClone);if(v&&typeof v==='object'){if(v instanceof Date)return new Date(v.getTime());var o={};for(var k in v)if(Object.prototype.hasOwnProperty.call(v,k))o[k]=pdClone(v[k]);return o;}return v;}

function parseDates(text,base,nl){if(!(base instanceof Date)||isNaN(base.getTime()))return parseDates0(text,base,nl);var k=String(text==null?'':text)+'\u0001'+base.getTime()+'\u0001'+(nl&&nl.length?JSON.stringify(nl):'');
  var c=PDC.get(k);if(!c){c=parseDates0(text,base,nl);if(PDC.size>4000)PDC.clear();PDC.set(k,c);}return pdClone(c);}

function parseDates0(text,base,nl){var SP=sepParts(text);if(!SP)return parseDates1(text,base,nl);var out=[];
  SP.forEach(function(p){parseDates1(p.t,base,nl).forEach(function(o){['s','e','ts','te'].forEach(function(k){if(o[k]!==undefined)o[k]+=p.s;});out.push(o);});});
  return out.sort(function(x,y){return x.a<y.a?-1:x.a>y.a?1:0;});}

function parseDates1(text,base,nl){var bd=base||new Date(),b=dayOf(bd),nm=isNaN(bd.getTime())?null:bd.getHours()*60+bd.getMinutes(),tk=tokensOf(text),out=[],c=null,i=0;text=String(text||'');
  /* Useita kellonaikoja samalle päivälle (Emil 22.10.2026): ”pe klo 10 ja klo 14” = kaksi ajankohtaa perjantaille. Pelkkä kellonaika
     saa edellisen yhden päivän ajankohdan päivän, myös seuraavilla riveillä ja lauseissa (1.39: niin monta kuin tekstissä on),
     kunnes tulee uusi päivä. */
  var pd=null,tt=-1;
  /* Kellonajan perässä pilkulla tai ja-sanalla jatkuva aika ilman klo-sanaa (1.39): ”klo 9–10, 11–12” ja ”klo 9 ja 10”.
     Pilkun jälkeen vain väli tai minuutit (”klo 9, 3 kertaa” ei ole aika). */
  function chainT(j){var t=tk[j];if(tt<0||!t||t.nl||!/^\d/.test(t.w))return null;var w=t.w;
    if(j===tt){if(!/[-–.:]/.test(w))return null;return timeOf(w);}
    if(j===tt+1&&/^(ja|sekä|tai)$/i.test(tk[tt].w)&&!tk[tt].nl)return timeOf(w);return null;}
  function close(){if(c){if(c.time&&!c.R&&!c.wds.length&&!c.mon&&pd){c.R=pd.R;c.wds=pd.wds.slice();c.rec=pd.rec;c.every=pd.every;if(pd.mon)c.mon=pd.mon;}
      if((c.R&&c.R[0]===c.R[1])||c.wds.length)pd={R:c.R,wds:c.wds.slice(),rec:c.rec,every:c.every,mon:c.mon};var o=finishChunk(c,b,text,nm);if(o){o.i0=c.i0;o.i1=c.i1;out.push(o);}}c=null;}
  /* Kellonaika ilman klo-sanaa (Emil 22.10.2026): numero tai väli heti päivää tarkoittavan ilmauksen perässä pelkällä välilyönnillä
     (torstaina 22-23, 24.10. 9.30) on kellonaika, jos se on kelvollinen 24 tunnin aika. Pilkku tai piste välissä estää. */
  function bareT(j){var t=tk[j];return j>0&&t&&!t.nl&&!tk[j-1].brk&&/^\d/.test(t.w)?timeOf(t.w):null;}
  while(i<tk.length){if(tk[i].nl)close();var r=specAt(tk,i,b),x;
    if(!r&&c&&!c.time&&(c.R||c.wds.length)&&(x=bareT(i)))r={n:1,sp:{time:x}};
    if(!r&&(!c||c.time)&&(x=chainT(i)))r={n:1,sp:{time:x}};
    if(r&&r.sp.abbr&&!c){var nx=!tk[i].hard&&tk[i+1]&&!tk[i+1].nl?specAt(tk,i+1,b):null;if(!nx&&bareT(i+1))nx={sp:{}};if(!nx||nx.sp.abbr)r=null;}
    if(!r){close();i++;continue;}
    var sp=r.sp,last=tk[i+r.n-1];
    if(c&&((sp.R&&c.R)||(sp.time&&c.time)||(sp.mon&&c.mon)||(sp.wd!==undefined&&c.time&&i>0&&/\.$/.test(tk[i-1].w))))close();
    /* 1.93: toistuva viikonpäivä ja yksittäinen päivä eivät yhdisty (perjantaisin 5.12. asti = raja, ei ajankohta) */
    var bnd=!!(sp.R&&((tk[i+r.n]&&!last.hard&&(RB_S[tk[i+r.n].w]||RB_E[tk[i+r.n].w]))||(i>0&&(RB_S[tk[i-1].w]||RB_E[tk[i-1].w]))));
    if(c&&((sp.rec&&c.R&&(+c.R[0]===+c.R[1]||c.bnd))||(sp.R&&(bnd||+sp.R[0]===+sp.R[1])&&(c.rec||c.every>1))))close();
    if(!c)c={s:tk[i].s,e:last.e,wds:[],every:1,rec:false,i0:i,bnd:bnd};c.i1=i+r.n-1;
    if(sp.R)c.R=sp.R;if(sp.time){c.time=sp.time;c.ts=tk[i].s;c.te=last.e;}if(sp.mon)c.mon=sp.mon;
    if(sp.wd!==undefined){if(c.wds.indexOf(sp.wd)<0)c.wds.push(sp.wd);if(sp.rec)c.rec=true;if(sp.every>1)c.every=sp.every;}
    c.e=last.e;i+=r.n;if(sp.time)tt=last.hard?-1:i;if(last.hard)close();}
  close();out=recBounds(out,tk,b,text);
  /* Puretut aikalinkit (Emil 23.10.2026, 1.52): N.nl:n kohdat ovat tavallista tekstiä, kunnes niitä muokataan */
  if(nl&&nl.length){var NR=nlSpans(text,nl);out=out.filter(function(o){if(o.s===undefined)return true;var a=o.ts!==undefined?Math.min(o.s,o.ts):o.s,e=o.te!==undefined?Math.max(o.e,o.te):o.e;return !NR.some(function(r){return a<r.e&&r.s<e;});});}
  return out.sort(function(x,y){return x.a<y.a?-1:x.a>y.a?1:0;});}

function relSpans(text,objs,all){var out=[];text=String(text||'');
  (objs||[]).forEach(function(o){if(o.s===undefined||o.bare||o.rec||!o.R||o.mon||o.a!==o.b)return;var x=/\d{1,2}\.\d{1,2}\.|\d{1,2}\.\d{1,2}\b|vk\d/i.test(String(o.src||''));if(x&&!all)return;
    var s=-1,e=-1;tokensOf(text.slice(o.s,o.e)).forEach(function(t){var ts=o.s+t.s,te=o.s+t.e;if(o.ts!==undefined&&ts>=o.ts&&te<=o.te)return;if(s<0)s=ts;e=te;});
    if(s>=0)out.push({s:s,e:e,w:text.slice(s,e),d:o.a,o:o,x:x});});
  return out;}

function relMatch(N,spans){var used={},out=[];(spans||[]).forEach(function(sp){var L=N.rel||[];for(var k=0;k<L.length;k++)if(!used[k]&&L[k].w===sp.w){used[k]=1;out.push({sp:sp,lock:L[k]});return;}});return out;}

function bareKey(o){return clean(String(o.src||'')).toLowerCase().replace(/[.,;:!?]+$/,'');}

function noteDates(N){if(N._ds)return N._ds.map(function(o){var c={};Object.keys(o).forEach(function(k){c[k]=o[k];});return c;});var source=N.text;
  if(/^paivat\/\d{4}\/\d{4}-\d\d-\d\d\.md$/.test(N.vp||'')){
    var active=false;
    source=String(source||'').split('\n').map(function(line,index){
      if(/^#{1,2}\s/.test(line))active=line.trim()==='## Pikakirjaukset';
      if((index===0&&line.trim()===N.vp.slice(-13,-3))||(active&&/^- klo \d\d\.\d\d · .+$/.test(line)))return line.replace(/\S/g,' ');
      return line;
    }).join('\n');
  }
  /* 0.88: säätimen aikaleimarivi "- 2026-11-24 klo 12.30 · teksti" on kirjaus, ei kalenterin ajankohta. */
  if(/^- \d{4}-\d\d-\d\d(?: klo \d\d\.\d\d)? · /m.test(source||''))source=String(source).replace(/^- \d{4}-\d\d-\d\d(?: klo \d\d\.\d\d)? · /gm,function(x){return x.replace(/\S/g,' ');});
  source=KAAVA.maskCells(source);
  /* 0.65: tekstimuuttujan !!…!! päivät ovat havainnon päiviä, eivät kalenterin ajankohtia */
  var d=parseDates(MUUTTUJA.mask(source,null,N.created),new Date(N.created||Date.now()),N.nl);
  if(N.rel&&N.rel.length)relMatch(N,relSpans(N.text,d,true)).forEach(function(m){var o=m.sp.o;o.R=[m.lock.d,m.lock.d];o.a=o.b=m.lock.d;o.locked=m.lock;});
  if(N.rg&&N.rg.length){var gu={};d.forEach(function(o){if(o.bare||o.rec||!o.R||o.a===o.b)return;var w=bareKey(o);for(var k=0;k<N.rg.length;k++)if(!gu[k]&&N.rg[k].w===w){gu[k]=1;o.R=[N.rg[k].a,N.rg[k].b];o.a=N.rg[k].a;o.b=N.rg[k].b;return;}});}
  if(N.bt&&N.bt.length){var bu={};d.forEach(function(o){if(!o.bare)return;var w=bareKey(o);for(var k=0;k<N.bt.length;k++)if(!bu[k]&&N.bt[k].w===w){bu[k]=1;o.R=[N.bt[k].d,N.bt[k].d];o.a=o.b=N.bt[k].d;return;}});}
  /* pelkkä kellonaika ja päivämääräkenttä: aika koskee kentän päivää */
  if(N.date)d.forEach(function(o){if(o.bare){o.R=[N.date,N.date];o.a=o.b=N.date;}});
  if(N.date&&!d.some(function(o){return plain(o)&&o.R[0]===N.date&&o.R[1]===N.date;}))d.push({R:[N.date,N.date],a:N.date,b:N.date,src:'päivämäärä'});
  /* Kellonaikakenttä (N.time) koskee ajankohtia, joilla ei ole omaa aikaa tekstissä */
  if(N.time&&N.time.s)d.forEach(function(o){if(!o.time)o.time={s:N.time.s,e:N.time.e||''};});
  /* Kalenterin +:sta liitetty kohta (Emil 22.10.2026): oma ajankohta tekstin aikojen lisäksi */
  if(N.pin&&N.date&&N.time&&N.time.s&&!d.some(function(o){return o.ts===undefined&&o.time&&o.R&&o.R[0]===N.date&&o.R[1]===N.date;}))
    d.push({R:[N.date,N.date],a:N.date,b:N.date,time:{s:N.time.s,e:N.time.e||''},src:'kalenterin kohta',pin:true});
  return d;}

function noteTitle(N){var t=String(N.text||'');parseDates(MUUTTUJA.mask(KAAVA.maskCells(t),null,N.created),new Date(N.created||Date.now()),N.nl).sort(function(a,b){return b.s-a.s;}).forEach(function(o){t=t.slice(0,o.s)+t.slice(o.e);});
  var l=t.split('\n').map(function(x){return clean(x).replace(/^[\s,.;:–-]+|[\s,;:–-]+$/g,'');}).filter(Boolean);return VAULT.mdPlain(l[0]||clean(String(N.text||'').split('\n')[0]));}

function mvAt(t,w,i){i=t.indexOf(w,i);while(i>=0&&(/[\p{L}\p{N}]/u.test(t.charAt(i-1)||' ')||/[\p{L}\p{N}]/u.test(t.charAt(i+w.length)||' ')))i=t.indexOf(w,i+1);return i;}

function nlSpans(t,nl){t=String(t||'');var out=[],used={};(nl||[]).forEach(function(m){var i=mvAt(t,m.w,0);while(i>=0&&used[i])i=mvAt(t,m.w,i+1);if(i<0)return;used[i]=1;out.push({s:i,e:i+m.w.length,m:m});});return out;}

function nextDate(N,today){var best=null;noteDates(N).forEach(function(o){var k=nextOcc(o,today);if(k&&(!best||k<best.k))best={k:k,o:o,a:o.a,b:o.b};});return best;}

function fiDate(iso){var p=String(iso).split('-');return (+p[2])+'.'+(+p[1])+'.'+p[0];}

function noteTagKey(value){
  var key=String(value||'').trim().replace(/^['"]|['"]$/g,'').replace(/^#/,'').normalize('NFC').toLocaleLowerCase('fi');
  return /^[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:-[\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*$/u.test(key)&&/\p{L}/u.test(key)?key:'';
}

var noteTagCache=new WeakMap();

function noteTags(note){
  var fm=VAULT.fmGet(note.vfm,'tagit'),cached=noteTagCache.get(note);
  if(cached&&cached.text===note.text&&cached.created===note.created&&cached.fm===fm)return cached.tags.slice();
  var tags=new Set();
  var pattern=/(^|[^\p{L}\p{N}\p{M}#_/@&=-])#([\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:-[\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*)(?![\p{L}\p{N}\p{M}_-])/gu,hit;
  function add(value){var tag=noteTagKey(value);if(tag)tags.add(tag);}
  if(String(note.text||'').includes('#')){
    var text=MUUTTUJA.maskModern(KAAVA.maskCells(note.text),note.created).replace(/```[\s\S]*?(?:```|$)|`[^`\n]*`/g,' ');
    while((hit=pattern.exec(text)))add(hit[2]);
  }
  if(/^\[.*\]$/.test(fm))fm.slice(1,-1).split(',').forEach(add);
  var values=Array.from(tags);
  noteTagCache.set(note,{text:note.text,created:note.created,fm:fm,tags:values});
  return values.slice();
}

var KAAVA=(function(){
  var cmp=new Set(['=','==','!=','<>','≠','<','>','<=','>=','≤','≥']);
  var groups=new Set(['SUMMA','KESKIARVO','MÄÄRÄ','MIN','MAX','MEDIAANI','KESKIHAJONTA']);
  /* 0.101 (suunnitelman 21.7): rivin muuttujat. Samat arvot kuin Muistion vastaavissa sarakkeissa, ja ne voittavat samannimisen kentän. */
  var ROW=new Set(['otsikko','tunnisteet','kansio','luotu','ajankohta']);
  var number=/^[+-]?\d+(?:[.,]\d+)?$/;
  function key(value){return String(value||'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('fi');}
  function fail(code){throw {code:code};}
  function optNumber(x){
    var n=typeof x==='number'?x:number.test(x)?Number(String(x).replace(',','.')):NaN;
    return Number.isFinite(n)?n:null;
  }
  function numeric(x){var n=optNumber(x);if(n===null)fail('#ARVO!');return n;}
  function finite(n){if(!Number.isFinite(n))fail('#ARVO!');return n;}
  /* 0.101: päivä kaavassa. ISO 2026-11-30 (kellonaika saa seurata) tai suomalainen 30.11.2026 / 30.11.26. Päivänumero UTC:nä, jottei kesäaika siirrä. */
  function dayNumber(x){
    if(typeof x!=='string')return null;
    var s=x.trim(),m=/^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/.exec(s),y,mo,d;
    if(m){y=+m[1];mo=+m[2];d=+m[3];}
    else if((m=/^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})$/.exec(s))){d=+m[1];mo=+m[2];y=m[3].length===2?2000+Number(m[3]):+m[3];}
    else return null;
    var t=Date.UTC(y,mo-1,d),c=new Date(t);
    return c.getUTCFullYear()===y&&c.getUTCMonth()===mo-1&&c.getUTCDate()===d?Math.round(t/864e5):null;
  }
  function textOf(v){return v==null?'':typeof v==='boolean'?(v?'kyllä':'ei'):typeof v==='number'?String(v).replace('.',','):String(v);}
  function tokens(source,visit){
    /* 0.101: iPhonen älylainausmerkit “ ” „ käyvät tavallisina. Sama pituus, joten paikat (fillDown, remap) pysyvät. */
    var end=String(source||'').replace(/[“”„]/g,'"').trimEnd(),text=end.trimStart().replace(/^=(?!=)\s*/,''),out=[],match;
    if(text.length>4096)fail('#KAAVA!');
    var identifier='[\\p{L}_][\\p{L}\\p{N}_]*(?:-[\\p{L}_][\\p{L}\\p{N}_]*)*';
    var quoted='"(?:[^"\\\\\\r\\n]|\\\\["\\\\])*"';
    var reference=new RegExp('^\\[\\[([^\\[\\]\\r\\n]+)\\]\\]\\.('+quoted+'|'+identifier+'(?:[ \\t]+'+identifier+')*)','u');
    var dotted=new RegExp('^('+quoted+'|'+identifier+')\\.('+quoted+'|'+identifier+')','u');
    function unquote(name){return name[0]==='"'?name.slice(1,-1).replace(/\\(["\\])/g,'$1'):name;}
    while(text&&(text=text.trimStart())){
      if(out.length>=512)fail('#KAAVA!');
      if((match=/^\[\[([^\[\]\r\n]+)\]\]!([A-Z]+[1-9]\d*)(?::([A-Z]+[1-9]\d*))?/i.exec(text))){
        out.push({type:'cell',sheet:match[1].trim(),from:match[2],to:match[3]});
      }else if((match=/^([A-Z]+[1-9]\d*):([A-Z]+[1-9]\d*)/i.exec(text))){
        out.push({type:'cell',from:match[1],to:match[2]});
      }else if((match=reference.exec(text))){
        out.push({type:'ref',note:key(match[1]),name:key(unquote(match[2]))});
      }else if((match=dotted.exec(text))){
        out.push({type:'observationSet',subject:unquote(match[1]),variable:unquote(match[2])});
      }else if((match=/^\[\[([^\[\]\r\n]+)\]\]/.exec(text))){
        out.push({type:'note',name:key(match[1])});
      }else if((match=/^"((?:[^"\\\r\n]|\\["\\])*)"/.exec(text))){
        out.push({type:'value',value:match[1].replace(/\\(["\\])/g,'$1')});
      }else if((match=/^\d+(?:[.,]\d+)?/.exec(text))){
        out.push({type:'value',value:numeric(match[0])});
      }else if((match=/^[\p{L}_][\p{L}\p{N}_]*(?:-[\p{L}_][\p{L}\p{N}_]*)*/u.exec(text))){
        out.push({type:'name',name:key(match[0])});
      }else if((match=/^(>=|<=|!=|<>|==|[=<>≥≤≠+\-−*×/÷();])/.exec(text))){
        out.push({type:'symbol',value:({'−':'-','×':'*','÷':'/'}[match[0]]||match[0])});
      }else fail('#KAAVA!');
      if(visit)visit(out[out.length-1],match,end.length-text.length,text.slice(match[0].length));
      text=text.slice(match[0].length);
    }
    return out;
  }
  function parse(input,visit){
    var raw=String(input||'').replace(/[“”„]/g,'"').trim().replace(/^=(?!=)\s*/,'');
    if(/^(?:JOS[ \t]+(?![ \t]*\()|MUUTEN[ \t]*:)/iu.test(raw)){
      if(visit||raw.length>4096)fail('#KAAVA!');
      var rules=[],otherwise=null;
      for(var line of raw.split(/\r?\n/)){
        if(!line.trim())continue;
        if(otherwise)fail('#EHTO!');
        var parts=splitOutside(line.trim(),':'),condition=parts.shift(),answer=parts.join(':').trim();
        if(!answer)fail('#EHTO!');
        if(/^MUUTEN$/iu.test(condition.trim()))otherwise=parse(answer);
        else if(/^JOS\s+\S/iu.test(condition))rules.push({condition:parse(condition.replace(/^JOS\s+/iu,'')),value:parse(answer)});
        else fail('#EHTO!');
      }
      if(!rules.length)fail('#EHTO!');
      return {type:'rules',rules:rules,otherwise:otherwise};
    }
    var t=tokens(input,visit),pos=0;
    function take(symbol){
      if(t[pos]&&t[pos].type==='symbol'&&t[pos].value===symbol){pos++;return true;}
      return false;
    }
    function requireSymbol(s){if(!take(s))fail('#KAAVA!');}
    function atom(){
      if(take('-'))return {type:'neg',value:atom()};
      if(take('+'))return {type:'pos',value:atom()};
      if(take('(')){var value=compare();requireSymbol(')');return value;}
      var item=t[pos++];
      if(!item||item.type==='symbol')fail('#KAAVA!');
      if(item.type!=='name'||!take('('))return item;
      var args=[];
      if(!take(')')){
        do{args.push(compare());}while(take(';'));
        requireSymbol(')');
      }
      return {type:'call',name:item.name.toLocaleUpperCase('fi'),args:args};
    }
    function level(next,allowed){
      return function(){
        var a=next();
        while(t[pos]&&t[pos].type==='symbol'&&allowed.indexOf(t[pos].value)>=0){
          var op=t[pos++].value;a={type:'binary',op:op,left:a,right:next()};
        }
        return a;
      };
    }
    var term=level(atom,['*','/']),sum=level(term,['+','-']);
    function compare(){
      var left=sum();
      if(t[pos]&&t[pos].type==='symbol'&&cmp.has(t[pos].value)){
        return {type:'compare',op:t[pos++].value,left:left,right:sum()};
      }
      return left;
    }
    var result=compare();
    if(pos!==t.length)fail('#KAAVA!');
    return result;
  }
  function allowedFields(text){
    var lines=String(text||'').split(/\r?\n/),active=false,fields=new Set();
    lines.forEach(function(line){
      /* 0.33: vaultin ohjeessa otsikko on ### ja rivi ilman lihavointia; hyväksytään molemmat */
      if(/^#{1,3}\s/.test(line))active=/^#{2,3} Omat kentät(?:\s*\(|\s*$)/.test(line);
      if(active&&/^-\s+(?:\*\*)?Sovitut kentät:(?:\*\*)?/.test(line)){
        var listed=line.replace(/^-\s+(?:\*\*)?Sovitut kentät:(?:\*\*)?/,'');
        Array.from(listed.matchAll(/`([a-z][a-z0-9_-]*)`/g)).forEach(function(m){fields.add(m[1]);});
      }
    });
    return fields;
  }
  function control(line){
    var m=/^[ \t]*\{(liukusäädin|painike):[ \t]*(.*?)\}[ \t]*$/iu.exec(line.replace(/[“”„]/g,'"'));
    if(!m)return null;
    var segments=m[2].match(/(?:[^;"\\]|"(?:[^"\\]|\\.)*")+/g)||[],raw=segments.shift()?.trim()||'';
    function read(text){try{return text[0]==='"'?JSON.parse(text):text;}catch(e){return '';}}
    var label=read(raw),options=Object.create(null);
    for(var segment of segments){
      var part=/^\s*([\p{L}]+)\s*=\s*(.*?)\s*$/u.exec(segment);
      if(!part||Object.hasOwn(options,key(part[1])))return {error:'Tarkista säätimen määritykset.'};
      options[key(part[1])]=read(part[2]);
    }
    if(typeof label!=='string'||!label)return {error:'Anna säätimelle nimi.'};
    var type=key(m[1]),slider=type==='liukusäädin',name=key(label);
    if(slider&&!/^[\p{L}_][\p{L}\p{N}_-]*$/u.test(name))return {error:'Anna liukusäätimelle nimi ilman välilyöntejä.'};
    var permitted=slider?['muuttuja','kohde','min','max','askel','alku','tallenna']:['muuttuja','kohde','arvo'];
    if(Object.keys(options).some(function(k){return !permitted.includes(k);}))return {error:'Säätimessä on tuntematon asetus.'};
    var variable=options.muuttuja||label,subject=options.kohde||'';
    if(!MUUTTUJA.validName(variable)||subject&&!MUUTTUJA.validName(subject))return {error:'Tarkista muuttujan ja kohteen nimi.'};
    var c={type:type,name:name,label:label,variable:variable,subject:subject};
    if(slider){
      c.min=optNumber(options.min??'0');c.max=optNumber(options.max??'10');c.step=optNumber(options.askel??'1');
      if(options.tallenna!==undefined&&!['päivään','ei'].includes(options.tallenna))return {error:'Tarkista liukusäätimen tallennusasetus.'};
      c.persist=options.tallenna!=='ei';
      c.initial=options.alku===undefined?(c.persist?null:c.min):optNumber(options.alku);
      if(c.min===null||c.max===null||c.min>=c.max||!(c.step>0)||c.initial!==null&&(c.initial<c.min||c.initial>c.max)||options.alku!==undefined&&c.initial===null)
        return {error:'Tarkista liukusäätimen minimi, maksimi, askel ja alkuarvo.'};
    }else{
      c.value=options.arvo;
      if(c.value===undefined&&Object.keys(options).length)return {error:'Anna painikkeelle kirjattava arvo.'};
      if(c.value==='')return {error:'Painikkeen kirjattava arvo puuttuu.'};
    }
    return c;
  }
  function sliderFormula(c){
    return '='+ (c.subject?'HAVAINTO':'OMA_HAVAINTO')+'('+JSON.stringify(c.subject)+'; '+JSON.stringify(c.variable)+'; TÄNÄÄN(); VIIMEISIN)';
  }
  var inputKinds=new Set(['kytkin','valinta','lukukenttä','askellus','tarkistuslista','kokeilu']);
  function controlValue(c,value){
    if(c.type==='kytkin')return typeof value==='boolean';
    if(c.type==='valinta')return value===''&&!!c.emptyLabel||c.choices.includes(value);
    if(c.type==='tarkistuslista')return Array.isArray(value)&&new Set(value).size===value.length&&value.every(function(v){return c.choices.includes(v);});
    if(c.type==='lukukenttä'&&value==='')return true;
    return Number.isFinite(value)&&value>=c.min&&value<=c.max;
  }
  function controlToken(name,today){
    var hash=2166136261;
    for(var ch of name)hash=Math.imul(hash^ch.codePointAt(0),16777619);
    return 'muistion-saadin-'+(hash>>>0).toString(36)+'-'+today;
  }
  function inputControl(name,type,args){
    var error={error:'Tarkista säätimen nimi, valinnat ja asetukset.'},options=Object.create(null),choices=[];
    function literal(raw){
      var value=raw.trim();
      if(value.startsWith('"'))return JSON.parse(value);
      if(/^(?:true|false)$/i.test(value))return /^true$/i.test(value);
      return optNumber(value)??value;
    }
    try{
      for(var arg of args){
        if(!arg.trim()&&args.length===1)continue;
        var setting=/^\s*([\p{L}_]+)\s*=\s*([\s\S]+)$/u.exec(arg);
        if(!setting){choices.push(literal(arg));continue;}
        var k=key(setting[1]);if(Object.hasOwn(options,k))return error;
        options[k]=literal(setting[2]);
      }
      if(type==='kokeilu')return choices.length<=1&&!Object.keys(options).length?
        {type:type,label:choices[0]||'Kokeile arvoja'}:error;
      if(!name||!MUUTTUJA.validName(name))return error;
      var selectable=type==='valinta'||type==='tarkistuslista',numericInput=type==='lukukenttä'||type==='askellus';
      var keys=['otsikko','tallenna','alku'];
      if(type==='valinta')keys.push('tyhjä','esitys');
      if(numericInput)keys.push('min','max','askel','yksikkö');
      if(Object.keys(options).some(function(k){return !keys.includes(k);})||
        options.tallenna!==undefined&&!['päivään','ei'].includes(options.tallenna))return error;
      if(!selectable&&choices.length>1||selectable&&(!choices.length||choices.length>50||choices.some(function(v){return v===''||!['number','string','boolean'].includes(typeof v);})||
        new Set(choices.map(function(v){return textOf(v);})).size!==choices.length))return error;
      if(type==='tarkistuslista'&&choices.some(function(v){return typeof v!=='string';}))return error;
      var label=options.otsikko??(!selectable?choices[0]:undefined)??name;
      if(typeof label!=='string'||!label.trim())return error;
      var c={type:type,name:key(name),label:label,variable:name,subject:'',persist:options.tallenna==='päivään',choices:choices};
      if(type==='valinta'){
        c.emptyLabel=options.tyhjä||'';
        c.display=options.esitys??(choices.length+Number(!!c.emptyLabel)>3?'valikko':'napit');
        if(typeof c.emptyLabel!=='string'||!['valikko','napit'].includes(c.display))return error;
      }
      if(numericInput){
        c.min=options.min??(type==='askellus'?0:-1e9);
        c.max=options.max??1e9;c.step=options.askel??1;c.unit=options.yksikkö||'';
        if(![c.min,c.max,c.step].every(Number.isFinite)||c.min>=c.max||c.step<=0||typeof c.unit!=='string')return error;
        if(c.unit)c.variable+=' ('+c.unit+')';
      }
      c.initial=options.alku??(type==='kytkin'?false:type==='tarkistuslista'?[]:type==='valinta'?(c.emptyLabel?'':choices[0]):type==='askellus'?c.min:'');
      if(!controlValue(c,c.initial))return error;
      return c;
    }catch(e){return error;}
  }
  function inputAction(label,source,name){
    try{
      var title=JSON.parse(label),rule=parse(source);
      if(typeof title!=='string'||!title.trim()||rule.type!=='call'||!['KIRJAA','PÄIVITÄ'].includes(rule.name))return null;
      return {type:'painike',label:title,name:name?key(name):'',action:source};
    }catch(e){return null;}
  }
  /* Havainto ja kaava jakavat rajauksen. Sulut, merkkijonot ja wikilinkit
     solun sisällä eivät päätä solua, ja koodiesimerkit jäävät lukematta. */
  function cellSpans(text){
    text=String(text||'');
    if(!text.includes('((')&&!text.includes('{='))return [];
    var code=noteCodeRanges(text),out=[],pattern=/\(\(|\{=/g,m,c=0;
    while((m=pattern.exec(text))){
      while(code[c]&&code[c][1]<=m.index)c++;
      if(code[c]&&code[c][0]<=m.index){pattern.lastIndex=code[c][1];continue;}
      var legacy=m[0]==='{=',innerStart=m.index+(legacy?1:2),depth=0,inString=false,end=0,looseEnd=0;
      var lead=text.slice(innerStart,innerStart+256);
      var formula=/^\s*(?:(?:[\p{L}_][\p{L}\p{N}_ -]*?\s*:\s*)?(?:=|JOS\s|MUUTEN\s*:))/iu.test(lead);
      var limit=Math.min(text.length,innerStart+8192,code[c]?.[0]??Infinity);
      for(var i=innerStart;i<limit;i++){
        var ch=text[i];
        if((ch==='\r'||ch==='\n')&&(legacy||inString||!formula&&/^\r?\n[ \t]*\r?\n/.test(text.slice(i,i+64))))break;
        if(inString){
          if(ch==='\\'){i++;continue;}
          if(/["“”„]/.test(ch))inString=false;
          continue;
        }
        if(/["“”„]/.test(ch)){inString=true;continue;}
        if(legacy){if(ch==='}'){end=i+1;break;}continue;}
        if(ch==='['&&text[i+1]==='['){
          var link=/^\[\[[^\r\n]*?\]\]/.exec(text.slice(i,limit));
          if(link){i+=link[0].length-1;continue;}
        }
        if(ch==='('){
          if(!formula&&text[i+1]==='('&&looseEnd)break;
          depth++;
        }
        if(ch===')'){
          if(depth){
            if(!formula&&!looseEnd&&text[i+1]===')')looseEnd=i+2;
            depth--;
          }else if(text[i+1]===')'){end=i+2;break;}
        }
      }
      if(!end&&!formula)end=looseEnd;
      if(!end&&formula&&!legacy){
        var last=text.indexOf('\n',innerStart);if(last<0)last=text.length;
        var row=text.slice(innerStart,Math.min(last,limit)).trimEnd();
        if(row.endsWith('))')&&!row.includes('(('))end=innerStart+row.length;
      }
      if(!end)continue;
      var inner=text.slice(innerStart,end-(legacy?1:2)),parsed=legacy?{source:inner,name:''}:cell(inner);
      out.push(Object.assign({start:m.index,end:end,legacy:legacy},parsed));
      pattern.lastIndex=end;
    }
    return out;
  }
  function cell(inner){
    var raw=inner.trim(),named=/^([\p{L}_][\p{L}\p{N}_ -]*?)[ \t]*:[ \t]*(?==|\s*(?:JOS(?=\s)|MUUTEN(?=\s*:)))/iu.exec(raw);
    var name=named?named[1].trim():'',source=named?raw.slice(named[0].length).trim():raw;
    if(!source.startsWith('=')&&!/^(?:JOS\s|MUUTEN\s*:)/iu.test(source))return {};
    if(!source.startsWith('='))source='='+source;
    var c=/^=\s*([\p{L}]+)\s*\(([\s\S]*)\)\s*$/iu.exec(source);
    if(c&&inputKinds.has(key(c[1])))return {control:inputControl(name,key(c[1]),splitOutside(c[2],';'))};
    if(c&&!['liukusäädin','painike'].includes(key(c[1])))c=null;
    if(c){
      var segments=splitOutside(c[2],';'),first=segments[0].trim();
      if(key(c[1])==='painike'&&segments.length===2&&/^\s*(?:KIRJAA|PÄIVITÄ)\s*\(/iu.test(segments[1])){
        return {control:inputAction(first,segments[1].trim(),name)||{error:'Tarkista painikkeen kirjauskaava.'}};
      }
      var setting=/^[\p{L}]+\s*=/u.test(first);
      var args=name&&(setting||!first)?[JSON.stringify(name)].concat(first?segments:[]):segments;
      return {control:control('{'+c[1]+': '+args.join('; ')+'}')||{error:'Tarkista säätimen määritykset.'}};
    }
    return {name:name,source:source};
  }
  function splitOutside(text,separator){
    var out=[],start=0,match,depth=0,re=/"(?:[^"\\\r\n]|\\.)*"|\[\[[^\r\n]*?\]\]|[():;]/g;
    while((match=re.exec(text))){
      var token=match[0];
      if(token==='(')depth++;
      else if(token===')')depth--;
      else if(token===separator&&depth===0){out.push(text.slice(start,match.index));start=re.lastIndex;}
    }
    out.push(text.slice(start));return out;
  }
  function noteSpans(text){
    text=String(text||'');
    var blocks=[],inlines=[],at=0;
    if(!/\(\(|\{(?:=|liukusäädin:|painike:)/iu.test(text))return {blocks:blocks,inlines:inlines};
    var extracted=cellSpans(text);
    noteBodyLines(text,function(line,start,end){
      while(extracted[at]&&extracted[at].start<start)at++;
      var span=extracted[at],block;
      if(span&&span.start<=end&&(span.source||span.control)){
        var last=text.indexOf('\n',span.end);if(last<0)last=text.length;
        var lead=text.slice(start,span.start).trim(),tail=text.slice(span.end,last).trim();
        if(!tail&&(!lead||span.legacy&&/^([\p{L}_][\p{L}\p{N}_-]*)[ \t]*:$/u.test(lead))){
          block=span.control?{control:span.control}:{name:span.name||lead.replace(/:\s*$/,'').trim(),source:span.source};
          blocks.push(Object.assign({start:start,end:last},block));
          span.whole=true;
        }
      }
      if(!block){
        var old=control(line);
        if(old)blocks.push({start:start,end:end,control:old});
      }
    });
    extracted.forEach(function(span){if(span.source&&!span.whole)inlines.push(span);});
    return {blocks:blocks,inlines:inlines};
  }
  function block(line){
    var b=noteSpans(line).blocks[0];
    return b&&b.source?b:null;
  }
  function maskCells(text,wholeLinesOnly){
    text=String(text||'');
    var spans=noteSpans(text),all=wholeLinesOnly?spans.blocks:spans.blocks.concat(spans.inlines).sort(function(a,b){return a.start-b.start;});
    var from=0,out='';
    for(var b of all){
      if(b.start<from)continue;
      out+=text.slice(from,b.start)+text.slice(b.start,b.end).replace(/[^\r\n]/g,' ');from=b.end;
    }
    return from?out+text.slice(from):text;
  }
  function fields(note,allowed){
    var out=new Map();
    function add(name,value){
      if(!value||!value.trim())return;
      name=MUUTTUJA.key(name);
      if(!out.has(name))out.set(name,[]);
      out.get(name).push(value.trim());
    }
    (note.vfm||[]).forEach(function(line){
      var m=/^([A-Za-z][A-Za-z0-9_-]*):[ \t]*(.+)$/.exec(line);
      if(m&&m[1]!=='juuri')add(m[1],m[2]);
    });
    bodyFields(note.text,allowed).forEach(function(field){add(field.key,field.value);});
    var sliders=[],spans=noteSpans(note.text);
    spans.blocks.concat(spans.inlines).forEach(function(b){
      if(b.name)add(b.name,b.source);
      if(b.control?.type==='liukusäädin'&&b.control.persist!==false&&!b.control.error)sliders.push(b.control);
      if(b.control?.name&&(inputKinds.has(b.control.type)||b.control.type==='liukusäädin'&&b.control.persist===false)&&!b.control.error)add(b.control.name,'=SÄÄDINTILA('+JSON.stringify(b.control.name)+')');
    });
    sliders.forEach(function(c){if(!out.has(c.name))add(c.name,sliderFormula(c));});
    return out;
  }
  function bodyFields(text,allowed){
    var out=[],fenced='';
    maskCells(text,true).split(/\r?\n/).forEach(function(line,index){
      var fence=/^\s*(`{3,}|~{3,})/.exec(line);
      if(fence){
        if(!fenced)fenced=fence[1];else if(fence[1][0]===fenced[0]&&fence[1].length>=fenced.length)fenced='';
        return;
      }
      if(fenced)return;
      var m=/^[ \t]*(- klo \d\d\.\d\d · )?([a-z][a-z0-9_-]*):[ \t]*(.+)$/i.exec(line);
      if(m&&allowed.has(key(m[2])))out.push({key:key(m[2]),value:m[1]?m[3].replace(/(?:\s+#[^\s]+)+$/,''):m[3],index:index,timed:!!m[1]});
    });
    return out;
  }
  function compareValues(a,b,op){
    var x=optNumber(a),y=optNumber(b),numericPair=x!==null&&y!==null;
    if(numericPair){a=x;b=y;}
    else if(dayNumber(a)!==null&&dayNumber(b)!==null){a=dayNumber(a);b=dayNumber(b);}
    else if(['>','<','<=','>=','≤','≥'].indexOf(op)>=0)fail('#ARVO!');
    else if(typeof a==='string'&&typeof b==='string'){a=key(a);b=key(b);}
    if(op==='='||op==='==')return a===b;
    if(op==='!='||op==='<>'||op==='≠')return a!==b;
    if(op==='<')return a<b;
    if(op==='>')return a>b;
    if(op==='<='||op==='≤')return a<=b;
    return a>=b;
  }
  /* 0.81: run(lähde, muistiinpano, rivit) rajaa kaavan omat ryhmäfunktiot (SUMMA(kenttä) jne.) annettuihin riveihin, esim. näkymän
     riveihin. Muistiinpanojen kenttäkaavat lasketaan aina koko aineistosta, joten sama kenttä on sama arvo joka näkymässä. */
  function create(notes,allowed,readCell,opts){
    var data=new Map(),byName=new Map(),known=new Set(allowed),memo=new Map(),active=new Map(),scope=notes.slice(),group=null;
    var today=opts&&opts.today||isoD(new Date()),rowMemo=new Map(),observations=new Map(),used=null;
    var subjectGroups=new Map(),byTitle=null,embedding=new Map(),inputCache=new Map();
    var indexedNames=false,indexedFields=false,observationIndex=null,previewReads=null,preview=opts?.preview;
    var definitions=new Map();
    var resolve=opts?.resolve?function(kind,name){
      var cacheKey=kind+'\n'+name;
      if(!definitions.has(cacheKey))definitions.set(cacheKey,opts.resolve(kind,name));
      return definitions.get(cacheKey);
    }:undefined;
    preview?.values.forEach(function(_,k){known.add(k);});
    function keepReads(target,reads){if(target&&reads)reads.forEach(function(name){target.add(name);});}
    function isRow(note){return !!note&&!note.sheet;}
    function rowValue(n,name){
      if(!rowMemo.has(n))rowMemo.set(n,new Map());
      var cache=rowMemo.get(n),v='';
      if(cache.has(name))return cache.get(name);
      if(name==='otsikko')v=noteTitle(n)||'';
      else if(name==='kansio')v=n.vp?(n.vp.indexOf('/')>0?n.vp.replace(/\/[^/]*$/,''):''):'laite';
      else if(name==='tunnisteet')v=noteTags(n).join(', ');
      else if(name==='luotu')v=n.created&&VAULT.creationPrecision(n)?isoD(new Date(n.created)):'';
      else if(name==='ajankohta'){var next=nextDate(n,today);v=next?next.k:'';}
      cache.set(name,v);return v;
    }
    /* Ehtofunktioiden lempeä luku: puuttuva tai tuntematon kenttä on tyhjä, toistuva kenttä yhdistetään. */
    function soft(arg,note){
      try{
        if(arg.type==='name'&&!(note&&note.sheet&&/^[a-z]+[1-9]\d*$/.test(arg.name))&&!(ROW.has(arg.name)&&isRow(note)))
          return values(note,arg.name).map(textOf).filter(Boolean).join(' ');
        return textOf(evaluate(arg,note));
      }catch(e){if(e&&e.code==='#PUUTTUU')return '';throw e;}
    }
    function dateArg(v){
      if(v===''||v==null)fail('#PUUTTUU');
      var d=dayNumber(v);if(d===null)fail('#ARVO!');return d;
    }
    function rawFields(n){
      if(!data.has(n))data.set(n,fields(n,allowed));
      return data.get(n);
    }
    function indexFields(){
      if(indexedFields)return;
      indexedFields=true;
      scope.forEach(function(n){
        rawFields(n).forEach(function(raw,k){
          known.add(k);
          raw.filter(function(v){return /^=\s*RYHMÄ\s*\(/iu.test(v);}).forEach(function(v){
            var id=subjectKey(k);
            if(subjectGroups.has(id)){subjectGroups.set(id,null);return;}
            try{subjectGroups.set(id,{note:n,members:groupMembers(parse(v).args)});}
            catch(e){subjectGroups.set(id,null);}
          });
        });
      });
    }
    function hasKnown(name){
      if(known.has(name))return true;
      indexFields();
      return known.has(name);
    }
    function indexNames(){
      if(indexedNames)return;
      indexedNames=true;
      scope.forEach(function(n){
        if(!n.vp)return;
        var path=key(n.vp.replace(/\.md$/i,'')),base=path.split('/').pop();
        [path].concat(base===path?[]:[base]).forEach(function(name){
          if(!byName.has(name))byName.set(name,[]);
          byName.get(name).push(n);
        });
      });
    }
    function findNote(name,missing){
      indexNames();
      var files=byName.get(name.replace(/\.md$/i,''));
      if(!files){
        if(!byTitle){
          byTitle=new Map();
          scope.forEach(function(n){
            var title=key(noteTitle(n));
            if(!title)return;
            if(!byTitle.has(title))byTitle.set(title,[]);
            byTitle.get(title).push(n);
          });
        }
        files=byTitle.get(name);
      }
      if(!files?.length)fail(missing||'#VIITTAUS!');
      if(files.length!==1)fail('#MONTA VIITETTÄ!');
      return files[0];
    }
    function subjectKey(name){
      return resolve?resolve('subjects',name).key:MUUTTUJA.key(name);
    }
    function groupMembers(args){
      if(!args?.length||args.some(function(a){return a.type!=='name'&&(a.type!=='value'||typeof a.value!=='string')||!MUUTTUJA.validName(a.name??a.value);}))
        fail('#RYHMÄ!');
      return args.map(function(a){return a.name??a.value;});
    }
    function subjects(name){
      indexFields();
      var members=new Set(),visiting=new Set(),done=new Set();
      function expand(id){
        if(!subjectGroups.has(id)){members.add(id);return;}
        if(visiting.has(id)||visiting.size>128)fail('#KEHÄ');
        if(done.has(id))return;
        var group=subjectGroups.get(id);
        if(!group)fail('#RYHMÄ!');
        if(used)used.add({n:group.note});
        visiting.add(id);
        group.members.forEach(function(member){expand(subjectKey(member));});
        visiting.delete(id);done.add(id);
      }
      expand(subjectKey(name));
      return members;
    }
    function inputState(note,name){
      if(!note)fail('#PUUTTUU');
      if(note===preview?.note&&previewReads)previewReads.add(name);
      if(!inputCache.has(note)){
        var registry=new Map();
        noteSpans(note.text).blocks.forEach(function(b){
          var c=b.control;
          if(c?.name&&(inputKinds.has(c.type)||c.type==='liukusäädin'&&c.persist===false))registry.set(c.name,registry.has(c.name)?null:c);
        });
        inputCache.set(note,registry);
      }
      var c=inputCache.get(note).get(name);
      if(!c)fail('#ARVO!');
      if(c.persist){
        var id=controlToken(c.name,today);
        var hit=MUUTTUJA.observe(note).find(function(o){return o.block?.id===id&&o.key===MUUTTUJA.key(c.variable);});
        if(hit){
          var v=typeof hit.totuus==='boolean'?hit.totuus:hit.luku??hit.arvo;
          if(c.type==='tarkistuslista')try{v=JSON.parse(v);}catch(e){}
          if(controlValue(c,v))return v;
        }
      }
      return c.initial;
    }
    function recordAction(source,note){
      var action=parse(source);
      if(action.type!=='call'||!['KIRJAA','PÄIVITÄ'].includes(action.name)||action.args.length<2||action.args.length>17)fail('#KAAVA!');
      var subject=evaluate(action.args[0],note),pairs=[],names=new Set();
      if(typeof subject!=='string'||subject&&!MUUTTUJA.validName(subject))fail('#ARVO!');
      for(var field of action.args.slice(1)){
        if(field.type!=='compare'||field.op!=='=')fail('#KAAVA!');
        var name=field.left.type==='name'?field.left.name:field.left.value;
        if(typeof name!=='string'||!MUUTTUJA.validName(name)||names.has(MUUTTUJA.key(name)))fail('#ARVO!');
        var value=evaluate(field.right,note);
        if(!['number','boolean','string'].includes(typeof value)||value==='')fail('#PUUTTUU');
        names.add(MUUTTUJA.key(name));pairs.push({name:name,value:value});
      }
      return Object.assign({subject:subject,pairs:pairs},action.name==='PÄIVITÄ'?{replace:true}:{});
    }
    function timeOptions(args,note){
      var opts=Object.create(null);
      for(var arg of args){
        if(arg.type!=='compare'||arg.op!=='='||arg.left.type!=='name'||!['aika','alku','loppu'].includes(arg.left.name)||Object.hasOwn(opts,arg.left.name))fail('#AIKA!');
        opts[arg.left.name]=textOf(evaluate(arg.right,note));
      }
      if(Object.hasOwn(opts,'aika')&&(Object.hasOwn(opts,'alku')||Object.hasOwn(opts,'loppu')))fail('#AIKA!');
      function period(value){
        var m=/^(\d{4})-(0[1-9]|1[0-2])$/.exec(value),base=fromIso(today);
        if(m)return [value+'-01',isoD(new Date(+m[1],+m[2],0))];
        var days=/^(\d+)\s+(?:päivää|pv)$/iu.exec(value);
        if(days&&+days[1]>=1&&+days[1]<=36525)return [isoD(addDays(base,1-Number(days[1]))),today];
        var moment=MUUTTUJA.parseWhen(value,base);
        if(moment?.week){var week=MUUTTUJA.weekDays(moment.week);return [week.mon,week.sun];}
        if(moment?.day)return [moment.day,moment.day];
        var dates=parseDates(value,base),hit=dates[0];
        if(dates.length===1&&hit.a&&hit.b&&hit.s===0&&hit.e===value.length&&!hit.rec)return [hit.a,hit.b];
        fail('#AIKA!');
      }
      var start='',stop='';
      if(Object.hasOwn(opts,'aika'))[start,stop]=period(opts.aika);
      if(Object.hasOwn(opts,'alku'))start=period(opts.alku)[0];
      if(Object.hasOwn(opts,'loppu'))stop=period(opts.loppu)[1];
      if(start&&stop&&start>stop)fail('#AIKA!');
      return {start:start,stop:stop};
    }
    function refine(series,args,note){
      if(!args.length)return series;
      var range=timeOptions(args,note);
      return Object.assign({},series,{
        start:[series.start,range.start].sort()[1],
        stop:[series.stop,range.stop].filter(Boolean).sort()[0]||''
      });
    }
    function variableKey(name){
      return resolve?resolve('variables',name).key:MUUTTUJA.key(name);
    }
    function observationBucket(variable,bare){
      if(!observationIndex){
        var exact=new Map(),withUnits=new Map(),order=new Map();
        function add(map,k,n,o){
          if(!map.has(k))map.set(k,new Map());
          var bucket=map.get(k);
          if(!bucket.has(n))bucket.set(n,[]);
          bucket.get(n).push(o);
        }
        scope.forEach(function(n,index){
          order.set(n,index);
          MUUTTUJA.observe(n).forEach(function(o){
            var key0=variableKey(o.nimi),base=variableKey(MUUTTUJA.unitParts(o.nimi).name);
            add(exact,key0,n,o);add(withUnits,key0,n,o);
            if(base!==key0)add(withUnits,base,n,o);
          });
        });
        observationIndex={exact:exact,withUnits:withUnits,order:order};
      }
      return (bare?observationIndex.withUnits:observationIndex.exact).get(variable);
    }
    function cachedObservations(cacheKey,query,own,format){
      var entry=observations.get(cacheKey);
      if(!entry){
        var variable=variableKey(query.muuttuja),bare=query.paljasYksikkö&&!MUUTTUJA.unitParts(query.muuttuja).unit;
        var deps=new Set(),subject=subjectKey(query.kohde);
        function variableMatches(name){
          return variableKey(name)===variable||(bare&&variableKey(MUUTTUJA.unitParts(name).name)===variable);
        }
        if(preview&&(!own||own===preview.note)){
          if(!preview.controls)deps.add(null);
          else preview.controls.forEach(function(c){
            if(!c.persist||!variableMatches(c.variable))return;
            var k=subjectKey(c.subject);
            if(query.kohteet?query.kohteet.has(k):!subject||subject===k)deps.add(c.name);
          });
        }
        var pending=deps.size?preview?.observations?.():null;
        var selection=own?null:observationBucket(variable,bare);
        if(!own&&pending){
          var prior=preview.note,changed=MUUTTUJA.observe(pending).filter(function(o){return variableMatches(o.nimi);});
          if(changed.length||selection?.has(prior)){
            var pairs=Array.from(selection||[]);
            var pos=pairs.findIndex(function(pair){return pair[0]===prior;});
            if(pos>=0)pairs.splice(pos,1,[pending,changed]);
            else{
              var order=observationIndex.order,slot=pairs.findIndex(function(pair){return order.get(pair[0])>order.get(prior);});
              pairs.splice(slot<0?pairs.length:slot,0,[pending,changed]);
            }
            selection=new Map(pairs);
          }
        }
        var result=MUUTTUJA.ruutu(own?[pending||own]:[],query,today,null,resolve,false,own?null:selection||new Map());
        entry={deps:deps,value:format(result)};
        observations.set(cacheKey,entry);
      }
      keepReads(previewReads,entry.deps);
      return entry.value;
    }
    function readSeries(series){
      var members=series.subject?subjects(series.subject):null;
      if(series.start&&series.stop&&series.start>series.stop)return [];
      var cacheKey=JSON.stringify(['sarja',members&&Array.from(members),series.variable,series.start,series.stop,series.own?scope.indexOf(series.own):null]);
      var query={kohteet:members,muuttuja:series.variable,alku:series.start,loppu:series.stop,paljasYksikkö:true};
      var result=cachedObservations(cacheKey,query,series.own,function(result){
        var points=result.havainnot.slice().sort(function(a,b){return a.when.localeCompare(b.when);}),lastPoint=new Map();
        points.forEach(function(p){lastPoint.set(p.o,p);});
        return {sources:result.lahteet,points:points.filter(function(p){return lastPoint.get(p.o)===p;})};
      });
      if(used)result.sources.forEach(function(source){used.add(source);});
      return result.points;
    }
    function anySeries(value){return value?.type==='observationSet';}
    function compatible(points){
      var units=new Set(points.filter(function(p){return Number.isFinite(p.v);}).map(function(p){
        return MUUTTUJA.unitKey(opts?.resolve?.('variables',p.o.nimi).unit||MUUTTUJA.unitParts(p.o.nimi).unit);
      }));
      if(units.size>1)fail('#YKSIKKÖ!');
      return units.values().next().value||'';
    }
    function list(value){
      if(!anySeries(value))return value;
      var points=readSeries(value);compatible(points);return points.map(observationValue);
    }
    function observationOptions(args){
      return args.length>0&&args[0].type==='compare'&&args[0].left.type==='name'&&['aika','alku','loppu'].includes(args[0].left.name);
    }
    function values(n,name){
      name=key(name);
      if(!n)return [];
      if(n===preview?.note){
        if(previewReads)previewReads.add(name);
        if(preview.values.has(name))return [preview.values.get(name)];
      }
      if(!memo.has(n))memo.set(n,new Map());
      if(!active.has(n))active.set(n,new Set());
      var seen=active.get(n),cache=memo.get(n);
      if(seen.has(name))fail('#KEHÄ');
      if(cache.has(name)){
        var cached=cache.get(name);
        if(used)cached.sources.forEach(function(source){used.add(source);});
        keepReads(previewReads,cached.reads);
        return cached.result;
      }
      if(seen.size>128)fail('#KEHÄ');
      seen.add(name);
      var parent=used,parentReads=previewReads;used=new Set();
      if(parentReads)previewReads=new Set();
      try{
        var result=(rawFields(n).get(name)||[]).map(function(raw){
          if(/^=/.test(raw)){var outer=group;group=null;try{return evaluate(parse(raw),n);}finally{group=outer;}}
          if(/^"/.test(raw)){var literal=parse(raw);if(literal.type==='value')return literal.value;}
          var num=optNumber(raw);
          if(num!==null)return num;
          return raw;
        });
        cache.set(name,{result:result,sources:used,reads:previewReads});return result;
      }finally{
        if(parent)used.forEach(function(source){parent.add(source);});
        keepReads(parentReads,previewReads);
        used=parent;previewReads=parentReads;seen.delete(name);
      }
    }
    function scalar(n,name){
      var v=values(n,name);
      if(!v.length)fail(hasKnown(name)?'#PUUTTUU':'#NIMI?');
      if(v.length>1)fail('#ARVO!');
      return v[0];
    }
    function filterText(node,note){
      if(node.type==='name')return node.name;
      if(node.type==='value')return node.value;
      if(node.type==='call')return evaluate(node,note);
      if(node.type==='neg'||node.type==='pos')return numeric(filterText(node.value,note))*(node.type==='neg'?-1:1);
      if(node.type==='binary'&&node.op==='/')return filterText(node.left,note)+'/'+filterText(node.right,note);
      fail('#KAAVA!');
    }
    function predicate(condition,note){
      if(condition.type!=='compare'||condition.left.type!=='name')fail('#KAAVA!');
      var field=condition.left.name,op=condition.op,right=filterText(condition.right,note);
      if(field==='tunniste'){
        if(op!=='='&&op!=='==')fail('#KAAVA!');
        var tag=noteTagKey(right);
        return function(n){return noteTags(n).indexOf(tag)>=0;};
      }
      if(field==='kansio'){
        if(op!=='='&&op!=='==')fail('#KAAVA!');
        var path=key(right).replace(/\/$/,'')+'/';
        return function(n){return key(n.vp).startsWith(path);};
      }
      if(field==='tunnisteet'){
        if(op!=='='&&op!=='==')fail('#KAAVA!');
        var listed=noteTagKey(right);
        return function(n){return noteTags(n).indexOf(listed)>=0;};
      }
      if(ROW.has(field))return function(n){var v=rowValue(n,field);return v!==''&&compareValues(v,right,op);};
      if(!hasKnown(field))fail('#NIMI?');
      return function(n){return values(n,field).some(function(v){return compareValues(v,right,op);});};
    }
    function aggregate(name,items){
      if(name==='MÄÄRÄ')return items.length;
      var nums=items.map(optNumber).filter(function(n){return n!==null;});
      if(!nums.length&&name!=='SUMMA')fail('#PUUTTUU');
      if(name==='MIN')return nums.reduce(function(a,b){return Math.min(a,b);},Infinity);
      if(name==='MAX')return nums.reduce(function(a,b){return Math.max(a,b);},-Infinity);
      if(name==='MEDIAANI'){
        nums.sort(function(a,b){return a-b;});
        return (nums[Math.floor((nums.length-1)/2)]+nums[Math.floor(nums.length/2)])/2;
      }
      var sum=nums.reduce(function(a,b){return a+b;},0),mean=sum/nums.length;
      if(name==='KESKIHAJONTA'){
        if(nums.length<2)fail('#PUUTTUU');
        return finite(Math.sqrt(nums.reduce(function(a,b){return a+(b-mean)**2;},0)/(nums.length-1)));
      }
      return finite(name==='KESKIARVO'?mean:sum);
    }
    function observationValue(point){
      return typeof point.o.totuus==='boolean'?point.o.totuus:point.v??point.a;
    }
    function observation(name,args,note){
      var own=name==='OMA_HAVAINTO';
      if(args.length<2||args.length>(name==='HAVAINNOT'?3:4))fail('#KAAVA!');
      if(own&&!isRow(note))fail('#PUUTTUU');
      var subject=textOf(evaluate(args[0],note)),variable=textOf(evaluate(args[1],note));
      if(!variable.trim())fail('#ARVO!');
      var range=args.length>=3?textOf(evaluate(args[2],note)):'',mode=args[3];
      var kind=mode?key(mode.type==='name'?mode.name:evaluate(mode,note)):'viimeisin';
      kind=kind==='määrä'?'maara':kind;
      if(!MUUTTUJA.LASKE.includes(kind))fail('#ARVO!');
      var q={kohde:subject,muuttuja:variable,laske:kind},days=/^(\d+)\s+(?:päivää|pv)$/i.exec(range);
      if(days&&+days[1]>0)q.aika=Number(days[1]);
      else if(range)q.alku=q.loppu=new Date(dateArg(range)*864e5).toISOString().slice(0,10);
      var query=JSON.stringify([q,own?scope.indexOf(note):null]);
      var result=cachedObservations(query,q,own?note:null,function(result){return result;});
      if(used)result.lahteet.forEach(function(source){used.add(source);});
      if(name==='HAVAINNOT')return result.havainnot.slice().sort(function(a,b){return a.when.localeCompare(b.when);}).map(observationValue);
      if(result.arvo===null)fail('#PUUTTUU');
      if(kind==='viimeisin'&&result.havainnot.filter(function(p){return p.when===result.viimeisin?.when;}).length>1)fail('#ARVO!');
      if(kind==='viimeisin'&&result.viimeisin)return observationValue(result.viimeisin);
      if(kind==='arvo'&&result.havainnot.length===1)return observationValue(result.havainnot[0]);
      return result.arvo;
    }
    function embed(args,note){
      if(!args[0]||args[0].type!=='note'||args.length>2)fail('#KAAVA!');
      var target=findNote(args[0].name),section=args[1]?key(evaluate(args[1],note)):'';
      if(used)used.add({n:target});
      if(!embedding.has(target))embedding.set(target,new Set());
      var activeSections=embedding.get(target);
      if(activeSections.has(section)||embedding.size>=16)fail('#KEHÄ');
      activeSections.add(section);
      try{
        var content=String(target.text||'');
        if(section){
          var headings=[];
          noteBodyLines(content,function(line,start,end){
            var match=/^ {0,3}(#{1,6})\s+(.+?)\s*$/.exec(line);
            if(!match)return;
            var id=/\s+\^([a-z0-9-]+)$/i.exec(match[2]);
            headings.push({level:match[1].length,start:start,end:end,
              name:key(id?match[2].slice(0,id.index):match[2]),id:id&&key('^'+id[1])});
          });
          var matches=headings.filter(function(h){return section[0]==='^'?h.id===section:h.name===section;});
          if(matches.length!==1)fail(matches.length?'#MONTA VIITETTÄ!':'#VIITTAUS!');
          var heading=matches[0],next=headings.slice(headings.indexOf(heading)+1).find(function(h){return h.level<=heading.level;});
          content=content.slice(heading.end+1,next?.start??content.length);
        }
        var parts=noteSpans(content),changes=parts.blocks.concat(parts.inlines).sort(function(a,b){return a.start-b.start;});
        var out='',at=0;
        for(var part of changes){
          out+=content.slice(at,part.start);at=part.end;
          if(part.control)continue;
          var value=list(part.name?scalar(target,key(part.name)):evaluate(parse(part.source),target));
          if(value?.hidden)continue;
          var label=value?.embed??(value?.trend||value);
          if(value?.chart)label=textOf(value.chart.summary)+(value.chart.unit?' '+value.chart.unit:'');
          if(value?.records)label=value.records.length+' kirjausta';
          out+=Array.isArray(label)?label.map(textOf).join(', '):textOf(label);
          if(out.length>=12000)break;
        }
        out=(out+content.slice(at)).trim();
        return {embed:out.length>12000?out.slice(0,12000)+'…':out};
      }finally{
        activeSections.delete(section);
        if(!activeSections.size)embedding.delete(target);
      }
    }
    function chart(series,args,note){
      var dates=[],options=Object.create(null);
      for(var arg of args){
        var name=arg.type==='compare'&&arg.op==='='&&arg.left.type==='name'&&arg.left.name;
        if(['aika','alku','loppu'].includes(name)){dates.push(arg);continue;}
        if(!['esitys','liukuva','tavoite','kooste'].includes(name)||Object.hasOwn(options,name))fail('#KAAVA!');
        options[name]=evaluate(arg.right,note);
      }
      var format=key(options.esitys??'viiva'),mode=key(options.kooste??'keskiarvo');
      var rolling=options.liukuva===false?0:(options.liukuva??0);
      if(!['viiva','pylväät'].includes(format)||!['keskiarvo','summa','määrä','viimeisin'].includes(mode)||
        !Number.isInteger(rolling)||rolling<0||rolling>90)fail('#ARVO!');
      var goal=options.tavoite===false||options.tavoite===undefined?null:numeric(options.tavoite);
      var range=refine(series,dates,note);
      if(range.start&&range.stop&&range.start>range.stop)fail('#PUUTTUU');
      var points=readSeries(range),dated=points.filter(function(p){return p.d;});
      var end=range.stop||dated[dated.length-1]?.d||today;
      var start=range.start||dated[0]?.d||end;
      var count=dayNumber(end)-dayNumber(start)+1;
      if(count<1)fail('#PUUTTUU');
      if(count>366){
        count=366;start=isoD(addDays(fromIso(end),1-count));
      }
      var first=rolling>1?isoD(addDays(fromIso(start),1-rolling)):start;
      if(first<start)dated=readSeries(Object.assign({},range,{start:first,stop:end})).filter(function(p){return p.d;});
      var unit=mode==='määrä'?'':compatible(dated)||MUUTTUJA.unitParts(series.variable).unit;
      var days=new Map();
      for(var p of dated){
        if(!days.has(p.d))days.set(p.d,[]);
        if(mode==='määrä')days.get(p.d).push(1);
        else if(Number.isFinite(p.v))days.get(p.d).push(p.v);
      }
      var samples=[],visible=[];
      function avg(values){return values.length?values.reduce(function(a,b){return a+b;},0)/values.length:null;}
      for(var day=first;day<=end;day=isoD(addDays(fromIso(day),1))){
        var hits=days.get(day)||[],value=null;
        if(hits.length)value=mode==='viimeisin'?hits[hits.length-1]:mode==='keskiarvo'?avg(hits):hits.reduce(function(a,b){return a+b;},0);
        samples.push(value);
        if(day>=start)visible.push({day:day,value:value,average:rolling>1?avg(samples.slice(-rolling).filter(Number.isFinite)):null});
      }
      var values=visible.map(function(p){return p.value;}).filter(Number.isFinite);
      var summary=values.length&&(mode==='summa'||mode==='määrä')?values.reduce(function(a,b){return a+b;},0):avg(values);
      return {chart:{points:visible,format:format,mode:mode,goal:goal,rolling:rolling,unit:unit,summary:summary}};
    }
    function call(ast,note){
      var name=ast.name,args=ast.args,first=args[0];
      if(name==='RYHMÄ')return groupMembers(args).join(', ');
      if(name==='SÄÄDINTILA'){
        if(args.length!==1)fail('#KAAVA!');
        return inputState(note,key(evaluate(first,note)));
      }
      if(name==='NÄYTÄ'){
        if(args.length!==2)fail('#KAAVA!');
        return evaluate(first,note)?evaluate(args[1],note):{hidden:true};
      }
      if(name==='SARJA'||name==='OMA_SARJA'){
        if(args.length!==2||name==='OMA_SARJA'&&!isRow(note))fail('#KAAVA!');
        var subject=textOf(evaluate(first,note)),variable=textOf(evaluate(args[1],note));
        if(!variable.trim())fail('#ARVO!');
        return {type:'observationSet',subject:subject,variable:variable,start:'',stop:'',own:name==='OMA_SARJA'?note:null};
      }
      if(name==='KIRJAUKSET'){
        if(!first)fail('#KAAVA!');
        var series=evaluate(first,note);
        if(!anySeries(series))fail('#ARVO!');
        var points=readSeries(refine(series,args.slice(1),note)).slice(-40).reverse();
        return {records:points.map(function(p){
          return {subject:p.o.kohde||'',when:p.when,fields:p.o.block?.fields.map(function(f){return [f.nimi,f.arvo];})||[[p.o.nimi,p.o.arvo]]};
        })};
      }
      if(name==='UPOTA')return embed(args,note);
      if(name==='NIMETTY'){
        if(args.length!==1)fail('#KAAVA!');
        return scalar(note,key(evaluate(first,note)));
      }
      if(name==='VIIMEISIN'){
        if(!first)fail('#KAAVA!');
        var series=evaluate(first,note);
        if(!anySeries(series))fail('#ARVO!');
        var points=readSeries(refine(series,args.slice(1),note)),last=points[points.length-1];
        if(!last)fail('#PUUTTUU');
        if(points.length>1&&points[points.length-2].when===last.when)fail('#MONTA ARVOA!');
        return observationValue(last);
      }
      if(groups.has(name)){
        if(first&&first.type==='name'&&!(note&&note.sheet&&/^[a-z]+[1-9]\d*$/.test(first.name))&&args.slice(1).every(function(a){return a.type==='compare';})){
          if(!hasKnown(first.name))fail('#NIMI?');
          var items=[],conditions=args.slice(1).map(function(a){return predicate(a,note);});
          (group||scope).forEach(function(n){
            if(conditions.every(function(test){return test(n);}))values(n,first.name).forEach(function(value){items.push.apply(items,Array.isArray(value)?value:[value]);});
          });
          return aggregate(name,items);
        }
        var items=[],points=[];
        for(var i=0;i<args.length;i++){
          var item=evaluate(args[i],note);
          if(anySeries(item)){
            var filtered=i===0&&observationOptions(args.slice(1));
            var hits=readSeries(filtered?refine(item,args.slice(1),note):item);
            points.push.apply(points,hits);
            items.push.apply(items,name==='MÄÄRÄ'?hits.map(observationValue):hits.map(function(p){return p.v;}).filter(Number.isFinite));
            if(filtered)break;
          }else if(Array.isArray(item))items.push.apply(items,item);
          else if(item!=='')items.push(item);
        }
        if(name!=='MÄÄRÄ')compatible(points);
        return aggregate(name,items);
      }
      if(name==='JOS'){
        if(args.length!==3)fail('#KAAVA!');
        var condition=evaluate(first,note);
        return evaluate(condition?args[1]:args[2],note);
      }
      if(name==='HAVAINTO'||name==='HAVAINNOT'||name==='OMA_HAVAINTO')return observation(name,args,note);
      if(name==='JA'||name==='TAI'){
        if(!args.length)fail('#KAAVA!');
        return name==='JA'?args.every(function(a){return !!evaluate(a,note);}):args.some(function(a){return !!evaluate(a,note);});
      }
      if(name==='EI'){
        if(args.length!==1)fail('#KAAVA!');
        return !evaluate(first,note);
      }
      if(name==='JOSPUUTTUU'){
        if(args.length!==2)fail('#KAAVA!');
        try{return evaluate(first,note);}catch(e){if(e.code!=='#PUUTTUU')throw e;return evaluate(args[1],note);}
      }
      if(name==='SUODATA'&&first&&observationOptions(args.slice(1))){
        var source=evaluate(first,note);
        if(!anySeries(source))fail('#ARVO!');
        return refine(source,args.slice(1),note);
      }
      if(name==='SUODATA'||name==='LAJITTELE'||name==='OTA'){
        var allowedCount=name==='SUODATA'?3:2;
        if(args.length!==allowedCount&&!(name==='LAJITTELE'&&args.length===1))fail('#KAAVA!');
        var valuesList=list(evaluate(first,note));
        if(!Array.isArray(valuesList))fail('#ARVO!');
        var parameter=args[1]?evaluate(args[1],note):'nouseva';
        if(name==='OTA'){
          var count=numeric(parameter);
          if(!Number.isSafeInteger(count))fail('#ARVO!');
          return count<0?valuesList.slice(count):valuesList.slice(0,count);
        }
        if(name==='SUODATA'){
          if(!cmp.has(parameter))fail('#ARVO!');
          var target=evaluate(args[2],note);
          return valuesList.filter(function(v){return compareValues(v,target,parameter);});
        }
        if(parameter!=='nouseva'&&parameter!=='laskeva')fail('#ARVO!');
        var direction=parameter==='nouseva'?1:-1;
        return valuesList.slice().sort(function(a,b){
          var x=optNumber(a),y=optNumber(b);
          return direction*(x!==null&&y!==null?x-y:textOf(a).localeCompare(textOf(b),'fi',{numeric:true}));
        });
      }
      if(name==='KORRELAATIO'){
        if(args.length!==2)fail('#KAAVA!');
        var x=evaluate(first,note),y=evaluate(args[1],note);
        if(!Array.isArray(x)||!Array.isArray(y)||x.length!==y.length)fail('#ARVO!');
        if(x.length<2)fail('#PUUTTUU');
        x=x.map(numeric);y=y.map(numeric);
        var a=aggregate('KESKIARVO',x),b=aggregate('KESKIARVO',y),xx=0,yy=0,xy=0;
        x.forEach(function(v,i){var d=v-a,e=y[i]-b;xx+=d*d;yy+=e*e;xy+=d*e;});
        if(!xx||!yy)fail('#JAKO/0!');
        return finite(xy/Math.sqrt(xx*yy));
      }
      if(name==='PIENKUVAAJA'||name==='KUVAAJA'){
        if(!args.length)fail('#KAAVA!');
        var source=evaluate(first,note),data;
        if(anySeries(source)){
          if(name==='KUVAAJA'&&args.slice(1).some(function(a){
            return a.type==='compare'&&['esitys','liukuva','tavoite','kooste'].includes(a.left.name);
          }))return chart(source,args.slice(1),note);
          var points=readSeries(refine(source,args.slice(1),note));compatible(points);
          data=points.map(function(p){return p.v;});
        }else{
          if(args.length!==1)fail('#KAAVA!');
          data=source;
        }
        if(!Array.isArray(data))fail('#ARVO!');
        if(!data.length)fail('#PUUTTUU');
        return {trend:data.slice(-180).map(optNumber)};
      }
      if(name==='PYÖRISTÄ'){
        if(args.length<1||args.length>2)fail('#KAAVA!');
        var n=numeric(evaluate(first,note)),d=args.length===2?numeric(evaluate(args[1],note)):0;
        if(!Number.isInteger(d)||Math.abs(d)>12)fail('#ARVO!');
        var scale=Math.pow(10,d);
        return finite(Math.sign(n)*Math.round((Math.abs(n)+Number.EPSILON)*scale)/scale);
      }
      if(name==='YHDISTÄ')return args.map(function(a){return String(evaluate(a,note));}).join('');
      /* 0.101: ehdot ja päivät */
      if(name==='SISÄLTÄÄ'){
        if(args.length!==2)fail('#KAAVA!');
        return key(soft(first,note)).indexOf(key(soft(args[1],note)))>=0;
      }
      if(name==='ONTUNNISTE'){
        if(args.length!==1)fail('#KAAVA!');
        var tag=noteTagKey(textOf(evaluate(first,note)));
        if(!tag)fail('#ARVO!');
        return isRow(note)&&noteTags(note).indexOf(tag)>=0;
      }
      if(name==='TYHJÄ'){
        if(args.length!==1)fail('#KAAVA!');
        return soft(first,note)==='';
      }
      if(name==='TÄNÄÄN'){
        if(args.length)fail('#KAAVA!');
        return today;
      }
      if(name==='PÄIVIÄ'){
        if(args.length!==2)fail('#KAAVA!');
        var from=dateArg(evaluate(first,note));
        return dateArg(evaluate(args[1],note))-from;
      }
      fail('#NIMI?');
    }
    function evaluate(ast,note){
      var supplied=opts?.lookup?.(ast,note,function(part){return evaluate(part,note);});
      if(supplied!==undefined)return supplied;
      if(ast.type==='value')return ast.value;
      if(ast.type==='cell'){
        if(!readCell)fail('#PUUTTUU');
        if(previewReads)previewReads.add(null);
        return readCell(note,ast);
      }
      if(ast.type==='name'){
        if((ast.name==='true'||ast.name==='false')&&!rawFields(note||{}).has(ast.name))return ast.name==='true';
        if(readCell&&note&&note.sheet&&/^[a-z]+[1-9]\d*$/.test(ast.name))return readCell(note,{from:ast.name});
        if(ROW.has(ast.name)&&isRow(note))return rowValue(note,ast.name);
        return scalar(note,ast.name);
      }
      if(ast.type==='ref'){
        var target=findNote(ast.note,'#PUUTTUU');
        if(used)used.add({n:target});
        if(ROW.has(ast.name))return rowValue(target,ast.name);
        return scalar(target,ast.name);
      }
      if(ast.type==='observationSet')return Object.assign({start:'',stop:''},ast);
      if(ast.type==='note')fail('#KAAVA!');
      if(ast.type==='rules'){
        for(var rule of ast.rules){
          var condition=evaluate(rule.condition,note);
          if(typeof condition!=='boolean')fail('#EHTO!');
          if(condition)return evaluate(rule.value,note);
        }
        return ast.otherwise?evaluate(ast.otherwise,note):'';
      }
      if(ast.type==='call')return call(ast,note);
      if(ast.type==='neg'||ast.type==='pos')return numeric(evaluate(ast.value,note))*(ast.type==='neg'?-1:1);
      var a=evaluate(ast.left,note),b=evaluate(ast.right,note);
      if(anySeries(a)||anySeries(b))fail('#ARVO!');
      if(ast.type==='compare')return compareValues(a,b,ast.op);
      a=numeric(a);b=numeric(b);
      if(ast.op==='/'&&b===0)fail('#JAKO/0!');
      return finite(ast.op==='+'?a+b:ast.op==='-'?a-b:ast.op==='*'?a*b:a/b);
    }
    function safe(fn){
      try{return {value:fn()};}catch(e){return {error:e&&e.code||'#KAAVA!'};}
    }
    return {
      refreshPreview:function(changed){
        if(!changed){memo.clear();observations.clear();return;}
        function invalid(reads){
          if(!reads||reads.has(null))return true;
          for(var name of changed)if(reads.has(name))return true;
          return false;
        }
        memo.forEach(function(fields,note){
          fields.forEach(function(entry,name){if(invalid(entry.reads))fields.delete(name);});
          if(!fields.size)memo.delete(note);
        });
        observations.forEach(function(entry,k){if(invalid(entry.deps))observations.delete(k);});
      },
      action:function(source,note){return safe(function(){return recordAction(source,note);});},
      trace:function(source,note){
        var parent=used,parentReads=previewReads;used=new Set();
        if(preview)previewReads=new Set();
        try{
          var result=safe(function(){return list(evaluate(parse(source),note));});
          result.sources=Array.from(used);
          if(previewReads)result.reads=previewReads;
          return result;
        }finally{used=parent;previewReads=parentReads;}
      },
      points:function(source,note){return safe(function(){
        var value=evaluate(parse(source),note);
        return anySeries(value)?readSeries(value).map(function(point){return {at:point.when,value:observationValue(point)};}):value;
      });},
      run:function(source,note,rows){return safe(function(){
        var outer=group;group=Array.isArray(rows)?rows:null;
        try{var result=evaluate(parse(source),note);}finally{group=outer;}
        if(Array.isArray(result)||result&&typeof result==='object')fail('#ARVO!');return result;
      });},
      value:function(note,field){return safe(function(){return scalar(note,key(field));});},
      values:function(note,field){return safe(function(){return values(note,key(field));});}
    };
  }
  function fillDown(source,offset){
    if(!source.startsWith('='))return source;
    var changes=[];
    function move(ref){
      var a=/^([A-Z]{1,2})([1-9]\d*)$/i.exec(ref),row=a&&Number(a[2])+offset;
      if(!a||!Number.isSafeInteger(row)||row<1)fail('#VIITTAUS');
      return a[1]+row;
    }
    try{
      parse(source,function(token,match,start,rest){
        if(token.type==='cell'){
          var prefix=token.sheet?match[0].slice(0,match[0].lastIndexOf('!')+1):'';
          changes.push({start:start,end:start+match[0].length,value:prefix+move(token.from)+(token.to?':'+move(token.to):'')});
        }else if(token.type==='name'&&!/^\s*\(/.test(rest)){
          if(/^[a-z]+[1-9]\d*$/i.test(token.name))changes.push({start:start,end:start+match[0].length,value:move(match[0])});
          else if(/^[a-z]+[1-9]\d*-/.test(token.name))fail('#VIITTAUS');
        }
      });
      for(var i=changes.length-1;i>=0;i--){
        var c=changes[i];source=source.slice(0,c.start)+c.value+source.slice(c.end);
      }
      return source;
    }catch(e){return null;}
  }
  /* 0.101: pelkkä jäsennys, käyttöliittymän kaavakentälle (virhekoodi tai tyhjä) */
  function check(source){try{parse(source);return '';}catch(e){return e&&e.code||'#KAAVA!';}}
  return {create:create,parse:parse,key:key,fields:fields,allowedFields:allowedFields,bodyFields:bodyFields,fillDown:fillDown,check:check,dayNumber:dayNumber,block:block,control:control,sliderFormula:sliderFormula,cellSpans:cellSpans,noteSpans:noteSpans,maskCells:maskCells,controlValue:controlValue,controlToken:controlToken,ROW:ROW};
})();

var MUUTTUJA=(function(){
  var FILL={ja:1,sekä:1,seka:1,tai:1,myös:1,and:1,pv:1,päivinä:1,päivänä:1};
  function inCode(C,i){for(var k=0;k<C.length;k++)if(i>=C[k][0]&&i<C[k][1])return C[k];return null;}
  /* Raakamerkinnät {s,e} (e = sulkevan !!:n jälkeen) */
  function legacyMarks(text,C){var out=[],i=0;
    while((i=text.indexOf('!!',i))>=0){var c=inCode(C,i);if(c){i=c[1];continue;}
      var j=text.indexOf('!!',i+2),nl=text.indexOf('\n',i+2);if(j<0)break;
      if(nl>=0&&nl<j){i=nl;continue;}
      var inner=text.slice(i+2,j);
      if(!inner||/^[\s!]/.test(inner)||inner.indexOf(':')<0||inCode(C,j)){i+=2;continue;}
      out.push({s:i,e:j+2});i=j+2;}
    return out;}
  var quotedName='"(?:\\\\.|[^"\\\\\\r\\n])*"';
  function blockParts(text,start,end,separator){
    var parts=[],at=start;
    var re=new RegExp(quotedName+'|\\[\\[[^\\r\\n]*?\\]\\]|'+(separator==='|'?'\\|':separator),'g');
    var head=/^\s*(?:(?:#[\p{L}\p{N}-]+|\^[a-z0-9-]+)(?=\s*(?:,|$))|(?:"(?:\\.|[^"\\\r\n])*"|[^\s,:=|][^,:=|\r\n]*?)\s*=)/u;
    text.slice(start,end).replace(re,function(token,index,input){
      if(token===separator&&(separator!==','||head.test(input.slice(index+1)))){
        parts.push({s:at,e:start+index});at=start+index+1;
      }
      return token;
    });
    parts.push({s:at,e:end});return parts;
  }
  function validName(name){return !!name&&!/[:\r\n]|!!|\(\(|\)\)/.test(name);}
  function outside(text,pattern){
    var re=new RegExp(quotedName+'|\\[\\[[^\\r\\n]*?\\]\\]|'+pattern,'g'),m,out=[];
    while((m=re.exec(text)))if(m[0].length===1)out.push(m.index);
    return out;
  }
  function decoded(value){
    if(value[0]!=='"')return value;
    try{var parsed=JSON.parse(value);return typeof parsed==='string'?parsed:'';}catch(e){return '';}
  }
  /* 0.97 (työjonon kärki 4): viikkotarkkuus. Tiedostomuoto "vk 48/2026" (ISO-viikko, viikko alkaa maanantaina; viikkovuosi
     torstain mukaan, joten 1.1.2027 kuuluu viikkoon 53/2026). Sisäinen avain "2026-W48". Luetaan myös "viikko 48/2026", "vk 48/26",
     "vk 48" (vuodeton: kuluva tai, jos se olisi tulevaisuudessa, edellinen vuosi) ja "2026-W48". Kaksinumeroinen vuosi = 2000-luku. */
  function weekOf(iso){
    var d=fromIso(iso),th=addDays(d,3-((d.getDay()+6)%7)),y=th.getFullYear(),j4=new Date(y,0,4),m1=addDays(j4,-((j4.getDay()+6)%7));
    return y+'-W'+String(1+Math.floor(Math.round((th-m1)/864e5)/7)).padStart(2,'0');
  }
  function weekDays(w){
    var m=/^(\d{4})-W(\d{2})$/.exec(String(w||''));if(!m)return null;
    var y=+m[1],n=+m[2],j4=new Date(y,0,4),mon=addDays(addDays(j4,-((j4.getDay()+6)%7)),(n-1)*7);
    if(n<1||weekOf(isoD(mon))!==w)return null;
    return {mon:isoD(mon),sun:isoD(addDays(mon,6))};
  }
  function weekLabel(w){var m=/^(\d{4})-W(\d{2})$/.exec(String(w||''));return m?'vk '+(+m[2])+'/'+m[1]:'';}
  function parseWeek(text,base){
    var raw=String(text||'').trim(),iso=/^(\d{4})-W(\d{2})$/i.exec(raw),m;
    if(iso){var w0=iso[1]+'-W'+iso[2];return weekDays(w0)?w0:null;}
    if(!(m=/^(?:vk|viikko|vko)\.?\s*(\d{1,2})(?:\s*\/\s*(\d{4}|\d{2}))?$/i.exec(raw)))return null;
    var n=String(+m[1]).padStart(2,'0'),y;
    if(m[2])y=m[2].length===2?2000+(+m[2]):+m[2];
    else{base=base instanceof Date&&!isNaN(base)?base:new Date();var now=weekOf(isoD(base));y=+now.slice(0,4);if(y+'-W'+n>now)y--;}
    var w=y+'-W'+n;return weekDays(w)?w:null;
  }
  /* Havainnon hetki vertailuun: viimeinen päivä ja kello, viikkohavainnolla viikon maanantai. */
  function obsWhen(o){var W=!(o.paivat||[]).length&&o.viikko&&weekDays(o.viikko);return moment(W?W.mon:(o.paivat||[])[o.paivat.length-1]||'',W?'':o.kello);}
  /* Kirjoitettu hetki: päivä ja valinnainen kellonaika ({day, clock}) tai viikko ({week}). null = ei tulkittavissa. */
  function parseWhen(text,base){var w=parseWeek(text,base);if(w)return {day:'',clock:'',week:w};var d=observationDate(String(text||''),base);return d&&{day:d.day,clock:d.clock,week:''};}
  function observationDate(text,base){
    var raw=text.trim(),iso=/^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d:\d\d))?$/.exec(raw);
    if(iso){
      if(!okIso(+iso[1],+iso[2],+iso[3])||iso[4]&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(iso[4]))return null;
      return {day:raw.slice(0,10),clock:iso[4]||''};
    }
    /* 0.97: vuodeton päivä (24.11. tai ti 24.11.) on viimeisin sellainen päivä enintään kirjaushetkellä: havainto ei koske tulevaa
       (sama sääntö kuin vanhoissa !!-merkinnöissä). Siksi tulkinta tehdään vajaan vuoden takaa. Suhteelliset sanat käyttävät kirjaushetkeä. */
    var yearless=/^\D*\d{1,2}\.\d{1,2}\.(?!\d)/.test(raw)&&!/\d{1,2}\.\d{1,2}\.\d{2,4}/.test(raw);
    var dates=parseDates(raw,yearless?addDays(base,-364):base),hit=dates[0];
    if(dates.length!==1||hit.s!==0||hit.e!==raw.length||hit.rec||hit.a!==hit.b||hit.time?.e)return null;
    return {day:hit.a,clock:hit.time?.s||''};
  }
  function assignedHead(text,start,end,base,separator){
    var content=text.slice(start,end),equals=outside(content,'=')[0];
    if(equals===undefined)return null;
    var commas=outside(content.slice(0,equals),separator),first=0,date=null,ds=-1,de=-1;
    for(var i=commas.length-1;i>=0;i--){
      date=observationDate(content.slice(0,commas[i]),base);
      if(!date){var wk=parseWeek(content.slice(0,commas[i]),base);if(wk)date={day:'',clock:'',week:wk};}
      if(date){first=commas[i]+1;ds=start+content.search(/\S/);de=start+commas[i];break;}
    }
    var before=content.slice(first,equals),colon=outside(before,':')[0],subject='';
    if(colon!==undefined){
      var raw=before.slice(0,colon).trim();
      if(raw[0]!=='"'&&/[,:=|@;]/.test(raw))return null;
      subject=decoded(raw);
      if(!validName(subject))return null;
      first+=colon+1;
    }else if(!date&&commas.length&&content.trim()[0]!=='"')return null;
    return {body:start+first,subject:subject,dates:date&&date.day?[date.day]:[],week:date&&date.week||'',clock:date?.clock||'',ds:ds,de:de};
  }
  function pipeHead(text,parts){
    var head=text.slice(parts[0].s,parts[0].e).trim(),subject='',stamp='',dates=[],ds=-1,de=-1;
    var date=/^(?:(.*?)\s+)?@(\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2})?)(?:\s*,\s*(\d{4}-\d{2}-\d{2}(?:\s*,\s*\d{4}-\d{2}-\d{2})*))?$/.exec(head);
    if(date){
      subject=(date[1]||'').trim();stamp=date[2].slice(11);
      if(subject&&!validName(subject)||stamp&&(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(stamp)||date[3]))return null;
      dates=[date[2].slice(0,10)].concat(date[3]?date[3].split(/\s*,\s*/):[]);
      if(!dates.every(function(day){var v=day.split('-').map(Number);return okIso(v[0],v[1],v[2]);}))return null;
      ds=text.indexOf('@',parts[0].s);de=parts[0].e;parts.shift();
    }else if(parts.length>1&&validName(head)&&!/^[@#]/.test(head)){
      subject=head;parts.shift();
    }
    return {subject:subject,dates:dates,clock:stamp,ds:ds,de:de};
  }
  function unitParts(name){
    var m=/^(.+?)\s+\(([^()]+)\)$/.exec(name||'');
    return m?{name:m[1],unit:m[2].trim()}:{name:name||'',unit:''};
  }
  function quantity(value){
    return /^([+−-]?\d+(?:[.,]\d+)?)\s*([a-zA-Zµμ°%€$][a-zA-Zµμ°%€$\d³²/]*(?:\s*\/\s*\d+\s*[a-zA-Zµμ\d]+)?)$/u.exec(value);
  }
  function unitKey(unit){return String(unit||'').replace(/\s+/g,'').normalize('NFC');}
  function blockFields(text,parts,mode,body){
    var fields=[],tags=[],id='',idS=-1,idE=-1,seen=new Set();
    for(var i=0;i<parts.length;i++){
      var part=parts[i],raw=text.slice(part.s,part.e),trim=raw.trim();
      var tag=/^#([\p{L}\p{N}-]+)$/u.exec(trim);
      if(tag){var t=noteTagKey(tag[1]);if(!t)return null;tags.push(t);continue;}
      if(/^\^[a-z0-9-]+$/.test(trim)&&!id){id=trim.slice(1);idS=part.s-1;idE=part.e;continue;}
      var delimiter=outside(raw,mode==='pipe'?':':'=')[0];
      if(delimiter===undefined)return null;
      var rawName=raw.slice(0,delimiter).trim(),name=decoded(rawName),value=raw.slice(delimiter+1).trim();
      var literal=value[0]==='"',ns=part.s+raw.indexOf(rawName),vs=part.s+delimiter+1+raw.slice(delimiter+1).search(/\S/),ve=vs+value.length;
      if(literal)value=decoded(value);
      if(!validName(name)||!value||/[\r\n]/.test(value)||mode!=='pipe'&&rawName[0]!=='"'&&((mode==='semicolon'?/[;=]/:/[,=]/).test(rawName)))return null;
      var q=mode!=='pipe'&&!literal&&quantity(value),unit='',cellValue=value,number=literal?null:num(value);
      if(q){
        unit=q[2];var existing=unitParts(name).unit;
        if(!existing||unitKey(existing)===unitKey(unit)){
          if(!existing)name+=' ('+unit+')';
          cellValue=q[1];number=num(cellValue);
        }else unit='';
      }
      if(seen.has(key(name)))return null;
      seen.add(key(name));fields.push({ns:ns,ne:ns+rawName.length,vs:vs,ve:ve,nimi:name,key:key(name),arvo:value,
        cellValue:cellValue,unit:unit,literal:literal,luku:number,
        totuus:!literal&&/^(true|false)$/i.test(value)?value.toLowerCase()==='true':null,
        removeFrom:part.s>body?part.s-1:part.s,removeTo:part.s>body?part.e:part.e+1});
    }
    return fields.length?{fields:fields,tags:tags,id:id,idS:idS,idE:idE}:null;
  }
  function modernBlock(text,start,end,base){
    var a=start+2,b=end-2,legacy=blockParts(text,a,b,'|'),head,parts,body=a,mode='pipe';
    var raw=text.slice(a,b),semi=outside(raw,';'),newHead=legacy.length===1&&assignedHead(text,a,b,base,',');
    if(semi.length&&legacy.length===1){
      var candidate=assignedHead(text,a,b,base,';');
      // A free-text comma-format value can contain a semicolon. A following field or an explicit date identifies the new form.
      if(candidate&&(candidate.ds>=0||/^\s*(?:#|\^|[^,;=]+\s*=)/u.test(raw.slice(semi[0]+1)))){
        var semiData=blockFields(text,blockParts(text,candidate.body,b,';'),'semicolon',candidate.body);
        if(semiData)return Object.assign({s:start,e:end,syntax:'semicolon',kohde:candidate.subject,kohdeKey:key(candidate.subject),
          paivat:uniq(candidate.dates),kello:candidate.clock,viikko:candidate.week,tagit:uniq(semiData.tags),ds:candidate.ds,de:candidate.de},semiData);
        if(candidate.ds>=0)return null;
      }
      if(/^\s*(?:\d{1,4}[./-]|(?:vk|viikko)\s+\d)/i.test(raw)&&semi[0]<(outside(raw,'=')[0]??Infinity)&&!newHead?.dates.length&&!newHead?.week)
        return null;
    }
    if(legacy.length===1&&!newHead){
      var equal=outside(raw,'=')[0],comma=outside(raw,',')[0];
      if(equal!==undefined&&comma!==undefined&&comma<equal){
        var dateText=raw.slice(0,comma).trim();
        if(parseDates(dateText,base).length||/^\d{1,4}[.\/-]|^(klo|kello|joka)\b/i.test(dateText))return null;
      }
    }
    if(newHead){
      var equalAt=outside(raw,'=')[0],before=raw.slice(0,equalAt);
      /* Lyhyt vanha kenttä voi sisältää yhtälön. Uudessa nimetyssä lohkossa ” = ” erottaa kentän ja arvon. */
      if(newHead.ds>=0||!newHead.subject||/\s/.test(raw[equalAt-1])&&/\s/.test(raw[equalAt+1])||!before.includes(':')){
        head=newHead;body=head.body;parts=blockParts(text,body,b,',');mode='comma';
      }
    }
    if(!head){parts=legacy;head=pipeHead(text,parts);}
    if(!head)return null;
    var data=blockFields(text,parts,mode,body);if(!data)return null;
    return {s:start,e:end,syntax:mode,fields:data.fields,kohde:head.subject,kohdeKey:key(head.subject),paivat:uniq(head.dates),
      kello:head.clock,viikko:head.week||'',tagit:uniq(data.tags),ds:head.ds,de:head.de,id:data.id,idS:data.idS,idE:data.idE};
  }
  function marks(text,base){text=String(text||'');
    base=base instanceof Date?base:new Date(base||Date.now());if(isNaN(base.getTime()))base=new Date();
    var C=noteCodeRanges(text),blocks=[],cells=KAAVA.cellSpans(text);
    for(var span of cells){
      if(span.legacy||span.source||span.control)continue;
      var block=modernBlock(text,span.start,span.end,base);
      if(block)blocks.push(block);
    }
    var legacy=legacyMarks(text,C).filter(function(old){
      return !blocks.some(function(block){return old.s<block.e&&block.s<old.e;})&&
        !cells.some(function(cell){return (cell.source||cell.control)&&old.s<cell.end&&cell.start<old.e;});
    });
    return legacy.concat(blocks).sort(function(a,b){return a.s-b.s;});
  }
  function mask(text,found,base){text=String(text==null?'':text);if(text.indexOf('!!')<0&&text.indexOf('((')<0)return text;var M=found||marks(text,base);if(!M.length)return text;var out='',at=0;
    M.forEach(function(m){out+=text.slice(at,m.s)+text.slice(m.s,m.e).replace(/[^\n]/g,' ');at=m.e;});return out+text.slice(at);}
  function num(v){var t=String(v).trim().replace(/−/g,'-');return /^[+-]?\d+(?:[.,]\d+)?$/.test(t)?Number(t.replace(',','.')):null;}
  function key(n){return String(n||'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('fi');}
  function okIso(y,m,d){var x=new Date(y,m-1,d);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d;}
  /* Päivät tekstistä: {d: [iso], amb: true jos jakso tai toistuva, spans} */
  function daysIn(t,base,past){var out=[],amb=false,sp=[],re=/\b(\d{4})-(\d{2})-(\d{2})\b/g,m,masked=t;
    while((m=re.exec(t))){if(okIso(+m[1],+m[2],+m[3]))out.push(m[0]);sp.push([m.index,re.lastIndex]);masked=masked.slice(0,m.index)+m[0].replace(/./g,' ')+masked.slice(re.lastIndex);}
    var b0=base instanceof Date&&!isNaN(base.getTime())?base:new Date(),lim=isoD(addDays(b0,1));
    parseDates(masked,b0).forEach(function(o){if(o.bare||!o.R||o.s===undefined)return;sp.push([o.s,o.e]);
      if(o.rec||o.a!==o.b){amb=true;return;}var a=o.a,src=t.slice(o.s,o.e);
      if(past&&a>lim&&/\d{1,2}\.\d{1,2}\./.test(src)&&!/\d{1,2}\.\d{1,2}\.\s*\d{2,4}/.test(src)&&!/[a-zåäö]{2}/i.test(src))a=String(+a.slice(0,4)-1)+a.slice(4);
      out.push(a);});
    return {d:out,amb:amb,sp:sp};}
  function uniq(a){var o=[];a.forEach(function(x){if(o.indexOf(x)<0)o.push(x);});return o.sort();}
  /* Onko etuosa kokonaan päivämääriä, erottimia ja täytesanoja? Palauttaa päivät tai null. */
  function headDays(head,base){if(!/\d|eilen|tänään|tanaan|toissa|huomenna/i.test(head))return null;var D=daysIn(head,base,true);if(!D.d.length||D.amb)return null;
    var rest=head.split('');D.sp.forEach(function(p){for(var k=p[0];k<p[1];k++)rest[k]=' ';});
    var ok=rest.join('').split(/[\s,;&+\/.\-–—]+/).every(function(w){return !w||FILL[w.toLocaleLowerCase('fi')];});
    return ok?uniq(D.d):null;}
  function sections(text){var SP=sepParts(text);return SP&&SP.length?SP:[{s:0,e:text.length,t:text}];}
  /* Havainnot: {s,e, nimi, key, arvo, luku, paivat, lahde:'merkintä'|'osio'|'', syy:''|'ei'|'monta', ds,de (päiväosa), ns,ne, vs,ve} */
  function parse(text,created){text=String(text||'');if(text.indexOf('!!')<0&&text.indexOf('((')<0)return [];
    var base=created instanceof Date?created:new Date(created||Date.now());if(isNaN(base.getTime()))base=new Date();
    var M=marks(text,base);if(!M.length)return [];
    var masked=mask(KAAVA.maskCells(text),M),secs=sections(masked),secDay={};
    function secOf(i){for(var k=0;k<secs.length;k++)if(i>=secs[k].s&&i<secs[k].e)return k;var best=0;secs.forEach(function(p,k){if(p.s<=i)best=k;});return best;}
    function dayOfSec(k){if(secDay[k])return secDay[k];var D=daysIn(secs[k].t,base),u=uniq(D.d);
      return (secDay[k]=D.amb||u.length>1?{d:[],syy:'monta'}:u.length?{d:u,syy:''}:{d:[],syy:'ei'});}
    var out=[];
    M.forEach(function(m){
      if(m.fields){m.fields.forEach(function(field){
        out.push(Object.assign({s:m.s,e:m.e,block:m,kohde:m.kohde,kohdeKey:m.kohdeKey,kello:m.kello,viikko:m.viikko||'',tagit:m.tagit,
          paivat:m.paivat,lahde:m.paivat.length?'merkintä':'',syy:'',ds:m.ds,de:m.de},field));
      });return;}
      var cs=m.s+2,inner=text.slice(cs,m.e-2),c1=inner.indexOf(':'),head=inner.slice(0,c1),rest=inner.slice(c1+1),days=null,ds=-1,de=-1;
      var c2=rest.indexOf(':');
      if(c2>=0&&(days=headDays(head,base))){ds=cs;de=cs+c1+1;var off=c1+1;inner=rest;c1=c2;cs+=off;head=inner.slice(0,c1);rest=inner.slice(c1+1);}
      var nimi=head.trim(),arvo=rest.trim();if(!nimi||!arvo)return;
      var lead=head.length-head.replace(/^\s+/,'').length,vlead=rest.length-rest.replace(/^\s+/,'').length;
      var o={s:m.s,e:m.e,nimi:nimi,key:key(nimi),arvo:arvo,luku:num(arvo),paivat:[],lahde:'',syy:'',ds:ds,de:de,
        ns:cs+lead,ne:cs+lead+nimi.length,vs:cs+c1+1+vlead,ve:cs+c1+1+vlead+arvo.length};
      if(days){o.paivat=days;o.lahde='merkintä';}
      else{var S=dayOfSec(secOf(m.s));o.paivat=S.d.slice();o.lahde=S.d.length?'osio':'';o.syy=S.syy;}
      out.push(o);});
    return out;}
  /* Luettelo muistiinpanoista [{text, created, …}] → [{nimi, key, obs:[{n: muistiinpano, o: havainto}]}] nimen mukaan */
  var observations=new WeakMap();
  function observe(note){
    var previous=observations.get(note);
    if(previous&&previous.text===note.text&&previous.created===note.created)return previous.values;
    var values=parse(note.text,note.created);
    observations.set(note,{text:note.text,created:note.created,values:values});
    return values;
  }
  function luettelo(notes){var by=new Map();(notes||[]).forEach(function(n){observe(n).forEach(function(o){
      if(!by.has(o.key))by.set(o.key,{nimi:o.nimi,key:o.key,obs:[]});
      by.get(o.key).obs.push({n:n,o:o});
    });});
    return Array.from(by.values()).sort(function(a,b){return a.nimi.localeCompare(b.nimi,'fi');});}
  /* 0.66: kojelaudan muuttujaruutu. R = {muuttuja, laske: viimeisin|summa|keskiarvo|min|max|maara, aika: ''|päiviä, tunniste, kansio}.
     Piste = havainnon yksi päivä (päivätön havainto = yksi piste ilman päivää, mukana vain aikavälillä Kaikki). Tyhjä merkintä ei synny
     (jäsennys ohittaa), kirjattu nolla lasketaan. Määrä laskee myös tekstiarvot. Viimeisin = myöhäisin päivä (päivätön viimeisenä).
     Sarja: päivän arvo = summa (summa), määrä (maara) tai keskiarvo (muut); puuttuva päivä = null (aukko kuvaajassa). */
  function fieldText(value,literal,mode){
    var comma=mode==='comma'&&value.includes(',')&&num(value)===null&&!quantity(value);
    return literal||comma||/[|"\r\n()]|[“”„]/.test(value)||mode==='semicolon'&&/[;,]/.test(value)&&num(value)===null&&!quantity(value)
      ||mode==='pipe'&&value.includes('=')?JSON.stringify(value):value;
  }
  function format(name,value,subject,stamp,tag,id){return formatMany([{name:name,value:value}],subject,stamp,tag,id);}
  function formatMany(pairs,subject,stamp,tag,id){
    if(!pairs||!pairs.length||subject&&!validName(subject))return '';
    if(pairs.some(function(p){return !validName(p.name)||!p.value||/[\r\n]/.test(p.value);}))return '';
    var date=/^(\d{4}-\d\d-\d\d)(?:[ T](\d\d:\d\d))?$/.exec(stamp||'');
    var prefix=date?fiDate(date[1])+(date[2]?' klo '+date[2].replace(':','.'):'')+'; ':stamp?stamp+'; ':'';
    var title=subject?(/[,:=|@";]/.test(subject)?JSON.stringify(subject):subject)+': ':'';
    var fields=pairs.map(function(p){
      return (/[,=|";]/.test(p.name)?JSON.stringify(p.name):p.name)+' = '+fieldText(p.value,!!p.literal,'semicolon');
    });
    if(tag)fields.push('#'+tag);
    if(id)fields.push('^'+id);
    return '(('+prefix+title+fields.join('; ')+'))';
  }
  function sameTarget(observation,subject){return (observation.kohdeKey||'')===key(subject);}
  function moment(day,clock){return day+(clock?' '+clock:'');}
  function summary(points,mode){
    if(mode==='maara')return points.length;
    if(!points.length)return null;
    if(mode==='arvo')return points.length===1?points[0].v??points[0].a:points.length+' arvoa';
    if(mode==='luettelo')return points.map(function(p){return p.a;}).join(', ');
    if(mode==='viimeisin'){
      var last=points.reduce(function(a,b){return a.when>=b.when?a:b;});
      var tied=points.filter(function(p){return p.when===last.when;});
      return tied.length===1?last.v??last.a:tied.length+' arvoa';
    }
    var nums=points.map(function(p){return p.v;}).filter(Number.isFinite);
    if(!nums.length)return null;
    if(mode==='min')return nums.reduce(function(a,b){return Math.min(a,b);});
    if(mode==='max')return nums.reduce(function(a,b){return Math.max(a,b);});
    var sum=nums.reduce(function(a,b){return a+b;},0);
    return mode==='summa'?sum:sum/nums.length;
  }
  var LASKE=['arvo','viimeisin','luettelo','summa','keskiarvo','min','max','maara'];
  function fieldObservation(n,name,fields){
    var result=fields.value(n,name);
    if(result.error||result.value===null||result.value===undefined)return [];
    var value=String(result.value).trim();
    if(!value)return [];
    var day=n.date||(/^paivat\/\d{4}\/(\d{4}-\d{2}-\d{2})\.md$/.exec(n.vp||'')||[])[1];
    if(!day&&n.created&&VAULT.creationPrecision(n)){var date=new Date(n.created);if(!isNaN(date.getTime()))day=isoD(date);}
    var number=typeof result.value==='number'?result.value:num(value);
    return [{key:key(name),arvo:value,luku:Number.isFinite(number)?number:null,paivat:day?[day]:[]}];
  }
  function ruutu(notes,R,today,fields,resolve,series,candidates){
    var k0=key(R.muuttuja),tag=String(R.tunniste||'').trim().replace(/^#/,''),dir=String(R.kansio||'').trim().replace(/^\/+|\/+$/g,'');
    var fromField=R.lahde==='kentta';
    if(resolve&&!fromField)k0=resolve('variables',R.muuttuja).key;
    var laske=LASKE.indexOf(R.laske)>=0?R.laske:'viimeisin',N=Math.max(0,Math.floor(+R.aika||0)),from=N?isoD(addDays(fromIso(today),-(N-1))):'';
    if(tag&&typeof noteTagKey==='function')tag=noteTagKey(tag)||tag.toLocaleLowerCase('fi');
    var start=R.alku||from,stop=R.loppu||(N?today:''),subject=resolve?resolve('subjects',R.kohde).key:key(R.kohde),
      ownTag=noteTagKey(R.havaintotunniste),pts=[],src=[];
    function addNote(n,picked){if(dir&&String(n.vp||'').indexOf(dir+'/')!==0)return;
      if(tag&&noteTags(n).indexOf(tag)<0)return;
      var observations=picked||(fromField?(fields?fieldObservation(n,R.muuttuja,fields):[]):observe(n));
      observations.forEach(function(o){
        var v=resolve&&!fromField?resolve('variables',o.nimi).key:o.key,
          s=resolve?resolve('subjects',o.kohde).key:o.kohdeKey;
        if(R.kohteet?!R.kohteet.has(s):subject&&s!==subject)return;
        var matches=v===k0;
        if(!matches&&R.paljasYksikkö&&!unitParts(R.muuttuja).unit){
          var base=unitParts(o.nimi).name;
          matches=(resolve?resolve('variables',base).key:key(base))===k0;
        }
        if(!matches||ownTag&&!(o.tagit||[]).includes(ownTag))return;
        var used=false,W=!o.paivat.length&&o.viikko&&weekDays(o.viikko);
        /* Viikkohavainto: yksi piste, mukana jos viikko osuu aikaväliin; ei päiväsarjassa. */
        if(W){if(!(start&&W.sun<start||stop&&W.mon>stop)){pts.push({d:'',w:o.viikko,v:o.luku,a:o.arvo,when:moment(W.mon,''),n:n,o:o});used=true;}}
        else (o.paivat.length?o.paivat:['']).forEach(function(d){
        if((start||stop)&&(!d||start&&d<start||stop&&d>stop))return;pts.push({d:d,v:o.luku,a:o.arvo,when:moment(d,o.kello),n:n,o:o});used=true;});if(used)src.push({n:n,o:o});});}
    if(candidates)candidates.forEach(function(picked,n){addNote(n,picked);});
    else (notes||[]).forEach(function(n){addNote(n);});
    var nums=pts.filter(function(p){return p.v!==null;}).map(function(p){return p.v;}),last=null,val=null;
    pts.forEach(function(p){if(!last||p.when>=last.when)last=p;});
    function sum(a){return a.reduce(function(x,y){return x+y;},0);}
    function numericResult(values,mode){
      if(!values.length)return null;
      if(mode==='summa')return sum(values);
      if(mode==='min')return values.reduce(function(a,b){return Math.min(a,b);});
      if(mode==='max')return values.reduce(function(a,b){return Math.max(a,b);});
      return sum(values)/values.length;
    }
    if(laske==='viimeisin'&&!pts.some(function(p){return p.o.block;}))val=last?(last.v!==null?last.v:last.a):null;
    else val=summary(pts,laske);
    var days=pts.filter(function(p){return p.d;}).map(function(p){return p.d;}).sort(),sarja=[];
    if(series!==false&&days.length){var a=start||days[0],b=stop||(today>days[days.length-1]?today:days[days.length-1]);
      if(isoD(addDays(fromIso(b),-365))>a)a=isoD(addDays(fromIso(b),-365));
      for(var d=a;d<=b;d=isoD(addDays(fromIso(d),1))){var P=pts.filter(function(p){return p.d===d;}),V=P.filter(function(p){return p.v!==null;}).map(function(p){return p.v;});
         var v=P.some(function(p){return p.o.block;})?summary(P,laske):laske==='maara'?(P.length||null):fromField&&laske==='viimeisin'&&P.length
           ?P[P.length-1].v:numericResult(V,fromField||laske==='summa'?laske:'keskiarvo');
         sarja.push({d:d,v:Number.isFinite(v)?v:null});}}
    return {arvo:val,laske:laske,pisteet:pts.length,luvut:nums.length,viimeisin:last,lahteet:src,sarja:sarja,havainnot:pts};}
  function maskModern(text,base){return text&&text.includes('((')?mask(text,marks(text,base).filter(function(m){return m.fields;})):text;}
  return {marks:marks,mask:mask,maskModern:maskModern,parse:parse,observe:observe,luettelo:luettelo,num:num,key:key,ruutu:ruutu,LASKE:LASKE,
    weekOf:weekOf,weekDays:weekDays,weekLabel:weekLabel,parseWeek:parseWeek,parseWhen:parseWhen,obsWhen:obsWhen,
    format:format,formatMany:formatMany,fieldText:fieldText,unitParts:unitParts,unitKey:unitKey,sameTarget:sameTarget,moment:moment,summary:summary,validName:validName};
})();

var VAULT=(function(){
var HIDE=/^(ohjeet|pohjat|yllapito|arkisto|data|liitteet|taulukot|toistuvat|listat)\//;
function visible(p){p=String(p||'');return /\.md$/i.test(p)&&p.indexOf('/')>0&&!HIDE.test(p)&&!/(^|\/)[_.]/.test(p);}
function split(md){md=String(md==null?'':md);var m=/^---\n([\s\S]*?)\n---(\n|$)/.exec(md);if(!m)return {fm:null,body:md};return {fm:m[1].split('\n'),body:md.slice(m[0].length)};}
function fmGet(L,k){if(!L)return '';for(var i=0;i<L.length;i++){var m=/^([A-Za-z0-9_-]+):[ \t]?(.*)$/.exec(L[i]);if(m&&m[1]===k)return m[2].trim();}return '';}
function fmSet(L,k,v){var out=[],done=false;(L||[]).forEach(function(l){var m=/^([A-Za-z0-9_-]+):/.exec(l);if(m&&m[1]===k){if(v!==null&&!done)out.push(k+': '+v);done=true;return;}out.push(l);});
  if(!done&&v!==null)out.push(k+': '+v);return out;}
function pad(n){return n<10?'0'+n:''+n;}
function dayIso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function noon(iso){var m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(iso||''));return m?new Date(+m[1],+m[2]-1,+m[3],12,0,0).toISOString():'';}
var CORE={id:1,text:1,created:1,edited:1,vp:1,vh:1,vpre:1,vpost:1,vfm:1,vnofm:1};
function empty(v){return v===undefined||v===null||v===''||v===false||(Array.isArray(v)&&!v.length)||(typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length);}
function extras(N,c0){var o={};Object.keys(N).filter(function(k){return !CORE[k]&&k.charAt(0)!=='_'&&!empty(N[k]);}).sort().forEach(function(k){o[k]=N[k];});
  if(N.created&&N.created!==c0)o.c=N.created;if(N.edited&&N.edited!==N.created)o.e=N.edited;return Object.keys(o).length?o:null;}
function hash(s){var h=5381;s=String(s);for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36);}
function idOf(p){return 'v'+hash(p);}
function dateOfPath(p){var m=/(\d{4})-(\d\d)-(\d\d)[^/]*\.md$/.exec(String(p||''));return m?m[1]+'-'+m[2]+'-'+m[3]:'';}
function created0(fm,path){return noon(fmGet(fm,'luotu'))||noon(dateOfPath(path))||new Date(2026,0,1,12).toISOString();}
// Vanha kalenterimoottori käyttää vertailupäivää myös päivättömille tuontitiedostoille.
function creationPrecision(note){
  if(!note.vp||!('vfm' in note||note.vnofm)||note.created!==created0(note.vfm,note.vp))return 'time';
  if(noon(fmGet(note.vfm,'luotu'))||dateOfPath(note.vp))return 'day';
  return '';
}
/* Tiedosto -> Juuren muistiinpano */
function noteOf(path,md){var S=split(md),body=S.body,pre=/^\s*/.exec(body)[0],rest=body.slice(pre.length),post=/\s*$/.exec(rest)[0],core=rest.slice(0,rest.length-post.length),vh=/^# /.test(core);
  var N={id:idOf(path),vp:path,vfm:S.fm,vpre:pre,vpost:post,vh:vh,text:vh?core.slice(2):core};if(!S.fm)N.vnofm=true;
  N.created=created0(S.fm,path);N.edited=N.created;
  var j=fmGet(S.fm,'juuri');if(j){try{var o=JSON.parse(j);if('done' in o)N._hd=1;Object.keys(o).forEach(function(k){if(k==='c')N.created=String(o.c);else if(k==='e')N.edited=String(o.e);else if(!CORE[k])N[k]=o[k];});}catch(e){}}
  /* Kaikki 0.34 (Emil 22.11.2026, kohta 17): luettava kuittausrivi `kuitattu: 2026-11-22 16:00, 2026-11-29`. Lukee myös vanhan juuri.pts:n. */
  var kv=fmGet(S.fm,'kuitattu');if(kv){var P=N.pts&&typeof N.pts==='object'?N.pts:{};kv.split(',').map(function(x){return x.trim().replace(/^(\d{4}-\d{2}-\d{2})\s+(?:klo\s+)?(\d{1,2})[.:](\d{2})/,function(a,d,h,mi){return d+' '+(h.length<2?'0'+h:h)+':'+mi;});}).filter(Boolean).forEach(function(k){if(!P[k]){var m=/^(\d{4}-\d{2}-\d{2})(?: (\d{1,2}:\d{2}))?/.exec(k);P[k]=m?m[1]+'T'+(m[2]?(m[2].length<5?'0'+m[2]:m[2]):'12:00')+':00':k;}});if(Object.keys(P).length)N.pts=P;N._kv=1;}
  N._pts0=JSON.stringify(N.pts||null);
  if(!N.edited)N.edited=N.created;return N;}
function kvKeys(kv){return String(kv||'').split(',').map(function(x){return x.trim().replace(/^(\d{4}-\d{2}-\d{2})\s+(?:klo\s+)?(\d{1,2})[.:](\d{2})/,function(a,d,h,mi){return d+' '+(h.length<2?'0'+h:h)+':'+mi;});}).filter(Boolean).sort();}
function titleLine(t){var l=String(t||'').split('\n').filter(function(x){return x.trim();})[0]||'';return l.replace(/^#+\s*/,'').replace(/\s+/g,' ').trim().slice(0,80);}
/* Juuren muistiinpano -> tiedosto. Uusi (ei vfm:ää): Inbox-muistiinpano, jonka alkutiedot appi omistaa. */
function mdOf(N){var fm=N.vfm?N.vfm.slice():null,body=(N.vpre||'')+(N.vh?'# ':'')+(N.text||'')+(N.vpost===undefined?'\n':N.vpost);
  if(!fm&&!N.vnofm)fm=['tyyppi: inbox','otsikko: '+titleLine(N.text),'kuvaus: ','luotu: '+dayIso(new Date(N.created||Date.now())),'lahde: emil'];
  else if(fm&&fmGet(fm,'tyyppi')==='inbox'&&fmGet(fm,'lahde')==='emil'&&fmGet(fm,'otsikko')!==titleLine(N.text))fm=fmSet(fm,'otsikko',titleLine(N.text));
  var x=extras(N,created0(fm,N.vp)),pk=N.pts&&typeof N.pts==='object'?Object.keys(N.pts).sort():[],kvNew=N._kv||JSON.stringify(N.pts||null)!==N._pts0;
  /* Valmis-tila johdetaan myös päättyneestä toistosta ilman kuittausriviä. */
  if(x&&x.done&&(N.vp||(fm&&pk.length))&&!N._hd){
    var legacyDone=false;
    try{legacyDone=Object.prototype.hasOwnProperty.call(JSON.parse(fmGet(fm,'juuri')||'{}'),'done');}catch(e){}
    if(!legacyDone){delete x.done;if(!Object.keys(x).length)x=null;}
  }
  if(fm&&kvNew){if(pk.length){if(x){delete x.pts;if(!Object.keys(x).length)x=null;}var kc=fmGet(fm,'kuitattu'),kn=kvKeys(kc);if(kn.join(', ')!==pk.join(', '))fm=fmSet(fm,'kuitattu',pk.join(', '));}else fm=fmSet(fm,'kuitattu',null);}
  if(!fm){if(!x)return body;fm=[];}
  fm=fmSet(fm,'juuri',x?JSON.stringify(x):null);
  return '---\n'+fm.join('\n')+'\n---\n'+body;}
function slug(s,max){s=String(s||'').toLowerCase().replace(/[äå]/g,'a').replace(/ö/g,'o').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');s=s.slice(0,max||40).replace(/-+$/,'');return s;}
/* Uuden muistiinpanon polku: inbox/VVVV-KK-PP-HHMM-alku.md, yksilöllinen */
function newPath(N,taken){var d=new Date(N.created||Date.now()),base='inbox/'+dayIso(d)+'-'+pad(d.getHours())+pad(d.getMinutes()),s=slug(titleLine(N.text),32),p=base+(s?'-'+s:'')+'.md',i=2;
  while(taken(p))p=base+(s?'-'+s:'')+'-'+(i++)+'.md';return p;}
/* 0.2: nakyy: ei = tekoälyn työmuistiinpano, ei näy apissa */
/* 0.3 (Emil 22.11.2026): muistiinpanon laji alkutiedoista. lahde emil (tai puuttuu) = oma, emil+… = yhdessä, muu = tekoäly.
   Tekoälylle = ohjeet/-kansio, nakyy: ei tai tyyppi: ohje (luokka voittaa lähteen). Oletuksena piilossa, näkyy suodattimella. */
var KINDS={oma:'Omat',yhdessa:'Yhdessä tehdyt',tekoaly:'Tekoälyn kirjoittamat',ohje:'Tekoälylle'};
var SRCP={std:['oma','yhdessa','tekoaly'],oma:['oma'],emil:['oma','yhdessa'],ai:['tekoaly'],ohje:['ohje'],all:['oma','yhdessa','tekoaly','ohje']};
function srcOf(L){var s=fmGet(L,'lahde').toLowerCase().replace(/\s+/g,'');if(!s||s==='emil'||/^\{\{/.test(s))return 'oma';return /(^|\+)emil(\+|$)/.test(s)?'yhdessa':'tekoaly';}
function kindOf(p,L){if(/^ohjeet\//.test(String(p||''))||fmGet(L,'nakyy').toLowerCase()==='ei'||fmGet(L,'tyyppi').toLowerCase()==='ohje')return 'ohje';return srcOf(L);}
function seen(p){p=String(p||'');return visible(p)||(/^ohjeet\/.+\.md$/i.test(p)&&!/(^|\/)[_.]/.test(p));}
function shown(p,md,pre){if(!seen(p))return false;return (SRCP[pre]||SRCP.std).indexOf(kindOf(p,split(md).fm))>=0;}
/* 0.2: markdown-merkit tekstissä: {s,e,v} v = 256 merkki, 512 otsikkorivi, 1024 lihavoitu, 2048 luettelomerkki */
function mdMarks(t){var out=[],lines=String(t||'').split('\n'),s=0;lines.forEach(function(L){var h=/^(#{1,6} )/.exec(L),li=/^(\s*)([-*+]) /.exec(L),q=/^(\s*>\s?)/.exec(L),b=/\*\*([^*\n]+?)\*\*/g,x;
    if(h){out.push({s:s,e:s+h[1].length,v:256});out.push({s:s+h[1].length,e:s+L.length,v:512});}
    else if(q)out.push({s:s,e:s+q[1].length,v:256|4096});/* 0.2.1/0.3: lainausmerkki > = tekoälyn lisäys; lukunäkymässä pieni ✦ */
    else if(li)out.push({s:s+li[1].length,e:s+li[1].length+2,v:256|2048});
    while((x=b.exec(L))){var a=s+x.index,n=x[1].length;out.push({s:a,e:a+2,v:256});out.push({s:a+2,e:a+2+n,v:1024});out.push({s:a+2+n,e:a+4+n,v:256});}
    s+=L.length+1;});return out;}
/* 0.5: vaultin linkit [[nimi]] ja [[nimi|teksti]] (Emil 22.11.2026). {s,e,slug,alias,ss,se,as,ae} */
function links(t){var out=[],re=/\[\[([^\]|\n]+?)(?:\|([^\]\n]+?))?\]\]/g,m;t=String(t||'');while((m=re.exec(t))){var s0=m.index,sl=m[1],al=m[2];
    out.push({s:s0,e:s0+m[0].length,slug:sl.trim(),alias:al?al.trim():'',ss:s0+2,se:s0+2+sl.length,as:al?s0+3+sl.length:-1,ae:al?s0+3+sl.length+al.length:-1});}return out;}
function linkSlug(p){return String(p||'').replace(/^.*\//,'').replace(/\.md$/i,'');}
/* Kortin teksti ilman merkkejä: ## pois, luettelo pisteeksi, ** pois, linkki otsikoksi (title(slug) tai nimi) */
function plainText(t,title){return String(t||'').replace(/\[\[([^\]|\n]+?)(?:\|([^\]\n]+?))?\]\]/g,function(x,a,b){return b?b.trim():((title&&title(a.trim()))||a.trim());})
  .split('\n').map(function(L){return L.replace(/^(\s*)#{1,6}\s+/,'$1').replace(/^(\s*)[-*+]\s+/,'$1• ').replace(/^\s*>\s?/,'').replace(/\*\*([^*]+?)\*\*/g,'$1');}).join('\n');}
function mdPlain(l){l=String(l||'').replace(/\[\[([^\]|\n]+?)(?:\|([^\]\n]+?))?\]\]/g,function(x,a,b){return (b||a).trim();});return String(l||'').replace(/^\s*>\s?/,'').replace(/^\s*#{1,6}\s+/,'').replace(/^\s*[-*+]\s+/,'').replace(/\*\*([^*]+?)\*\*/g,'$1');}
return {links:links,linkSlug:linkSlug,plainText:plainText,shown:shown,kindOf:kindOf,srcOf:srcOf,KINDS:KINDS,SRCP:SRCP,mdMarks:mdMarks,mdPlain:mdPlain,visible:visible,split:split,fmGet:fmGet,fmSet:fmSet,creationPrecision:creationPrecision,noteOf:noteOf,mdOf:mdOf,idOf:idOf,slug:slug,newPath:newPath,titleLine:titleLine,extras:extras};
})();
return {KAAVA,MUUTTUJA,VAULT};
})();
