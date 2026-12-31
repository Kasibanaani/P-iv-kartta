"""Relative number entry. Exercise native pointer capture in an isolated browser profile."""
import os,sys
from playwright.sync_api import sync_playwright,expect

def run(browser,w):
    mobile=w<680
    page=browser.new_page(viewport={'width':w,'height':568 if w==320 else 844},locale='fi-FI',
        timezone_id='Europe/Helsinki',has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
    page.route('https://api.github.com/**',lambda route:route.abort())
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    shots=os.environ.get('TAHTI_SHOTS')
    touch=page.context.new_cdp_session(page) if mobile and browser.browser_type.name=='chromium' else None
    def click(name):page.get_by_role('button',name=name,exact=True).last.click()
    def check(name):
        if shots:page.screenshot(path=shots+'/'+name+str(w)+'.png')
        over=page.evaluate("""()=>[document.documentElement,...document.querySelectorAll('dialog[open],.log-scroll,.record-row,.row-values,.row-card,.numeric,.log-amount')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not over and not errors,(name,over,errors)
    def day():return page.evaluate("d=>JSON.parse(localStorage.getItem('seuranta-v1-mode-personal')).days[d]",today)
    def row():return day()['rows']['log'][1]['values']
    def middle(el):
        el.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_timeout(65)
        b=el.bounding_box()
        return (b['x']+b['width']/2,b['y']+b['height']/2)
    def drag(el,dx,dy,abort=False,preview=None):
        x,y=middle(el)
        page.mouse.move(x,y);page.mouse.down()
        page.mouse.move(x+dx,y+dy,steps=3)
        if preview:preview()
        if abort:page.keyboard.press('Escape')
        page.mouse.up()
        page.wait_for_timeout(75)
    def swipe(el,dx,dy,cancel=False):
        x,y=middle(el)
        for event,points in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':x+dx,'y':y+dy}]),('touchCancel' if cancel else 'touchEnd',[])]:
            touch.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
        page.wait_for_timeout(125)
    try:
        page.goto(os.environ['TAHTI_URL'])
        page.wait_for_function("()=>localStorage.getItem('seuranta-v1-mode-personal')")
        today=page.evaluate("""()=>{
          const key='seuranta-v1-mode-personal',s=JSON.parse(localStorage.getItem(key))
          const today=new Date().toLocaleDateString('sv-SE')
          const field=(id,label,unit='',min=0,max=100,step=1,method='number')=>({id,label,unit,min,max,step,method,summary:'sum'})
          const card=(id,label,control,opts={})=>({id,label,control,independent:true,kind:control==='rows'||control==='amount'?'amount':'slider',
            field:{key:id,label,unit:'',max:100},...opts})
          const log=card('log','Kirjaukset','rows',{rowSpec:{name:'Rivi',countLabel:'Rivit',fields:[
            {...field('a','Paino','kg',0,300,2.5,'slider'),suggest:true},field('b','Määrä','kpl',0,9,1,'wheel'),field('c','Muutos','',-1,1,.1)]}})
          s.tree.nodes=[log,card('level','Lämpö','number',{stepSize:.5}),card('n','Kerrat','amount',{amount:2}),
            card('slider','Arvio','slider',{stepSize:5}),card('curve','Vaihtelu','spread'),card('times','Mittaukset','number',{repeat:'mean'}),
            card('sum','Kpl','amount',{repeat:'sum',amount:2})]
          s.days={[today]:{rows:{log:[{id:'one',values:{a:130,b:5}},{id:'two',values:{b:3,c:0}}]},
            extra:{level:12,n:4,slider:30,times:3,sum:6},
            samples:{times:[{value:3,at:1}],sum:[{value:2,at:2},{value:4,at:3}]}}}
          localStorage.setItem(key,JSON.stringify(s));return today
        }""")
        page.reload();click('Uusi kirjaus');click('Kaikki kirjattavat')
        click('Avaa rivit · Kirjaukset')
        cells=page.locator('.row-values').first.locator('.row-cell')
        a,b=cells.nth(0),cells.nth(1)
        def preview():
            expect(a).to_contain_text('132,5')
            assert 'a' not in row()
        drag(a,0,-16,preview=preview)
        assert row()=={'a':132.5,'b':3,'c':0},row()
        assert not page.locator('.row-picker').count()
        drag(a,16,0);assert row()['a']==135
        drag(a,0,16);assert row()['a']==132.5
        drag(a,-16,0);assert row()['a']==130
        drag(a,60,-2,abort=True);assert row()['a']==130
        drag(b,67,0);assert row()['b']>3
        drag(b,-160,0);assert row()['b']==0
        click('Rivi 2 · Lisätiedot')
        drag(page.locator('.row-detail .row-cell'),-16,0)
        assert row()['c']==-.1
        check('scrub')
        if touch:
            swipe(a,0,-16);assert row()['a']==132.5,row()
            swipe(a,16,0,True);assert row()['a']==132.5
            swipe(a,-16,0);assert row()['a']==130
            assert not page.locator('.row-picker').count()
        if mobile:a.tap()
        else:a.click()
        picker=page.locator('.row-stepper input')
        expect(picker).to_have_value('130')
        drag(picker,16,0)
        expect(picker).to_have_value('132,5')
        assert row()['a']==130
        click('Valmis');assert row()['a']==132.5
        b.click()
        wheel=page.get_by_role('spinbutton',name='Määrä')
        expect(wheel).to_be_visible()
        drag(wheel.locator('[data-on=true]'),16,0)
        expect(wheel).to_have_attribute('aria-valuenow','1')
        click('Valmis')
        assert row()['b']==1
        num=page.get_by_label('Lukema · Lämpö',exact=True)
        drag(num,0,-16);assert day()['extra']['level']==12.5
        if touch:
            swipe(num,16,0);assert day()['extra']['level']==13
            assert not num.evaluate('e=>e===document.activeElement')
        if mobile:num.tap()
        else:num.click()
        expect(num).to_be_focused()
        num.fill('14.5');num.press('Enter')
        assert day()['extra']['level']==14.5
        amount=page.locator('.log-amount .steps b').first
        drag(amount,16,0);assert day()['extra']['n']==6
        drag(page.locator('.amount-face small').first,0,16);assert day()['extra']['n']==4
        drag(page.locator('.glow b'),16,0);assert day()['extra']['slider']==35
        assert not page.get_by_label('Lukema · Arvio',exact=True).count()
        page.locator('.glow b').click()
        drag(picker,-16,0)
        click('Valmis')
        assert day()['extra']['slider']==30
        drag(page.locator('.spread-legend button').nth(1),16,0)
        assert day()['samples']['curve'][0]['spread'][1]['x']==51
        click('Avaa rivit · Mittaukset')
        drag(page.get_by_role('group',name='Mittaukset',exact=True).locator('.row-values .row-cell').first,0,-16)
        assert day()['samples']['times']==[{'at':1,'value':4}]
        click('Avaa rivit · Kpl')
        drag(page.get_by_role('group',name='Kpl',exact=True).locator('.row-values .row-cell').first,16,0)
        assert day()['samples']['sum']==[{'at':2,'value':2},{'at':3,'value':6}]
        check('scrub-controls')
        page.reload();click('Uusi kirjaus');click('Kaikki kirjattavat')
        click('Avaa rivit · Kirjaukset')
        expect(a).to_contain_text('132,5')
        assert day()['extra']['level']==14.5
        if touch:
            log=page.locator('.log-scroll')
            before=day()
            log.evaluate('e=>e.scrollTop=0')
            swipe(page.locator('.row-values>small').last,0,-80)
            assert log.evaluate('e=>e.scrollTop')>0 and before==day()
            page.wait_for_timeout(300)
        click('Tarkat kirjaukset')
        page.locator('.listrow').filter(has_text='Uni').first.click()
        hours=page.get_by_label('Tunnit',exact=True)
        drag(hours,16,0)
        expect(hours).to_have_value('1')
        minutes=page.get_by_label('Minuutit',exact=True)
        drag(minutes,0,-16)
        expect(minutes).to_have_value('1')
        click('Tallenna')
        assert day()['sleep']['values']['sleep']==61
        page.reload()
        click('Seurattavat');click('Kortit');click('Uusi kortti')
        page.get_by_label('Kortin nimi',exact=True).last.fill('Ostokset')
        click('Rivikirjaus')
        page.locator('.row-settings').first.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        check('scrub-general')
        click('Tallenna kortti')
        click('Uusi kirjaus');click('Kaikki kirjattavat')
        page.wait_for_timeout(450)
        cell=page.get_by_role('group',name='Ostokset',exact=True).locator('.row-cell')
        expect(cell).to_have_text('Arvo')
        drag(cell,16,0)
        expect(cell).to_have_text('1')
        drag(cell,16,0)
        expect(cell).to_have_text('2')
        check('scrub-unitless')
        click('Lisää rivi · Ostokset')
        expect(cell).to_have_text('Arvo')
        click('Avaa rivit · Ostokset')
        expect(page.get_by_role('group',name='Ostokset',exact=True).locator('.row-values .row-cell')).to_have_text('2')
        click('Sulje')
        click('Muokkaa korttia · Ostokset')
        assert page.get_by_role('group',name='Rivikirjauksen pohja').count()==0
        expect(page.get_by_label('Rivin nimi',exact=True).last).to_have_value('Kirjaus')
        assert not errors,errors
        print(browser.browser_type.name,w,'Lukujen liu’utus, peruminen, tarkka syöttö ja säilyminen OK',flush=True)
    except Exception:
        if shots:page.screenshot(path=shots+'/scrub-error'+str(w)+'.png')
        print(errors,page.locator('body').inner_text()[-700:],flush=True)
        raise
    finally:
        page.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=os.environ.get('TAHTI_WEBKIT')) if os.environ.get('TAHTI_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):run(browser,width)
    browser.close()
