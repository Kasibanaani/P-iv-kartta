"""Nyt totals, order and layout, using only synthetic times in an isolated browser."""
import os,sys
from playwright.sync_api import sync_playwright,expect

def rollover(browser):
    p=browser.new_page(viewport={'width':390,'height':844},locale='fi-FI',timezone_id='Europe/Helsinki')
    p.route('https://api.github.com/**',lambda route:route.abort())
    try:
        p.clock.install(time='2026-12-29T23:59:30+02:00')
        p.clock.pause_at('2026-12-29T23:59:58+02:00')
        p.goto(os.environ['TAHTI_URL'])
        p.locator('.daily-hero').wait_for()
        p.evaluate("""()=>{
          const key='seuranta-v1-mode-personal',s=JSON.parse(localStorage.getItem(key)),start=new Date('2026-12-29T14:00').getTime()
          s.tree.nodes=[{id:'m0',label:'Sali',kind:'button',timer:true,independent:true}]
          s.days={'2026-12-29':{spans:{m0:[{start,end:start+90*60000}]}}}
          localStorage.setItem(key,JSON.stringify(s))
        }""")
        p.reload()
        p.get_by_role('button',name='Nyt',exact=True).click()
        total=expect(p.locator('.now-total'))
        total.to_have_text('1 h 30 min')
        p.clock.fast_forward(3000)
        total.to_have_text('0 min')
        period=p.locator('.now-period button')
        period.nth(1).click()
        total.to_have_text('1 h 30 min')
        period.nth(1).click()
        total.to_have_text('13 min/pv')
        period.nth(2).click()
        total.to_have_text('3 min/pv')
        period.first.click()
        total.to_have_text('0 min')
        for event in ["window.dispatchEvent(new Event('pageshow'))","document.dispatchEvent(new Event('visibilitychange'))","document.querySelector('.now-period button').click()"]:
            p.clock.set_system_time('2026-12-29T23:59:58+02:00')
            p.evaluate("window.dispatchEvent(new Event('focus'))")
            total.to_have_text('1 h 30 min')
            p.clock.set_system_time('2026-12-30T00:00:01+02:00')
            p.evaluate(event)
            total.to_have_text('0 min')
        print(browser.browser_type.name,'Nyt, keskiyö ja paluu sovellukseen OK',flush=True)
    finally:
        p.close()

def reorder(p):
    p.emulate_media(reduced_motion='no-preference')
    # Inspect the actual moving rows in the first frame and reverse before they settle.
    result=p.evaluate("""async()=>{
      const buttons=document.querySelectorAll('.now-period button')
      const first=()=>document.querySelector('.now-item')
      const frame=()=>new Promise(requestAnimationFrame)
      const original=first()
      buttons[1].click()
      await frame()
      const moving=first().getAnimations().length>0
      const label=first().querySelector('strong').innerText
      buttons[0].click()
      await frame()
      const back=first()===original
      await Promise.all([...document.querySelectorAll('.now-item')].flatMap(e=>e.getAnimations().map(a=>a.finished)))
      return {moving,label,back,settled:getComputedStyle(first()).transform==='none'}
    }""")
    assert result==dict(moving=True,label='Kävely',back=True,settled=True),result
    p.emulate_media(reduced_motion='reduce')

def exercise(browser,w):
    h={320:568,390:844,568:320,844:390}.get(w,860)
    p=browser.new_page(viewport={'width':w,'height':h},locale='fi-FI',timezone_id='Europe/Helsinki',has_touch=w<960,is_mobile=w<960,reduced_motion='reduce')
    p.route('https://api.github.com/**',lambda route:route.abort())
    p.set_default_timeout(30000 if browser.browser_type.name=='webkit' else 9000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def b(name):return p.get_by_role('button',name=name,exact=True).last
    def c(name):
        if w<960:b(name).tap()
        else:b(name).click()
    def snapshot():return p.evaluate("localStorage.getItem('seuranta-v1-mode-personal')")
    def first(label,total):
        assert rows.first.locator('strong').inner_text()==label
        assert rows.first.locator('.now-total').inner_text()==total
        assert not p.locator('.now-history').count()
        assert rows.count()==17 and rows.last.locator('.now-total').inner_text()==('0 min/pv' if total.endswith('/pv') else '0 min')
    try:
        p.goto(os.environ['TAHTI_URL'])
        p.wait_for_function("()=>localStorage.getItem('seuranta-v1-mode-personal')")
        theme={320:'havu',390:'aamu',568:'rusko',844:'revontulet',1280:'rusko',1440:'revontulet'}.get(w,'aamu')
        p.evaluate("""theme=>{
          const key='seuranta-v1-mode-personal',s=JSON.parse(localStorage.getItem(key)),now=new Date()
          const labels=['Sali - treeni','Kävely','Jooga',...Array.from({length:14},(_,i)=>'Pitkä nimi ja liikuntalajin lisätietoja '+i)]
          s.tree.nodes=labels.map((label,i)=>({id:'m'+i,kind:'button',label,timer:true,independent:true}))
          s.tree.nodes[0].timerForm='exercises'
          s.tree.views=[{id:'exercises',label:'Liikkeet',icon:'Lista',blocks:[{type:'set',ids:['m1']}]}]
          s.days={}
          for(const [id,d,v] of [['m0',0,90],['m1',0,15],['m1',-6,100],['m2',-7,140],['m2',-29,60],['m0',-30,500]]){
            const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()+d)
            const item=s.days[date.toLocaleDateString('sv-SE')]??={spans:{}}
            const start=date.getTime()
            item.spans[id]=[{start,end:start+v*60000,manual:true}]
          }
          localStorage.setItem('tahti:v1:theme',theme)
          localStorage.setItem(key,JSON.stringify(s))
        }""",theme)
        p.reload();p.locator('.daily-hero').wait_for()
        nav=p.locator('.shell>nav')
        plus=nav.locator('.add').bounding_box()['y']
        c('Nyt')
        rows=p.locator('.now-item')
        period=nav.get_by_role('group',name='Ajankäytön jakso')
        assert period.locator('[aria-pressed=true]').inner_text()=='Tänään'
        first('Sali - treeni','1 h 30 min')
        before=snapshot()
        height=rows.first.bounding_box()['height']
        assert 44<=height<=62 and abs(plus-nav.locator('.add').bounding_box()['y'])<1
        assert rows.first.locator('strong').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert p.evaluate("""()=>[...document.querySelectorAll('.now-item button,.now-period button')].every(e=>
          e.offsetHeight>=44&&e.offsetWidth>=44)&&document.documentElement.scrollWidth<=innerWidth""")
        c('7 päivää');first('Kävely','1 h 55 min')
        assert not rows.evaluate_all("els=>els.some(e=>e.getAnimations().length)")
        c('7 päivää');first('Kävely','16 min/pv')
        assert rows.nth(1).locator('.now-total').inner_text()=='13 min/pv'
        b('30 päivää').press('Enter');first('Jooga','7 min/pv')
        assert 'ka.' in period.locator('[aria-pressed=true]').inner_text()
        assert period.locator('button').evaluate_all('els=>els.every(e=>e.scrollWidth<=e.clientWidth+1)')
        b('30 päivää').press('Enter');first('Jooga','3 h 20 min')
        assert 'Σ' in period.locator('[aria-pressed=true]').inner_text()
        assert snapshot()==before
        c('Tänään');assert not period.count()
        c('Nyt');first('Jooga','3 h 20 min')
        period.get_by_role('button',name='Tänään',exact=True).click()
        first('Sali - treeni','1 h 30 min')
        reorder(p)
        first('Sali - treeni','1 h 30 min')
        c('Uusi kirjaus')
        assert p.locator('.add-menu').evaluate('e=>e.getBoundingClientRect().bottom')<=nav.bounding_box()['y']
        c('Sulje')
        rows.first.locator('.now-details').click()
        history=p.locator('.now-history button')
        assert history.count()==2
        history.first.click();c('1 h');c('OK')
        assert '1 h' in history.first.inner_text()
        c('Sulje');first('Sali - treeni','1 h')
        c('Käynnistä Sali - treeni')
        assert rows.first.locator('.now-form').bounding_box()['width']>=44
        c('Avaa lomake · Liikkeet')
        assert p.locator('.log-heading h3').inner_text()=='Liikkeet'
        c('Takaisin');c('Pysäytä Sali - treeni')
        c('Peru suoritus · Sali - treeni');c('Vahvista peruminen · Sali - treeni')
        first('Sali - treeni','1 h')
        p.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
        p.wait_for_function("""()=>[...document.querySelectorAll('.now-item')].at(-1).getBoundingClientRect().bottom
            <=document.querySelector('.shell>nav').getBoundingClientRect().top""")
        p.reload();c('Nyt');first('Sali - treeni','1 h')
        assert not errors,errors
        print(browser.browser_type.name,w,h,theme,'Nyt 1/7/30, järjestys, korjaus ja lomake OK. Rivi',height,flush=True)
    except Exception:
        if os.environ.get('TAHTI_SHOTS'):p.screenshot(path=os.environ['TAHTI_SHOTS']+'/period-error'+str(w)+'.png')
        print('Errors',errors,flush=True)
        raise
    finally:
        p.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=os.environ.get('WEBKIT')) if os.environ.get('TAHTI_NOW_WEBKIT') or os.environ.get('WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    rollover(browser)
    for width in map(int,sys.argv[1:]):exercise(browser,width)
    browser.close()
