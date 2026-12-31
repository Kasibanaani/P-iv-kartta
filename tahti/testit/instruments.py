"""Only synthetic local readings. Exercise the same editor in a sheet and the desktop table."""
import os,sys
from playwright.sync_api import sync_playwright

def run(browser,w):
    p=browser.new_page(viewport={'width':w,'height':568 if w==320 else 850},locale='fi-FI',timezone_id='Europe/Helsinki',has_touch=w<960,is_mobile=w<960,reduced_motion='reduce')
    p.route('https://api.github.com/**',lambda route:route.abort())
    p.set_default_timeout(12000 if browser.browser_type.name=='webkit' else 6000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    shots=os.environ.get('TAHTI_SHOTS')
    def b(name):return p.get_by_role('button',name=name,exact=True).last
    def c(name):b(name).click()
    def f(name):return p.get_by_label(name,exact=True).last
    def nodes():return p.evaluate("JSON.parse(localStorage.getItem('seuranta-v1-mode-personal')).tree.nodes")
    def check(name):
        if shots:p.screenshot(path=shots+'/'+name+str(w)+'.png')
        over=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll('dialog[open],.sheet-body,.detail-scroll,.scorer,.formula-editor,.scale-fields,.fx-top')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not over,(name,over)
        assert not errors,errors
    try:
        p.goto(os.environ['TAHTI_URL'])
        c('Tavoitteet');c('Uusi kortti')
        f('Kortin nimi').fill('Unimäärä')
        c('Numero');f('Yksikkö').fill('h')
        assert not b('＋ Aseta tavoite').count()
        c('Tallenna kortti')
        c('Kirjaa · Unimäärä')
        f('Lukema · Unimäärä').fill('7');f('Lukema · Unimäärä').blur()
        c('Sulje')
        c('Luo mittari tästä')
        f('Kortin nimi').fill('Unipisteet')
        plot=p.locator('.scale-plot')
        plot.evaluate("el=>el.scrollIntoView({block:'center'})")
        assert '70 p' in p.locator('.scale-axes').first.inner_text()
        c('Ihanteellinen väli')
        assert plot.locator('button').count()==4
        plot.evaluate("el=>el.scrollIntoView({block:'center'})")
        check('fx-scale')
        knot=plot.locator('button').nth(1)
        rect=knot.bounding_box()
        x,y=rect['x']+rect['width']/2,rect['y']+rect['height']/2
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(x-12,y+32,steps=6);p.mouse.up()
        assert 70<int(f('Pisteet').input_value())<90
        c('Kumoa')
        c('Suora')
        f('Muokattava piste').select_option('1')
        f('Arvo (h)').fill('8');f('Arvo (h)').blur()
        assert '87,5 p' in p.locator('.scale-axes').first.inner_text()
        c('Lisää piste');c('Poista piste')
        c('Tallenna kortti')
        c('Muokkaa korttia · Unimäärä')
        f('Lisälukema kortilla').select_option(label='Unipisteet')
        c('Tallenna kortti')
        assert nodes()[0]['secondary']==nodes()[1]['id'] and not nodes()[0].get('goal')
        c('Muokkaa korttia · Unimäärä')
        p.locator('.metric-form').get_by_role('button',name='Luo mittari tästä',exact=True).click()
        assert f('Kortin nimi').input_value()=='Unimäärä · pisteet'
        c('Peruuta')
        assert len(nodes())==2
        c('Uusi kortti');f('Kortin nimi').fill('Unen kehitys');c('Lasketaan')
        c('Oma kaava')
        field=f('Laskukaava')
        field.fill('=KESKIARVO.JAKSO([Unimäärä]; 7) + [Väärä]')
        assert b('Käytä kaavaa').is_disabled()
        assert p.locator('.formula-field pre span').count()==1
        c('Jätä luonnokseksi');p.locator('.calculator .pick-mode').click()
        assert 'Väärä' in field.input_value()
        field.fill('=KESKIARVO.JAKSO([Unimäärä]; 7) + [Unipi')
        field.press('Tab')
        assert field.input_value().endswith('[Unipisteet]')
        assert '94,5' in p.locator('.fx-status').inner_text(),p.locator('.fx-status').inner_text()
        field.evaluate("el=>el.scrollIntoView({block:'center'})")
        check('fx-sheet')
        c('Käytä kaavaa');c('Tallenna kortti')
        p.reload();c('Tavoitteet')
        assert nodes()[2]['calc']['inputs'][0]['period']==7
        if w>=960:
            c('Muokkaa taulukkona')
            c('Avaa kortti · Unen kehitys')
            p.keyboard.press('f')
            field.fill('=MAX(; [Unipisteet])')
            field.evaluate("el=>el.setSelectionRange(5,5)")
            assert b('Poimi Unipisteet · Pisteet').is_visible()
            assert not b('Poimi Unipisteet · Arvo').count()
            c('Poimi Unimäärä · h')
            assert field.input_value()=='=MAX([Unimäärä]; [Unipisteet])',field.input_value()
            c('Paikanna Unimäärä')
            p.wait_for_function("()=>document.activeElement?.getAttribute('aria-label')==='Poimi Unimäärä · h'")
            check('fx-desktop')
            c('Käytä kaavaa')
            assert b('Suurin').get_attribute('aria-pressed')=='true'
            c('Kaavatila')
            field.wait_for()
            p.wait_for_function("()=>document.activeElement?.tagName==='TEXTAREA'&&document.activeElement.selectionStart===1")
            assert field.input_value()=='=MAX([Unimäärä]; [Unipisteet])'
            field.press('Control+Enter')
            c('Tallenna muutokset')
            p.locator('.library-tools').wait_for()
            assert nodes()[2]['calc']['shortcut']=='MAX'
            c('Muokkaa taulukkona');c('Avaa kortti · Unipisteet')
            plot.evaluate("el=>el.scrollIntoView({block:'center'})")
            check('fx-desk-curve')
        # Simulate loading an older combined card. Splitting it is an explicit action.
        original=p.evaluate("""()=>{
            const k='seuranta-v1-mode-personal',s=JSON.parse(localStorage.getItem(k))
            const input=s.tree.nodes[0]
            Object.assign(input,{goal:8,method:'today',period:1})
            delete input.secondary
            s.tree.home=[input.id]
            localStorage.setItem(k,JSON.stringify(s))
            return s.days
        }""")
        p.reload();c('Tavoitteet')
        assert len(nodes())==3 and nodes()[0]['goal']==8
        if w<960:
            c('Muokkaa korttia · Unimäärä')
            c('Erota pisteytys ja tallenna')
        else:
            c('Muokkaa taulukkona');c('Avaa kortti · Unimäärä')
            c('Erota pisteytys')
            c('Tallenna muutokset')
        p.locator('.library-tools').wait_for()
        data=p.evaluate("JSON.parse(localStorage.getItem('seuranta-v1-mode-personal'))")
        first,score,formula,legacy=data['tree']['nodes']
        assert data['days']==original and 'goal' not in first
        assert first['secondary']==legacy['id'] and data['tree']['home']==[legacy['id']]
        assert legacy['goal']==8 and legacy['calc']['inputs'][0]['source']==first['id']
        assert score['calc']['scale']['points'][-1]['x']==8
        assert not errors,errors
        print(browser.browser_type.name,w,'Havainto, kaksi mittaria, pistekäyrä ja kaava OK',flush=True)
    except Exception:
        if shots:p.screenshot(path=shots+'/fx-error'+str(w)+'.png')
        print(errors,p.locator('.sheet-body,.detail-scroll').last.inner_text()[:900] if p.locator('.sheet-body,.detail-scroll').count() else nodes(),flush=True)
        raise
    finally:
        p.close()
with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=os.environ.get('TAHTI_WEBKIT')) if os.environ.get('TAHTI_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):run(browser,width)
    browser.close()
