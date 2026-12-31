"""Seurattavat via the main tab. Isolated sample only, including the second tab."""
import os,sys
from playwright.sync_api import sync_playwright,expect

def run(browser,w):
    mobile=w<960
    h={320:568,390:844,844:390,568:320}.get(w,850)
    ctx=browser.new_context(viewport={'width':w,'height':h},locale='fi-FI',timezone_id='Europe/Helsinki',
        has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
    ctx.route('https://api.github.com/**',lambda r:r.abort())
    ctx.add_init_script("localStorage.setItem('seuranta-v1-mode','sample');localStorage.setItem('tahti:v1:theme','"+{320:'havu',390:'rusko',1280:'revontulet'}.get(w,'aamu')+"')")
    errors=[]
    p=ctx.new_page()
    p.set_default_timeout(12000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    url=os.environ['TAHTI_URL']
    tree="JSON.parse(localStorage['seuranta-v1-mode-sample']).tree"
    def b(name,page=p):return page.get_by_role('button',name=name,exact=True).first
    def click(name,page=p):
        el=b(name,page)
        el.tap() if mobile else el.click()
    def state():return p.evaluate(tree)
    def frame():p.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
    def snap(name):
        if os.environ.get('TAHTI_SHOTS'):p.screenshot(path=os.environ['TAHTI_SHOTS']+'/'+name+str(w)+'.png')
    window=p.locator('.table-window')
    detail=p.locator('.detail-scroll')
    def scroll(el=window):return el.evaluate('e=>[e.scrollLeft,e.scrollTop]')
    def layout():
        frame()
        assert p.evaluate("""() => [document.documentElement,...document.querySelectorAll(
            '.table-page,.grid-split,.grid-aside,.detail-scroll,nav,.grid-toolbar,.grid-top,.grid-details'
          )].every(e=>!e.clientWidth||e.scrollWidth<=e.clientWidth+1)&&Math.abs(scrollY)<1"""),w
        if mobile:
            assert p.evaluate("""() => {
                const editor=document.querySelector('.goal-workspace')
                const card=editor.dataset.side==='detail'
                const pane=editor.querySelector(card?'.grid-aside':'.grid-table')
                const field=pane.querySelector(card?'.detail-scroll':'.table-window')
                const bounds=pane.getBoundingClientRect(),style=getComputedStyle(pane)
                const dock=document.querySelector('.table-page>nav').getBoundingClientRect()
                return !editor.querySelector('.grid-top') && bounds.x===0 &&
                    Math.abs(bounds.right-innerWidth)<1 && Math.abs(bounds.bottom-innerHeight)<1 &&
                    style.borderRadius==='0px' && style.boxShadow==='none' &&
                    field.getBoundingClientRect().bottom<=dock.top+1
            }"""),w
        else:
            expect(p.locator('.grid-top')).to_be_visible()
        assert not errors,errors
    try:
        p.goto(url)
        click('Seurattavat')
        expect(window.locator('tbody tr').nth(30)).to_be_visible()
        original=p.evaluate("JSON.parse(localStorage['seuranta-v1-mode-sample']).days")
        if mobile:p.get_by_label('Taulukon sarakkeet').select_option('input')
        else:click('Kirjaus')
        layout();snap('log-grid')
        if mobile:
            click('Seurattavien lisätoiminnot')
            expect(b('Kumoa')).to_be_disabled()
            p.keyboard.press('Escape')
            expect(p.locator('.workspace-menu')).not_to_be_visible()
        # Vary both axes, including diagonal motion. The header and card name stay pinned.
        test=window.evaluate("""e=>{
          const name=e.querySelector('tbody td:nth-child(2)'),head=e.querySelector('th:nth-child(3)')
          const before=[name.getBoundingClientRect().left,head.getBoundingClientRect().top]
          const dx=e.scrollWidth-e.clientWidth,dy=e.scrollHeight-e.clientHeight
          for(const [x,y] of [[dx,0],[dx,dy],[0,dy],[dx/2,dy/2],[0,0]]){
            e.scrollTo(x,y)
            if(Math.abs(e.scrollLeft-x)>1||Math.abs(e.scrollTop-y)>1||
              Math.abs(name.getBoundingClientRect().left-before[0])>1||
              Math.abs(head.getBoundingClientRect().top-before[1])>1)throw Error('Vieritys '+x+','+y)
          }
          return [dx,dy]
        }""")
        assert test[1]>0 and (test[0]>0 or w==844),test
        if not mobile:
            window.hover()
            p.mouse.wheel(97,210)
            # WebKit may deliver the two axes of the same wheel gesture in separate frames.
            p.wait_for_function("""() => {
                const grid=document.querySelector('.table-window')
                return grid.scrollTop>0 && grid.scrollLeft>0
            }""")
        # Select a visible, lower calculated row without changing the horizontal scroll.
        key=window.evaluate("""e=>{
          const rows=[...e.querySelectorAll('tr[data-calculated=true]')]
          const tr=rows[Math.floor(rows.length/2)]
          e.scrollTo(117,tr.offsetTop-46)
          return tr.dataset.id
        }""")
        sel=window.locator('tr[data-id="'+key+'"] .row-symbol')
        frame();origin=scroll()
        # A locator action automatically scrolls sticky cells to the left edge.
        # Tap where the button is already painted, like a user does.
        box=sel.bounding_box()
        xy=(box['x']+box['width']/2,box['y']+box['height']/2)
        if mobile:p.touchscreen.tap(*xy)
        else:p.mouse.click(*xy)
        expect(detail).to_be_visible()
        layout()
        pick=p.locator('.pick-mode').first
        pick.click()
        expect(p.locator('.pick-table')).to_be_visible()
        layout()
        window.evaluate('e=>e.scrollTo(30,257)')
        frame();source=scroll()
        if mobile:click('Korttiin →')
        else:p.keyboard.press('Escape')
        expect(detail).to_be_visible()
        pick.click()
        frame()
        assert scroll()==source,('Paluu poimintaan',source,scroll())
        if mobile:click('Korttiin →');click('Lista')
        else:p.keyboard.press('Escape')
        frame()
        assert scroll()==origin,('Paluu listaan',origin,scroll())
        # Batch tag entry, filtering and removal.
        window.evaluate('e=>e.scrollTo(0,0)')
        for label in ('Rinta','Selkä'):p.get_by_label('Valitse · '+label,exact=True).check()
        click('Tunnisteet')
        tag=p.get_by_label('Luo tunniste')
        tag.fill('Yhteinen');tag.press('Enter')
        click('Valmis');click('Poista valinnat')
        p.locator('.grid-filter').get_by_text('Yhteinen',exact=True).click()
        assert window.locator('tbody tr').count()==2
        p.get_by_label('Valitse näkyvät rivit').check()
        click('Tunnisteet')
        p.locator('dialog .chips button').filter(has_text='Yhteinen').click()
        click('Valmis')
        assert not any('Yhteinen' in n.get('tags',[]) for n in state()['nodes'])
        if b('Poista valinnat').count():click('Poista valinnat')
        # A new empty calculation must not overwrite live data. It survives a reload in this tab.
        snapshot=state()
        click('Uusi lasku')
        p.get_by_label('Kortin nimi',exact=True).fill('Keskeneräinen')
        assert state()==snapshot
        click('Tänään');p.reload();click('Seurattavat')
        expect(p.get_by_label('Kortin nimi',exact=True)).to_have_value('Keskeneräinen')
        p.locator('.pick-mode').first.click()
        click('Poimi Rinta · Sarjat')
        if mobile:click('Korttiin →')
        else:p.keyboard.press('Escape')
        frame()
        assert any(n['label']=='Keskeneräinen' and n.get('calc') for n in state()['nodes'])
        click('Tilastot');p.reload();click('Seurattavat')
        click('Avaa kortti · Keskeneräinen')
        snap('restored')
        if mobile:
            name=p.get_by_label('Kortin nimi',exact=True)
            name.fill('Kokeilu')
            for action,value in [('Kumoa','Keskeneräinen'),('Tee uudelleen','Kokeilu'),('Kumoa','Keskeneräinen')]:
                click('Seurattavien lisätoiminnot')
                click(action)
                expect(name).to_have_value(value)
            detail.evaluate('e=>e.scrollTo(0,e.scrollHeight)')
            layout()
            assert detail.evaluate('e=>Math.abs(e.scrollHeight-e.scrollTop-e.clientHeight)<2')
        another=ctx.new_page()
        another.goto(url)
        click('Seurattavat',another)
        click('Avaa kortti · Keskeneräinen',another)
        p.get_by_label('Kortin nimi',exact=True).fill('Uusin nimi')
        another.get_by_label('Kortin nimi',exact=True).fill('Ristiriita')
        expect(another.get_by_text('Toinen välilehti muuttui.',exact=False).first).to_be_visible()
        assert any(n['label']=='Uusin nimi' for n in state()['nodes'])
        assert not any(n['label']=='Ristiriita' for n in state()['nodes'])
        assert p.evaluate("JSON.parse(localStorage['seuranta-v1-mode-sample']).days")==original
        layout()
        print('Seurattavat',browser.browser_type.name,w,h,'vieritys',test,'paluu',origin,source,'OK',flush=True)
    except Exception:
        snap('workspace-fail')
        print('errors',errors,flush=True)
        raise
    finally:ctx.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if os.environ.get('GRID_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):run(browser,width)
    browser.close()
