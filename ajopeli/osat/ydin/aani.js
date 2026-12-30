// Kaikki äänet syntyvät laitteessa: ei äänitiedostoja.
function pelinaanet(){
  'use strict';
  const {min,max,abs,sin,cos,hypot,random}=Math,{sat,lerp}=Maa,rand=(a,b)=>a+(b-a)*random();
  let ctx=null,out=null,on=true,N=null,pink=null,loops=null,live=0,nextStep=0;
  // Tuulen kohina paikallaan ja sen korkeus hertseinä.
  const tausta={ilma:.10,savel:260};
  const Context=window.AudioContext||window.webkitAudioContext;
  function wake(){
    if(!on||!Context)return;
    try{
      if(!ctx)build();
      if(ctx.state!=='running')ctx.resume?.().catch?.(()=>{});
    }catch{ctx=null}
  }
  function build(){
    ctx=new Context();
    const c=ctx.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=5;c.connect(ctx.destination);
    out=ctx.createGain();out.gain.value=.8;out.connect(c);
    N=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=N.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1;
    pink=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const e=pink.getChannelData(0);let a=0,b=0;for(let i=0;i<e.length;i++){const w=random()*2-1;a=.985*a+.12*w;b=.86*b+.2*w;e[i]=(a+b)*.55}
    const gain=v=>{const g=ctx.createGain();g.gain.value=v;return g},filter=(t,f,q=1)=>{const n=ctx.createBiquadFilter();n.type=t;n.frequency.value=f;n.Q.value=q;return n};
    const noiseLoop=(buf,f)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;const g=gain(0);s.connect(f).connect(g).connect(out);s.start(0,random());return {f,g}};
    // Yksisylinterinen: matala pulssi, sen kerrannaiset ja karheus särön läpi.
    const mixer=gain(1),shaper=ctx.createWaveShaper(),curve=new Float32Array(512);for(let i=0;i<512;i++){const x=i/256-1;curve[i]=Math.tanh(x*2.6+.35)-.33}shaper.curve=curve;
    const pulse=ctx.createOscillator();pulse.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(12),new Float32Array([0,1,.75,.62,.30,.42,.18,.24,.10,.12,.05,.06])));
    const buzz=ctx.createOscillator();buzz.type='sawtooth';const buzzGain=gain(.18);
    const puffs=ctx.createBufferSource();puffs.buffer=N;puffs.loop=true;const puffGain=gain(.0),puffFilter=filter('bandpass',420,.8),chop=gain(.5),chopper=ctx.createOscillator();chopper.type='sawtooth';chopper.connect(chop.gain);
    const muffler=filter('lowpass',700,1.1),body=filter('peaking',190,1.2);body.gain.value=7;const engine=gain(0);
    pulse.connect(mixer);buzz.connect(buzzGain).connect(mixer);puffs.connect(puffFilter).connect(chop).connect(puffGain).connect(mixer);
    mixer.connect(shaper).connect(body).connect(muffler).connect(engine).connect(out);
    for(const o of [pulse,buzz,chopper])o.start();puffs.start();
    loops={pulse,buzz,buzzGain,chopper,puffGain,muffler,engine,wind:noiseLoop(pink,filter('bandpass',420,.6)),tyre:noiseLoop(pink,filter('lowpass',520,.7)),skid:noiseLoop(N,filter('bandpass',1150,3.2)),vinku:(()=>{const f=filter('bandpass',900,.5),g=gain(0),o=[1,2.02,3.01].map((k,i)=>{const n=ctx.createOscillator(),v=gain([.8,.34,.12][i]);n.type=i?'triangle':'sine';n.connect(v).connect(f);n.start();return n});f.connect(g).connect(out);return {o,f,g}})(),air:noiseLoop(pink,filter('lowpass',260,.4)),rocket:noiseLoop(pink,filter('lowpass',520,.9))};
    // Lähin kilpailija: yksi kevyt moottori, jonka puoli ja etäisyys kuuluvat.
    const o=ctx.createOscillator(),f=filter('lowpass',620,1.4),g=gain(0),p=ctx.createStereoPanner?.()||gain(1);o.type='sawtooth';o.connect(f).connect(g).connect(p).connect(out);o.start();loops.muu={o,f,g,p};
  }
  const set=(p,v,t=.05)=>p.setTargetAtTime(v,ctx.currentTime,t);
  function tone({f=200,to=f,t=.2,v=.3,type='sine',at=0,pan=0,a=.004}){
    const o=ctx.createOscillator(),g=ctx.createGain(),s=ctx.currentTime+at;o.type=type;o.frequency.setValueAtTime(max(20,f),s);o.frequency.exponentialRampToValueAtTime(max(20,to),s+t);
    g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(v,s+a);g.gain.exponentialRampToValueAtTime(.0001,s+t);o.connect(g);side(g,pan);o.start(s);o.stop(s+t+.03);
  }
  function hiss({f=1000,to=f,q=1,t=.2,v=.3,type='bandpass',at=0,pan=0,a=.004}){
    const o=ctx.createBufferSource(),n=ctx.createBiquadFilter(),g=ctx.createGain(),s=ctx.currentTime+at;o.buffer=N;n.type=type;n.Q.value=q;n.frequency.setValueAtTime(f,s);n.frequency.exponentialRampToValueAtTime(max(30,to),s+t);
    g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(v,s+a);g.gain.exponentialRampToValueAtTime(.0001,s+t);o.connect(n).connect(g);side(g,pan);o.start(s,random()*1.4,t+.05);
  }
  function side(g,pan){if(ctx.createStereoPanner&&abs(pan)>.02){const p=ctx.createStereoPanner();p.pan.value=max(-1,min(1,pan));g.connect(p).connect(out)}else g.connect(out)}
  // oma: pelaajan pyörä. Muiden äänet vaimenevat etäisyyden mukaan.
  function events(list,g,yaw,oma=true,minusta=g){
    if(!ctx||!on||ctx.state!=='running')return;
    const p=minusta.boy,where=e=>{const x=e.x-p.x,z=e.z-p.z,d=hypot(x,z)||1;return [(x*cos(yaw)-z*sin(yaw))/max(d,6)*.8,1/(1+d*.05)]};
    const [sivu,taso]=oma?[0,1]:where(g.boy);if(taso<.18)return;
    for(const e of list)switch(e.k){
      case 'kaatui':hiss({f:700,to:120,t:.5,v:(.5+.3*e.power)*taso,type:'lowpass',pan:sivu});tone({f:120,to:38,t:.4,v:.6*taso,pan:sivu});for(let i=0;i<4;i++)tone({f:rand(700,2200),to:rand(400,900),t:.12,v:.10*taso,type:'square',at:.05+i*rand(.05,.12),pan:sivu});break;
      case 'alastulo':tone({f:115,to:42,t:.22,v:(.25+.45*e.power)*taso,pan:sivu});hiss({f:900,to:200,t:.2,v:(.10+.25*e.power)*taso,type:'lowpass',pan:sivu});break;
      case 'kolahti':{const [q,v]=where(e);tone({f:e.rail?520:210,to:e.rail?380:70,t:.2,v:(.15+.4*e.power)*v,type:'triangle',pan:q});hiss({f:2600,to:900,t:.14,v:.28*v,pan:q});break}
      case 'tonaisy':{const [q,v]=where(e);tone({f:170,to:64,t:.16,v:(.14+.34*e.power)*v,type:'triangle',pan:q});hiss({f:2100,to:700,t:.10,v:(.10+.24*e.power)*v,pan:q});break}
      case 'paalu':tone({f:430,to:190,t:.1,v:.2*taso,type:'triangle',pan:sivu});hiss({f:2100,to:800,t:.07,v:.2*taso,pan:sivu});break;
      case 'selkaan':if(!oma)break;hiss({f:320,to:900,t:.12,v:.2,at:.3});for(let i=0;i<3;i++)tone({f:58,to:82,t:.11,v:.28,type:'sawtooth',at:.32+i*.1});break;
      case 'liidin':hiss({f:260,to:1500,t:.30,v:.30,q:.8,a:.05});for(let i=0;i<4;i++)hiss({f:900+i*160,to:380,t:.07,v:.26,q:.9,at:.10+i*.075});tone({f:92,to:54,t:.5,v:.30,type:'sawtooth',at:.05});break;
      case 'taittui':for(let i=0;i<5;i++)hiss({f:1300-i*170,to:420,t:.06,v:.20,q:1,at:i*.07});tone({f:310,to:170,t:.09,v:.16,type:'square',at:.40});break;
      case 'laskenta':tone({f:440,to:440,t:.22,v:.20,type:'triangle',a:.01});break;
      case 'lahto':tone({f:880,to:880,t:.55,v:.22,type:'triangle',a:.01});break;
      case 'maali':for(const [i,f] of [294,440,587].entries())tone({f,to:f,t:1.1,v:.11,type:'triangle',at:i*.12,a:.03});break;
    }
  }
  function frame(g,playing,dt,yaw,muut=[]){
    if(!ctx||ctx.state!=='running')return;
    const l=loops,b=g.bike,p=g.boy,ride=p.on&&!p.fall,v=abs(b.v),k=playing&&on?1:0,far=ride?1:1/(1+hypot(b.x-p.x,b.z-p.z)*.09),running=b.rpm>.03||ride;
    // Pyörä jyrisee, karting käy korkeammalla ja kireämmin, ja skuutti vain vinkuu vauhdin mukaan.
    const laji=g.ajoneuvo.id,sahko=laji==='skuutti',kart=laji==='karting',rpm=max(.10,b.rpm),hz=kart?56+172*rpm:34+118*rpm;
    set(l.pulse.frequency,hz,.03);set(l.buzz.frequency,hz*2.01,.03);set(l.chopper.frequency,hz*.5,.03);
    set(l.buzzGain.gain,.10+.34*b.gas,.05);set(l.puffGain.gain,.30+.5*b.gas,.05);set(l.muffler.frequency,(380+1500*rpm*(.35+.65*b.gas)+500*b.gas)*(kart?1.45:1),.05);
    set(l.engine.gain,sahko?0:k*far*(kart?.82:1)*(running?(ride?.085+.17*b.gas+.05*rpm:.07*b.rpm):0),.07);
    if(sahko){const f=130+21*v+26*b.gas;l.vinku.o.forEach((o,i)=>set(o.frequency,f*[1,2.02,3.01][i],.05));set(l.vinku.f.frequency,420+34*v,.06)}
    set(l.vinku.g.gain,sahko?k*far*(ride?sat(v/2.5)*(.035+.075*b.gas+.035*b.brake):0):0,.06);
    set(l.wind.g.gain,k*(ride?.42*sat((v-6)/32)**1.6:0));set(l.wind.f.frequency,320+22*min(v,75));
    const tar=b.tar??1,ground=ride&&!b.air&&!b.wing?1:0;
    set(l.rocket.g.gain,k*(ride&&b.wing?.20+.34*b.gas:0),.10);set(l.rocket.f.frequency,300+620*b.gas+1.6*v,.10);
    set(l.tyre.g.gain,k*ground*sat(v/20)*(.05+.34*(1-tar)));set(l.tyre.f.frequency,260+17*v+260*(1-tar));
    set(l.skid.g.gain,k*ground*tar*sat(b.skid*1.4-.35)*sat(v/8)*.20,.03);set(l.skid.f.frequency,900+16*v);
    set(l.air.g.gain,k*tausta.ilma,.4);set(l.air.f.frequency,tausta.savel,.4);
    let lahin=null,m=60;for(const q of muut){const c=q.bike,d=hypot(c.x-p.x,c.z-p.z);if(d<m){m=d;lahin=c}}
    if(lahin){const x=lahin.x-p.x,z=lahin.z-p.z,e=l.muu,r=max(.10,lahin.rpm);set(e.o.frequency,sahko?130+21*abs(lahin.v):kart?60+176*r:40+128*r,.05);set(e.f.frequency,sahko?260+12*abs(lahin.v):380+900*r,.05);if(e.p.pan)set(e.p.pan,max(-.8,min(.8,(x*cos(yaw)-z*sin(yaw))/max(6,m))),.08)}
    set(l.muu.g.gain,k*(lahin?.075*(.35+.65*lahin.rpm)*sat(1.15-m/52)**2:0),.09);
    if(!k)return;
    live+=dt;
    if(!p.on&&!p.fall&&p.v>.6&&live>nextStep){nextStep=live+lerp(.52,.27,sat((p.v-1)/4.5));const s=Maa.surface(p.x,p.z).tar>.5;hiss({f:s?1500:620,to:s?500:240,t:.06,v:.06+.03*p.v,type:'lowpass'})}
  }
  return {wake,events,frame,get on(){return on},set(v,now=true){on=v;if(v){if(now)wake()}else if(ctx)ctx.suspend?.().catch?.(()=>{})},
    hush(){if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{})}};
}
