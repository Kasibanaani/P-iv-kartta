"""Exercise the actual dock and recording flow, with synthetic personal data and no Holvi."""
import os,sys
from playwright.sync_api import sync_playwright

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
    def stored():return p.evaluate("JSON.parse(localStorage.getItem('seuranta-v1-mode-personal'))")
    def day():return stored()['days'].get(today,{})
    def check_dock(bar,top):
        x,right,bottom,height,tl,tr,bl,br=bar.evaluate("""e=>{
          const r=e.getBoundingClientRect(),s=getComputedStyle(e)
          return [r.left,innerWidth-r.right,innerHeight-r.bottom,r.height,
            ...[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomLeftRadius,s.borderBottomRightRadius].map(parseFloat)]
        }""")
        assert abs(bottom-gap)<1,(bottom,gap)
        assert tl==tr==top and bl==br and tl+bl<=height,(tl,tr,bl,br,height)
        if w<=480:
            assert abs(x-9)<1 and abs(right-9)<1 and bl>top,(x,right,bl,top)
        else:
            assert bl==top
    def screen(name):
        p.wait_for_timeout(40)
        boxes=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll('dialog[open],.log-scroll,.record-bar,.record-row,.now-item,.clock-edit,.duration-sheet .sheet-body')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        if os.environ.get('TAHTI_SHOTS') and w<960:p.screenshot(path=os.environ['TAHTI_SHOTS']+'/'+name+str(w)+'.png')
        assert not boxes,(name,boxes)
        assert not errors,errors
    def hold(name):
        btn=b(name)
        btn.scroll_into_view_if_needed()
        box=btn.bounding_box()
        p.mouse.move(box['x']+10,box['y']+12);p.mouse.down()
        try:p.locator('.duration-sheet[open]').wait_for()
        finally:p.mouse.up()
    try:
        p.goto(os.environ['TAHTI_URL'])
        p.wait_for_function("()=>localStorage.getItem('seuranta-v1-mode-personal')")
        today,yesterday=p.evaluate("""()=>{
          const key='seuranta-v1-mode-personal',d=JSON.parse(localStorage.getItem(key))
          const at=new Date(),date=n=>new Date(at.getFullYear(),at.getMonth(),at.getDate()+n).toLocaleDateString('sv-SE')
          const nodes=[
            {id:'training',kind:'button',label:'Sali',timer:true,plan:true,timerForm:'weights'},
            {id:'set',kind:'amount',label:'Kyykyt',amount:3,field:{key:'set',label:'Kyykyt',unit:'kpl',max:100}},
            {id:'mood',kind:'slider',label:'Olo',plan:true,field:{key:'feel',label:'Olo',unit:'',max:10}},
            {id:'run',kind:'button',label:'Juoksu',timer:true,durationRequired:true,plan:true},
            {id:'ride',kind:'slider',label:'Pyöräily',plan:true,timer:true,durationRequired:true,field:{key:'rpe',label:'Pyöräily',unit:'',max:10}}
          ].map(n=>({...n,independent:true}))
          const views=[
            {id:'later',label:'Ilta',icon:'Lista',blocks:[{type:'set',ids:['mood','set']}]},
            {id:'weights',label:'Voima',icon:'Lista',manual:true,blocks:[{type:'set',ids:['set','mood']}],
              rules:[{kind:'week',days:[0,1,2,3,4,5,6]},{kind:'time',from:'00:00',to:'23:59'}]}]
          d.tree={...d.tree,nodes,views,day:['training','mood']}
          localStorage.setItem(key,JSON.stringify(d))
          return [date(0),date(-1)]
        }""")
        p.reload()
        p.locator('.daily-hero').wait_for()
        nav=p.locator('.shell>nav')
        assert nav.locator(':scope > button').first.inner_text()=='Nyt' and 'Päiväkirja' not in nav.inner_text()
        gap=nav.evaluate('e=>innerHeight-e.getBoundingClientRect().bottom')
        assert 0<gap<=12
        check_dock(nav,22)
        if w==390:
            c('Seurattavat');c('Kortit');c('Muokkaa korttia · Sali')
            c('Pakollinen')
            p.get_by_label('Nyt-lomake').select_option('later')
            c('Tallenna kortti')
            assert stored()['tree']['nodes'][0]['durationRequired']
            c('Muokkaa korttia · Sali')
            c('Valinnainen')
            p.get_by_label('Nyt-lomake').select_option('weights')
            c('Tallenna kortti');c('Tänään')
        c('Uusi kirjaus');screen('menu')
        assert p.locator('.quick-menu button').count()==3
        assert 0<=nav.bounding_box()['y']-p.locator('.add-menu').evaluate('e=>e.getBoundingClientRect().bottom')<15
        c('Kaikki kirjattavat');screen('all')
        check_dock(p.locator('.record-bar'),18)
        assert p.locator('.record-row').count()==5
        assert 'Tänään ' in b('Vaihda kirjauspäivää').inner_text() and '.' in b('Vaihda kirjauspäivää').inner_text()
        assert not b('Tehty · Juoksu').count() and not b('Ei · Juoksu').count()
        c('Lisävalinnat · Juoksu')
        c('Ei · Juoksu')
        assert 'run' not in day().get('intents',{})
        c('Ei · Juoksu')
        c('Aion · Sali');c('Aion · Olo');c('Takaisin')
        assert day()['actions']=={'training':'plan','mood':'plan'}
        c('Uusi kirjaus');c('Suunnitellut tänään')
        assert p.locator('.record-row').count()==2
        p.locator('.glow').first.press('End')
        assert day()['actions']['mood']=='done' and day()['intents']['mood']
        c('Edellinen kirjauspäivä')
        assert not p.locator('.record-row').count()
        c('Vaihda kirjauspäivää');c('Tänään')
        assert p.locator('.record-row').count()==2
        c('Takaisin');c('Nyt');screen('now')
        check_dock(nav,22)
        c('Käynnistä Sali');c('Tänään');p.reload()
        c('Uusi kirjaus');screen('live');c('Nyt: Sali')
        assert p.locator('.log-heading h3').inner_text()=='Voima'
        c('Lisää Kyykyt')
        assert day()['extra']['set']==1
        c('Takaisin')
        c('Nyt');c('Pysäytä Sali')
        assert day()['actions']['training']=='done' and len(day()['spans']['training'])==1
        c('Peru suoritus · Sali')
        screen('undo')
        p.locator('.now-hint').click()
        c('Peru suoritus · Sali');c('Vahvista peruminen · Sali')
        assert day()['actions']['training']=='plan' and not day().get('spans') and day()['extra']['set']==1
        hold('Käynnistä Sali')
        screen('clock')
        p.get_by_label('Alkamispäivä',exact=True).fill(yesterday)
        p.get_by_label('Päättymispäivä',exact=True).fill(yesterday)
        p.get_by_label('Alkoi',exact=True).fill('15:00')
        p.get_by_label('Päättyi',exact=True).fill('16:30')
        c('OK')
        assert not p.locator('.now-history').count()
        sali=p.locator('.now-item').filter(has=b('Käynnistä Sali'))
        assert sali.locator('.now-total').inner_text()=='0 min'
        c('7 päivää')
        assert sali.locator('.now-total').inner_text()=='1 h 30 min'
        sali.locator('.now-details').click()
        assert '1 h 30 min' in p.locator('.now-history').inner_text()
        p.locator('.now-history button').first.click()
        assert p.get_by_label('Alkoi',exact=True).input_value()=='15:00'
        c('Peruuta');c('Sulje')
        assert not p.locator('.now-history').count()
        c('Uusi kirjaus');c('Lomakkeet')
        assert p.locator('.form-list button').first.get_attribute('aria-label')=='Voima'
        c('Ilta')
        assert p.locator('.steps b').inner_text()=='1' and p.locator('.glow').first.get_attribute('aria-valuenow')=='10'
        c('Edellinen kirjauspäivä')
        assert p.locator('.steps b').inner_text()=='–'
        c('Seuraava kirjauspäivä')
        assert p.locator('.steps b').inner_text()=='1'
        c('Takaisin');c('Takaisin')
        c('Uusi kirjaus');c('Kaikki kirjattavat')
        c('Tehty · Sali')
        assert day()['actions']['training']=='done' and not day().get('spans')
        hold('Tehty · Sali');screen('wheel')
        p.wait_for_function("""()=>[...document.querySelectorAll('.time-wheel')].every(e=>Math.abs(e.scrollTop-44*Number(e.getAttribute('aria-valuenow')))<1)""")
        c('1 h');p.get_by_role('spinbutton',name='Minuuttia').press('ArrowUp');c('OK')
        span=day()['spans']['training'][0]
        assert span['manual'] and span['end']-span['start']==61*60000
        c('Kesto · Juoksu');c('Peruuta')
        assert 'run' not in day()['actions']
        c('Kesto · Juoksu');c('30 min');c('OK')
        assert day()['actions']['run']=='done'
        p.locator('.glow').last.press('End');c('Peruuta')
        assert 'rpe' not in day()['extra']
        p.locator('.glow').last.press('End');c('15 min');c('OK')
        assert day()['extra']['rpe']==10 and day()['actions']['ride']=='done'
        c('Takaisin');p.reload();c('Tilastot');screen('time-stats')
        assert '2 h 31 min' in p.locator('.timing-stats').inner_text()
        c('Päiväkirja')
        assert '1 h 1 min' in p.locator('.journal').first.inner_text()
        if w==390:
            c('Seurattavat');c('Kortit');c('Uusi kortti')
            p.get_by_label('Kortin nimi').fill('Minuutit')
            c('Lasketaan');c('Poimi')
            for label in ('Kesto','Keskikesto','Suorituskerrat'):
                c('Poimi Sali · '+label)
            c('OK');c('Tallenna kortti')
            inputs=next(n for n in stored()['tree']['nodes'] if n['label']=='Minuutit')['calc']['inputs']
            assert {o['source'] for o in inputs}=={'time:training','runs:training','avgtime:training'}
            c('Nyt')
            b('Peru suoritus · Pyöräily').wait_for()
            p.evaluate('()=>{const old=Date.now;Date.now=()=>old()+61000}')
            p.locator('.undo-time').first.wait_for(state='detached')
            assert len(day()['spans']['training'])==1
        assert not errors,errors
        print(browser.browser_type.name,w,h,'Nyt, valikko, aikomukset, lomakkeet, kesto, historia OK. Alareuna',gap,flush=True)
    except Exception:
        if os.environ.get('TAHTI_SHOTS'):p.screenshot(path=os.environ['TAHTI_SHOTS']+'/error'+str(w)+'.png')
        print('Errors',errors,flush=True)
        raise
    finally:
        p.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if os.environ.get('TAHTI_NOW_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):exercise(browser,width)
    browser.close()
