"""Keissi 9.3 · Search, quick entry and selection. Local synthetic data only."""


def navigation_test(browser, w, h, app):
    p = browser.new_page(viewport=dict(width=w, height=h), has_touch=w <= 820)
    errors = []
    p.set_default_timeout(6000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route('**/*', lambda r: r.fulfill(path=app) if r.request.url.startswith('https://keissi.test/') else r.abort())
    p.goto('https://keissi.test/')
    ev = p.evaluate
    ev('keissiReady')
    tap = p.tap if w <= 820 else p.click
    key = p.keyboard.press
    desktop = w >= 980
    if desktop:
        assert all(p.is_visible('#' + i) for i in ('add', 'undo', 'redo', 'fit'))
        tap('#wsCreate')
        assert p.inner_text('#heading') == 'Uusi näkymä'
        tap('#cancel')
        tap('#wsLocate')
        assert ev("document.activeElement===$('pFilter')")
        key('Escape')
        p.locator('#modal').wait_for(state='hidden')
        # Editing the horizontal practice map must not turn it into a vertical stack.
        before = ev('boxes.map(b=>[b.cx,b.cy])')
        title = ev("board.querySelector('[data-write]').getBoundingClientRect().toJSON()")
        p.mouse.click(title['x'] + title['width']/2, title['y'] + title['height']/2)
        p.fill('#inline', 'Uusi nimi')
        key('Enter')
        assert ev("cur!=='demo'&&by('n0').text==='Uusi nimi'")
        assert ev('boxes.map(b=>[b.cx,b.cy])') == before
        tap('#kMore')
        tap('#more')
        key('Escape')
        p.locator('#wsDetails #text').wait_for()
        assert ev("wsEditor.id==='n0'&&$('kExtras').hidden")
        for grip in ('x', 'l'):
            selector = '[data-sizekey=' + grip + ']'
            p.press(selector, 'Enter' if grip == 'x' else 'End')
            assert p.is_visible('#context #fork') and p.is_visible('#context #note')
            p.press(selector, 'Enter')
            assert p.is_visible('#wsActions #fork') and not p.is_visible('#context')
        tap('#undo')
        assert ev("cur==='demo'")

    tap('#maps')
    tap('#project')
    p.fill('#label', 'Kokeilut')
    key('Enter')
    tap('#start')
    assert not p.is_visible('#blank') and p.is_disabled('#qnext')
    p.fill('#inline', 'Eka')
    tap('#qnext')
    assert ev("document.activeElement===$('inline')&&M().nodes.length===1")
    p.fill('#inline', 'Toinen')
    key('Control+Enter')
    p.fill('#inline', 'Kolmas')
    tap('#qok')
    assert ev("""M().nodes.length===3&&M().edges.length===2&&
        M().edges.every((a,i)=>a.fromNode===M().nodes[i].id&&a.toNode===M().nodes[i+1].id)""")
    assert ev('boxes.every(b=>b.y*z+ty>=0&&(b.y+b.h)*z+ty<=H())')
    tap('#undo')
    assert ev('M().nodes.length===2')
    tap('#redo')
    assert ev('M().nodes.length===3')
    tap('#add')
    p.fill('#inline', 'Luonnos')
    key('/')
    assert p.input_value('#inline') == 'Luonnos/' and not p.is_visible('#pFilter')
    key('Escape')
    assert ev('!inlineState&&M().nodes.length===3')
    ev("""()=>{let m=M();
        m.nodes[0].kind='task';m.nodes[0].todos=[{id:'one',text:'Lähetä kutsu',once:true}];
        let b=mapOf('Toinen kartta','second');
        for(let i=0;i<60;i++)insertBox(b,{...box('Valmistelu '+i,i%4,'v'+i),x:i*400});
        b.nodes[2].text='Lähtö <A> & "B"';db.maps.push(b);
        b.nodes[5].text='Kätketty';
        b.frames=[{id:'frame',ids:['v5'],title:'Muistettavat',x:1960,y:-80,w:340,h:230,collapsed:true}];
        db.views=[{id:'v',name:'Koontinäkymä',items:[nvRef(b,b.placements[0])]}];
        draw(true);choose(m.nodes[0].id);
        window.first=board.querySelector('[data-node]');window.layer=$('linkLayer');
    }""")
    if w <= 820:
        assert ev("$('context').scrollWidth<=$('context').clientWidth+1")
    assert ev("$('connect').innerHTML!==$('shortcut').innerHTML")
    ev("choose(M().nodes[1].id);choose(M().nodes[2].id)")
    assert ev("""layer===$('linkLayer')&&first===board.querySelector('[data-node]')&&
        board.querySelectorAll('[data-ring]').length===1&&board.querySelector('[data-ring]').parentNode.dataset.node===sel""")
    if desktop:
        key('Control+k')
        assert ev("document.activeElement===$('pFilter')")
    else:
        tap('#maps')
    p.fill('#pFilter', 'ei mitään osumaa')
    assert 'Ei osumia' in p.inner_text('#pHits')
    p.fill('#pFilter', 'KUTSU')
    key('Enter')
    assert ev('sel===M().nodes[0].id')
    tap('#maps')
    p.fill('#pFilter', 'VALMISTELU')
    assert p.locator('#pHits button').count() == 48
    key('ArrowDown')
    key('Enter')
    assert ev("cur==='second'&&sel==='v1'&&z>.7&&stack.length===1")
    tap('#back')
    assert ev("M().title==='Kokeilut'")
    tap('#maps')
    p.fill('#pFilter', 'lähtö')
    assert 'Lähtö <A> & "B"' in p.inner_text('#pHits')
    tap('#pHits button')
    assert ev("cur==='second'&&sel==='v2'")
    key('/')
    p.fill('#pFilter', 'kätkettY')
    key('Enter')
    assert ev("""()=>{let f=visualFrames[0];return f.collapsed&&!sel&&
        Math.abs(f.cx*z+tx-W()/2)<1&&f.cy*z+ty>0&&f.cy*z+ty<H()}""")
    tap('#back')
    tap('#maps')
    p.fill('#pFilter', 'koonti')
    tap('#pHits button')
    assert ev("nv?.id==='v'")
    ev('nvExit()')
    if desktop:
        ev("M().nodes[0].child='second';wsInvalidate()")
        p.select_option('#wsPeriod', 'tree')
        tap('#wsMaps .wsBranch')
        assert p.locator('#wsMaps .wsLink').count() == 1
        tap('#wsFind')
        p.fill('#wsSearch', 'Toinen kartta')
        assert p.is_visible('#wsMaps [data-id=second]')
        key('Escape')
        assert p.locator('#wsMaps .wsLink').count() == 1
        tap('#wsFind')
        p.fill('#wsSearch', 'Toinen kartta')
        key('Enter')
        assert ev("cur==='second'&&$('wsSearchBox').hidden")
    # A late-created parent must precede its children. Wide controls must fit side by side.
    ev("""()=>{let m=mapOf('Järjestys','order');m.auto=true;
      for(let id of ['C','A','B','D'])insertBox(m,{...box(id,1,id),widgets:[{id:'s'+id,kind:'range',
        ref:m.id+':'+id,local:{id,name:id,type:'number',value:1},low:0,high:100,step:1}]});
      m.edges=[arrow('A','B'),arrow('B','C'),arrow('A','D')];db.maps.push(m);go(m.id);draw(true)}""")
    assert ev("""()=>{let [c,a,b,d]=boxes;
      return a.y<b.y&&b.y<c.y&&b.y===d.y&&b.x+b.w<d.x}""")
    # A cycle starts with the first unplaced card. Children of a common
    # parent retain insertion order. Without edges use the specified row size.
    assert ev("""()=>{
        let rows=edges=>layoutRows(M().placements,edges,2).map(row=>row.map(n=>n.id).join('')).join('/');
        return rows([])==='CA/BD' && rows([['C','A'],['A','C'],['A','D'],['A','B']])==='C/A/BD'
    }""")
    ev("choose('B');choose('D')")
    assert ev("board.querySelectorAll('[data-ring]').length===1&&cells.length===4")
    tap('#maps')
    p.fill('#pFilter', 'Muistettavat')
    assert 'Kehys' in p.inner_text('#pHits')
    p.fill('#pFilter', 'ei mitään osumaa')
    assert not p.locator('#pHits button').count()
    assert not errors, errors
    p.close()
