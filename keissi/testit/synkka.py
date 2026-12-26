"""9.4. Isolated browser devices, real Keissi entry point, synthetic Git only."""
import json
from tallennus import MockVault, blob_sha

URL='https://kasibanaani.github.io/P-iv-kartta/keissi/'


def sync_test(browser,w,h,app):
    vault=MockVault()
    errors=[]
    def device():
        p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
        p.set_default_timeout(12000)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        def route(r):
            if r.request.url==URL:return r.fulfill(path=app)
            if r.request.url.startswith('https://api.github.com/'):return vault(r)
            return r.abort()
        p.route('**/*',route)
        p.goto(URL)
        p.evaluate('keissiReady')
        p.evaluate("""()=>{
            localStorage.setItem('luotsi:launch','map');closeHub();
            localStorage.setItem('luotsi:auto','off');localStorage.setItem('luotsi:gh','test-only');refreshAuth()
        }""")
        return p

    def sync(p):
        p.evaluate("async()=>{await localQueue;await sync(true);await localQueue}")
        assert p.evaluate("!problem&&!localIssue"),p.evaluate("[problem,localIssue]")

    def ready(p):
        sync(p)
        assert p.evaluate('!dirty&&!busy&&!remote'),p.evaluate('[dirty,busy,remote?.sha]')

    def reload(p):
        p.evaluate('localQueue')
        p.reload()
        p.evaluate('keissiReady')
        assert p.evaluate('!corrupt&&!localIssue')

    def star(p):
        tap=p.tap if w<=820 else p.click
        tap('#maps')
        sel='.pLibrary [data-favorite="p0"]'
        assert p.locator(sel).count()==1
        assert p.evaluate("modal.scrollWidth<=modal.clientWidth+1")
        dims=p.locator(sel).bounding_box()
        assert dims['width']>=44 and dims['height']>=44
        tap(sel)
        pos=p.locator('.pLibrary [data-favorite]').first.get_attribute('data-favorite')
        assert (pos=='p0')==p.evaluate('!!project("p0").favorite')
        assert p.locator(sel).get_attribute('aria-pressed')==str(pos=='p0').lower()
        tap('#close')

    a,b=device(),device()
    # A linked project of 25 maps plus 78 unrelated maps. The formula is one
    # stable link across the family, including after a conflict and a reload.
    a.evaluate("""async sha=>{
        let maps=Array.from({length:103},(_,i)=>{
            let m=mapOf('Kohde '+i,'p'+i);m.project=i===0||i>=25;
            insertBox(m,{...box('Teksti',1,'n'),x:0,y:0});
            if(i<24)m.nodes[0].child='p'+(i+1);
            if(i===0)m.vars=[{id:'input',name:'Luku',type:'number',value:155}];
            if(i===24){
                m.vars=[{id:'calc',name:'Tulos',type:'formula',expr:'=[Luku]+1',links:[['luku','p0:input']]}];
                m.nodes[0].widgets=[{id:'w',kind:'range',ref:'p0:input',low:0,high:200,step:1}]
            }
            return m
        });
        maps.unshift(maps.pop());
        db=check({version:3,maps});cur='p0';base=sha;common=check({version:3,maps:[]});dirty=true;draw(true);persist();await localQueue
    }""",blob_sha(vault.doc))
    ready(a)
    ready(b)
    def family(p,n):
        assert p.evaluate("""n=>{
            let m=project('p24'),e=vEngine(m);
            return vFamily(m).size===25&&e.byId.has('p0:input')&&e.result('p24:calc').value===n+1&&
              vData(m.nodes[0].widgets[0],e,m).result.value===n&&!db.maps.some(m=>m.copyOf)
        }""",n)
    family(b,155)
    verify_edges(b)
    b.evaluate("go('p0')")
    star(a)
    b.evaluate("change(m=>m.nodes[0].note='Toinen laite')")
    ready(b);ready(a);ready(b)
    assert b.evaluate("project('p0').favorite&&db.maps[0].id==='p102'&&db.maps.length===103")
    assert a.evaluate("project('p0').nodes[0].note==='Toinen laite'")
    reload(b)
    star(b)
    a.evaluate("change(m=>{m.vars[0].value=165;m.nodes[0].text='Uusi';m.description='Holvi'})")
    b.evaluate("change(m=>{m.vars[0].value=160;m.nodes[0].note='Oma';m.description='Laite'})")
    ready(a);reload(b);sync(b)
    assert b.locator('.syncChoice').count()==2
    assert b.is_disabled('#take') and b.evaluate('modal.scrollWidth<=modal.clientWidth+1')
    b.locator('.syncChoice',has_text='Arvo').locator('[value=local]').check()
    b.locator('.syncChoice',has_text='Kuvaus').locator('[value=remote]').check()
    b.click('#take')
    for _ in range(300):
        if b.evaluate('!busy&&!remote&&!dirty&&!writing'):break
        b.wait_for_timeout(50)
    assert b.evaluate('!busy&&!remote&&!dirty&&!writing'),b.evaluate('[problem,localIssue,dirty]')
    assert b.evaluate("""db.maps.length===103&&M().nodes[0].text==='Uusi'&&M().nodes[0].note==='Oma'&&
        M().description==='Holvi'&&!M().favorite""")
    family(b,160)
    ready(a);family(a,160);reload(b);family(b,160)
    before=vault.main
    ready(a);ready(b);ready(a)
    assert vault.main==before and vault.tree['other']=='preserve'

    # Old IDB, offline edit, rejected ref, remote edits, retry and lost ACK.
    b.context.set_offline(True);vault.fault='offline'
    b.evaluate("change(m=>m.nodes[0].note='Offline')")
    b.evaluate('sync(true)')
    assert b.evaluate("dirty&&transient")
    b.context.set_offline(False);vault.fault=None
    a.evaluate("change(m=>m.nodes[0].text='Online')")
    ready(a)
    vault.fault='409'
    b.evaluate('sync(true)')
    assert b.evaluate("dirty&&transient&&M().nodes[0].note==='Offline'")
    vault.fault='lost'
    b.evaluate('sync(true)')
    assert b.evaluate('dirty&&pendingUpload&&transient')
    vault.fault=None
    before=vault.main
    reload(b);ready(b);ready(a)
    assert vault.main==before and a.evaluate("M().nodes[0].note==='Offline'&&M().nodes[0].text==='Online'")

    # New child with a link, unrelated deletion and a new project.
    a.evaluate("""change(m=>{
      let n=mapOf('Uusi lapsi','sub');insertBox(n,box('A',1,'box'));db.maps.push(n);
      insertBox(m,{...box('Sivu',1,'side'),child:'sub'})
    })""")
    b.evaluate("change(()=>{moveToBin(db,new Set(['p90']),true);db.maps.push(mapOf('Uusi','fresh'))})")
    ready(a);ready(b);ready(a)
    assert a.evaluate("!project('p90')&&project('fresh')&&project('sub')&&vFamily(M()).size===26&&db.maps.length===104")
    a.evaluate("change(()=>project('sub').nodes[0].text='Otsikko')")
    b.evaluate("change(()=>project('sub').nodes[0].note='Sisältö')")
    ready(b);ready(a);ready(b)
    assert b.evaluate("project('sub').nodes[0].note==='Sisältö'&&project('sub').nodes[0].text==='Otsikko'")

    # Recover the unselected version through the same buttons as a user.
    b.evaluate("pointsPanel()")
    b.locator('.spaceItem',has_text='Ennen yhdistämistä · Holvi').first.get_by_text('Palauta',exact=True).click()
    b.click('#replaceAll')
    b.locator('#vaultBin').wait_for()
    b.evaluate('done()')
    reload(b);family(b,165)
    assert b.evaluate('db.maps.length===103&&dirty')
    assert not errors,errors
    a.close();b.close()

def verify_edges(p):
    assert p.evaluate("""()=>{
        let m=mapOf('Koe','main');
        insertBox(m,{...box('Teksti',1,'item'),note:'Muistiinpano'});
        m.vars=[{id:'v',value:1,name:'A',type:'number'}];
        m.nodes[0].widgets=[{id:'w',kind:'range',ref:'main:v',low:0,high:5,step:1}];
        let base=check({version:3,maps:[m]}),a=copy(base),b=copy(base);
        a.maps[0].vars[0].value=3;b.maps[0].vars[0].name='B';
        a.maps[0].placements[0].x+=20;b.maps[0].placements[0].y+=30;
        let z=reconcile(base,a,b);
        if(z.unsafe||z.conflicts.length||z.data.maps[0].vars[0].value!==3||z.data.maps[0].vars[0].name!=='B'||
            z.data.maps[0].placements[0].x!==a.maps[0].placements[0].x||
            z.data.maps[0].placements[0].y!==b.maps[0].placements[0].y)return false;
        moveToBin(b,new Set(['main']),false);
        if(!reconcile(base,a,b).conflicts.length)return false;
        let keep=reconcile(base,a,b,['local']);
        if(keep.unsafe||keep.data.maps[0].vars[0].value!==3||keep.data.mapBin?.length)return false;
        let left=copy(base),right=copy(base);
        for(let x of [left,right])insertBox(x.maps[0],box('Uusi',1,'new'));
        left.maps[0].nodes[1].text='Vasen';right.maps[0].nodes[1].text='Oikea';
        let sameID=reconcile(base,left,right,['local']);
        if(!sameID.conflicts.length||sameID.data.maps[0].nodes.length!==2||sameID.data.maps[0].nodes[1].text!=='Vasen')return false;
        let row=freezeData(base);validateRows(row);
        let invalid=new Map(row);invalid.set('maps/extra',row.get('maps/main'));
        try{validateRows(invalid);return false}catch{}
        let other=new Map(row);
        other.set('maps/main',JSON.stringify({...m,id:'other'}));
        try{validateRows(other);return false}catch{}
        let create=id=>({...copy(m),id,copyOf:m.id,title:m.title+' · laite'});
        let maps=['same','different','linked','child','memo','fav','external'].map(create);
        for(let x of maps)x.nodes[0].widgets[0].ref=x.id+':v';
        maps[1].vars[0].value=2;maps[3].nodes[0].child='main';
        maps[4].nodes[0].note='Toinen';maps[5].favorite=true;
        let root=mapOf('Ylä','top');insertBox(root,{...box('Ylä'),child:'linked'});
        let d=check({version:3,maps:[m,...maps,root],misc:{key:'external:item'}});
        if([...archiveCandidates(d,new Set)].join()!=='same')return false;
        if(archiveCandidates(d,new Set(['same'])).size)return false;
        delete maps[0].copyOf;
        if(archiveCandidates(d,new Set).size)return false;
        moveToBin(d,new Set(['same']),true);
        let restored=openWorkspace(thawData(freezeData(wireData(d))));
        if(restored.mapBin[0].id!=='same'||restored.maps.length!==8)return false;
        let old=copy(base);old.maps[0].nodes[0].text='Vanha';
        return reconcile(null,base,old).conflicts.length===1&&equalJSON({a:1,b:2},{b:2,a:1})
    }""")

def migration_test(browser,w,h,app):
    """Simulate an old split workspace and an offline device at the last common SHA."""
    from tallennus import page_for
    import os
    from pathlib import Path
    errors=[]
    vault=MockVault()
    def open_device(path=app):
        p=page_for(browser,w,h,path,errors,vault)
        p.evaluate("""()=>{localStorage.setItem('luotsi:auto','off');localStorage.setItem('luotsi:gh','test-only');refreshAuth();closeHub()}""")
        return p
    a=open_device()
    old=a.evaluate("""()=>{
        let m=mapOf('Alku','main');
        insertBox(m,box('Teksti',1,'n'));
        m.vars=[{id:'var',name:'Arvo',type:'number',value:1}];
        let legacy={...copy(m),id:'old',title:'Alku · laite'};
        return wireData({version:8,maps:[m,legacy,...Array.from({length:31},(_,i)=>mapOf('Uusi '+i,'z'+i))],slots:[],templates:[],people:[]})
    }""")
    def publish(doc):
        plan=a.evaluate("""async d=>{let {content,blobs}=await makeParts(freezeData(d));return [content,[...blobs]]}""",doc)
        vault.tree['data/luotsi.json']=plan[0]
        for sha,content in plan[1]:
            assert blob_sha(content)==sha
            vault.tree['data/keissi-v8/parts/'+sha+'.part']=content
    publish(old)
    a.evaluate('sync(true)')
    assert a.evaluate("!remote&&!dirty&&db.maps.length===33&&!db.syncVersion")
    actor=open_device()
    actor.evaluate("sync(true)")
    a.context.set_offline(True)
    a.evaluate("""async()=>{
        change(()=>{
            project('main').nodes[0].note='Toinen laite';
            let clone=id=>({...copy(project('main')),id,title:'Alku · laite',copyOf:'main'});
            let same=clone('same'),edited=clone('unique');edited.vars[0].value=2;
            db.maps.push(same,edited);project('z1').title='Myös offline'
        });await localQueue
    }""")
    actor.click('#maps')
    actor.click('.pLibrary [data-favorite="main"]')
    actor.click('#close')
    assert actor.evaluate("project('main').favorite")
    actor.evaluate("""async()=>{
        change(()=>{moveToBin(db,new Set(['old']),true);project('z0').title='Muu muutos'});
        await localQueue;await sync(true)
    }""")
    assert actor.evaluate("!dirty&&!problem&&!remote&&!project('old')&&wireData(db).version===10")
    a.context.set_offline(False)
    initial=vault.main
    if os.getenv('KEISSI_OLD'):
        legacy=open_device(Path(os.environ['KEISSI_OLD']))
        legacy.evaluate("""async d=>{
            db=openWorkspace(d);cur='main';common=copy(db);base='stale';
            change(m=>m.nodes[0].note='Vanha');await localQueue;await sync(true)
        }""",old)
        assert legacy.evaluate("!!problem&&dirty&&!remote&&M().nodes[0].note==='Vanha'")
        assert vault.main==initial
        legacy.close()
    a.reload();a.evaluate("keissiReady")
    a.evaluate("sync(true)")
    assert a.evaluate("""!remote&&!problem&&!dirty&&!project('old')&&!project('same')&&
        project('unique').vars[0].value===2&&project('z1').title==='Myös offline'&&project('z0').title==='Muu muutos'&&
        db.mapBin.length===2&&db.mapBin.every(t=>t.archived)"""),a.evaluate('[problem,dirty,remote?.sha,db.maps.length]')
    actor.evaluate('sync(true)')
    for p in (a,actor):
        assert p.evaluate("""project('main').favorite&&project('main').nodes[0].note==='Toinen laite'&&
            !project('old')&&!project('same')&&db.maps.filter(m=>m.id==='main').length===1""")
    actor.close()
    after=vault.main
    assert after!=initial
    a.evaluate('sync(true)')
    assert vault.main==after
    a.evaluate("binPanel(true)")
    a.click('#unbin0')
    a.evaluate('done()')
    a.evaluate("sync(true)")
    assert a.evaluate("!!project('old')&&db.mapBin.length===1&&!dirty&&!problem")
    a.close()
    assert not errors,errors
