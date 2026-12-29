"""Card-backed daily gauges, history and continuous previews. Only synthetic personal data."""
import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for w in map(int,sys.argv[1:]):
        p=browser.new_page(viewport={'width':w,'height':845},has_touch=w<680,locale='fi-FI',timezone_id='Europe/Helsinki')
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(5000)
        def click(text):p.get_by_role('button',name=text,exact=True).last.click()
        def screen(name):
            assert not errors,errors
            assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth"),name
            if os.environ.get('TAHTI_SHOTS'):
                p.screenshot(path=os.environ['TAHTI_SHOTS']+'/'+name+str(w)+'.png')
        def home():
            click('Tänään')
            p.locator('.daily-hero').wait_for()
        def goals():
            p.locator('nav').get_by_role('button',name='Tavoitteet',exact=True).click()
            p.locator('.library-tools').wait_for()
        def stored():return p.evaluate('JSON.parse(localStorage.getItem("seuranta-v1-mode-personal"))')
        try:
            p.goto(os.environ['TAHTI_URL'])
            p.locator('.empty-trends').wait_for()
            assert not p.locator('.ring-strip').count()
            goals()
            assert not p.locator('.daily-meters').count()
            date=p.evaluate("""()=>{
                const key='seuranta-v1-mode-personal',s=JSON.parse(localStorage.getItem(key))
                const nodes=['Vire','Liike','Rauha','Mieli ja kuormitus'].map((label,i)=>({
                    id:'n'+i, label, independent:true, kind:'slider', method:'today', goal:4,
                    field:{key:'k'+i,label,min:1,max:5,unit:''}
                }))
                const formula={label:'Rauha',unit:'',format:'number',min:0,max:50,method:'formula',formula:'A * 10',
                    inputs:[{name:'A',source:'n0',method:'mean',period:1,lag:0,weight:100,low:1,high:5}]}
                nodes[2]={id:'n2',label:'Rauha',independent:true,kind:'group',calc:formula,field:{key:'virtual-n2',label:'Rauha',unit:'',max:50}}
                s.tree.nodes=nodes
                s.tree.day=['n0']
                s.tree.tagNames=[]
                s.days[s.start]={extra:{k0:2,k1:3,k3:4}}
                localStorage.setItem(key,JSON.stringify(s))
                return s.start
            }""")
            p.reload()
            goals()
            if w>=960:
                click('Muokkaa taulukkona')
                click('Näkyvyys')
                for which in ['Arvorengas · Vire','Pisterengas · Liike','Arvorengas · Rauha','Arvorengas · Mieli ja kuormitus']:click(which)
                click('Aiemmaksi')
                click('Myöhemmäksi')
                screen('pin-editor')
                click('Tallenna muutokset')
                p.locator('.library-tools').wait_for()
            else:
                for name,kind in [('Vire','Arvo'),('Liike','Pisteet'),('Rauha','Arvo'),('Mieli ja kuormitus','Arvo')]:
                    click('Muokkaa korttia · '+name)
                    p.locator('.metric-form').get_by_role('button',name=kind,exact=True).last.click()
                    click('Tallenna kortti')
                    p.locator('.library-tools').wait_for()
            home()
            p.reload()
            rings=p.locator('.ring-strip button')
            rings.first.wait_for()
            assert rings.count()==4,rings.all_inner_texts()
            assert stored()['tree']['ringOrder']==['quick-n0','quick-n1','quick-n2','quick-n3']
            for i,expected in enumerate(['2','75','20','4']):assert expected in rings.nth(i).inner_text(),rings.all_inner_texts()
            assert p.locator('.means strong').all_inner_texts()==['2','75','20']
            assert len(set(p.locator('.means .dot').evaluate_all('list=>list.map(el=>el.style.background)')))==3
            screen('my-rings')
            click('Seuraavat mittarit')
            assert 'Mieli ja kuormitus' in p.locator('.means').inner_text()
            click('Edelliset mittarit')
            rings.nth(1).click()
            assert '75' in p.locator('dialog').inner_text()
            click('Sulje')
            click('Uusi kirjaus')
            click('Lomakkeet')
            p.locator('.form-list').get_by_role('button',name='Päivä',exact=True).click()
            assert not p.locator('.power').count()
            slider=p.locator('.glow').first
            slider.scroll_into_view_if_needed()
            box=slider.bounding_box()
            y=box['y']+box['height']/2
            def move(t):p.mouse.move(box['x']+box['width']*t,y)
            def fraction():return float(slider.evaluate("e=>parseFloat(e.style.getPropertyValue('--filled'))"))
            move(.42);p.mouse.down()
            move(.47)
            p.wait_for_function("()=>parseFloat(document.querySelector('.glow').style.getPropertyValue('--filled'))>46")
            assert abs(fraction()-47)<1
            assert slider.get_attribute('aria-valuenow')=='3'
            assert stored()['days'][date]['extra']['k0']==2
            screen('glow-drag')
            move(.56)
            p.wait_for_function("()=>parseFloat(document.querySelector('.glow').style.getPropertyValue('--filled'))>55")
            assert abs(fraction()-56)<1 and slider.get_attribute('aria-valuenow')=='3'
            p.mouse.up()
            p.wait_for_timeout(210)
            assert fraction()==50 and stored()['days'][date]['extra']['k0']==3
            move(.95);p.mouse.down();slider.press('Escape');p.mouse.up()
            assert fraction()==50 and stored()['days'][date]['extra']['k0']==3
            if w<680:
                touch=p.context.new_cdp_session(p)
                def gesture(event,x=0,dy=0):
                    points=[] if event in ('touchEnd','touchCancel') else [{'x':box['x']+box['width']*x,'y':y+dy}]
                    touch.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
                gesture('touchStart',.18)
                gesture('touchMove',.32)
                gesture('touchMove',.42)
                p.wait_for_function("()=>Math.abs(parseFloat(document.querySelector('.glow').style.getPropertyValue('--filled'))-42)<1")
                gesture('touchCancel')
                p.wait_for_timeout(200)
                assert fraction()==50 and stored()['days'][date]['extra']['k0']==3
                gesture('touchStart',.18)
                gesture('touchMove',.18,-42)
                gesture('touchEnd')
                p.wait_for_timeout(200)
                assert fraction()==50 and stored()['days'][date]['extra']['k0']==3
            slider.press('ArrowRight')
            assert slider.get_attribute('aria-valuenow')=='4'
            click('Sulje')
            assert rings.nth(0).inner_text().startswith('4')
            assert rings.nth(2).inner_text().startswith('40')
            assert p.locator('.means strong').all_inner_texts()==['4','75','40']
            if w>=960:
                goals()
                click('Muokkaa taulukkona')
                click('Näkyvyys')
                click('Ei rengasta · Vire')
                click('Tallenna muutokset')
                home()
                assert rings.count()==3
                assert not p.locator('.tracking').count()
            screen('after-slide')
            click('Asetukset')
            click('Muokkaustila')
            click('Renkaat')
            if w<960:click('Piilota rengas · Vire')
            p.get_by_label('Lisättävä rengas',exact=True).select_option('pin:score:n0')
            click('Lisää rengas')
            click('Aiemmaksi · Vire')
            click('2 rinnakkain')
            p.get_by_label('Etsi symbolia',exact=True).first.fill('kuu')
            click('Symboli · Kuu')
            screen('adjust-ring')
            click('Valmis')
            p.locator('.daily-hero .metrics').first.wait_for()
            p.reload()
            rings.first.wait_for()
            assert stored()['tree']['ringOrder']==['quick-n1','quick-n2','quick-n0','quick-n3']
            assert rings.count()==4 and p.locator('.ring-strip').count()==2
            assert '100' in rings.nth(2).inner_text()
            assert rings.nth(2).locator('.lucide-moon').count()
            assert stored()['tree']['nodes'][0]['icon']=='Kuu'
            assert p.locator('.means strong').all_inner_texts()==['75','40','100']
            screen('reordered')
            print('Mittarit ja liukusäädin OK',w,flush=True)
        except Exception:
            print(errors,p.locator('body').inner_text()[:400],flush=True)
            raise
        finally:p.close()
