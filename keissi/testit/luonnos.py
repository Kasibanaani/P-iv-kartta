"""9.5. The real Keissi entry point. Every project, credential and Git response is synthetic."""
import json
import os
from pathlib import Path
from synkka import URL
from tallennus import MockVault, blob_sha


def page_for(browser, w, h, app, errors, vault=None):
    p = browser.new_page(viewport=dict(width=w, height=h), has_touch=w <= 820)
    p.set_default_timeout(30000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('dialog', lambda d: d.accept())

    def route(r):
        if r.request.url == URL:
            return r.fulfill(path=app)
        if vault and r.request.url.startswith('https://api.github.com/'):
            return vault(r)
        return r.abort()

    p.route('**/*', route)
    p.goto(URL)
    p.evaluate('keissiReady')
    return p


def sketch_test(browser, w, h, app):
    errors = []
    p = page_for(browser, w, h, app, errors)
    ev = p.evaluate
    click = p.tap if w <= 820 else p.click
    pos = p.touchscreen.tap if w <= 820 else p.mouse.click

    def start():
        if p.is_visible('#wsToolsButton') and not p.is_visible('#dock'):
            click('#wsToolsButton')
        if p.is_visible('#dockMore'):
            click('#dockMore')
        click('#sketchOpen')
        assert ev("!!sketch && !document.querySelector('#skBar').hidden")
        assert ev("['skTop','skBar'].every(k=>$(k).scrollWidth<=$(k).clientWidth+1)")

    def drag(x, y, dx, dy):
        p.mouse.move(x, y)
        p.mouse.down()
        p.mouse.move(x+dx, y+dy, steps=5)
        p.mouse.up()

    def screen(expr):
        return ev("()=>{let [x,y]="+expr+";return [boardLeft()+tx+x*z,boardTop()+ty+y*z]}")

    def reload():
        ev('localQueue')
        p.reload()
        ev('keissiReady')
        assert ev('!corrupt&&!localIssue'), ev('[corrupt,localIssue]')

    click('#maps')
    click('#project')
    p.fill('#label', 'Kylä')
    click('#ok')
    assert ev("M().title==='Kylä'&&!M().nodes.length&&!sketch")
    before = ev("JSON.stringify(wireData(db))")
    start()
    assert ev("JSON.stringify(wireData(db))") == before
    x, y, width, height = ev('[boardLeft(),boardTop(),W(),H()]')
    x += 31
    y += 91
    dx, dy = min(300, int(width*.65)), min(170, int(height-272))
    for point in [(x,y),(x+dx,y),(x+dx,y+dy),(x,y+dy),(x,y)]:
        pos(*point)
    assert ev("M().sketches?.length===1 && skCurrent()?.points.length===4 && wireData(db).version===11"), ev("sketch")
    assert ev("!$('skBar').hidden&&$('skBar').scrollWidth<=$('skBar').clientWidth+1")
    click('#skTone')
    click('#skColor3')
    click('#skLock')
    original = ev('copy(skCurrent().points)')
    drag(x+dx/2, y+dy/2, 13, 17)
    assert ev("skCurrent().locked&&skCurrent().tone===3")
    assert ev('skCurrent().points') == original
    click('#skLock')
    click('#skFit')
    click('#skAttach')
    middle = 'skXY(M().sketches[0],[0,.5,2,.5,.5])'
    pos(*screen(middle))
    click('#skNew')
    p.fill('#inline', 'Kaivo')
    p.keyboard.press('Enter')
    assert ev("!sketch&&M().tethers.length===1&&!M().edges.length&&M().nodes[0].text==='Kaivo'")
    assert ev("skNear("+middle+",skXY(M().sketches[0],M().anchors[0].at))*z<2")
    assert p.locator('#skLines path').count() == 1
    original_link = ev('JSON.stringify(M().tethers)')
    # Normal mode keeps card selection, typing, pan, zoom and links.
    click('#fit')
    sx, sy = screen("[boxes[0].x+12,boxes[0].cy]")
    old_x = ev("M().placements[0].x")
    drag(sx, sy, -18, 13)
    assert ev("M().placements[0].x") < old_x
    assert ev('JSON.stringify(M().tethers)') == original_link
    click('#fit')
    sx, sy = screen("[boxes[0].x+12,boxes[0].cy]")
    pos(sx, sy)
    click('#fork')
    p.fill('#inline','Salareitti')
    p.keyboard.press('Enter')
    assert ev('M().edges.length===1 && M().nodes.length===2')
    click('#fit')
    old_z = ev('z')
    p.mouse.move(x+24, y+22)
    p.mouse.wheel(0,-45)
    for _ in range(60):
        if ev('z') != old_z:
            break
        p.wait_for_timeout(50)
    assert ev('z') != old_z
    click('#fit')
    start()
    click('#skFit')
    point0 = 'M().sketches[0].points[0]'
    corner = screen(point0)
    pos(*corner)
    assert ev("skCurrent()?.kind==='area'"),ev('sketch')
    old = ev('skXY(skCurrent(),M().anchors[0].at)')
    drag(*corner, 16, 12)
    assert ev('skCurrent().points[0]') != original[0]
    assert ev('skXY(skCurrent(),M().anchors[0].at)') != old
    assert ev('JSON.stringify(M().tethers)') == original_link
    corner = screen(point0)
    start_xy = ev('skXY(skCurrent(),M().anchors[0].at)')
    drag(*screen("skXY(skCurrent(),[0,.25,2,.75,.32])"), 22, 17)
    assert ev("([x,y])=>Math.abs((skXY(skCurrent(),M().anchors[0].at)[0]-x)*z-22)<1",start_xy)
    # Add a second card at exactly the same anchor.
    pos(*screen("skXY(skCurrent(),M().anchors[0].at)"))
    click('#skAttach')
    click('#skPick')
    click('#skFit')
    pos(*screen("[boxes[1].cx,boxes[1].cy]"))
    assert ev("M().anchors.length===1&&M().tethers.length===2&&M().edges.length===1")
    click('#skEye')
    assert ev("!skVisible()&&!$('skLines')&&!imageSVG().includes('stroke-dasharray=\"3 5\"')")
    click('#skEye')
    assert ev('skVisible()&&!!$("skLines")')
    click('#sk-path')
    pos(x,y+10)
    pos(x+66,y+14)
    pos(x+106,y+60)
    click('#skFinish')
    click('#sk-rect')
    drag(x+10,y+17,75,56)
    click('#sk-free')
    drag(x+70,y+28,48,61)
    click('#sk-point')
    pos(x+114,y+70)
    assert ev("M().sketches.map(s=>s.kind).join()")=='area,path,rect,free,point'
    click('#skUndo')
    assert ev("M().sketches.length===4")
    click('#skRedo')
    assert ev("M().sketches.length===5")
    click('#skExit')
    assert ev("!sketch&&!$('skOverlay')")
    baseline = ev("JSON.stringify(M().sketches)")
    reload()
    assert ev('JSON.stringify(M().sketches)') == baseline
    assert ev("M().tethers.length===2&&!M().trash&&!!$('skLines')")
    start()
    click('#skList')
    click('#skItem0')
    click('#skDrop')
    assert ev("!M().anchors.length&&!M().tethers.length&&M().nodes.length===2")
    click('#skExit')
    click('#more')
    click('#bin')
    click('#restore0')
    assert ev("M().anchors.length===1&&M().tethers.length===2&&M().sketches.length===5")
    ev("""()=>{change(m=>{
        let sub=mapOf('Kellari','lower'),other=mapOf('PRIVATE','outside');
        insertBox(sub,box('Portti',1,'gate'));
        insertBox(other,box('PRIVATE',1,'private'));
        m.nodes[0].child='lower';m.nodes[0].note='Kylmä vesi';m.nodes[1].shortcut={map:'outside',place:'private'};
        m.inbox='PRIVATE';
        m.edges[0].label='Kun kaivo on tutkittu';m.edges[0].rel='before';
        sub.nodes[0].shortcut={map:m.id,place:m.placements[0].id};
        db.maps.push(sub,other)
    })}""")
    click('#more')
    click('#export')
    click('#skPlanFile')
    raw = p.input_value('#skJSON')
    assert all(s not in raw for s in ['PRIVATE','"outside"','"private"','"inbox"','"trash"','"mapBin"'])
    plan = json.loads(raw)
    assert [m['title'] for m in plan['maps']]==['Kylä','Kellari']
    assert plan['maps'][0]['process']['edges'][0]['blocking']
    assert plan['maps'][0]['cards'][0]['note']=='Kylmä vesi'
    assert len(plan['maps'][0]['space']['connections'])==2
    assert plan['maps'][1]['cards'][0]['shortcut']['map']==plan['project']
    with p.expect_download() as download:
        click('#skSave')
    assert json.loads(download.value.path().read_text())==plan
    click('#close')
    assert ev("()=>{let c=copy(wireData(db));return equalJSON(openWorkspace(c),db)}")
    assert not errors, errors
    p.close()


def sync_sketch(browser, w, h, app):
    vault, errors = MockVault(), []

    def device(source=app):
        p = page_for(browser, w, h, source, errors, vault)
        p.evaluate("""()=>{
            localStorage.setItem('luotsi:launch','map');closeHub();
            localStorage.setItem('luotsi:auto','off');localStorage.setItem('luotsi:gh','test-only');refreshAuth()
        }""")
        return p

    def ready(p):
        p.evaluate("async()=>{await localQueue;await sync(true);await localQueue}")
        assert p.evaluate("!dirty&&!busy&&!remote&&!problem&&!localIssue"), p.evaluate("[problem,localIssue,dirty,remote?.sha]")

    a, b = device(), device()
    a.evaluate("""async sha=>{
        let m=mapOf('Kylä','k');m.favorite=true;
        insertBox(m,box('Kaivo',0,'well'));insertBox(m,{...box('Salareitti',1,'way'),x:300});
        let mapBin=Array.from({length:56},(_,i)=>{let map=mapOf('Kopio','b'+i);return {map,id:map.id,slots:[],archived:true}});
        db=check({version:10,syncVersion:2,maps:[m],mapBin});cur='k';base=sha;
        common=check({version:3,maps:[]});dirty=true;draw(true);persist();await localQueue
    }""",blob_sha(vault.doc))
    ready(a)
    ready(b)
    old = vault.main
    ready(b)
    assert old == vault.main and b.evaluate('wireData(db).version===10&&!M().sketches')
    old_page = None
    if os.getenv('KEISSI_94'):
        old_page = device(Path(os.environ['KEISSI_94']))
        ready(old_page)
        old_page.evaluate("change(m=>m.nodes[0].text='Paikallinen muutos')")
    # First drawing on each offline device. No common sketch array existed.
    a.evaluate("""change(m=>m.sketches=[{id:'a',kind:'area',points:[[0,0],[200,0],[200,150],[0,150]],tone:2}])""")
    b.evaluate("""change(m=>m.sketches=[{id:'b',kind:'path',points:[[0,0],[100,120]],tone:1}])""")
    ready(a)
    ready(b)
    ready(a)
    assert a.evaluate("M().sketches.length===2&&M().favorite&&db.mapBin.length===56&&db.maps.length===1&&wireData(db).version===11")
    if old_page:
        prior = vault.main
        old_page.evaluate("sync(true)")
        assert old_page.evaluate("!!problem&&dirty&&!remote&&M().nodes[0].text==='Paikallinen muutos'")
        assert vault.main == prior
        old_page.close()
    a.evaluate("change(m=>skBind(m,{id:'pin',shape:'a',at:[0,.25,2,.75,.6]},'well'))")
    b.evaluate("change(m=>{m.sketches.find(s=>s.id==='b').points[1]=[30,40];m.nodes[0].text='Kivikaivo'})")
    ready(b)
    ready(a)
    ready(b)
    # Retry, lost acknowledgement, reload. Only one set of shapes survives.
    vault.fault='offline'
    a.evaluate("change(m=>m.sketches.find(s=>s.id==='a').points[0]=[5,10]);sync(true)")
    assert a.evaluate('dirty&&transient')
    vault.fault=None
    b.evaluate("change(m=>m.sketches.find(s=>s.id==='b').points[0]=[2,3])")
    ready(b)
    vault.fault='409'
    a.evaluate("sync(true)")
    assert a.evaluate("dirty&&transient")
    vault.fault='lost'
    a.evaluate("sync(true)")
    assert a.evaluate("dirty&&pendingUpload")
    vault.fault=None
    old=vault.main
    a.evaluate("localQueue")
    a.reload()
    a.evaluate("keissiReady")
    ready(a)
    ready(b)
    assert vault.main==old and a.evaluate("""M().sketches.length===2&&M().anchors[0].id==='pin'&&M().favorite&&
        M().sketches.find(s=>s.id==='a').points[0][0]===5&&M().sketches.find(s=>s.id==='b').points[0][1]===3""")
    # Two corners of the same shape conflict as a single complete point list.
    a.evaluate("change(m=>m.sketches.find(s=>s.id==='a').points[0]=[22,33])")
    b.evaluate("change(m=>m.sketches.find(s=>s.id==='a').points[1]=[222,44])")
    ready(a)
    b.evaluate("sync(true)")
    assert b.locator('.syncChoice').count()==1
    assert b.locator('.syncChoice',has_text='Geometria').count()==1
    assert b.locator('.syncChoice svg').count()==2
    b.locator('.syncChoice [value=local]').check()
    b.click('#take')
    for _ in range(300):
        if b.evaluate("!busy&&!dirty&&!writing&&!remote"):
            break
        b.wait_for_timeout(50)
    assert b.evaluate('!busy&&!dirty&&!writing&&!remote')
    ready(a)
    assert a.evaluate("""()=>{let p=M().sketches.find(s=>s.id==='a').points;
        return p[0][0]===5&&p[1][0]===222&&M().tethers.length===1&&db.mapBin.length===56}""")
    # Divergent edits to the same anchor, delete vs link, card delete vs new pin.
    assert a.evaluate("""()=>{
        let base=copy(db);
        function test(mode){
         let l=copy(base),r=copy(base),m=l.maps[0],n=r.maps[0];
         let bin={id:'bin',date:'2026-12-26',nodes:[],placements:[],edges:[]};m.trash=[bin];
         if(mode==='card'){bin.placements=[m.placements.pop()];bin.nodes=[m.nodes.pop()]}
         skArchive(m,bin,mode==='shape'?'a':'',mode==='anchor'?'pin':'');
         skBind(n,n.anchors[0],'way');
         return [reconcile(base,l,r),reconcile(base,r,l)].every(x=>x.unsafe||x.conflicts.length)
        }
        let l=copy(db),r=copy(db);l.maps[0].anchors[0].at=[0,.1];r.maps[0].anchors[0].at=[1,.4];
        let both=reconcile(base,l,r);
        return both.conflicts.length===1&&['card','anchor','shape'].every(test)
    }""")
    assert a.evaluate("""()=>{
        let m=M(),mm=duplicates([m])[0];
        if(mm.id===m.id||!equalJSON(m.tethers,mm.tethers))return false;
        let a=copy(wireData(db));a.maps[0].anchors[0].at=[99,1];
        try{check(a);return false}catch{}
        a=copy(wireData(db));a.maps[0].tethers[0].place='missing';
        try{check(a);return false}catch{}
        let n=copy(m),bin={id:'one',nodes:[n.nodes.shift()],placements:[n.placements.shift()],edges:[]};
        n.trash=[bin];skArchive(n,bin);
        let bin2={id:'two',nodes:[],placements:[],edges:[]};n.trash.push(bin2);skArchive(n,bin2,'a');
        let c=check({version:11,maps:[n]});
        n.trash.shift();n.placements.push(...bin.placements);n.nodes.push(...bin.nodes);skRestore(n,bin);
        if(n.tethers.length)return false;
        n.trash.shift();skRestore(n,bin2);check(c);
        return n.tethers.length===1&&n.anchors[0].id==='pin'
    }""")
    assert not errors,errors
    a.close()
    b.close()

def depth_test(browser, w, h, app):
    """Normal pointer gestures over a drawing, backups, copies and a dense map."""
    errors=[]
    p=page_for(browser,w,h,app,errors)
    ev=p.evaluate
    ev("""()=>{
        localStorage.setItem('luotsi:launch','map');wsToggle(false);
        const m=mapOf('Suunnitelma','draft');
        db=check({version:3,maps:[m]});cur=m.id;draw(true);persist()
    }""")
    p.click('#more')
    p.click('#skMenu')
    p.click('#sk-rect')
    p.mouse.click(28,110)
    p.mouse.click(w-34,h-230)
    assert ev("skCurrent()?.kind==='rect'&&!M().placements.length")
    p.click('#skFit')
    assert ev('!$("blank").offsetWidth||$("blank").hidden')
    p.click('#skExit')
    p.click('#fit')
    ev('localQueue')
    p.reload()
    ev('keissiReady')
    assert ev("skVisible()&&M().sketches.length===1&&!M().nodes.length&&!corrupt")
    x,y=ev('[boardLeft()+W()/2,boardTop()+H()*.40]')
    prior=ev('tx')
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x+18,y+18,steps=4)
    p.mouse.up()
    assert ev('tx')>prior
    p.mouse.dblclick(x,y)
    p.fill('#inline','Kohde')
    p.keyboard.press('Enter')
    p.click('#fork')
    p.fill('#inline','Kellari')
    p.keyboard.press('Enter')
    p.click('#fit')
    p.mouse.click(*ev('[tx+z*(boxes[1].x+8),ty+z*boxes[1].cy]'))
    x,y,u,v=ev('[tx+z*(boxes[1].x+boxes[1].w),ty+z*boxes[1].cy,tx+z*boxes[0].cx,ty+z*boxes[0].cy]')
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(u,v,steps=6)
    p.mouse.up()
    assert ev("M().edges.length===2&&M().sketches.length===1"),ev("[M().edges,sel,wsSplit,z]")
    p.click('#more')
    p.click('#skMenu')
    p.click('#skList')
    p.click('#skItem0')
    p.click('#skAttach')
    x,y=ev("[tx+z*skCurrent().points[0][0],ty+z*skCurrent().points[0][1]]")
    # Keyboard selection of a precise interior location.
    p.keyboard.press('ArrowRight')
    p.keyboard.press('Enter')
    if not p.is_visible('#skPinOnly'):
        p.mouse.click(*ev("[W()/2,H()*.425]"))
    p.click('#skPinOnly')
    pin=ev('M().anchors[0].id')
    p.click('#skAttach')
    p.click('#skTo0')
    p.click('#skAttach')
    p.click('#skMovePin')
    p.mouse.click(*ev("[W()/2+22,H()*.425+14]"))
    assert ev("M().anchors[0].id") == pin and ev('M().tethers.length===1')
    p.click('#skAttach')
    p.click('#skDetach0')
    assert ev("M().anchors.length===1&&!M().tethers.length")
    p.click('#skUndo')
    assert ev("M().anchors.length===1&&M().tethers.length===1")
    p.click('#skExit')
    assert ev("""()=>{
        let m=M(),id=m.placements[0].id;
        act('copy',[id]);if(m.tethers.length!==2)return false;
        let f={id:'f',x:0,y:0,w:400,h:300,title:'Kehys',ids:[id]};
        m.frames=[f];copyFrame(m,f);
        if(m.tethers.length!==3||new Set(m.tethers.map(t=>t.id)).size!==3)return false;
        let saved=copy(wireData(db));openWorkspace(saved);
        let n=duplicates([m])[0];
        if(!equalJSON(m.tethers,n.tethers))return false;
        let family=skPlan(m);
        return family.maps[0].space.connections.length===3&&family.maps[0].process.edges.length===2
    }""")
    # A JSON Canvas import and a JSON backup import have remapped project IDs,
    # while each map-local tether still points at the right placement.
    assert ev("""()=>{
        let ids=M().tethers.map(t=>t.id).join(),old=cur;
        let source=JSON.stringify(wireData(db)),canvas=JSON.stringify(canvasData());
        loadFile(canvas);
        if(cur===old||M().tethers.map(t=>t.id).join()!==ids)return false;
        loadFile(source);
        check(copy(wireData(db)));
        return db.maps.length===3&&db.maps.every(m=>m.tethers.every(t=>placeBy(t.place,m)))
    }""")
    # 200 cards + 300 shapes with 30,000 points. A selection keeps the layer.
    result=ev("""async()=>{
        await localQueue;
        let m=mapOf('Suuri','large');
        for(let i=0;i<200;i++)insertBox(m,{...box('Ruutu '+i,1,'p'+i),x:i%20*360,y:Math.floor(i/20)*300});
        m.sketches=Array.from({length:300},(_,i)=>({id:'s'+i,tone:i%10,kind:'path',
         points:Array.from({length:100},(_,j)=>[i%20*360+j*2,Math.floor(i/20)*300+Math.round(20*Math.cos(j))])}));
        for(let i=0;i<200;i++)skBind(m,{id:'a'+i,shape:'s'+i,at:[30,.4]},'p'+i);
        db=check({version:11,maps:[m]});cur=m.id;sel='';
        let now=performance.now();draw(true);document.body.offsetHeight;
        let drawTime=performance.now()-now,layer=$('frameLayer'),time=[];
        for(let i=0;i<20;i++){
         let start=performance.now();sel='p'+i;draw(false,true);document.body.offsetHeight;time.push(performance.now()-start)
        }
        dirty=true;persist();await localQueue;
        return [drawTime,time.sort((a,b)=>a-b)[10],layer===$('frameLayer'),localIssue]
    }""")
    print('Large [draw, selection p50 ms, stable, issue]', result, flush=True)
    assert result[2] and not result[3]
    p.reload()
    ev('keissiReady')
    assert ev('M().sketches.length===300&&M().tethers.length===200&&boxes.length===200&&!corrupt')
    assert not errors, errors
    p.close()
