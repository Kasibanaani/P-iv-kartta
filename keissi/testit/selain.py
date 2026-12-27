"""Run with Playwright for Python. No live credentials or network calls."""
import json, sys, os, base64, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
app=Path(__file__).resolve().parents[1]/"index.html"
def wait_js(page,expr):
    for _ in range(150):
        if page.evaluate(expr):return
        page.wait_for_timeout(40)
    raise AssertionError(expr)

def reload_app(page):
    page.evaluate("localQueue")
    page.reload()
    page.evaluate("keissiReady")

def pack(d):
    return base64.b64encode(json.dumps(d).encode()).decode()

def open_tools(page):
    if page.is_visible('#wsToolsButton') and not page.is_visible('#dock'):
        page.click('#wsToolsButton')

def dock_action(page,key):
    open_tools(page)
    trigger=page.locator('#dockMore')
    if trigger.is_visible():
        (trigger.tap if page.evaluate("matchMedia('(pointer:coarse)').matches") else trigger.click)()
    page.click('#'+key)

def standalone_map(page):
    # These tests use absolute map coordinates or the full-screen toolbar.
    page.add_init_script("if(innerWidth>=980)localStorage.setItem('luotsi:launch','map')")

def test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.set_default_timeout(14000)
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
    standalone_map(p)
    p.goto("https://luotsi.test/")
    p.evaluate("keissiReady")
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
    p.fill('#details','Selitys');click('kTone');click('sw2');click('close')
    assert ev('by("n0").tone===2 && by("n0").note==="Selitys"')
    click('undo');assert ev("cur==='demo'");click('redo')
    reload_app(p);assert ev('by("n0").text.includes("<teksti>")')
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
    dock_action(p,'play');assert ev("modal.open&&!!$('approve')");click('cancel')
    click('more');click('deck');p.locator('#content summary').click()
    click('freeShow');assert ev('present');click('exit')
    click('maps');click('project');p.fill('#label','Tyhjä');click('ok')
    click('add');p.fill('#inline','A');click('qok')
    click('fork');p.fill('#inline','B');click('qok');click('fit')
    xy=p.locator('[data-node]').first.bounding_box()
    x=xy['x']+xy['width']/2;y=xy['y']+xy['height']/2
    old=ev('M().placements[0].x');p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+30,y+22,steps=4);p.mouse.up()
    assert ev('M().placements[0].x')>old
    dock_action(p,'arrange');click('vert');click('fit')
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
    click('del');click('undo')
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
    click('take');p.locator('#take').wait_for(state='hidden');assert ev('M().title==="Pää" && db.maps.length===4')
    click('sync');p.locator('#sync:enabled').wait_for()
    assert len(state['doc']['maps'])==4
    state['sha']='xyz';state['doc']['maps'][0]['nodes'][0]['text']='Muutos'
    click('sync');wait_js(p,'!busy&&!remote&&by("a").text==="Muutos"')
    click('more');click('backup')
    assert 'dummy-dev-key' not in p.input_value('#code')
    p.select_option('#importMode','copy');click('paste');assert ev('db.maps.length===8')
    assert not errors,errors
    p.close()


def project_test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.set_default_timeout(14000)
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
    p.evaluate("keissiReady")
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
    def overview():
        if w>=980:
            if not ev('wsSplit'):c('home')
            c('wsHub')
        else:c('home')
    overview();fits();c('begin');p.fill('#label','Paja');c('ok')
    if w>=980:ev('wsToggle(false)')  # Legacy map coordinates in this fixture.
    c('start');p.fill('#inline','Alustus @Aino @Teemu');p.mouse.click(4,111)
    assert ev("M().nodes[0].text==='Alustus'&&db.people.length===2&&workers(M().nodes[0]).length===2")
    p.mouse.click(*ev('[tx+boxes[0].cx*z,ty+(boxes[0].y+(boxes[0].h-42)/2)*z]'))
    p.fill('#inline','Työpaja');p.keyboard.press('Enter')
    p.mouse.click(*ev('[tx+(boxes[0].x+14)*z,ty+(boxes[0].y+13)*z]'))
    fits()
    tomorrow=ev("plusDay(today(),1)")
    day=ev("plusDay(today(),2)")
    p.check('#nTask');p.click('#kTime > summary');p.select_option('#workmode','joint');p.fill('#due',day);c('kMore');p.click('.qNotes summary');p.fill('#details','Muistiinpano');p.fill('#duration','45');out()
    assert ev("M().nodes[0].note==='Muistiinpano' && M().nodes[0].dur===45")
    c('note');p.fill('#details','Peru tämä');c('cancel')
    assert ev("M().nodes[0].note==='Muistiinpano'")
    overview();c('tabteam');c('who0');fits()
    assert 'Työpaja' in p.inner_text('#view')
    c('myCal');fits();c('newSlot')
    c('slotp1');p.fill('#sday',tomorrow);c('recur');c('ok')
    assert ev("db.slots.length===1&&db.slots[0].who.length===2&&db.slots[0].weekly")
    c('tabhome');c('upc0');p.click('#kTime > summary');c('findTime');c('makeSlot');p.fill('#sday',day);c('ok')
    assert 'Projektin slotti' in p.inner_text('#book0')
    c('book0')
    assert ev('M().nodes[0].booking.day')==day
    c('tabteam');c('who0')
    with p.expect_download() as download:c('ics')
    assert 'Työpaja' in download.value.path().read_text()
    c('phaseJump0')
    if w>=980:ev('wsToggle(false)')  # Legacy map coordinates in this fixture.
    c('axis');fits()
    p.locator('[data-grab]').first.click()
    p.locator('button[data-day="'+tomorrow+'"]').click()
    assert ev('M().nodes[0].due')==day and ev('!conflict(M(),M().nodes[0])')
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
        c('add');p.fill('#inline',label);c('qdetail');ev('k=>{let id=sel;dismiss();by(id).kind=k;details(id)}',k)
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
    c('maps');c('project');p.fill('#label','Jatko');c('ok');c('start')
    p.fill('#inline','Toinen @Aino @Teemu');c('qdetail');p.check('#nTask');p.click('#kTime > summary');p.select_option('#workmode','joint');p.fill('#due',day);p.fill('#duration','45');out()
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
    overview();fits();assert p.locator('#view .project').count()==2
    reload_app(p);assert ev("(innerWidth>=980?wsSplit:!$('hub').hidden)&&db.maps.length===2&&M().nodes[0].text==='Toinen'")
    assert ev("db.maps[0].nodes[0].note==='Muistiinpano' && db.maps[0].nodes[0].messages.length===1")

    # A backup from Hahmo is imported as an independent copy. No changes to the old storage.
    assert ev("""async()=>{
        let h=mapOf("Lähtö"),child=mapOf("Ala");
        let a=box('Yksi'),b=box('Kaksi');
        a.child=child.id;
        delete h.placements;delete child.placements;h.nodes=[a,b];h.edges=[arrow(a.id,b.id)];
        let before=JSON.stringify({db:{version:1,maps:[h,child]}});
        localStorage.setItem('hahmo.v1',before);
        importHahmo();$('fromBrowser').click();await Promise.resolve();
        $('im0').click();
        return M().id!==h.id&&project(M().nodes[0].child).title==='Ala'&&localStorage.getItem('hahmo.v1')===before
    }""")
    assert ev("""()=>{
        options();$('convert').click();dismiss();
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



def keissi_test(browser,w,h):
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("https://keissi.test/**", lambda r:r.fulfill(path=app))
    standalone_map(p)
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    p.set_default_timeout(12000)
    ev=p.evaluate
    ev("""()=>{
        let m=mapOf('Kokeilu');
        m.features=Object.keys(optionsList);m.project=true;
        let a=box('Alku'),b=box('Työ'),c=box('Loppu');
        [a,b,c].forEach((v,i)=>insertBox(m,Object.assign(v,{kind:'task',dur:45,mode:'free',x:i*400,y:0})));
        m.edges=[arrow(a.id,b.id),arrow(b.id,c.id)];
        db.maps=[m];go(m.id);draw(true);
    }""")
    p.keyboard.down('Shift')
    assert ev("hot() && document.querySelectorAll('[data-act=del]').length===5")
    def edge(cmd):
        x,y=ev("""cmd=>{let b=document.querySelector('[data-id="'+M().edges[0].id+'"][data-act="'+cmd+'"]').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]}""",cmd)
        p.mouse.click(x,y)
    edge('reverse');assert ev("M().edges[0].fromNode===M().nodes[1].id")
    edge('reverse');edge('dash');assert ev("M().edges[0].dash")
    edge('line');assert ev("M().edges[0].line")
    edge('line')
    old=ev('boxes.map(n=>[n.x,n.y])')
    edge('del')
    assert ev('M().edges.length')==1 and old==ev('boxes.map(n=>[n.x,n.y])')
    p.keyboard.up('Shift')
    ev("trashMenu();$('restore0').click()")
    assert ev("M().edges.length===2&&!hot()&&M().trash.length===0")
    def drag(x,y,u,v):
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(u,v,steps=3);p.mouse.up()
    p.keyboard.down('Shift')
    drag(*ev("[tx+z*28,ty-32,tx+z*528,ty+z*100]"))
    p.keyboard.up('Shift')
    assert ev('selection.size')==2
    drag(*ev('[tx+z*75,ty+z*48,tx+z*75,ty+z*48+30]'))
    assert ev('M().placements[0].y===M().placements[1].y&&M().placements[1].y>0&&M().placements[2].y===0')
    ev("""()=>{
    $('batchFrame').click();$('fname').value='Ensimmäinen';$('ok').click();
    let f=M().frames[0];frameEdit(f);$('fold').click();$('ok').click()
    }""")
    assert ev("boxes.length===1 && links.length===1")
    ev("frameEdit(M().frames[0]);$('fold').click();$('ok').click()")
    assert ev("boxes.length===3")
    ev("go(cur);roster();$('addMembers').value='Aino, Teemu';$('ok').click()")
    ev("""()=>{
    let [a,b,c]=M().nodes;
    startInline(a.id);$('inline').value='Alku @kaikki';finishInline();
    selection=new Set([b.id,c.id]);draw();batchPeople();$('allBatch').click();$('ok').click();
    }""")
    assert ev("M().nodes.every(n=>n.people.length===2&&n.all)&&db.people.length===2")
    ev("details(M().nodes[0].id);$('text').focus()")
    p.keyboard.down('Shift');assert ev("!hot()");p.keyboard.up('Shift')
    ev("""()=>{
    $('workmode').value='solo';$('workmode').dispatchEvent(new Event('change'));
    $('due').value=plusDay(today(),3);dismiss();
    }""")
    ev("""()=>{
    let [a,b,c]=M().nodes;
    M().edges.forEach(e=>e.rel='before');
    c.due=plusDay(today(),4);
    let [one,two]=workers(a);
    function save(id,day,time){
      suggest(a.id,today(),8,id);$('manualDay').value=plusDay(today(),day);$('manualTime').value=time;$('manualBook').click()
    }
    save(one,2,'10:00');save(two,2,'13:00')
    }""")
    assert ev("M().nodes[0].times.length===2&&records(db.people[1].id)[0].n.booking.start===780")
    assert ev("""()=>{
    let [a,b,c]=M().nodes;
    if(!scheduleIssue({...M(),edges:[...M().edges,{...arrow(c.id,a.id),rel:'before'}]}))return false;
    if(guard(M(),mm=>mm.nodes[0].due=plusDay(today(),5)))return false;
    if(guard(M(),mm=>{mm.nodes[0].due=plusDay(today(),2);mm.nodes[2].booking={day:plusDay(today(),2),start:800}}))return false;
    if(!guard(M(),mm=>{mm.nodes[0].due=plusDay(today(),2);mm.nodes[2].booking={day:plusDay(today(),2),start:825}}))return false;
    details(a.id);$('ready0').click();dismiss();return !M().nodes[0].done && M().nodes[0].finished.length===1
    }""")
    ev("""()=>{
      captureSlide();$('ok').click();zoom(z*2);captureSlide();$('ok').click();show(true)
    }""")
    assert ev('present && slideNo===0')
    p.keyboard.press('ArrowRight');assert ev('slideNo===1')
    ev("camera(1,false)");assert ev("Math.abs(W()/z-slides()[1].w)<.001")
    p.keyboard.press('Escape');assert ev("!present")
    ev("""()=>{
      let m=M(),child=mapOf('Alikartta');db.maps.push(child);m.nodes[1].child=child.id;
      m.nodes[1].mode='joint';m.nodes[1].messages=[{date:'2026-01-01',body:'yksityinen'}];m.nodes[1].done=true;
      saveModel();$('ok').click();useModel(db.templates[0]);$('label').value='Toinen projekti';$('ok').click()
    }""")
    assert ev("""()=>{
      let m=M(),v=m.nodes[1],t=db.templates[0];
      if(!(m.title==='Toinen projekti'&&db.maps.length===4&&m.id!==t.maps[0].id&&m.frames.length===1&&m.slides.length===2&&v.child!==db.maps[0].nodes[1].child&&project(v.child).title==='Alikartta'&&v.mode==='joint'&&!v.messages&&!v.done&&!m.nodes[0].times&&!m.nodes[0].finished&&m.nodes[0].mode==='solo'))return false;
      v.text='Muutos';return t.maps[0].nodes[1].text==='Työ'&&db.maps[0].nodes[1].text==='Työ'&&check(copy(db)).templates.length===1
    }""")
    ev("persist()");reload_app(p)
    assert ev("!corrupt&&db.templates.length===1&&db.maps.length===4")
    # A user-placed obstacle must not hide a connection. Respect locks in every layout.
    ev("""()=>{
        let m=mapOf('Reititys ja asetukset');
        m.project=true;m.features=Object.keys(optionsList);
        let a=box('A'),b=box('B'),c=box('C');
        b.x=398;c.x=796;[a,b,c].forEach(n=>insertBox(m,n));
        m.edges=[arrow(a.id,c.id)];db.maps.push(m);go(m.id)
    }""")
    assert ev("""()=>{
        let v=boxes[1],l=links[0];
        return l.p.slice(1).every(([x,y],i)=>{
          let [a,b]=l.p[i];return Math.max(x,a)<=v.x||Math.min(x,a)>=v.x+v.w||Math.max(y,b)<=v.y||Math.min(y,b)>=v.y+v.h
        })
    }""")
    p.keyboard.down('Shift')
    drag(*ev("""()=>{
        let r=document.querySelector('[data-size=xy]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.x+r.width/2+z*48,r.y+r.height/2+z*45]
    }"""))
    p.keyboard.up('Shift')
    assert ev('M().placements[0].width>275&&M().placements[0].height>120')
    assert ev("""()=>{
        let n=M().nodes[1],p=placeBy(n.id),x=p.x,y=p.y;act('shape',[n.id]);act('lock',[n.id]);
        for(let kind of ['vert','horiz','round']){
          arrange(kind);if(p.x!==x||p.y!==y||!p.locked||n.shape!==1)return false
        }
        let m=M(),a=m.nodes[0],c=m.nodes[2];act('lock',[n.id]);act('del',[a.id]);trashMenu();$('restore0').click();
        return M().edges.length===1&&M().nodes.length===3&&!!by(a.id)&&!modal.open
    }""")
    assert ev("""()=>{
        let m=M(),day=plusDay(today(),8),who=db.people.map(p=>p.id),a=m.nodes[0];
        Object.assign(a,{kind:'task',dur:40,people:who,mode:'solo',all:true});
        updateRoster(m,who);m.start=day;m.end=plusDay(day,15);
        db.slots=[{id:uid(),who,day,mapId:m.id,use:'solo',start:540,end:600,weekly:true,until:m.end,skip:[plusDay(day,7)]}];
        let mine=assignment(a,who[0]);
        if(!proposals(m,mine,day).some(v=>v.start===540)||proposals(m,{...a,mode:'joint'},day).length)return false;
        saveModel();$('ok').click();useModel(db.templates.at(-1));$('newAnchor').value=plusDay(day,3);$('ok').click();
        let slot=db.slots.at(-1);
        return M().id!==m.id&&slot.mapId===M().id&&slot.day===plusDay(day,7)&&slot.until===M().end&&slot.skip[0]===plusDay(day,14)&&M().nodes[0].all
    }""")
    assert ev("""()=>{
        let prev=copy(db),d=copy(prev);db={version:2,maps:[],slots:[],templates:[],people:[]};
        mergeWorkspace(check(d));
        let m=db.maps.at(-1),t=db.templates.at(-1);
        return check(db).templates.length===2&&t.maps[0].nodes[0].people[0]===db.people[0].id&&m.members[0]===db.people[0].id&&db.slots.at(-1).mapId===m.id&&db.people[0].id!==prev.people[0].id
    }""")


    assert not errors,errors
    p.close()




def todo_test(browser,w,h):
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("https://keissi.test/**", lambda r:r.fulfill(path=app))
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    p.set_default_timeout(15000)
    ev=p.evaluate
    ev("""()=>{
        newMap(true);$('label').value='Tarkistukset';$('ok').click();
        roster();$('addMembers').value='Aino,Teemu,Iida';$('ok').click();
        add();$('inline').value='Suunnitelma @Aino @Iida';finishInline();
        details(M().nodes[0].id);
    }""")
    p.check('#nTask');p.click('#kTime > summary')
    p.click('#vAdd');p.click('#nList')
    day=ev("plusDay(today(),8)")
    p.fill('#due',day)
    for i,txt in enumerate(['Käy läpi','Tee kooste','Ehdota muutoksia']):
        p.click('#addTodo')
        p.fill('#todoText'+str(i),txt)
        p.fill('#todoDue'+str(i),ev('plusDay(today(),'+str(i+1)+')'))
        if i:
            p.click('#ownerText'+str(i))
            p.check('#tperson'+str(i)+'_1')
            if i==2:p.check('#tperson2_2')
    # Opt in to per-person completion for row zero, preserving the old workflow.
    p.click('#ownerText0')
    p.check('#eachRow0')
    assert ev("modal.scrollWidth<=modal.clientWidth+2")
    p.mouse.click(3,3)
    assert ev("!blockingDialog()&&M().nodes[0].todos.length===3")
    assert ev("db.people.map(p=>tasksOf(p.id).map(a=>a.n.text))")==[['Käy läpi'],['Tee kooste','Ehdota muutoksia'],['Käy läpi','Ehdota muutoksia']]
    ev("draw(true)")
    p.locator('[data-todo="1"]').click()
    assert ev("tasksOf()[1].n.done")
    p.locator('[data-todo="0"]').click()
    assert ev("$('owners0').open")
    p.check('#tc0_0')
    p.mouse.click(3,3)
    assert ev("!tasksOf()[0].n.done&&tasksOf(db.people[0].id)[0].n.done")
    ev("hubOpen('team',db.people[2].id)")
    assert 'Tee kooste' not in p.inner_text('#view')
    assert 'Käy läpi' in p.inner_text('#view')
    p.check('#personTask0c')
    assert ev("tasksOf()[0].n.done")
    ev("hubOpen('home')")
    assert 'Ehdota muutoksia' in p.inner_text('#view')
    assert 'Tee kooste' not in p.inner_text('#view')
    ev("go(cur);details(M().nodes[0].id);$('person0').click();$('person2').click();dismiss()")
    assert ev("tasksOf(db.people[1].id).length===3&&!tasksOf()[0].n.done")
    ev("details(M().nodes[0].id);$('todoDue0').value=plusDay(today(),9);$('todoDue0').dispatchEvent(new Event('input'));dismiss()")
    assert ev("modal.open&&!!$('error').textContent")
    ev("done();saveModel();$('ok').click();useModel(db.templates[0]);$('newAnchor').value=plusDay(today(),15);$('ok').click()")
    assert ev("""()=>{
        let a=M().nodes[0];
        return a.todos[0].due===plusDay(today(),15)&&a.todos[1].people[0]===db.people[1].id&&!a.todos.some(t=>t.finished||t.done)
    }""")
    ev("useModel(db.templates[0]);$('keepTeam').click();$('dateMode').value='clear';$('ok').click()")
    assert ev("M().nodes[0].todos.every(t=>!t.due&&!t.people.length)&&!tasksOf().at(-1).n.people.length")
    ev("persist()");reload_app(p)
    assert ev("!corrupt&&tasksOf().length===9")
    assert not errors,errors
    p.close()


def values_test(browser,w,h):
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.set_default_timeout(15000)
    errors=[]
    p.on('pageerror',lambda e: (print(e,flush=True),errors.append(str(e))))
    p.route("https://keissi.test/**", lambda r:r.fulfill(path=app))
    standalone_map(p)
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    ev=p.evaluate
    def c(id):
        p.locator('#'+id).click()
    def fill(id,text):
        p.fill('#'+id,text)
    def fits():
        assert ev("modal.scrollWidth<=modal.clientWidth+2"),ev("[modal.scrollWidth,modal.clientWidth,$('heading').textContent]")
    ev("""()=>{newMap(true);$('label').value='Tarkistus';$('ok').click();
    add();$('inline').value='Omat säädöt';finishInline(false,true)}""")
    assert ev("!isTask(by(sel))&&hours(by(sel))===0&&$('vProject').hidden")
    fits()
    c('vAdd');fits();c('addWidgetrange');fits();p.click('.qShare summary');p.check('#q0_Share')
    fill('q0_Label','Kesto');fill('q0_Unit','min');fill('q0_Value','30');fits()
    fill('q0_Step','5');c('close')
    assert ev("M().vars[0].value===30 && cells.length===1")
    ev("details(M().nodes[0].id)");c('vAdd');c('addWidgetnumber')
    fill('q1_Local','=')
    p.locator('#q1_LocalTools .vOps button').nth(1).click()
    assert ev("picker!==null && !modal.open")
    p.locator('[data-cell="0"]').click()
    assert ev("$('q1_Local').value.includes('Kesto')")
    fill('q1_Local','=[Kesto]-10');fill('q1_Promote','Vapaa aika');c('close')
    assert ev("cells.length===2 && vData(cells[1].w).result.value===20"),ev("[$('error').textContent,cells.length]")
    # Direct manipulation updates only dependent SVG views and creates one undo record.
    ev("window.cBefore=$('scene');window.undoBefore=historyBack.length")
    x,y=ev('[tx+boxes[0].cx*z,ty+(boxes[0].y+boxes[0].h-boxes[0].widgetH+48)*z]')
    if w<820:p.touchscreen.tap(x,y)
    else:
        p.mouse.move(x-35,y);p.mouse.down();p.mouse.move(x,y,steps=6);p.mouse.up()
    assert ev("cells.length===2 && M().vars[0].value===50 && vData(cells[1].w).result.value===40 && cBefore===$('scene') && historyBack.length===undoBefore+1")
    ev("$('undo').click()")
    assert ev("M().vars[0].value===30")
    ev("""()=>{vList();$('vRows').querySelector('button').click()}""")
    fill('vName','Kokonaisaika');c('ok')
    assert ev("vData(cells[1].w).result.value===20&&M().vars[0].name==='Kokonaisaika'")
    ev("""()=>{done();menu();$('vTrials').click();$('tryV').click();vApply(cells[0].w.ref,65)}""")
    assert ev("async()=>{await localQueue;return vData(cells[1].w).result.value===55&&M().vars[0].value===30&&thawData((await readLocal()).body).maps[0].vars[0].value===30}")
    ev("""()=>{$('trialOptions').click();$('saveV').click();$('label').value='Koe';$('ok').click();
    vScenarios();$('scenario0').click()}""")
    assert ev("trial && vData(cells[1].w).result.value===55")
    ev("vStop();slidesMenu();$('tryShow').click();vApply(cells[0].w.ref,45);show(false)")
    assert ev("!trial && vData(cells[1].w).result.value===20")
    ev("""()=>{
    let n=M().nodes[0];details(n.id);$('q0_Copy').click();$('q2_Up').click();$('q0_Drop').click();dismiss()
    }""")
    assert ev("M().vars.length===2 && cells.length===2")
    ev("vLog(live.rows[0]);vApply(cells[0].w.ref,40);vLog(live.rows[0])")
    assert ev("""()=>{let m=M(),e=live;
        let results=['=SUMMA(HISTORIA(Kokonaisaika))','=KESKIARVO(HISTORIA(Kokonaisaika))','=VIIMEISIN(HISTORIA(Kokonaisaika))','=PYÖRISTÄ(2,56;1)','=2^3','=5*-1','=0,1+0,2=0,3','=JOS(tosi;"A";"B")','="A"&"B"','=100*20%','=NÄYTÄ(false;"ohje")','=MUUNNA(Kokonaisaika;"s")'].map(s=>e.show(s).value);
        return results}""")==[70,35,40,2.6,8,-5,True,'A','AB',20,'',2400]
    assert ev("""()=>{let m=M(),[v,f]=m.vars;
        let other=mapOf('Toinen'),alt=mapOf('Alikartta');m.nodes[0].child=alt.id;db.maps.push(other,alt);
        if(vEngine(other).byId.has(vId(m,v))||!vEngine(alt).byId.has(vId(m,v)))throw Error('family');
        f.shared=[other.id];let x=vEngine(other);
        if(x.result(vId(m,f)).value!==30||x.rows.some(t=>t.id===vId(m,v)))throw Error('owner '+JSON.stringify(x.result(vId(m,f))));
        v.shared=[other.id];if(vEngine(other).byId.get(vId(m,v)).writable)throw Error('edit');
        let model=modelData(m,'Pohja');useModel(model);$('ok').click();let a=M();
        if(a.vars[0].log||a.vars[0].shared||a.scenarios||a.nodes[0].child===alt.id)throw Error('template '+JSON.stringify(a));
        vApply(cells[0].w.ref,75);
        if(vData(cells[1].w).result.value!==65||v.value!==40)throw Error('binding '+JSON.stringify([v,a]));return !!check(copy(db))
        }""")
    ev("localStorage.setItem('luotsi:launch','map');persist()")
    reload_app(p)
    assert ev("!corrupt&&cells.length===2 && vData(cells[1].w).result.value===65")
    assert ev("""()=>{
        let m=M(),n=m.nodes[0],k=vId(m,m.vars[0]);
        m.vars.push({id:'cb',type:'bool',name:'Kylläarvo',value:false},{id:'chk',type:'list',name:'Tarkistus',value:[]},{id:'abc',type:'text',name:'Kirjain',value:'A'});
        let ref=kind=>kind==='switch'?m.id+':cb':['segment','pick'].includes(kind)?m.id+':abc':['checks','multi'].includes(kind)?m.id+':chk':k;
        n.widgets=Object.keys(widgets).map(kind=>{
            if(!Object.hasOwn(flowTypes,kind))return {id:uid(),kind,ref:ref(kind),low:0,high:100,step:5,choices:['A','B'],goal:100,when:kind==='bar'?'=Kylläarvo':''};
            let w=flowNew(kind,m,n);
            if(kind==='command')w.actions=[{type:'set',ref:k,value:42}];
            if(kind==='monitor')w.ref=k;
            return w
        });draw(true);
        let find=k=>cells.find(c=>c.w.kind===k);
        if(!vData(find('bar').w).result.hidden)return false;
        vAction(find('switch'),'toggle');vAction(find('step'),'plus');vAction(find('add'),'plus');vAction(find('checks'),'opt0');vAction(find('segment'),'opt1');
        let ok=live.show('=JA(Kylläarvo; SISÄLTÄÄ(Tarkistus;"A"); EI(SISÄLTÄÄ(Tarkistus;"AA")); Kirjain="B")').value;
        return ok&&!vData(find('bar').w).result.hidden&&m.vars[0].value===85&&cells.length===Object.keys(widgets).length
    }""")
    assert ev("""()=>{
        let m=M(),n=m.nodes[0];m.members=['p','q'];db.people=[{id:'p',name:'A',tag:'a'},{id:'q',name:'B',tag:'b'}];
        let t={id:'t',text:'Lue'};Object.assign(n,{kind:'task',todos:[t],gate:'=[valmius]',links:[['valmius',m.id+':$'+n.id+':todo:t']]});
        if(vAllowed(m,n)||counts(m).tunnit||counts(m).puuttuvat!==1||proposals(m,n).length)return false;
        tickTodo(t,todoOwners(m,n,t),true,'p');if(vAllowed(m,n))return false;
        tickTodo(t,todoOwners(m,n,t),true,'q');if(!vAllowed(m,n))return false;
        n.dur=0;if(!check(copy(db))||counts(m).puuttuvat)return false;
        m.vars.push({id:'abc1',name:'paino',value:2,unit:'kg',type:'number'},{id:'abc2',name:'loop',type:'formula',expr:'=loop'});
        let e=vEngine();return e.show('=paino+Kokonaisaika').error==='#YKSIKKÖ!'&&e.show('=loop').error==='#KEHÄ'&&e.show('=SUMMA(SARJA("X";"Y"))').error==='#NIMI?'
    }""")
    assert ev("""async()=>{
        let d=copy(db),v=d.maps[0].vars[0],pages=new Map(),orig=request;
        v.log=Array.from({length:1050},(_,i)=>({at:new Date().toISOString(),value:i}));
        request=async(payload,url)=>{if(payload){pages.set(url,payload);return {}}return pages.get(url)};
        try{let packed=JSON.parse(await vPack(d)),out=await vUnpack(packed);
        return pages.size===1&&out.maps[0].vars[0].log.length===1050&&out.maps[0].vars[0].log[1001].value===1001}finally{request=orig}
    }""")
    # Templates detach external sources unless the new project opts into a link.
    assert ev("""()=>{
        let a=mapOf('Lähde'),b=mapOf('Mittaristo');db.maps=[a,b];a.project=b.project=true;
        let v={id:'vc',name:'Aika',type:'number',value:15,unit:'min',global:true};
        a.vars=[v];b.features=['calc'];let n=box('Aika');
        n.widgets=[{id:'element',kind:'number',ref:vId(a,v)}];insertBox(b,n);go(b.id);
        let t=modelData(b,'Kopio');useModel(t);$('ok').click();
        if(M().vars.length!==1||cells[0].w.ref!==vId(M(),M().vars[0]))return false;
        v.value=22;if(vData(cells[0].w).result.value!==15)return false;
        useModel(t);$('vFrom0').value=vId(a,v);$('ok').click();
        if(vData(cells[0].w).result.value!==22||M().vars.length)return false;
        menu();$('vDesk').click();if(!desk||hot())return false;$('endDesk').click();
        return !desk && M().nodes.length===1
    }""")
    assert ev("""()=>{
        let m=M(),day=plusDay(today(),1),who=['p','q'];m.members=who;
        let s={id:'one',who,day,start:600,end:660,use:'any',mapId:m.id};
        db.slots=[s,{...s,id:'overlap',start:615,end:645},{...s,id:'busy',who:['p'],use:'block',start:620,end:630}];
        let e=vEngine();if(e.show('=yhteisaika').value!==50)return false;
        m.vars=[{id:'a',group:'Ryhmä',name:'Aika',type:'number',value:20,unit:'min',log:[{value:0,at:'2026-01-03T08:00:00Z'},{value:20,at:'2026-01-04T08:00:00Z'}]}];
        e=vEngine();
        if(e.show('=VAKIO("Ryhmä";"Aika")').value!==20||e.show('=KESKIARVO(Ryhmä.Aika)').value!==10)return false;
        if(e.show('=JOS("false";1;0)').error!=='#EHTO!')return false;
        if(e.show('=KUVAAJA(SARJA("Ryhmä";"Aika");esitys="pylväät")').chart!=='bars')return false;
        let r=e.rows[0];vEdit(r);$('vUnit').value='s';$('vUnit').dispatchEvent(new Event('change'));$('ok').click();done();
        if(m.vars[0].value!==1200||m.vars[0].log[1].value!==1200)return false;
        return !!check(copy(db))
    }""")

    if w>=1280:
        result=ev("""()=>{
        let m=mapOf('Kuormitus');m.features=['calc'];db.maps=[m];m.vars=[];
        for(let i=0;i<200;i++){
         let v={id:uid(),name:'syote'+i,type:'number',value:40};m.vars.push(v);
         let n=box('Mittaus');Object.assign(n,{x:i%20*300,y:Math.floor(i/20)*300,widgets:[{id:uid(),kind:'range',ref:vId(m,v),low:0,high:100,step:1},{id:uid(),kind:'number',expr:'=syote'+i+'*2'}]});insertBox(m,n)
        }
        go(m.id);let dom=$('scene'),id=cells[0].w.ref,times=[];
        for(let i=0;i<120;i++){let t=performance.now();vApply(id,i%100,false);times.push(performance.now()-t)}
        times.sort((a,b)=>a-b);
        return [dom===$('scene'),cells.length,vData(cells[1].w).result.value,times[60],times[114],times.at(-1)]
        }""")
        print('200 cards, 400 widgets, 120 updates [stable, cells, result, p50, p95, max ms]',result,flush=True)
        assert result[:3]==[True,400,38] and result[4]<35
        # A map with no frames used to rebuild every card on every pointermove.
        result=ev("""()=>{
            let m=M();
            m.edges=m.nodes.slice(20).map((n,i)=>arrow(m.nodes[i].id,n.id,i?'':'Nimi'));draw(true);
            let scene=$('scene'),el=board.querySelectorAll('[data-node]')[1],before=JSON.stringify(m.nodes),
                pos=m.placements[0],x=pos.x,d=drag={id:pos.id,moved:true},times=[];
            for(let i=0;i<44;i++){
                let start=performance.now();moveTool(d,i+5,10);
                if(i>=4)times.push(performance.now()-start)
            }
            times.sort((a,b)=>a-b);
            let edge=$('linkLayer').firstElementChild,link=links[0];
            let stable=scene===$('scene')&&el.isConnected&&pos.x!==x&&boxes[0].x===pos.x
              &&edge.children[0].getAttribute('d')===rounded(link.p)
              &&edge.children[1].getAttribute('d')===rounded(link.p)
              &&edge.children[2].getAttribute('transform')==='translate('+link.lx+' '+link.ly+')'
              &&before===JSON.stringify(M().nodes)&&links.length===180;
            resetDrag();return [stable,placeBy(pos.id).x===x,times[20],times[37]]
        }""")
        print('200 cards, 180 arrows, drag [stable, cancelled, p50, p95 ms]',result,flush=True)
        assert result[:2]==[True,True]
    assert not errors,errors
    p.close()



def overview_test(browser,w,h):
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    errors=[]
    p.on('pageerror',lambda e: (print(e,e.stack,flush=True),errors.append(str(e))))
    p.set_default_timeout(16000)
    p.route("https://keissi.test/**", lambda r:r.fulfill(path=app))
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    ev=p.evaluate
    ev("""()=>{
        library();$('project').click();$('label').value="Luonnos";$('ok').click();
        add();$('inline').value='Ajatus';finishInline();$('title').click()
    }""")
    assert ev("!$('p_plan').getClientRects().length&&!$('p_team').getClientRects().length&&!hasWork(M())&&!M().defaultHard")
    p.fill('#pName','Uusi nimi')
    p.fill('#pDescription','A & B')
    p.fill('#pInbox','Kokeilu ja muuta')
    p.keyboard.press('Escape')
    assert ev("M().title==='Uusi nimi'&&M().description==='A & B'&&M().inbox==='Kokeilu ja muuta'&&!blockingDialog()")
    p.keyboard.press('i')
    assert ev("document.activeElement.id==='pInbox'&&$('pInbox').selectionStart===16")
    ev("()=>{$('pInbox').setSelectionRange(0,7);$('pInbox').dispatchEvent(new Event('select'))}")
    if w<500:p.tap('#pTask')
    else:p.click('#pTask')
    assert ev("!blockingDialog()&&M().nodes.length===2&&M().inbox===' ja muuta'&&isTask(by(sel))&&by(sel).text==='Kokeilu'&&by(sel).dur==null")
    ev("$('undo').click()")
    assert ev("M().nodes.length===1&&M().inbox==='Kokeilu ja muuta'")
    ev("""()=>{
        $('redo').click();$('title').click();$('pMore').click();
        document.querySelector('#pChoices [data-jump=team]').click();
        $('pPerson').value='Nimi, Testi';$('pPersonAdd').click()
    }""")
    assert ev("members(M()).length===2&&$('pPeopleRows').querySelectorAll('details').length===2")
    ev("""()=>{
        let m=M(),[a,b]=m.nodes,day=plusDay(today(),1),ids=m.members;
        Object.assign(b,{due:plusDay(day,4),people:ids,mode:'solo',times:[{who:ids[1],day,start:600},{who:ids[0],day,start:680}],dur:40});
        let s={id:uid(),day,who:ids,mapId:m.id,start:600,end:780,use:'any',weekly:true};
        db.slots=[s,{...s,id:uid(),end:740,weekly:false},{...s,id:uid(),use:'block',start:700,end:740,weekly:false},{...s,id:uid(),mapId:'',start:540,end:1080}];
        a.todos=[1,2,3,4].map(i=>({id:uid(),text:'Kohta '+i,due:plusDay(day,i-1)}));
        let child=mapOf('Alikartta');a.child=child.id;
        let c=box('Alivaihe');Object.assign(c,{kind:'task',people:ids});insertBox(child,c);db.maps.push(child);
        done();draw(true);projectPage()
    }""")
    assert ev("""()=>{
        let group=projectGroup(),d=agenda(group),t=agenda(group,true);
        let x=capacity(group,members(M())[1],today(),7);
        let y=capacity(group,members(M())[0],today(),14);
        return x.total===180&&x.blocked===40&&x.used===40&&x.free===100&&x.missing===1&&
        y.total===360&&y.blocked===20&&y.used===40&&y.free===300&&
        d.length===6&&d[0].text==='Kohta 1'&&d[4].text==='Kokeilu'&&d[5].text==='Alivaihe'&&t.length===2&&t[0].b.start===600
    }""")
    assert ev("modal.scrollWidth<=modal.clientWidth+1&&$('pPeopleRows').scrollWidth<=$('pPeopleRows').clientWidth+1")
    ev("$('pCheck0').click()")
    assert ev("tasksOf()[0].n.done&&boxes[0].taskBlock.full===1&&document.querySelectorAll('[data-todo]').length===5")
    ev("$('pOrder').lastChild.click()")
    assert ev("document.querySelectorAll('.pLine').length===2")
    ev("""()=>{
        $('close').click();let m=M(),a=m.nodes[0];details(a.id);$('nBody').click();
        $('pBody').value='Yhteinen ajatus';$('details').value='Vain tiedoissa';dismiss();
        m.vars=[1,2,3,4].map(i=>({name:'Testi'+i,type:'number',id:uid(),value:i*10}));
        by(a.id).widgets=m.vars.map(v=>({id:uid(),kind:'range',low:0,high:100,step:1,ref:vId(m,v)}));
        draw(true);details(a.id);$('vAdd').click();$('vMyChart').click();$('ok').click()
    }""")
    assert ev("cells.length===5&&cells[4].w.kind==='bars'&&$('scene').textContent.includes('Yhteinen ajatus')&&!$('scene').textContent.includes('Vain tiedoissa')")
    ev("""()=>{
        let m=M(),a=m.nodes[0];
        details(a.id);$('vAdd').click();$('addWidgetmessage').click();
        $('q5_Message').value='Tavoite saavutettu';$('q5_When').value='=Testi1 > 50';$('ok').click()
    }""")
    assert ev("!modal.open&&cells.length===6&&!cells[5].height"),ev("[$('error').textContent,cells.length,cells.at(-1)?.height]")
    assert ev("""()=>{
        let before=boxes[0].h,ref=cells[0].w.ref;
        vApply(ref,65);let shown=boxes[0].h>before&&$('scene').textContent.includes('Tavoite saavutettu')&&vData(cells[4].w).result.series[0].value===65;
        vApply(ref,15);return shown&&boxes[0].h===before&&!$('scene').textContent.includes('Tavoite saavutettu')
    }""")
    ev("""()=>{
        projectPage();$('pMore').click();document.querySelector('#pChoices [data-jump=pins]').click();$('pin0').click();
    }""")
    assert ev("M().pins.length===1&&document.querySelector('.pMetric')&&modal.scrollWidth<=modal.clientWidth+1")
    assert ev("""()=>{
        dismiss();let original=M(),m=original.id;tx=123;ty=45;z=.85;
        let t=modelData(original,'Pohja');useModel(t);$('ok').click();
        if(M().inbox||M().description!=='A & B'||M().nodes[0].body!=='Yhteinen ajatus'||M().pins[0]!==cells[0].w.ref)return false;
        go(m);return M().inbox===' ja muuta'&&check(copy(db))
    }""")
    reload_app(p)
    assert ev("!corrupt&&M().inbox===' ja muuta'&&M().nodes[0].widgets.length===6")
    # Batch creation, pinned graph, camera restoration and retention of a legacy map.
    assert ev(r"""()=>{
        closeHub();
        let m=mapOf('Vanha'),n=box('Tiedot');
        insertBox(m,n);m.features=[];db.maps.push(m);go(m.id);
        details(n.id);$('vAdd').click();$('vRangeSet').click();
        $('rangeNames').value="Yksi\nYksi";$('qBatchAdd').click();
        if(!modal.open||!$('error').textContent||m.vars)return false;
        $('rangeNames').value='Aika\nTila\nTyö\nTauot';$('qBatchAdd').click();$('ok').click();
        if(cells.length!==5||m.vars?.length||m.nodes[0].widgets.filter(w=>w.local).length!==4||!$('axis').hidden)return false;
        vApply(cells[0].w.ref,77);
        let id=overviewWidgets([m])[0].id;
        projectPage();$('pMore').click();document.querySelector('#pChoices [data-jump=pins]').click();
        let control=[...$('pPinRows').querySelectorAll('label')].find(l=>l.textContent.includes('Kartalta'));
        if(!control)return false;
        control.querySelector('input').click();
        if(m.pins[0]!==id||!document.querySelector('.pVisual svg')||!$('p_pins').textContent.includes('77'))return false;
        dismiss();let model=modelData(m,'Kopio');
        tx=123;ty=97;z=.84;
        useModel(model);$('ok').click();
        if(M().pins[0]!==overviewWidgets([M()])[0].id)return false;
        go(m.id);if(Math.abs(tx-123)>.1||Math.abs(ty-97)>.1||z!==.84)return false;
        projectPage(true);$('pInbox').value='Lisää rivi';$('pInbox').select();$('pInbox').dispatchEvent(new Event('select'));
        $('pExisting').click();$('pChoose').querySelector('.pScroll button').click();
        projectPage(true);$('pInbox').value='Tee tämä';$('pInbox').select();$('pInbox').dispatchEvent(new Event('select'));
        $('pExisting').click();$('pTargetType').lastChild.click();$('pChoose').querySelector('.pScroll button').click();
        if(m.nodes[0].todos?.[0]?.text!=='Tee tämä')return false;
        return m.nodes[0].text==='Tiedot\nLisää rivi'&&!m.inbox&&m.nodes[0].widgets[0].local.value===77
    }""")
    # Repeat movement on a live four-input chart, including the SVG update.
    result=ev("""()=>{
        let id=cells[0].w.ref,dom=$('scene'),arr=[];
        for(let i=0;i<100;i++){let start=performance.now();vApply(id,i,false);arr.push(performance.now()-start)}
        arr.sort((a,b)=>a-b);
        return [dom===$('scene')&&dom.querySelector('[data-captions] text')?.textContent==='99',vData(cells[4].w).result.series[0].value,arr[50],arr[94]]
    }""")
    print("4 sliders and chart [stable, result, p50, p95 ms]",result,flush=True)
    assert result[:2]==[True,99] and result[3]<45

    assert not errors,errors
    p.close()

def card_test(browser,w,h):
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    errors=[]
    p.on('pageerror',lambda e: (print(e,e.stack,flush=True),errors.append(str(e))))
    p.set_default_timeout(12000)
    p.route("https://keissi.test/**", lambda r:r.fulfill(path=app))
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    ev=p.evaluate
    def click(k):p.click('#'+k)
    def fill(k,v):p.fill('#'+k,v)
    def fits():
        assert ev("modal.scrollWidth<=modal.clientWidth+1"),ev("[modal.scrollWidth,modal.clientWidth]")
    ev("newMap();$('label').value='Oma kartta';$('ok').click();add()")
    click('qdetail')
    click('kMore');click('cancel')
    assert ev('!M().nodes.length')
    ev("add()");click('qdetail');click('vAdd');click('addWidgetrange')
    fits()
    fill('q0_Value','42')
    assert ev("$('q0_Slider').value==='42'")
    p.click('#vAdd');p.click('#nList')
    fill('todoText0','Ensimmäinen, oma')
    p.press('#todoText0','Enter')
    fill('todoText1','Toinen')
    click('qPaste');fill('qLines','Kolmas, Neljäs');click('qSplit')
    click('tc0')
    fill('todoTitle','Kokeilu')
    p.uncheck('#listTitleOn')
    assert p.locator('#titleOn').count()==0
    fits()
    assert ev("!!$('q0_Part').open&&$('checklist').open&&$('todoText3').value==='Neljäs'")
    p.mouse.click(2,2)
    assert ev("""()=>{
    let n=M().nodes[0];return !blockingDialog()&&!n.text&&!M().vars&&n.todos.length===4&&
    n.todos[0].text.includes(',')&&n.todos[0].done&&boxes[0].t.length===0&&
    cells[0].w.local.value===42&&live.result(cells[0].w.ref).value===42&&
    !$('scene').textContent.includes('Kokeilu')&&!$('scene').querySelector('[data-write]')
    }"""),ev("[$('error').textContent,JSON.stringify(M())]")
    ev("details(M().nodes[0].id);$('q0_Part').open=true")
    fill('q0_Label','Kokeilut')
    click('vAdd');click('addWidgetnumber')
    p.locator('#q1_LocalTools .vOps button').first.click()
    p.locator('#q1_LocalTools .vHints button').filter(has_text='Kokeilut').first.click()
    assert ev("$('q0_Part').open&&$('q1_Part').open")
    p.mouse.click(2,2)
    assert ev("!blockingDialog()&&cells[0].w.ref===cells[1].w.ref&&vData(cells[1].w).result.value===42")
    ev("add();$('inline').value='Tulos';finishInline(false,true)")
    click('vAdd');click('addWidgetbar')
    p.locator('#q0_LocalTools .vOps button').nth(1).click()
    assert ev("picker!==null")
    p.locator('[data-cell="0"]').click()
    assert ev("modal.open&&$('text').value==='Tulos'")
    click('close')
    assert ev("!modal.open&&cells[2].w.ref===cells[0].w.ref"),ev("$('error').textContent")
    ev("vApply(cells[0].w.ref,63);details(M().nodes[1].id);$('vAdd').click();$('addWidgetnumber').click()")
    fill('q1_Local','=[Kokeilut] * 2')
    click('close')
    assert ev("vData(cells[3].w).result.value===126&&!M().vars")
    ev("details(M().nodes[0].id);$('q0_Part').open=true")
    fill('q0_Label','Uusi nimi')
    fill('q0_Value','70')
    click('close')
    assert ev("vData(cells[3].w).result.value===140&&vData(cells[2].w).result.value===70")
    ev("localStorage.setItem('luotsi:launch','map');persist()")
    reload_app(p)
    assert ev("!corrupt&&cells.length===4&&vData(cells[3].w).result.value===140")
    assert ev("""()=>{
       let m=M(),n=m.nodes[0],local=n.widgets[0].local;
       details(n.id);$('q0_Value').value=60;$('cancel').click();
       if(local.value!==70)return false;
       details(n.id);$('q0_High').value=0;dismiss();
       if(!modal.open||!$('error').textContent)return false;
       $('cancel').click();act('copy',[n.id]);
       let c=m.nodes.at(-1),[a,b]=c.widgets;
       if(a.ref===n.widgets[0].ref||a.ref!==b.ref||!check(copy(db)))return false;
       let clone=duplicates([m])[0];if(!vEngine(clone).byId.has(clone.nodes[0].widgets[0].ref))return false;
       details(n.id);$('q0_Drop').click();dismiss();
       return !modal.open&&m.vars.length===1&&live.result(m.nodes[1].widgets[0].ref).value===70
    }""")
    # Old list selections move to real task rows and continue to drive old formulas.
    assert ev("""()=>{
       let m=mapOf('Vanha'),n=box('Vaihe');delete m.placements;m.nodes=[n];m.vars=[{id:'var1',type:'list',name:'Testi',value:['b']}];
       n.widgets=[{id:'old',label:'Kohdat',kind:'checks',ref:m.id+':var1',choices:['a','b']}];
       let d=check({version:1,maps:[m]});check(d);
       if(n.todos.length!==2||n.widgets||!todoDone(m,n,n.todos[1])||n.todoTitle!=='Kohdat')return false;
       db.maps.push(m);go(m.id);
       change(()=>tickTodo(n.todos[0],[],true));
       if(!live.show('=SISÄLTÄÄ(Testi;"a")').value)return false;
       vApply(m.id+':var1',['a']);if(n.todos[1].done)return false;
       let t=modelData(m,'Mallilista');return !t.maps[0].vars[0].value.length
    }""")
    # Try all component families without creating project variables.
    result=ev(r"""()=>{
        newMap();$('label').value='Komponentit';$('ok').click();add();finishInline(false,true);
        let kinds=[...Object.keys(inputKinds),...Object.keys(outputKinds)],issues=[];
        for(let [i,k] of kinds.entries()){
          $('vAdd').click();$('addWidget'+k).click();let key='q'+i+'_';
          if($(key+'Choices'))$(key+'Choices').value='Eka, Toka';
          if($(key+'Message'))$(key+'Message').value='Moi';
          if($(key+'Data'))$(key+'Data').value='A; 12\nB; 14';
          if(modal.scrollWidth>modal.clientWidth+2)issues.push(k)
        }
        dismiss();if(modal.open)issues.push($('error').textContent);
        for(let c of cells)if(vData(c.w).result.error)issues.push(c.w.kind);
        if(cells.length!==kinds.length||M().vars?.length||!check(copy(db)))issues.push('missing components');
        return issues
    }""")
    assert not result,result
    # New assignees are kept in the draft until closing, including when a second
    # row is inserted between two existing rows.
    ev("details(M().nodes[0].id)")
    p.click('#vAdd');p.click('#nList')
    fill('todoText0','Ensimmäinen')
    click('ownerText0')
    fill('tNew0','Testi')
    p.press('#tNew0','Enter')
    assert ev("!db.people.length")
    p.press('#todoText0','Enter')
    fill('todoText1','Toinen')
    click('ownerText1');p.check('#tperson1_0')
    p.press('#todoText0','Enter')
    fill('todoText1','Väli')
    fits()
    click('close')
    assert ev("db.people.length===1&&tasksOf(db.people[0].id).map(a=>a.n.text).join('|')==='Ensimmäinen|Toinen'"),ev("[$('error').textContent,db.people]")
    assert not errors,errors
    p.close()




def phase_test(browser,w,h):
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("https://keissi.test/**", lambda r:r.fulfill(path=app))
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    p.set_default_timeout(12000)
    ev=p.evaluate
    ev("""()=>{
        newMap(true);$('label').value='Tarkistus';$('ok').click();
        add();$('inline').value='Työpaja @Aino @Emil @Sini';finishInline();
        details(M().nodes[0].id);
    }""")
    def fits():
        assert ev("modal.scrollWidth<=modal.clientWidth+2")
    def close():
        p.click('#close')
        assert ev("!modal.open"),ev("$('error').textContent")
    def open_card():
        ev('details(M().nodes[0].id)')
    def state():
        return ev("""()=>{
            let n=M().nodes[0];return [!!n.done,!!n.signed,n.finished?.length,n.listRule||'',n.todos?.map(t=>todoDone(M(),n,t))]
        }""")
    assert ev("!$('titleOn')&&!$('nTask').checked")
    p.check('#nTask')
    assert ev("$('complete').offsetWidth>0&&!$('duration').value")
    p.click('#kSign [data-k=each]')
    p.check('#ready0')
    p.click('#vAdd');p.click('#nBody');p.fill('#pBody','Lisätietoja')
    p.click('#vAdd');p.click('#addWidgetrange')
    p.fill('#q0_Label','Osallistujia')
    p.click('#vAdd');p.click('#nList')
    p.fill('#todoText0','Varaa tila');p.press('#todoText0','Enter')
    p.fill('#todoText1','Ohjelma')
    p.click('#ownerText1');p.check('#tperson1_1');p.click('#ownerText1')
    if w>=1000:
        p.click('#kRule')
        p.locator('.vPop button').nth(1).click()
    else:p.select_option('#kRule','also')
    assert ev("$('kRule').value==='also'&&$('kRule').options[2].disabled")
    fits()
    for part in ['checklist','kBody','q0_Part']:
        if ev("$('"+part+"').open"):p.locator('#'+part+' > summary').click(position={'x':18,'y':19})
    p.click('#q0_Part .kEye')
    p.locator('#checklist .kGrip').press('ArrowUp')
    assert ev("Array.from($('qCards').children,x=>x.dataset.part)[1]==='list'")
    if w>=1000:
        ev("$('qCards').scrollIntoView({block:'center'})")
        a=p.locator('#checklist .kGrip').bounding_box()
        b=p.locator('#kBody > summary').bounding_box()
        p.mouse.move(a['x']+10,a['y']+12);p.mouse.down()
        p.mouse.move(b['x']+80,b['y']+4,steps=10);p.mouse.up()
    else:
        p.click('#checklist .kGrip');p.click('#checklist .kMoves button:first-child')
    assert ev("$('qCards').firstElementChild.id==='checklist'")
    close()
    assert state()==[False,False,1,'also',[False,False]],state()
    assert ev("""()=>{let n=M().nodes[0];return n.widgets[0].offMap&&n.parts[0]==='list'&&n.parts[1]==='body'&&
        n.todos.every(t=>t.once)&&!n.dur&&live.result(n.widgets[0].ref).value===0}""")
    ev("hubOpen('team',db.people[1].id)")
    p.check('#phaseCheck0')
    assert state()[2]==2,state()
    p.click('#phaseOpen0')
    assert ev("$('ready1').checked&&!$('ready2').checked")
    p.check('#ready2')
    close()
    assert ev("!$('hub').hidden&&workerId===db.people[1].id")
    assert state()[:3]==[False,False,3],state()
    p.uncheck('#phaseCheck0')
    assert state()[2]==2,state()
    p.check('#phaseCheck0')
    p.check('#personTask0c')
    assert state()==[False,False,3,'also',[True,False]],state()
    p.check('#personTask1c')
    assert state()[0],state()
    # A required shared row can be reopened on the canvas without undoing any signature.
    ev('go(cur)')
    p.locator('[data-todo="0"]').click()
    assert state()==[False,False,3,'also',[False,True]],state()
    open_card()
    p.click('#kSign [data-k=one]')
    p.select_option('#kRule','auto')
    p.check('#tc0')
    assert ev("$('kShared').hidden&&$('kState').textContent==='Vaihe valmis'")
    p.click('#kBody .kEye')
    p.click('#q0_Part .kEye')
    close()
    assert state()[0] and state()[3]=='auto',state()
    p.locator('[data-todo="1"]').click()
    assert not state()[0],state()
    ev("localStorage.setItem('luotsi:launch','map');persist()")
    reload_app(p)
    assert ev("M().nodes[0].hideBody&&!M().nodes[0].widgets[0].offMap&&M().nodes[0].parts[0]==='list'")
    open_card()
    p.select_option('#kRule','none')
    p.check('#complete')
    p.click('#checklist .kEye')
    close()
    assert state()==[True,True,0,'',[True,False]],state()
    assert not p.locator('[data-todo]').count()
    ev("hubOpen('team',db.people[0].id)")
    p.uncheck('#phaseCheck0')
    assert not state()[0]
    ev("hubOpen('team',db.people[2].id)")
    assert not p.is_checked('#phaseCheck0')
    p.check('#phaseCheck0')
    assert state()[0]
    ev("go(cur);saveModel();$('ok').click();useModel(db.templates[0]);$('ok').click()")
    assert ev("""()=>{let n=M().nodes[0];return !n.signed&&!n.done&&n.signMode==='one'&&n.hideBody&&n.hideList&&n.parts[0]==='list'&&!n.todos.some(t=>t.done)}""")
    # A new person is available in both tables immediately. Cancel leaves no trace.
    open_card()
    p.click('#nParticipants > summary')
    p.fill('#kName','Helmi');p.press('#kName','Enter')
    assert ev("$('person3').checked&&!!$('tperson0_3')&&db.people.length===3")
    p.click('#kMore');p.click('#cancel')
    assert ev("db.people.length===3&&M().nodes[0].people.length===3")
    open_card()
    p.click('#nParticipants > summary')
    p.fill('#kName','Helmi');p.click('#kNameAdd')
    p.click('#kSign [data-k=each]')
    p.check('#ready3')
    fits()
    close()
    assert ev("db.people.length===4&&M().nodes[0].finished[0]===db.people[3].id")
    # Editing a partially signed old card must not erase the other participant's work.
    ev("""()=>{let n=M().nodes[0];delete n.signMode;delete n.todos[0].once;
        n.todos[0].finished=[db.people[0].id];n.mode='joint';n.hideTitle=true;details(n.id)}""")
    assert ev("$('ready3').checked&&$('tc0').indeterminate")
    close()
    assert ev("""()=>{let n=M().nodes[0];return n.finished[0]===db.people[3].id&&
        n.todos[0].finished[0]===db.people[0].id&&!n.done&&!n.hideTitle&&n.mode==='joint'}""")
    open_card()
    p.click('#nParticipants > summary')
    for j in [0,1,2]:p.uncheck('#person'+str(j))
    assert ev("$('complete').checked&&$('kSigning').hidden")
    close()
    assert state()[0] and state()[2]==1
    # Changing the list must not bypass the start condition or set a false completion.
    assert ev("""()=>{let m=M(),n=m.nodes[0];Object.assign(n,{listRule:'auto',signMode:'one',finished:[],signed:false,gate:'=1>2'});
        n.todos.forEach(t=>tickTodo(t,todoOwners(m,n,t),true));tickTodo(n.todos[1],todoOwners(m,n,n.todos[1]),false);
        persist();let ok=tickRow(m,n,n.todos[1],true);return !ok&&!n.done&&!n.todos[1].done}""")

    assert not errors,errors
    p.close()



def foundation_test(browser,w,h):
    """6.1 data, including non-visible places, round-trips through 7.0."""
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("https://keissi.test/**",lambda r:r.fulfill(path=app))
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    ev=p.evaluate
    old={"version":1,"people":[dict(id='person',name='Testi',tag='testi')],"slots":[],
         "templates":[],"maps":[],"extension":{"keep":True}}
    def card(id,x,**extra):
        return dict(id=id,type="text",text=id,x=x,y=100,width=246,height=90,**extra)
    a=card("a",30,kind="task",dur=60,people=["person"],mode="joint",
           booking=dict(day="2030-01-03",start=600),note="Muistiinpano",custom="säilyy",
           todos=[dict(id="row",text="Koe",done=True,once=True)],child="sub")
    b=card("b",400,locked=True,widgets=[
        dict(id="slider",kind="range",ref="main:v",low=0,high=100,step=1,
             local=dict(id="v",name="Tuki",type="number",value=35)),
        dict(id="out",kind="number",ref="main:double")])
    m=dict(id="main",title="Vanha",project=True,features=["calc","time","tasks","people"],
           nodes=[a,b],edges=[dict(id="edge",fromNode="frame",toNode="b",rel="before")],
           frames=[dict(id="frame",title="Kehys",ids=["a"],x=0,y=0,w=315,h=242)],
           slides=[dict(title="Dia",x=122,y=43,w=400,h=300)],
           trash=[dict(id="bin",date="2026-03-01T10:00:00Z",nodes=[card("c",-400)],
                       edges=[dict(id="line",fromNode="c",toNode="a")])],
           scenarios=[dict(id="test",title="Koe",entries=[["main:v",50]])],
           vars=[dict(id="double",name="Tupla",type="formula",expr="=Tuki*2",links=[["tuki","main:v"]]),
                 dict(id="series",name="Historia",type="number",value=1,log=[dict(at="2026-03-01T10:00:00Z",value=0)])])
    sub=dict(id="sub",title="Ala",nodes=[card("a",80)],edges=[])
    old["maps"]=[m,sub]
    old["templates"]=[dict(id="tpl",title="Pohja",maps=[sub],slots=[],anchor="2030-01-01")]
    raw=json.dumps(dict(db=old,cur="main",base="oldsha",dirty=False))
    ev("""raw=>{localStorage.setItem('luotsi.v1',raw);localStorage.setItem('luotsi:launch','map')}""",raw)
    reload_app(p)
    assert ev("!corrupt&&cur==='main'&&base==='oldsha'&&!dirty&&db.version===3")
    assert ev("read('luotsi.v1')")==raw
    assert ev("async()=>{await localQueue;return thawData((await readLocal()).body)}")==ev("db")
    assert ev("JSON.parse(JSON.stringify(vaultData(db)))")==old
    assert ev("async()=>JSON.parse(await vPack(db))")==old
    ev("backup()")
    with tempfile.TemporaryDirectory() as td, p.expect_download() as downloaded:
        p.click('#oldBackup')
        f=Path(td)/'old.json'
        downloaded.value.save_as(f)
        assert json.loads(f.read_text())==old
    ev("done()")
    assert ev("""()=>{
        let m=M(),n=contentAt('a'),pos=placeBy('a');
        return n===by('a')&&pos!==n&&pos.nodeId===n.id&&!('x' in n)&&!('text' in pos)
          &&!('locked' in by('b'))&&lockOf('b')&&pos.x===30&&by('a').custom==='säilyy'
          &&counts(m).varattu===1&&tasksOf().length===1&&records().length===3
          &&live.result('main:double').value===70&&relations(m,'a')[0].id==='b'
          &&db.templates[0].maps[0].placements[0].x===80&&M().trash[0].placements[0].x===-400
    }""")
    # Identity must come from the reference, not matching array offsets.
    assert ev("""()=>{
        let m=copy(M());m.nodes.reverse();
        return placedNodes(m)[0].text==='a'&&contentAt('b',m).id==='b'&&placeBy('a',m).x===30
    }""")
    ev("change(m=>placeBy('a',m).x+=7);change(m=>by('a',m).text='Muutos')")
    assert ev("by('a').text==='Muutos'&&placeBy('a').x===37&&placeBy('a').width===246")
    ev("$('undo').click()")
    assert ev("by('a').text==='a'&&placeBy('a').x===37")
    ev("$('undo').click()")
    assert ev("placeBy('a').x===30&&by('a').booking.start===600")
    ev("$('redo').click();trashMenu();$('restore0').click()")
    assert ev("placeBy('c').x===-400&&by('line').fromNode==='c'&&!M().trash.length")
    ev("softDelete(['c']);persist()")
    reload_app(p)
    assert ev("!corrupt&&placeBy('a').x===37&&M().trash[0].placements[0].x===-400")
    assert ev("read('luotsi.v1')")==raw
    assert ev("""()=>{
        let m=M(),out=canvasData(),nd=out.nodes.find(n=>n.id==='b');
        if(!nd.locked||nd.x!==400||out.placements||out.trash[0].placements)return false;
        let v=parseText(mermaid(m),m);
        return placeBy('a',v).x===37&&placeBy('b',v).locked&&by('a',v).note==='Muistiinpano'
    }""")
    ev("backup();$('importMode').value='copy';$('paste').click()")
    assert ev("""()=>{
        let m=M();
        return db.maps.length===4&&m.id!=='main'&&by('a').child!=='sub'&&placeBy('a').x===37
          &&live.result(m.id+':double').value===70&&m.scenarios[0].entries[0][0]===m.id+':v'
          &&m.vars[1].log[0].value===0&&check(copy(db)).version===3
    }""")
    # A rejected import must not partially replace local data or silently invent positions.
    assert ev("""()=>{
        let initial=JSON.stringify(db),saved=read(storage);
        for(let damage of [m=>m.placements.pop(),m=>m.placements[0].nodeId='bad',
          m=>m.placements.push(m.placements[0]),m=>m.placements[0].width=0,
          m=>m.nodes[0].x=0,m=>m.trash[0].placements=[]]){
            let d=copy(db);damage(d.maps[0]);
            try{check(d);return false}catch{}
        }
        let d=copy(db);d.maps[0].placements.pop();backup();loadFile(JSON.stringify(d));
        let ok=!!$('error').textContent&&JSON.stringify(db)===initial&&read(storage)===saved;
        done();return ok
    }""")
    # IDB takes precedence over obsolete keys. Simulate a fresh migration
    # separately to verify that a damaged source is protected.
    ev("localStorage.setItem(storage,'broken')")
    reload_app(p)
    assert ev("!corrupt&&db.maps.length>0&&read(storage)==='broken'")
    ev("""async()=>{indexDB.close();await new Promise((ok,fail)=>{
        let r=indexedDB.deleteDatabase('keissi-workspace');r.onsuccess=ok;r.onerror=fail})}""")
    reload_app(p)
    assert ev("corrupt&&!persist()&&read(storage)==='broken'&&db.maps.length===0")
    assert ev("read('luotsi.v1')")==raw
    ev("localStorage.removeItem(storage)")
    p.add_init_script("""{
        const write=IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put=function(...args){
            if(this.name==='heads'){this.transaction.abort();return}
            return write.apply(this,args)
        }
    }""")
    reload_app(p)
    assert ev("async()=>!corrupt&&db.version===3&&by('a').text==='a'&&!!localIssue&&!await readLocal()")
    assert ev("read('luotsi.v1')")==raw
    ev("backup()")
    assert json.loads(p.input_value('#code'))['maps'][0]['placements'][0]['x']==30
    assert not errors,errors
    p.close()


def presentations_test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820,reduced_motion='reduce')
    p.on('pageerror',lambda e: (print(e,flush=True),errors.append(str(e))))
    p.on('dialog',lambda d:d.accept())
    p.route("https://keissi.test/**",lambda r:r.fulfill(path=app))
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    p.set_default_timeout(12000)
    ev=p.evaluate
    click=lambda k:p.locator('#'+k).click()
    ev("""()=>{
        let m=mapOf('YKS-tiedosto','map');m.project=true;m.features=Object.keys(optionsList);
        for(let [i,title] of ['Alku','Suunnitelma','Koe','Arvio','YKS-sivu'].entries()){
            let id='abcde'[i],n=insertBox(m,box(title,0,id));
            Object.assign(placeBy(id,m),{x:i===4?3000:i%2*440,y:i>1?310:0});
            if(i&&i<4)m.edges.push(arrow('abc'[i-1],id,'YKS-nuoli'))
        }
        let a=m.nodes[0];a.note='YKS-muistio';a.people=['priv'];a.messages=[{body:'YKS-keskustelu',date:'2030-01-03'}];
        m.nodes[4].widgets=[];
        let widgets=m.nodes[4].widgets;
        for(let i=0;i<4;i++)widgets.push({id:'s'+i,label:'Tuki '+(i+1),kind:'range',ref:'map:v'+i,low:0,high:100,step:10,
              local:{id:'v'+i,name:'YKS-nimi'+i,type:'number',value:30+i*10}});
        widgets.push({id:'chart',kind:'bars',ref:'map:v0',refs:['map:v1','map:v2','map:v3']},
                     {id:'conditional',kind:'message',when:'[YKS-nimi0] > 60',message:'YKS-ehto'},
                     {id:'state',kind:'state',expr:'[YKS-nimi0] > 60',yes:'YKS-teksti',no:'Rajalla'});
        m.frames=[{id:'fr',ids:['a','b','c','d'],title:'Kokeilun vaiheet',x:-50,y:-90,w:790,h:560,collapsed:true,note:'YKS-kehys'}];
        m.slides=[{title:'Vanha',x:323,y:210,w:760,h:520}];
        db={version:3,maps:[m],people:[{id:'priv',name:'YKS-henkilö',tag:'YKS'}],slots:[],templates:[]};cur=m.id;draw(true)
    }""")
    dock_action(p,'play')
    p.wait_for_selector('#approve')
    assert ev("!runningDeck&&!M().decks&&$('dTitle').value==='Vanha'")
    click('cancel');click('allDecks');click('newDeck');p.fill('#label','YKS-esitys');click('ok')
    assert ev("activeDeck().title==='YKS-esitys'&&deckList().length===2")
    click('close')
    ev("frameEdit(M().frames[0])");click('frameShow');click('dest1')
    ev("$('dNotes').value='YKS-diamuistio';$('dNotes').dispatchEvent(new Event('input'))")
    assert ev("!$('approve').disabled&&$('dCanvas').querySelectorAll('[data-box]').length===4")
    p.fill('#dText','Mikä muuttui?')
    p.locator('[data-tab=style]').click();click('dNudge3');p.locator('[data-theme=pine]').first.click()
    p.locator('[data-tab=steps]').click()
    for target in 'bcd':
        ev("t=>{$('dTarget').value=t;$('dTarget').dispatchEvent(new Event('change'))}",target)
        click('dAddStep')
    assert ev("$('dFilm').children.length===4&&modal.scrollWidth<=modal.clientWidth+1")
    click('approve')
    p.wait_for_selector('#page0')
    assert ev("""M().frames[0].collapsed&&activeDeck().pages[0].items[0].dx===12&&placeBy('a').x===0&&
        activeDeck().pages[0].notes==='YKS-diamuistio'""")
    click('addPage');click('fromParts')
    click('bundle0')
    assert ev("!$('pickItem5').checked&&!$('pickItem6').checked")
    ev("$('pickItem6').checked=true")
    click('ok')
    assert ev("!$('approve').disabled&&$('dCanvas').querySelectorAll('[data-box]').length===6")
    click('approve');p.wait_for_selector('#page1');click('dupPage1')
    click('earlier2');click('close')
    assert ev("""()=>{
        let m=check(copy(db)).maps[0],q=duplicates([m])[0],t=modelData(m,'Pohja').maps[0];
        return m.decks[0].pages.length===3&&q.decks[0].pages.every(a=>a.mapId===q.id)&&
          t.decks[0].pages.every(a=>!a.notes&&!a.approved)
    }""")
    assert ev("""async()=>{
        let p=activeDeck().pages[1],a=by('e'),graph=a.widgets[4];
        a.widgets[0].local.value=20;
        let numeric=await inspectSlide(p,vEngine());
        a.widgets[0].local.value=30;
        graph.ref='map:v1';
        let rebound=await inspectSlide(p,vEngine());
        graph.ref='map:v0';
        return !numeric.issue&&!!rebound.issue
    }""")
    ev("M().frames[0].ids.push('e');window.savedMap=JSON.stringify(M())")
    dock_action(p,'play')
    stage=p.frame_locator('#audience iframe')
    def safe():
        html=stage.locator('body').inner_html()
        assert 'YKS-' not in html and ev("document.body.classList.contains('onStage')&&$('audience').open")
        return stage.locator('body').text_content()
    def press(k):
        loc=stage.locator('#'+k)
        if w<=820:loc.tap()
        else:loc.click()
    stage.locator('#next').wait_for()
    assert 'Alku' in safe() and 'Suunnitelma' not in safe()
    p.keyboard.press('ArrowRight')
    assert 'Suunnitelma' in safe() and 'Koe' not in safe()
    p.keyboard.press('Space')
    assert 'Koe' in safe() and 'Arvio' not in safe()
    press('next');assert 'Arvio' in safe()
    press('prev');assert 'Arvio' not in safe()
    press('pause');assert 'Alku' not in safe()
    press('resume');assert 'Koe' in safe()
    stage.locator('#jump').select_option('1')
    knob=stage.locator('[data-knob="0"]')
    if w<=820:
        touch=stage.locator('#touchControls input').first
        assert touch.is_visible()
        touch.focus();p.keyboard.press('ArrowRight')
        assert knob.get_attribute('aria-valuenow')=='40'
        press('reset')
    knob.focus()
    for _ in range(5):p.keyboard.press('ArrowRight')
    assert knob.get_attribute('aria-valuenow')=='80' and safe().count('80')>=2 and 'Rajalla' not in safe() and 'YKS-teksti' not in safe()
    assert ev("by('e').widgets[0].local.value===30")
    press('next');assert knob.get_attribute('aria-valuenow')=='80'
    assert stage.locator('#surface svg').evaluate("e=>getComputedStyle(e).animationName==='none'")
    press('reset');assert knob.get_attribute('aria-valuenow')=='30'
    p.keyboard.press('Escape')
    assert 'päättyi' in safe() and 'Tuki' not in safe()
    p.keyboard.press('Escape')
    assert 'päättyi' in safe()
    press('leave')
    assert ev("!runningDeck&&JSON.stringify(M())===savedMap&&by('e').widgets[0].local.value===30")
    click('page0')
    with p.expect_download() as dl:click('dSVG')
    data=dl.value.path().read_text()
    assert 'YKS-' not in data and 'Alku' in data and 'Arvio' in data and 'data-box' not in data
    with p.expect_download() as dl:click('dPNG')
    assert dl.value.path().read_bytes()[16:24]==bytes.fromhex('0000078000000438')
    click('cancel');click('close')
    ev("by('a').text='YKS-muutos'")
    dock_action(p,'play');p.wait_for_selector('#approve')
    assert ev("!runningDeck&&$('error').textContent.includes('muuttunut')")
    wait_js(p,"$('dChanges').textContent.includes('YKS-muutos')")
    click('cancel');click('close')
    assert ev("""()=>{
        let d=activeDeck(),m=M();by('a').text='Alku';
        let popped=m.edges.pop(),missing=pageMissing(d.pages[0]);m.edges.push(popped);
        let widget=by('e').widgets.shift(),gone=pageMissing(d.pages[1]);by('e').widgets.unshift(widget);
        return !!missing&&!!gone&&!pageMissing(d.pages[0])&&!pageMissing(d.pages[1])
    }""")
    ev("change(m=>m.placements.push({...placeBy('e',m),id:'peer',x:2000}));softDelete(['e'])")
    assert ev("!placeBy('e')&&!pageMissing(activeDeck().pages[1])")
    ev("softDelete(['b'])")
    assert ev("!!pageMissing(activeDeck().pages[0])")
    ev("trashMenu()");click('restore0')
    assert ev("!pageMissing(activeDeck().pages[0])&&!!check(copy(vaultData(db)))")
    p.keyboard.press('d');click('ok')
    assert ev("activeDeck().pages.length===4&&M().slides.length===1")
    open_tools(p)
    click('undo')
    assert ev("activeDeck().pages.length===3")
    ev("persist();localStorage.setItem('luotsi:launch','map')")
    reload_app(p)
    assert ev("!corrupt&&activeDeck().pages.length===3")
    dock_action(p,'play')
    stage.locator('#next').wait_for()
    press('finish');press('leave')
    click('addPage');click('fromText')
    p.fill('#dTitle','Viimeinen');p.fill('#dText','<otsikko> & lisää')
    click('approve');p.wait_for_selector('#page3')
    click('beginPage3');stage.locator('#next').wait_for()
    assert '<otsikko> & lisää' in safe()
    press('next');assert 'päättyi' in safe()
    press('leave')
    click('close')
    ev("go('demo');draw(true)")
    dock_action(p,'play');click('approve')
    stage.locator('#next').wait_for()
    press('finish');press('leave')
    assert ev("cur==='demo'&&!modal.open&&!runningDeck")
    p.keyboard.press('d');click('ok')
    assert ev("cur!=='demo'&&activeDeck().id==='quick'")
    dock_action(p,'play');click('approve');p.wait_for_selector('#playDeck')
    click('playDeck');stage.locator('#next').wait_for()
    press('finish');press('leave')
    ev("privateSlides()");click('saveView');click('ok')
    assert ev("slides().length===2&&activeDeck().pages.length===1")
    assert not errors,errors
    p.close()


def placements_test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.on('pageerror',lambda e: (print(e,flush=True),errors.append(str(e))))
    p.on('dialog',lambda d:d.accept())
    p.route("https://keissi.test/**",lambda r:r.fulfill(path=app))
    standalone_map(p)
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    p.set_default_timeout(12000)
    ev=p.evaluate
    old=ev("""()=>{
        let m=mapOf('Koe','map');m.project=true;m.features=Object.keys(optionsList);
        let a=insertBox(m,box('Lähtö',0,'a')),b=insertBox(m,box('Jatko',1,'b'));
        Object.assign(a,{kind:'task',dur:45,booking:{day:'2030-01-03',start:600},body:'Tarkenne',
          todos:[{id:'row',text:'Merkitse',once:true}],widgets:[]});
        for(let i=0;i<4;i++)a.widgets.push({id:'s'+i,kind:'range',ref:'map:v'+i,low:0,high:100,step:1,
          local:{id:'v'+i,name:'Luku '+i,type:'number',value:25}});
        a.widgets.push({id:'chart',kind:'bars',ref:'map:v0',refs:['map:v1','map:v2','map:v3']});
        a.parts=a.widgets.map(w=>'w:'+w.id);
        b.kind='task';placeBy('b',m).x=450;m.edges=[{...arrow('a','b'),rel:'before'}];
        let raw=JSON.stringify({db:{version:2,maps:[m],people:[],slots:[],templates:[]},cur:'map',dirty:false});
        localStorage.setItem('luotsi.v2',raw);localStorage.setItem('luotsi:launch','map');return raw
    }""")
    reload_app(p)
    assert ev("!corrupt&&cur==='map'&&db.version===3&&read('luotsi.v2')") == old
    ev("sel='a';draw(true)")
    p.click('#locations')
    p.click('#makePeer')
    assert ev("$('stopPlace').scrollWidth<=$('stopPlace').clientWidth")
    (p.touchscreen.tap if w<=820 else p.mouse.click)(w*.75,h*.62)
    assert ev("!placing&&M().nodes.length===2&&boxes.length===3&&by(sel)===by('a')&&links.length===1")
    ev("window.peer=sel;startInline(peer)")
    p.fill('#inline','Luonnos')
    assert ev("board.querySelector('[data-node=a] [data-title]').textContent==='Luonnos'&&by(peer).text==='Lähtö'")
    p.keyboard.press('Escape')
    assert ev("by('a').text==='Lähtö'&&board.querySelector('[data-node=a] [data-title]').textContent==='Lähtö'")
    ev("startInline(peer)")
    p.fill('#inline','Yhteinen')
    p.keyboard.press('Enter')
    assert ev("sel===peer&&by('a').text==='Yhteinen'&&counts(M()).varattu===.75")
    assert ev("""()=>{
        let camera=[tx,ty,z];locationMenu(peer);$('peer0').click();
        if(sel!=='a')return false;
        $('placeBack').click();
        return sel===peer&&[tx,ty,z].every((v,i)=>v===camera[i])
    }""")
    ev("locationMenu(peer);$('onlyHere').click();$('partHere1').click();$('ok').click()")
    assert ev("cells.length===9&&placeBy(peer).only.length===6&&!placeBy('a').only&&by('a').widgets.length===5")
    ev("locationMenu('a');$('pinHere').click()")
    ev("hubOpen('home')")
    assert ev("$('screenPins').inert")
    ev("closeHub()")
    assert ev("!$('screenPins').inert")
    assert ev("pinnedCards.length===1&&cells.length===14&&links.length===1&&M().placements.length===3")
    rect=lambda:ev("()=>{let r=document.querySelector('[data-pin]').getBoundingClientRect();return [r.x,r.y,r.width,r.height]}")
    before=rect()
    ev("zoom(z*.6);tx+=90;ty-=40;move();arrange('round')")
    assert before==rect()
    assert ev("!imageSVG().includes('data-pin')&&!JSON.stringify(db).includes('screenPins')")
    assert ev("""()=>{
        let t=copy(M()),a=by('a',t),b=by('b',t);a.wait=b.wait=true;
        t.frames=[{id:'frame',ids:[peer],due:'2030-02-01'},{id:'other',ids:['a'],due:'2030-02-03'}];
        if(limits(t,a)!=='2030-02-01')return false;
        t.edges.push({...arrow('frame','b'),rel:'before'});
        if(dependencies(t,b).length!==1||relations(t,'a').length!==1)return false;
        t.edges.shift();if(dependencies(t,b).length!==1)return false;
        t.edges.push(arrow('b','a'));if(!scheduleIssue(t).includes('→'))return false;
        t.edges.at(-1).rel='return';if(scheduleIssue(t))return false;
        t.edges=[{...arrow('a','frame'),rel:'before'}];return !!scheduleIssue(t)
    }""")
    assert ev("""()=>{
        let v=parseText(mermaid(M()).replace('Yhteinen','Päivitetty'),M());
        return v.nodes.length===2&&by(peer,v).text==='Päivitetty'&&by(peer,v)===by('a',v)&&placeBy(peer,v).only.length===6
    }""")
    assert ev("""()=>{
        let v=copy(M());v.frames=[{id:'fg',title:'Koe',ids:['a',peer],x:0,y:0,w:400,h:300,collapsed:true}];
        change(m=>m.frames=v.frames);
        let ok=boxes.length===1&&pinnedCards.length===1&&cells.length===5&&links.length===1;
        $('undo').click();return ok
    }""")
    # Real pointer drag in screen coordinates, even after camera changes.
    ev("window.beforeHistory=historyBack.length;window.oldGraph=board.querySelector('[data-cell]')")
    x,y,distance=ev("""()=>{
        let r=document.querySelector('.pinBody [data-vdo=slide]').getBoundingClientRect();
        return [r.x+r.width*.25,r.y+r.height/2,r.width*.52]
    }""")
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+distance,y,steps=4);p.mouse.up()
    assert ev("""()=>{
        let sliders=[...document.querySelectorAll('[data-vdo=slide]')].filter(e=>cells[e.closest('[data-cell]').dataset.cell].w.id==='s0');
        return sliders.length===3&&sliders.every(e=>+e.getAttribute('aria-valuenow')>65)
          &&historyBack.length===beforeHistory+1&&oldGraph.isConnected&&!by('a').widgets[0].local.log
    }""")
    ev("$('undo').click()")
    assert ev("live.result('map:v0').value===25")
    ev("$('redo').click();window.valueAfter=live.result('map:v0').value")
    assert ev("valueAfter>65")
    p.click('#pinParts_a')
    ev("$('partHere0').click();$('ok').click()")
    assert ev("pinnedCards[0].widgets[0].offMap&&!boxes.find(b=>b.id==='a').widgets[0].offMap")
    ev("$('pinParts_a').click();$('follow').click()")
    x,y=ev("""()=>{let r=document.querySelector('.pinGrip').getBoundingClientRect();return [r.x+20,r.y+12]}""")
    before=rect()
    p.mouse.move(x,y);p.mouse.down()
    p.mouse.move(x,y+(-24 if w<600 else 24),steps=3);p.mouse.up()
    assert abs(rect()[1]-before[1])>20
    p.set_viewport_size(dict(width=h,height=w))
    p.wait_for_function('''()=>{let r=document.querySelector('[data-pin]').getBoundingClientRect();
      return r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight}''')
    p.set_viewport_size(dict(width=w,height=h))
    ev("draw(true)")
    ev("window.first=screenPins()[0];show(true)")
    assert ev("!pinnedCards.length")
    ev("show(false);togglePin('b',placeBy('b'))")
    assert ev("screenPins().length===2&&($('screenPins').querySelector('.pinTabs')||pinnedCards.length===2)?true:false")
    ev("togglePin('b');window.prior=JSON.stringify(M());")
    p.locator('.pinGrip').focus()
    p.keyboard.press('ArrowUp' if w<600 else 'ArrowLeft')
    assert ev("JSON.stringify(first)!==JSON.stringify(screenPins()[0])&&JSON.stringify(M())===prior")
    reload_app(p)
    assert ev("!corrupt&&screenPins().length===1&&M().placements.length===3&&pinnedCards.length===1")
    ev("window.peer=placesOf(M(),'a')[1].id;details(peer)")
    p.fill('#text','Muutos')
    ev("$('cancel').click()")
    assert ev("by('a').text==='Yhteinen'&&document.querySelector('.pinGrip span').textContent==='Yhteinen'")
    ev("details(peer);$('text').value='Uusi';$('ok').click()")
    assert ev("!modal.open&&by('a').text==='Uusi'&&by(peer)===by('a')")
    ev("endTool({id:peer,todo:0})")
    assert ev("by('a').todos[0].done&&pinnedCards[0].taskBlock.full===1")
    ev("softDelete(['a']);change(()=>by(peer).text='Muuttunut');trashMenu();$('restore0').click()")
    assert ev("!modal.open&&links.length===1&&by('a').text==='Muuttunut'&&contentAt(peer)===contentAt('a')")
    ev("softDelete(['a']);softDelete([peer])")
    assert ev("!screenPins().length&&!by('a')&&check(copy(db))&&M().trash.length===2")
    ev("trashMenu();$('restore1').click();trashMenu();$('restore0').click()")
    assert ev("!modal.open&&links.length===1&&by('a')===by(peer)&&check(copy(db))&&M().nodes.length===2")
    assert ev("""async()=>{
        let data=JSON.parse(await vPack(db)),copyMap=check(data).maps[0];
        if(data.version!==3||placesOf(copyMap,'a').length!==2||placesOf(modelData(M(),'Koe').maps[0],'a').length!==2)return false;
        let out=canvasData();backup();loadFile(JSON.stringify(out));
        return !modal.open&&cur!=='map'&&M().nodes.length===2&&placesOf(M(),'a').length===2&&check(copy(db)).maps.length===2
    }""")
    assert ev("""()=>{
        go('map');change(m=>by('b').widgets=[{id:'reading',kind:'number',ref:'map:v0'}]);
        softDelete(['a',peer]);
        if(!M().vars.some(v=>v.id==='v0')||!check(copy(db)))return false;
        trashMenu();$('restore0').click();
        return !modal.open&&by(peer).widgets[0].local.id==='v0'&&!M().vars.some(v=>v.id==='v0')&&check(copy(db)).version===3
    }""")
    ev("go('map');locationMenu('a');$('detachHere').click()")
    assert ev("""()=>{
        let n=by(sel);
        return sel!=='a'&&n!==by(peer)&&n.widgets[0].ref!==by(peer).widgets[0].ref
          &&n.widgets[4].ref===n.widgets[0].ref&&!n.todos[0].done&&!n.booking&&by(peer).booking
          &&M().edges[0].fromNode===sel&&check(copy(db)).maps.length===2
    }""")
    assert not errors,errors
    p.close()


def timeline_frames_test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.on('pageerror',lambda e: (print(e,flush=True),errors.append(str(e))))
    p.route("https://keissi.test/**",lambda r:r.fulfill(path=app))
    standalone_map(p)
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    p.set_default_timeout(12000)
    ev=p.evaluate
    def click(selector):
        loc=p.locator(selector)
        if w<=820:loc.tap()
        else:loc.click()
    def fits():
        assert ev("phaseBar.scrollWidth<=phaseBar.clientWidth+1&&$('phaseClose').getBoundingClientRect().right<=innerWidth")
    ev("""()=>{
        let m=mapOf('Aikakoe','case');m.project=true;m.frames=[];
        ['Rajaus','Ideointi','Kokeilu','Arviointi','Käyttöön'].forEach((title,i)=>{
            let x=i%3*350,y=Math.floor(i/3)*280,id='n'+i;
            insertBox(m,Object.assign(box(title,i,id),{kind:'task',x:x+30,y:y+72}));
            m.frames.push({id:'f'+i,tone:i,title,x,y,w:310,h:210,ids:[id]});
            if(i)m.edges.push(arrow('f'+(i-1),'f'+i))
        });
        db.maps=[m];go(m.id);draw(true);localStorage.setItem('luotsi:launch','map')
    }""")
    click('#axis')
    assert ev('!phaseBar.hidden&&phaseUI.picking&&!M().phasePlan')
    for i in [2,0]:
        x,y=ev("i=>{let f=visualFrames[i];return [tx+(f.x+75)*z,ty+(f.y+26)*z]}",i)
        p.mouse.click(x,y)
    assert ev("phaseUI.p.ids.join(',')==='f2,f0'&&!M().phasePlan"),ev("phaseUI.p")
    click('#phaseFrames');click('[data-up="1"]');click('#phaseChain')
    assert ev("phaseUI.p.ids.join(',')==='f0,f1,f2,f3,f4'&&phaseUI.knobs.length===4")
    click('#phaseSpan');p.fill('#phaseCount','10');click('#ok')
    assert ev('phaseUI.span.days===70&&!M().start&&!M().end')
    p.fill('#phaseEnd','2032-03-10')
    assert ev("M().end==='2032-03-10'&&!M().phasePlan&&phaseUI.span.start==='2032-01-01'")
    click('#phaseApply')
    assert ev("M().phasePlan.cuts.join(',')==='0.2,0.4,0.6,0.8'")
    ev("""()=>{
        let m=M();
        db.people=[{id:'p',name:'Tekijä',tag:'tekija'},{id:'r',name:'Pari',tag:'pari'}];
        m.members=['p','r'];
        Object.assign(by('n1'),{dur:90,people:['p'],mode:'free',due:'2032-01-28'});
        Object.assign(by('n2'),{dur:30,people:['p'],mode:'joint',booking:{day:'2032-01-29',start:570,manual:true}});
        Object.assign(by('n3'),{dur:30,people:['p','r'],mode:'joint'});
        db.slots=[15,16,45,46].map((d,i)=>({id:'s'+i,day:'2032-0'+(d>31?'2-':'1-')+(d>31?d-31:d),mapId:m.id,who:[i===3?'r':'p'],start:540,end:600,use:'any'}));
        db.slots.push({...db.slots[0],id:'overlap'});
        persist();draw();window.orig=JSON.stringify(db);window.sceneEl=$('scene')
    }""")
    assert ev("phaseUI.issues.some(v=>v.includes('yhteistä'))&&!phaseUI.issues.some(v=>v.includes('puuttuu'))")
    # Negative test: an earlier project deadline must not invalidate promises.
    p.fill('#phaseEnd','2032-01-28')
    assert ev("M().end==='2032-03-10'&&$('phaseEnd').value===M().end")
    handle=p.locator('.phaseKnob').first
    rect=handle.bounding_box()
    x=rect['x']+rect['width']/2;y=rect['y']+rect['height']/2
    dx=ev("$('phaseTrack').getBoundingClientRect().width/70*3")
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+dx,y,steps=6);p.mouse.up()
    assert ev("phaseUI.ticks.join(',')==='0,17,28,42,56,70'&&sceneEl===$('scene')"),ev('phaseUI.ticks')
    assert ev("phaseUI.issues.some(v=>v.includes('puuttuu'))&&JSON.stringify(db)===orig")
    fits()
    click('#phaseRevert')
    assert ev("JSON.stringify(db)===orig")
    p.locator('.phaseKnob').nth(1).press('ArrowRight')
    assert ev("phaseUI.issues.some(v=>v.includes('varaus säilyy'))&&JSON.stringify(db)===orig")
    click('#phaseApply');click('#phaseClose')
    assert ev("phaseBar.hidden&&by('n2').booking.day==='2032-01-29'&&by('n1').due==='2032-01-28'&&M().phasePlan.cuts[1]===29/70")
    click('#undo');assert ev("M().phasePlan.cuts[1]===0.4")
    click('#redo');reload_app(p)
    assert ev("!corrupt&&phaseBar.hidden&&M().phasePlan.cuts[1]===29/70")
    click('#axis');fits()
    click('.phaseKnob >> nth=0');click('#phasePlus');click('#phaseClose');click('#axis')
    assert ev('phaseUI.ticks[1]===15&&M().phasePlan.cuts[0]===0.2')
    click('#phaseRevert')
    ev("removeFrame(frameBy(M(),'f1'))")
    assert ev("M().phasePlan.ids.length===4&&phaseUI.knobs.length===3")
    ev("trashMenu();$('restore0').click()")
    assert ev("M().phasePlan.ids.length===5&&check(copy(db))")
    ev("useModel(modelData(M(),'Uusi'))")
    p.select_option('#dateMode','clear');p.fill('#modelDuration','140');click('#ok')
    assert ev("!M().end&&M().phasePlan.days===140&&M().phasePlan.cuts[1]===29/70&&!by('n2').booking&&check(copy(db))")
    click('#axis');assert ev('phaseUI.ticks[2]===58')
    click('#phaseIssues');click('#close')
    # No calendar needed. Draft handles stay strictly ordered on small spans.
    assert ev("""()=>{
        let m=M(),p=phaseUI.p,old=JSON.stringify(m);
        delete p.days;phaseRender();phaseMove(0,.27);
        if(phaseUI.ticks[1]!==2700||!$('phaseTrack').textContent.includes('27 %'))return false;
        phaseMove(0,1);
        if(p.cuts[0]>=p.cuts[1]||JSON.stringify(m)!==old)return false;
        p.days=3;phaseRender();if(!$('phaseApply').disabled)return false;
        $('phaseRevert').click();
        let exported=check(copy(vaultData(db)));
        if(exported.maps.find(a=>a.id===cur).phasePlan.cuts[1]!==29/70)return false;
        let bad=copy(db);bad.maps.at(-1).phasePlan.cuts[0]=1;
        try{check(bad);return false}catch{}
        // Nonlinear and feedback routes must not imply a serial order.
        let branch=copy(m);branch.edges.push(arrow('f0','f3'));
        if(phaseChain(branch))return false;
        branch.edges.at(-1).rel='return';
        return phaseChain(branch).length===5
    }""")
    ev("phaseHide();let child=mapOf('Ali','nested');M().nodes[0].child=child.id;db.maps.push(child);go(child.id,true);phaseOpen()")
    p.fill('#phaseEnd','2033-01-14')
    assert ev("projectGroup()[0].end==='2033-01-14'&&!M().end")
    assert not errors,errors
    p.close()



def frames_test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("https://keissi.test/**",lambda r:r.fulfill(path=app))
    standalone_map(p)
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    p.set_default_timeout(12000)
    ev=p.evaluate
    ev("""()=>{
        let m=mapOf('Kehykset','demoFrames');m.features=Object.keys(optionsList);m.project=true;
        ['a','b','c','d'].forEach((id,i)=>insertBox(m,Object.assign(box(id,0,id),{kind:'task',x:[30,340,740,240][i],y:i===3?380:80})));
        m.frames=[{id:'fg',title:'Ryhmä',x:0,y:0,w:620,h:240,ids:['a','b']}];
        db.maps=[m];go(m.id);draw(true);persist()
    }""")
    reload_app(p)
    assert ev("!corrupt&&M().id==='demoFrames'&&boxes.length===4")
    ev("go(cur);draw(true)")
    def point(expr):
        return ev("()=>{let f=visualFrames[0],g=visualFrames[1],c=boxes.find(n=>n.id==='c'),[x,y]=["+expr+"];return [tx+x*z,ty+y*z]}")
    def drag(start,end):
        p.mouse.move(*point(start));p.mouse.down()
        p.mouse.move(*point(end),steps=5);p.mouse.up()
    def click(expr):
        (p.touchscreen.tap if w<=820 else p.mouse.click)(*point(expr))
    port="f.x+f.w-26,f.y+26"
    drag(port,'c.cx,c.cy')
    assert ev("links.length===1&&links[0].fromNode==='fg'&&links[0].toNode==='c'&&!links[0].line")
    assert ev("links[0].p[0][0]===620&& !imageSVG().includes('data-frame-port')")
    ev("act('line',[links[0].id]);act('dash',[links[0].id])")
    assert ev("links[0].dash&&links[0].line")
    ev("act('reverse',[links[0].id])")
    assert ev("links[0].fromNode==='c'&&links[0].toNode==='fg'&&!links[0].line")
    ev("softDelete([links[0].id]);trashMenu();$('restore0').click()")
    assert ev("links.length===1&&!modal.open")
    ev("softDelete([links[0].id]);sel='c';draw()")
    drag("c.x+c.w,c.cy","f.x+42,f.y+25")
    assert ev("links.length===1&&links[0].fromNode==='c'&&links[0].toNode==='fg'")
    ev("softDelete([links[0].id]);draw(true)")
    drag("360,420","310,178")
    assert ev("frameOf(M(),'d')?.id==='fg'&&visualFrames[0].ids.length===3")
    ev("draw(true)")
    drag("f.x+60,f.y+24","f.x+120,f.y+80")
    assert ev("M().frames[0].x>48&&placeBy('a').x===M().frames[0].x+30&&placeBy('b').y===M().frames[0].y+80")
    assert ev("placeBy('d').x>=M().frames[0].x+29&&placeBy('c').x===740")
    ev("draw(true)")
    drag("placeBy('d').x+110,placeBy('d').y+45","c.cx,placeBy('d').y+45")
    assert ev("!frameOf(M(),'d')&&frameOf(M(),'b')")
    ev("draw(true)")
    # A narrower frame must wrap, not clip text or spring back to its old width.
    p.keyboard.down('Shift')
    drag("f.x+f.w,f.y+f.h/2","f.x+323,f.y+f.h/2")
    p.keyboard.up('Shift')
    assert ev("visualFrames[0].w<355&&placeBy('b').y>=placeBy('a').y+90&&placeBy('a').width===246")
    ev("draw(true)")
    old=ev("placeBy('b').y")
    drag("f.x+f.w-10,f.y+f.h-10","f.x+f.w+48,f.y+f.h+58")
    assert ev("placeBy('b').y")>old
    ev("$('undo').click()")
    drag("f.x+f.w-26,f.y+26","c.cx,c.cy")
    assert ev("links[0]?.fromNode==='fg'&&links[0].toNode==='c'")
    ev("$('undo').click();$('undo').click()")
    assert ev("placeBy('a').y===placeBy('b').y&&!links.length")
    ev("$('redo').click();$('redo').click()")
    assert ev("placeBy('a').y!==placeBy('b').y&&links.length===1")
    ev("""()=>{
        change(m=>{m.frames.push({...rectFor(boxes.filter(n=>n.id==='d')),title:'Toinen',id:'gg',ids:['d']});
        m.frames[0].collapsed=true;m.edges.push(arrow('a','b'))},true)
    }""")
    assert ev("boxes.length===2&&links.length===1")
    click(port)
    assert ev("join==='fg'")
    click("g.x+40,g.y+25")
    assert ev("!join&&links.length===2&&links.some(l=>l.toNode==='gg'&&l.fromNode==='fg')")
    offsets="['a','b'].map(id=>[placeBy(id).x-M().frames[0].x,placeBy(id).y-M().frames[0].y])"
    inside=ev(offsets)
    ev("arrange('horiz')")
    assert inside==ev(offsets)
    assert ev("M().frames[0].collapsed&&visualFrames[1].x>visualFrames[0].x")
    click("f.x+42,f.y+24")
    assert ev("links.length===3&&boxes.length===4")
    for kind in ['vert','horiz','round']:
        ev("k=>arrange(k)",kind)
        assert inside==ev(offsets)
        assert ev("""k=>{
            let [f,g]=visualFrames,c=placeBy('c'),axis=k==='vert'?'y':'x';
            let items=[f,g,...boxes.filter(b=>!frameOf(M(),b.id))];
            if(items.some((v,i)=>items.slice(i+1).some(a=>v.x<a.x+a.w&&v.x+v.w>a.x&&v.y<a.y+a.h&&v.y+v.h>a.y)))return false;
            if(!boxes.every(b=>{let t=visualFrames.find(v=>v.ids.includes(b.id));return !t||b.x>=t.x+28&&b.x+b.w<=t.x+t.w-28&&b.y>=t.y+67&&b.y+b.h<=t.y+t.h-29}))return false;
            return links.length===3&&links.every(l=>l.p.flat().every(Number.isFinite))&&
              (k==='round'||f[axis]<g[axis]&&f[axis]<c[axis])
        }""",kind)
    assert ev("""()=>{
        let t=copy(M());t.edges.forEach(e=>e.rel='before');
        let a=by('a',t),c=by('c',t);a.due='2030-02-01';c.due='2030-01-15';c.wait=true;
        return relations(t,'a').length===3&&!!scheduleIssue(t)&&dependencies(t,c).length===2
    }""")
    ev("change(m=>m.frames[0].locked=true)")
    before=ev("['a','b','fg'].map(id=>{let b=placeBy(id)||frameBy(M(),id);return [b.x,b.y]})")
    ev("arrange('vert')")
    assert before==ev("['a','b','fg'].map(id=>{let b=placeBy(id)||frameBy(M(),id);return [b.x,b.y]})")
    ev("frameEdit(frameBy(M(),'fg'));$('unframe').click()")
    assert ev("M().frames.length===1&&M().nodes.length===4&&links.length===1")
    reload_app(p)
    ev("trashMenu();$('restore0').click()")
    assert ev("!modal.open&&visualFrames.length===2&&links.length===3&&!corrupt")
    reload_app(p)
    assert ev("!corrupt&&links.length===3&&check(copy(db))&&duplicates([M()])[0].edges.length===3")
    assert ev('''()=>{
        go(cur);let m=M(),text=mermaid(m),v=parseText(text,m);
        if(!text.includes('subgraph fg')||v.edges.length!==3||!frameBy(v,'fg').ids.includes('a'))return false;
        let data=canvasData(),ids=new Set(data.nodes.map(a=>a.id));
        if(data.nodes.length!==6||!data.edges.every(e=>ids.has(e.fromNode)&&ids.has(e.toNode)))return false;
        loadFile(JSON.stringify(data));
        return M().id!==m.id&&M().nodes.length===4&&visualFrames.length===2&&links.length===3&&check(copy(db)).maps.length===2
    }''')
    assert ev('''()=>{
        let m=M(),bad=copy(m);bad.frames[0].id='a';
        try{check({version:2,maps:[bad]});return false}catch{}
        let t=modelData(m,'Kehysmalli');check({...copy(db),templates:[t]});
        return t.maps[0].edges.some(e=>e.fromNode==='fg'&&e.toNode==='gg')
    }''')
    # The header chooses a local layout, scoped and undoable, including on touch.
    ev("M().frames.sort((a,b)=>a.id.localeCompare(b.id));M().frames[0].locked=false;M().layoutKind='horiz';draw(true)")
    before_local=ev("JSON.stringify(M())")
    outside=ev("[placeBy('c'),placeBy('d'),M().frames[1],tx,ty,z]")
    click("f.x+f.w-70,f.y+26")
    p.click('#insidehoriz')
    assert ev("!modal.open&&placeBy('a').x<placeBy('b').x&&M().frames[0].layoutKind==='horiz'")
    assert ev("[placeBy('c'),placeBy('d'),M().frames[1],tx,ty,z]")==outside
    ev("$('undo').click()")
    assert before_local==ev("JSON.stringify(M())")
    click("f.x+f.w-114,f.y+26")
    assert ev("!!inlineState")
    p.fill('#inline','Lisäys')
    p.keyboard.press('Enter')
    assert ev("M().frames[0].ids.includes(sel)&&M().edges.length===3")
    ev("$('undo').click();sel='c';draw(true)")
    dock_action(p,'addFrame')
    assert ev("$('mem2').checked")
    ev("$('fname').value='Oma';$('ok').click()")
    assert ev("M().frames.length===3&&frameOf(M(),'c').title==='Oma'")
    ev("$('undo').click()")
    p.keyboard.press('Shift+f')
    assert ev("modal.open&&!!$('fname')")
    ev("$('cancel').click();draw(true)")
    p.keyboard.down('Shift')
    assert ev("hot()&&board.querySelectorAll('[data-act][data-id=fg]').length===7")
    def frame_command(cmd):
        box=p.locator(f'[data-id=fg][data-act={cmd}]').bounding_box()
        p.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
    frame_command('paint')
    frame_command('shape')
    frame_command('lock')
    assert ev("M().frames[0].shape===1&&M().frames[0].locked&&M().frames[0].tone===1")
    frame_command('lock')
    frame_command('copy')
    p.keyboard.up('Shift')
    assert ev("M().frames.length===3&&M().nodes.length===6&&M().frames[2].ids.every(id=>!['a','b'].includes(id))&&M().edges.length===4")
    ev("$('undo').click()")
    assert ev("M().frames.length===2&&M().nodes.length===4")
    # Independent cards need no artificial edges. Moving their frame preserves
    # their spacing and reuses the DOM of cards outside the group.
    assert ev("""()=>{
        let m=M(),f=frameBy(m,'fg');
        f.locked=false;m.edges=[arrow('fg','gg')];
        placeBy('a').x=placeBy('b').x;placeBy('a').y=placeBy('b').y;draw();
        arrange('vert');
        if(placeBy('a').x!==placeBy('b').x||placeBy('a').y!==placeBy('b').y)return false;
        let outside=JSON.stringify([placeBy('c'),placeBy('d'),frameBy(m,'gg')]);
        frameAction('arrange',f);
        let [a,b]=['a','b'].map(id=>boxes.find(v=>v.id===id));
        if(links.length!==1||a.x+a.w>b.x||outside!==JSON.stringify([placeBy('c'),placeBy('d'),frameBy(m,'gg')]))return false;
        let x=placeBy('a').x,dx=placeBy('b').x-x,d=drag={frame:f.id,moved:true};
        moveTool(d,18,8);let el=board.querySelector('[data-node="c"]');
        moveTool(d,42,12);
        let ok=el===board.querySelector('[data-node="c"]')&&x!==placeBy('a').x&&placeBy('b').x-placeBy('a').x===dx;
        resetDrag();return ok&&placeBy('a').x===x
    }""")
    # A new empty frame reserves space even next to a folded group. Existing
    # cards stay still. The route and arrow style do not depend on distant cards.
    assert ev("""()=>{
        let m=mapOf('Reitit','routes');
        for(let [id,x,y] of [['up',0,0],['down',0,260],['far',4000,0]])insertBox(m,{...box(id,0,id),x,y});
        m.edges=[arrow('down','up')];db.maps=[m];go(m.id);draw(true);
        let edge=board.querySelector('[data-edge] path'),stroke=edge.getAttribute('stroke');
        if(edge.hasAttribute('stroke-dasharray')||links[0].p.some(([x])=>x>246))return false;
        placeBy('down').y=-260;draw();
        if(board.querySelector('[data-edge] path').getAttribute('stroke')!==stroke)return false;
        m.edges[0].dash=true;placeBy('down').y=260;draw();
        if(!board.querySelector('[data-edge] path').hasAttribute('stroke-dasharray'))return false;
        let before=JSON.stringify(m.placements);
        z=1;tx=W()/2-120;ty=H()/2-40;move();
        let overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
        for(let i=0;i<3;i++){
            newFrame();$('ok').click();
            if(modal.open||!m.frames?.[i])return false;
            let f=m.frames[i],taken=allBoxes.concat(m.frames.slice(0,i));
            if(f.ids.length||taken.some(v=>overlap(f,v))||JSON.stringify(m.placements)!==before)return false;
            f.collapsed=true;draw()
        }
        let f={id:'inside',ids:['up','down'],x:0,y:0,w:300,h:420,title:'Suunnat'};
        m.frames.push(f);m.layoutKind='round';draw();
        for(let kind of ['vert','horiz','round']){
            act('arrange',[f.id]);$('inside'+kind).click();
            if(f.layoutKind!==kind||m.layoutKind!=='round'||placeBy('far').x!==4000)return false;
            if(kind==='horiz'&&placeBy('up').x<=placeBy('down').x)return false;
            if(kind==='vert'&&placeBy('up').y<=placeBy('down').y)return false
        }
        return check(copy(db))!=null
    }""")
    assert not errors,errors
    p.close()


def sections_test(browser,w,h):
    # Exercise the compact map's quick editors. The workspace uses the side panel (tyotila.py).
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    standalone_map(p)
    p.on('pageerror',lambda e: (print(e,flush=True),errors.append(str(e))))
    p.on('dialog',lambda d:d.accept())
    p.route("https://keissi.test/**",lambda r:r.fulfill(path=app))
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    p.set_default_timeout(12000)
    ev=p.evaluate
    ev("""()=>{
        let m=mapOf('Sisällöt','map');
        ['a','b','c'].forEach((id,i)=>insertBox(m,{...box(id,0,id),x:320*i,y:40}));
        by('b',m).note='YKS-muistiinpano';
        db.maps=[m];go(m.id);draw(true);persist()
    }""")
    def tap(selector):
        if w<=820:p.tap(selector)
        else:p.click(selector)
    def quick(id,kind):
        ev("draw(true)")
        if w<=820:
            ev("menu()")
            tap("#sticky")
        else:p.keyboard.down('Shift')
        tap(f'[data-id="{id}"][data-act="addPart"]')
        if w>820:p.keyboard.up("Shift")
        tap('#fast'+kind)
        assert not ev("!!$('pBody')") # no big editor
    quick('b','body')
    p.fill('#fastText','Yksi')
    tap('#ok')
    quick('b','body')
    p.fill('#fastText','Kaksi')
    tap('#ok')
    assert ev("by('b').body==='Yksi'&&by('b').blocks[0].text==='Kaksi'&&board.querySelectorAll('[data-prose]').length===2")
    ev("details('b');$('vAdd').click();$('nBody').click()")
    p.fill('#qCards [data-part^="b:"] textarea >> nth=1','Kolme')
    ev("""()=>{
        let el=$('qCards').lastElementChild;
        el.querySelector('.kEye').click();shiftPart(el,-1);dismiss()
    }""")
    assert ev("by('b').blocks[0].offMap&&by('b').blocks[0].text==='Kolme'&&board.querySelectorAll('[data-prose]').length===2")
    quick('a','share')
    tap('[data-node=b] [data-title]')
    tap('#sharePart0')
    assert ev("M().edges.length===0&&by('a').blocks[0].source==='b'&&usedBy('b').length===1")
    assert 'Kolme' not in p.inner_text('body') and 'YKS-' not in ev('scene(true)')
    ev("draw(true)")
    tap('[data-node=a] [data-prose=body]')
    p.fill('#fastText','Yhteinen')
    tap('#ok')
    assert ev("by('b').body==='Yhteinen'&&board.textContent.split('Yhteinen').length===3")
    ev("$('undo').click()")
    assert ev("by('b').body==='Yksi'")
    ev("$('redo').click();draw(true)")
    tap('[data-node=b] [data-prose=body]')
    p.fill('#fastText','Päivittyi')
    tap('#ok')
    assert 'Päivittyi' in p.locator('[data-node=a]').text_content()
    quick('a','share')
    tap('[data-node=c] [data-title]')
    assert ev("by('a').blocks.length===2&&by('a').blocks[1].source==='c'&&!M().edges.length")
    ev("draw(true)")
    tap('[data-node=a] [data-source=c] [data-prose=title]')
    p.fill('#fastText','Uusi nimi')
    tap('#ok')
    assert ev("by('c').text==='Uusi nimi'")
    quick('b','list')
    p.fill('#fastRows','Tehtävä')
    tap('#ok')
    ev('draw(true)')
    tap('[data-node=a] [data-todo="0"]')
    assert ev("todoDone(M(),by('b'),by('b').todos[0])&&!by('a').todos")
    quick('b','range')
    tap('#ok')
    ev('draw(true)')
    tap('[data-node=a] [data-vdo=slide]')
    assert ev("by('b').widgets[0].local.value>0&&cells.length===2&&by('a').widgets==null")
    assert ev("""async()=>{
        let data=await vPack(db),d=JSON.parse(data);
        return d.version===4&&check(await vUnpack(d))&&thawData((await readLocal()).body).version===4
    }""")
    reload_app(p)
    assert ev("!corrupt&&by('a').blocks.length===2&&by('b').blocks[0].offMap")
    ev("softDelete(['b'])")
    assert 'Lähde puuttuu' in p.locator('[data-node=a]').text_content()
    reload_app(p)
    ev("trashMenu();$('restore0').click();draw(true)")
    assert 'Päivittyi' in p.locator('[data-node=a]').text_content()
    tap('[data-node=a] [data-source=b] [data-shared]')
    tap('#shareCopy')
    assert ev("!by('a').blocks[0].source&&by('a').blocks[0].text.includes('Päivittyi')&&by('b').body==='Päivittyi'")
    ev("$('undo').click();draw(true)")
    tap('[data-node=a] [data-source=b] [data-shared]')
    tap('#shareRemove')
    assert ev("by('a').blocks.length===1&&by('b').body==='Päivittyi'")
    ev("$('undo').click();details('b');$('vAdd').click();$('nShare').click()")
    tap('#findSource')
    tap('#src0')  # embeds are excluded, so only A's title is available
    ev('dismiss();draw(true)')
    assert ev("!!by('b').blocks.find(b=>b.source==='a')&&!board.querySelector('[data-source] [data-source]')&&check(copy(db))!=null")
    assert ev("""()=>{
        let m=M(),a=by('a'),b=by('b');
        m.placements.push({...placeBy('b'),id:'peer',x:1100});draw(true);
        softDelete(['b']);draw(true);
        return by('peer').id==='b'&&board.querySelector('[data-node=a]').textContent.includes('Päivittyi')&&check(copy(db))!=null
    }""")
    # The source choice is keyed by content and stable section ID, even after
    # a reorder, a rename or removal of the original place. No links are created.
    ev("""()=>{
        let b=by('b'),a=by('a'),t=b.blocks.find(v=>v.text==='Kaksi');
        sharedMenu('a','b:'+a.blocks[0].id);$('shareScope').click();
        $('sharePart'+(2+ownSections(b).indexOf('b:'+t.id))).click();
        b.text='Nimetty uudelleen';b.parts.reverse();draw(true)
    }""")
    assert ev("""()=>{
        let a=board.querySelector('[data-node=a]').textContent;
        return a.includes('Kaksi')&&!a.includes('Päivittyi')&&a.includes('Nimetty uudelleen')&&!M().edges.length
    }""")
    assert ev("""()=>{
        let n=by('b'),b=n.blocks.find(t=>t.text==='Kaksi');
        return partResult(n,'b:'+b.id,live,M()).text==='Kaksi'&&ownSections(by('a')).length===0
    }""")
    ev("""()=>{
        details('a');$('text').value='Kesken';$('vAdd').click();$('nShare').click();vEndPick(null)
    }""")
    assert ev("modal.open&&$('text').value==='Kesken'")
    ev("$('cancel').click()")
    for kind in ['input','number','bars','more']:
        quick('c',kind)
        if kind=='more':tap('#fastswitch')
        if kind=='bars':p.fill('#kSingle [id$="_Data"]:visible','10\n20')
        assert ev("modal.scrollWidth<=modal.clientWidth+1")
        tap('#ok')
        assert ev("!modal.open"),(kind,ev("$('error').textContent"))
    assert ev("""()=>{
        let c=by('c'),d=copy(wireData(db));
        if(c.widgets.map(w=>w.kind).join()!=='input,number,bars,switch'||!check(copy(d)))return false;
        let a=d.maps[0].nodes.find(n=>n.id==='a');a.blocks[0].source='a';
        try{check(d);return false}catch{}
        let before=JSON.stringify(by('a').blocks);loadFile(JSON.stringify(canvasData()));
        return cur!=='map'&&before===JSON.stringify(by('a').blocks)&&!corrupt
    }""")
    assert not errors,errors
    p.close()


def view_scroll_test(browser,w,h):
    """Keep the live track still even if rows above and below it disappear."""
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("https://keissi.test/**",lambda r:r.fulfill(path=app))
    p.goto('https://keissi.test/')
    ev=p.evaluate
    ev('keissiReady')
    ev("""()=>{
        let m=mapOf('Kokeilu','m');m.auto=false;m.project=true;
        insertBox(m,{...box('Säädin',0,'a'),x:0,y:0,widgets:[
          {id:'one',kind:'range',ref:'m:x',low:0,high:100,step:1,label:'Arvo',
           local:{id:'x',type:'number',value:10,name:'Arvo'}}]});
        insertBox(m,{...box('Tulos',0,'b'),x:380,y:0,widgets:[
          {id:'two',kind:'number',label:'Lasku',expr:'=[Arvo]*2'},
          {id:'three',kind:'message',message:'Ehdollinen rivi',when:'=[Arvo] < 50'}]});
        let items=[];
        for(let i=0;i<2;i++){
          for(let j=0;j<12;j++)items.push(nvRef(m,m.placements[1],'w:two'));
          items.push(nvRef(m,m.placements[1]),nvRef(m,m.placements[0]),nvRef(m,m.placements[1],'w:three'))
        }
        db.maps=[m];db.views=[{id:'v',name:'Pitkä näkymä',items}];go('m');draw(true);
        if(wsSplit)wsSetPane(true,'live','v');
        nvUse('v')
    }""")
    def settle():
        ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
    settle()
    touch=p.context.new_cdp_session(p) if w<=820 and browser.browser_type.name=='chromium' else None
    for area in (['nvScroll','wsLiveWrap'] if w>=980 else ['nvScroll']):
        for i in [0,1]:
            track=p.locator('#'+area+' .nvRange').nth(i)
            track.evaluate("""(bar,opts)=>{
                let box=$(opts[0]);
                if(opts[1])box.scrollTop=box.scrollHeight;
                else box.scrollTop+=bar.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight/2
            }""",[area,i])
            settle()
            rect=track.bounding_box()
            def stable():
                pos=track.bounding_box()
                assert pos and abs(pos['y']-rect['y'])<1,(area,i,rect,pos)
            for ratio in [.85,.15]:
                x=rect['x']+rect['width']*ratio
                y=rect['y']+22
                start=rect['x']+rect['width']*(1-ratio)
                if touch:
                    for j in range(5):
                        touch.send('Input.dispatchTouchEvent',{'type':'touchMove' if j else 'touchStart',
                           'touchPoints':[{'x':start+(x-start)*j/4,'y':y}]})
                    settle()
                    stable()
                    touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                elif w<=820:
                    p.touchscreen.tap(x,y)
                else:
                    p.mouse.move(start,y)
                    p.mouse.down()
                    p.mouse.move(x,y,steps=4)
                    settle()
                    stable()
                    p.mouse.up()
                settle()
                stable()
                value=ev("by('a').widgets[0].local.value")
                assert (value>50)==(ratio>.5), (area,i,value)
                assert p.locator('#'+area+' .nvNumber').first.text_content()==str(value*2)
            if i:
                ev("name=>$(name).scrollTop=0",area)
                settle()
                assert ev("name=>$(name).scrollTop===0",area)
    if touch:touch.detach()
    assert not errors,errors
    p.close()


def views_test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.on('pageerror',lambda e: (print(e,e.stack,flush=True),errors.append(str(e))))
    p.route("https://keissi.test/**",lambda r:r.fulfill(path=app))
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    p.set_default_timeout(12000)
    ev=p.evaluate
    ev("""()=>{
        localStorage.setItem('luotsi:launch','map');
        let m=mapOf('Laskenta','map'),q=mapOf('Muistiinpanot','work');
        insertBox(m,{...box('Työ',0,'a'),x:0,y:0,body:'Ensimmäinen vaihe',kind:'slider',value:59,low:0,high:100,step:1,
           widgets:[{id:'one',kind:'range',ref:'map:x',local:{id:'x',type:'number',value:12,name:'Pisteet'},low:0,high:100,step:1,label:'Pisteet'}],
           todos:[{id:'todo',text:'Alku',people:[],finished:[],once:true}]});
        insertBox(m,{...box('Seuranta',1,'b'),x:330,y:0,widgets:[{id:'two',kind:'number',expr:'=[Pisteet]*2',label:'Yhteensä'},
          {id:'r',kind:'ring',ref:'map:x',goal:100,low:0,label:'Tavoite'}]});
        insertBox(q,{...box('Runko',0,'c'),x:0,y:0,body:'Teksti',widgets:[{id:'s',kind:'switch',ref:'work:y',local:{id:'y',type:'bool',value:true,name:'Valittu'},label:'Valittu'}]});
        db.maps=[m,q];go('map');draw(true);persist()
    }""")
    def tap(s):
        (p.tap if w<=820 else p.click)(s)
    def act(a,parent='#nv'):
        tap(parent+' [data-nva="'+a+'"]')
    def pick(label,whole=False):
        loc=p.locator('[data-nvspot][aria-label="'+label+'"] rect')
        (loc.tap if w<=820 else loc.click)(**({'position':{'x':12,'y':9}} if whole else {}))
    open_tools(p)
    tap('#nvOpen')
    assert ev("!$('nv').hidden && $('nvSync').dataset.state==='off'")
    act('new')
    p.fill('#nvName','Päivän tilanne')
    for el in ['nvPin','nvStart','nvSource']:tap('#'+el)
    act('pick')
    tap('#nvFind')
    p.fill('#nvQuery','Valittu')
    tap('#nvFindList [data-result="0"]')
    assert ev("nv.draft.items[0].part==='w:s'&&cur==='map'")
    tap('#nvFindList [data-result="0"]')
    tap('#nvFind')
    pick('Työ · Koko ruutu',True)
    pick('Seuranta · Koko ruutu',True)
    p.select_option('#nvMap','work')
    pick('Runko · Teksti')
    pick('Runko · Valittu')
    assert ev("nv.draft.items.length===4 && project('work').nodes[0].widgets[0].local.value===true")
    tap('#nvSee')
    assert ev("nv.mode==='preview' && !db.views && $('nv').querySelector('.nvBody').inert")
    act('resume')
    p.fill('[data-nvr="2"] [data-nvlabel]','Muistio')
    act('half','[data-nvr="2"]')
    act('half','[data-nvr="3"]')
    act('heading')
    p.fill('[data-nvr="4"] [data-nvlabel]','Yhteenveto')
    act('up','[data-nvr="4"]')
    act('line')
    act('save')
    assert ev("""()=>nv.mode==='use'&&cur==='map'&&db.maps.length===2&&db.maps[0].nodes.length===2&&
        nvFind(nv.id).items[3].kind==='heading'&&document.querySelector('.nvNumber').textContent==='24'&&
        $('nvScroll').scrollWidth===$('nvScroll').clientWidth&&document.querySelectorAll('.nvCard').length===4&&
        $('nvPage').innerText.includes('Muistio')&&!modal.open""")
    reload_app(p)
    assert ev("async()=>{await localQueue;return nv.mode==='use'&&thawData((await readLocal()).body).version===6}")
    if w<=390 and browser.browser_type.name=='chromium':
        touch=p.context.new_cdp_session(p)
        def swipe(dx,dy):
            loc=p.locator('.nvRange').nth(1)
            loc.evaluate("a=>a.scrollIntoView({block:'center'})")
            rect=loc.bounding_box()
            for i in range(10):
                touch.send('Input.dispatchTouchEvent',{'type':'touchStart' if not i else 'touchMove',
                  'touchPoints':[{'x':rect['x']+rect['width']*.24+dx*i/9,'y':rect['y']+22+dy*i/9}]})
            touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        swipe(0,-110)
        assert ev("by('a').widgets[0].local.value===12")
        p.wait_for_timeout(250)
        swipe(85,0)
        assert ev("by('a').widgets[0].local.value>30")
        touch.detach()
        # Chromium suppresses a tap immediately after a swipe.
        p.wait_for_timeout(250)
        ev("$('nvScroll').scrollTop=0")
    else:
        loc=p.locator('.nvRange').nth(1)
        (loc.tap if w<=820 else loc.click)()
        assert ev("by('a').widgets[0].local.value>30")
    assert ev("""()=>{
        let h=$('nvPage').querySelector('input[aria-label=Pisteet]');
        h.value=23;h.dispatchEvent(new Event('input',{bubbles:true}));
        if(document.querySelector('.nvNumber').textContent!=='46'||by('a').widgets[0].local.value!==23)return false;
        h.dispatchEvent(new Event('change',{bubbles:true}));return live.result('map:x').value===23
    }""")
    act('tick')
    assert ev("by('a').todos[0].done")
    p.fill('.nvAdd input','Toinen')
    tap('.nvAdd button')
    assert ev("by('a').todos.length===2")
    act('removeTask','[data-nvt="1"]')
    assert ev("by('a').todos.length===2")
    act('yes')
    assert ev("by('a').todos.length===1")
    act('switch')
    assert ev("!project('work').nodes[0].widgets[0].local.value&&!modal.open")
    act('prose','.nvCard.half')
    p.fill('.nvWriting textarea','Korjattu')
    tap('.nvWriting .nvPrimary')
    assert ev("project('work').nodes[0].body==='Korjattu'&&by('a').body==='Ensimmäinen vaihe'")
    act('menu','.nvCard.half')
    act('source')
    assert ev("!nv&&cur==='work'&&sel==='c'&&!modal.open")
    ev("change(()=>by('c').body='Kartalta')")
    tap('#nvReturn')
    assert ev("$('nvPage').innerText.includes('Kartalta')")
    act('fold','.nvCard.half')
    assert ev("document.querySelector('.nvCard.half .nvBody').hidden")
    act('fold','.nvCard.half')
    act('home','#nvDock')
    act('fav')
    assert ev("""async()=>{
        let d=JSON.parse(await vPack(db));if(d.version!==6||!d.views||d.views[0].items[2].map!=='work')return false;
        let a=check(d);mergeWorkspace(a);
        let b=db.views[1];
        return b.id!==db.views[0].id&&b.items[2].map===db.maps[3].id&&nvSource(b.items[2]).n===db.maps[3].nodes[0]
    }""")
    assert ev("""()=>{
        let q=project('work'),old=q.nodes.pop();nvShow();if(!document.querySelector('.nvMissing'))return false;
        q.nodes.push(old);nvShow();return !document.querySelector('.nvMissing')
    }""")
    # New sections follow whole cards. A single section does not expand into a whole card.
    assert ev("""()=>{
        let q=project('work').nodes[0],m=project('map'),n=by('a',m);
        q.blocks=[{id:'secret',text:'Muu osio'}];n.blocks=[{id:'para',text:'Kappale'}];
        m.vars=[{id:'units',type:'number',name:'Testiarvo',value:3}];
        n.widgets.push({id:'step',kind:'step',step:2,ref:'map:units',label:'Lisää'},
         {id:'log',kind:'record',ref:'map:units',label:'Havainto'},
         {id:'input',kind:'input',ref:'map:units',label:'Lähtöluku'},
         {id:'multi',kind:'multi',choices:['Sininen','Keltainen'],ref:'map:colors',local:{id:'colors',name:'Värit',value:[],type:'list'}},
         {id:'pick',kind:'pick',choices:['A','B'],ref:'map:letter',local:{id:'letter',name:'Kirjain',value:'A',type:'text'}},
         {id:'bars',kind:'bars',data:[{name:'Tänään',value:21},{name:'Eilen',value:22}]});
        nvShow();
        return $('nvPage').innerText.includes('Kappale')&&!$('nvPage').innerText.includes('Muu osio')&&
          $('nvPage').querySelectorAll('svg.nvChart').length===2
    }""")
    act('inc')
    act('log')
    assert ev("project('map').vars[0].log[0].value===5")
    p.fill('#nvPage [aria-label=Lähtöluku]','5,5')
    p.locator('#nvPage [aria-label=Lähtöluku]').press('Enter')
    assert ev("project('map').vars[0].value===5.5")
    tap('#nvPage [data-nva=option][data-i="1"]')
    p.select_option('#nvPage select','1')
    assert ev("""()=>{
        let a=project('map').nodes[0].widgets;
        return a.find(w=>w.id==='multi').local.value[0]==='Keltainen'&&a.find(w=>w.id==='pick').local.value==='B'
          &&check(copy(db))&&!modal.open
    }""")
    # Same manual exchange, with a stubbed Holvi. No credential or network access.
    ev("""()=>{
        key='test';base='old';common=copy(db);auto=false;dirty=true;request=async body=>{
          if(!body)return {sha:base};
          return {content:{sha:'new'}}
        };syncState()
    }""")
    assert ev("$('nvSync').dataset.state==='wait'")
    tap('#nvSync')
    wait_js(p,"$('nvSync').dataset.state==='ok'&&base==='new'")
    act('tick')
    assert ev("$('nvSync').dataset.state==='wait'")
    ev("problem='Ei yhteyttä';syncState()")
    assert ev("$('nvSync').dataset.state==='fail'")
    act('map')
    ev("go('map');selection.add('a');multiBar()")
    tap('#nvBatch')
    act('new')
    assert ev("nv.draft.items.length===1&&nv.draft.items[0].node==='a'")
    act('cancel')
    act('cancelBatch')
    act('order')
    assert ev("nv.arrange")
    previous=ev("db.views[0].id")
    act('down','[data-nvr="0"]')
    assert ev("db.views[1].id")==previous
    act('order')
    act('edit','[data-nvr="0"]')
    act('askDelete')
    act('delete')
    assert ev("db.views.length===1&&db.maps.length===4")
    assert not errors,errors
    p.close()



def formula_map_test(browser,w,h):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.on('pageerror',lambda e: (print(e,flush=True),errors.append(str(e))))
    p.route("https://keissi.test/**",lambda r:r.fulfill(path=app))
    standalone_map(p)
    p.goto('https://keissi.test/')
    p.evaluate("keissiReady")
    p.set_default_timeout(12000)
    ev=p.evaluate
    ev("""()=>{
        localStorage.setItem('luotsi:launch','map');
        let m=mapOf('Laskenta','map');
        insertBox(m,{...box('Työ',0,'a'),x:0,y:0,body:'Ensimmäinen vaihe',kind:'slider',value:59,low:0,high:100,step:1,
           widgets:[{id:'one',kind:'range',ref:'map:x',local:{id:'x',type:'number',value:12,name:'Tunnit'},low:0,high:100,step:1,label:'Tunnit'}],
           todos:[{id:'todo',text:'Alku',people:[],finished:[],once:true}]});
        insertBox(m,{...box('Seuranta',1,'b'),x:330,y:0,widgets:[{id:'two',kind:'number',ref:'map:num',local:{id:'num',name:'Yhteensä',type:'number',value:36},label:'Yhteensä'}]});
        db.maps=[m];go('map');draw(true);persist()
    }""")
    def tap(s):
        (p.tap if w<=820 else p.click)(s)
    def spot(name):
        return '[data-spot][aria-label="'+name+'"]'
    def start():
        dock_action(p,'fxOpen')
        tap('#fxFit')
        assert ev("$('fxPanel').scrollWidth<=$('fxPanel').clientWidth+1")
    def ok():
        assert not ev("$('fxOK').disabled"),ev("[$('fxPreview').textContent,$('fxInput').value]")
        tap('#fxOK')
        assert ev("!fx&&!modal.open")
    def add():
        start()
        tap(spot('Uusi osio · Seuranta'))
    # Opening an existing source and accepting its current value keeps its ID.
    start()
    tap(spot('Yhteensä'))
    ok()
    assert ev("by('b').widgets[0].ref==='map:num'&&!historyBack.length")
    start()
    p.mouse.click(10,h-40)
    assert ev("!!fx&&!fx.target")
    tap(spot('Yhteensä'))
    entry_y=p.locator('#fxEntry').bounding_box()['y']
    tap(spot('Työ'))
    assert abs(p.locator('#fxEntry').bounding_box()['y']-entry_y)<1
    tap('[data-op="+"]')
    tap(spot('Tunnit'))
    assert ev("fx.used.length===2&&$('fxPreview').textContent==='= 71'&&by('a').value===59&&live.result('map:x').value===12")
    before=ev("[tx,ty,$('fxPanel').offsetLeft,$('fxPanel').offsetTop]")
    # The formula toolbar now occupies the bottom edge.
    y=ev("$('fxPanel').getBoundingClientRect().top-50")
    p.mouse.move(7,y)
    p.mouse.down()
    p.mouse.move(51,y-5,steps=4)
    p.mouse.up()
    after=ev("[tx,ty,$('fxPanel').offsetLeft,$('fxPanel').offsetTop]")
    assert before[0]!=after[0] and before[2:]==after[2:]
    tap('#fxRefs button:first-child')
    tap('#fxLocate')
    assert ev("$('fxPreview').textContent==='= 71'")
    tap('#fxCancel')
    assert ev("vData(by('b').widgets[0]).result.value===36")
    start()
    tap(spot('Yhteensä'))
    tap(spot('Työ'))
    tap('#fxTarget')
    assert ev("!!fx&&!fx.target&&vData(by('b').widgets[0]).result.value===59")
    # Cancelling the next edit does not undo the completed one.
    tap(spot('Uusi osio · Seuranta'))
    p.fill('#fxInput','90')
    tap('#fxCancel')
    assert ev("!fx&&by('b').widgets.length===1&&vData(by('b').widgets[0]).result.value===59")
    tap('#undo')
    assert ev("vData(by('b').widgets[0]).result.value===36")
    tap('#redo')
    add()
    tap(spot('Leipäteksti'))
    ok()
    assert ev("""()=>{
        let t=by('b').widgets.at(-1);
        if(t.kind!=='message'||vData(t).result.value!=='Ensimmäinen vaihe')return false;
        change(()=>by('a').body='Toinen vaihe');return vData(t).result.value==='Toinen vaihe'
    }""")
    add()
    tap(spot('Yhteensä'))
    tap('[data-op="+"]')
    tap(spot('Tunnit'))
    p.select_option('#fxFace','ring')
    ok()
    assert ev("board.textContent.includes('Asteikko')&&by('b').widgets.at(-1).kind==='ring'")
    start()
    tap(spot('Maksimi'))
    tap(spot('Tunnit'))
    tap('[data-op="×"]')
    if w>820:p.keyboard.insert_text('10')
    else:ev("fxInsert('10')")
    ok()
    assert ev("""()=>{
        let t=by('b').widgets.at(-1);
        let r=vData(t).result;
        if(r.settings?.goal!==120||r.value!==71)return false;
        vApply('map:x',15);r=vData(t).result;
        return r.settings?.goal===150&&r.value===74
    }""")
    # Keep formula settings intact through both editors and JSON round trips.
    ev("fxEdit(cells.find(c=>c.w.kind==='ring'))")
    assert ev("!$('pBody')&&modal.scrollWidth<=modal.clientWidth+1")
    tap('#ok')
    assert ev("!modal.open&&by('b').widgets[2].fx.goal")
    ev("details('b')")
    tap('#close')
    assert ev("!modal.open&&vData(by('b').widgets[2]).result.settings.goal===150")
    start()
    tap(spot('Yhteensä'))
    tap(spot('Edistymisrengas'))
    assert ev("!$('fxOK').disabled&&$('fxOK').classList.contains('draft')&&$('fxPreview').textContent.includes('itseensä')")
    tap('#fxCancel')
    ev("quickParts('b')")
    tap('#fastbars')
    tap('#fxLess')
    tap('#ok')
    assert ev("by('b').widgets.at(-1).columns.length===3&&board.querySelectorAll('[data-column][stroke-dasharray]').length===3")
    start()
    tap(spot('Pylväs 2 · 2'))
    tap(spot('Tunnit'))
    ok()
    start()
    tap(spot('Pylväs 1 · 1'))
    p.fill('#fxInput','0')
    ok()
    assert ev("""async()=>{
        let v=by('b').widgets.at(-1),d=JSON.parse(await vPack(db));
        if(d.version!==5||!check(copy(d)))return false;
        let values=vData(v).result.value;
        return JSON.stringify(values)==='[0,15,null]'&&board.querySelectorAll('[data-column][stroke-dasharray]').length===1
    }""")
    reload_app(p)
    assert ev("!corrupt&&vData(by('b').widgets[3]).result.value[1]===15")
    add()
    tap(spot('Listan edistyminen (%)'))
    ok()
    assert ev("by('b').widgets.at(-1).face==='percent'&&!todoDone(M(),by('a'),by('a').todos[0])")
    add()
    p.fill('#fxInput','"Aika " & ')
    tap(spot('Tunnit'))
    ok()
    assert ev("""()=>{
        vApply('map:x',16);
        return vData(by('b').widgets.at(-1)).result.value==='Aika 16'&&vData(by('b').widgets[3]).result.value[1]===16
    }""")
    ev("quickParts('b')")
    tap('#fastnumber')
    tap('#ok')
    assert ev("vData(by('b').widgets.at(-1)).result.value===null")
    if w>=1000:
        ev("draw(true)")
        p.keyboard.down('Alt')
        a=p.locator(spot('Tunnit')).bounding_box()
        b=p.locator(spot('Yhteensä')).bounding_box()
        p.mouse.move(a['x']+a['width']/2,a['y']+a['height']*.75)
        p.mouse.down()
        p.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2,steps=6)
        assert ev("!!$('fxWire')")
        p.mouse.up()
        p.keyboard.up('Alt')
        assert ev("!fx&&vData(by('b').widgets[0]).result.value===16")
        p.keyboard.down('Alt')
        tap(spot('Työ'))
        p.keyboard.up('Alt')
        tap(spot('Yhteensä'))
        assert ev("!fx&&vData(by('b').widgets[0]).result.value===59")
        p.hover('[data-node=b] [data-cell="1"]')
        p.keyboard.down('v')
        p.mouse.wheel(0,100)
        wait_js(p,"by('b').widgets[0].face==='percent'")
        p.keyboard.up('v')
        assert ev("by('b').widgets[0].expr&&vData(by('b').widgets[0]).result.value===59")
    # Slider bounds and labels can be edited without opening the whole card.
    ev("draw(true)")
    if w>820:p.hover('[data-node=a] [data-cell="0"]')
    tap('[data-node=a] [data-vdo=section]')
    p.fill('#q0_Label','Tunnit nyt')
    tap('[data-setup=high]')
    tap('#fxFit')
    tap(spot('Työ'))
    ok()
    assert ev("by('a').widgets[0].label==='Tunnit nyt'&&vData(by('a').widgets[0]).result.settings.high===59")
    assert ev("vData(by('b').widgets[3]).result.value[1]===16") # renamed input
    ev("draw(true)")
    tap('[data-node=a] [data-todo="-1"]')
    assert ev("!$('pBody')&&modal.scrollWidth<=modal.clientWidth+1"),ev("[modal.scrollWidth,modal.clientWidth]")
    p.fill('#todoTitle','Tilanne')
    tap('#ok')
    assert ev("!modal.open&&by('a').todoTitle==='Tilanne'")
    start()
    tap('#fxCalc')
    tap(spot('Tunnit nyt'))
    tap('[data-op="+"]')
    tap(spot('Työ'))
    tap('#fxCalc')
    tap(spot('Uusi osio · Seuranta'))
    ok()
    assert ev("vData(by('b').widgets.at(-1)).result.value===75")
    start()
    tap('#fxCalc')
    p.fill('#fxInput','RIVIT(0; 1; 2)')
    tap('#fxMore')
    tap('#fxNewCard')
    p.select_option('#fxFace','bars')
    ok()
    assert ev("M().nodes.length===3&&M().nodes[2].widgets[0].kind==='bars'&&vData(M().nodes[2].widgets[0]).result.series.length===3")
    tap('#undo')
    assert ev("""()=>{
        let d=duplicates([M()])[0];
        let r=vData(d.nodes[1].widgets.at(-1),vEngine(d),d).result;
        return d.id!=='map'&&r.value===75&&check(copy(wireData(db)))&&M().nodes.length===2
    }""")
    assert ev("""()=>{
        let expr=live.show('59%');
        return fxPercent({face:'percent'},expr)===59&&fxPercent({face:'percent'},{value:59})===59&&
          fxPercent({face:'fraction'},{value:.59})===59&&vData({kind:'range',low:0,high:100,step:1,ref:'map:x',
          fx:{low:'=10',high:'=5'}}).result.error==='#RAJAT'
    }""")
    assert not errors,errors
    p.close()


def devices_test(browser,w,h):
    """Two separate browser profiles share only a simulated vault."""
    vault={'sha':'start','writes':0}
    errors=[]
    def intercept(r):
        if r.request.url.startswith('https://keissi.test/'):
            return r.fulfill(path=app)
        if not r.request.url.startswith('https://api.github.com/'):
            return r.abort()
        headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,PUT',
                 'Access-Control-Allow-Headers':'authorization,content-type,if-none-match'}
        if r.request.method=='OPTIONS':
            return r.fulfill(status=204,headers=headers)
        if r.request.method=='GET':
            data={'sha':vault['sha'],'content':pack(vault['doc'])}
        else:
            body=r.request.post_data_json
            if body['sha']!=vault['sha']:
                return r.fulfill(status=409,headers=headers)
            vault['doc']=json.loads(base64.b64decode(body['content']))
            vault['writes']+=1
            vault['sha']='v'+str(vault['writes'])
            data={'content':{'sha':vault['sha']}}
        r.fulfill(json=data,headers=headers)
    def device():
        p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
        p.route('**/*',intercept)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto('https://keissi.test/')
        p.evaluate("keissiReady")
        return p
    a,b=device(),device()
    vault['doc']=a.evaluate("""()=>{
        let maps=Array.from({length:17},(_,i)=>{
            let m=mapOf('Kartta '+i,'m'+i);
            insertBox(m,{...box('A',0,'a'),x:0,y:0});
            insertBox(m,{...box('B',1,'b'),x:450,y:0});
            m.edges=[{...arrow('a','b'),id:'edge'}];return m
        });
        return wireData(check({version:3,maps}))
    }""")
    for p in (a,b):
        p.evaluate("""d=>{
            closeHub();db=openWorkspace(d);cur='m0';base='start';common=copy(db);dirty=false;
            localStorage.setItem('luotsi:launch','map');localStorage.setItem('luotsi:auto','off');
            localStorage.setItem('luotsi:gh','dummy-device');refreshAuth();persist();draw(true)
        }""",vault['doc'])
    def exchange(p):
        p.evaluate("async()=>{await sync(true)}")
        assert p.evaluate("!problem&&!localIssue"),p.evaluate('[problem,localIssue]')
    def pull(p):
        exchange(p)
        assert not p.evaluate('!!remote')
        assert p.evaluate('!remote&&!dirty&&!modal.open')
    a.evaluate("change(m=>m.title='Uusi nimi')")
    b.evaluate("change(()=>db.maps[1].title='Toinen nimi')")
    exchange(a);exchange(b)
    doc=vault['doc']['maps']
    assert len(doc)==17 and [m['title'] for m in doc[:2]]==['Uusi nimi','Toinen nimi']
    pull(a)
    a.evaluate("change(m=>m.nodes[0].text='Ensimmäinen')")
    b.evaluate("change(m=>{m.nodes[1].text='Toinen';m.edges[0].route={to:'top',via:{x:330,y:-55}}})")
    reload_app(b)  # The common version must survive closing and reopening a device.
    exchange(a);exchange(b)
    doc=vault['doc']['maps']
    assert len(doc)==17 and [n['text'] for n in doc[0]['nodes']]==['Ensimmäinen','Toinen']
    pull(a)
    assert a.evaluate("by('edge').route.to==='top'&&by('edge').route.via.y===-55")
    a.evaluate("change(m=>m.nodes[0].text='X')")
    b.evaluate("change(m=>m.nodes[0].text='Y')")
    exchange(a);exchange(b)
    assert b.evaluate("!!remote&&modal.open&&$('take').disabled")
    b.check('.syncChoice input[value=local]')
    b.click('#take')
    wait_js(b,'!busy&&!remote&&!dirty')
    exchange(b)
    doc=vault['doc']['maps']
    assert len(doc)==17 and doc[0]['nodes'][0]['text']=='Y' and not any('copyOf' in m for m in doc)
    pull(a)
    assert a.evaluate("M().nodes[0].text==='Y'")
    assert vault['writes']==6 and 'dummy-device' not in json.dumps(doc)
    assert not errors,errors
    a.close();b.close()

def update_test(browser,w,h):
    ctx=browser.new_context(viewport=dict(width=w,height=h),has_touch=w<=820)
    errors=[]
    ctx.route('**/*',lambda r:r.fulfill(path=app) if r.request.url.startswith('https://keissi.test/') else r.abort())
    def start():
        p=ctx.new_page()
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(12000)
        standalone_map(p)
        p.goto('https://keissi.test/')
        p.evaluate("keissiReady")
        return p
    p=start()
    ev=p.evaluate
    ev("""()=>{
        db=check({version:3,maps:['a','b','c'].map(id=>({...sample(),title:id,id}))});
        cur='a';base='v0';dirty=false;common=copy(db);persist();draw(true)
    }""")
    ev("localQueue")
    b=start()
    ev("change(m=>m.title='A1')")
    b.evaluate("go('b')")
    assert ev("async()=>{await localQueue;return thawData((await readLocal()).body).maps[0].title==='A1'}")
    wait_js(b,"db.maps[0].title==='A1'")
    b.evaluate("panel('Muokkaus','<p>Koe</p>')")
    ev("change(m=>m.nodes[0].text='Ensimmäinen')")
    ev('localQueue')
    b.evaluate("done();change(m=>m.nodes[0].text='Toinen')")
    wait_js(p,"db.maps[1].nodes[0].text==='Toinen'")
    assert ev("db.maps[0].nodes[0].text==='Ensimmäinen'&&dirty")
    b.evaluate("panel('Muokkaus','<p>Koe</p>')")
    ev("change(()=>db.maps[1].title='B1')")
    ev('localQueue')
    b.evaluate("done();change(m=>m.title='B2')")
    assert b.evaluate("async()=>{await localQueue;return !!draftId&&thawData((await readLocal(draftId)).body).maps[1].title==='B2'&&thawData((await readLocal()).body).maps[1].title==='B1'}")
    b.close()
    assert ev("""()=>{
        let orig=copy(db),l=copy(db),r=copy(db);
        l.maps[0].nodes[0].text='l';r.maps[0].nodes[1].text='r';
        let res=reconcile(orig,l,r);
        if(res.conflicts.length||res.data.maps.length!==3||res.data.maps[0].nodes[1].text!=='r')return false;
        r.maps[0].nodes[0].text='r2';res=reconcile(orig,l,r);
        let full=reconcile(orig,l,r,['local']).data;
        return res.conflicts.length===1&&full.maps.length===3&&full.maps[0].nodes[0].text==='l'&&full.maps[0].nodes[1].text==='r'
    }""")
    ev("localStorage.setItem('luotsi:auto','off');localStorage.setItem('luotsi:gh','dummy-test')")
    reload_app(p)
    assert ev("key==='dummy-test'&&!!common")
    # A rejected key, a disconnected network and a missing key are separate cases.
    assert ev("""async()=>{
        let orig=window.fetch,headers=[],wasDirty=dirty;dirty=false;
        try{
            window.fetch=async (url,options)=>{
              headers.push(options.headers);
              return headers.length===1?new Response(JSON.stringify({sha:base}),{headers:{ETag:'"v0"'}}):
                headers.length===2?new Response(null,{status:304}):new Response(null,{status:401})
            };
            hubOpen('home');$('hsync').click();
            for(let i=0;busy&&i<100;i++)await new Promise(r=>setTimeout(r,10));
            if(modal.open||headers.length!==1||!headers[0].Authorization)return false;
            await syncNow();
            if(modal.open||headers[1]['If-None-Match']!=='"v0"')return false;
            await syncNow();
            if(transient||!problem.includes('hylkäsi')||key!==read('luotsi:gh'))return false;
            $('hsync').click();
            if(!modal.open||$("token")||!$("replaceKey"))return false;
            $("replaceKey").click();if($("token").value)return false;
            done();closeHub();
            localStorage.setItem('luotsi:gh','dummy-rotated');
            document.dispatchEvent(new Event('visibilitychange'));
            if(key!=='dummy-rotated'||problem||cachedVault||etag)return false;
            return !JSON.stringify(vaultData(db)).includes(key)
        }finally{window.fetch=orig;dirty=wasDirty}
    }""")
    ev("""async()=>{
        window.calls=0;auto=true;
        request=async body=>{
          calls++;
          if(calls===1)throw new TypeError('Network failed');
          return body?{content:{sha:'v1'}}:{sha:base}
        };
        await sync(true)
    }""")
    assert ev("transient&&!modal.open&&read('luotsi:gh')===key")
    ev("dispatchEvent(new Event('online'))")
    for _ in range(50):
        if ev("base==='v1'&&!busy&&!dirty"):break
        p.wait_for_timeout(50)
    assert ev("base==='v1'&&!busy&&!dirty"),ev('[base,busy,dirty,problem,localIssue,window.calls]')
    assert ev("""async()=>{
        auto=false;change(m=>m.title='Uusi');let received;
        request=async body=>{
          if(!body)return {sha:base};
          received=body.content;throw new TypeError('Network failed')
        };
        await sync(true);change(m=>m.title='Uusin');
        request=async body=>body?{content:{sha:'v3'}}:{sha:'v2',content:received};
        await sync(true);return !remote&&!dirty&&base==='v3'&&M().title==='Uusin'
    }""")
    assert ev("""async()=>{
        let r=copy(db);r.maps[0].title='Etä';let snap=copy(db);change(m=>m.title='Oma');
        remote={data:r,sha:'a'};review();$('later').click();
        r.maps[0].title='Tuore';request=async()=>({sha:'b',content:utf64(await vPack(r))});
        review();await resolveRemote(['remote'],copy(db));if(remote?.sha!=='b'||db.maps.length!==3)return false;
        await resolveRemote(['remote'],copy(db));return db.maps.length===3&&db.maps[0].title==='Tuore'
    }""")
    p.on('dialog',lambda d:d.accept())
    # Only a pre-existing, synthetic legacy copy should be offered in this menu.
    ev("change(()=>db.maps.push({...copy(M()),id:'legacy',copyOf:cur,title:M().title+' · laite'}));deviceCopies();$('archiveMap0').click()")
    assert ev("db.mapBin.length===1&&db.maps.length===3&&wireData(db).version===10")
    ev("$('recoverMap0').click()")
    assert ev("!db.mapBin.length&&db.maps.length===4")
    assert ev("""()=>{
        let m=mapOf('Koe','test');
        for(let txt of ['A["a"] --> B["b"]','flowchart LR\\nA[Alku] -.-> B{"Päätös"}','graph TD\\nAlku -> Loppu']){
           let parsed=parseText(txt,m);if(parsed.nodes.length!==2||parsed.edges.length!==1)return false;
           if(txt.includes('-.->')&&!parsed.edges[0].dash)return false;
        }
        try{parseText('A["a"] ??? B["b"]',m);return false}catch{}
        return true
    }""")
    assert ev("""()=>{
        let m=mapOf('Koe','test');m.vars=[
         ['Korko',20,'%'],['Raha',500,'€'],['Tunnit',8,'h'],['Päivä','2032-01-03',''],['Tuote',2,'kpl'],['Hinta',4,'€/kpl']
        ].map(([name,value,unit],i)=>({id:'s'+i,name,value,unit,type:i===3?'text':'number'}));
        let e=vEngine(m);
        if(e.show('=[Korko]*[Raha]').value!==100||e.show('=20%*[Raha]').value!==100||
          e.show('=[Tunnit]').value!==8||e.show('=[Päivä]+7').value!=='2032-01-10'||
          e.show('=([Päivä]+7)-[Päivä]').value!==7||e.show('=[Tuote]*[Hinta]').unit!=='€'||
          e.show('=[Tuote]*[Raha]').unit!=='€'||!e.show('=KESKIARVO(HISTORIA([Raha]))').empty||
          e.show('="Päivä " & [Päivä]').value!=='Päivä 3.1.2032'||e.show('="Hinta " & ([Raha]/3)').value!=='Hinta 166,67 €')return false;
        m.vars.push({id:'prev',name:'Vanha',type:'formula',expr:'=[Korko]*[Raha]'});
        db=openWorkspace({maps:[m],version:3});cur=m.id;draw();
        if(live.result('test:prev').value!==10000)return false;
        percentageReview();if(!$('content').innerText.includes('100 €'))return false;
        $('switchPct').click();return live.result('test:prev').value===100&&wireData(db).version===7
    }""")
    assert ev("""()=>{
        let m=mapOf('Aika','m1');m.project=true;m.features=Object.keys(optionsList);
        let who=['p'],day=plusDay(today(),3);
        let one=insertBox(m,{...box('Tehty',0,'x'),people:who,kind:'task',done:true,due:plusDay(day,4),signMode:'one',dur:45});
        let two=insertBox(m,{...box('Seuraava',0,'y'),people:who,kind:'task',mode:'joint',wait:true,dur:60,y:200});
        m.start=day;m.end=plusDay(day,20);m.members=who;m.edges=[{...arrow('x','y'),rel:'before'}];
        db={version:3,maps:[m],people:[{id:'p',name:'P',tag:'P'}],slots:[{id:'sl',day,mapId:m.id,weekly:true,who,start:600,end:660,use:'any'}],templates:[]};cur=m.id;draw(true);
        let list=proposals(m,two,day);if(list[0]?.day!==day)return false;
        for(let b of list){two.booking=b;if(scheduleIssue(m))return false}
        let n={widgets:[{id:'t',kind:'table',data:[{name:'Tulot',value:1},{name:'Menot',value:3}]}]};
        let data=partResult(n,'w:t',live,m);
        return sameData(data.names,['Tulot','Menot'])&&slideCard({data,w:500,h:300},{ink:'black',chart:['red']},0,false).includes('Menot')
    }""")
    assert ev("""()=>{
        let m=mapOf('Pitkä','pitka');
        for(let i=0;i<31;i++)insertBox(m,{...box('Ruutu '+i,0,'p'+i),x:0,y:145*i,flow:true});
        for(let i=0;i<30;i++)m.edges.push(arrow('p'+i,'p'+(i+1)));
        m.frames=[0,1].map(i=>({id:'f'+i,title:'Ryhmä '+i,x:-25,y:145*16*i-70,w:320,h:300,ids:m.nodes.slice(16*i,16*i+15).map(n=>n.id),collapsed:false}));
        db=check({version:3,maps:[m]});cur=m.id;draw(true);recallView();
        if(innerWidth<640&&z<.7)return false;
        wsBrowse(true);focusRegion(visualFrames[0]);$('nextFrame').click();if(navId!=='f1')return false;
        $('prevFrame').click();draw();
        let old=avoidBoxes,count=0,el=document.querySelector('[data-node="p6"]');
        avoidBoxes=(...args)=>{count++;old(...args)};
        for(let i=0;i<12;i++)change(m=>m.nodes[0].text='Testi '+i);
        avoidBoxes=old;
        if(count||el!==document.querySelector('[data-node="p6"]'))throw Error('cache '+count);
        let y=placeBy('p1').y;
        change(m=>m.nodes[0].text='Kasvava ruutu '.repeat(22));
        if(placeBy('p1').y<=y||boxes[0].y+boxes[0].h>boxes[1].y)return false;
        $('undo').click();if(placeBy('p1').y!==y)return false;
        placeBy('p1').locked=true;change(m=>m.nodes[0].text='Kasvava ruutu '.repeat(22));
        return placeBy('p1').y===y
    }""")
    ev("""()=>{
 let m=mapOf("Yhteinen tavoite","lines");
 for(let i=0;i<4;i++){let b=box(['Aineisto','Haastattelut','Työpaja','Yhteenveto'][i],i,'r'+i);
  insertBox(m,{...b,x:i===3?590:10,y:i===3?210:20+190*i,width:180,height:96})}
 m.edges=[0,1,2].map(i=>({...arrow('r'+i,'r3'),id:'l'+i}));
 db=check({version:3,maps:[m]});cur=m.id;key='';auto=false;sel=join='';resetTools();draw(true);persist()
}""")
    assert ev("""()=>{
        if(links.length!==3||!links.every((l,i)=>l.p.at(-1)[1]===246+i*12))return false;
        let old=JSON.stringify(links.map(l=>l.p));
        draw();if(JSON.stringify(links.map(l=>l.p))!==old)return false;
        chooseLink('l0',{x:535,y:258},true);
        if(!modal.open||!$('pickEdge0'))throw Error('hit');
        $('pickEdge0').click();return sel==='l0'
    }""")
    point=p.locator('[data-waypoint]')
    x,y=ev('[tx+z*370,ty+z*170]')
    if w<820:
        point.tap()
        p.touchscreen.tap(x,y)
    else:
        pos=point.bounding_box()
        p.mouse.move(pos['x']+pos['width']/2,pos['y']+pos['height']/2)
        p.mouse.down();p.mouse.move(x,y,steps=6);p.mouse.up()
    assert ev("Math.abs(by('l0').route.via.x-370)<4&&links[0].p.some(([x,y])=>Math.abs(x-370)<4&&Math.abs(y-170)<4)")
    ev("$('edit').click();$('fromSide').value='right';$('toSide').value='top';$('ok').click()")
    assert ev("""async()=>{
        let l=links[0],r=by('l0').route,d=check(JSON.parse(await vPack(db)));
        return sameData(d.maps[0].edges[0].route,r)&&r.from==='right'&&r.to==='top'&&
          l.p[0][0]===190&&l.p.at(-1)[1]===204&&!imageSVG().includes('data-waypoint')&&
          !imageSVG().includes('routePreview')&&imageSVG().includes(rounded(l.p,l.via))
    }""")
    ev("localStorage.setItem('luotsi:launch','map');localStorage.removeItem('luotsi:gh')")
    reload_app(p)
    assert ev("""()=>{
        if(!by('l0').route?.via)return false;
        sel='l0';draw();editEdge('l0');$('autoRoute').click();$('ok').click();
        if(by('l0').route)return false;
        $('undo').click();let e=by('l0');if(!e.route?.via)return false;
        let checkSide=(b,q,s,tip)=>s==='top'?q[1]===b.y-tip:s==='bottom'?q[1]===b.y+b.h+tip:s==='right'?q[0]===b.x+b.w+tip:q[0]===b.x-tip;
        for(let from of ['left','right','top','bottom'])for(let to of ['left','right','top','bottom']){
          e.route={from,to,via:{x:420,y:-18}};measure();
          let p=links[0].p;
          if(!p.some(([x,y])=>x===420&&y===-18)||!checkSide(boxes[0],p[0],from,0)||!checkSide(boxes[3],p.at(-1),to,6)||
           !p.slice(1).every(([x,y],i)=>p[i][0]===x||p[i][1]===y))return false;
        }
        let m=M();m.edges[0].label="Nimi esiin";delete m.edges[0].route;
        placeBy('r0').x=340;draw();
        let l=links[0];return !boxes.some(b=>l.lx+l.width/2>b.x&&l.lx-l.width/2<b.x+b.w&&l.ly+l.height/2>b.y&&l.ly-l.height/2<b.y+b.h)
    }""")
    assert ev("""async()=>{
        let m=M(),e=m.edges[0];
        e.route={from:'right',to:'top',via:{x:385,y:175}};
        m.frames=[{id:'fg',title:'Kehys',x:-12,y:-65,w:830,h:600,ids:['r0','r3']}];
        let f=m.frames[0];draw(true);
        let before=copy(e.route),dx=frameShape(f).w+56;
        f.collapsed=true;draw();
        if(links.some(l=>l.id===e.id))return false;
        f.collapsed=false;draw();copyFrame(m,f);draw();
        let dup=m.edges.at(-1),d=await unpackRemote({content:utf64(await vPack(db))});
        backup();let doc=openWorkspace(JSON.parse($('code').value));done();
        return sameData(e.route,before)&&sameData(d.maps[0].edges[0].route,before)&&
          sameData(doc.maps[0].edges[0].route,before)&&dup.route.via.x===before.via.x+dx&&dup.route.to==='top'
    }""")
    # A same-revision writer may not overwrite a newer committed transaction.
    assert ev("""async()=>{
        await localQueue;
        const old=await readLocal(),other=readBody(old);other.maps[0].title='Toinen muutos';
        let rec=localRecord(freezeData(wireData(other)),new Map,{...old.head,dirty:true});
        if(!await writeLocal('active',rec,old)||await writeLocal('active',old,old))return false;
        change(m=>m.title='Oma rinnakkainen muutos');await localQueue;
        return !!draftId&&readBody(await readLocal(draftId)).maps[0].title==='Oma rinnakkainen muutos'&&
          readBody(await readLocal()).maps[0].title==='Toinen muutos'
    }""")
    assert not errors,errors
    ctx.close()

with sync_playwright() as pw:
    for engine in os.getenv("BROWSERS","chromium webkit").split():
        opts={}
        if engine=="chromium" and os.getenv("CHROMIUM"):opts['executable_path']=os.environ['CHROMIUM'];opts['args']=['--disable-gpu']
        browser=getattr(pw,engine).launch(**opts)
        for w,h in [(390,844),(320,580),(820,1180),(1280,800),(1440,900)]:
            if os.getenv("WIDTHS") and str(w) not in os.environ["WIDTHS"].split():continue
            if 'sketch' in sys.argv or len(sys.argv)==1:
                from luonnos import sketch_test
                sketch_test(browser,w,h,app)
                print(engine,w,'Luonnokset ja suunnitelma OK',flush=True)
                if 'sketch' in sys.argv:continue
            if 'sketchsync' in sys.argv:
                from luonnos import sync_sketch
                sync_sketch(browser,w,h,app)
                print(engine,w,'Luonnosten tallennus ja synkka OK',flush=True)
                continue
            if 'sketchdepth' in sys.argv:
                from luonnos import depth_test
                depth_test(browser,w,h,app)
                print(engine,w,'Kiinnitykset, kopiot ja suuri kartta OK',flush=True)
                continue
            if 'migration' in sys.argv:
                from synkka import migration_test
                migration_test(browser,w,h,app)
                print(engine,w,'Laitekopioiden siirto OK',flush=True)
                continue
            if 'integrity' in sys.argv or len(sys.argv)==1 and w in [390,1280]:
                from eheys import integrity_test
                integrity_test(browser,w,h,app)
                print(engine,w,'Holvin luettelo ja toipuminen OK',flush=True)
                if 'integrity' in sys.argv:continue
            if 'sync' in sys.argv:
                from synkka import sync_test
                sync_test(browser,w,h,app)
                print(engine,w,'Yhteinen työtila ja suosikit OK',flush=True)
                if 'sync' in sys.argv:continue
            if 'navigation' in sys.argv or len(sys.argv)==1:
                from karttahaku import navigation_test
                navigation_test(browser,w,h,app)
                print(engine,w,'Karttahaku ja pikatoiminnot OK',flush=True)
                if 'navigation' in sys.argv:continue
            if 'actions' in sys.argv or len(sys.argv)==1 and w in [320,390,1280,1440]:
                from toiminnot import actions_test
                actions_test(browser,w,h,app)
                print(engine,w,'Toiminnot, aika ja karttayhteydet OK',flush=True)
                if 'actions' in sys.argv:continue
            if 'workspace' in sys.argv or len(sys.argv)==1:
                from tyotila import workspace_test
                workspace_test(browser,w,h,app)
                print(engine,w,'Työtila OK',flush=True)
                if 'workspace' in sys.argv:continue
            if 'appearance' in sys.argv or len(sys.argv)==1 and w in [390,1280]:
                from ilme import appearance_test
                appearance_test(browser,w,h,app)
                print(engine,w,'Ilme, pikanäppäimet ja kaaviot OK',flush=True)
                if 'appearance' in sys.argv:continue
            if 'interactions' in sys.argv or len(sys.argv)==1 and w in [390,1280]:
                from taulukot import interaction_test
                interaction_test(browser,w,h,app)
                print(engine,w,'Solumuokkaus, valikot ja määräpäivät OK',flush=True)
                if 'interactions' in sys.argv:continue
            if 'sheetstress' in sys.argv:
                from taulukot import large_sheet
                large_sheet(browser,w,h,app)
                print(engine,w,'Suuri taulukko OK',flush=True)
                continue
            if 'sources' in sys.argv or len(sys.argv)==1 and w in [390,1280]:
                from taulukot import sources_test
                sources_test(browser,w,h,app)
                print(engine,w,'Tietolähteet OK',flush=True)
                if 'sources' in sys.argv:continue
            if 'sheets' in sys.argv or len(sys.argv)==1 and w in [390,1280]:
                from taulukot import sheet_test
                sheet_test(browser,w,h,app)
                print(engine,w,'Taulukot OK',flush=True)
                if 'sheets' in sys.argv:continue
            if 'stress' in sys.argv:
                from tallennus import stress_test
                stress_test(browser,w,h,app)
                print(engine,w,'Suuri työtila OK',flush=True)
                continue
            if 'storage' in sys.argv or len(sys.argv)==1 and w in [390,1280]:
                from tallennus import storage_test
                storage_test(browser,w,h,app)
                print(engine,w,'Tallennus OK',flush=True)
                if 'storage' in sys.argv:continue
            if 'update' in sys.argv or len(sys.argv)==1 and w in [390,1280]:
                update_test(browser,w,h)
                devices_test(browser,w,h)
                print(engine,w,'Päivitys OK',flush=True)
                if 'update' in sys.argv:continue
            if 'views' in sys.argv or len(sys.argv)==1:
                view_scroll_test(browser,w,h)
                views_test(browser,w,h)
                print(engine,w,'Näkymät OK',flush=True)
                if 'views' in sys.argv:continue
            if 'formulamap' in sys.argv or len(sys.argv)==1:
                formula_map_test(browser,w,h)
                print(engine,w,'Kaavatila OK',flush=True)
                if 'formulamap' in sys.argv:continue
            if 'sections' in sys.argv or len(sys.argv)==1:
                sections_test(browser,w,h)
                print(engine,w,'Sisällöt OK',flush=True)
                if 'sections' in sys.argv:continue
            if 'timeline' in sys.argv or len(sys.argv)==1:
                timeline_frames_test(browser,w,h)
                print(engine,w,'Vaihejako OK',flush=True)
                if 'timeline' in sys.argv:continue
            if 'presentations' in sys.argv or len(sys.argv)==1:
                presentations_test(browser,w,h)
                print(engine,w,'Esitykset OK',flush=True)
                if 'presentations' in sys.argv:continue
            if 'placements' in sys.argv or len(sys.argv)==1:
                placements_test(browser,w,h)
                print(engine,w,'Toisinnot OK',flush=True)
                if 'placements' in sys.argv:continue
            if 'foundation' in sys.argv or len(sys.argv)==1 and w in [390,1280]:
                foundation_test(browser,w,h)
                print(engine,w,'Perusta OK',flush=True)
                if 'foundation' in sys.argv:continue
            if 'frames' in sys.argv or len(sys.argv)==1:
                frames_test(browser,w,h)
                print(engine,w,'Kehykset OK',flush=True)
                if 'frames' in sys.argv:continue
            if 'phase' in sys.argv or len(sys.argv)==1:
                phase_test(browser,w,h)
                print(engine,w,'Työvaiheet OK',flush=True)
                if 'phase' in sys.argv:continue
            if 'card' in sys.argv or len(sys.argv)==1 and w in [320,1280]:
                card_test(browser,w,h)
                print(engine,w,'Ruutu OK',flush=True)
                if 'card' in sys.argv:continue
            if 'overview' in sys.argv or len(sys.argv)==1:
                overview_test(browser,w,h)
                print(engine,w,'Projektisivu OK',flush=True)
                if 'overview' in sys.argv:continue
            if 'values' in sys.argv or len(sys.argv)==1 and w in [320,390,1280,1440]:
                values_test(browser,w,h)
                print(engine,w,'Laskenta OK',flush=True)
                if 'values' in sys.argv:continue
            if 'todos' in sys.argv:
                todo_test(browser,w,h)
                print(engine,w,'Tehtävät OK',flush=True)
                continue
            if 'keissi' in sys.argv:
                keissi_test(browser,w,h)
                print(engine,w,'Keissi OK',flush=True)
                continue
            if 'project' not in sys.argv:test(browser,w,h)
            if 'map' not in sys.argv and w in [390,320,1280]:project_test(browser,w,h)
            if len(sys.argv)==1 and w in [390,1280]:keissi_test(browser,w,h);todo_test(browser,w,h)
            print(engine,w,'OK',flush=True)
        browser.close()
