"""Osion vaihto, pitkät listat ja laskennan päivitys. Vain paikallinen testiaineisto."""
import os, sys
from playwright.sync_api import sync_playwright, expect

def exercise(browser, width):
    mobile=width<680
    page=browser.new_page(viewport={'width':width,'height':568 if width==320 else 844},
        has_touch=mobile,is_mobile=mobile,locale='fi-FI',timezone_id='Europe/Helsinki')
    page.route('https://api.github.com/**',lambda r:r.abort())
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    nav=page.locator('nav[aria-label="Päävalikko"]')
    def tab(name):
        button=nav.get_by_role('button',name=name,exact=True)
        if mobile:button.tap()
        else:button.click()
        expect(button).to_have_attribute('aria-current','page')
        assert page.locator('main').evaluate("e=>getComputedStyle(e).animationName==='none'")
    try:
        page.goto(os.environ['TAHTI_URL'])
        page.locator('.daily-hero').wait_for()
        page.evaluate("""()=>{
          const key='seuranta-v1-mode-personal',s=JSON.parse(localStorage[key])
          const nodes=s.tree.nodes=Array.from({length:80},(_,i)=>({
            id:'q'+i,label:'Mittari '+i,kind:'slider',independent:true,method:'today',goal:10,
            field:{key:'k'+i,label:'Mittari '+i,min:0,max:10,unit:''}
          }))
          s.tree.board={items:nodes.map(({id},i)=>({id:'c:'+id,ref:id,kind:'card',w:i?10:60,h:i?1:2}))}
          s.tree.board.items.unshift({id:'f:am',ref:'am',kind:'form',w:6,h:0})
          for(let offset=0;offset<14;offset++){
            const d=new Date(s.start+'T12:00')
            d.setDate(d.getDate()-offset)
            s.days[d.toLocaleDateString('sv-SE')]={extra:Object.fromEntries(nodes.map((n,i)=>[n.field.key,(2*offset+i+2)%11]))}
          }
          localStorage[key]=JSON.stringify(s)
        }""")
        page.reload()
        last=page.locator('[data-tile="c:q79"] button')
        expect(last).to_be_visible()
        # Switch again before the reports finish. The final choice must win.
        page.evaluate("""async()=>{
          for(const className of ['stats','tree','home','stats','now']){
            const i={now:0,home:1,stats:3,tree:4}[className]
            document.querySelectorAll('nav[aria-label="Päävalikko"]>button')[i].click()
            await Promise.resolve()
            if(!document.querySelector('.'+className+'-page main'))throw Error(className)
            // Check the initial update without a machine-specific time limit.
            if(className==='tree'||className==='stats'){
              const rows=document.querySelectorAll(className==='tree'?'.table-window tbody tr':'.range-summary button')
              if(!rows.length||rows.length>=80)throw Error('Ensimmäiset rivit: '+className+' '+rows.length)
            }
          }
        }""")
        expect(page.locator('main h1')).to_have_text('Nyt')
        expect(page.locator('.correlations,.tile-grid,.library-tools')).to_have_count(0)
        tab('Seurattavat')
        page.get_by_role('button',name='Kortit',exact=True).click()
        expect(page.locator('#goal-q79')).to_be_visible()
        expect(page.locator('#goal-q0 .goal-read>b')).to_have_text('20 p')
        tab('Tilastot')
        expect(page.locator('.range-summary button')).to_have_count(80)
        expect(page.locator('.range-summary button>b').first).to_contain_text('20')
        expect(page.locator('.correlations')).to_be_visible()
        tab('Tänään')
        page.get_by_role('slider',name='Mittari 0',exact=True).press('ArrowRight')
        tab('Tilastot')
        expect(page.locator('.range-summary button>b').first).to_contain_text('30')
        nav.get_by_role('button',name='Edellinen päivä').click()
        expect(page.locator('.range-summary button>b').first).to_contain_text('40')
        tab('Tänään')
        expect(page.locator('[data-tile="f:am"]')).to_be_visible()
        expect(page.get_by_role('slider',name='Mittari 0',exact=True)).to_have_attribute('aria-valuenow','3')
        last.click()
        expect(page.locator('#goal-q79.library-open .branch-main').first).to_be_in_viewport()
        expect(page.locator('#goal-q0 .goal-read>b')).to_have_text('30 p')
        nav.get_by_role('button',name='Nyt',exact=True).press('Enter')
        expect(page.locator('main h1')).to_have_text('Nyt')
        assert page.evaluate('scrollY===0')
        assert not errors,errors
        print(browser.browser_type.name,'alapalkki, 80 korttia ja päivitetyt lukemat OK',width,flush=True)
    finally:
        page.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.webkit.launch(executable_path=os.environ.get('WEBKIT')) if os.environ.get('WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
        for width in map(int,sys.argv[1:]):exercise(browser,width)
        browser.close()
