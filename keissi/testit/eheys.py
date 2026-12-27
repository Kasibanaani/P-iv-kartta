"""Exercise the public entry point with fake, content-addressed Git responses."""
from synkka import URL


def integrity_test(browser,w,h,app,legacy=False):
    errors=[]
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=820)
    p.set_default_timeout(45000)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(path=app) if r.request.url==URL else r.abort())
    p.goto(URL)
    ev=p.evaluate
    ev('keissiReady')
    ev("""async()=>{
        localStorage.setItem('luotsi:launch','map');closeHub();
        localStorage.setItem('luotsi:auto','off');localStorage.setItem('luotsi:gh','test-only');refreshAuth();
        const maps=Array.from({length:163},(_,i)=>{
            let m=mapOf(i===1?'Testisatama':'Kohde '+i,'m'+i);m.project=i!==1;
            if(i===0){
                insertBox(m,{...box('Silta',1,'b'),x:0,y:0});
                m.nodes[0].child='m1';m.nodes[0].people=['p13']
            }
            return m
        });
        const people=Array.from({length:14},(_,i)=>({id:'p'+i,tag:'person'+i,name:'Testi '+i}));
        const mapBin=Array.from({length:56},(_,i)=>({id:'bin'+i,map:mapOf('Arkisto','bin'+i),slots:[],archived:true}));
        const rows=freezeData(wireData({version:3,syncVersion:2,maps,people,mapBin,templates:[],slots:[]}));
        const layout=JSON.parse(rows.get('layout')),short=new Map(rows);
        layout.find(x=>x[0]==='people')[1].splice(9);
        short.set('layout',JSON.stringify(layout));
        const missing=new Map(rows);missing.delete('people/p13');
        const wrong=new Map(rows);wrong.set('people/p13',rows.get('people/p12'));
        const broken=new Map(rows);broken.set('maps/m0','{');
        window.git={reads:0,writes:0,bad:[],mode:'',ok:await makeParts(rows),short:await makeParts(short),
            missing:await makeParts(missing),wrong:await makeParts(wrong),broken:await makeParts(broken)};
        git.data=git.short;
        window.fetch=async(url,opt)=>{
            if(opt.method!=='GET'){git.writes++;throw Error('Unexpected write')}
            git.reads++;
            let root=url===endpoint+'?ref=main',sha=root?git.data.sha:url.split('/').pop();
            let value=root?git.data.content:git.data.blobs.get(sha);
            if(git.bad.includes(sha)){
                if(git.mode==='missing')return new Response('{}',{status:404});
                if(git.mode==='rate')return new Response('{}',{status:403,headers:{'x-ratelimit-remaining':'0'}});
                value+='!'
            }
            return new Response(JSON.stringify({sha,content:utf64(value)}))
        }
    }""")
    def tap(sel):
        (p.tap if w<=820 else p.click)(sel)
    def manual():
        tap('#wsSync' if p.is_visible('#wsSync') else '#sync')
        p.locator('#sync:enabled').wait_for(state='attached')
        assert ev('!modal.open')
    def safe():
        assert ev("!!problem&&!db.maps.length&&!base&&!remote&&!localIssue&&!git.writes"),ev('[problem,base]')
    manual()
    safe()
    if legacy:
        assert ev("problem.includes('Holvin osa puuttuu tai on vioittunut')")
        ev('git.data=git.ok;sync(true)')
    else:
        assert ev("problem.includes('työntekijöitä (5)')&&$('sync').title===problem")
        assert ev("""async()=>{
            auto=true;let before=git.reads;await sync(false);auto=false;
            return git.reads===before+1&&!!problem
        }""")
        for name,message in [('missing','merkitty rivi'),('wrong','tunnus'),('broken','tiedostomuoto')]:
            ev("name=>{git.data=git[name]}",name)
            manual()
            safe()
            assert message in ev('problem')
        for mode,count,message in [('missing',1,'ei löydy'),('missing',3,'ei löydy'),('corrupt',2,'sisältö'),('rate',1,'pyyntöraja')]:
            ev("""([mode,count])=>{
                git.data=git.ok;git.mode=mode;
                git.bad=JSON.parse(git.ok.content).rows.slice(1,count+1).map(r=>r[1][0])
            }""",[mode,count])
            manual()
            safe()
            assert message in ev('problem')
            assert ev('transient')==(mode=='rate')
        ev('git.bad=[];git.data=git.short')
        manual()
        safe()
        ev("async()=>{git.data=git.ok;auto=true;await sync(false);auto=false}")
    assert ev("""!problem&&!dirty&&!remote&&!git.writes&&base===git.ok.sha&&db.maps.length===163&&
        db.people.length===14&&db.mapBin.filter(m=>m.archived).length===56&&
        person(project('m0').nodes[0].people[0]).id==='p13'&&vFamily(project('m1')).has('m0')"""),ev('[problem,localIssue,base]')
    tap('#wsLocate' if p.is_visible('#wsLocate') else '#maps')
    p.fill('#pFilter','Testisatama')
    tap('#pHits [data-result="0"]')
    assert ev("cur==='m1'&&document.body.scrollWidth<=innerWidth+1")
    if not legacy:
        # A failed pull cannot replace or upload unsent work, even across restart.
        ev("""async()=>{
            change(m=>m.title='Odottava työ');await localQueue;git.data=git.short
        }""")
        manual()
        assert ev("dirty&&!!problem&&base===git.ok.sha&&!git.writes&&M().title==='Odottava työ'")
    ev("localQueue")
    p.reload()
    ev("keissiReady")
    assert ev("!corrupt&&!localIssue&&db.people.length===14&&db.maps.length===163&&db.mapBin.length===56")
    if not legacy:assert ev("dirty&&project('m1').title==='Odottava työ'")
    assert not errors,errors
    p.close()
