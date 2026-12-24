"""Synthetic workbook, live project data, pointer gestures and performance checks."""
from pathlib import Path
import tempfile
import json

fixture = """async()=>{
 let m=mapOf('Kokeilu','main');
 m.features=['tasks','people','time','calc'];m.members=['p','q'];
 let n=insertBox(m,{...box('Tarkistus',0,'phase'),kind:'task',signMode:'each',people:['p','q'],due:'2030-01-02',dur:15,finished:[],todos:[{id:'one',text:'Yhteinen',once:true,done:true},{id:'both',text:'Molemmat',people:['p','q'],finished:['p']}]});
 insertBox(m,{...box('Toinen',1,'other'),kind:'task',x:500,signMode:'one',people:['q'],done:false,booking:{day:'2030-01-02',start:540},dur:45});
 m.frames=[{id:'frameA',title:'Ensimmäinen',ids:['phase'],x:-30,y:-60,w:370,h:400}];
 m.vars=[{id:'luku',name:'Mittaus',type:'number',value:25}];
 db=check({version:3,maps:[m],people:[{id:'p',name:'Anna',tag:'anna'},{id:'q',name:'Pekka',tag:'pekka'}]});
 localStorage.setItem('luotsi:launch','map');cur=m.id;dirty=true;draw(true);persist();await localQueue;
 return db.maps.length
}"""
stress = """async()=>{
 let n=gridNew('','Iso taulukko'),s=n.book.tabs[0];
 s.rows=10000;s.cols=20;
 for(let r=0;r<10000;r++){let row=s.cells['r'+r]={};for(let c=0;c<19;c++)row[c]=r+c;row[19]='=A'+(r+1)+'+B'+(r+1)}
 let start=performance.now();persist();draw();await localQueue;
 let ready=performance.now()-start;
 let ctx=()=>document.querySelector('#gridFull .kGrid').ctx;
 let a=ctx(),times=[],max=0;
 for(let i=0;i<60;i++){
  a.port.scrollTop=i*6311;a.port.scrollLeft=i*37;
  let p=performance.now();gridPaint(a);times.push(performance.now()-p);
  max=Math.max(max,a.space.querySelectorAll('.gSquare').length)
 }
 let end=gridResult(a.g,9999,19).value,sorted=times.sort((a,b)=>a-b);
 let prev=localState.body,t=performance.now();
 gridChange(a,()=>gridStore(a.g,9999,0,'2'));let elapsed=performance.now()-t;
 await localQueue;
 let calc=gridResult(ctx().g,9999,19).value;
 let result=[ready,sorted[30],sorted[56],max,end,elapsed,calc,localIssue,ctx().port.scrollTop,ctx().port.scrollLeft];
 let fresh=await readLocal();
 let diff=[...fresh.body].filter(([key,v])=>v!==prev.get(key)).map(([k])=>k);
 if(diff.length!==1||!diff[0].includes('/sheets/')||!eqFrame(fresh.body,freezeData(wireData(db))))throw Error('Muuttuneet osat '+diff);
 restore(historyBack,forward);
 if(gridResult(ctx().g,9999,19).value!==19999)throw Error('Kumoaminen');
 restore(forward,historyBack);await localQueue;
 if(gridResult(ctx().g,9999,19).value!==10002)throw Error('Uudelleen');
 let saved=localState,parts=await makeParts(saved.body);
 try{
  localState=null;
  let fromVault=openWorkspace(await unpackParts(JSON.parse(parts.content),'test',new Map(parts.blobs)));
  if(!eqFrame(freezeData(wireData(fromVault)),saved.body))throw Error('Holvin taulukko')
 }finally{localState=saved}
 return result
}"""


def setup(browser,w,h,app):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.set_default_timeout(30000)
    p.route("https://luotsi.test/**", lambda r:r.fulfill(path=app))
    p.route("https://api.github.com/**",lambda r:r.abort())
    p.on('dialog',lambda dialog:dialog.accept())
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script("localStorage.setItem('luotsi:launch','map')")
    p.goto('https://luotsi.test/')
    p.evaluate('keissiReady')
    p.evaluate(fixture)
    return p,errors


def large_sheet(browser,w,h,app):
    p,errors=setup(browser,w,h,app)
    start,median,p95,count,end,edit,calc,issue,y,x=p.evaluate(stress)
    print("10 000 × 20 · mount/save, paint p50/p95, edit ms, DOM cells",start,median,p95,edit,count,flush=True)
    assert count<600 and end==19999 and calc==10002 and not issue and y>300000 and x>500
    p.reload();p.evaluate('keissiReady')
    assert p.evaluate("""()=>{let n=M().nodes.at(-1),s=n.book.tabs[0],g=gridModel(live,M(),n,s);
        return !corrupt&&s.rows===10000&&s.cells.r9999[0]==='2'&&gridResult(g,9999,19).value===10002}""")
    assert not errors,errors
    p.close()


def sheet_test(browser,w,h,app):
    p,errors=setup(browser,w,h,app)
    ev=p.evaluate
    def click(selector):
        if w<=820:p.tap(selector)
        else:p.click(selector)
    def full(selector):click('#gridFull '+selector)
    def act(s):full('[data-g="'+s+'"]')
    def cell(r,c):full('[data-rc="'+str(r)+','+str(c)+'"]')
    def ctx(source):
        return ev("()=>{let ctx=document.querySelector('#gridFull .kGrid').ctx,{s,g,n,u,view,port,input,space}=ctx;"+source+"}")
    def enter(value):
        p.fill('#gridFull .gInput',value)
        p.press('#gridFull .gInput','Enter')
    click('#gridAdd');click('#newBlank')
    assert ev("!!gridFullId&&by(gridFullId).kind==='sheet'")
    assert ctx("return rootWidth();function rootWidth(){return ctx.root.scrollWidth<=ctx.root.clientWidth+1}")
    cell(0,0);enter('2');enter('4')
    cell(0,1);enter('=SUM(A1:A2)')
    assert ctx('return gridRead(g,0,1).value===6')
    # Drag the actual handle with a mouse.
    cell(0,0)
    if w>=1000:
        def center(selector):
            q=p.locator('#gridFull '+selector).bounding_box()
            return q['x']+q['width']/2,q['y']+q['height']/2
        p.keyboard.down('Shift');cell(1,0);p.keyboard.up('Shift')
        p.mouse.move(*center('.gFill'));p.mouse.down()
        p.mouse.move(*center('[data-rc="4,0"]'),steps=8);p.mouse.up()
        assert ctx("return gridRaw(g,4,0)===10"),ctx("return [u,s.cells]")
    else:
        act('cell');p.locator('#content summary').first.click();p.fill('#gcTarget','A2');click('#gcSelect')
        assert ctx("return u.r===0&&u.endR===1")
        act('cell');p.locator('#content summary').first.click();p.fill('#gcTarget','A5');click('#gcFill')
        assert ctx("return gridRaw(g,4,0)===10")
    assert ctx("""gridPaste(ctx,'2\\t=A1+$A$1\\n4\\t=A2+$A$1');return true""")
    assert ctx("""gridSelect(ctx,1,1);gridFill(ctx,4,1);return true""")
    assert ctx("""return gridRaw(g,4,1)==='=A5+$A$1'&&gridRead(g,4,1).value===12""")
    # Tapping a cell adds its address. Copy adjusts relative references.
    cell(2,1);p.fill('#gridFull .gInput','=')
    cell(1,0)
    assert ctx("return input.value")=='=A2'
    p.press('#gridFull .gInput','Enter')
    assert ctx("""gridSelect(ctx,4,1);let data=new Map();
        gridCopy(ctx,{setData:(k,v)=>data.set(k,v)});
        gridSelect(ctx,5,1);gridPaste(ctx,data.get('text/plain'),data.get(gridCopyType));return true""")
    assert ctx("return gridRaw(g,5,1)==='=A6+$A$1'")
    assert ctx("""let out=['=SUMMA(A1:A5)','=SUM(A1:A5)','=AVERAGE(A1:A5)','=COUNTIF(A1:A5;">5")','=SUMIF(A1:A5;">5")','=IF(A1=2,"ok","ei")','=IFERROR(1/0;0)','=[Mittaus]+5','=B1*2'];
        return out.map(f=>gridFormula(g,f,0).value)""")==[30,30,6,3,24,'ok',0,30,8]
    assert ctx("""gridChange(ctx,()=>{gridStore(g,0,2,'=D1');gridStore(g,0,3,'=C1')});return true""")
    assert ctx("return gridResult(g,0,2).error==='#KEHÄ'")
    assert ctx("""return ['=4/5>=80%','=IF(4/5>=80%;"valmis";"kesken")','=SUM(H1:H5)','=ROUND(1.233,2)'].map(f=>gridFormula(g,f,0).value)""")==[True,'valmis',0,1.23]
    act('tabAdd')
    assert ctx("return n.book.tabs.length===2&&gridRaw(g,0,0)===''")
    enter("='Taulukko 1'!A5*2")
    assert ctx("return gridRead(g,0,0).value===20")
    cell(0,0);act('cell');click('#gcExpose')
    p.fill('#label','Vastaus');click('#ok')
    assert ev("live.show('=[Vastaus]+1').value===21")
    # Independent canvas size, cell width and dimensions.
    act('size');p.fill('#gRows','108');p.fill('#gCols','12');p.fill('#gWidth','540');p.fill('#gHeight','366');p.fill('#gCW','153');click('#gcOK')
    assert ctx("return g.rows===108&&g.cols===12&&s.columns[0].width===153&&placeBy(n.id).width===540")
    act('pin')
    assert ev("!gridFullId&&document.querySelector('.pinBody .gPort')&&document.querySelector('.gridMap .gPort')!==null")
    click('.pinBody [data-rc="1,0"]')
    p.fill('.pinBody .gInput','oma');p.press('.pinBody .gInput','Enter')
    assert ev("""()=>{let el=document.querySelector('.gridMap .kGrid');return el&&gridRaw(el.ctx.g,1,0)==='oma'}""")
    click('.pinBody [data-g=expand]')
    assert ctx("return gridRaw(g,1,0)==='oma'")
    act('pin')
    assert ev("!screenPins().length")
    if w>=1000:
        q=p.locator('.gridMap .gGrab').first.bounding_box()
        x,y=q['x']+q['width']/2,q['y']+q['height']/2
        p.mouse.move(x,y);p.mouse.down();p.keyboard.down('Shift')
        p.mouse.move(x+42,y+10,steps=6);p.mouse.up();p.keyboard.up('Shift')
        assert ev("""()=>{let n=M().nodes.find(n=>n.book),a=placeBy(n.id),s=n.book.tabs[1];
            return a.width>540&&a.height>366&&s.rows===108&&s.cols===12&&s.columns[0].width===153}""")
    click('#gridAdd');click('#newBlank')
    assert ctx("return n.book.tabs.length===1&&M().nodes.filter(n=>n.book).length===2")
    # Date series, simple copy, checkboxes, menu choices and saved tabs.
    def column(i,kind):
        full(f'[data-col="{i}"]');p.select_option('#gType',kind)
        if kind=='choice':p.fill('#gValues','Vapaa,Valmis')
        click('#gcOK')
    column(0,'check');cell(0,0)
    assert ctx("return gridRead(g,0,0).value===true")
    column(1,'date');cell(0,1);p.fill('#gcText','2030-01-02');click('#gcOK')
    ctx("gridFill(ctx,4,1)")
    assert ctx("return gridRead(g,4,1).value==='2030-01-06'")
    ctx("gridSelect(ctx,0,1);gridFill(ctx,3,1,true)")
    assert ctx("return gridRead(g,3,1).value==='2030-01-02'")
    column(0,'choice');cell(1,0);p.select_option('#gcText','Valmis');click('#gcOK')
    assert ctx("return gridRead(g,1,0).value==='Valmis'")
    act('filter');p.select_option('#gfGroup','1');p.select_option('#gfPeriod','week');click('#gcOK')
    assert ctx("return view.items[0].group==='Viikko · 2029-12-31'")
    act('view');click('#viewAll')
    act('summary');p.select_option('#gstCol','1');p.select_option('#gstFunc','custom')
    p.fill('#gstExpr','=COUNTA([Arvot])');click('#gcOK')
    assert ctx("return gridStat(g,1)==='5'")
    if w>=1000:
        q=center('[data-resize="0"]')
        p.keyboard.down('Shift');p.mouse.move(*q);p.mouse.down()
        p.mouse.move(q[0]+35,q[1],steps=5);p.mouse.up();p.keyboard.up('Shift')
        assert ctx("return s.columns[0].width>145&&s.columns[0].width===s.columns[7].width")
    ev("localQueue");p.reload();ev('keissiReady')
    assert ev("!corrupt&&!localIssue&&M().nodes.filter(n=>n.book).length===2&&live.show('=[Vastaus]').value===20")
    assert ev("wireData(db).version===8&&check(copy(wireData(db))).version===3")
    ev("backup()")
    with tempfile.TemporaryDirectory() as td,p.expect_download() as downloaded:
        click('#savefile')
        f=Path(td)/'sheets.json'
        downloaded.value.save_as(f)
        assert json.loads(f.read_text())['version']==8
    assert not errors,errors
    p.close()


def sources_test(browser,w,h,app):
    p,errors=setup(browser,w,h,app)
    ev=p.evaluate
    click=p.click
    def full(q):
        # Offscreen columns have no DOM cells until the viewport approaches them.
        if q.startswith(('[data-col=', '[data-rc=')):
            c=int(q.split('"')[1].split(',')[-1])
            ctx("port.scrollLeft=ctx.widths["+str(c)+"]-42")
        click('#gridFull '+q)
    def act(key):full('[data-g="'+key+'"]')
    def ctx(source):
        return ev("()=>{let ctx=document.querySelector('#gridFull .kGrid').ctx,{s,g,n,u,view,port,input,space}=ctx;"+source+"}")
    click('#gridAdd');click('#newTasks')
    assert ctx("""let counts=Object.keys(gridSources).map(source=>gridRecords(M(),gridZone(source),live).length);
        return counts.join()==='2,2,2,6,3,1,1,1,1'&&gridRead(g,0,3).value===50""")
    full('[data-rc="0,4"]')
    click('#grAll')
    assert p.inner_text('#grResult')=='FALSE'
    click('#gcOK')
    assert ev("!by('phase').done&&by('phase').finishRule.mode==='auto'")
    # Task list shared once and two individual signatures. Only the missing one is applied.
    act('tabAdd');act('source');click('#gSrc_checks');click('#gcOK')
    assert ctx("""return g.rows===6&&gridRead(g,2,3).value===true&&gridRead(g,3,3).value===true&&gridRead(g,4,3).value===false""")
    full('[data-rc="4,3"]')
    assert ev("by('phase').done&&!by('phase').finished.length&&by('phase').todos[1].finished.length===2")
    full('[data-rc="4,3"]')
    assert ev("!by('phase').done")
    # Individual signatures are real inputs even with automatic completion.
    full('[data-rc="0,3"]')
    assert ev("!by('phase').done&&by('phase').finished.join()==='p'")
    full('[data-g="tab"][data-i="0"]')
    full('[data-rc="0,4"]')
    click('#grCount')
    assert p.inner_text('#grResult')=='FALSE'
    click('#gcOK')
    full('[data-g="tab"][data-i="1"]')
    full('[data-rc="1,3"]')
    assert ev("by('phase').done&&by('phase').finished.length===2")
    full('[data-rc="1,3"]')
    assert ev("!by('phase').done&&by('phase').finished.join()==='p'")
    full('[data-g="tab"][data-i="0"]')
    assert ctx("return gridFormula(g,'=D1>=80%',0).value===false&&gridFormula(g,'=D1>=50%',0).value")
    full('[data-rc="0,4"]')
    p.fill('#grExpr','=AND(D1>=50%;[Mittaus]>0)')
    assert p.inner_text('#grResult')=='TRUE',p.inner_text('#grResult')
    p.select_option('#grMode','also');click('#gcOK')
    assert ev("!by('phase').done&&by('phase').finishRule.expr.includes('listan edistyminen')")
    full('[data-g="tab"][data-i="1"]');full('[data-rc="1,3"]')
    assert ev("by('phase').done")
    full('[data-g="tab"][data-i="0"]')
    ctx("gridChange(ctx,()=>gridStore(g,0,7,'=D1>=50%'))")
    full('[data-rc="0,4"]');p.fill('#grExpr','=H1')
    assert p.inner_text('#grResult')=='TRUE',p.inner_text('#grResult')
    click('#gcOK')
    assert ctx("return n.book.refs.length===1&&by('phase').done")
    ctx("gridChange(ctx,()=>gridStore(g,0,7,'=D1>=80%'))")
    assert ev("!by('phase').done")
    full('[data-rc="0,4"]')
    p.fill('#grExpr','=G1')
    assert p.inner_text('#grResult')=='#KEHÄ'
    click('#grPct');p.select_option('#grMode','auto');click('#gcOK')
    act('tabAdd')
    full('[data-col="0"]');click('#gcSource');click('#gSrc_people');click('#gcOK')
    assert ctx("""return g.rows===2&&gridRead(g,0,1).value===1&&gridRead(g,0,2).value===1&&gridRead(g,1,2).value===0""")
    full('[data-col="6"]')
    p.select_option('#gType','formula');p.fill('#gExpr','=IF(E1>=80;"kyllä";"ei")');click('#gcOK')
    assert ctx("return gridRead(g,0,6).value==='kyllä'&&gridRead(g,1,6).value==='ei'")
    assert ctx("""gridChange(ctx,()=>gridStore(g,0,7,'Annan oma merkintä'));return true""")
    full('[data-col="0"]');click('#gSortD')
    assert ctx("return view.list[0]===1")
    act('filter');p.select_option('#gfCol0','0');p.select_option('#gfOp0','=');p.fill('#gfVal0','Pekka')
    p.select_option('#gfGroup','0');click('#gcOK')
    assert ctx("return view.list.join()==='1'&&view.items[0].group==='Pekka'")
    act('summary');p.select_option('#gstCol','2');p.select_option('#gstFunc','sum');click('#gcOK')
    assert ctx("return gridStat(g,2)==='0'")
    act('view');click('#saveView');p.fill('#label','Rajattu');click('#ok')
    act('view');click('#viewAll')
    assert ctx("return gridStat(g,2)==='1'&&s.views.length===1")
    act('view');click('#gv0')
    assert ctx("return gridStat(g,2)==='0'")
    act('view');click('#viewAll')
    ev("change(m=>m.members.reverse())")
    assert ctx("""return gridRead(g,1,0).value==='Anna'&&gridRead(g,1,7).value==='Annan oma merkintä'&&gridRead(g,0,7).value===''""")
    # A new data block can start away from A1, and its values follow a map import.
    assert ctx("gridTabAdd(ctx);return true")
    ctx("gridSelect(ctx,2,2)")
    act('cell');click('#gcSource');click('#gSrc_tasks');click('#gcOK')
    assert ctx("""return gridRead(g,2,2).value==='Tarkistus'&&gridRead(g,0,0).value===''""")
    assert ctx("""gridChange(ctx,()=>gridStore(g,2,9,'Huomio'));return true""")
    assert ctx("""let other=duplicates([M()])[0],book=other.nodes.find(n=>n.book),copyGrid=gridModel(vEngine(other),other,book,book.book.tabs[3]);
        return gridRead(copyGrid,2,9).value==='Huomio'&&other.nodes[0].finishRule.links[0][1].startsWith(other.id+':')""")
    assert ctx("""let preview=gridNv(M(),n);return preview.includes('Tarkistus')&&preview.includes('Avaa taulukko')""")
    assert ctx("""return check(openWorkspace(JSON.parse(JSON.stringify(wireData(db))))).maps[0].nodes.at(-1).book.tabs.length===4""")
    ev("localQueue");p.reload();ev('keissiReady')
    assert ev("""!corrupt&&M().nodes.at(-1).book.tabs.length===4&&by('phase').finishRule.mode==='auto'""")
    assert not errors,errors
    p.close()


def interaction_test(browser,w,h,app):
    """Use actual focus, touch and keyboard events on both editors and the timeline."""
    p,errors=setup(browser,w,h,app)
    ev=p.evaluate
    act=p.tap if w<=820 else p.click
    key=p.keyboard.press
    def cell(r,c):
        return f'#gridFull [data-rc="{r},{c}"]'
    def near(trigger):
        pos=p.locator(trigger).bounding_box()
        act(trigger)
        box=p.locator('#modal').bounding_box()
        assert box and box['x']>=0 and box['y']>=0,box
        assert box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,box
        for axis,size in [('x','width'),('y','height')]:
            point=pos[axis]+pos[size]/2
            assert box[axis]-40<=point<=box[axis]+box[size]+40,(pos,box)
    near('#gridAdd')
    act('#newBlank')
    ev("window.testGrid=()=>$('gridFull').firstChild.ctx")
    act(cell(0,0))
    p.keyboard.type('12')
    assert ev("""()=>{let {editor,input,g}=testGrid(),a=editor.getBoundingClientRect(),
        b=document.querySelector('#gridFull .gFocus').getBoundingClientRect();
        return document.activeElement===editor&&input.value==='12'&&editor.value==='12'&&gridRaw(g,0,0)===''&&
        Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1&&Math.abs(a.width-b.width)<1}""")
    key('Tab')
    assert ev("testGrid().u.c===1&&gridRaw(testGrid().g,0,0)==='12'")
    p.keyboard.type('=')
    act(cell(0,0))
    assert ev("testGrid().input.value==='=A1'&&testGrid().editor.value==='=A1'")
    p.keyboard.type('*2')
    key('Enter')
    assert p.inner_text(cell(0,1))=='24'
    key('ArrowUp')
    key('F2')
    assert ev("testGrid().editor.value==='=A1*2'")
    p.keyboard.type('+7')
    key('Escape')
    assert ev("testGrid().editor.hidden&&testGrid().input.value==='=A1*2'")
    assert p.inner_text(cell(0,1))=='24'
    act(cell(1,0))
    p.fill('#gridFull .gInput','Helsinki')
    assert ev("!testGrid().editor.hidden&&testGrid().editor.value==='Helsinki'")
    act(cell(2,0))
    assert ev("gridRaw(testGrid().g,1,0)==='Helsinki'&&testGrid().u.r===2")
    p.keyboard.type('Oulu')
    key('Shift+Enter')
    assert ev("testGrid().u.r===1")
    act(cell(2,0));act(cell(2,0))
    assert ev("document.activeElement===testGrid().editor&&testGrid().editor.value==='Oulu'")
    p.keyboard.insert_text('järvi')
    ev("window.dispatchEvent(new Event('resize'))")
    assert ev("testGrid().input.value==='Oulujärvi'&&document.activeElement===testGrid().editor")
    key('Enter')
    key('Control+Home')
    ev("window.sameCell=testGrid().space.querySelector('[data-rc=\"0,0\"]')")
    key('Shift+ArrowRight')
    assert ev("sameCell.isConnected&&testGrid().root.querySelector('.gSelection').textContent==='Summa 36'")
    key('Control+End')
    assert ev("testGrid().u.r===39&&testGrid().u.c===7")
    key('Control+Home')
    assert ev("""()=>{let a=testGrid(),p=a.port;
        for(let y of [5,9,5,0]){p.scrollTop=y;gridPaint(a)}
        return Math.abs(a.corner.getBoundingClientRect().top-p.getBoundingClientRect().top)<1}""")
    near('#gridFull [data-col="0"]')
    act('#close')
    act(cell(0,0))
    key('F2')
    p.fill('#gridFull .gEditor','21')
    key('Enter')
    assert p.inner_text(cell(0,1))=='42'
    act('#gridFull [data-g=undo]')
    assert p.inner_text(cell(0,1))=='24'
    ev("restore(forward,historyBack)")
    assert p.inner_text(cell(0,1))=='42'
    # Default formulas are relative to the row in every editor, including fill.
    assert ev("""()=>{
        let a=testGrid();
        gridChange(a,()=>a.s.columns[2]={type:'formula',formula:'=A1*2'});
        a=testGrid();gridSelect(a,1,2);
        if(a.input.value!=='=A2*2')return false;
        gridFill(a,3,2);
        return testGrid().s.cells.r3[2]==='=A4*2'
    }""")
    # New and cleared cells must not leave the cached 256-row snapshots stale.
    assert ev("""()=>{
        let a=testGrid(),s=gridBlank(),n={id:'book',book:{tabs:[s]}};
        let m={id:'test',nodes:[n]},g=gridModel(live,M(),n,s);
        for(let i=0;i<512;i++)gridStore(g,i,0,i);
        function checkCache(){
          let before=freezeData({maps:[m]}),after=freezeData({maps:[copy(m)]});
          return eqFrame(before,after)
        }
        if(!checkCache())return false;
        gridStore(g,512,0,8);gridStore(g,4,1,17);
        if(!checkCache())return false;
        gridStore(g,4,1,'');
        if(!checkCache())return false;
        gridStore(g,4,0,'');
        return checkCache()
    }""")
    # Select all in a large sparse sheet, clear only real entries and undo.
    ev("""()=>{let a=testGrid();gridChange(a,()=>{a.s.rows=100000;a.s.cols=350});
        testGrid().port.focus()}""")
    # Moving by one or many columns keeps the selection and headers aligned.
    assert ev("""()=>{
        let a=testGrid(),p=a.port.getBoundingClientRect();
        let col=a.window.hi-1,el=a.space.querySelector('[data-rc="2,'+col+'"]');
        a.port.scrollLeft=a.widths[col]-42;
        gridPaint(a);
        if(!el||!el.isConnected||el.dataset.rc!=='2,'+col)return false;
        for(let c of [0,1,2,3,4,18,19,20,349,348,6,5,0]){
            gridSelect(a,2,c);
            let el=a.space.querySelector('.gFocus'),head=a.headers.querySelector('.on');
            if(!el||!head||el.dataset.rc!=='2,'+c||+head.dataset.col!==c)return false;
            let rect=el.getBoundingClientRect();
            if(rect.left<p.left+41||rect.right>p.right+1||Math.abs(rect.x-head.getBoundingClientRect().x)>1)return false
        }
        return a.space.querySelector('.gFocus').textContent==='Oulujärvi'
    }""")
    key('Control+a');key('Backspace')
    assert ev("!Object.keys(testGrid().s.cells).length")
    key('Control+z')
    assert ev("testGrid().s.cells.r2[0]==='Oulujärvi'")
    ev("localQueue");p.reload();ev('keissiReady')
    assert ev("M().nodes.at(-1).book.tabs[0].cells.r2[0]==='Oulujärvi'&&!localIssue")
    ev("""()=>{
        let m=M();
        by('phase').due=plusDay(today(),-1);
        by('other').due=plusDay(today(),22);
        insertBox(m,{...box('Vapaa',2,'free'),kind:'task',x:200,y:480,dur:30});
        m.phasePlan={ids:['frameA'],cuts:[],days:7,start:plusDay(today(),-2)};
        draw(true);openTimeline()
    }""")
    assert ev("""()=>document.querySelector('.axisSummary').textContent.includes('1 myöhässä')&&
        document.querySelector('#axisOther [data-open="other"]')!==null&&
        document.querySelector('.bucket[data-day=""] [data-open="free"]')!==null&&
        $('hub').scrollWidth<=$('hub').clientWidth+1""")
    act('#axisToday')
    act('[data-grab="free"]')
    assert ev("axisPick==='free'&&!$('axisCancel').hidden")
    act('button[aria-current="date"]')
    assert ev("by('free').due===today()&&!axisPick")
    act('[data-grab="free"]');act('#axisClear')
    assert ev("!by('free').due")
    if w>=1000:
        def center(q):
            box=p.locator(q).bounding_box()
            return box['x']+box['width']/2,box['y']+box['height']/2
        p.mouse.move(*center('[data-grab="free"]'));p.mouse.down()
        p.mouse.move(*center('button[aria-current="date"]'),steps=5);p.mouse.up()
        assert ev("by('free').due===today()&&!axisPick&&!document.querySelector('.float')")
        p.mouse.move(*center('[data-grab="free"]'));p.mouse.down()
        p.mouse.move(*center('button[data-day=""]'),steps=5)
        p.mouse.move(20,15);p.mouse.up()
        assert ev("by('free').due===today()&&!axisPick&&!document.querySelector('.float')")
    act('#turn')
    assert ev("$('view').scrollWidth<=$('view').clientWidth+1")
    act('#axisPhases')
    assert ev("!!document.querySelector('.phaseToday')&&!!document.querySelector('.phaseBand small').textContent")
    act('#phaseIssues')
    assert 'valmiina' in p.inner_text('.phaseSummary')
    act('.phaseSummary')
    assert ev("!modal.open&&phaseUI.current==='frameA'")
    assert not errors,errors
    p.close()
