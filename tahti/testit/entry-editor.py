"""Create fields in Seurattavat, log real test values, then edit and reload."""
import os,sys
from playwright.sync_api import sync_playwright,expect

def exercise(browser,w):
    mobile=w<960
    h={320:568,390:844,568:320,844:390}.get(w,850)
    ctx=browser.new_context(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile,
        timezone_id='Europe/Helsinki',locale='fi-FI',reduced_motion='reduce')
    ctx.route('https://api.github.com/**',lambda r:r.abort())
    ctx.add_init_script("localStorage.setItem('tahti:v1:theme','"+{320:'havu',390:'variton',844:'rusko',1280:'revontulet'}.get(w,'aamu')+"')")
    p=ctx.new_page()
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def data():return p.evaluate("JSON.parse(localStorage['seuranta-v1-mode-personal'])")
    def node():return next(n for n in data()['tree']['nodes'] if n['label']=='Rintalaite')
    def fields():return node()['rowSpec']['fields']
    def b(name):return p.get_by_role('button',name=name,exact=True).first
    def click(name):
        el=b(name)
        el.tap() if mobile else el.click()
    dialog=p.locator('dialog.entry-dialog[open]')
    def f(name):return dialog.get_by_label(name,exact=True)
    def inspect(name):
        if os.environ.get('TAHTI_SHOTS'):p.screenshot(path=os.environ['TAHTI_SHOTS']+'/'+name+str(w)+'.png')
        over=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll(
            'dialog[open],.entry-options,.entry-body,.row-builder,.row-layout,.detail-scroll,.entry-preview,.row-settings'
        )].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not errors and not over,(errors,over)
    def create(name):
        click('Uusi kortti')
        p.get_by_label('Kortin nimi',exact=True).fill(name)
    try:
        p.goto(os.environ['TAHTI_URL'])
        click('Seurattavat')
        create('Rintalaite')
        click('Rivikirjaus')
        click('Muokkaa kenttää · Arvo')
        f('Tiedon nimi').fill('Toistot')
        f('Yksikkö').fill('toistoa')
        f('Alaraja').fill('1')
        f('Yläraja').fill('50')
        inspect('edit-reps')
        click('Valmis')
        click('Lisää kenttä')
        f('Tiedon nimi').fill('Toistot')
        expect(b('Valmis')).to_be_disabled()
        f('Tiedon nimi').fill('Paino')
        f('Yksikkö').fill('kg')
        f('Yläraja').fill('300')
        f('Askel').fill('2.5')
        dialog.locator('summary').click()
        dialog.get_by_role('combobox',name='Päivän arvo').select_option('mean')
        inspect('edit-kg')
        click('Valmis')
        original=fields()
        assert len(original)==2 and original[1]['step']==2.5 and original[1]['summary']=='mean'
        inspect('edit-row')
        assert b('Lisää kenttä').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        click('Lisää kenttä')
        f('Tiedon nimi').fill('Vara')
        click('Peruuta')
        click('Muokkaa kenttää · Paino')
        f('Tiedon nimi').fill('Luonnos')
        p.keyboard.press('Escape')
        expect(dialog).to_have_count(0)
        assert fields()==original
        click('Tänään')
        click('Uusi kirjaus');click('Kaikki kirjattavat')
        for label,value in [('Toistot','8'),('Paino','60')]:
            click('Rintalaite · '+label+' · Tyhjä')
            p.locator('.row-stepper input').fill(value)
            click('Valmis')
        click('Lisää rivi · Rintalaite')
        click('Sulje')
        before=data()['days']
        saved=next(d['rows'][node()['id']] for d in before.values() if 'rows' in d)
        assert saved[0]['values']=={original[0]['id']:8,original[1]['id']:60}
        p.reload();click('Seurattavat');click('Avaa kortti · Rintalaite')
        click('Muokkaa kenttää · Paino')
        expect(b('Poista kenttä')).to_be_disabled()
        click('Siirrä vasemmalle');click('Valmis')
        assert fields()==original[::-1]
        click('Lisää kenttä')
        f('Tiedon nimi').fill('Tauko')
        f('Aika (h/min)').check()
        f('Yläraja (min)').fill('2 h');f('Yläraja (min)').blur()
        click('Valmis')
        assert fields()[2]['max']==120
        inspect('three')
        positions=p.locator('.row-slot').evaluate_all("els=>els.map(e=>e.getBoundingClientRect().top)")
        assert len(positions)==3 and max(positions)-min(positions)<1,positions
        p.locator('.entry-secondary summary').last.click()
        expect(p.locator('.entry-secondary .metric-preview')).to_be_visible()
        p.locator('.entry-secondary summary').last.click()
        create('Unimäärä')
        click('Numero')
        # The visible preview is itself the edit target, including the number box.
        preview=p.locator('.entry-preview .record-row').bounding_box()
        hit=(preview['x']+preview['width']*.85,preview['y']+preview['height']/2)
        if mobile:p.touchscreen.tap(*hit)
        else:p.mouse.click(*hit)
        f('Aika (h/min)').check()
        f('Enintään (min)').fill('12 h');f('Enintään (min)').blur()
        f('Askel (min)').fill('30 min');f('Askel (min)').blur()
        inspect('number-options')
        click('Valmis')
        inspect('number-row')
        p.reload();click('Seurattavat');click('Avaa kortti · Unimäärä')
        assert data()['days']==before and fields()[:2]==original[::-1]
        sleep=next(o for o in data()['tree']['nodes'] if o['label']=='Unimäärä')
        assert sleep['field']['max']==720 and sleep['stepSize']==30 and sleep['field']['time']
        if w in (390,1280):
            for method in ('Liukusäädin','− / +','Painotettu vaihteluväli','Valinta','Monivalinta','Kyllä / ei','Ajanotto'):
                p.locator('.entry-kind summary').click()
                click(method)
                click('Muokkaa kirjausta · Unimäärä')
                inspect('editor-'+method.split()[0])
                click('Peruuta')
            assert data()['days']==before
        assert not errors,errors
        print('Kentät, kirjaus, muokkaus ja historia',browser.browser_type.name,w,'OK',flush=True)
    except Exception:
        if os.environ.get('TAHTI_SHOTS'):p.screenshot(path=os.environ['TAHTI_SHOTS']+'/failed-fields'+str(w)+'.png')
        print(errors,p.locator('body').inner_text()[-500:],flush=True)
        raise
    finally:ctx.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if os.environ.get('GRID_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    for width in map(int,sys.argv[1:]):exercise(browser,width)
    browser.close()
