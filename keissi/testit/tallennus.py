"""Storage and recovery regression tests. Only synthetic data and a simulated Git API."""
import base64, hashlib, json, tempfile
from pathlib import Path
from urllib.parse import urlparse


def page_for(browser,w,h,app,errors,api=None):
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    p.route("https://luotsi.test/**", lambda r:r.fulfill(path=app))
    p.route("https://api.github.com/**", api if api else lambda r:r.abort())
    p.goto('https://luotsi.test/')
    p.evaluate('keissiReady')
    return p


def stress_test(browser,w,h,app):
    errors=[]
    p=page_for(browser,w,h,app,errors)
    result=p.evaluate("""async()=>{
        db=check({version:3,maps:Array.from({length:1000},(_,i)=>{
            let m=mapOf('Koko '+i,'m'+i);
            insertBox(m,{...box('Ruutu',0,'item'),note:'a'.repeat(100000)+i});
            return m
        })});
        cur='m0';base='clean';dirty=false;persist();await localQueue;
        let part=await makeParts(localState.body),total=0;
        for(let v of part.blobs.values())total+=utf8.encode(v).length;
        if(!eqFrame(localState.body,(await readLocal()).body))throw Error('Paikalliset osat');
        let old=localState,get=getBlob;
        try{
            localState=null;getBlob=async h=>part.blobs.get(h);
            let restored=openWorkspace(await unpackParts(JSON.parse(part.content),'test'));
            if(!eqFrame(old.body,freezeData(wireData(restored))))throw Error('Holvin osat')
        }finally{getBlob=get;localState=old}
        return [db.maps.length,total,part.blobs.size,localIssue]
    }""")
    print('Stress',result,flush=True)
    assert result[0]==1000 and result[1]>100_000_000 and result[2]>=1000 and not result[3]
    p.reload()
    p.evaluate('keissiReady')
    assert p.evaluate("!dirty && !corrupt && db.maps.length===1000 && db.maps[999].nodes[0].note==='a'.repeat(100000)+'999'")
    assert p.evaluate("""async()=>{
        let prev=localState.body;
        db.maps[7].title+=' uusi';dirty=true;persist();await localQueue;
        let delta=[...localState.body].filter(([k,s])=>prev.get(k)!==s);
        let saved=await readLocal();
        return delta.length===1&&delta[0][0]==='maps/m7'&&eqFrame(saved.body,localState.body)
            &&saved.ancestor.size===1&&eqFrame(originalRows(saved),prev)
    }""")
    assert not errors,errors
    p.close()


def cleanup_test(browser,w,h,app):
    errors=[]
    p=page_for(browser,w,h,app,errors)
    ev=p.evaluate
    p.set_default_timeout(30000)
    assert ev("""async()=>{
        let a=mapOf('Alku','a');insertBox(a,box('Teksti',0,'item'));a.pins=['a:item'];
        let others=['b','c','d','used','pin'].map(id=>({...copy(a),id,title:'Alku · laite'}));
        others[1].pins=['c:item'];others[2].nodes[0].note='oma muutos';
        let parent=mapOf('Ylä','top');insertBox(parent,{...box('Linkki'),child:'used'});
        localStorage.setItem('keissi:screen:pin','["y"]');
        let orphan=mapOf('Yksin · laite','lone');
        db=check({version:3,maps:[a,...others,parent,orphan,{...copy(orphan),id:'twice',title:orphan.title+' · laite'}]});
        cur='a';dirty=true;draw(true);persist();await localQueue;
        let plan=cleanupPlan(db);
        return plan.candidates.map(c=>c.m.id).sort().join()==='b,c,twice'&&plan.candidates.some(c=>c.relative)&&!localIssue
    }""")
    p.click('#more');p.click('#space')
    assert ev("modal.scrollWidth<=modal.clientWidth+1")
    p.click('#cleanPanel')
    assert p.locator('#cleanList input:checked').count()==3
    p.locator('#cleanList input').first.uncheck()
    assert 'Arkistoon 2 ' in p.inner_text('#cleanNote')
    p.locator('#cleanList input').first.check()
    p.click('#doClean')
    p.locator('#vaultBin').wait_for()
    assert ev("db.maps.length===6 && db.mapBin.length===3&&db.mapBin.every(t=>t.archived)&&!localIssue")
    p.reload();ev('keissiReady')
    assert ev("db.maps.length===6&&db.mapBin.length===3")
    ev("storagePanel()")
    with tempfile.TemporaryDirectory() as td, p.expect_download() as downloaded:
        p.click('#spaceSave')
        f=Path(td)/'sample.json'
        downloaded.value.save_as(f)
        data=json.loads(f.read_text())
        assert len(data['mapBin'])==3 and len(data['maps'])==6
    p.click('#vaultBin');p.click('#unbin0')
    ev("localQueue")
    assert ev("cur==='b'&&M().nodes[0].text==='Teksti'&&db.mapBin.length===2")
    ev("binPanel(true)");p.click('#transfer0');ev('localQueue')
    ev("binPanel(false)");p.click('#purgeMaps');p.locator('#vaultBin').wait_for()
    assert ev("db.mapBin.length===1&&db.mapBin[0].archived")
    p.click('#restoreList');p.locator('.spaceItem',has_text='Ennen kopioiden').get_by_text('Palauta',exact=True).click();p.click('#replaceAll')
    p.locator('#vaultBin').wait_for()
    assert ev("db.maps.length===9&&!db.mapBin?.length&&db.maps[3].nodes[0].note==='oma muutos'")
    ev('backup()')
    assert p.input_value('#importMode')=='combine'
    p.click('#paste')
    assert "jo työtilassa" in p.inner_text('#error')
    ev("""()=>{let file=JSON.parse($('code').value);file.maps.push(mapOf('Uusi','new'));$('code').value=JSON.stringify(file)}""")
    p.click('#paste');p.locator('#vaultBin').wait_for()
    assert ev("db.maps.length===10&&db.maps.some(m=>m.id==='new')")
    ev('backup()')
    p.select_option('#importMode','restore')
    p.fill('#code',json.dumps(data));p.click('#paste');p.click('#replaceAll');p.locator('#vaultBin').wait_for()
    assert ev("db.maps.length===6&&db.mapBin.length===3")
    # Extra import mode keeps the archive separate from the trash.
    ev("backup();$('importMode').value='copy';$('paste').click()")
    ev("localQueue")
    assert ev("db.maps.length===12&&db.mapBin.length===6&&db.mapBin.every(t=>t.archived)")
    ev("""async()=>{
        go('a');softDelete(['item']);await localQueue;storagePanel()
    }""")
    p.click('#cardBins');p.locator('input[name=emptyCards]').first.check()
    p.click('#emptyCards');p.locator('#vaultBin').wait_for()
    assert ev("!M().trash.length&&db.mapBin.length===6")
    # An aborted write is visible and the previous transaction stays recoverable.
    ev("""()=>{window.writeBefore=writeLocal;writeLocal=async()=>{throw Error('Ei tilaa')};binPanel(true)}""")
    p.click('#transfer0')
    ev("localQueue")
    assert ev("!!localIssue")
    ev("()=>{writeLocal=window.writeBefore}")
    p.reload();ev('keissiReady')
    assert ev("!localIssue&&db.mapBin.every(t=>t.archived)")
    # A failed restore point stops a destructive operation before it changes anything.
    ev("""async()=>{
        db.mapBin[0].archived=false;persist();await localQueue;
        writeLocal=async()=>{throw Error('Ei tilaa')};binPanel(false)
    }""")
    p.click('#purgeMaps')
    p.locator('#error').get_by_text('Ei tilaa').wait_for()
    assert ev("db.mapBin.length===6")
    assert not errors,errors
    p.close()

def legacy_large_test(browser,w,h,app):
    errors=[]
    p=page_for(browser,w,h,app,errors)
    ev=p.evaluate
    digest=ev("""async()=>{
        let m=mapOf('Ennen päivitystä','old');insertBox(m,box('A'));
        let old=check({version:3,maps:[m]}),next=copy(old);
        next.maps[0].nodes[0].note='sisältöä'.repeat(100000);
        let raw=JSON.stringify({db:next,cur:'old',base:'origin',common:old,dirty:true});
        localStorage.setItem(storage,raw);
        return vPageName(raw)
    }""")
    p.add_init_script("""Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError')}""")
    p.reload();ev('keissiReady')
    assert ev("!localIssue&&dirty&&cur==='old'&&base==='origin'&&common.maps.length===1&&!common.maps[0].nodes[0].note")
    assert ev("localState.ancestor.size===1&&localState.head.shared.length>0")
    assert ev("localState.head.legacy") == digest
    ev("async()=>{change(m=>m.title='Uusi otsikko');await localQueue}")
    p.reload();ev('keissiReady')
    assert ev("M().title==='Uusi otsikko'&&M().nodes[0].note==='sisältöä'.repeat(100000)&&dirty&&!localIssue")
    assert ev("vPageName(read(storage))")==digest
    assert not errors,errors
    p.close()

def storage_test(browser,w,h,app):
    legacy_large_test(browser,w,h,app)
    cleanup_test(browser,w,h,app)
    parts_test(browser,w,h,app)


def blob_sha(text):
    raw=text.encode()
    return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()


class MockVault:
    def __init__(self):
        self.main='0'*40
        self.commits={self.main:'1'*40}
        self.trees={'1'*40:{'data/luotsi.json':'{"version":3,"maps":[]}','other':'preserve'}}
        self.writes=[]
        self.fault=None
        self.fetches=0

    @property
    def tree(self):
        return self.trees[self.commits[self.main]]

    @property
    def doc(self):
        return self.tree['data/luotsi.json']

    def __call__(self,r):
        headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,PATCH',
                 'Access-Control-Allow-Headers':'Authorization,Content-Type,Cache-Control,Pragma,Accept'}
        method=r.request.method
        if method=='OPTIONS':return r.fulfill(status=204,headers=headers)
        path=urlparse(r.request.url).path.split('/vault123/')[-1]
        assert r.request.headers.get('authorization')=='Bearer test-only'
        def send(obj,status=200):r.fulfill(json=obj,status=status,headers=headers)
        def file(text):
            return {'content':base64.b64encode(text.encode()).decode(),'sha':blob_sha(text)}
        if self.fault=='offline':return r.abort()
        if method=='GET':
            if path=='contents/data/luotsi.json':return send(file(self.doc))
            if path=='git/ref/heads/main':return send({'object':{'sha':self.main}})
            if path=='git/commits/'+self.main:return send({'tree':{'sha':self.commits[self.main]}})
            if path.startswith('git/blobs/'):
                self.fetches+=1
                sha=path.split('/')[-1]
                if self.fault=='missing':return send({},404)
                if self.fault=='interrupt' and self.fetches==3:return send({},503)
                text=self.tree['data/keissi-v8/parts/'+sha+'.part']
                data=file(text)
                if self.fault=='corrupt':data['content']=file("bad")['content']
                return send(data)
        body=r.request.post_data_json
        if method=='POST' and path=='git/trees':
            t=self.trees[body['base_tree']].copy()
            for item in body['tree']:
                name=item['path']
                if 'content' in item:
                    text=item['content']
                    if name!='data/luotsi.json':
                        assert name=='data/keissi-v8/parts/'+blob_sha(text)+'.part'
                        assert len(text.encode())<=600000
                    self.writes.append(name)
                    t[name]=text
                else:
                    assert item['sha'] is None and name.startswith('data/keissi-v8/parts/')
                    del t[name]
            sha='%040x'%(len(self.trees)+30)
            self.trees[sha]=t
            return send({'sha':sha},201)
        if method=='POST' and path=='git/commits':
            assert body['parents']==[self.main]
            sha='%040x'%(len(self.commits)+100)
            self.commits[sha]=body['tree']
            return send({'sha':sha},201)
        if method=='PATCH' and path=='git/refs/heads/main':
            assert body['force'] is False
            if self.fault=='409':return send({},409)
            if self.fault=='race':return send({},422)
            self.main=body['sha']
            if self.fault=='lost':return r.abort()
            return send({'object':{'sha':self.main}})
        raise AssertionError((method,path))


def parts_test(browser,w,h,app):
    vault=MockVault()
    errors=[]
    def device():
        p=page_for(browser,w,h,app,errors,vault)
        p.evaluate("""()=>{localStorage.setItem('luotsi:auto','off');localStorage.setItem('luotsi:gh','test-only');refreshAuth()}""")
        return p
    p=device()
    ev=p.evaluate
    ev("""async sha=>{
        let a=mapOf('Alku','one'),b=mapOf('Ääkköset','two');
        insertBox(b,{...box('Merkki',1,'x'),note:'ä😀'.repeat(210000)+'loppu'});
        db=check({version:3,maps:[a,b]});
        base=sha;common=check({version:3,maps:[]});cur='one';dirty=true;draw(true);persist();await localQueue
    }""",blob_sha(vault.doc))
    initial=vault.main
    vault.fault='race'
    ev("sync(true)")
    assert vault.main==initial and ev("dirty&&transient&&!!pendingUpload"),ev("[problem,localIssue,dirty,busy]")
    vault.fault=None
    ev("sync(true)")
    assert vault.main!=initial and ev("!problem&&!dirty&&!localIssue"),ev("[problem,localIssue]")
    index=json.loads(vault.doc)
    assert index['format']=='keissi-parts-1' and len(dict(index['rows'])['maps/two'])>=3
    assert ev('base')==blob_sha(vault.doc)
    assert vault.tree['other']=='preserve'
    count=len(vault.tree)
    q=device()
    for fault in ['missing','corrupt']:
        vault.fault=fault
        q.evaluate("sync(true)")
        assert q.evaluate("!!problem&&!db.maps.length&&!remote&&!base")
    vault.fetches=0
    vault.fault='interrupt'
    q.evaluate("sync(true)")
    assert q.evaluate('transient&&!remote&&!db.maps.length&&partialRead.cache.size>0')
    cached=q.evaluate('partialRead.cache.size')
    vault.fault=None
    vault.fetches=0
    q.evaluate("sync(true)")
    assert vault.fetches+cached==len(vault.tree)-2
    assert q.evaluate('!remote&&!dirty'),q.evaluate('problem')
    assert q.evaluate("db.maps.length===2&&db.maps[1].nodes[0].note==='ä😀'.repeat(210000)+'loppu'&&!dirty")
    vault.writes.clear()
    ev("async()=>{change(m=>m.title='Uusi');await localQueue;await sync(true)}")
    assert ev('!dirty&&!problem'),ev('problem')
    assert len(vault.writes)==2 and len(vault.tree)==count
    vault.fetches=0
    q.evaluate("sync(true)")
    assert vault.fetches==1 and q.evaluate('db.maps[0].title')=='Uusi' and q.evaluate('!remote&&!dirty')
    vault.fault='lost'
    ev("async()=>{change(m=>m.title='Vielä');await localQueue;await sync(true)}")
    assert ev("!!pendingUpload&&dirty&&transient")
    vault.fault=None
    last=vault.main
    p.reload();ev('keissiReady')
    ev("sync(true)")
    assert ev("db.maps[0].title==='Vielä'&&!pendingUpload&&!dirty&&!remote&&!problem") and last==vault.main
    assert ev("""async()=>{
        let parts=await makeParts(new Map(Array.from({length:8500},(_,i)=>['maps/'+String(i).padStart(36,'0'),'{}'])));
        let index=JSON.parse(parts.content),get=getBlob;getBlob=async h=>parts.blobs.get(h);
        try{return index.directory.length>1&&(await readDirectory(index,'test')).length===8500}finally{getBlob=get}
    }""")
    assert not errors,errors
    p.close();q.close()
