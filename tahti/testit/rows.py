"""Form links and multi-field rows in a disposable local browser. Only synthetic data."""
import os,sys
from playwright.sync_api import sync_playwright,expect

def run(browser,w):
    p=browser.new_page(viewport={'width':w,'height':568 if w==320 else 844},locale='fi-FI',timezone_id='Europe/Helsinki',has_touch=w<960,is_mobile=w<960)
    p.route('https://api.github.com/**',lambda route:route.abort())
    p.set_default_timeout(12000 if browser.browser_type.name=='webkit' else 6500)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    shots=os.environ.get('TAHTI_SHOTS')
    def b(name):return p.get_by_role('button',name=name,exact=True).last
    def c(name):b(name).click()
    def f(name):return p.get_by_label(name,exact=True).last
    def data():return p.evaluate("JSON.parse(localStorage.getItem('seuranta-v1-mode-personal'))")
    def check(name):
        if shots:p.screenshot(path=shots+'/'+name+str(w)+'.png')
        over=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll('dialog[open],.sheet-body,.log-scroll,.row-settings,.row-values,.row-card,.row-picker,.record-bar,.now-item')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not over,(name,over)
        assert not errors,errors
    try:
        p.goto(os.environ['TAHTI_URL'])
        c('Seurattavat');c('Kortit');c('Uusi kortti')
        f('Kortin nimi').fill('Jalkaprässi')
        c('Rivikirjaus')
        expect(f('Rivin nimi')).to_have_value('Kirjaus')
        expect(p.locator('.row-field')).to_have_count(1)
        expect(f('Tiedon nimi')).to_have_value('Arvo')
        expect(f('Yksikkö')).to_have_value('')
        p.locator('.row-settings').first.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        check('row-general')
        f('Rivin nimi').fill('Ostos')
        c('Salitreeni')
        c('Yleinen')
        expect(f('Rivin nimi')).to_have_value('Ostos')
        c('Salitreeni')
        expect(f('Rivin nimi')).to_have_value('Sarja')
        c('Lisää tieto')
        f('Tiedon nimi').fill('Vara')
        f('Yksikkö').fill('RIR')
        p.locator('.row-field').last.scroll_into_view_if_needed()
        check('row-settings')
        c('Tallenna kortti')
        p.wait_for_function("()=>JSON.parse(localStorage.getItem('seuranta-v1-mode-personal')).tree.nodes.length")
        today,identifier=p.evaluate("""()=>{
          const key='seuranta-v1-mode-personal',s=JSON.parse(localStorage.getItem(key)),n=s.tree.nodes[0]
          const d=new Date(),date=k=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+k).toLocaleDateString('sv-SE')
          n.icon='Salitreeni'
          const other=['Ylätalja','Penkkipunnerrus','Pohjenousu','Vatsarutistus'].map((label,i)=>({...n,id:'lift'+i,label,field:{...n.field,key:'r'+i,label}}))
          s.tree.nodes.push(...other,{id:'gym-timer',kind:'button',label:'Salitreeni',timer:true,independent:true},
              {id:'run',kind:'button',label:'Juoksu',timer:true,independent:true})
          const line=(id,weight,reps)=>({id,values:{[n.rowSpec.fields[0].id]:weight,[n.rowSpec.fields[1].id]:reps}})
          s.days={[date(0)]:{rows:{lift0:[line('a',35,10),line('b',40,8)]}},[date(-1)]:{rows:{[n.id]:[line('c',75,10)]}},[date(-12)]:{rows:{[n.id]:[line('d',70,12)]}}}
          localStorage.setItem(key,JSON.stringify(s))
          return [date(0),n.id]
        }""")
        def lines():return data()['days'][today].get('rows',{}).get(identifier,[])
        p.reload()
        c('Uusi kirjaus');c('Lomakkeet');c('Uusi lomake')
        f('Lomakkeen nimi').fill('Salitreeni')
        p.locator('.builder summary').filter(has_text='Liitä ajanottoon').click()
        c('Liitä ajanottoon · Salitreeni')
        for name in ['Jalkaprässi','Ylätalja','Penkkipunnerrus','Pohjenousu','Vatsarutistus']:
            p.locator('.pick-one').filter(has_text=name).first.click()
        c('Tallenna lomake')
        b('Lisää rivi · Jalkaprässi').wait_for()
        c('Sulje');c('Nyt')
        c('Avaa lomake · Salitreeni')
        assert b('Käynnistä Salitreeni').is_visible()
        assert 'spans' not in data()['days'][today]
        c('Sulje');c('Seurattavat');c('Kortit');c('Muokkaa korttia · Salitreeni')
        f('Liitä toinen lomake').select_option('am')
        c('Tallenna kortti');c('Nyt')
        c('Avaa lomakkeet · Salitreeni')
        expect(p.locator('.form-list>button')).to_have_count(2)
        assert not b('Päivä').count()
        check('row-links')
        c('Salitreeni');c('Käynnistä Salitreeni')
        assert not p.locator('.row-values').count()
        c('Avaa rivit · Ylätalja')
        expect(p.locator('.row-values')).to_have_count(2)
        if w==320:
            # Check during rotation too. At either endpoint the arrow fits even without clearance.
            overflow=b('Sulje rivit · Ylätalja').evaluate("""async button=>{
                const card=button.closest('.row-card'),arrow=button.querySelector(':scope > svg')
                let extra=0
                do {
                    await new Promise(requestAnimationFrame)
                    extra=Math.max(extra,card.scrollWidth-card.clientWidth)
                } while (arrow.getAnimations().some(a=>a.playState==='running'))
                return extra
            }""")
            assert overflow<=1,overflow
        c('Sulje rivit · Ylätalja')
        check('row-empty')
        for i,(kg,count) in enumerate([(80,12),(90,10),(100,8)],1):
            assert b('Lisää rivi · Jalkaprässi').is_disabled()
            c('Jalkaprässi · Paino · Tyhjä')
            if i==1:
                assert f('Paino').input_value()=='75'
                check('row-weight')
                f('Paino').fill('81')
                assert b('Valmis').is_disabled()
                assert not lines()
                f('Paino').fill('77,5')
                p.locator('.row-picker input[type=range]').press('ArrowRight')
                expect(f('Paino')).to_have_value('80')
            f('Paino').fill(str(kg));c('Valmis')
            c('Jalkaprässi · Toistot · Tyhjä')
            wheel=p.get_by_role('spinbutton',name='Toistot')
            wheel.press('Home')
            for _ in range(count-1):wheel.press('ArrowUp')
            expect(wheel).to_have_attribute('aria-valuenow',str(count))
            if i==1:check('row-wheel')
            c('Valmis')
            assert len(lines())==i-1
            c('Lisää rivi · Jalkaprässi')
            assert not p.locator('.row-values').count()
            expect(b('Avaa rivit · Jalkaprässi').locator('b')).to_have_text(str(i))
        assert [list(line['values'].values()) for line in lines()]==[[80,12],[90,10],[100,8]],lines()
        assert all('at' not in line for line in lines())
        c('Avaa rivit · Jalkaprässi')
        expect(p.locator('.row-values').first).to_contain_text('Sarja 3')
        p.locator('.log-scroll').evaluate('el=>el.scrollTop=0')
        p.wait_for_timeout(350)
        check('row-form')
        c('Sarja 1 · Lisätiedot');c('Sarja 1 · Vara · Tyhjä')
        f('Vara').fill('3');c('Valmis')
        assert len(lines()[0]['values'])==3
        c('Sulje rivit · Jalkaprässi')
        c('Jalkaprässi · Paino · Tyhjä')
        expect(f('Paino')).to_have_value('100')
        c('Valmis')
        c('Lisää rivi · Jalkaprässi')
        assert len(lines())==4
        c('Avaa rivit · Jalkaprässi')
        c('Sarja 4 · Lisätiedot');c('Poista rivi');c('Vahvista poisto')
        assert len(lines())==3
        p.locator('.row-periods').get_by_text('7 päivää').click()
        expect(p.locator('.row-past')).to_have_count(1)
        p.locator('.row-periods').get_by_text('30 päivää').click()
        expect(p.locator('.row-past')).to_have_count(2)
        check('row-past')
        c('Edellinen kirjauspäivä')
        c('Avaa rivit · Jalkaprässi')
        expect(p.locator('.row-card').first.locator('.row-values')).to_have_count(1)
        assert not p.locator('.record-sheet .session-line').count()
        c('Seuraava kirjauspäivä');c('Takaisin')
        expect(p.locator('.form-list>button')).to_have_count(2)
        c('Sulje');c('Käynnistä Juoksu')
        p.reload();c('Nyt')
        b('Pysäytä Juoksu').wait_for();b('Pysäytä Salitreeni').wait_for()
        c('Uusi kirjaus');c('Nyt: Salitreeni')
        expect(p.locator('.form-list>button')).to_have_count(2)
        c('Kaikki lomakkeet')
        b('Päivä').wait_for()
        c('Sulje')
        c('Avaa lomakkeet · Salitreeni');c('Salitreeni')
        assert len(lines())==3
        c('Pysäytä Salitreeni');c('Sulje');b('Pysäytä Juoksu').wait_for()
        c('Seurattavat');c('Kortit');c('Uusi kortti')
        f('Kortin nimi').fill('Volyymi');c('Lasketaan');c('Oma kaava')
        f('Laskukaava').fill('=SUMMA(Jalkaprässi.Paino * Jalkaprässi.Toistot)')
        assert p.locator('.formula-field pre span').count()==2
        status=p.locator('.fx-status').inner_text()
        assert '2660' in ''.join(status.split()),status
        check('row-formula')
        c('Käytä kaavaa');c('Tallenna kortti')
        assert data()['tree']['nodes'][-1]['calc']['formula'].replace(' ','')=='SUMMA(A*B)'
        if w>=960:
            c('Seurattavat');c('Avaa kortti · Volyymi');p.keyboard.press('f')
            field=f('Laskukaava')
            field.fill('=SUMMA()')
            field.evaluate("e=>e.setSelectionRange(7,7)")
            c('Poimi Jalkaprässi · Paino')
            expect(field).to_have_value('=SUMMA([Jalkaprässi.Paino])')
            field.press('End');field.press('ArrowLeft');field.press('*')
            c('Poimi Jalkaprässi · Toistot')
            expect(field).to_have_value('=SUMMA([Jalkaprässi.Paino]*[Jalkaprässi.Toistot])')
            assert '2660' in ''.join(p.locator('.fx-status').inner_text().split())
            check('row-desktop')
            field.press('Control+Enter');c('Kortit')
            assert data()['tree']['nodes'][-1]['calc']['formula'].replace(' ','')=='SUMMA(A*B)'
        assert not errors,errors
        print(browser.browser_type.name,w,'Ajastin, lomakkeet, rivit, historia ja kaava OK',flush=True)
    except Exception:
        if shots:p.screenshot(path=shots+'/row-error'+str(w)+'.png')
        print(errors,p.locator('body').inner_text()[-950:],flush=True)
        raise
    finally:
        p.close()
with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=os.environ.get('TAHTI_WEBKIT')) if os.environ.get('TAHTI_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):run(browser,width)
    browser.close()
