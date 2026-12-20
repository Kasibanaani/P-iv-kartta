"""Run with Playwright for Python. No live credentials or network calls."""
import json, sys, os, base64, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
app=Path(__file__).resolve().parents[1]/"index.html"
def pack(d):
    return base64.b64encode(json.dumps(d).encode()).decode()

def test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.set_default_timeout(6500)
    p.on('pageerror',lambda e: (print(e,flush=True),errors.append(str(e))))
    p.route("https://luotsi.test/**", lambda r:r.fulfill(path=app))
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
    p.goto("https://luotsi.test/")
    ev=p.evaluate
    def click(k):
        loc=p.locator('#'+k)
        if w<=820:loc.tap();p.wait_for_timeout(60)
        else:loc.click()
    assert p.locator('[data-node]').count()==5
    assert ev('document.body.scrollWidth <= innerWidth && !document.querySelector("[data-edge] rect")')
    assert ev('boxes.every(b=>b.y*z+ty>50 && (b.y+b.h)*z+ty<innerHeight-62 && b.x*z+tx>=0 && (b.x+b.w)*z+tx<=innerWidth)')
    p.locator('[data-node="n0"]').click(position=dict(x=ev('8*z'),y=ev('45*z')))
    click('edit')
    p.fill('#text','Uusi <teksti> & "sana"')
    p.fill('#details','Selitys');click('sw2');click('ok')
    assert ev('by("n0").tone===2 && by("n0").note==="Selitys"')
    click('undo');assert ev("cur==='demo'");click('redo')
    p.reload();assert ev('by("n0").text.includes("<teksti>")')
    p.locator('[data-node="n0"]').click(position=dict(x=ev('8*z'),y=ev('45*z')))
    click('fork');p.fill('#inline','Jatko');click('qok')
    assert ev('M().nodes.length===6 && M().edges.length===6')
    click('sub');click('ok');click('start')
    p.fill('#inline','Sisällä');p.keyboard.press('Enter')
    assert ev('M().nodes[0].text==="Sisällä"')
    click('back');click('fit')
    click('more');click('source')
    p.fill('#code',p.input_value('#code')+'\nX["Uusi"]\nn4 -->|koe| X')
    click('ok')
    assert ev('by("X").text==="Uusi" && by("n0").note==="Selitys"')
    click('play');assert ev('present');click('exit')
    click('title');click('new');p.fill('#label','Tyhjä');click('ok')
    click('add');p.fill('#inline','A');click('qok')
    click('fork');p.fill('#inline','B');click('qok');click('fit')
    xy=p.locator('[data-node]').first.bounding_box()
    x=xy['x']+xy['width']/2;y=xy['y']+xy['height']/2
    old=ev('M().nodes[0].x');p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+30,y+22,steps=4);p.mouse.up()
    assert ev('M().nodes[0].x')>old
    click('arrange');click('fit')
    p.locator('[data-node]').last.click(position=dict(x=ev('8*z'),y=ev('45*z')))
    x,y,x2,y2=ev("[tx+z*(boxes[1].x+boxes[1].w),ty+z*boxes[1].cy,tx+z*boxes[0].cx,ty+z*boxes[0].cy]")
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x2,y2,steps=6);p.mouse.up()
    assert ev('M().edges[1].fromNode===M().nodes[1].id&&M().edges[1].toNode===M().nodes[0].id&&!M().edges[1].line')
    assert ev('M().edges.length===2')
    click('edit');p.fill('#text','palaa');p.fill('#details','miksi');click('plain');p.mouse.click(3,3)
    assert ev('M().edges[1].line && M().edges[1].toEnd==="none" && mermaid(M()).includes("---") && parseText(mermaid(M()),M()).edges[1].line')
    assert ev('!document.querySelectorAll("[data-edge]")[1].querySelector("[marker-end]")')
    click('edit');click('direct');p.mouse.click(3,3)
    assert ev('!M().edges[1].line && M().edges[1].toEnd==="arrow"')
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


def project_test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.set_default_timeout(6500)
    p.on('pageerror',lambda e: (print(e,e.stack,flush=True),errors.append(str(e))))
    p.route("https://luotsi.test/**", lambda r:r.fulfill(path=app))
    comments=[]
    def chat(r):
        hdr={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST','Access-Control-Allow-Headers':'authorization,content-type'}
        if r.request.method=='OPTIONS':
            return r.fulfill(status=204,headers=hdr)
        assert r.request.headers.get('authorization')=='Bearer team-test'
        if r.request.method=='POST':
            data={'body':r.request.post_data_json['body'],'user':{'login':'Testi'},'created_at':'2026-10-10T12:00Z'}
            comments.append(data)
        elif 'comments' in r.request.url:data=comments
        elif 'issues' in r.request.url:data={'comments':len(comments),'body':'Yhteinen','user':{'login':'Toinen'},'created_at':'2026-10-10T11:00Z'}
        else:data={'private':True}
        r.fulfill(json=data,headers=hdr)
    p.route("https://api.github.com/**",chat)
    p.goto('https://luotsi.test/')
    ev=p.evaluate
    def c(k):
        loc=p.locator('#'+k)
        if w<=820:loc.tap();p.wait_for_timeout(65)
        else:loc.click()
    def out():
        if w<=820:p.touchscreen.tap(3,3);p.wait_for_timeout(200)
        else:p.mouse.click(3,3)
        assert not ev('modal.open'),ev("[$('error').textContent,$('heading').textContent]")
    def fits():
        assert ev("['hub','modal','view'].every(k=>!$(k)||$(k).scrollWidth<=$(k).clientWidth+1)"),ev("['hub','modal','view'].map(k=>[$(k)?.scrollWidth,$(k)?.clientWidth])")
    c('home');fits();c('begin');p.fill('#label','Paja');c('ok')
    c('start');p.fill('#inline','Alustus @Aino @Teemu');p.mouse.click(4,111)
    assert ev("M().nodes[0].text==='Alustus'&&db.people.length===2&&workers(M().nodes[0]).length===2")
    p.mouse.click(*ev('[tx+boxes[0].cx*z,ty+(boxes[0].y+(boxes[0].h-42)/2)*z]'))
    p.fill('#inline','Työpaja');p.keyboard.press('Enter')
    p.mouse.click(*ev('[tx+(boxes[0].x+14)*z,ty+(boxes[0].y+13)*z]'))
    fits()
    tomorrow=ev("plusDay(today(),1)")
    day=ev("plusDay(today(),2)")
    p.fill('#due',day);p.fill('#details','Muistiinpano');p.fill('#duration','45');out()
    assert ev("M().nodes[0].note==='Muistiinpano' && M().nodes[0].dur===45")
    c('note');p.fill('#details','Peru tämä');c('cancel')
    assert ev("M().nodes[0].note==='Muistiinpano'")
    c('home');c('tabteam');c('who0');fits()
    assert 'Työpaja' in p.inner_text('#view')
    c('myCal');fits();c('newSlot')
    c('slotp1');p.fill('#sday',tomorrow);c('recur');c('ok')
    assert ev("db.slots.length===1&&db.slots[0].who.length===2&&db.slots[0].weekly")
    c('tabhome');c('upc0');c('findTime');c('makeSlot');p.fill('#sday',day);c('ok')
    assert 'Projektin slotti' in p.inner_text('#book0')
    c('book0')
    assert ev('M().nodes[0].booking.day')==day
    c('tabteam');c('who0')
    with p.expect_download() as download:c('ics')
    assert 'Työpaja' in download.value.path().read_text()
    c('rowsr0');c('axis');fits()
    p.locator('[data-grab]').first.click()
    p.locator('button[data-day="'+tomorrow+'"]').click()
    assert ev('M().nodes[0].due')==tomorrow and ev('!!conflict(M(),M().nodes[0])')
    c('turn');fits()
    p.locator('[data-grab]').first.click()
    p.locator('button[data-day="'+day+'"]').click()
    assert ev('M().nodes[0].due')==day
    c('boardAgain');p.mouse.click(*ev('[tx+(boxes[0].x+14)*z,ty+(boxes[0].y+13)*z]'));c('room')
    p.fill('#message','Tarkistetaan');c('send')
    assert 'Tarkistetaan' in p.inner_text('#thread')
    c('sharedRoom');p.fill('#issueUrl','https://github.com/esimerkki/testi/issues/4')
    p.fill('#issueKey','team-test');c('linkRoom')
    p.locator('#thread').get_by_text('Yhteinen',exact=False).first.wait_for()
    p.fill('#message','Testiviesti');c('send');p.locator('#thread').get_by_text('Testiviesti',exact=False).first.wait_for()
    assert 'team-test' not in ev('JSON.stringify(localStorage)')
    c('close')
    ev("sel=M().nodes[0].id;draw()")
    c('tick');assert ev('M().nodes[0].done')
    def numeric(label,k,fields):
        c('add');p.fill('#inline',label);c('qdetail');p.select_option('#kind',k)
        for key,v in fields.items():p.fill('#f_'+key,v)
        out()
    numeric('Aikaa','slider',dict(symbol='kesto',value='30'))
    numeric('Kerrottu','formula',dict(formula='=kesto * 2 + valmiit'))
    numeric('Valmis','metric',{})
    assert ev("M().nodes.slice(1).map(calculator(M()))")==['30','61','100 %'],ev("M().nodes.slice(1).map(calculator(M()))")
    assert ev("calculator(M())({kind:'formula',formula:'=JOS(vaiheet>0;valmiit/vaiheet*100;0)'})")== '100'
    c('fit')
    x,y=ev('[tx+z*boxes[1].cx,ty+z*(boxes[1].y+boxes[1].h-22)]')
    # WebKit truncates synthetic fractional coordinates. Aim at the nearest physical CSS pixel.
    p.mouse.click(round(x),round(y))
    assert ev("Math.abs(M().nodes[1].value-50)<=1 && calculator(M())(M().nodes[2])===String(M().nodes[1].value*2+1)")
    c('title');c('project');p.fill('#label','Jatko');c('ok');c('start')
    p.fill('#inline','Toinen @Aino @Teemu');c('qdetail');p.fill('#due',day);p.fill('#duration','45');out()
    assert ev('proposals(M(),M().nodes[0]).map(b=>b.day)')==[tomorrow,tomorrow]
    assert ev("""()=>{
        let m=M(),n=m.nodes[0],s=db.slots[0],d=s.day;
        let v={...s,use:'block',who:[s.who[1]],end:555};
        db.slots.push(v);
        let a=proposals(m,n);
        db.slots.pop();
        s.skip=[d];let empty=!proposals(m,n).length;
        s.skip=[];return a.length===1&&a[0].start===555&&empty
    }""")
    c('home');fits();assert p.locator('#view .project').count()==2
    p.reload();assert ev("!$('hub').hidden&&db.maps.length===2&&M().nodes[0].text==='Toinen'")
    assert ev("db.maps[0].nodes[0].note==='Muistiinpano' && db.maps[0].nodes[0].messages.length===1")

    # A backup from Hahmo is imported as an independent copy. No changes to the old storage.
    assert ev("""async()=>{
        let h=mapOf("Lähtö"),child=mapOf("Ala");
        let a=box('Yksi'),b=box('Kaksi');
        a.child=child.id;
        h.nodes=[a,b];h.edges=[arrow(a.id,b.id)];
        let before=JSON.stringify({db:{version:1,maps:[h,child]}});
        localStorage.setItem('hahmo.v1',before);
        importHahmo();$('fromBrowser').click();await Promise.resolve();
        $('im0').click();
        return M().id!==h.id&&project(M().nodes[0].child).title==='Ala'&&localStorage.getItem('hahmo.v1')===before
    }""")
    assert ev("""()=>{
        options();$('isproject').click();$('convert').click();dismiss();
        let m=M(),[a,b]=m.nodes;
        b.wait=true;
        if(!m.project||!isTask(a)||dependencies(m,b).length!==1)return false;
        m.edges[0].line=true;
        let s=db.slots[0],d=s.day;
        let cycle={...a,kind:'formula',symbol:'testiarvo',formula:'=testiarvo*2'};
        return !dependencies(m,b).length&&slotApplies(s,plusDay(d,7))&&!slotApplies({...s,until:d},plusDay(d,7))&&
               calculator({...m,nodes:[cycle,b]})(cycle)==='#KEHÄ'
    }""")

    assert not errors,errors
    p.close()


with sync_playwright() as pw:
    for engine in os.getenv("BROWSERS","chromium webkit").split():
        opts={}
        if engine=="chromium" and os.getenv("CHROMIUM"):opts['executable_path']=os.environ['CHROMIUM'];opts['args']=['--disable-gpu']
        browser=getattr(pw,engine).launch(**opts)
        for w,h in [(390,844),(320,580),(820,1180),(1280,800),(1440,900)]:
            if os.getenv("WIDTHS") and str(w) not in os.environ["WIDTHS"].split():continue
            if 'project' not in sys.argv:test(browser,w,h)
            if 'map' not in sys.argv and w in [390,320,1280]:project_test(browser,w,h)
            print(engine,w,'OK',flush=True)
        browser.close()
