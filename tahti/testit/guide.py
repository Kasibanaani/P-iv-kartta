"""Start with an empty browser, create real data through Opas, and reuse it outside Opas."""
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
        original=stored()
        mark('g-home')
        assert not tree()['nodes']
        c('Opas');mark('guide')
        c('Haluan luoda tavoitteita')
        c('Seurattavat taulukkona');c('Palaa oppaaseen')
        c('Luo seurattava asia')
        c('Salitreeni');mark('g-name')
        c('Jatka');mark('g-type')
        c('Kyllä / ei');c('Jatka');c('Valinnainen');mark('g-time')
        c('Sulje opas');p.reload();c('Opas')
        assert b('Valinnainen').get_attribute('aria-pressed')=='true'
        assert stored()==original
        c('Jatka');c('Aion');c('Jatka');c('Aseta tavoite');c('Jatka');mark('g-goal')
        c('Jatka');mark('g-check');c('Tallenna kortti')
        b('Luo seurattava asia').wait_for()
        first=tree()['nodes'][0]
        assert first['label']=='Salitreeni' and first['timer'] and first['plan'] and 'goal' not in first
        points=tree()['nodes'][1]
        assert points['goal']==3 and points['period']==7 and points['calc']['inputs'][0]['source']==first['id']
        mark('g-saved')
        c('Luo seurattava asia')
        p.get_by_label('Kortin nimi',exact=True).last.fill('Vireys')
        p.keyboard.press('Enter');c('Liukusäädin');c('Jatka');mark('g-values')
        c('Jatka');c('Jatka');c('Jatka');c('Ei vielä');c('Jatka');c('Tallenna kortti')
        b('Luo seurattava asia').wait_for()
        assert len(tree()['nodes'])==3
        second=tree()['nodes'][2]
        assert second['label']=='Vireys' and second['kind']=='slider'
        c('Aiheet');c('Haluan laskea mittarin');c('Luo laskettava mittari')
        c('Liikunta');c('Jatka');c('Keskiarvo')
        p.get_by_label('Muunna pisteiksi',exact=True).check()
        c('Jatka');c('Poimi');mark('g-pick')
        c('Poimi Salitreeni · pisteet · Pisteet');c('Poimi Vireys · Arvo');c('OK')
        c('Jatka');mark('g-combine')
        p.locator('.share-row input[type=number]').first.fill('65')
        c('Jatka');c('Jatka');c('Tallenna mittari')
        b('Luo laskettava mittari').wait_for()
        calc=tree()['nodes'][3]
        assert [i['weight'] for i in calc['calc']['inputs']]==[65,35]
        c('Aiheet');c('Haluan muokata etusivua');c('Valitse etusivun tiedot')
        c('Salitreeni');c('Jatka');c('Arvo · Liikunta');c('Pisteet · Salitreeni · pisteet');mark('g-rings')
        c('Jatka');mark('g-preview');c('Tallenna etusivu')
        c('Katso etusivua');c('Opas')
        c('Aiheet');c('Haluan tehdä lomakkeen');c('Luo lomake')
        c('Salipäivä');c('Jatka');c('Salitreeni');c('Vireys');c('Jatka');c('Ylös Vireys');mark('g-order')
        c('Jatka');c('Ilta');c('Arkisin');mark('g-rules')
        c('Jatka');c('Salitreeni');c('Jatka');mark('g-form');c('Tallenna lomake')
        c('Täytä lomake')
        b('Muokkaa lomaketta · Salipäivä').wait_for()
        c('Takaisin');c('Sulje opas')
        p.reload();b('Opas').wait_for()
        t=tree()
        form=next(v for v in t['views'] if v['label']=='Salipäivä')
        assert form['blocks'][0]['ids']==[second['id'],first['id']] and len(form['rules'])==2
        assert t['nodes'][0]['timerForm']==form['id']
        assert t['home']==[first['id']] and len(t['tracking'])==2
        assert t['nodes'][3]==calc
        mark('g-result')
        c('Opas');c('Aiheet');c('Kirjaukset ja aika');c('Nyt · aloita ajanotto')
        c('Käynnistä Salitreeni');c('Uusi kirjaus');c('Nyt: Salitreeni')
        b('Muokkaa lomaketta · Salipäivä').wait_for();c('Takaisin')
        c('Pysäytä Salitreeni');c('Palaa oppaaseen');c('Aiheet')
        c('Haluan luoda tavoitteita');c('Luo seurattava asia');c('Kävely');c('Aiheet')
        c('Jatka · Kävely');c('Hylkää luonnos');c('Jatka');c('Hylkää luonnos');c('Hylkää luonnos')
        b('Luo seurattava asia').wait_for()
        assert tree()==t
        c('Aiheet');c('Tilastot ja kehitys');c('Tutki yhden kortin historiaa');c('Salitreeni')
        p.locator('.history-card').last.wait_for();p.keyboard.press('Escape')
        c('Aiheet');c('Ulkoasu ja asetukset');mark('g-theme')
        assert p.locator('.guide .theme-options input').count()==5
        p.keyboard.press('Escape');p.locator('.guide').wait_for(state='detached')
        if w==390:
            # Exercise the other entry point, advanced tools, real edits, and separate modes.
            c('Asetukset');c('Opas')
            for i in [1,2,3,4,0]:
                p.locator('.guide .theme-options span').nth(i).tap()
                assert p.locator('.guide .theme-options input').nth(i).is_checked()
                assert p.locator('.guide .scene-options input').count()==(5 if i==4 else 0)
            c('Muokkaa viikkohaastetta')
            p.locator('.challenge-settings .switch').tap();c('Tallenna haaste')
            assert stored()['prefs']['story']
            c('Aiheet');c('Kirjaukset ja aika');c('Valitse Aion-kortit')
            c('Vireys');c('Tallenna')
            assert tree()['nodes'][2]['plan'] and tree()['nodes'][0]['plan']
            c('Valitse ajastettavat asiat');c('Salitreeni')
            c('Pakollinen');c('Tallenna')
            assert tree()['nodes'][0]['durationRequired'] and tree()['nodes'][0]['timerForm']==form['id']
            c('Aiheet');c('Haluan tehdä lomakkeen');c('Salipäivä')
            p.locator('dialog .builder input[placeholder="Esim. Vapaa-aamu"]').fill('Salikerta')
            c('Tallenna lomake')
            assert next(v for v in tree()['views'] if v['id']==form['id'])['label']=='Salikerta'
            c('Aiheet');c('Haluan luoda tavoitteita');c('Vireys')
            p.locator('.guide .edit-name input').fill('Katkennut muokkaus')
            c('Sulje opas');c('Seurattavat');c('Kortit');c('Muokkaa korttia · Vireys')
            assert p.locator('.metric-form').get_by_role('button',name='Salikerta',exact=True).get_attribute('aria-pressed')=='true'
            p.locator('.metric-form .edit-name input').fill('Vireys nyt');c('Tallenna kortti')
            c('Tänään');c('Opas')
            assert p.locator('.guide-body h2').inner_text()=='Kortti on muuttunut'
            c('Hylkää luonnos');c('Hylkää luonnos')
            assert tree()['nodes'][2]['label']=='Vireys nyt'
            c('Luo seurattava asia');c('Lukeminen');c('Aiheet')
            c('Omat tiedot');c('Vaihda seurantatilaa');c('Kokeile esimerkkidataa')
            c('Opas')
            assert not b('Jatka · Lukeminen').count()
            c('Haluan luoda tavoitteita')
            p.locator('.guide-search input').fill('Sali')
            assert p.locator('.guide-body').get_by_role('button',name='Rinta',exact=True).count()
            c('Aiheet');c('Haluan laskea mittarin')
            p.locator('.guide-search input').fill('Sali')
            assert p.locator('.guide-body').get_by_role('button',name='Salitreeni',exact=True).count()
            c('Aiheet');c('Omat tiedot');c('Vaihda seurantatilaa');c('Siirry omaan seurantaan')
            c('Opas');c('Aiheet');c('Jatka · Lukeminen')
            assert p.locator('.guide .edit-name input').input_value()=='Lukeminen'
            other=p.context.new_page()
            other.route('https://api.github.com/**',lambda route:route.abort())
            other.goto(os.environ['TAHTI_URL'])
            other.get_by_role('button',name='Opas',exact=True).click()
            other.locator('.guide .edit-name input').fill('Uudempi nimi')
            p.bring_to_front()
            p.locator('.guide .edit-name input').fill('Vanhempi välilehti')
            p.locator('.guide > small[role=alert]').wait_for()
            other.close()
            c('Sulje opas');c('Opas')
            assert p.locator('.guide .edit-name input').input_value()=='Uudempi nimi'
            assert len(tree()['nodes'])==4
        assert not errors,errors
        print('Opas',browser.browser_type.name,w,'x',h,'OK',flush=True)
    except Exception:
        if shots:p.screenshot(path=shots+'/g-error'+str(w)+'.png')
        print('Errors',errors,p.locator('dialog[open]').last.inner_text(timeout=900)[:700] if p.locator('dialog[open]').count() else 'No dialog',flush=True)
        raise
    finally:
        context.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if os.environ.get('TAHTI_GUIDE_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):exercise(browser,width)
    browser.close()
