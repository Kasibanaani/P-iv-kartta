"""Tänään. Kaksi esitystapaa, raahaus ja kirjaukset erillään. Vain testiaineisto."""
import os, sys
from playwright.sync_api import sync_playwright

def exercise(browser, w):
    p=browser.new_page(viewport={'width':w,'height':844 if w!=320 else 620},locale='fi-FI',has_touch=w<680,is_mobile=w<680,timezone_id='Europe/Helsinki')
    p.route('https://api.github.com/**',lambda r:r.abort())
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def b(name):return p.get_by_role('button',name=name,exact=True).last
    def c(name):b(name).click()
    def data():return p.evaluate("JSON.parse(localStorage.getItem('seuranta-v1-mode-personal'))")
    def tile(key):return p.locator('[data-tile="'+key+'"]')
    def snap(label):
        p.wait_for_timeout(240)
        assert not errors,errors
        wide=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll('.tile-grid,.board-form,.tile-shell,.dock-tools,.sheet-body')].filter(e=>e.scrollWidth-e.clientWidth>2).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        if os.environ.get('TAHTI_SHOTS'):p.screenshot(path=os.environ['TAHTI_SHOTS']+'/'+label+str(w)+'.png')
        assert not wide,(label,wide)
    def gesture(handle,dx,dy,cancel=False,touch=False):
        handle.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})')
        p.wait_for_timeout(270)
        box=handle.bounding_box()
        x=box['x']+box['width']/2
        y=box['y']+box['height']/2
        if touch:
            dev=p.context.new_cdp_session(p)
            def send(kind,t=0):
                dev.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if kind in ('touchEnd','touchCancel') else [{'x':x+dx*t,'y':y+dy*t}]})
            send('touchStart')
            for i in range(1,8):send('touchMove',i/7)
            send('touchCancel' if cancel else 'touchEnd')
            dev.detach()
        else:
            p.mouse.move(x,y);p.mouse.down()
            p.mouse.move(x+dx,y+dy,steps=9)
            if cancel:p.keyboard.press('Escape')
            p.mouse.up()
        p.wait_for_timeout(270)
        assert not p.locator('.tile-ghost,.board-busy').count()
    try:
        p.goto(os.environ['TAHTI_URL'])
        p.locator('.daily-hero').wait_for()
        today=p.evaluate("""()=>{
          const key='seuranta-v1-mode-personal',d=JSON.parse(localStorage.getItem(key))
          d.tree.nodes=[
            {id:'mood',label:'Vire',kind:'slider',independent:true,method:'today',field:{label:'Vire',min:0,max:10,key:'mood0',unit:''}},
            {id:'walk',label:'Lenkki',kind:'button',independent:true,timer:true},
            {id:'read',label:'Luin',kind:'button',independent:true}]
          d.tree.home=['read']; d.tree.am=['mood','read'];d.tree.day=['walk']
          localStorage.setItem(key,JSON.stringify(d));return d.start
        }""")
        p.reload();tile('c:mood').wait_for()
        assert not p.locator('.size-tile,.tile-tools,.today-views').count()
        assert not p.get_by_text('Osa-alueet').count()
        c('Muokkaa Tänään-näkymää')
        c('Lisää sisältöä');c('Kehys')
        p.get_by_label('Otsikko (valinnainen)').fill('Aamuni')
        c('Luo kehys')
        c('Lisää sisältöä · Aamuni');c('Lomakkeet');c('Lisää · Aamu')
        c('Lisää sisältöä · Aamuni');c('Siirrä · Vire')
        frame=p.locator('[data-kind=frame]')
        assert frame.locator('[data-tile]').count()==2
        c('Asettelu · Vire');c('Keskikoko');c('Käytä')
        assert frame.locator('[role=slider]').count()==1
        assert frame.locator('[role=slider]').evaluate("e=>!!e.closest('[inert]')")
        assert not data().get('tree',{}).get('board')
        snap('board-edit')
        resize=b('Muuta kokoa · Aamu')
        gesture(resize,0,124,True)
        assert tile('f:am').get_attribute('data-level')=='0'
        gesture(resize,0,113,touch=w<680 and browser.browser_type.name=='chromium')
        assert tile('f:am').get_attribute('data-level')=='1'
        gesture(resize,0,-103)
        assert tile('f:am').get_attribute('data-level')=='0'
        b('Siirrä · Vire').press('ArrowUp')
        assert frame.locator('[data-tile]').first.get_attribute('data-tile')=='c:mood'
        c('Kumoa')
        assert frame.locator('[data-tile]').first.get_attribute('data-tile')=='f:am'
        c('Asettelu · Lenkki');c('Keskikoko');c('Käytä')
        c('Valmis')
        p.reload();frame.wait_for()
        assert not p.locator('.move-tile,.size-tile,[inert]').count()
        assert data()['days']=={} and data()['tree']['home']==['read']
        assert frame.locator('[data-tile]').count()==2
        before=data()['tree']['board']
        c('Käynnistä Lenkki');c('Pysäytä Lenkki')
        assert data()['days'][today]['actions']['walk']=='done'
        c('Edellinen päivä')
        slider=frame.get_by_role('slider')
        slider.press('ArrowRight')
        assert 'extra' not in data()['days'][today]
        yesterday=next(key for key in data()['days'] if key<today)
        assert data()['days'][yesterday]['extra']['mood0']==1
        assert not b('Käynnistä Lenkki').count()
        tile('f:am').locator('button').first.click()
        c('Tehty · Luin');c('Takaisin')
        assert data()['days'][yesterday]['actions']['read']=='done'
        assert data()['tree']['board']==before
        frame.evaluate('e=>e.scrollIntoView({block:"center"})')
        snap('board-used')
        c('Muokkaa Tänään-näkymää')
        c('Asettelu · Aamu');c('Suuri');c('Käytä');c('Valmis')
        assert tile('f:am').locator('[role=slider]').count()==1
        tile('f:am').get_by_role('slider').press('ArrowRight')
        assert tile('c:mood').get_by_role('slider').get_attribute('aria-valuenow')=='2'
        snap('board-form')
        c('Muokkaa Tänään-näkymää');c('Asettelu · Aamuni');c('Pura kehys')
        assert not frame.count()
        c('Peruuta muokkaus')
        assert frame.count()
        c('Tavoitteet');c('Muokkaa korttia · Vire')
        check=p.get_by_label('Näytä Tänään-sivulla',exact=True)
        assert check.is_checked()
        check.uncheck();c('Tallenna kortti')
        c('Tänään')
        assert not tile('c:mood').count()
        assert data()['days'][yesterday]['extra']['mood0']==2
        if w>=960:
            c('Tavoitteet');c('Muokkaa taulukkona');c('Näkyvyys')
            c('Näytä Tänään-sivulla · Vire');c('Tallenna muutokset')
            c('Tänään');tile('c:mood').wait_for()
        assert not errors,errors
        print(browser.browser_type.name,'Tänään OK',w,flush=True)
    except Exception:
        print(errors,p.locator('body').inner_text()[:460],flush=True)
        if os.environ.get('TAHTI_SHOTS'):p.screenshot(path=os.environ['TAHTI_SHOTS']+'/today-failure'+str(w)+'.png')
        raise
    finally:p.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.webkit.launch(executable_path=os.environ.get('WEBKIT')) if os.environ.get('WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
        for width in map(int,sys.argv[1:]):exercise(browser,width)
