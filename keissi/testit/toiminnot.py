"""Buttons, real clock math, graph and live controls. All fixtures stay in the test origin."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright


def actions_test(browser, w, h, app):
    p = browser.new_page(viewport=dict(width=w, height=h), has_touch=w <= 820)
    errors = []
    p.set_default_timeout(6500)
    p.on('pageerror', lambda e: (errors.append(str(e)), print(e.stack, flush=True)))
    p.route('**/*', lambda r: r.fulfill(path=app) if r.request.url.startswith('https://keissi.test/') else r.abort())
    p.goto('https://keissi.test/')
    ev = p.evaluate
    ev('keissiReady')
    tap = p.tap if w <= 820 else p.click
    ev("""async()=>{
      db.maps=['a','b','c'].map(id=>{
        let m=mapOf('Kartta '+id,id);
        insertBox(m,{...box('Arvot',0,'src'),widgets:[{id:'one',kind:'range',ref:id+':x',local:{id:'x',type:'number',value:12,name:'Kuorma'},low:0,high:100,step:1,label:'Kuorma'}]});
        insertBox(m,{...box('Aika',2,'time'),x:310});
        insertBox(m,{...box('Ohjaus',3,'panel'),x:640});
        return m
      });
      db.views=[{id:'v',name:'Päivä',items:db.maps[0].placements.map(p=>nvRef(db.maps[0],p))}];
      go('a');dirty=true;persist();await localQueue;if(wsSplit)wsSetPane(true,'live','v')
    }""")

    def save():
        assert ev("modal.scrollWidth<=modal.clientWidth+2")
        tap('#ok')
        assert not ev('blockingDialog()'), ev("$('error').textContent")

    def add(node, kind):
        ev("quickParts('" + node + "')")
        tap('#fastmore')
        tap('#fast' + kind)

    add('time', 'timer')
    p.fill('.qPart:visible [id$="_Label"]', 'Palautus')
    save()
    clock = ev("by('time').widgets[0].ref")
    add('panel', 'command')
    p.select_option('.flEdit [data-fl=ref]', 'a:x')
    p.fill('.flEdit [data-fl=value]', '81')
    save()
    ev("vWidget('src','one')")
    tap('.flRules summary')
    tap('.flRules button.flAdd')
    p.select_option('.flRules [data-fl=type]', 'start')
    # A target can also be picked on the canvas.
    tap('.flAction .flPick')
    assert ev('!!picker')
    ev('draw(true)')
    tap('#board [data-node=time] [data-vdo=pickSource]')
    assert p.input_value('.flAction [data-fl=ref]') == clock
    save()
    ev('draw(true)')
    tap('#board [data-flow=press]')
    assert ev("live.result('a:x').value===81 && !!by('time').widgets[0].started")
    assert ev("live.show('=[Palautus]').value>280")
    ev("vApply('a:x',82);vApply('a:x',60);vApply('a:x',95)")
    assert ev("by('src').widgets[0].rules[0].fired")
    tap('#board [data-flow=reset]')
    ev("vApply('a:x',65);vApply('a:x',90)")
    assert ev("!by('time').widgets[0].started")
    ev("localQueue")
    p.reload()
    ev("keissiReady")
    assert ev("cur==='a'&&!corrupt&&by('src').widgets[0].rules[0].fired")
    ev("draw(true)")
    tap('#board [data-flow=start]')
    started = ev("by('time').widgets[0].started")
    assert started
    ev("localQueue")
    p.reload()
    ev("keissiReady")
    assert ev("by('time').widgets[0].started") == started
    # Ticking must keep the same keyboard target and avoid a write each second.
    ev("""async()=>{
      await localQueue;
      window.tickButton=document.querySelector('#board [data-flow=pause]');
      window.firstSecond=document.querySelector('#board [data-clock] text').textContent;
      window.originalLocal=localState
    }""")
    for _ in range(60):
        if ev("document.querySelector('#board [data-clock] text').textContent!==firstSecond"):
            break
        p.wait_for_timeout(50)
    else:
        raise AssertionError('Kello ei päivittänyt lukemaa avaamisen jälkeen')
    assert ev("tickButton.isConnected&&originalLocal===localState")
    assert ev("""()=>{
      let m=M(),c=by('time').widgets[0],n=by('src'),q=n.widgets[0].rules[0];
      clearTimeout(flowWake);
      c.rules=[{event:'finish',mode:'edge',actions:[{type:'tone',node:'time',tone:3},{type:'add',ref:'a:x',value:1}]}];
      c.started=Date.now()-350000;flowIndex();flowTick();flowTick();
      if(c.started||clockNumber(c)!==0||by('time').tone!==3||live.result('a:x').value!==91)throw Error('finish');
      if(clockNumber(c)!==0||live.show('=[Palautus]').value!==0)throw Error('formula');
      let old=JSON.stringify(db);
      q.mode='return';q.back=60;vApply('a:x',65);vApply('a:x',73);
      if(c.started)throw Error('jitter');
      vApply('a:x',60);vApply('a:x',70);if(c.started)throw Error('equal');
      vApply('a:x',71);if(!c.started)throw Error('rearm');
      let first=c.started;vApply('a:x',72);if(c.started!==first)throw Error('restart');
      clockSet(c,'pause',first+4000);if(clockNumber(c)!==296)throw Error('pause');
      clockSet(c,'start',first+5000);if(clockNumber(c,first+7000)!==294)throw Error('resume');
      clockSet(c,'reset');delete q.fired;q.mode='edge';vApply('a:x',65);vApply('a:x',71);
      if(!c.started)throw Error('edge');
      c.mode='repeat';c.seconds=5;c.started=Date.now()-16200;flowTick();
      if(!c.started||clockNumber(c)!==4||live.result('a:x').value!==72)throw Error('repeat');
      clockSet(c,'reset');c.mode='delay';c.started=Date.now()-6000;flowTick();
      if(c.started||live.result('a:x').value!==73)throw Error('delay');
      c.mode='up';clockSet(c,'reset');clockSet(c,'start',1000);
      if(clockNumber(c,4500)!==3)throw Error('up');
      clockSet(c,'reset');c.mode='total';c.watch='a:x';c.test='over';c.bound=60;
      delete n.widgets[0].rules;persist();if(!c.started)throw Error('accumulate');
      c.started-=2500;vApply('a:x',20);if(c.started||clockNumber(c)!==2)throw Error('stop accumulating');
      c.mode='since';persist();let t=c.started;c.started-=15000;
      vApply('a:x',30);if(!c.started||c.started<t||clockNumber(c)!==0)throw Error('since');
      delete c.watch;clockSet(c,'reset');c.mode='down';persist();return true
    }""")
    # Two axes, four action types and an observation with a shared timestamp.
    for kind in ['interval', 'pad', 'monitor']:
        add('src', kind)
        if kind == 'monitor':
            p.select_option('.flEdit [data-fl=ref]', 'a:x')
        save()
    ev("draw(true)")
    pad = p.locator('#board [data-flow=pad]')
    bounds = pad.bounding_box()
    px = bounds['x'] + bounds['width'] * .75
    py = bounds['y'] + bounds['height'] * .7
    if w <= 820:
        p.touchscreen.tap(px, py)
    else:
        p.mouse.click(px, py)
    assert ev("by('src').widgets[2].local.value>60&&by('src').widgets[2].otherLocal.value<45&&!flowGesture")
    ev("draw(true)")
    p.press('#board [data-flow=first]', 'ArrowRight')
    assert ev("by('src').widgets[1].local.value===26")
    assert ev("""()=>{
      let m=M(),[x,pad,y,tr]=by('src').widgets,cmd=by('panel').widgets[0];
      cmd.actions=[{type:'set',ref:x.ref,value:48},{type:'random',ref:pad.ref,low:12,high:12},{type:'log',refs:[x.ref,pad.ref]}];
      flowInstant({w:cmd,m},'press');
      if(x.local.value!==48||pad.local.value!==12||x.local.log.at(-1).at!==pad.local.log.at(-1).at||x.local.log.at(-1).value!==48)throw Error('preset');
      if(tr.samples.at(-1).x!==48||tr.samples.at(-2).x!==30)throw Error('trace');
      for(let mode in traceTypes){tr.mode=mode;draw();if(!document.querySelector('[data-cell="3"] text'))throw Error(mode)}
      tr.mode='delta';
      cmd.actions=[{type:'lock',ref:x.ref}];flowInstant({w:cmd,m},'press');
      vApply('a:x',51);if(x.local.value!==48)throw Error('lock');
      flowInstant({w:cmd,m},'press');vApply('a:x',51);
      cmd.actions=[{type:'set',ref:x.ref,value:99}];cmd.hold=true;persist();draw(true);
      return x.local.value===51&&!!check(copy(wireData(db)))
    }""")
    button = p.locator('#board [data-flow=press]')
    before = ev("JSON.stringify(db)")
    button.focus()
    p.keyboard.down('Space')
    assert ev("live.result('a:x').value===99 && by('src').widgets[0].local.value===51")
    p.keyboard.up('Space')
    assert ev("live.result('a:x').value===51 && !flowGesture && !flowPreview")
    assert ev("JSON.stringify(db)") == before
    # Links, source maps and returning to the same viewport.
    ev("choose('src')")
    tap('#shortcut')
    p.select_option('#flDestination [data-fl=map]', 'b')
    p.select_option('#flDestination [data-fl=place]', 'time')
    save()
    ev("sel='';draw(true)")
    pos = ev('[tx,ty,z]')
    tap('#board [data-shortcut]')
    assert ev("cur==='b'&&sel==='time'&&!vFamily(M()).has('a')")
    if w >= 980:
        assert ev("wsSide.id==='v'")
        p.select_option('#wsPeriod', 'network')
        assert p.locator('#wsMaps [data-go-map]').count() == 2
        tap('#wsMaps [data-graph=all]')
        assert p.locator('#wsMaps [data-go-map]').count() == 3
        tap('#wsMaps [data-graph=sources]')
        assert p.locator('#wsMaps [data-go-map]').count() == 1
        tap('#wsMaps [data-graph=near]')
    tap('#back')
    assert ev("cur==='a'") and ev('[tx,ty,z]') == pos
    ev("""()=>{
     let n=by('panel'),tab={id:'tab',kind:'table',data:[{name:'Ma',value:10},{name:'Ti',value:12}]};
     n.widgets.push(tab,{id:'chart',kind:'bars',data:copy(tab.data),rules:[
       {event:'point',index:1,mode:'edge',actions:[{type:'filter',ref:fxId(cur,n.id,tab.id)}]},
       {event:'point',index:2,mode:'edge',actions:[{type:'jump',map:'b'}]}]});
     persist();draw(true)
    }""")
    tap('#board [data-flow=point][data-index="0"]')
    assert p.locator('#board [data-flow=clear]').count() == 1
    tap('#board [data-flow=clear]')
    assert p.locator('#board [data-flow=clear]').count() == 0
    tap('#board [data-flow=point][data-index="1"]')
    assert ev("cur==='b'")
    if w >= 980:
        press = p.locator('#wsLive [data-flow=press]')
        press.scroll_into_view_if_needed()
        press.hover()
        p.mouse.down()
        assert ev("wsSide.engines.get(project('a')).result('a:x').value===99")
        p.mouse.up()
        assert ev("!flowPreview&&live.result('b:x').value===12")
        tap('#wsLive [data-flow=start]')
        assert ev("cur==='b'&&!!by('time',project('a')).widgets[0].started")
        tap('#wsLive [data-flow=pause]')
        tap('#wsMaps [data-go-map=a]')
        assert ev("cur==='a'&&wsSide.id==='v'")
    else:
        ev("flowGraphPanel()")
        tap('#flMapPanel [data-go-map=a]')
    assert ev("""async()=>{
      let d=JSON.parse(await vPack(db));if(d.version!==9||!check(copy(d)))throw Error('wire');
      let broken=copy(d);broken.maps[0].nodes[2].widgets[0].actions=[{type:'arbitrary'}];
      let failed=false;try{check(broken)}catch{failed=true}
      let clone=independent(M(),by('time'));if(clone.widgets[0].ref!==fxId(cur,clone.id,clone.widgets[0].id))throw Error('duplicate');
      return failed
    }""")
    # Use P on the control itself. The drag must leave the timer in place.
    if w >= 980:
        ev("draw(true);document.activeElement?.blur()")
        p.keyboard.down('p')
        hit = p.locator('[data-pick=time][data-part^="w:"]').first
        box = hit.bounding_box()
        target = p.locator('#wsUpperPanel').bounding_box()
        p.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        p.mouse.down()
        p.mouse.move(target['x']+90,target['y']+80,steps=6)
        p.mouse.up()
        p.keyboard.up('p')
        assert ev('pickHeld')
        p.keyboard.press('p')
        assert ev("wsSide.view.items.at(-1).part==='w:'+by('time').widgets[0].id")
        assert p.locator('#wsLive [data-clock]').count()==2
    # Task completion, time-based formula, delayed expiry, atomic presets,
    # projection on both surfaces and rules that refer back to one another.
    assert ev("""()=>{
      let m=M(),n=by('src'),t=by('time').widgets[0],x=n.widgets[0],cmd=by('panel').widgets[0];
      m.vars=[{id:'date',name:'Kirjaus',type:'text',value:''},
        {id:'yes',name:'Tila',type:'bool',value:false},
        {id:'sum',name:'Kaksinkertainen aika',type:'formula',expr:'=[Palautus]*2'}];
      let task=insertBox(m,{...box('Tehtävä',2,'work'),kind:'task',done:false});
      cmd.hold=false;cmd.actions=[{type:'toggle',ref:'a:yes'},{type:'choose',ref:'a:date',options:['X']}];
      x.rules=[
       {event:'on',mode:'edge',source:'a:$work:done',actions:[{type:'stamp',ref:'a:date'}]},
       {event:'under',mode:'once',bound:6,source:'a:sum',actions:[{type:'add',ref:x.ref,value:1}]}
      ];
      t.mode='down';t.seconds=10;clockSet(t,'reset');persist();draw(true);
      flowInstant({w:cmd,m},'press');
      if(!m.vars[1].value||m.vars[0].value!=='X')throw Error('choice');
      task.done=true;persist();if(m.vars[0].value.length<7)throw Error('stamp');
      let before=x.local.value;
      clockSet(t,'start',Date.now()-8400);flowTick();
      if(x.local.value!==before+1||!x.rules[1].fired)throw Error('clock formula');
      clockSet(t,'reset');
      let ok=flowRun(m,[{type:'set',ref:x.ref,value:32},{type:'set',ref:'a:missing',value:1}],vEngine(m),Date.now());
      if(ok||x.local.value!==before+1)throw Error('partial write');
      x.rules=[{mode:'edge',event:'change',actions:[{type:'toggle',ref:'a:yes'}]},
               {mode:'edge',event:'change',source:'a:yes',actions:[{type:'add',ref:x.ref,value:1}]}];
      persist();draw();vApply(x.ref,40);
      if(x.local.value!==41||m.vars[1].value)throw Error('cycle');
      let model=modelData(m,'Pohja');
      if(model.maps[0].nodes[0].widgets[0].rules.some(q=>q.last!=null))throw Error('template');
      return !!check(copy(wireData(db)))
    }""")
    assert not errors, errors
    p.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in os.getenv("BROWSERS", "chromium webkit").split():
            opts = {}
            if engine == 'chromium' and os.getenv('CHROMIUM'):
                opts.update(executable_path=os.environ['CHROMIUM'], args=['--disable-gpu'])
            browser = getattr(pw, engine).launch(**opts)
            for w,h in [(1280,800),(390,844),(320,580),(1440,900)]:
                if os.getenv('WIDTHS') and str(w) not in os.environ['WIDTHS'].split():
                    continue
                actions_test(browser,w,h,Path(__file__).resolve().parents[1]/'index.html')
                print(engine,w,'OK',flush=True)
            browser.close()
