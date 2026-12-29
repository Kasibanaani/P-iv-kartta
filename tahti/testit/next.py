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
        def tab(name):page.locator('.view-tabs').get_by_role('button',name=name,exact=True).click()
        def mark(name):page.locator('.punch').filter(has_text=name).first.click()
        def fld(name):return page.get_by_label(name,exact=True).last
        def start(el):page.locator(el).first.evaluate("e=>e.scrollIntoView({block:'start'})")
        def stored():return page.evaluate('JSON.parse(localStorage.getItem("seuranta-v1-mode-sample"))')
        try:
            page.locator('.daily-hero').wait_for()
            s('nhome')
            c('Uusi kirjaus')
            tab('Aamu')
            s('nam')
            x=page.locator('.punch').filter(has_text='Salitreeni').first
            if 'Tehty' in x.inner_text():x.click()
            if 'Aion' not in x.inner_text():x.click()
            assert 'Aion' in x.inner_text()
            glow=page.locator('.glow').first
            glow.scroll_into_view_if_needed()
            glow.click(position={'x':90,'y':28})
            val=glow.get_attribute('aria-valuenow')
            assert float(val)>0
            s('nglow')
            tab('Ilta')
            assert 'Aion' in page.locator('.punch').filter(has_text='Salitreeni').inner_text()
            s('nnight')
            tab('Päivä')
            assert page.locator('.glow').first.get_attribute('aria-valuenow')==val
            c('Valmis')
            assert page.locator('.today-views').get_by_text('Salitreeni',exact=True).is_visible()
            page.locator('.today-views').get_by_text('Salitreeni',exact=True).click()
            c('Käynnistä Salitreeni')
            s('ngym')
            c('Valmis')
            page.reload()
            page.locator('.live-timer').get_by_text('Pysäytä').click()
            c('Uusi kirjaus');tab('Ilta');mark('Salitreeni')
            assert 'Tehty' in page.locator('.punch').filter(has_text='Salitreeni').inner_text()
            c('Muokkaa näkymää · Ilta')
            s('nnightbuild')
            assert fld('Alkaen').first.bounding_box()['width']>89
            c('Peruuta muokkaus')
            c('Uusi kirjausnäkymä')
            fld('Näkymän nimi').fill('Pikakirjaus')
            c('Vain plusvalikossa')
            fld('Etsi mittaria').fill('Rinta')
            page.locator('.pick-one').filter(has_text='Rinta').first.click()
            c('＋ Aikomukset')
            start('.view-block')
            s('neditor')
            c('Tallenna näkymä')
            assert page.locator('.amount-face').filter(has_text='Rinta').count()==1
            c('Valmis')
            c('Tavoitteet')
            s('nlist')
            c('Muokkaa mittaria · Voimavarat')
            c('Painotus')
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
            c('Aseta tavoite') if b('Aseta tavoite').count() else c('＋ Aseta tavoite')
            c('Tallenna kortti')
            c('Kirjaa · Kahvit')
            c('Lisää Kahvit');c('Lisää Kahvit')
            assert page.locator('.steps b').first.inner_text()=='2'
            s('ncoffee')
            c('Valmis')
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
            c('Valmis')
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
