"""Exercise weighted ranges through Opas, daily logging and calculations, without private data."""
import os,sys
from playwright.sync_api import sync_playwright

def exercise(browser,w):
    h={320:568,390:844,568:320,844:390}.get(w,860)
    context=browser.new_context(viewport={'width':w,'height':h},locale='fi-FI',timezone_id='Europe/Helsinki',has_touch=w<960,is_mobile=w<960,reduced_motion='reduce')
    p=context.new_page()
    p.route('https://api.github.com/**',lambda route:route.abort())
    p.set_default_timeout(25000 if browser.browser_type.name=='webkit' else 15000)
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
        boxes=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll('dialog[open],.guide-body,.guide-bar,.guide-link,.guide-review,.spread,.spread-legend')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not boxes,(name,boxes)
        assert not errors,errors
    try:
        p.goto(os.environ['TAHTI_URL'])
        p.wait_for_function("()=>localStorage.getItem('seuranta-v1-mode-personal')")
        c('Opas');c('Haluan luoda tavoitteita');c('Luo seurattava asia')
        p.get_by_label('Kortin nimi',exact=True).last.fill('Mieliala')
        c('Jatka');c('Painotettu vaihteluväli');c('Jatka')
        c('Jatka');c('Jatka');c('Jatka');c('Ei vielä');c('Jatka')
        c('Tallenna kortti');c('Sulje opas')
        node=tree()['nodes'][0]
        assert node['control']=='spread' and not node.get('repeat')
        field=node['field']['key']
        def entries():
            return [d['samples'][field][0] for _,d in sorted(stored()['days'].items()) if field in d.get('samples',{})]
        c('Uusi kirjaus');c('Kaikki kirjattavat');c('Edellinen kirjauspäivä')
        plot=p.locator('.spread-plot').last
        def center(el):
            el.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
            p.wait_for_timeout(80)
            return el.bounding_box()
        def positions(plot):
            return plot.locator('.spread-dot').evaluate_all("bs=>bs.map(b=>[parseFloat(b.style.left),parseFloat(b.style.bottom)])")
        touch=context.new_cdp_session(p) if w==390 and browser.browser_type.name=='chromium' else None
        def drag(plot,i,dx,dy,cancel=False):
            box=center(plot)
            pt=plot.locator('.spread-dot').nth(i).bounding_box()
            x,y=pt['x']+pt['width']/2,pt['y']+pt['height']/2
            tx=x+dx*box['width']/100
            ty=y-dy*box['height']/100
            if touch:
                def send(kind,points):touch.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
                send('touchStart',[{'x':x,'y':y}])
                assert abs(plot.locator('.spread-dot').nth(i).bounding_box()['x']-pt['x'])<1
                for j in range(1,7):
                    send('touchMove',[{'x':x+(tx-x)*j/6,'y':y+(ty-y)*j/6}])
                send('touchCancel' if cancel else 'touchEnd',[])
                # Let Chromium finish its touch sequence before Playwright starts a new one.
                p.wait_for_timeout(350)
            else:
                p.mouse.move(x,y);p.mouse.down()
                assert abs(plot.locator('.spread-dot').nth(i).bounding_box()['x']-pt['x'])<1
                p.mouse.move(tx,ty,steps=6)
                p.mouse.up()
        box=center(plot)
        assert positions(plot)==[[20,20],[50,60],[80,20]]
        assert not entries()
        if touch:
            drag(plot,1,7,-12,True)
            assert not entries()
        drag(plot,0,10,0)
        drag(plot,2,10,0)
        drag(plot,1,20,20)
        pos=positions(plot)
        assert pos==[[30,10],[70,80],[90,10]],pos
        assert entries()[0]['value']==6.8 and len(entries())==1
        mark('spread')
        c('Vaihda kirjauspäivää');c('Tänään')
        assert positions(plot)==pos and len(entries())==1
        c('Kirjaa 6,8 · Mieliala')
        assert len(entries())==2
        plot.locator('.spread-dot').nth(1).press('ArrowRight')
        plot.locator('.spread-dot').nth(1).press('Shift+ArrowUp')
        assert positions(plot)[1]==[80,85]
        assert len(entries())==2 and entries()[0]['value']==6.8
        # Select a handle by name and tap the plot, including a zero-width range.
        low=p.locator('.spread-legend button').first
        if w<960:low.tap()
        else:low.click()
        rect=center(plot)
        x,y=rect['x']+.95*rect['width'],rect['y']+.55*rect['height']
        if w<960:p.touchscreen.tap(x,y)
        else:p.mouse.click(x,y)
        assert [x for x,_ in positions(plot)]==[90,90,90],positions(plot)
        low.press('ArrowLeft')
        assert [x for x,_ in positions(plot)]==[80,90,90]
        c('Tyhjennä · Mieliala')
        assert len(entries())==1
        c('Kirjaa 6,8 · Mieliala')
        c('Takaisin');p.reload()
        c('Uusi kirjaus');c('Kaikki kirjattavat')
        assert positions(plot)==pos
        c('Takaisin');c('Seurattavat');c('Kortit');c('Uusi kortti')
        p.get_by_label('Kortin nimi').fill('Lasku')
        c('Lasketaan');c('Poimi')
        for label in ('Painotettu keskiarvo','Alin arvo','Välipisteen arvo','Ylin arvo','Vaihteluvälin leveys','Alimman paino','Välipisteen paino','Ylimmän paino'):
            c('Poimi Mieliala · '+label)
        mark('spread-pick')
        c('OK');c('Tallenna kortti')
        inputs=next(n for n in tree()['nodes'] if n['label']=='Lasku')['calc']['inputs']
        assert len(inputs)==len(set(i['source'] for i in inputs))==8
        if w>=960:
            c('Muokkaa taulukkona');c('Kirjaus')
            assert b('Painotettu vaihteluväli · Mieliala').get_attribute('aria-pressed')=='true'
            assert p.locator('.kind-strip').first.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
            mark('spread-grid')
        assert not errors,errors
        print(browser.browser_type.name,w,h,'Painotettu vaihteluväli OK',pos,flush=True)
    except Exception:
        if shots:p.screenshot(path=shots+'/spread-error'+str(w)+'.png')
        print('Errors',errors,flush=True)
        raise
    finally:
        context.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if os.environ.get('TAHTI_SPREAD_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):exercise(browser,width)
    browser.close()
