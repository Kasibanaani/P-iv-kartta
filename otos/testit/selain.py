"""Otos. Testaa erillisessä profiilissa ja sieppaa kaikki verkkopyynnöt."""
import base64
import io
import json
import math
import os
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile
import wave
from playwright.sync_api import sync_playwright

html = (Path(__file__).resolve().parents[1] / 'index.html').read_text()
def speech():
    buf = io.BytesIO()
    with wave.open(buf,'wb') as sound:
        sound.setparams((1,2,16000,0,'NONE',''))
        sound.writeframes(b''.join(struct.pack('<h', int(18000*math.sin(2*math.pi*i*440/16000))
            if 1600 <= i < 7200 or 12000 <= i < 16000 else 0) for i in range(19200)))
    return {'name':'testi.wav','mimeType':'audio/wav','buffer':buf.getvalue()}

def test(browser):
    p=browser.new_page(viewport={'width':1280,'height':800})
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.set_default_timeout(4300)
    ev,click=p.evaluate,lambda name:p.locator('#'+name).click()
    fill=lambda name,value:p.locator('#'+name).fill(str(value))
    def wait(expr):
        for _ in range(70):
            if ev(expr):return
            p.wait_for_timeout(55)
        raise AssertionError((expr,errors,ev('$("error").textContent')))
    files={}
    def request(route):
        req=route.request
        if req.url=='https://local.test/':
            route.fulfill(content_type='text/html',body=html)
            return
        assert req.url.startswith('https://api.github.com/repos/Kasibanaani/vault123/contents/data/otos'),req.url
        name=req.url.split('/')[-1]
        headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,PUT'}
        result={}
        if req.method=='PUT':
            data=req.post_data_json
            if name in files and files[name]['sha']!=data.get('sha'):
                route.fulfill(status=409,json={},headers=headers)
                return
            files[name]=dict(content=data['content'],sha='rev1')
            result={'content':{'sha':'rev1'}}
        elif req.method=='GET':
            result=[dict(name=k) for k in files] if name=='otos' else files[name]
        route.fulfill(json=result,headers=headers)
    p.route('**/*',request)
    p.goto('https://local.test/')
    assert not errors,errors
    assert ev('validate(project).id')=='demo'
    for width,height in [(320,640),(390,844),(820,1180),(1024,768),(1280,720),(1440,900)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_timeout(80)
        assert ev('document.body.scrollWidth <= innerWidth && $("stage").clientWidth > 200 && $("stage").clientHeight > 120'),width
        for button in ['library','pick','play','more','plus','layers','export']:
            r=p.locator('#'+button).bounding_box()
            assert 0<=r['x'] and r['x']+r['width']<=width+1 and r['y']+r['height']<=height+1,(width,button,r)
        click('more');click('direct')
        assert ev('modal.scrollWidth<=modal.clientWidth+1'),width
        click('close')
    print('Koot, valikot ja käynnistys OK',flush=True)
    click('play');wait('t>.12');click('play')
    assert ev('!playing && t>0')
    assert ev('state(project,5).get("city").mat.e !== state(project,5).get("pier").mat.e')
    assert ev('pose(project.camera,6).x===195')
    click('slot0');fill('note','Ilta');click('yes')
    assert ev('project.id!=="demo"&&project.slots[0].text==="Ilta"')
    click('undo'); assert ev('project.slots[0].text!=="Ilta"')
    click('redo');p.reload()
    assert ev('project.slots[0].text==="Ilta"')
    click('layers');click('layer1');click('mark')
    p.locator('#hold').hover();p.mouse.down();wait('t>.3');p.mouse.up();click('endTalk')
    assert ev('current().moves.at(-1).kind==="talk"')
    click('library');click('create');fill('dur','1.4');fill('nm','Piirros');click('yes')
    assert ev('!project.layers.length')
    click('draw')
    def drag(x=0.25,y=0.33,x2=0.55,y2=0.33):
        b=p.locator('#stage').bounding_box()
        def move(x,y,n=1):
            p.mouse.move(b['x']+x*b['width'],b['y']+y*b['height'],steps=n)
        move(x,y);p.mouse.down();move(x2,y2,10);p.mouse.up()
    drag()
    assert ev('current().paths.length===1')
    click('editLayer');fill('blur',33);click('yes')
    assert ev('modal.open && current().blur===0')
    fill('blur',2);click('yes')
    assert ev('current().blur===2')
    assert ev('JSON.parse(brief().split("\\n").at(-1)).layers[0].bounds.w>200')
    click('shape');click('yes');drag(.3,.4,.6,.7)
    assert ev('current().paths.length===2')
    click('erase');p.locator('#stage').click(position={'x':ev('stage.clientWidth*.44'),'y':ev('stage.clientHeight*.54')})
    assert ev('current().paths.length===1')
    click('undo');click('pick')
    click('clock');fill('seconds',.6);click('yes');drag(.45,.55,.55,.55)
    assert ev('current().keys.length===2 && current().keys[1].x>100')
    click('motion');p.select_option('#kind','bend');click('yes')
    click('editLayer');p.check('#hasMouth');fill('mx',530);fill('blur',3);click('yes')
    assert ev('current().mouth[0]===530&&current().blur===3&&current().moves.length===1')
    click('plus');click('newLayer');click('yes')
    click('editLayer');p.select_option('#parent',ev('project.layers[0].id'));click('yes')
    assert ev('state(project,.6).get(sel).mat.e>100')
    assert ev('''()=>{let a=copy(project);a.layers[0].parent=a.layers[1].id;try{validate(a);return false}catch{return true}}''')
    print('Piirto, kumous, liike ja kiinnitys OK',flush=True)
    click('firstSlot');fill('note','Pysähdy');click('yes')
    answer=ev('''()=>({app:"otos-motion",version:1,id:project.id,layers:[{id:project.layers[0].id,moves:[{kind:"sway",hz:1,amount:6,a:0,z:1}]}]})''')
    click('notes0');click('pasteAI');fill('code',json.dumps(answer));click('yes');click('yes')
    assert ev('project.layers[0].moves[0].kind==="sway"&&project.layers[0].paths.length===2')
    click('sync');fill('token','test-key');click('put')
    wait('!modal.open')
    name=next(iter(files))
    saved=json.loads(base64.b64decode(files[name]['content']))
    assert 'test-key' not in str(saved)
    saved['name']='Haettu'
    files[name]={'sha':'rev2','content':base64.b64encode(json.dumps(saved).encode()).decode()}
    p.reload();click('sync');fill('token','test-key');click('put');wait('$("error").textContent.includes("vaihtunut")')
    click('fetch');click('get0');wait('project.name==="Haettu"')
    print('Ohjeet, tekoälyvastaus, Holvin luku, vienti ja ristiriita OK',flush=True)
    with p.expect_file_chooser() as fc:click('firstAudio')
    fc.value.set_files(speech());p.wait_for_selector('#target')
    p.select_option('#target',ev('project.layers[0].id'));click('yes')
    assert ev('project.audio[0].spans.length===2 && mouthLevel(project,project.layers[0].id,.2)>0 && mouthLevel(project,project.layers[0].id,.6)===0')
    click('sound0');click('speech0');click('split')
    assert ev('project.audio[0].spans.length===3')
    click('close');p.reload();wait('buffers.size===1')
    print('Äänitiedosto, tauot, suun ajoitus ja uudelleenavaus OK',flush=True)
    with tempfile.TemporaryDirectory() as folder:
        def save(action):
            with p.expect_download() as job:click(action)
            path=Path(folder)/job.value.suggested_filename
            job.value.save_as(path)
            return path
        click('export');backup=save('backup')
        assert json.loads(backup.read_text())==ev('project')
        click('export');assert save('png').read_bytes()[:4]==b'\x89PNG'
        click('export');click('video')
        if ev('!!$("format")'):
            formats=ev('Array.from($("format").options,o=>o.value)')
            for i,fmt in enumerate(formats):
                if i:click('export');click('video')
                p.select_option('#format',fmt)
                click('yes');p.wait_for_selector('#saveVideo',timeout=12000)
                path=save('saveVideo')
                assert path.stat().st_size>1000
                if shutil.which('ffprobe'):
                    out=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))
                    assert {s['codec_type'] for s in out['streams']}=={'audio','video'}
                    assert any(s.get('width')==1280 for s in out['streams'])
                print('Video',fmt,path.stat().st_size,'tavua',flush=True)
    assert not errors,errors
    p.close()
    pad=browser.new_page(viewport={'width':1024,'height':768},has_touch=True)
    pad.route('**/*',request)
    pad.on('pageerror',lambda e: errors.append(str(e)))
    pad.goto('https://local.test/')
    pad.tap('#draw')
    rect=pad.locator('#stage').bounding_box()
    pad.touchscreen.tap(rect['x']+200,rect['y']+100)
    assert pad.evaluate('current().paths.length===1')
    pad.evaluate('''() => {
     const opts={bubbles:true,clientX:240,clientY:180,pointerType:'pen',pointerId:45,button:0,pressure:.6};
     const capture=stage.setPointerCapture;
     stage.setPointerCapture=()=>{};
     stage.dispatchEvent(new PointerEvent('pointerdown',opts));
     stage.dispatchEvent(new PointerEvent('pointermove',{...opts,clientX:300,clientY:200}));
     stage.dispatchEvent(new PointerEvent('pointerup',opts));
     stage.setPointerCapture=capture;
    }''')
    assert pad.evaluate('current().paths.length===2')
    assert not errors,errors
    print('Kosketus ja simuloitu kynä OK')
    pad.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if os.environ.get('WEBKIT') else pw.chromium.launch(executable_path=shutil.which('chromium'))
    test(browser)
    browser.close()
