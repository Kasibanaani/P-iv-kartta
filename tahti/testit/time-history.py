"""Synthetic time history through the primary grid editor, quick entry and backup."""
import json,os,sys
from playwright.sync_api import sync_playwright,expect

def run(browser,w):
    mobile=w<960
    ctx=browser.new_context(viewport={'width':w,'height':{320:568,390:844,844:390}.get(w,850)},
        is_mobile=mobile,has_touch=mobile,locale='fi-FI',timezone_id='Europe/Helsinki',reduced_motion='reduce')
    ctx.route('https://api.github.com/**',lambda r:r.abort())
    p=ctx.new_page()
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def click(name):
        b=p.get_by_role('button',name=name,exact=True).first
        b.tap() if mobile else b.click()
    def data():return p.evaluate("JSON.parse(localStorage['seuranta-v1-mode-personal'])")
    def node():return next(n for n in data()['tree']['nodes'] if n['label']=='Projekti')
    def field(name):return p.locator('dialog.entry-dialog[open]').get_by_label(name,exact=True)
    def log():
        click('Uusi kirjaus')
        click('Kaikki kirjattavat')
        return p.get_by_label('Lukema · Projekti',exact=True)
    def edit():
        click('Seurattavat')
        click('Avaa kortti · Projekti')
        click('Muokkaa kirjausta · Projekti')
    try:
        p.goto(os.environ['TAHTI_URL'])
        click('Seurattavat')
        click('Uusi kortti')
        p.get_by_label('Kortin nimi',exact=True).fill('Projekti')
        click('Numero')
        click('Muokkaa kirjausta · Projekti')
        field('Yksikkö').fill('h')
        field('Enintään').fill('10')
        field('Askel (h)').fill('0.25')
        click('Valmis')
        click('Tänään')
        reading=log()
        click('Edellinen kirjauspäivä')
        reading.fill('2')
        reading.blur()
        click('Takaisin')
        original=node()
        key=original['field']['key']
        old=data()['days']
        assert [d['extra'][key] for d in old.values() if key in d.get('extra',{})]==[2]
        # Simulate an existing configuration with a two-day mean and a formula referring to the card.
        formula=p.evaluate("""()=>{const key='seuranta-v1-mode-personal',s=JSON.parse(localStorage[key])
          const n=s.tree.nodes.find(n=>n.label==='Projekti')
          Object.assign(n,{goal:3,method:'mean',period:2})
          const calc={label:'Tupla',format:'number',method:'formula',formula:'A * 2',min:0,max:20,unit:'',
            inputs:[{source:n.id,name:'A',period:2,method:'mean',low:0,high:10,weight:100,lag:0,invert:false}]}
          s.tree.nodes.push({id:'twice',kind:'group',independent:true,label:calc.label,
            field:{key:'virtual-twice',unit:'',max:20,label:calc.label},calc})
          localStorage[key]=JSON.stringify(s)
          return calc}""")
        p.reload()
        edit()
        expect(field('Yksikkö')).to_have_value('h')
        expect(field('Yksikkö')).not_to_be_editable()
        assert not p.locator('dialog.entry-dialog .line').evaluate_all('els=>els.some(e=>e.scrollWidth>e.clientWidth+1)')
        field('Aika (h/min)').check()
        expect(field('Enintään (min)')).to_have_value('10 h')
        expect(field('Askel (min)')).to_have_value('15 min')
        click('Peruuta')
        assert not node()['field'].get('time')
        click('Muokkaa kirjausta · Projekti')
        field('Aika (h/min)').check()
        click('Valmis')
        click('Tänään')
        after=node()
        assert (after['id'],after['field']['key'])==(original['id'],key)
        assert after['field']['unit']=='h' and after['field']['time']
        assert (after['goal'],after['period'],after['stepSize'],after['field']['max'])==(3,2,.25,10)
        assert data()['days']==old
        reading=log()
        click('Edellinen kirjauspäivä')
        expect(reading).to_have_value('2 h')
        click('Seuraava kirjauspäivä')
        reading.fill('90')
        reading.press('Enter')
        expect(reading).to_have_value('1 h 30 min')
        click('Takaisin')
        click('Asetukset')
        click('Varmuuskopiot ja tuonti')
        with p.expect_download() as download:click('Lataa JSON-varmuuskopio')
        contents=download.value.path().read_bytes()
        exported=json.loads(contents)
        assert next(n['calc'] for n in exported['tree']['nodes'] if n['id']=='twice')==formula
        assert sorted(d['extra'][key] for d in exported['days'].values() if key in d.get('extra',{}))==[1.5,2]
        p.locator('input[type=file]').set_input_files({'name':'test.json','mimeType':'application/json','buffer':contents})
        click('Vahvista tuonti')
        p.reload()
        reading=log()
        expect(reading).to_have_value('1 h 30 min')
        click('Edellinen kirjauspäivä')
        expect(reading).to_have_value('2 h')
        click('Takaisin')
        edit()
        field('Aika (h/min)').uncheck()
        expect(field('Yksikkö')).not_to_be_editable()
        field('Aika (h/min)').check()
        click('Valmis')
        assert data()['days']==exported['days'] and not errors,errors
        p.locator('.entry-kind summary').click()
        click('Ajanotto')
        assert node()['field']['key']==key and node()['field']['unit']=='h'
        assert node()['field']['time'] and node()['goal']==3
        p.locator('.entry-kind summary').click()
        click('Numero')
        assert node()['field']['unit']=='h' and node()['stepSize']==.25
        assert data()['days']==exported['days'] and not errors,errors
        print(browser.browser_type.name,w,'Aikahistoria, kaavaviite, vienti ja tuonti OK',flush=True)
    except Exception:
        if os.environ.get('TAHTI_SHOTS'):p.screenshot(path=os.environ['TAHTI_SHOTS']+'/history-error'+str(w)+'.png')
        print(errors,p.locator('body').inner_text()[-580:],flush=True)
        raise
    finally:ctx.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if os.environ.get('TIME_WEBKIT') else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for w in map(int,sys.argv[1:]):run(browser,w)
    browser.close()
