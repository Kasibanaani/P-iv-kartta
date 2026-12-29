"""Two tabs and an isolated, synthetic personal store. Never contact the vault."""
from playwright.sync_api import sync_playwright
import os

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
    click(b,'Uusi kirjaus')
    b.locator('.punch').first.click()
    click(b,'Sulje')
    saved=days(b)
    assert saved
    switch(a,'Siirry omaan seurantaan')
    click(a,'Uusi kirjaus')
    assert days(a)==saved
    assert a.locator('.punch').first.get_attribute('aria-pressed')=='true'
    a.reload()
    a.locator('.daily-hero').wait_for()
    assert days(a)==saved
    print('Toisen välilehden kirjaus säilyi tilaa vaihdettaessa ja ladattaessa uudelleen')
    browser.close()
