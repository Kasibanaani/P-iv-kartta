"""Only synthetic local readings. Exercise the same editor in a sheet and the desktop table."""
import os,sys
from playwright.sync_api import sync_playwright

def run(browser,w):
    p=browser.new_page(viewport={'width':w,'height':{320:568,390:844,844:390,568:320}.get(w,850)},locale='fi-FI',timezone_id='Europe/Helsinki',has_touch=w<960,is_mobile=w<960,reduced_motion='reduce')
    p.route('https://api.github.com/**',lambda route:route.abort())
    p.set_default_timeout(15000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    shots=os.environ.get('TAHTI_SHOTS')
    def b(name):return p.get_by_role('button',name=name,exact=True).last
    def c(name):b(name).click()
    def f(name):return p.get_by_label(name,exact=True).last
    def nodes():return p.evaluate("JSON.parse(localStorage.getItem('seuranta-v1-mode-personal')).tree.nodes")
    def check(name):
        if shots:p.screenshot(path=shots+'/'+name+str(w)+'.png')
        over=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll('dialog[open],.sheet-body,.detail-scroll,.scorer,.formula-editor,.scale-fields,.fx-top,nav,.log-scroll,.record-row,.row-card,.row-cell,.time-reading')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not over,(name,over)
        assert not errors,errors
    def dock(name):
        nav=p.locator('.shell>nav')
        nav.get_by_role('button',name=name,exact=True).click()
        if name=='Seurattavat':c('Kortit');b('Uusi kortti').wait_for()
        p.wait_for_timeout(80)
        rect=nav.bounding_box()
        points=nav.locator(':scope > button').evaluate_all("bs=>bs.map(b=>{let r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})")
        print(name, w, rect['width'],rect['height'],points,flush=True)
        if shots:nav.screenshot(path=shots+'/'+name+str(w)+'.png')
        if os.environ.get('OLD_DOCK'):return
        assert abs(points[2][0]-p.evaluate("document.body.clientWidth")/2)<1
        if w>=960:
            assert rect['height']==68
            assert nav.evaluate("""e=>[...e.querySelectorAll('button,input,select')].every(b=>{
                const r=b.getBoundingClientRect(),box=e.getBoundingClientRect()
                return !r.width||r.left>=box.left&&r.right<=box.right&&Math.abs((r.top+r.bottom-box.top-box.bottom)/2)<1&&b.scrollWidth<=b.clientWidth+1})""")
        else:assert rect['height']>=95
        return points
    try:
        p.goto(os.environ['TAHTI_URL'])
        p.locator('.daily-hero').wait_for()
        p.evaluate("""()=>{const key='seuranta-v1-mode-personal';let s=JSON.parse(localStorage[key]);s.prefs.story=true;localStorage[key]=JSON.stringify(s)}""")
        p.reload()
        positions=[dock(name) for name in ('Tänään','Nyt','Tilastot','Seurattavat')]
        if os.environ.get('OLD_DOCK'):return
        if w>=960:
            # Browser grid tracks round to fractions of a CSS pixel.
            assert all(abs(a-b)<.05 for points in positions for xy,ref in zip(points,positions[0],strict=True) for a,b in zip(xy,ref))
        c('Uusi kortti');f('Kortin nimi').fill('Unimäärä')
        c('Numero');f('Yksikkö').fill('h')
        c('Tallenna kortti')
        c('Kirjaa · Unimäärä')
        f('Lukema · Unimäärä').fill('7');f('Lukema · Unimäärä').blur()
        c('Sulje')
        c('Muokkaa korttia · Unimäärä')
        p.get_by_label('Aika (h/min)').last.check()
        f('Askel (min)').fill('0,25 h');f('Askel (min)').blur()
        assert f('Askel (min)').input_value()=='15 min'
        f('Enintään (min)').fill('12 h');f('Enintään (min)').blur()
        assert f('Enintään (min)').input_value()=='12 h'
        f('Näytä täyttöaste').check()
        check('units')
        c('Tallenna kortti')
        node=next(n for n in nodes() if n['label']=='Unimäärä')
        assert node['field']['max']==12 and node['stepSize']==.25
        c('Uusi kirjaus');c('Kaikki kirjattavat')
        reading=f('Lukema · Unimäärä')
        assert reading.input_value()=='7 h',reading.input_value()
        assert reading.get_attribute('data-level')=='true'
        box=reading.bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(x-32,y,steps=4);p.mouse.up()
        assert reading.input_value()=='6 h 30 min',reading.input_value()
        check('time')
        reading.click();reading.fill('0');reading.press('Escape')
        assert reading.input_value()=='6 h 30 min'
        for text in ['8h30','8 h 30 min','8,5H','8:30','510min','510']:
            reading.click();reading.fill(text);reading.press('Enter')
            assert reading.input_value()=='8 h 30 min',reading.input_value()
        reading.click();reading.fill('1h75');reading.press('Enter')
        assert reading.input_value()=='8 h 30 min' and reading.get_attribute('aria-invalid')=='true'
        reading.click();reading.fill('405');reading.press('Enter')
        assert reading.input_value()=='6 h 45 min',reading.input_value()
        c('Takaisin');p.reload()
        c('Uusi kirjaus');c('Kaikki kirjattavat')
        assert reading.input_value()=='6 h 45 min'
        c('Takaisin');c('Seurattavat')
        if b('Kortit').is_visible():c('Kortit')
        c('Uusi kortti')
        f('Kortin nimi').fill('Kävely')
        c('Liukusäädin');f('Aika (h/min)').check();f('Askel (min)').fill('15')
        c('Tallenna kortti')
        c('Uusi kirjaus');c('Kaikki kirjattavat')
        slider=p.get_by_role('slider',name='Kävely')
        slider.press('Home')
        for _ in range(5):slider.press('ArrowRight')
        assert slider.get_attribute('aria-valuetext')=='1 h 15 min',slider.get_attribute('aria-valuetext')
        check('timeslider')
        c('Takaisin');c('Nyt')
        assert not p.locator('.now-item').count()
        p.evaluate("""()=>{const key='seuranta-v1-mode-personal';let s=JSON.parse(localStorage[key])
        s.tree.nodes.find(n=>n.label==='Kävely').repeat='sum'
        const field={unit:'',min:0,max:12,step:1,method:'number',summary:'sum'}
        s.tree.nodes.push({id:'matka',label:'Matka',kind:'slider',independent:true,control:'rows',
          field:{key:'matka',label:'Matka',max:100,unit:'kirjausta'},
          rowSpec:{name:'Matka',countLabel:'Matkat',fields:[
            {...field,id:'a',label:'Matka'},{...field,id:'b',label:'Maksu'},
            {...field,id:'c',label:'Aika',unit:'h',time:true,step:.25,required:true},
            {...field,id:'d',label:'Tauot'}]}})
        localStorage[key]=JSON.stringify(s)}""")
        p.reload()
        c('Uusi kirjaus');c('Kaikki kirjattavat')
        bar=p.locator('.record-bar[data-periods=true]')
        bar.wait_for()
        assert bar.bounding_box()['height']==(60 if w>=960 else 86 if w in (568,844) else 109)
        if w>=960:
            assert bar.evaluate("""e=>[...e.querySelectorAll('button')].every(b=>{
                const r=b.getBoundingClientRect(),box=e.getBoundingClientRect()
                return Math.abs((r.top+r.bottom-box.top-box.bottom)/2)<1&&b.scrollWidth<=b.clientWidth+1})""")
        assert b('Matka · Aika · Tyhjä').is_visible()
        assert not b('Matka · Tauot · Tyhjä').count()
        assert b('Lisää rivi · Matka').is_disabled()
        c('Matka · Aika · Tyhjä')
        p.locator('.row-stepper input').fill('1h15');c('Valmis')
        assert b('Matka · Aika · 1 h 15 min').is_visible()
        c('Lisätiedot · Matka')
        assert b('Matka · Tauot · Tyhjä').is_visible()
        c('Lisää rivi · Matka')
        p.wait_for_function("""()=>Object.values(JSON.parse(localStorage['seuranta-v1-mode-personal']).days)
                      .some(d=>d.rows?.matka?.[0]?.values?.c===1.25)""")
        c('7 päivää');c('Edellinen kirjauspäivä')
        check('periods')
        print(browser.browser_type.name,w,'Aikayksikkö, veto, täyttöaste, uudelleenlataus, alapalkki OK',flush=True)
    except Exception:
        if shots:p.screenshot(path=shots+'/time-error'+str(w)+'.png')
        print(errors,p.locator('body').inner_text()[-580:],flush=True)
        raise
    finally:
        p.close()
with sync_playwright() as pw:
    browser=pw.webkit.launch() if os.environ.get('TIME_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):run(browser,width)
    browser.close()
