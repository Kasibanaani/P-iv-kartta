"""One source of truth across the desktop map, multi-map view and schedule."""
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
        p.locator('#wsMaps .wsLink').first.wait_for()
        assert p.locator('#wsMaps .wsLink').count()==4
        assert ev('W()>innerWidth*.62&&H()>innerHeight*.35')
        assert 'ruutua' not in p.inner_text('#wsMaps')
        click('#wsFind')
        p.fill('#wsSearch','toi')
        assert p.locator('#wsMaps .wsLink:visible').count()==1
        click('#wsMaps .wsLink:visible')
        assert ev("cur==='b'")
        click('#wsFind')
        assert ev("$('wsUpperPanel').getBoundingClientRect().bottom<$('wsProjects').getBoundingClientRect().top")
        click('#wsList [data-open="views"]')
        assert ev("wsSide?.id==='v'&&!nv&&cur==='b'")
        click('#wsOpenLive')
        assert ev("nv.id==='v'&&$('nvPage').textContent.includes('Vahvista')&&$('nvPage').textContent.includes('Tarkista')")
        click('#wsWide')
        assert ev("nv.id==='v'&&!wsSplit")
        click('[data-nva=split]')
        for k in 'xlr':
            sel='[data-sizekey='+k+']'
            start=ev('wsPrefs.'+k)
            r=p.locator(sel).bounding_box()
            x,y=r['x']+r['width']/2,r['y']+r['height']/2
            p.mouse.move(x,y);p.mouse.down()
            p.mouse.move(x+37,y+37,steps=4);p.mouse.up()
            assert ev('wsPrefs.'+k)>start,k
            p.press(sel,'ArrowLeft' if k=='x' else 'ArrowUp')
        p.drag_and_drop('[data-open=maps][data-id=a]','#wsMain')
        assert ev("wsSplit&&!nv&&cur==='a'")
        # WPE can retain the drag button until the next pointer event.
        p.mouse.up()
        # Pointer coordinates must stay local to the map after resizing.
        click('#wsToolsButton');click('#fit')
        x,y=ev("""()=>{let b=boxes[0],r=board.getBoundingClientRect();return [r.left+tx+z*(b.x+16),r.top+ty+z*(b.y+12)]}""")
        p.mouse.click(x,y)
        assert ev("modal.open&&$('text').value==='Tarkista'")
        p.fill('#text','Uusi nimi')
        click('#close')
        p.locator('#wsCal .wcEvent').filter(has_text='Uusi nimi').first.wait_for()
        click('#wsChooseView')
        p.select_option('#wsUpper','detail')
        p.select_option('#wsLower','people')
        assert p.locator('[data-open=people]').count()==3
        p.select_option('#wsLower','templates')
        p.select_option('#wsLower','views')
        click('#wsMaps [data-open=views]')
        assert 'Uusi nimi' in p.inner_text('#nvPage')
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
        p.click('[data-open=maps][data-id=b]',delay=135)
        assert ev("cur==='b' && project('a').nodes.some(n=>n.text==='Juuri lisätty')")
        # Even with both right-side panels at their limits the calendar is usable.
        p.set_viewport_size(dict(width=980,height=570))
        for k in ('x','r'):
            p.press('[data-sizekey='+k+']','End')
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
    pick('wsLower','tree')
    assert p.locator('#wsMaps .wsLink').count()==2
    click('#wsMaps .wsBranch');assert p.locator('#wsMaps .wsLink').count()==1
    click('#wsMaps .wsBranch');click('#wsMaps [data-id=sub]')
    assert ev("cur==='sub'")
    click('#wsMaps [data-id=map]')
    pick('wsLower','views')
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
    ev("window.keepList=$('wsMaps').firstChild;window.keepAxis=$('wsCal').lastChild")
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
    click('[data-job=a]')
    assert 'Sisäinen muistio' in p.inner_text('#wsLiveBar')
    click('#wsInspect');assert ev("modal.open&&$('text').value==='Toteutus'")
    click('#close')
    ev("sel='';draw(true)")
    p.locator('#board [data-node=b] [data-inspect]').first.click()
    assert ev("!modal.open&&sel==='b'&&$('wsLive').textContent.includes('Toimitus')")
    p.locator('#board [data-node=a] [data-write]').first.click()
    assert ev("!modal.open&&!inlineState&&sel==='a'")
    pick('wsUpper','live')
    pick('wsViewId','other')
    pick('wsLower','people')
    pick('wsLower','templates')
    pick('wsLower','tree')
    click('#wsHide')
    click('#wsToolsButton');click('#wsPinTools')
    ev('localQueue');p.reload();ev('keissiReady')
    assert ev("wsSplit&&wsPrefs.closed&&wsPrefs.list==='tree'&&wsTimeline()&&wsPrefs.pin&&wsSide?.id==='other'"),ev("[wsPrefs,cur,wsSide?.id]")
    assert ev("by('a').body==='Sivulla muokattu'")
    assert p.is_visible('#dock') and not p.is_visible('#frameNav')
    click('#wsGripR')
    pick('wsPeriod','calendar')
    click('#wsReset')
    assert ev("!wsPrefs.pin&&!wsPrefs.closed&&wsPrefs.pane==='views'&&wsPrefs.list==='maps'&&!wsTimeline()")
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
        p.keyboard.down('p')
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
        p.keyboard.up('p')
        assert ev("!drag&&!pickHeld&&!$('wsPickGhost')&&!$('wsPickLayer')&&!document.querySelector('[data-pick-target]')"),errors
    p.click('#wsFind')
    p.locator('#wsSearch').press('p')
    assert p.input_value('#wsSearch')=='p' and not ev("pickHeld")
    p.click('#wsFind')
    ev("""()=>{window.original=JSON.stringify(db.maps);window.nodeBefore=board.querySelector('[data-node=a]');
      window.rowsBefore=$('wsMaps').firstChild;window.calBefore=$('wsCal').lastChild}""")
    start('w:one')
    p.mouse.move(*center('#wsUpperPanel'),steps=8)
    p.locator('#wsUpperPanel.pickOver').wait_for()
    assert ev("""nodeBefore.isConnected&&rowsBefore.isConnected&&calBefore.isConnected&&
       historyBack.length===0&&live.result('map:x').value===12""")
    p.keyboard.press('Escape')
    p.mouse.up();p.keyboard.up('p')
    assert ev("!drag&&!pickHeld&&!modal.open&&!$('wsPickGhost')")
    start('w:one');drop('#wsMaps')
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
    p.click('#wsMaps [data-id=work]')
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
    p.click('#wsMaps [data-id=map]')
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
    p.keyboard.down('p')
    p.mouse.move(*center('[data-pick=a][data-part=body]'));p.mouse.down()
    drop()
    assert p.input_value('#wsLive .nvAdd input')=='Valmistelussa' and ev("wsSide.view.items.length===1")
    p.press('#wsLive .nvAdd input','Escape')
    p.click('#wsMaps [data-id=work]')
    start('value','b');drop()
    assert ev("wsSide.view.items[1].part==='value'&&by('b').value===59")
    assert p.locator('#wsLive .nvRange input').last.input_value()=='59'
    # Without P the same gesture moves the original card as before.
    box=p.locator('[data-node=b]').bounding_box()
    x,y=box['x']+box['width']/2,box['y']+38
    pos=ev("placeBy('b').x")
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+72,y,steps=6);p.mouse.up()
    assert ev("placeBy('b').x")>pos and ev("wsSide.view.items.length===2")
    # Stored 8.8 panel choices follow their content after the swap.
    ev("""async()=>{await localQueue;localStorage.setItem(wsKey,JSON.stringify({upper:'tree',pane:'live',view:wsPrefs.view}))}""")
    p.reload();ev('keissiReady')
    assert ev("$('wsUpper').value==='live'&&$('wsLower').value==='tree'&&wsSide.view.items.length===2")
    assert not errors,errors
    p.close()
