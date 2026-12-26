"""Peluu selaimen alkuruudusta voittoon ilman tuontia tai tilamuutoksia.
Testikello ajaa 50 ms kerrallaan. Vain tämän testin WebGL-piirtokutsut
ohitetaan ajon ajaksi. Varsinainen piirto testataan erikseen selain.py:llä.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    engine = os.getenv('BROWSER','chromium')
    args = ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if engine=='chromium' else []
    b = getattr(pw,engine).launch(executable_path=os.getenv('BROWSER_PATH') or None,args=args)
    p = b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    p.set_default_timeout(180000)
    p.on('console', lambda m: print(m.text) if m.type in ['log','error'] else None)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script("""window.clock=0;
        window.requestAnimationFrame=f=>{window.nextFrame=f;return 1;};
        Object.defineProperty(performance,'now',{value:()=>clock});
    """)
    p.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri())
    p.wait_for_function("document.getElementById('load').hidden", polling=500)
    result=p.evaluate("""()=>{
      const $=id=>document.getElementById(id),click=id=>$(id).click();
      const btn=name=>[...$('body').querySelectorAll('button')].find(b=>b.textContent===name);
      const check=(x,msg)=>{if(!x)throw Error(msg+' • '+$('heading').textContent);};
      const frame=()=>nextFrame(clock+=50),menu=()=>!$('veil').hidden;
      const read=()=>JSON.parse(localStorage.getItem('vajoama:v1')).game;
      check(!localStorage.getItem('vajoama:v1'),'Peli ei alkanut tyhjänä');
      click('go');btn('Käynnistä luotain').click();
      click('pause');click('snd');btn('Jatka').click();
      const manual=()=>{click('pause');click('cam');check($('cam').textContent.includes('Käsin'),'Kamera');btn('Jatka').click();};
      const gl=WebGL2RenderingContext.prototype,restore={};
      for(const k of ['drawElementsInstanced','drawArrays','clear','generateMipmap','bufferData']){
        restore[k]=gl[k];gl[k]=()=>{};
      }
      let victory=false;
      const menus=()=>{
        for(let loop=0;menu()&&loop<10;loop++){
          const g=document.querySelectorAll('.pipeArea button');
          if(document.querySelector('.gauges')){
            for(let k=0;k<10&&menu()&&document.querySelector('.gauges');k++){
              const hint=TJ.pressure(read().deep).hint;
              document.querySelectorAll('.gauges button')[hint].click();
            }
            check(!menu()||!document.querySelector('.gauges'),'Mittarit');
          }else if(g.length){
            const i=g.length===9?2:7;
            for(let j=0;j<g.length;j++)for(let m=3-(j*7+i+j%3+1)%3;m>0;m--){
              document.querySelectorAll('.pipeArea button')[j]?.click();
            }
            check(!document.querySelector('.pipeArea'),'Putket');
          }else if(btn('Tyhjennä kadut'))btn('Tyhjennä kadut').click();
          else if(btn('Jatka tutkimista')){victory=true;btn('Jatka tutkimista').click();}
          else if(btn('Seuraa tehtävää'))btn('Seuraa tehtävää').click();
          else click('close');
        }
        check(!menu(),'Valikko jäi auki');
      };
      function state(){
        menus();click('pause');const s=read();btn('Jatka').click();return s;
      }
      const touch=(kind,id,x,y)=>$('pad').dispatchEvent(new PointerEvent('pointer'+kind,
        {pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}));
      touch('down',1,66,620);touch('move',1,66,566);for(let i=0;i<4;i++)frame();
      touch('up',1,66,566);touch('down',1,170,666);
      for(let i=0;i<20;i++)frame();
      touch('cancel',1,170,666);
      const after=state();
      check(after.z>194.1&&after.z<195&&Math.abs(after.x-192)<.01&&Math.abs(after.c+Math.PI/2)<.001,'Uusi kosketus');
      touch('down',2,300,666);touch('move',2,300,606);touch('up',2,300,666);
      for(let i=0;i<10;i++)frame();
      check(!menu()&&!state().done[0],'Vapautus keskellä');
      dispatchEvent(new Event('blur'));check(menu()&&$('heading').textContent==='Tauko','Tarkennuksen menetys');
      const frozen=read();for(let i=0;i<20;i++)frame();btn('Jatka').click();
      check(state().t===frozen.t,'Kello kävi tauolla');
      manual();
      const pulse=a=>{
        touch('down',2,300,666);
        if(a!=null)touch('move',2,300+55*Math.cos(a),666+55*Math.sin(a));
        touch('up',2,a==null?300:300+55*Math.cos(a),a==null?666:666+55*Math.sin(a));
        for(let n=0;n<16;n++){frame();menus();}
      };
      // Reittisuunnittelija laskee vapaat ruudut omassa kopiossa.
      const {N,dist,ports}=TJ,grid=new Uint8Array(N*N),map=TJ.create();
      for(let z=5;z<N-5;z++)for(let x=5;x<N-5;x++)grid[z*N+x]=map.freeAt(x+.5,z+.5,.43)?1:0;
      const index=p=>Math.floor(p.x)+Math.floor(p.z)*N;
      const center=k=>({x:k%N+.5,z:Math.floor(k/N)+.5});
      function walk(p,until=1.1){
        const prev=new Int32Array(N*N),q=new Int32Array(N*N),sim=TJ.create(state());
        const a=index(sim.P);q[0]=a;prev[a]=-1;
        let end=-1;
        for(let j=0,k=1;j<k;j++){
          const h=q[j];
          if(dist(center(h),p)<until){end=h;break;}
          for(const d of [1,-1,N,-N])if(grid[h+d]&&!prev[h+d]){q[k++]=h+d;prev[h+d]=h;}
        }
        check(end>=0,'Ei reittiä');
        const path=[];
        while(end!==a){path.push(center(end));end=prev[end];}
        let down=false;
        for(const v of path.reverse()){
          for(let i=0;dist(sim.P,v)>.19&&i<32;i++){
            const phi=Math.atan2(v.z-sim.P.z,v.x-sim.P.x),m=.1+.75*Math.min(1,dist(v,sim.P)*1.6);
            const lx=Math.cos(phi)*m,ly=-Math.sin(phi)*m;
            if(!down){touch('down',1,76,662);down=true;}
            touch('move',1,76+46*lx,662-46*ly);
            frame();
            for(let j=0;j<3;j++)sim.step(1/60,{lx,ly});
            if(menu()){down=false;menus();}
          }
          check(dist(sim.P,v)<.2,'Törmäys '+JSON.stringify(v));
        }
        touch('up',1,76,662);frame();menus();
        const actual=state();
        check(dist(actual,sim.P)<.5,'Liike poikkesi '+JSON.stringify([actual.x,actual.z,sim.P.x,sim.P.z,actual.c]));
      }
      const choose=(i,name)=>{
        click('map');document.querySelector('.pin[value="'+i+'"]').click();btn(name).click();
      };
      pulse();check(state().done[0],'Ydin');
      for(const i of [8,7,6,5,4,3,2,1]){
        choose(i,'Seuraa');walk(ports[i],1.9);
        check(state().visit[i],'Ei saapunut');
        for(let k=0;k<25&&!state().done[i];k++){
          const s=TJ.create(state()),t=s.target();
          if(t.type==='ring'){
            walk(t,1.3);
            if(k===1){
              dispatchEvent(new Event('blur'));const start=read();
              check(menu()&&start.elapsed[5]>0,'Mittaus ei pysähtynyt');
              for(let j=0;j<40;j++)frame();btn('Jatka').click();
              check(state().elapsed[5]===start.elapsed[5],'Kilpailukello');
            }
          }
          else if(t.type==='buried'){walk(t,1.1);pulse();for(let n=0;n<30;n++){frame();menus();}}
          else if(t.type==='ram'||t.type==='lamp'){
            if(t.type==='ram')walk(s.stand(t),.91);
            const o=state();pulse(Math.atan2(t.z-o.z,t.x-o.x));
          }else if(t.type==='star'){walk(t,1.4);pulse();}
          else if(t.type==='hatch')pulse();
          else throw Error('Odottamaton kohde '+JSON.stringify(t));
        }
        check(state().done[i],'Kesken '+JSON.stringify(state()));
        console.log(ports[i].name,Math.round(clock/1000),'s');
      }
      choose(0,'Pikamatka');
      for(let k=0;k<24&&!victory;k++)pulse();
      check(victory&&state().ending===1,'Loppu puuttuu');
      const win=clock/1000;
      for(const kind of [0,1,0,1]){
        const before=state().deep.jobs[kind];
        click('map');btn('Retket').click();click(kind?'repair':'research');
        for(let k=0;k<3-kind;k++){
          const plan=TJ.create(state()),o=plan.target();
          check(o.id===plan.point(kind).id,'Väärä luotauskohde');
          walk(o,1.5);pulse();
        }
        check(state().deep.jobs[kind]===before+1,'Kesken '+JSON.stringify(state().deep));
        console.log(kind?'Vuotovahti':'Kaikulinja',before+1);
      }
      click('map');btn('Retket').click();document.querySelector('[data-sector="0"]').click();
      click('build');document.querySelector('[data-warp="0"]').click();
      check(state().deep.piers[0]&&dist(state(),TJ.marks[0])<3,'Poiju');
      Object.assign(gl,restore);frame();
      return {voitto:win,aika:clock/1000,asemat:state().done,loppu:state().ending,tyot:state().deep.jobs};
    }""")
    print('Selainreitti',engine,result)
    assert not errors,errors
    b.close()
