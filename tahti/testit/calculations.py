"""Interactive table calculations in a clean browser context, using only the app's sample."""
import os,re,sys
from playwright.sync_api import sync_playwright

def run(browser,w):
    mobile=w<960
    p=browser.new_page(viewport={'width':w,'height':568 if w==320 else 850},locale='fi-FI',
        timezone_id='Europe/Helsinki',has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
    p.add_init_script("localStorage.setItem('seuranta-v1-mode','sample')")
    p.route('https://api.github.com/**',lambda route:route.abort())
    p.set_default_timeout(12000 if browser.browser_type.name=='webkit' else 6000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    shots=os.environ.get('TAHTI_SHOTS')
    def b(name,parent=p):return parent.get_by_role('button',name=name,exact=True).last
    def f(name,parent=p):return parent.get_by_label(name,exact=True).last
    def open_gym():
        b('Seurattavat').click()
        b('Avaa kortti · Salitreeni').click()
        p.locator('.source-board').wait_for()
    def check(name):
        over=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll(
            '.detail-scroll,.stage-title,.stage-body,.source-list,.source-line,.fx-keys,.formula-editor,.source-board')
            ].filter(e=>e.clientWidth>1&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not over,(name,over)
        assert not errors,errors
        if shots:p.screenshot(path=shots+'/calc-'+name+str(w)+'.png')
    def pick(stage):
        stage.locator('.fx-top .pick-mode').click()
        p.locator('.pick-table').wait_for()
    def unpick(stage):
        if mobile:p.get_by_role('button',name=re.compile('Korttiin')).last.click()
        else:stage.locator('.fx-top .pick-mode').click()
        stage.wait_for()
    nodes="JSON.parse(localStorage['seuranta-v1-mode-sample']).tree.nodes"
    gym=nodes+".find(n=>n.label==='Salitreeni').calc"
    try:
        p.goto(os.environ['TAHTI_URL'])
        open_gym()
        final=p.locator('.calc-stage[data-part=final]')
        assert b('Keskiarvo',final).get_attribute('aria-pressed')=='true'
        assert not b('Painotus',final).count()
        points=f('Muunna pisteiksi',final)
        assert points.is_checked()
        b('Lukitse paino A',final).click()
        points.uncheck()
        assert not points.is_checked()
        weight=f('Paino B',final)
        weight.press('ArrowRight')
        assert f('Paino A',final).get_attribute('aria-valuenow')=='20'
        equal=final.locator('.weight-head button')
        equal.click()
        assert f('Paino A',final).get_attribute('aria-valuenow')=='20'
        b('Vapauta paino A',final).click()
        check('weights')
        b('Lisää välilasku').click()
        stages=p.locator('.calc-stage')
        assert stages.count()==3
        first,second=stages.nth(0),stages.nth(1)
        f('Välilaskun nimi 1').fill('Osuus')
        f('Välilaskun nimi 2').fill('Kertymä')
        assert first.locator('.weight-drag').count()==6
        pick(second)
        assert not b('Poimi Kertymä · Arvo').count()
        b('Poimi Osuus · Pisteet').click()
        assert b('Poimi Osuus · Pisteet').get_attribute('aria-pressed')=='true'
        unpick(second)
        assert f('Tieto A',second).input_value().startswith('localp:')
        b('Lähteen asetukset A',second).click()
        b('Kopioi lähde',second).click()
        f('Jakso B',second).fill('7')
        f('Jakso B',second).blur()
        assert f('Jakso A',second).input_value()=='1'
        b('Sulje Osuus').click()
        assert not first.locator('.source-list').is_visible()
        assert 'Osuus' in first.inner_text()
        pick(final)
        b('Poimi Kertymä · Arvo').click()
        unpick(final)
        assert f('Tieto B',final).input_value().startswith('local:')
        assert second.locator('.source-label').count()==2
        check('parts')
        b('Oma kaava',final).click()
        field=f('Laskukaava',final)
        field.fill('=([Osuus] + [Kertymä]) * 2')
        assert field.get_attribute('aria-invalid')=='false'
        assert final.locator('.preview-result').is_visible() and final.locator('.source-list').is_visible()
        assert p.locator('[data-panel=place]').is_visible()
        assert final.locator('.fx-keys').is_visible()
        assert final.locator('.formula-field').evaluate("e=>getComputedStyle(e).position==='sticky'")
        check('formula')
        field.press('Control+Enter')
        assert not final.locator('.fx-keys').is_visible()
        field.click()
        assert final.locator('.fx-keys').is_visible()
        p.wait_for_function('()=>{const m='+gym+';return m.parts?.length===2&&m.shortcut==="formula"&&m.formula.includes("*")}')
        stored=p.evaluate(gym)
        field.fill('=([Osuus] + ')
        assert field.get_attribute('aria-invalid')=='true'
        field.press('Escape')
        p.reload()
        open_gym()
        assert p.evaluate(gym)==stored
        assert field.input_value()=='=([Osuus] + '
        field.click()
        b('Hylkää luonnos').click()
        assert '[Kertymä]' in field.input_value()
        b('Poista välilasku',first).click()
        b('Vahvista poisto',first).click()
        assert stages.count()==3
        b('Kopioi omaksi kortiksi',second).click()
        p.wait_for_function('()=>'+nodes+'.some(n=>n.label==="Kertymä"&&n.calc?.parts?.length===1)')
        assert p.evaluate(gym)==stored
        check('copy')
        print(browser.browser_type.name,w,'Välilaskut, poiminta, painot, kaavaluonnos ja kopiointi OK',flush=True)
    except Exception:
        if shots:p.screenshot(path=shots+'/calc-error'+str(w)+'.png')
        print(errors,p.locator('body').inner_text()[-950:],flush=True)
        raise
    finally:
        p.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if os.environ.get('CALC_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:] or ['320','390','1280','1440']):run(browser,width)
    browser.close()
