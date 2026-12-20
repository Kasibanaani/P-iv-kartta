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
    click('arrange');click('vert');click('fit')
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
    p.select_option('#workmode','joint');p.fill('#due',day);p.fill('#details','Muistiinpano');p.fill('#duration','45');out()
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
    p.fill('#inline','Toinen @Aino @Teemu');c('qdetail');p.select_option('#workmode','joint');p.fill('#due',day);p.fill('#duration','45');out()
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



def keissi_test(browser,w,h):
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("https://keissi.test/**", lambda r:r.fulfill(path=app))
    p.goto('https://keissi.test/')
    p.set_default_timeout(7000)
    ev=p.evaluate
    ev("""()=>{
        let m=mapOf('Kokeilu');
        m.features=Object.keys(optionsList);m.project=true;
        let a=box('Alku'),b=box('Työ'),c=box('Loppu');
        m.nodes=[a,b,c];
        m.nodes.forEach((v,i)=>Object.assign(v,{kind:'task',dur:45,mode:'free',x:i*400,y:0}));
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
    assert ev('M().nodes[0].y===M().nodes[1].y&&M().nodes[1].y>0&&M().nodes[2].y===0')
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
    ev("persist()");p.reload()
    assert ev("!corrupt&&db.templates.length===1&&db.maps.length===4")
    # A user-placed obstacle must not hide a connection. Respect locks in every layout.
    ev("""()=>{
        let m=mapOf('Reititys ja asetukset');
        m.project=true;m.features=Object.keys(optionsList);
        let a=box('A'),b=box('B'),c=box('C');
        m.nodes=[a,b,c];b.x=398;c.x=796;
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
    assert ev('M().nodes[0].width>275&&M().nodes[0].height>120')
    assert ev("""()=>{
        let n=M().nodes[1], x=n.x,y=n.y;act('shape',[n.id]);act('lock',[n.id]);
        for(let kind of ['vert','horiz','round']){
          arrange(kind);if(n.x!==x||n.y!==y||!n.locked||n.shape!==1)return false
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
        return M().id!==m.id&&slot.mapId===M().id&&slot.day===M().start&&slot.until===M().end&&slot.skip[0]===plusDay(day,10)&&M().nodes[0].all
    }""")
    assert ev("""()=>{
        let prev=copy(db),d=copy(prev);db={version:1,maps:[],slots:[],templates:[],people:[]};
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
    p.set_default_timeout(9000)
    ev=p.evaluate
    ev("""()=>{
        newMap(true);$('label').value='Tarkistukset';$('ok').click();
        roster();$('addMembers').value='Aino,Teemu,Iida';$('ok').click();
        add();$('inline').value='Suunnitelma @Aino @Iida';finishInline();
        details(M().nodes[0].id);
    }""")
    p.click('#checklist > summary')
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
    assert ev("modal.scrollWidth<=modal.clientWidth+2")
    p.mouse.click(3,3)
    assert ev("!modal.open&&M().nodes[0].todos.length===3")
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
    ev("persist()");p.reload()
    assert ev("!corrupt&&tasksOf().length===9")
    assert not errors,errors
    p.close()


with sync_playwright() as pw:
    for engine in os.getenv("BROWSERS","chromium webkit").split():
        opts={}
        if engine=="chromium" and os.getenv("CHROMIUM"):opts['executable_path']=os.environ['CHROMIUM'];opts['args']=['--disable-gpu']
        browser=getattr(pw,engine).launch(**opts)
        for w,h in [(390,844),(320,580),(820,1180),(1280,800),(1440,900)]:
            if os.getenv("WIDTHS") and str(w) not in os.environ["WIDTHS"].split():continue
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
