"""Only synthetic sample data in fresh browser contexts, no live synchronization."""
import os,sys
from playwright.sync_api import sync_playwright

key='tahti:v1:theme'
def click(name):
    p.get_by_role('button',name=name,exact=True).last.click()

def choose(name):
    p.locator('.theme-options label').filter(has_text=name).click()
    assert p.get_by_role('radio',name=name,exact=True).is_checked()

def verify_icons():
    assert p.evaluate("""async()=>{
        for(const [rel,size] of [['icon',44],['apple-touch-icon',180]]){
            const image=new Image()
            image.src=document.querySelector('link[rel="'+rel+'"]').href
            await image.decode()
            if(image.naturalWidth!==size || image.naturalHeight!==size)return false
        }
        return true
    }""")

def verify(theme):
    p.wait_for_function("""id=>getComputedStyle(document.querySelector('.hero-art'))
        .backgroundImage.includes('/teemat/'+id+'.webp')""",arg=theme)
    assert p.evaluate("""id=>id==='aamu'
        ?!document.documentElement.dataset.theme
        :getComputedStyle(document.querySelector('#root'),'::before').backgroundImage.includes(id+'.webp')""",theme)
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    mark=p.locator('.brand svg')
    assert mark.is_visible()
    assert not mark.locator('.tahti-tile').is_visible()
    assert p.locator('.brand').evaluate("""e=>e.getBoundingClientRect().right<=
        document.querySelector('.utilities').getBoundingClientRect().left""")
    color=mark.locator('.tahti-vein').evaluate('e=>getComputedStyle(e).stroke')
    assert color==colors.setdefault(theme,color)
    assert len(set(colors.values()))==len(colors)
    assert not errors,errors

with sync_playwright() as pw:
    browser=(pw.webkit.launch(executable_path=os.environ['WEBKIT']) if os.environ.get('WEBKIT')
        else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium')))
    for width in map(int,sys.argv[1:]):
        p=browser.new_page(viewport={'width':width,'height':844},has_touch=width<960,
            locale='fi-FI',timezone_id='Europe/Helsinki',reduced_motion='reduce')
        p.set_default_timeout(20000 if browser.browser_type.name=='webkit' else 6500)
        p.route('https://api.github.com/**',lambda r:r.abort())
        p.add_init_script("localStorage.setItem('seuranta-v1-mode','sample')")
        errors=[]
        colors={}
        p.on('pageerror',lambda error:errors.append(str(error)))
        p.goto(os.environ['TAHTI_URL'])
        verify('aamu')
        verify_icons()
        before=p.locator('.hero-art').evaluate('e=>getComputedStyle(e).backgroundImage')
        sample="localStorage.getItem('seuranta-v1-mode-sample')"
        p.wait_for_function('()=>'+sample)
        data=p.evaluate(sample)
        click('Asetukset')
        assert p.get_by_role('radio',name='Alkuperäinen').is_checked()
        for name,id in [('Iltarusko','rusko'),('Revontulet','revontulet'),('Havu','havu')]:
            choose(name)
            verify(id)
            assert p.evaluate("document.querySelector('.sheet-body').scrollWidth<=document.querySelector('.sheet-body').clientWidth+1")
        click('Sulje')
        assert p.evaluate(sample)==data
        click('Tilastot');click('Päiväkirja')
        assert p.locator('.journal').count()==7
        click('Näytä aiempia kirjauksia')
        assert p.locator('.journal').count()==14
        p.get_by_label('Päiväkirjan kortit').select_option(label='Uni')
        assert p.locator('.journal').count()==14
        assert not p.locator('.journal').get_by_text('Liikunta',exact=True).count()
        p.reload()
        verify('havu')
        assert p.evaluate("""()=>performance.getEntriesByType('resource')
            .filter(e=>e.name.endsWith('.webp')).every(e=>e.name.endsWith('havu.webp'))""")
        click('Uusi kirjaus')
        click('Lomakkeet')
        p.locator('.form-list').get_by_role('button',name='Aamu',exact=True).click()
        slider=p.locator('dialog .glow').nth(1)
        slider.press('Home')
        slider.press('ArrowRight')
        value=slider.get_attribute('aria-valuenow')
        click('Sulje')
        click('Asetukset')
        choose('Alkuperäinen')
        click('Sulje')
        p.reload()
        verify('aamu')
        assert p.locator('.hero-art').evaluate('e=>getComputedStyle(e).backgroundImage')==before
        click('Uusi kirjaus')
        click('Lomakkeet')
        p.locator('.form-list').get_by_role('button',name='Aamu',exact=True).click()
        assert slider.get_attribute('aria-valuenow')==value
        click('Sulje')
        if width==390:
            p.evaluate("key=>localStorage.setItem(key,'unknown')",key)
            p.reload()
            verify('aamu')
            p.evaluate("""key=>{
                const write=Storage.prototype.setItem
                Storage.prototype.setItem=function(k,v){
                    if(k===key)throw new DOMException('Test', 'QuotaExceededError')
                    write.call(this,k,v)
                }
            }""",key)
            click('Asetukset')
            choose('Havu')
            p.locator('.themes [role=status]').wait_for()
            verify('havu')
            assert not p.locator('[role=alert]').count()
        assert not errors,errors
        print('Ulkoasu, logo, kuvakkeet ja tallennus OK',width,flush=True)
        p.close()
    browser.close()
