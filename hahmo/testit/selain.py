"""Run with Playwright for Python. No live credentials or network calls."""
import json, os, base64, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
app=Path(__file__).resolve().parents[1]/"index.html"
def pack(d):
    return base64.b64encode(json.dumps(d).encode()).decode()

def test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.set_default_timeout(3000)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("https://hahmo.test/**", lambda r:r.fulfill(path=app))
    state={'sha':'abc','doc':{'version':1,'maps':[{'id':'one','title':'Pää','nodes':[{'id':'a','type':'text','x':0,'y':0,'width':200,'height':100,'text':'Ääkköset'}],'edges':[]}]}}
    def gh(r):
        if r.request.method=='OPTIONS':
            return r.fulfill(status=204,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,PUT','Access-Control-Allow-Headers':'*'})
        if r.request.method=='GET':
            data={'sha':state['sha'],'content':pack(state['doc'])}
        else:
            body=r.request.post_data_json
            assert body['sha']==state['sha']
            state['doc']=json.loads(base64.b64decode(body['content']))
            state['sha']+='x'
            data={'content':{'sha':state['sha']}}
        r.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'})
    p.route("https://api.github.com/**",gh)
    p.goto("https://hahmo.test/")
    ev=p.evaluate
    def click(k):
        loc=p.locator('#'+k)
        if w<=820:loc.tap();p.wait_for_timeout(100)
        else:loc.click()
    assert p.locator('[data-node]').count()==5
    assert ev('document.body.scrollWidth <= innerWidth && !document.querySelector("[data-edge] rect")')
    assert ev('boxes.every(b=>b.y*z+ty>50 && (b.y+b.h)*z+ty<innerHeight-62 && b.x*z+tx>=0 && (b.x+b.w)*z+tx<=innerWidth)')
    p.locator('[data-node="n0"]').click()
    click('edit')
    p.fill('#text','Uusi <teksti> & "sana"')
    p.fill('#details','Selitys');click('sw2');click('ok')
    assert ev('by("n0").tone===2 && by("n0").note==="Selitys"')
    click('undo');assert ev("cur==='demo'");click('redo')
    p.reload();assert ev('by("n0").text.includes("<teksti>")')
    p.locator('[data-node="n0"]').click()
    click('fork');p.fill('#text','Jatko');click('ok')
    assert ev('M().nodes.length===6 && M().edges.length===6')
    click('sub');click('ok');click('start')
    p.fill('#text','Sisällä');p.keyboard.press('Enter')
    assert ev('M().nodes[0].text==="Sisällä"')
    click('back');click('fit')
    click('more');click('source')
    p.fill('#code',p.input_value('#code')+'\nX["Uusi"]\nn4 -->|koe| X')
    click('ok')
    assert ev('by("X").text==="Uusi" && by("n0").note==="Selitys"')
    click('play');assert ev('present');click('exit')
    click('maps');click('new');p.fill('#label','Tyhjä');click('ok')
    click('add');p.fill('#text','A');click('ok')
    click('fork');p.fill('#text','B');click('ok');click('fit')
    xy=p.locator('[data-node]').first.bounding_box()
    x=xy['x']+xy['width']/2;y=xy['y']+xy['height']/2
    old=ev('M().nodes[0].x');p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+30,y+22,steps=4);p.mouse.up()
    assert ev('M().nodes[0].x')>old
    click('arrange');click('fit')
    p.locator('[data-node]').last.click()
    click('connect');p.locator('[data-node]').first.click()
    assert ev('M().edges.length===2')
    click('edit');p.fill('#text','palaa');p.fill('#details','miksi');click('ok')
    assert ev('M().edges[1].note==="miksi"')
    click('del');click('yes');click('undo')
    assert ev('M().edges.length===2')
    click('more');click('export')
    with tempfile.TemporaryDirectory() as td:
        for i in ['svg','png','canvasFile']:
            with p.expect_download(timeout=6000) as d: click(i)
            f=Path(td)/i
            d.value.save_as(f)
            assert f.stat().st_size>100
            if i=='png':assert f.read_bytes().startswith(b'\x89PNG')
    click('close');click('more');click('backup')
    p.fill('#code','{}');click('paste');assert p.inner_text('#error')
    click('close');click('sync')
    # fill() would force focus and mask a cancelled pointerdown.
    assert ev('document.activeElement.id')=='token'
    p.locator('#close').focus()
    click('token')
    assert ev('document.activeElement.id')=='token'
    p.keyboard.type('dummy-dev-key')
    assert p.input_value('#token')=='dummy-dev-key'
    click('saveKey')
    click('take');assert ev('M().title==="Pää" && db.maps.length===4')
    click('sync');p.locator('#sync:enabled').wait_for()
    assert len(state['doc']['maps'])==4
    state['sha']='xyz';state['doc']['maps'][0]['nodes'][0]['text']='Muutos'
    click('sync');click('take');assert ev('by("a").text==="Muutos"')
    click('more');click('backup')
    assert 'dummy-dev-key' not in p.input_value('#code')
    click('paste');assert ev('db.maps.length===8')
    assert not errors,errors
    p.close()

with sync_playwright() as pw:
    for engine in os.getenv("BROWSERS","chromium webkit").split():
        opts={}
        if engine=="chromium" and os.getenv("CHROMIUM"):opts['executable_path']=os.environ['CHROMIUM']
        browser=getattr(pw,engine).launch(**opts)
        for w,h in [(390,844),(320,580),(820,1180),(1280,800),(1440,900)]:
            test(browser,w,h)
            print(engine,w,'OK',flush=True)
        browser.close()
