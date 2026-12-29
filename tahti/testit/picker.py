"""Card picker from the home screen. Only disposable contexts and synthetic logs."""
import os,sys
from playwright.sync_api import sync_playwright

def check(browser,w):
    mobile=w<960
    h={320:568,390:844}.get(w,860)
    theme={320:'rusko',390:'havu',1280:'revontulet'}.get(w,'aamu')
    p=browser.new_page(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile,
        locale='fi-FI',timezone_id='Europe/Helsinki',reduced_motion='reduce')
    p.set_default_timeout(45000 if webkit else 15000)
    p.add_init_script("localStorage.setItem('seuranta-v1-mode','sample');localStorage.setItem('tahti:v1:theme','"+theme+"')")
    p.route('https://api.github.com/**',lambda r:r.abort())
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def button(name):return p.get_by_role('button',name=name,exact=True)
    def click(name):
        if mobile:button(name).tap()
        else:button(name).click()
    def field(name):return p.get_by_label(name,exact=True)
    def saved():return p.evaluate("JSON.parse(localStorage.getItem('seuranta-v1-mode-sample'))")
    def card(data,key):return next(n for n in data['tree']['nodes'] if n['id']==key)
    def draft():return p.locator('.formula-source select').evaluate_all('els=>els.map(e=>e.value)')
    def screen(name):
        assert not errors,errors
        assert p.evaluate("""['html','.card-picker','.card-picker .sheet-body','.pick-rows'].every(s=>{
            const el=document.querySelector(s)
            return !el||el.clientWidth>=el.scrollWidth-1
        })"""),name
        if os.environ.get('TAHTI_SHOTS'):
            p.screenshot(path=os.environ['TAHTI_SHOTS']+'/'+name+str(w)+'.png')
    dialog=p.locator('.card-picker[open]')
    rows=p.locator('.pick-rows')
    first='Poimi Salitreeni · Kesto'
    second='Poimi Salitreeni · Aion'
    third='Poimi Rinta · Sarjat'
    fourth='Poimi Rinta · Tavoite'
    try:
        p.goto(os.environ['TAHTI_URL'])
        click('Tavoitteet')
        click('Avaa Liikunta')
        before=saved()
        screen('opened')
        click('Poimi')
        assert dialog.get_attribute('aria-label')=='Poimi · Liikunta'
        assert button('OK').is_disabled() and button('Poimi Salitreeni · Pisteet').is_disabled()
        click(first)
        assert button(first).get_attribute('aria-pressed')=='true' and button(first).locator('svg.lucide-check').count()==1
        assert button(first).evaluate('e=>getComputedStyle(e).backgroundColor')!=button(second).evaluate('e=>getComputedStyle(e).backgroundColor')
        click(second)
        screen('marked')
        dialog.get_by_role('button',name='Peruuta').click()
        assert not p.locator('.metric-form').count() and saved()==before
        # Both the parent calculation and one of its measurements are called Liikunta.
        p.locator('#goal-sport > .goal-surface .goal-pencil').click()
        click('Jakso ja laskenta A')
        field('Päiviä A').fill('7')
        field('Siirrä taakse A').fill('2')
        p.locator('.formula-source').first.get_by_role('button',name='Summa',exact=True).click()
        weights=p.locator('.calculator .share-row input[type=number]').evaluate_all('els=>els.map(e=>+e.value)')
        prior=draft()
        click('Poimi')
        click(first)
        if mobile:p.touchscreen.tap(5,5)
        else:p.mouse.click(5,5)
        dialog.wait_for(state='detached')
        assert draft()==prior and saved()==before
        button('Poimi').press('Enter')
        button(second).press('Space')
        assert button(second).get_attribute('aria-pressed')=='true'
        p.keyboard.press('Escape')
        dialog.wait_for(state='detached')
        assert draft()==prior and saved()==before
        assert button('Poimi').evaluate('e=>document.activeElement===e')
        click('Poimi')
        assert button('OK').is_disabled()
        click(first)
        click(second)
        field('Tunniste').select_option(label='Liikunta')
        field('Hae lähdettä').fill('rinTA')
        click(third)
        click(fourth)
        click(third)
        assert button(third).get_attribute('aria-pressed')=='false'
        assert dialog.get_by_role('status').inner_text()=='3 valittu'
        field('Hae lähdettä').fill('')
        field('Tunniste').select_option(label='Kaikki')
        assert button(second).get_attribute('aria-pressed')=='true'
        if mobile:p.set_viewport_size({'width':h,'height':w})
        rows.evaluate('e=>e.scrollTop=e.scrollHeight')
        assert rows.evaluate('e=>e.scrollTop>0 && e.clientHeight>70')
        screen('last')
        click('Poimi Voimavarat · p')
        assert dialog.get_by_role('status').inner_text()=='4 valittu'
        click('OK')
        dialog.wait_for(state='detached')
        if mobile:p.set_viewport_size({'width':w,'height':h})
        expected=prior+['time:gym','intent:gym','target:counter-gym0','meter:power']
        assert draft()==expected and saved()==before
        assert button('Yksi arvo').is_disabled()
        click('Poimi')
        assert button(first).is_disabled() and button('OK').is_disabled()
        click('Sulje')
        screen('draft')
        click('Säädä painoja')
        assert p.locator('#card-weights').evaluate('e=>e.getBoundingClientRect().top>=0 && e.getBoundingClientRect().bottom<innerHeight')
        click('Tallenna kortti')
        p.locator('.library-tools').wait_for()
        p.reload()
        click('Tavoitteet')
        after=saved()
        inputs=card(after,'sport')['calc']['inputs']
        assert [i['source'] for i in inputs]==expected
        assert [round(i['weight'],1) for i in inputs]==weights+[0]*4
        assert inputs[0]['period']==7 and inputs[0]['lag']==2 and inputs[0]['method']=='sum'
        assert after['days']==before['days'] and after['scoreRules'][-1]['nodes']==before['tree']['nodes']
        assert all(i['source'] not in expected[-4:] for i in card(after,'gym')['calc']['inputs'])
        click('Avaa Liikunta')
        click('Muokkaa korttia · Salitreeni')
        click('Poimi')
        assert button('Poimi Liikunta · Arvo').is_disabled()
        assert button('Poimi Liikunta · Pisteet').first.is_disabled()
        assert button('Poimi Liikunta · Pisteet').last.is_enabled()
        click('Sulje')
        click('Peruuta')
        click('Uusi kortti')
        assert not button('Poimi').count() and button('Kirjaan itse').get_attribute('aria-pressed')=='true'
        click('Lasketaan')
        assert button('Poimi').is_visible()
        p.locator('.builder-footer').get_by_role('button',name='Peruuta').click()
        assert saved()==after and not errors,errors
        print('Poimi OK',browser.version,w,h,theme,flush=True)
    finally:p.close()

webkit=os.environ.get('TAHTI_PICK_WEBKIT')=='1'
with sync_playwright() as pw:
    browser=pw.webkit.launch() if webkit else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):check(browser,width)
    browser.close()
