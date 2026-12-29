"""Two tabs and an isolated, synthetic personal store. Never contact the vault."""
from playwright.sync_api import sync_playwright
import json,os

def click(page,name):
    page.get_by_role('button',name=name,exact=True).last.click()

def switch(page,name):
    page.locator('header .mode').click()
    click(page,name)
    page.locator('dialog').wait_for(state='detached')

def days(page):
    return page.evaluate("JSON.parse(localStorage.getItem('seuranta-v1-mode-personal')).days")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    ctx=browser.new_context(locale='fi-FI',timezone_id='Europe/Helsinki',reduced_motion='reduce')
    ctx.route('https://api.github.com/**',lambda route:route.abort())
    ctx.set_default_timeout(5000)
    a=ctx.new_page()
    a.goto(os.environ['TAHTI_URL'])
    a.wait_for_function("()=>localStorage.getItem('seuranta-v1-mode-personal')")
    a.evaluate("""()=>{
        const key='seuranta-v1-mode-personal', d=JSON.parse(localStorage.getItem(key))
        d.tree.nodes=[{id:'one',label:'Koe',independent:true,kind:'button',plan:false}]
        d.tree.day=['one']
        localStorage.setItem(key,JSON.stringify(d))
    }""")
    a.reload()
    a.locator('.daily-hero').wait_for()
    b=ctx.new_page()
    b.goto(a.url)
    b.locator('.daily-hero').wait_for()
    switch(a,'Kokeile esimerkkidataa')
    click(b,'Uusi kirjaus');click(b,'Kaikki kirjattavat')
    b.locator('.punch').first.click()
    click(b,'Sulje')
    saved=days(b)
    assert saved
    switch(a,'Siirry omaan seurantaan')
    click(a,'Uusi kirjaus');click(a,'Kaikki kirjattavat')
    assert days(a)==saved
    assert a.locator('.punch').first.get_attribute('aria-pressed')=='true'
    a.reload()
    a.locator('.daily-hero').wait_for()
    assert days(a)==saved
    print('Toisen välilehden kirjaus säilyi tilaa vaihdettaessa ja ladattaessa uudelleen')
    # A temporarily full browser can also leave a valid, unsaved version in memory.
    a.evaluate("""()=>{
        const write=Storage.prototype.setItem
        Storage.prototype.setItem=function(key,value){
            if(key==='seuranta-v1-mode-personal')throw new DOMException('Test','QuotaExceededError')
            write.call(this,key,value)
        }
        window.restore=()=>{Storage.prototype.setItem=write}
    }""")
    click(a,'Uusi kirjaus');click(a,'Kaikki kirjattavat')
    a.locator('.punch').first.click()
    pressed=a.locator('.punch').first.get_attribute('aria-pressed')
    assert pressed!='true'
    click(a,'Sulje')
    a.locator('p[role=alert]').wait_for()
    switch(a,'Kokeile esimerkkidataa')
    a.evaluate("window.restore()")
    b.evaluate("""()=>{
        const key='seuranta-v1-mode-personal', d=JSON.parse(localStorage.getItem(key))
        d.days['2025-01-01']={actions:{one:'done'}}
        localStorage.setItem(key,JSON.stringify(d))
    }""")
    newest=days(b)
    switch(a,'Siirry omaan seurantaan')
    alert=a.locator('p[role=alert]')
    alert.get_by_text('Lataa tiedot',exact=True).wait_for()
    assert 'Toinen välilehti' in alert.inner_text()
    with a.expect_download() as download:
        alert.get_by_text('Lataa tiedot',exact=True).click()
    backup=json.loads(download.value.path().read_text())
    assert backup['days']!=saved and '2025-01-01' not in backup['days']
    assert backup['tree']['nodes'][0]['label']=='Koe'
    click(a,'Uusi kirjaus');click(a,'Kaikki kirjattavat')
    assert a.locator('.punch').first.get_attribute('aria-pressed')==pressed
    assert days(a)==newest
    print('Tallennustilan täyttyessä molemmat versiot säilyivät ja varmuuskopio oli saatavilla')
    browser.close()
