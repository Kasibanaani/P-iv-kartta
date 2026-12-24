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
        click('[data-open="views"]')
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
        click('#fit')
        x,y=ev("""()=>{let b=boxes[0],r=board.getBoundingClientRect();return [r.left+tx+z*(b.x+16),r.top+ty+z*(b.y+12)]}""")
        p.mouse.click(x,y)
        assert ev("modal.open&&$('text').value==='Tarkista'")
        p.fill('#text','Uusi nimi')
        click('#close')
        p.locator('#wsCal .wcEvent').filter(has_text='Uusi nimi').first.wait_for()
        click('[data-pane=people]')
        assert p.locator('[data-open=people]').count()==3
        click('[data-pane=templates]')
        click('[data-pane=views]')
        click('[data-open=views]')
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
        click('#add')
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
        click('#wcMax')
        p.set_viewport_size(dict(width=820,height=740))
        p.locator('#wsLeft').wait_for(state='hidden')
        assert ev('!wsLarge&&!wsMain.inert')
        p.set_viewport_size(dict(width=w,height=h))
        p.locator('#wsLeft').wait_for(state='visible')
        fits()
    assert not errors,errors
    p.close()
