"""Exercise scoring handles through Opas, the card editor and desktop table, without private data."""
import os,sys
from playwright.sync_api import sync_playwright

def exercise(browser,w):
    h={320:568,390:844,568:320,844:390}.get(w,860)
    context=browser.new_context(viewport={'width':w,'height':h},locale='fi-FI',timezone_id='Europe/Helsinki',has_touch=w<960,is_mobile=w<960,reduced_motion='reduce')
    p=context.new_page()
    p.route('https://api.github.com/**',lambda route:route.abort())
    p.set_default_timeout(25000 if browser.browser_type.name=='webkit' else 6500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    shots=os.environ.get('TAHTI_SHOTS')
    def b(name):return p.get_by_role('button',name=name,exact=True).last
    def c(name):
        if w<960:b(name).tap()
        else:b(name).click()
    def stored():return p.evaluate("JSON.parse(localStorage.getItem('seuranta-v1-mode-personal'))")
    def tree():return stored()['tree']
    def mark(name):
        if shots:p.screenshot(path=shots+'/'+name+str(w)+'.png')
        boxes=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll('dialog[open],.guide-body,.guide-bar,.guide-link,.guide-review,.guide-ring,.guide-source')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not boxes,(name,boxes)
        assert not errors,errors
    try:
        p.goto(os.environ['TAHTI_URL'])
        p.wait_for_function("()=>localStorage.getItem('seuranta-v1-mode-personal')")
        c('Opas');c('Haluan luoda tavoitteita');c('Luo seurattava asia');c('Salitreeni')
        c('Jatka');c('Kyllä / ei');c('Jatka');c('Valinnainen');c('Jatka');c('Jatka')
        c('Aseta tavoite');c('Jatka')
        p.locator('.guide summary').filter(has_text='Pistekäyrä').click()
        plot=p.locator('.guide .score-plot')
        def center(el):
            el.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
            p.wait_for_timeout(80)
            return el.bounding_box()
        def positions(plot):
            return plot.locator('.curve-knot').evaluate_all("bs=>bs.map(b=>[parseFloat(b.style.left),parseFloat(b.style.bottom)])")
        touch=context.new_cdp_session(p) if w==390 and browser.browser_type.name=='chromium' else None
        def drag(plot,i,dx,dy,cancel=False):
            box=center(plot)
            pt=plot.locator('.curve-knot').nth(i).bounding_box()
            x,y=pt['x']+pt['width']/2,pt['y']+pt['height']/2
            tx=x+dx*box['width']/100
            ty=y-dy*box['height']/100
            if touch:
                def send(kind,points):touch.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
                send('touchStart',[{'x':x,'y':y}])
                assert abs(plot.locator('.curve-knot').nth(i).bounding_box()['x']-pt['x'])<1
                for j in range(1,7):
                    send('touchMove',[{'x':x+(tx-x)*j/6,'y':y+(ty-y)*j/6}])
                send('touchCancel' if cancel else 'touchEnd',[])
                # Let Chromium finish its touch sequence before Playwright starts a new one.
                p.wait_for_timeout(350)
            else:
                p.mouse.move(x,y);p.mouse.down()
                assert abs(plot.locator('.curve-knot').nth(i).bounding_box()['x']-pt['x'])<1
                p.mouse.move(tx,ty,steps=6)
                p.mouse.up()
        box=center(plot)
        assert positions(plot)==[[25,25],[50,50],[75,75]]
        assert plot.locator('.curve-knot').evaluate_all('bs=>bs.every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)')
        undo=b('Kumoa käyrä · Salitreeni')
        assert undo.is_disabled()
        if touch:
            drag(plot,1,7,-12,True)
            assert positions(plot)==[[25,25],[50,50],[75,75]] and undo.is_disabled()
        drag(plot,1,7,-12)
        pos=positions(plot)
        assert 56<=pos[1][0]<=58 and 37<=pos[1][1]<=39,pos
        mark('curve-drag')
        c('Kumoa käyrä · Salitreeni')
        assert positions(plot)==[[25,25],[50,50],[75,75]] and undo.is_disabled()
        first=plot.locator('.curve-knot').first
        first.press('ArrowRight');first.press('Shift+ArrowUp')
        assert positions(plot)[0]==[26,30]
        c('Kumoa käyrä · Salitreeni');c('Kumoa käyrä · Salitreeni')
        box=center(plot)
        pt=first.bounding_box()
        if w<960:p.touchscreen.tap(pt['x']+22,pt['y']+22)
        else:first.click()
        assert first.get_attribute('aria-pressed')=='true'
        assert positions(plot)[0]==[25,25]
        assert abs(plot.bounding_box()['y']-box['y'])<1
        x=box['x']+box['width']*.36
        y=box['y']+box['height']*.94
        if w<960:p.touchscreen.tap(x,y)
        else:p.mouse.click(x,y)
        pos=positions(plot)
        assert 35<=pos[0][0]<=37 and 5<=pos[0][1]<=7,pos
        drag(plot,1,9,-18);drag(plot,2,5,10)
        pos=positions(plot)
        assert pos[1][0]>=58 and pos[2][1]>=84,pos
        mark('curve-guide')
        preset=p.get_by_label('Käyrän muoto · Salitreeni',exact=True).last
        preset.select_option(label='Vasta täysi')
        assert plot.locator('svg path').nth(1).get_attribute('d')=='M0 100 H100 V0'
        c('Kumoa käyrä · Salitreeni')
        assert positions(plot)==pos
        assert b('Jatka').evaluate("""button=>{
            const box=button.getBoundingClientRect()
            return button.closest('dialog').scrollTop===0&&button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))
        }""")
        c('Jatka');c('Tallenna kortti');c('Sulje opas')
        node=tree()['nodes'][1]
        assert node['curveX']==[x for x,y in pos]
        assert [node['curve'][x] for x,y in pos]==[y for x,y in pos]
        assert len(node['curve'])==101 and node['curve']==sorted(node['curve'])
        p.reload();c('Seurattavat');c('Kortit');c('Muokkaa korttia · Salitreeni · pisteet')
        plot=p.locator('.metric-form .score-plot')
        center(plot)
        assert positions(plot)==pos
        mark('curve-card')
        drag(plot,0,-12,8)
        updated=positions(plot)
        assert updated[0][0]<pos[0][0] and updated[0][1]>pos[0][1]
        c('Tallenna kortti')
        assert tree()['nodes'][1]['curveX']==[x for x,y in updated]
        if w>=960:
            c('Muokkaa taulukkona')
            p.locator('.grid-curve').first.click()
            plot=p.locator('.detail-scroll .score-plot')
            center(plot)
            assert positions(plot)==updated
            plot.locator('.curve-knot').last.press('ArrowLeft')
            mark('curve-grid')
            c('Kortit')
            assert tree()['nodes'][1]['curveX'][2]==updated[2][0]-1
        assert not errors,errors
        print(browser.browser_type.name,w,h,'Pistekäyrä OK',box['width'],box['height'],pos,flush=True)
    except Exception:
        if shots:p.screenshot(path=shots+'/curve-error'+str(w)+'.png')
        print('Errors',errors,flush=True)
        raise
    finally:
        context.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if os.environ.get('TAHTI_CURVE_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):exercise(browser,width)
    browser.close()
