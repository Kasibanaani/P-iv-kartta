// Kaikki äänet syntyvät laitteessa: ei äänitiedostoja.
function laaksoaanet(){
  'use strict';
  const {min,max,abs,sin,cos,hypot,random}=Math,{sat,lerp}=Maa,rand=(a,b)=>a+(b-a)*random();
  let ctx=null,out=null,on=true,N=null,pink=null,loops=null,live=0,nextBeat=0,nextStep=0,nextCricket=0,groans=0;
  // Taustaäänet ajan mukaan: osat/ajat/<aika>/aanet.js. Puuttuva tulee nykyajasta.
  const AjanAanet={};
  /*AANET*/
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
    loops={pulse,buzz,buzzGain,chopper,puffGain,muffler,engine,wind:noiseLoop(pink,filter('bandpass',420,.6)),tyre:noiseLoop(pink,filter('lowpass',520,.7)),skid:noiseLoop(N,filter('bandpass',1150,3.2)),air:noiseLoop(pink,filter('lowpass',260,.4)),rocket:noiseLoop(pink,filter('lowpass',520,.9)),fire:noiseLoop(N,filter('bandpass',1700,.5))};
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
  // Murahdus: kurkkuääni kahden formantin läpi.
  function groan(pan,v,deep=1){
    if(groans>3)return;groans++;
    const s=ctx.currentTime,t=rand(.7,1.5),o=ctx.createOscillator(),w=ctx.createOscillator(),wg=ctx.createGain(),g=ctx.createGain(),f=rand(62,96)*deep;
    o.type='sawtooth';o.frequency.setValueAtTime(f*rand(.9,1.2),s);o.frequency.linearRampToValueAtTime(f*rand(1.1,1.5),s+t*.3);o.frequency.linearRampToValueAtTime(f*.72,s+t);
    w.frequency.value=rand(17,31);wg.gain.value=f*.16;w.connect(wg).connect(o.frequency);
    g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(v,s+t*.22);g.gain.exponentialRampToValueAtTime(.0001,s+t);
    for(const [hz,q,k] of [[rand(420,620),5,1.5],[rand(900,1300),7,.7]]){const n=ctx.createBiquadFilter(),e=ctx.createGain();n.type='bandpass';n.frequency.setValueAtTime(hz,s);n.frequency.linearRampToValueAtTime(hz*.7,s+t);n.Q.value=q;e.gain.value=k;o.connect(n).connect(e).connect(g)}
    side(g,pan);o.start(s);w.start(s);o.stop(s+t+.05);w.stop(s+t+.05);o.onended=()=>groans--;
  }
  function events(list,g,yaw){
    if(!ctx||!on||ctx.state!=='running')return;
    const p=g.boy,where=e=>{const x=e.x-p.x,z=e.z-p.z,d=hypot(x,z)||1;return [(x*cos(yaw)-z*sin(yaw))/max(d,6)*.8,1/(1+d*.05)]};
    for(const e of list)switch(e.k){
      case 'kaatui':hiss({f:700,to:120,t:.5,v:.5+.3*e.power,type:'lowpass'});tone({f:120,to:38,t:.4,v:.6});for(let i=0;i<4;i++)tone({f:rand(700,2200),to:rand(400,900),t:.12,v:.10,type:'square',at:.05+i*rand(.05,.12)});break;
      case 'alastulo':tone({f:115,to:42,t:.22,v:.25+.45*e.power});hiss({f:900,to:200,t:.2,v:.10+.25*e.power,type:'lowpass'});break;
      case 'kolahti':{const [q,v]=where(e);tone({f:e.rail?520:210,to:e.rail?380:70,t:.2,v:(.15+.4*e.power)*v,type:'triangle',pan:q});hiss({f:2600,to:900,t:.14,v:.28*v,pan:q});break}
      case 'mailaosuma':{const [q,v]=where(e),bike=e.why==='pyora';
        // Terä sihahtaa ja viiltää, nyrkki ja jalka tömähtävät.
        if(e.laji==='tera'){hiss({f:5200,to:2100,t:.09,v:.26*v,q:1.4,pan:q});hiss({f:1500,to:240,t:.16,v:.46*v,q:.7,pan:q,at:.015});tone({f:2350,to:1900,t:.22,v:.045*v,type:'triangle',pan:q});if(e.kill){hiss({f:760,to:130,t:.30,v:.46*v,q:.5,pan:q,at:.05});tone({f:92,to:40,t:.16,v:.34*v,pan:q,at:.03})}if(random()<.5)groan(q,.12*v,1.25);break}
        if(e.laji){const k=e.laji==='potku'?1:.8;tone({f:e.laji==='potku'?130:170,to:46,t:.15,v:.66*v*k,pan:q});hiss({f:1250,to:300,t:.07,v:.46*v*k,q:.8,pan:q});if(e.good)hiss({f:2600,to:900,t:.045,v:.26*v,q:1.2,pan:q});if(random()<.55)groan(q,.13*v,1.25);break}
        tone({f:bike?150:190,to:52,t:.17,v:.62*v,pan:q});hiss({f:bike?900:1700,to:260,t:.10,v:.42*v,q:.7,pan:q});if(!bike)tone({f:760,to:540,t:.07,v:.16,type:'triangle'});if(e.good||e.kill){hiss({f:e.kill?620:900,to:120,t:e.kill?.30:.18,v:.50*v,q:.5,pan:q});tone({f:96,to:38,t:.20,v:.55*v,pan:q})}if(e.kill)hiss({f:2600,to:700,t:.07,v:.34*v,q:1.8,pan:q,at:.03});if(random()<.6)groan(q,.13*v,1.25);break}
      case 'ladattu':tone({f:520,to:1040,t:.13,v:.10,type:'triangle'});break;
      case 'ase':hiss({f:e.paljas?2600:1500,to:e.paljas?1100:4200,t:.16,v:.13,q:2.2,a:.03});if(!e.paljas&&(g.boy.kortti?.ase==='miekat'))tone({f:2700,to:2500,t:.30,v:.035,type:'triangle',at:.08});break;
      case 'huitaisu':if(e.laji==='tera'){for(const at of [0,.045])hiss({f:900,to:4300,t:.13,v:.12,q:2.4,a:.04,at});break}if(e.laji==='nyrkki'){hiss({f:420,to:1200,t:.10,v:.12,q:1.4,a:.03});break}
        hiss({f:e.strong?300:480,to:e.strong?1500:1900,t:e.strong?.34:.2,v:.17,q:1.6,a:.07});break;
      case 'osuma':tone({f:260,to:90,t:.2,v:.4,type:'triangle'});hiss({f:1300,to:300,t:.12,v:.3});break;
      case 'murahdus':if(e.d<70){const [q,v]=where(e);groan(q,.22*v)}break;
      case 'paalu':tone({f:430,to:190,t:.1,v:.2,type:'triangle'});hiss({f:2100,to:800,t:.07,v:.2});break;
      case 'selkaan':hiss({f:320,to:900,t:.12,v:.2,at:.3});for(let i=0;i<3;i++)tone({f:58,to:82,t:.11,v:.28,type:'sawtooth',at:.32+i*.1});break;
      case 'liidin':hiss({f:260,to:1500,t:.30,v:.30,q:.8,a:.05});for(let i=0;i<4;i++)hiss({f:900+i*160,to:380,t:.07,v:.26,q:.9,at:.10+i*.075});tone({f:92,to:54,t:.5,v:.30,type:'sawtooth',at:.05});break;
      case 'taittui':for(let i=0;i<5;i++)hiss({f:1300-i*170,to:420,t:.06,v:.20,q:1,at:i*.07});tone({f:310,to:170,t:.09,v:.16,type:'square',at:.40});break;
      case 'silta':for(const [i,f] of [392,494,587,784].entries())tone({f,to:f,t:.5,v:.12,type:'triangle',at:i*.09});break;
      case 'temppu':for(const [i,f] of (e.strong?[523,659,784]:[523,659]).entries())tone({f,to:f,t:.28,v:.08,type:'triangle',at:i*.06});break;
      case 'voitto':for(const [i,f] of [294,370,440,587,740].entries())tone({f,to:f,t:1.8,v:.11,type:'triangle',at:i*.13,a:.03});break;
    }
  }
  function frame(g,playing,dt,yaw){
    if(!ctx||ctx.state!=='running')return;
    const l=loops,b=g.bike,p=g.boy,ride=p.on&&!p.fall,v=abs(b.v),k=playing&&on?1:0,far=ride?1:1/(1+hypot(b.x-p.x,b.z-p.z)*.09),running=b.rpm>.03||ride;
    const rpm=max(.10,b.rpm),hz=34+118*rpm,tausta={...AjanAanet.nyky,...AjanAanet[g.aika]};
    set(l.pulse.frequency,hz,.03);set(l.buzz.frequency,hz*2.01,.03);set(l.chopper.frequency,hz*.5,.03);
    set(l.buzzGain.gain,.10+.34*b.gas,.05);set(l.puffGain.gain,.30+.5*b.gas,.05);set(l.muffler.frequency,380+1500*rpm*(.35+.65*b.gas)+500*b.gas,.05);
    set(l.engine.gain,k*far*(running?(ride?.085+.17*b.gas+.05*rpm:.07*b.rpm):0),.07);
    set(l.wind.g.gain,k*(ride?.42*sat((v-6)/32)**1.6:0));set(l.wind.f.frequency,320+22*min(v,75));
    const tar=b.tar??1,ground=ride&&!b.air&&!b.wing?1:0;
    set(l.rocket.g.gain,k*(ride&&b.wing?.20+.34*b.gas:0),.10);set(l.rocket.f.frequency,300+620*b.gas+1.6*v,.10);
    set(l.tyre.g.gain,k*ground*sat(v/20)*(.05+.34*(1-tar)));set(l.tyre.f.frequency,260+17*v+260*(1-tar));
    set(l.skid.g.gain,k*ground*tar*sat(b.skid*1.4-.35)*sat(v/8)*.20,.03);set(l.skid.f.frequency,900+16*v);
    set(l.air.g.gain,k*tausta.ilma,.4);set(l.air.f.frequency,tausta.savel,.4);let fire=0;for(const f of Maa.fires)fire=max(fire,sat(1-hypot(f.x-p.x,f.z-p.z)/22));set(l.fire.g.gain,k*fire*(.02+.05*random()),.03);
    if(!k)return;
    live+=dt;
    // Lauman lähellä syke tihenee ja murahduksia kuuluu.
    const near=g.zombies.filter(q=>q.alive&&!q.limp&&q.state!=='idle'&&q.d<34),heat=sat(near.length/7+(g.hands||0)*.12);
    if(near.length&&random()<dt*(.5+1.8*heat)){const q=near[random()*near.length|0],x=q.x-p.x,z=q.z-p.z;groan((x*cos(yaw)-z*sin(yaw))/max(6,q.d)*.8,.17/(1+q.d*.07))}
    if(heat>.12&&live>nextBeat){nextBeat=live+lerp(.95,.46,heat);tone({f:62,to:40,t:.20,v:.20+.25*heat});tone({f:58,to:38,t:.18,v:.12+.18*heat,at:.17})}
    if(!p.on&&!p.fall&&p.v>.6&&live>nextStep){nextStep=live+lerp(.52,.27,sat((p.v-1)/4.5));const s=Maa.surface(p.x,p.z).tar>.5;hiss({f:s?1500:620,to:s?500:240,t:.06,v:.06+.03*p.v,type:'lowpass'})}
    if(tausta.sirkat&&g.hour>.55&&live>nextCricket){nextCricket=live+rand(.5,1.6);const q=rand(-.8,.8),f=rand(4100,4700);for(let i=0;i<3;i++)tone({f,to:f,t:.035,v:.012*tausta.sirkat*sat((g.hour-.5)*3),at:i*.055,pan:q})}
  }
  return {wake,events,frame,get on(){return on},set(v,now=true){on=v;if(v){if(now)wake()}else if(ctx)ctx.suspend?.().catch?.(()=>{})},
    hush(){if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{})}};
}
