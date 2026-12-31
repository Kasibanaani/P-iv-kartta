"""Compact entry bars in the published bundle, using a local disposable profile."""
import os,sys
from playwright.sync_api import sync_playwright,expect

def run(browser,w):
    mobile=w<680
    p=browser.new_page(viewport={'width':w,'height':568 if w==320 else 844},locale='fi-FI',
        timezone_id='Europe/Helsinki',has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
    p.route('https://api.github.com/**',lambda route:route.abort())
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    shots=os.environ.get('TAHTI_SHOTS')
    def b(name):return p.get_by_role('button',name=name,exact=True).last
    def c(name):b(name).click()
    def check(name):
        p.wait_for_timeout(120)
        if shots:p.screenshot(path=shots+'/'+name+str(w)+'.png')
        over=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll('dialog[open],.log-scroll,.record-row,.row-values,.row-card,.row-head,.row-cell,.row-summary,.time-only,.compact-glow')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not over and not errors,(name,over,errors)
    def day():return p.evaluate("d=>JSON.parse(localStorage.getItem('seuranta-v1-mode-personal')).days[d]",today)
    def enter(name,value):
        c(name)
        p.locator('.row-stepper input').fill(str(value));c('Valmis')
    def open_form():
        c('Uusi kirjaus');c('Kaikki kirjattavat')
    try:
        p.goto(os.environ['TAHTI_URL'])
        p.wait_for_function("()=>localStorage.getItem('seuranta-v1-mode-personal')")
        today=p.evaluate("""()=>{
          const key='seuranta-v1-mode-personal',s=JSON.parse(localStorage.getItem(key))
          const today=new Date().toLocaleDateString('sv-SE')
          const field=(id,label,unit,opts={})=>({id,label,unit,min:0,max:100,step:1,method:'number',summary:'sum',...opts})
          const card=(id,label,control,opts={})=>({id,label,control,independent:true,kind:control==='rows'?'amount':'slider',
            field:{key:id,label,unit:'',max:100},...opts})
          const spec={name:'Sarja',countLabel:'Sarjat',fields:[field('a','Toistot','toistoa'),field('b','Paino','kg',{fill:true,required:true})]}
          s.tree.nodes=[{id:'gym',kind:'button',label:'Sali - treeni',tone:'sport',timer:true,durationRequired:true,plan:true,independent:true},
            card('log','Jalkaprässi','rows',{tone:'sport',rowSpec:spec,showTime:true}),
            card('alert','Vireys','slider',{tone:'mind',repeat:'mean',stepSize:1}),
            card('sleep','Unimäärä','number',{tone:'sleep',fill:true,stepSize:.5,field:{key:'hours',label:'Unimäärä',max:12,unit:'h'}}),
            card('mood','Olo','slider',{stepSize:1}),
            card('pair','Mitat','rows',{rowSpec:{...spec,single:true,fields:[field('x','Leveys','cm'),field('y','Korkeus','cm')]}}),
            card('water','Vesi','number',{repeat:'sum',showTime:false})]
          s.days={[today]:{extra:{hours:6,mood:40},actions:{gym:'plan'}}}
          localStorage.setItem(key,JSON.stringify(s));return today
        }""")
        p.reload();open_form()
        assert not p.locator('.row-values,.fine,.observation,.multiple-head').count()
        assert not b('Tehty · Sali - treeni').count() and not b('Aion · Sali - treeni').count()
        assert not b('Lisää rivi · Mitat').count()
        assert b('Lisää rivi · Vireys').is_disabled()
        expect(p.get_by_label('Lukema · Unimäärä')).to_have_attribute('data-level','true')
        assert p.get_by_label('Lukema · Unimäärä').evaluate("e=>e.style.getPropertyValue('--level')")=='50%'
        check('entry-initial')
        # A hidden symbol on a narrow phone must not remove the tint from the card.
        cards=p.locator('.daily.log .log-buttons>.record-row')
        def surface(card):
            return card.evaluate("e=>[getComputedStyle(e).backgroundImage,getComputedStyle(e).borderTopColor]")
        gym,lift,alert,sleep=[surface(cards.nth(i)) for i in range(4)]
        assert gym[0]==lift[0] and gym[1]!=lift[1]
        assert 'gradient' in lift[0] and len({lift[0],alert[0],sleep[0]})==3
        assert cards.nth(1).evaluate("e=>e.getBoundingClientRect().top-e.previousElementSibling.getBoundingClientRect().bottom")>=10
        expect(b('Tarkat kirjaukset')).to_have_css('border-top-width','1px')
        def icon_color(i):
            return cards.nth(i).locator('.time-name svg,.row-card-symbol svg').first.evaluate('e=>getComputedStyle(e).color')
        assert icon_color(0)==icon_color(1)!=icon_color(2)
        assert cards.nth(1).locator('.row-cell').first.evaluate('e=>getComputedStyle(e).backgroundColor')==p.get_by_label('Lukema · Unimäärä').evaluate('e=>getComputedStyle(e).backgroundColor')
        c('Kesto · Sali - treeni');c('Peruuta')
        assert day()['actions']['gym']=='plan'
        c('Kesto · Sali - treeni');c('30 min');c('OK')
        expect(b('Kesto · Sali - treeni')).to_have_text('30 min')
        assert day()['actions']['gym']=='done'
        assert surface(cards.first)[0]==gym[0] and surface(cards.first)[1]!=gym[1]
        enter('Jalkaprässi · Toistot · Tyhjä',8)
        assert b('Lisää rivi · Jalkaprässi').is_disabled()
        enter('Jalkaprässi · Paino · Tyhjä',60)
        assert 'rows' not in day()
        assert b('Jalkaprässi · Paino · 60 kg').get_attribute('data-level')=='true'
        assert b('Jalkaprässi · Toistot · 8 toistoa').get_attribute('data-level')=='false'
        check('entry-ready')
        c('Edellinen kirjauspäivä')
        expect(b('Jalkaprässi · Paino · Tyhjä')).to_be_visible()
        c('Seuraava kirjauspäivä')
        c('Sulje');open_form()
        expect(b('Jalkaprässi · Paino · 60 kg')).to_be_visible()
        c('Lisää rivi · Jalkaprässi')
        assert day()['rows']['log'][0]['values']=={'a':8,'b':60}
        assert b('Lisää rivi · Jalkaprässi').is_disabled()
        assert not p.locator('.row-values').count()
        expect(b('Jalkaprässi · Paino · Tyhjä')).to_be_visible()
        c('Avaa rivit · Jalkaprässi')
        c('Sarja 1 · Lisätiedot')
        p.get_by_label('Sarja 1 · Kellonaika',exact=True).fill('09:54')
        assert day()['rows']['log'][0]['time']=='09:54'
        expect(p.locator('.row-values small')).to_have_text('klo 09.54')
        c('Sulje rivit · Jalkaprässi')
        slider=p.get_by_role('slider',name='Vireys',exact=True)
        slider.press('Home')
        assert 'samples' not in day()
        c('Lisää rivi · Vireys')
        assert day()['samples']['alert'][0]['value']==0
        expect(slider).to_have_attribute('aria-valuetext','–')
        c('Avaa rivit · Vireys')
        slider.press('End');c('Lisää rivi · Vireys')
        expect(p.locator('.row-values')).to_have_count(2)
        assert day()['extra']['alert']==50
        expect(p.locator('.row-values .row-cell').first).to_have_text('100')
        check('entry-open')
        assert surface(cards.nth(2))[0]==alert[0] and surface(cards.nth(2))[1]!=alert[1]
        c('Havainto 2 · Lisätiedot');c('Poista rivi');c('Vahvista poisto')
        assert day()['extra']['alert']==0
        c('Sulje rivit · Vireys')
        enter('Mitat · Leveys · Tyhjä',12);enter('Mitat · Korkeus · Tyhjä',8)
        assert [x['values'] for x in day()['rows']['pair']]==[{'x':12,'y':8}]
        enter('Vesi · Arvo · Tyhjä',5);c('Lisää rivi · Vesi');c('Avaa rivit · Vesi')
        expect(p.locator('.row-values small')).to_have_text('Havainto 1')
        c('Sulje rivit · Vesi')
        slider=p.get_by_role('slider',name='Olo',exact=True)
        slider.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        p.wait_for_timeout(90)
        box=slider.bounding_box()
        x,y=box['x']+box['width']*.4,box['y']+box['height']/2
        p.mouse.move(x,y);p.mouse.down()
        p.mouse.move(x,y-160,steps=4)
        expect(slider).to_have_attribute('aria-valuenow','40')
        p.mouse.move(x+box['width']*.3,y-160,steps=5)
        expect(slider).to_have_attribute('aria-valuenow','43')
        assert day()['extra']['mood']==40
        p.mouse.move(x+box['width']*.3,y)
        expect(slider).to_have_attribute('aria-valuenow','43')
        p.mouse.up()
        assert day()['extra']['mood']==43
        if mobile and browser.browser_type.name=='chromium':
            # Start on the fill edge. The first move is vertical and should not scroll.
            touch=p.context.new_cdp_session(p)
            x=box['x']+box['width']*.43
            sign=1 if y<230 else -1
            dest=y+sign*160
            for kind,points in [
                ('touchStart',[{'x':x,'y':y}]),
                ('touchMove',[{'x':x,'y':dest}]),
                ('touchMove',[{'x':x+box['width']*.3,'y':dest}]),
                ('touchEnd',[])]:
                touch.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
            expect(slider).to_have_attribute('aria-valuenow','46')
            assert day()['extra']['mood']==46
            touch.detach()
        slider.press('Enter')
        p.locator('.row-stepper input').fill('42,5');c('Valmis')
        assert day()['extra']['mood']==42.5
        c('Kesto · Sali - treeni');c('Poista kerta');c('Vahvista poisto')
        assert day()['actions']['gym']=='plan'
        expect(b('Kesto · Sali - treeni')).to_have_text('Kesto')
        check('entry-after')
        c('Sulje');c('Seurattavat');c('Kortit');c('Muokkaa korttia · Jalkaprässi')
        p.locator('.row-field summary').nth(1).click()
        setting=p.locator('.row-field').nth(1)
        expect(setting.get_by_label('Pakollinen tieto')).to_be_checked()
        expect(setting.get_by_label('Näytä täyttöaste')).to_be_checked()
        setting.get_by_label('Näytä täyttöaste').uncheck()
        p.get_by_label('Lisää ja näytä kellonaika').uncheck()
        p.get_by_label('Kirjauksia päivässä').select_option('one')
        c('Tallenna kortti')
        p.reload();open_form()
        assert not b('Lisää rivi · Jalkaprässi').count()
        expect(b('Jalkaprässi · Paino · 60 kg')).to_have_attribute('data-level','false')
        assert day()['rows']['log'][0]['time']=='09:54'
        print(browser.browser_type.name,w,'Kesto, syöttörivi, luonnos, historia, täyttö ja tarkkuus OK',flush=True)
    except Exception:
        if shots:p.screenshot(path=shots+'/entry-error'+str(w)+'.png')
        print(errors,p.locator('body').inner_text()[-700:],flush=True)
        raise
    finally:
        p.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=os.environ.get('TAHTI_WEBKIT')) if os.environ.get('TAHTI_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):run(browser,width)
    browser.close()
