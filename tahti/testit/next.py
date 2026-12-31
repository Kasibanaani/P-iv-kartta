from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for w in map(int,sys.argv[1:]):
        page=browser.new_page(viewport={'width':w,'height':844 if w<800 else 840},locale='fi-FI',timezone_id='Europe/Helsinki',has_touch=(w<680),reduced_motion="reduce")
        page.add_init_script("if (!localStorage.getItem('seuranta-v1-mode')) localStorage.setItem('seuranta-v1-mode','sample')")
        page.set_default_timeout(3700)
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
        page.goto(os.environ.get('TAHTI_URL','http://127.0.0.1:3000/'))
        def b(name):return page.get_by_role('button',name=name,exact=True).last
        def c(name):b(name).click()
        def s(name,selector=None):
            page.wait_for_timeout(60)
            fn=os.environ.get('TAHTI_SHOTS','')+'/'+name+str(w)+'.png'
            if os.environ.get('TAHTI_SHOTS'):
                if selector: page.locator(selector).screenshot(path=fn)
                else: page.screenshot(path=fn)
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'),name
            if page.locator('dialog').count():assert page.evaluate('document.querySelector(".sheet-body").scrollWidth <= document.querySelector(".sheet-body").clientWidth+1'),name
        def tab(name):
            if not page.locator('.form-list').count():c('Takaisin' if page.locator('.log-heading').count() else 'Lomakkeet')
            page.locator('.form-list').get_by_role('button',name=name,exact=True).click()
        def fld(name):return page.get_by_label(name,exact=True).last
        def start(el):page.locator(el).first.evaluate("e=>e.scrollIntoView({block:'start'})")
        def stored():return page.evaluate('JSON.parse(localStorage.getItem("seuranta-v1-mode-sample"))')
        try:
            page.locator('.daily-hero').wait_for()
            s('nhome')
            c('Uusi kirjaus')
            tab('Aamu')
            s('nam')
            x=b('Aion · Salitreeni')
            if x.get_attribute('aria-pressed')!='true':x.click()
            assert x.get_attribute('aria-pressed')=='true'
            glow=page.locator('.glow').first
            glow.scroll_into_view_if_needed()
            glow.click(position={'x':90,'y':28})
            val=glow.get_attribute('aria-valuenow')
            assert float(val)>0
            s('nglow')
            tab('Ilta')
            assert b('Aion · Salitreeni').get_attribute('aria-pressed')=='true'
            s('nnight')
            tab('Päivä')
            assert page.locator('.glow').first.get_attribute('aria-valuenow')==val
            c('Sulje')
            assert page.locator('.today-views').get_by_text('Salitreeni',exact=True).is_visible()
            page.locator('.today-views').get_by_text('Salitreeni',exact=True).click()
            c('Käynnistä Salitreeni')
            s('ngym')
            c('Sulje')
            page.reload()
            c('Nyt');c('Pysäytä Salitreeni')
            c('Uusi kirjaus');tab('Ilta')
            assert b('Tehty · Salitreeni').get_attribute('aria-pressed')=='true'
            c('Muokkaa lomaketta · Ilta')
            s('nnightbuild')
            assert fld('Alkaen').first.bounding_box()['width']>89
            c('Peruuta muokkaus')
            assert not page.locator('.log-heading').get_by_role('button',name='Lomakkeet').count()
            c('Takaisin');c('Uusi lomake')
            fld('Lomakkeen nimi').fill('Pikakirjaus')
            c('Vain plusvalikossa')
            fld('Etsi mittaria').fill('Rinta')
            page.locator('.pick-one').filter(has_text='Rinta').first.click()
            c('＋ Aikomukset')
            start('.view-block')
            s('neditor')
            c('Tallenna lomake')
            assert page.locator('.amount-face').filter(has_text='Rinta').count()==1
            c('Sulje')
            c('Seurattavat');c('Kortit')
            s('nlist')
            c('Muokkaa mittaria · Voimavarat')
            c('Keskiarvo')
            assert fld('Muunna pisteiksi').is_checked()
            s('nresources')
            c('Peruuta')
            assert not b('Sulje mittari · Voimavarat').count()
            c('Avaa mittari · Voimavarat')
            c('Sulje mittari · Voimavarat')
            c('Avaa Liikunta');c('Avaa Salitreeni')
            c('Muokkaa korttia · Salitreeni')
            start('.calculator')
            s('ncalc')
            fld('Osuus · Rinta').press('ArrowRight')
            assert round(sum(float(v.input_value()) for v in page.locator('.calculator .share-row input[type=number]').all()),1)==100
            c('Peruuta')
            c('Muokkaa korttia · Rinta')
            s('nedit')
            start('.goal-parameters')
            s('ngoal')
            fld('Tavoite · Rinta').fill('9')
            c('Tallenna kortti')
            c('Avaa Rinta')
            assert 'viimeisen 7 päivän' in page.locator('#goal-counter-gym0 .explain-goal').first.inner_text()
            c('Uusi kortti')
            fld('Kortin nimi').fill('Kahvit')
            c('− / +')
            page.locator('.metric-form').get_by_label('Päivän arvo').select_option('sum')
            page.locator('.metric-form').get_by_role('button',name='Päivä',exact=True).click()
            assert not b('＋ Aseta tavoite').count()
            c('Tallenna kortti')
            c('Kirjaa · Kahvit')
            for _ in range(2):
                c('Kahvit · Arvo · Tyhjä')
                page.locator('.row-stepper input').fill('1')
                c('Valmis');c('Lisää rivi · Kahvit')
            assert page.locator('.row-fold b').first.inner_text()=='2'
            c('Avaa rivit · Kahvit')
            assert page.locator('.row-values').count()==2
            s('ncoffee')
            c('Sulje')
            c('Uusi kortti')
            fld('Kortin nimi').fill('Oma suunta')
            c('Lasketaan')
            c('Keskiarvo')
            fld('Laskentatapa A').select_option(label='Painotettu')
            start('.formula-source');s('nblend')
            page.locator('.metric-form').get_by_role('button',name='Arvo',exact=True).click()
            c('Tallenna kortti')
            c('Tänään')
            page.reload()
            page.locator('.ring-extension').get_by_text('Oma suunta',exact=True).wait_for()
            s('nring')
            c('Tilastot');s('nstats');c('Päiväkirja');s('njournal')
            c('Uusi kirjaus')
            tab('Pikakirjaus')
            c('Sulje')
            result=stored()
            assert len(result['tree']['views'])==5
            assert next(n for n in result['tree']['nodes'] if n['label']=='Rinta')['goal']==9
            assert not errors,errors
            print('n',w,'OK',flush=True)
        except Exception as e:
            print(w,errors,repr(e),flush=True)
            if os.environ.get('TAHTI_SHOTS'):page.screenshot(path=os.environ['TAHTI_SHOTS']+'/nerr'+str(w)+'.png')
            raise
        page.close()
