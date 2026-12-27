"""One source of truth across the desktop map, multi-map view and schedule."""
def check_header(p, desktop):
    """Measure actual buttons, not just the height declared on the outer strip."""
    ev = p.evaluate
    if not desktop:
        assert ev("!document.body.classList.contains('wsCompact') && wsMain.contains($('maps'))")
        assert ev("$('maps').offsetHeight >= 40")
        return
    assert ev("""()=>{
        let bar=$('wsBar'), b=bar.getBoundingClientRect();
        return b.height>0 && b.bottom<=25 && boardTop()>=b.bottom && boardTop()<=30 &&
            phaseTopEdge()===0 && bar.scrollWidth<=bar.clientWidth &&
            ['maps','title','more','wsSync','wsReset','wsHub','wsPickMode','wsFxMode'].every(id=>{
                let button=$(id), r=button.getBoundingClientRect();
                return r.height>=24 && r.width>=24 && r.top>=b.top && r.bottom<=b.bottom &&
                    button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
            })
    }""")
    assert ev("$('wsSync').getAttribute('aria-label')===syncLabel()")
    p.click('#wsHub')
    assert ev("""()=>{
        let tabs=document.querySelector('#hub .tabs');
        return tabs.getBoundingClientRect().bottom<=58 && tabs.scrollWidth<=tabs.clientWidth &&
            tabs.getBoundingClientRect().right<=$('nvHub').getBoundingClientRect().left
    }""")
    p.click('#tabmaps')
    p.click('#hclose')
    assert ev("$('hub').hidden && wsSplit")


def workspace_test(browser,w,h,app):
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    errors=[]
    p.set_default_timeout(12000)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(path=app) if r.request.url.startswith('https://keissi.test/') else r.abort())
    p.goto('https://keissi.test/')
    ev=p.evaluate
    ev('keissiReady')
    def click(selector):
        (p.tap if w<=820 else p.click)(selector)
    def fits():
        assert ev("""()=>['wsRoot','wsMaps','wsList','wsViews','wsMain','wsCal','hub','view','modal']
          .every(k=>!$(k)||$(k).scrollWidth<=$(k).clientWidth+2)"""),ev("""()=>['wsRoot','wsMaps','wsList','wsViews','wsMain','wsCal','hub','view','modal'].map(k=>[k,$(k)?.scrollWidth,$(k)?.clientWidth])""")
    desktop=w>=980
    assert ev('wsSplit')==desktop
    check_header(p,desktop)
    ev("""async()=>{
      const a=mapOf('Yksi','a'),b=mapOf('Toinen','b'),c=mapOf('Kolmas','c'),sub=mapOf('Alakartta','sub');
      db.people=['Aino','Bo','Cilla'].map((name,i)=>({id:'p'+i,tag:'t'+i,name}));
      for (let [i,m] of [a,b,c,sub].entries()){
        m.project=true;m.auto=false;
        insertBox(m,{...box(['Tarkista','Vahvista','Katselmoi','Muistio'][i]),kind:'task',
          x:0,y:0,due:today(),people:['p'+(i%3)],signMode:'one',dur:45});
      }
      a.nodes[0].child=sub.id;
      b.nodes[0].booking={day:today(),start:540,manual:true};
      c.nodes[0].people=['p0'];
      a.nodes[0].todos=[{id:'one',text:'Asialista',people:['p2'],due:today(),once:true}];
      db.maps=[a,b,c,sub];
      db.slots=[{id:'sl',day:today(),weekly:true,start:600,end:660,use:'any',mapId:'a',who:['p0']}];
      db.views=[{id:'v',name:'Yhteinen',items:[nvRef(a,a.placements[0]),nvRef(b,b.placements[0])]}];
      go('a');dirty=true;persist();await localQueue
    }""")
    if desktop:
        assert not p.is_visible('#wsMaps')
        assert ev('W()>innerWidth*.62&&H()>innerHeight*.35')
        click('#maps')
        assert p.locator('.pLibrary .item').count()==4
        p.locator('.pLibrary .item').filter(has_text='Toinen').click()
        assert ev("cur==='b'")
        assert ev("$('wsUpperPanel').getBoundingClientRect().bottom<$('wsDetails').getBoundingClientRect().top")
        click('#wsList [data-open="views"]')
        assert ev("wsSide?.id==='v'&&!nv&&cur==='b'")
        click('#wsOpenLive')
        assert ev("nv.id==='v'&&$('nvPage').textContent.includes('Vahvista')&&$('nvPage').textContent.includes('Tarkista')")
        assert not p.locator('#wsWide').count()
        click('[data-sizekey=x]')
        click('#wsGripR')
        assert ev("nv.id==='v'&&wsSplit&&!wsPrefs.side&&wsPrefs.closed")
        click('[data-sizekey=x]')
        click('#wsGripR')
        for k in 'xlr':
            sel='[data-sizekey='+k+']'
            start=ev('wsPrefs.'+k)
            r=p.locator(sel).bounding_box()
            x,y=r['x']+r['width']/2,r['y']+r['height']/2
            p.mouse.move(x,y);p.mouse.down()
            p.mouse.move(x+37,y+37,steps=4);p.mouse.up()
            assert ev('wsPrefs.'+k)>start,k
            p.press(sel,'ArrowLeft' if k=='x' else 'ArrowUp')
        p.select_option('#wsPeriod','views')
        p.drag_and_drop('#wsMaps [data-open=views]','#wsMain')
        assert ev("nv.id==='v'")
        click('#nvDock [data-nva=map]')
        click('#maps')
        p.locator('.pLibrary .item').filter(has_text='Yksi').click()
        p.select_option('#wsPeriod','calendar')
        assert ev("wsSplit&&!nv&&cur==='a'")
        # WPE can retain the drag button until the next pointer event.
        p.mouse.up()
        # Pointer coordinates must stay local to the map after resizing.
        click('#wsToolsButton');click('#fit')
        x,y=ev("""()=>{let b=boxes[0],r=board.getBoundingClientRect();return [r.left+tx+z*(b.x+16),r.top+ty+z*(b.y+12)]}""")
        p.mouse.click(x,y)
        assert ev("!!wsEditor&&!blockingDialog()&&$('text').value==='Tarkista'")
        p.fill('#text','Uusi nimi')
        click('#close')
        p.locator('#wsCal .wcEvent').filter(has_text='Uusi nimi').first.wait_for()
        click('#wsChooseView')
        p.select_option('#wsUpper','detail')
        p.select_option('#wsPeriod','people')
        assert p.locator('[data-open=people]').count()==3
        p.select_option('#wsPeriod','templates')
        p.select_option('#wsPeriod','views')
        click('#wsMaps [data-open=views]')
        assert 'Uusi nimi' in p.inner_text('#nvPage')
        p.select_option('#wsPeriod','calendar')
        tick=p.locator('.wcLine').filter(has_text='Uusi nimi').locator('.wcTick')
        tick.click()
        p.locator('.wcTick[aria-pressed=true]').first.wait_for()
        assert ev("project('a').nodes[0].done && nv?.id==='v'")
        tick.click()
        p.locator('.wcTick[aria-pressed=true]').first.wait_for(state='detached')
        assert ev("!project('a').nodes[0].done && nv?.id==='v'")
    else:
        click('#home');click('#tabcal')
    fits()
    assert p.locator('.wcEvent').count()==6
    for k in ['projects','people']:
        click('#wc'+k)
        click('#wcChoice0')
        click('#wcChoice1')
        click('#ok')
    assert p.locator('.wcEvent').count()==4
    assert 'Asialista' not in p.inner_text('.wkCal') and 'Katselmoi' not in p.inner_text('.wkCal')
    assert 'Muistio' in p.inner_text('.wkCal') and p.locator('.wcEvent').filter(has_text='Vahvista').count()==2
    click('[data-period=week]');fits()
    assert p.locator('.wcEvent').count()==5
    click('[data-period=month]');fits()
    assert p.inner_text('.wcDates [aria-pressed=true] b')=='3'
    if desktop:
        click('#wcMax');fits()
        assert ev('wsLarge&&wsMain.inert')
    click('#wcNext');click('#wcPrev');click('#wcNow')
    assert p.locator('.wcEvent').count()==5
    if desktop:
        p.keyboard.press('Escape')
        assert ev('!wsLarge&&!wsMain.inert')
    click('#wcReset');click('[data-period=list]')
    assert p.locator('.wcEvent').count()==6
    p.locator('.wcEvent').filter(has_text='Asialista').first.click()
    assert ev("modal.open&&$('checklist').open&&$('owners0').open")
    click('#close')
    if desktop:
        x=ev('wsPrefs.x')
        ev('localQueue');p.reload();ev('keissiReady')
        assert ev('wsSplit&&wsPrefs.x')==x
        assert 'Uusi nimi' in p.inner_text('#wsCal')
        click('#wsReset')
        assert ev('wsPrefs.x===wsDefaults.x')
        # Typing and then clicking a different project should take only one click.
        click('#wsToolsButton');click('#add')
        p.fill('#inline','Juuri lisätty')
        click('#maps')
        p.locator('.pLibrary .item').filter(has_text='Toinen').click(delay=135)
        assert ev("cur==='b' && project('a').nodes.some(n=>n.text==='Juuri lisätty')")
        # Even with both right-side panels at their limits the calendar is usable.
        p.set_viewport_size(dict(width=980,height=570))
        for k in ('x','r'):
            p.press('[data-sizekey='+k+']','End')
        assert ev("wsPrefs.closed")
        drag=p.locator('#wsGripR').bounding_box()
        x,y=drag['x']+8,drag['y']+5
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(x,y-48);p.mouse.up()
        click('[data-period=month]')
        fits()
        assert ev("document.querySelector('.wcMonth').clientHeight>=90")
        click('#wsToolsButton')
        assert ev("""()=>{let edge=id=>$(id).getBoundingClientRect();
           return edge('dock').right<=edge('controls').left+1&&edge('controls').right<=edge('wsMain').right&&
             edge('dock').bottom<=edge('wsMain').bottom}""")
        click('#wsToolsButton')
        click('#wcMax')
        p.set_viewport_size(dict(width=820,height=740))
        p.locator('#wsLeft').wait_for(state='hidden')
        assert ev('!wsLarge&&!wsMain.inert')
        p.set_viewport_size(dict(width=w,height=h))
        p.locator('#wsLeft').wait_for(state='visible')
        fits()
    assert not errors,errors
    p.close()
    if desktop:
        panels_test(browser,w,h,app)
        picking_test(browser,w,h,app)
        stable_canvas_test(browser,w,h,app)
        formula_session_test(browser,w,h,app)

def panels_test(browser,w,h,app):
    p=browser.new_page(viewport=dict(width=w,height=h))
    errors=[]
    p.set_default_timeout(10000)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(path=app) if r.request.url.startswith('https://keissi.test/') else r.abort())
    p.goto('https://keissi.test/')
    ev=p.evaluate
    ev('keissiReady')
    def click(selector):
        p.locator(selector).first.click()
    def pick(id,value):
        p.select_option('#'+id,value)
    def drag_bar(dy):
        r=p.locator('#wsGripR').bounding_box()
        x,y=r['x']+r['width']/2,r['y']+r['height']/2
        p.mouse.move(x,y);p.mouse.down()
        p.mouse.move(x,y+dy,steps=6);p.mouse.up()
    ev("""async()=>{
      let m=mapOf('Kohde','map'),q=mapOf('Seuranta','work'),s=mapOf('Alakartta','sub');
      m.project=true;m.auto=false;
      insertBox(m,{...box('Toteutus',0,'a'),x:0,y:0,body:'Ensimmäinen vaihe',note:'Sisäinen muistio',kind:'task',due:today(),
        widgets:[{id:'one',kind:'range',ref:'map:x',local:{id:'x',type:'number',value:12,name:'Pisteet'},low:0,high:100,step:1,label:'Pisteet'}],
        todos:[{id:'todo',text:'Alku',people:[],finished:[],once:true}]});
      insertBox(m,{...box('Toimitus',1,'b'),x:370,y:0,child:'sub',widgets:[{id:'two',kind:'number',expr:'=[Pisteet]*2',label:'Yhteensä'}]});
      insertBox(q,{...box('Koe',0,'c'),x:0,y:0,body:'Seurannan teksti',widgets:[{id:'s',kind:'switch',ref:'work:y',local:{id:'y',type:'bool',value:true,name:'Valittu'},label:'Valittu'}]});
      m.frames=['a','b'].map((id,i)=>({id:'f'+i,title:['Tutkimus','Vientiin'][i],ids:[id],x:370*i-24,y:-65,w:315,h:480,collapsed:false}));
      m.phasePlan={ids:['f0','f1'],cuts:[.5],days:20,start:today()};
      db.maps=[m,q,s];db.views=[{id:'both',name:'Päivä',items:[nvRef(m,m.placements[0]),nvRef(m,m.placements[1]),nvRef(q,q.placements[0])]},
       {id:'other',name:'Muu',items:[nvRef(q,q.placements[0])]}];
      go('map');dirty=true;persist();await localQueue;draw(true)
    }""")
    p.locator('#wsList .wsHere').first.wait_for()
    assert ev("wsSplit&&$('frameNav').hidden")
    assert not p.is_visible('#dock') and not p.is_visible('#controls')
    click('#wsToolsButton');click('#wsBrowse')
    assert p.is_visible('#frameNav')
    current=ev('navId')
    click('#nextFrame' if current=='f0' else '#prevFrame')
    assert current in ['f0','f1'] and ev('navId')!=current
    click('#wsEndBrowse')
    click('#wsToolsButton');click('#wsPinTools')
    click('#fit')
    assert ev("wsPrefs.pin&&$('frameNav').hidden")
    click('#wsToolsButton')
    assert not p.is_visible('#dock')
    height=ev('H()')
    click('#wsHide')
    assert ev("wsPrefs.closed&&H()>"+str(height)+"&&!$('wsCal').childElementCount")
    drag_bar(-42)
    assert p.is_visible('#wsCal') and ev("!wsPrefs.closed")
    pick('wsPeriod','timeline')
    assert p.locator('[data-phase]').count()==2
    click('[data-phase=f1]');assert ev("navId==='f1'&&$('frameNav').hidden")
    click('#wcMax');assert ev('wsLarge')
    p.keyboard.press('Escape')
    click('[data-job=a]');assert ev("sel==='a'")
    size=ev('wsPrefs.t')
    drag_bar(p.locator('#wsCal').bounding_box()['height']-22)
    assert ev('wsPrefs.closed')
    p.press('#wsGripR','Enter')
    assert ev("!wsPrefs.closed&&wsTimeline()") and abs(ev('wsPrefs.t')-size)<.001
    pick('wsPeriod','tree')
    assert p.locator('#wsMaps .wsLink').count()==2
    click('#wsMaps .wsBranch');assert p.locator('#wsMaps .wsLink').count()==1
    click('#wsMaps .wsBranch');click('#wsMaps [data-id=sub]')
    assert ev("cur==='sub'")
    click('#wsMaps [data-id=map]')
    pick('wsPeriod','views')
    p.drag_and_drop('#wsMaps [data-id=both]','#wsUpperPanel')
    p.mouse.up()
    assert ev("cur==='map'&&!nv&&wsSide?.id==='both'")
    assert p.locator('#wsLive .nvCard').count()==3
    click('#wsLive [data-nva=switch]')
    assert ev("!project('work').nodes[0].widgets[0].local.value&&!nv")
    p.fill('#wsLive .nvAdd input','Keskeneräinen')
    click('#wsLive [data-nva=tick]')
    assert p.input_value('#wsLive .nvAdd input')=='Keskeneräinen'
    p.press('#wsLive .nvAdd input','Escape')
    click('#wsLive [data-nva=tick]')
    assert ev("todoDone(M(),by('a'),by('a').todos[0])")
    click('#wsLive [data-nva=prose][aria-label="Muokkaa tekstiä"]')
    p.fill('#wsLive textarea','Sivulla muokattu')
    pick('wsUpper','detail');assert ev("wsPrefs.pane==='live'")
    click('#wsLive .nvPrimary')
    assert ev("by('a').body==='Sivulla muokattu'"),ev("by('a').body")
    slider=p.locator('#wsLive .nvRange input')
    slider.scroll_into_view_if_needed()
    box=slider.bounding_box()
    x,y=box['x'],box['y']+box['height']/2
    before=ev("historyBack.length")
    ev("window.keepList=$('wsMaps').firstChild;window.keepAxis=$('wsProjects').lastChild")
    p.mouse.move(x+18,y);p.mouse.down()
    p.mouse.move(x+box['width']*.75,y,steps=7)
    # The last pointer move is applied on the next animation frame.
    for _ in range(45):
        if ev("live.result('map:x').value>60"):break
        p.wait_for_timeout(30)
    assert ev("live.result('map:x').value>60"),ev("[live.result('map:x').value,wsInput?.value,wsSide.fields.map(f=>f.r?.value),document.activeElement?.outerHTML.slice(0,200)]")
    assert ev("keepList.isConnected&&keepAxis.isConnected")
    p.mouse.up()
    assert ev("historyBack.length")==before+1
    ev("vApply('map:x',73,false)")
    assert slider.input_value()=='73'
    ev("vCommit()")
    click('#wsMaps [data-id=both]')
    assert ev("nv.id==='both'&&wsSide.id==='both'")
    click('#wsLive [data-nva=switch]')
    assert ev("project('work').nodes[0].widgets[0].local.value")
    assert p.locator('#nvPage [data-nva=switch]').get_attribute('aria-checked')=='true'
    click('#nvPage [data-nva=switch]')
    p.locator('#wsLive [data-nva=switch][aria-checked=false]').wait_for(state='attached')
    click('#nvDock [data-nva=map]')
    pick('wsUpper','detail')
    pick('wsPeriod','timeline')
    click('[data-job=a]')
    assert 'Sisäinen muistio' in p.inner_text('#wsLiveBar')
    click('#wsInspect');assert ev("modal.open&&$('text').value==='Toteutus'")
    click('#close')
    ev("sel='';draw(true)")
    p.locator('#board [data-node=b]').click(position={'x':8,'y':12})
    assert ev("!!wsEditor&&!blockingDialog()&&sel==='b'&&$('wsLive').textContent.includes('Toimitus')")
    # WebKit's Playwright box for SVG text can start at its parent's origin.
    title=ev("document.querySelector('#board [data-node=a] [data-write]').getBoundingClientRect().toJSON()")
    p.mouse.click(title['x']+title['width']/2,title['y']+title['height']/2)
    assert ev("!!inlineState&&sel==='a'")
    p.keyboard.press('Escape')
    pick('wsUpper','live')
    pick('wsViewId','other')
    pick('wsPeriod','people')
    pick('wsPeriod','templates')
    pick('wsPeriod','tree')
    pick('wsPeriod','timeline')
    click('#wsHide')
    click('#wsToolsButton');click('#wsPinTools')
    ev('localQueue');p.reload();ev('keissiReady')
    assert ev("wsSplit&&wsPrefs.closed&&wsPrefs.list==='tree'&&wsTimeline()&&wsPrefs.pin&&wsSide?.id==='other'"),ev("[wsPrefs,cur,wsSide?.id]")
    assert ev("by('a').body==='Sivulla muokattu'")
    assert p.is_visible('#dock') and not p.is_visible('#frameNav')
    click('#wsGripR')
    pick('wsPeriod','calendar')
    click('#wsReset')
    assert ev("!wsPrefs.pin&&!wsPrefs.closed&&wsPrefs.pane==='views'&&wsPrefs.list==='tree'&&!wsTimeline()")
    assert not errors,errors
    p.close()

def picking_test(browser,w,h,app):
    p=browser.new_page(viewport=dict(width=w,height=h))
    errors=[]
    p.set_default_timeout(12000)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(path=app) if r.request.url.startswith('https://keissi.test/') else r.abort())
    p.goto('https://keissi.test/')
    ev=p.evaluate
    ev('keissiReady')
    ev("""async()=>{
      let m=mapOf('Tavoite','map'),q=mapOf('Seuranta','work');
      insertBox(m,{...box('Kokonaisuus',0,'a'),body:'Tekstiosa',kind:'task',
        widgets:[{id:'one',kind:'range',ref:'map:x',local:{id:'x',type:'number',value:12,name:'Pisteet'},low:0,high:100,step:1,label:'Pisteet'}],
        todos:[{id:'todo',text:'Lue tämä',people:[],finished:[],once:true}]});
      insertBox(q,{...box('Toinen',0,'b'),kind:'slider',value:59,low:0,high:100,step:1,body:'Vain tämä teksti',
        blocks:[{id:'abc',text:'Erillinen tekstilohko'}]});
      db.maps=[m,q];db.views=[];go('map');dirty=true;persist();await localQueue;draw(true)
    }""")
    def center(selector):
        b=p.locator(selector).first.bounding_box()
        return b['x']+b['width']/2,b['y']+b['height']/2
    def start(part,place='a'):
        if not ev('pickHeld'):p.keyboard.press('p')
        source='[data-pick="'+place+'"][data-part="'+part+'"]'
        assert p.locator(source).count(),(ev("[cur,pickHeld,document.activeElement?.outerHTML.slice(0,200)]"),errors)
        x,y=center(source)
        if not part:y=p.locator(source).bounding_box()['y']+14
        p.mouse.move(x,y)
        p.mouse.down()
        assert ev("drag?.pick?.part")==part,(place,part,ev("drag?.pick"),errors)
    def drop(where='#wsUpperPanel'):
        p.mouse.move(*center(where),steps=5)
        p.mouse.up()
        assert ev("!drag&&!$('wsPickGhost')&&!document.querySelector('[data-pick-target]')&&!!$('wsPickLayer')===pickHeld"),errors
    p.select_option('#wsPeriod','views')
    p.click('#wsFind')
    p.locator('#wsSearch').press('p')
    assert p.input_value('#wsSearch')=='p' and not ev("pickHeld")
    p.click('#wsFind')
    ev("""()=>{window.original=JSON.stringify(db.maps);window.nodeBefore=board.querySelector('[data-node=a]');
      window.rowsBefore=$('wsMaps');window.calBefore=$('wsProjects').firstChild}""")
    start('w:one')
    p.mouse.move(*center('#wsUpperPanel'),steps=8)
    p.locator('#wsUpperPanel.pickOver').wait_for()
    assert ev("""nodeBefore.isConnected&&rowsBefore.isConnected&&calBefore.isConnected&&
       historyBack.length===0&&live.result('map:x').value===12""")
    p.keyboard.press('Escape')
    p.mouse.up();p.keyboard.up('p')
    assert ev("!drag&&!pickHeld&&!modal.open&&!$('wsPickGhost')")
    start('w:one');drop('#wsMaps')
    assert ev('pickHeld')
    start('w:one');drop()
    p.click('#cancel')
    assert ev("!nvViews().length&&!historyBack.length&&JSON.stringify(db.maps)===original")
    start('w:one');drop()
    p.fill('#label','Seurantanäkymä')
    p.press('#label','Enter')
    assert ev("""wsSide.view===nvViews()[0]&&wsSide.view.name==='Seurantanäkymä'&&wsSide.view.items[0].part==='w:one'&&
        historyBack.length===1&&cur==='map'&&!nv&&nodeBefore.isConnected&&JSON.stringify(db.maps)===original"""),errors
    assert 'Tekstiosa' not in p.inner_text('#wsLive') and 'Lue tämä' not in p.inner_text('#wsLive')
    slider=p.locator('#wsLive .nvRange input').first
    assert slider.input_value()=='12'
    start('w:one');drop()
    assert ev("wsSide.view.items.length===1&&historyBack.length===1")
    ev("window.firstControl=wsLive.querySelector('.nvRange input')")
    start('list');drop()
    assert ev("nodeBefore.isConnected&&rowsBefore.isConnected&&calBefore.isConnected&&firstControl.isConnected")
    assert 'Lue tämä' in p.inner_text('#wsLive')
    p.click('#maps');p.click('#map1')
    assert ev("cur==='work'&&wsSide.view.items.length===2")
    start('body','b');drop()
    assert 'Vain tämä teksti' in p.inner_text('#wsLive') and 'Erillinen tekstilohko' not in p.inner_text('#wsLive')
    start('b:abc','b');drop()
    assert 'Erillinen tekstilohko' in p.inner_text('#wsLive')
    start('','b');drop()
    assert ev("""JSON.stringify(db.maps)===original&&historyBack.length===5&&wsSide.view.items.length===5&&
      wsSide.view.items[4].map==='work'&&wsSide.view.items[4].part===''""")
    p.keyboard.press('Control+z')
    p.locator('#wsLive .nvCard').nth(4).wait_for(state='detached')
    assert ev('wsSide.view.items.length===4')
    p.keyboard.press('Control+Shift+z')
    p.locator('#wsLive .nvCard').nth(4).wait_for(state='attached')
    p.click('#maps');p.click('#map0')
    slider.press('ArrowRight')
    assert ev("live.result('map:x').value===13")
    # Cancelling an unfinished pick must not turn it into a normal drag.
    start('w:one')
    ev("window.dispatchEvent(new Event('blur'))")
    drop()
    assert ev("wsSide.view.items.length===5&&live.result('map:x').value===13")
    p.click('#wsChooseView')
    p.click('#wsList .wsLink')
    assert ev("wsSide.view.items.length===5&&cur==='map'&&!nv")
    ev('localQueue');p.reload();ev('keissiReady')
    assert ev("""wsSide.view.items.length===5&&wsSide.view.items[1].part==='list'&&wsSide.view.items[2].part==='body'&&
      wsSide.view.items[3].part==='b:abc'&&wsSide.view.items[0].map==='map'&&live.result('map:x').value===13"""),errors
    p.click('#wsNewSide');p.fill('#label','Toinen näkymä');p.click('#ok')
    assert ev("!wsSide.view.items.length&&nvViews().length===2&&cur==='map'&&!nv")
    start('');drop()
    assert ev("wsSide.view.items.length===1&&nvViews()[0].items.length===5")
    # Text in the sidebar must survive an attempted drop.
    p.fill('#wsLive .nvAdd input','Valmistelussa')
    p.click('#wsFind');p.click('#wsFind')
    if not ev('pickHeld'):p.keyboard.press('p')
    p.mouse.move(*center('[data-pick=a][data-part=body]'));p.mouse.down()
    drop()
    assert p.input_value('#wsLive .nvAdd input')=='Valmistelussa' and ev("wsSide.view.items.length===1")
    p.press('#wsLive .nvAdd input','Escape')
    p.click('#maps');p.click('#map1')
    start('value','b');drop()
    assert ev("wsSide.view.items[1].part==='value'&&by('b').value===59")
    assert p.locator('#wsLive .nvRange input').last.input_value()=='59'
    p.keyboard.press('p');assert not ev('pickHeld')
    # Without P the same gesture moves the original card as before.
    box=p.locator('[data-node=b]').bounding_box()
    x,y=box['x']+box['width']/2,box['y']+38
    pos=ev("placeBy('b').x")
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+72,y,steps=6);p.mouse.up()
    assert ev("placeBy('b').x")>pos and ev("wsSide.view.items.length===2")
    # Stored 8.8 panel choices follow their content after the swap.
    ev("""async()=>{await localQueue;localStorage.setItem(wsKey,JSON.stringify({upper:'tree',pane:'live',view:wsPrefs.view}))}""")
    p.reload();ev('keissiReady')
    assert ev("$('wsUpper').value==='live'&&wsPrefs.list==='tree'&&$('wsPeriod').value==='calendar'&&wsSide.view.items.length===2")
    assert not errors,errors
    p.close()

def stable_canvas_test(browser,w,h,app):
    """The title is the screen-space reference, independent of the camera variables."""
    p=browser.new_page(viewport=dict(width=w,height=h))
    errors=[]
    p.on('pageerror',lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    p.set_default_timeout(6000)
    p.route('**/*',lambda r:r.fulfill(path=app) if r.request.url.startswith('https://keissi.test/') else r.abort())
    p.goto('https://keissi.test/')
    ev=p.evaluate
    ev('keissiReady')
    ev("""()=>{
      let m=mapOf('Tavoitteet','m');m.auto=false;m.project=true;
      insertBox(m,{...box('Tarkistus',0,'a'),x:0,y:0,body:'Ensimmäinen vaihe',kind:'task',due:today(),
        widgets:[{id:'one',kind:'multi',ref:'m:x',local:{id:'x',type:'list',value:['A','B'],name:'Valinnat'},choices:['A','B','C'],label:'Valinnat'}]});
      insertBox(m,{...box('Yhteensä',1,'b'),x:360,y:0,widgets:[{id:'two',kind:'number',expr:'=0',label:'Pisteet'}]});
      db.maps=[m];db.views=[{id:'v',name:'Päivä',items:[]}];
      go('m');dirty=true;persist();draw(true)
    }""")
    click=p.click
    key=p.keyboard.press
    title='[data-node=a] [data-write]'
    def pos():
        r=ev("sel=>document.querySelector(sel).getBoundingClientRect().toJSON()",title)
        return [r['x']+r['width']/2,r['y']+r['height']/2,ev('z')]
    def still():
        current=pos()
        assert max(abs(x-y) for x,y in zip(anchor,current))<.1,(anchor,current)
    def drag(k,dx,dy):
        b=p.locator('[data-sizekey='+k+']').bounding_box()
        x,y=b['x']+b['width']/2,b['y']+b['height']/2
        p.mouse.move(x,y);p.mouse.down()
        p.mouse.move(x+dx,y+dy,steps=6);p.mouse.up()
        still()
    def side():
        r=p.locator('[data-node=a]').bounding_box()
        p.mouse.click(r['x']+11,r['y']+17)
    anchor=pos()
    side()
    assert ev("sel==='a'&&!!wsEditor&&!blockingDialog()&&$('context').hidden&&!inlineState")
    assert not p.locator('#board [data-inspect],#board [data-vdo=section]').count()
    ev('window.editorTitle=$("text")')
    side()
    assert ev("editorTitle===$('text')&&!inlineState")
    still()
    for selector in ['#kTime>summary','#nParticipants>summary','#kMore','#vAdd','#qCards [data-part="w:one"]>summary']:
        loc=p.locator(selector).first
        loc.scroll_into_view_if_needed()
        before=loc.bounding_box()['y']
        loc.click()
        after=loc.bounding_box()['y']
        assert abs(before-after)<1,(selector,before,after)
        still()
    assert ev("modal.scrollWidth<=modal.clientWidth+1")
    p.mouse.click(*anchor[:2])
    assert ev("inlineState?.anchored&&$('inline').selectionStart===$('inline').selectionEnd")
    box=p.locator('#inline').bounding_box()
    assert abs(box['y']+box['height']/2-anchor[1])<3,(box,anchor)
    p.fill('#inline','fpp');key('f');key('p')
    assert ev("!fx&&!pickHeld&&$('inline').value==='fppfp'")
    key('Escape');still()
    # Open a parameter from the same section without losing its expanded state.
    click('#q0_Part .nMore:has([data-setup]) > summary')
    click('#q0_Part [data-setup=digits]')
    assert ev("wsFormula()&&fx.target.key==='digits'&&sel==='a'&&editorTitle===$('text')")
    still()
    key('Escape')
    assert ev("!fx&&$('q0_Part').open&&editorTitle===$('text')")
    drag('l',0,-h*.38)
    assert not p.is_visible('#wsUpperPanel') and p.is_visible('#wsDetails')
    drag('l',0,h*.88)
    assert not p.is_visible('#wsDetails') and p.is_visible('#wsUpperPanel')
    drag('l',0,-h*.5)
    assert p.is_visible('#wsDetails') and p.is_visible('#wsUpperPanel')
    drag('x',-w*.31,0)
    assert not p.is_visible('#wsLeft')
    drag('r',0,h*.38)
    assert ev("!wsPrefs.side&&wsPrefs.closed")
    key('f')
    assert ev("wsSplit&&wsFormula()&&$('fxPanel').offsetHeight>=190&&$('wsCal').hidden")
    still()
    key('f');still()
    assert ev("!fx&&wsPrefs.closed&&!wsPrefs.side")
    drag('x',w*.31,0);drag('r',0,-h*.4)
    assert ev("wsPrefs.side&&!wsPrefs.closed")
    ev("zoom(z*1.03,100,100)")
    anchor=pos()
    drag('x',34,0);drag('r',0,14)
    p.select_option('#wsPeriod','timeline')
    still()
    key('p')
    assert ev("pickHeld&&$('wsMode').textContent.includes('Poimimistila')")
    for _ in range(2):
        p.drag_and_drop('[data-pick=a][data-part="w:one"]','[data-pick=b][data-part=""]',target_position={'x':24,'y':20})
        assert ev("pickHeld&&by('b').blocks.length===1&&by('b').blocks[0].source==='a'")
    key('p')
    assert not ev('pickHeld')
    still()
    click('[data-node=b] [data-vdo=opt2]')
    assert ev("live.result('m:x').value.length===3")
    click('[data-node=a] [data-vdo=opt2]')
    assert ev("live.result('m:x').value.length===2")
    def formula(choice):
        key('f')
        still()
        click('[data-spot][aria-label=Pisteet]')
        click('[data-spot][aria-label=Valinnat] >> nth=0')
        click('[data-choice='+choice+']')
        key('f')
        still()
        assert ev("!fx&&wsTimeline()&&!wsCal.hidden")
    formula('points')
    assert ev("vData(by('b').widgets[0]).result.value===20")
    key('f')
    click('[data-spot][aria-label=Pisteet]')
    p.fill('#fxInput','1 +')
    click('#wsFxMode')
    assert ev("!fx&&by('b').widgets[0].fxDrafts.value.text==='1 +'&&vData(by('b').widgets[0]).result.value===20")
    still()
    formula('ratio')
    assert ev("fxView(by('b').widgets[0])==='fraction'&&Math.abs(vData(by('b').widgets[0]).result.value-2/3)<1e-8")
    ev("change(()=>by('a').widgets[0].choices.push('D'))")
    assert ev("vData(by('b').widgets[0]).result.value===.5")
    click('#wsFxMode');click('#fxMore')
    p.fill('#fxTools input[type=search]','valitut')
    click('[data-example=MÄÄRÄ]')
    assert ev("$('fxInput').value==='MÄÄRÄ()'")
    key('Escape');still()
    assert not errors,errors
    p.close()

def formula_session_test(browser,w,h,app):
    """Edit several targets with the same camera and keep the last valid value."""
    p=browser.new_page(viewport=dict(width=w,height=h))
    errors=[]
    p.on('pageerror',lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    p.set_default_timeout(10000)
    p.route('**/*',lambda r:r.fulfill(path=app) if r.request.url.startswith('https://keissi.test/') else r.abort())
    p.goto('https://keissi.test/')
    ev=p.evaluate
    ev('keissiReady')
    ev("""()=>{
        let m=mapOf('Laskut','m');m.auto=false;m.project=true;
        insertBox(m,{...box('Hinnasto',0,'a'),x:0,y:0,
          widgets:[{id:'one',kind:'range',ref:'m:x',low:0,high:100,step:1,label:'Hinta',
                      local:{id:'x',type:'number',value:15,name:'Hinta'}},
                   {id:'two',kind:'number',expr:'=0',label:'Kulu'}]});
        insertBox(m,{...box('Kooste',1,'b'),x:360,y:0,
          widgets:[{id:'three',kind:'number',expr:'=0',label:'Yhteensä'}]});
        db.maps=[m];go('m');dirty=true;persist();sel='b';draw(true)
    }""")
    click=p.click
    key=p.keyboard.press
    def pos():
        return ev("[tx+boardLeft(),ty+boardTop(),z]")
    def settle():
        ev('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
    def item():
        return ev("by('b').widgets[0]")
    def total():
        return ev("vData(by('b').widgets[0]).result.value")
    def spot(label):
        click('[data-spot][aria-label="'+label+'"]')
    def y(selector):
        return p.locator(selector).first.bounding_box()['y']
    def reveal(selector,offset=95):
        ev("""([selector,offset])=>{
            let r=document.querySelector(selector);
            modal.scrollTop+=r.getBoundingClientRect().top-modal.getBoundingClientRect().top-offset
        }""",[selector,offset])
        settle()
    def stays(selector,action):
        title=y('#text')
        top=y(selector)
        action()
        settle()
        assert abs(y('#text')-title)<1 and abs(y(selector)-top)<1,(selector,top,y(selector),title,y('#text'))
    anchor=pos()
    title=y('#text')
    click('#q0_Part>summary')
    assert not p.locator('#q0_Mode').count()
    field='#q0_Local'
    reveal(field)
    assert abs(y('#text')-title)<1
    ev("window.sameField=$('q0_Local')")
    for s in ['50','=[Hinta]','=[Hinta] * 2','50']:
        stays(field,lambda:p.fill(field,s))
        assert ev("sameField===$('q0_Local')")
    def save(text):
        def commit():
            p.fill(field,text)
            assert ev("wsCommitEditor()"),ev("$('error').textContent")
        stays(field,commit)
    save('50')
    assert total()==50 and item()['local']['value']==50
    def pick():
        click('#q0_LocalTools .vOps button:nth-child(2)')
        click('[data-cell="0"]')
    stays(field,pick)
    assert p.input_value(field)=='=[Hinta]'
    save('=[Hinta]')
    # An unchanged edit has no redraw to bring the sidebar back.
    save('=[Hinta]')
    assert total()==15 and item()['ref']=='m:x' and 'local' not in item()
    save('=[Hinta] * 2')
    assert total()==30 and item()['expr']=='=[Hinta] * 2'
    ev("vApply('m:x',18)")
    settle()
    assert total()==36
    save('=9 +')
    assert total()==36 and item()['fxDrafts']['value']['text']=='9 +'
    save('=9 + 1')
    assert total()==10 and 'fxDrafts' not in item()
    # Collapse long content at the bottom, where the browser would clamp scrollTop.
    options='#q0_Part .qOptions>summary'
    click(options)
    reveal(options,110)
    stays(options,lambda:click(options))
    stays(options,lambda:click(options))
    select='#q0_Style'
    reveal(select,116)
    stays(select,lambda:p.select_option(select,'bar'))
    stays(select,lambda:p.select_option(select,'number'))
    click('#close')
    assert not ev('blockingDialog()')
    ev("sel='a';draw()")
    click('#q0_Part>summary')
    reveal('#q0_Source')
    for _ in range(2):
        stays('#q0_Source',lambda:click('#q0_Source'))
    assert ev("$('q0_Value').value==='18'")
    click('#close')
    assert pos()==anchor
    key('f')
    maximum='.fxSpot.param[aria-label^="Maksimi"]'
    click(maximum)
    p.fill('#fxInput','-10')
    click('#fxTarget')
    assert ev("by('a').widgets[0].high===100&&by('a').widgets[0].fxDrafts.high.text==='-10'")
    assert p.locator('.fxSpot.param.draft text').text_content().startswith('Maksimi')
    click(maximum)
    assert p.input_value('#fxInput')=='-10'
    p.fill('#fxInput','110')
    click('#fxTarget')
    assert ev("!by('a').widgets[0].fxDrafts&&vData(by('a').widgets[0]).result.settings.high===110")
    spot('Kulu')
    p.fill('#fxInput','6 * 7')
    click('#fxTarget')
    assert ev("wsFormula()&&!fx.target&&!$('fxInput').value&&vData(by('a').widgets[1]).result.value===42")
    spot('Yhteensä')
    spot('Kulu')
    click('[data-op="+"]')
    spot('Hinta')
    click('#fxTarget')
    assert total()==60 and pos()==anchor and ev('wsFormula()&&!fx.target')
    spot('Kulu')
    p.fill('#fxInput','3 +')
    click('#fxTarget')
    assert ev("!!fx&&!fx.target&&by('a').widgets[1].fxDrafts.value.text==='3 +'")
    spot('Yhteensä')
    p.fill('#fxInput','4 +')
    click('#fxOK')
    assert not ev('!!fx') and total()==60 and pos()==anchor
    assert p.locator('#board .fxWarning').count()==2
    ev("localQueue")
    p.reload();ev('keissiReady')
    assert total()==60 and ev("!corrupt&&by('b').widgets[0].fxDrafts.value.text==='4 +'")
    assert ev("!!check(copy(wireData(db)))")
    key('f')
    spot('Kulu')
    assert p.input_value('#fxInput')=='3 +'
    click('#fxDiscard')
    assert ev("!!fx&&!by('a').widgets[1].fxDrafts&&vData(by('a').widgets[1]).result.value===42")
    spot('Yhteensä')
    assert p.input_value('#fxInput')=='4 +'
    p.fill('#fxInput','4 + 5')
    key('Control+Enter')
    assert total()==9 and 'fxDrafts' not in item() and not p.locator('.fxWarning').count()
    assert not errors,errors
    p.close()
