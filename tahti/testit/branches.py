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
        def tap(name):
            page.locator('dialog').last.get_by_role('button',name=name,exact=True).click()
        def studio():
            c('Asetukset')
            c('Muokkaustila')
            page.wait_for_selector('.studio')
            c('Aiempi ryhmämuokkain')
        def checkPlay():
            assert not page.locator('.studio,.node-tools,.creator-actions,.order-list,.add-node,.node-editor,.score-plot,.node-curve,.archive,.blend-plot,.ring-tabs,.symbol-picker,.meter-editor').count()
            assert not page.get_by_text('Järjestys',exact=True).count()
        def field(name):return page.get_by_label(name,exact=True).first
        def around(sel):
            page.locator(sel).first.evaluate("e=>e.scrollIntoView({block:'start'})")
        def fill(name,value):
            a=field(name);a.fill(value);a.blur()
        try:
            page.locator('.daily-hero').wait_for()
            s('bhome')
            studio()
            s('bstart')
            c('Lomakkeet')
            assert page.locator('.selections').get_by_role('button',name='Aamu',exact=True).is_visible()
            c('Päivä')
            c('Päivän tavoitteet')
            c('Tallenna valinnat')
            c('Avaa Liikunta')
            c('Avaa Salitreeni')
            around('[data-id="gym"]')
            s('bsali')
            fill('Paino · Rinta','20')
            c('Lukitse Rinta')
            fill('Paino · Selkä','30')
            assert float(field('Paino · Rinta').input_value())==20
            assert round(sum(float(v.input_value()) for v in page.locator('[data-id="gym"] > .goal-surface .share-row input[type=number]').all()),1)==100
            fill('Tavoite · Rinta','8')
            fill('Jakso · Rinta','7')
            around('[data-id="counter-gym0"]')
            plot=field('Pistekäyrä · Rinta')
            plot.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
            knots=plot.locator('.curve-knot')
            assert knots.count()==3
            box=knots.nth(1).bounding_box()
            page.mouse.move(box['x']+22,box['y']+22)
            page.mouse.down()
            # Crossing the diagonal changes the scoring rule even on a square plot.
            page.mouse.move(box['x']+34,box['y']+43,steps=6)
            page.mouse.up()
            assert field('Käyrän muoto · Rinta').input_value()==''
            s('bcurve')
            c('Sulje Salitreeni')
            assert not page.locator('[data-id="counter-gym0"]').count()
            c('Avaa Salitreeni')
            c('Rengas · Salitreeni')
            c('Keskiarvo · Salitreeni')
            fill('Keskiarvon nimi · Salitreeni','Salivire')
            around('.inline-tracker')
            s('bavg')
            page.locator('.inline-tracker .primary').click()
            c('Keskiarvo · Salitreeni')
            assert field('Keskiarvon nimi · Salitreeni').input_value()=='Salivire'
            page.locator('.inline-tracker .primary').click()
            c('Kaava · Salitreeni')
            page.locator('.meter-editor input[type=text]').first.fill('Arjen tasapaino')
            assert field('Arvo A').input_value()=='score:gym'
            c('Rengas')
            around('.inline-draft')
            s('bformula')
            c('Tallenna kaavakortti')
            c('Lisää kortti · Salitreeni')
            assert not page.locator('dialog').count()
            page.locator('.inline-section .kinds button').nth(2).click()
            fill('Nimi','Vatsat')
            fill('Yksikkö','sarjaa')
            page.locator('.inline-section .node-editor .primary').click()
            field('Tavoite · Vatsat').wait_for()
            c('Symboli · Vatsat')
            assert page.locator('.symbol-grid button').count()>210
            fill('Etsi symbolia','Omena')
            c('Symboli · Omena')
            c('Asetukset · Vatsat')
            assert not page.locator('dialog').count()
            fill('Nimi','Vatsalihakset')
            c('Tallenna tavoite')
            field('Tavoite · Vatsalihakset').wait_for()
            assert field('Paino · Rinta').input_value()=='20'
            assert field('Paino · Rinta').is_disabled()
            c('Renkaat')
            around('.ring-manager')
            s('brings')
            c('2 rinnakkain')
            assert page.locator('.ring-sample .ring-strip').count()==3
            c('3 rinnakkain')
            c('Rivinvaihto · Yöuni')
            assert page.locator('.ring-sample .ring-strip').count()==3
            c('Rivinvaihto · Yöuni')
            c('Aiemmaksi · Salivire')
            c('Salivire')
            fill('Etsi symbolia','kuu')
            c('Symboli · Kuu')
            advertised=page.locator('.ring-sample .ring-strip button').all_inner_texts()
            c('Valmis')
            page.wait_for_timeout(2400)
            s('bfinal')
            assert page.locator('.daily-hero .metrics').count()==2
            assert advertised==page.locator('.daily-hero .metrics button').all_inner_texts()
            assert page.locator('.ring-extension button').first.locator('.lucide-moon').count()
            page.reload()
            page.wait_for_selector('.ring-extension')
            page.locator('.ring-extension button').first.click()
            page.locator('dialog').get_by_text('Salivire',exact=True).first.wait_for()
            c('Sulje')
            c('Seurattavat');c('Kortit')
            c('Avaa Liikunta')
            c('Avaa Salitreeni')
            c('Avaa Rinta')
            s('bdetails')
            checkPlay()
            assert page.locator('.library-open .history-card').count()==3
            c('Sulje Salitreeni')
            assert page.locator('.library-open .history-card').count()==1
            studio()
            c('Avaa Liikunta')
            c('Avaa Salitreeni')
            fill('Tavoite · Rinta','13')
            c('Peruuta');tap('Hylkää muutokset')
            checkPlay()
            assert page.evaluate('JSON.parse(localStorage.getItem("seuranta-v1-mode-sample")).tree.nodes.find(n=>n.label==="Rinta").goal')==8
            assert not errors,errors
            print(w,'OK',flush=True)
        except Exception as e:
            print(w,errors,repr(e),flush=True)
            if os.environ.get('TAHTI_SHOTS'):page.screenshot(path=os.environ['TAHTI_SHOTS']+'/berr'+str(w)+'.png')
            raise
        page.close()
