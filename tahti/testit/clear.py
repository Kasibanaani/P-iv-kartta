"""Fresh personal storage and deletion. Uses only synthetic data in isolated browser contexts."""
import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for w in map(int,sys.argv[1:]):
        p=browser.new_page(viewport={'width':w,'height':845},locale='fi-FI',timezone_id='Europe/Helsinki',reduced_motion='reduce')
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(4500)
        def click(text):p.get_by_role('button',name=text,exact=True).last.click()
        def screen(name):
            assert not errors,errors
            assert p.evaluate("""['html','.table-window','.detail-scroll','.grid-toolbar','.grid-top'].every(s=>{
                const el=document.querySelector(s)
                return !el||el.clientWidth>=el.scrollWidth-1
            })"""),name
            if os.environ.get('TAHTI_SHOTS'):
                p.screenshot(path=os.environ['TAHTI_SHOTS']+'/'+name+str(w)+'.png')
        def stored():return p.evaluate('JSON.parse(localStorage.getItem("seuranta-v1-mode-personal"))')
        def goals():
            p.locator('nav').get_by_role('button',name='Tavoitteet',exact=True).click()
            p.locator('.library-tools').wait_for()
        def table():
            click('Muokkaa taulukkona')
            p.locator('.goal-workspace').wait_for()
        try:
            p.goto(os.environ['TAHTI_URL'])
            goals()
            assert stored()['tree']['nodes']==[]
            screen('clean')
            if w>=960:
                table()
                click('Lisää ensimmäinen rivi')
                p.locator('input[data-col=label]').first.fill('Testi')
                click('Tallenna muutokset')
                p.locator('.library-tools').wait_for()
                table()
                click('Poista')
                screen('confirm')
                click('Peruuta')
                click('Poista')
                click('Vahvista poisto')
                assert not p.locator('tr[data-id]').count()
                click('Kumoa')
                assert p.locator('tr[data-id]').count()==1
                click('Tee uudelleen')
                click('Tallenna muutokset')
                p.locator('.library-tools').wait_for()
                p.reload()
                goals()
                assert stored()['tree']['nodes']==[]
            p.evaluate("""()=>{
                const key='seuranta-v1-mode-personal',s=JSON.parse(localStorage.getItem(key))
                s.tree.nodes=['sport','food','sleep','money','social','work','mind'].map((id,i)=>({
                    id,label:['Liikunta','Ravinto','Uni','Talous','Ihmissuhteet','Työ','Mieli ja kuormitus'][i],
                    independent:true,kind:'group',check:false
                }))
                s.days={'2026-03-20':{extra:{test:3},actions:{sport:'done'}}}
                localStorage.setItem(key,JSON.stringify(s))
            }""")
            p.reload()
            goals()
            assert p.locator('.tile-wrap').count()>=7
            assert not stored()['form']['actions']
            screen('blanks')
            if w<960:
                click('Muokkaa korttia · Uni')
                click('Kirjaan itse')
                click('Tallenna kortti')
                p.locator('.library-tools').wait_for()
                assert stored()['tree']['nodes'][2]['kind']=='slider'
            else:
                table()
                screen('blank-table')
                p.locator('tr[data-id=work] .empty-choices button').first.click()
                assert p.locator('tr[data-id=work]').get_by_text('Luo mittari tästä').count()
                assert not p.locator('tr[data-id=work] input[data-col=goal]').count()
                p.locator('tr[data-id=mind] .empty-choices button').last.click()
                assert p.locator('tr[data-id=mind][data-calculated=true]').count()
                click('Kumoa')
                for label in ('Uni','Talous'):p.get_by_label('Valitse · '+label,exact=True).check()
                screen('multiple')
                click('Poista')
                click('Vahvista poisto')
                click('Tallenna muutokset')
                p.locator('.library-tools').wait_for()
                p.reload()
                goals()
                s=stored()
                assert [n['id'] for n in s['tree']['nodes']]==['sport','food','social','work','mind']
                assert s['days']=={'2026-03-20':{'extra':{'test':3},'actions':{'sport':'done'}}}
                table()
                p.get_by_label('Valitse näkyvät rivit').check()
                click('Poista')
                click('Vahvista poisto')
                click('Tallenna muutokset')
                p.locator('.library-tools').wait_for()
                p.reload()
                goals()
                assert stored()['tree']['nodes']==[] and stored()['days']==s['days']
            screen('finished')
            print('Tyhjä seuranta ja kortit OK',w,flush=True)
        except Exception:
            print(errors,p.locator('body').inner_text()[:250],flush=True)
            raise
        finally:p.close()
