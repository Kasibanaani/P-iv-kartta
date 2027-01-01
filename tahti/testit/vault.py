"""Two independent devices, using only fake data and an intercepted GitHub API."""
import base64,json,sys,os
from playwright.sync_api import sync_playwright
base=os.environ.get('TAHTI_URL','http://127.0.0.1:3000/')
repo='https://api.github.com/repos/Kasibanaani/vault123'
api=repo+'/contents/data/tahti.json'
errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    for width in map(int,sys.argv[1:]):
        vault={'body':None,'sha':None,'generation':0,'private':True}
        def serve(route):
            req=route.request
            assert req.url in (repo,api),req.url
            assert req.headers.get('authorization')=='Bearer e2e-test-key'
            headers={'Access-Control-Allow-Origin':'*'}
            def respond(data,status=200):route.fulfill(status=status,json=data,headers=headers)
            if req.url==repo:return respond({'private':vault['private']})
            if req.method=='PUT':
                data=req.post_data_json
                if data.get('sha')!=vault['sha'] or vault.get('collision'):
                    vault['collision']=False
                    return respond({},409)
                decoded=base64.b64decode(data['content']).decode()
                assert 'e2e-test-key' not in decoded
                assert not json.loads(decoded)['data'].get('sampleSections')
                vault['body']=data['content']
                vault['generation']+=1
                vault['sha']='test'+str(vault['generation'])
                return respond({'content':{'sha':vault['sha']}})
            if not vault['body']:return respond({},404)
            return respond({'type':'file','encoding':'base64','sha':vault['sha'],'content':vault['body']})
        def make():
            page=browser.new_page(viewport={'width':width,'height':845},locale='fi-FI',timezone_id='Europe/Helsinki',reduced_motion='reduce')
            page.add_init_script("if (!localStorage.getItem('seuranta-v1-mode')) localStorage.setItem('seuranta-v1-mode','sample')")
            page.route('https://api.github.com/**',serve)
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.set_default_timeout(3900)
            page.goto(base)
            return page
        def screen(page,what):
            if os.environ.get('TAHTI_SHOTS'):page.screenshot(path=os.environ['TAHTI_SHOTS']+'/'+what+str(width)+'.png')
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        def click(page,n):page.get_by_role('button',name=n,exact=True).last.click()
        def local(page):return page.evaluate('JSON.parse(localStorage.getItem("seuranta-v1-mode-personal"))')
        def actions(page):return list(local(page)['days'].values())[0]['actions']
        def ok(page):page.locator('.sync-button.ok:not([aria-busy=true])').wait_for()
        def sync(page):page.locator('.sync-button').click()
        def mark(page,index):
            click(page,'Uusi kirjaus')
            click(page,'Kaikki kirjattavat')
            name=['gym','walk'][index]
            prior=next(iter(local(page)['days'].values()),{}).get('actions',{}).get(name)
            if prior:click(page,'Tehty · '+name)
            if prior!='plan':click(page,'Aion · '+name)
            click(page,'Sulje')
            page.locator('.sync-button.pending').wait_for()
        def start(page,auto=False):
            screen(page,'synchome')
            sync(page)
            assert not page.locator('input[type=password]').count()
            click(page,'Siirry omaan seurantaan')
            key=page.locator('input[type=password]');key.wait_for()
            screen(page,'syncpanel')
            key.fill('e2e-test-key')
            page.locator('.vault input[type=checkbox]').first.check()
            if not auto:page.locator('.vault input[type=checkbox]').last.uncheck()
            click(page,'Synkronoi')
            ok(page)
        try:
            a=make()
            # First device has two user-created buttons. Others start with a clean personal store.
            a.evaluate('''() => {
                const sample=JSON.parse(localStorage.getItem('seuranta-v1-mode-sample'))
                const nodes=['gym','walk'].map(id=>({id,label:id,kind:'button',independent:true,plan:true}))
                const data={days:{},prefs:sample.prefs,start:sample.start,scoreVersion:1,tree:{nodes,am:[],day:['gym','walk'],home:[]}}
                localStorage.setItem('seuranta-v1-mode-personal',JSON.stringify(data))
            }''')
            start(a)
            assert vault['generation']==1
            mark(a,0);sync(a);ok(a)
            assert actions(a)['gym']=='plan'
            b=make();start(b)
            assert actions(b)==actions(a) and vault['generation']==2,vault['generation']
            mark(a,0);mark(b,1)
            sync(a);ok(a);sync(b);ok(b)
            assert actions(b)['gym']=='done' and actions(b)['walk']=='plan'
            sync(a);ok(a)
            assert actions(b)==actions(a)
            mark(a,1);mark(b,1);mark(b,1)
            sync(a);ok(a);sync(b)
            b.get_by_text('Tarkista erot',exact=True).wait_for()
            assert 'walk' not in actions(b)
            screen(b,'syncdiff')
            b.locator('.version').last.click()
            click(b,'Vahvista Holvin versio')
            ok(b)
            assert actions(b)==actions(a)
            mark(a,1)
            vault['collision']=True
            sync(a);a.locator('[role=alert]').last.wait_for()
            click(a,'Sulje')
            sync(a);ok(a)
            assert 'walk' not in actions(a)
            b.reload();sync(b);ok(b)
            assert actions(b)==actions(a)
            vault['private']=False
            gen=vault['generation']
            sync(a);a.get_by_text('Holvin yksityisyyttä',exact=False).last.wait_for()
            assert gen==vault['generation']
            if width==390:
                vault['private']=True
                other=make();start(other,True)
                mark(other,1);other.locator('.sync-button.ok').wait_for(timeout=7000)
                assert vault['generation']==gen+1
                before=local(other)
                click(other,'Seurattavat');click(other,'Kortit')
                click(other,'Uusi kortti')
                other.get_by_label('Kortin nimi').fill('Yhdistelmä')
                click(other,'Lasketaan')
                click(other,'Poimi')
                for source in ('gym · Tehty','gym · Aion','walk · Tehty'):
                    click(other,'Poimi '+source)
                click(other,'OK')
                assert local(other)==before and vault['generation']==gen+1
                click(other,'Tallenna kortti')
                other.locator('.sync-button.pending').wait_for()
                other.locator('.sync-button.ok').wait_for(timeout=9000)
                assert vault['generation']==gen+2
                b.reload();sync(b);ok(b)
                pulled=local(b)
                inputs=next(n for n in pulled['tree']['nodes'] if n['label']=='Yhdistelmä')['calc']['inputs']
                assert [i['source'] for i in inputs]==['gym','intent:gym','walk']
                assert pulled['days']==before['days']
                # Only a committed card can reach the second device. The next draft stays in this browser.
                for name in ('Opas','Haluan luoda tavoitteita','Luo seurattava asia','Lukeminen','Jatka','Jatka','Valinnainen',
                             'Jatka','Aion','Jatka','Aseta tavoite','Jatka','Jatka','Tallenna kortti','Luo seurattava asia'):
                    click(b,name)
                b.locator('.guide .edit-name input').fill('Luonnos A')
                for name in ('Aiheet','Omat tiedot','Holvi ja avain','Synkronoi'):click(b,name)
                ok(b)
                assert vault['generation']==gen+3
                assert 'Luonnos A' not in base64.b64decode(vault['body']).decode()
                sync(other);ok(other)
                new=next(n for n in local(other)['tree']['nodes'] if n['label']=='Lukeminen')
                target=next(n for n in local(other)['tree']['nodes'] if n.get('formerId')==new['id'])
                assert new['timer'] and new['plan'] and 'goal' not in new and target['goal']==3 and local(other)['days']==before['days']
                other.close()
            if width>=960:
                vault['private']=True
                b.reload()
                sync(b);ok(b)
                before=local(b)['days']
                b.locator('nav').get_by_role('button',name='Seurattavat',exact=True).click()
                b.get_by_label('Valitse näkyvät rivit').check()
                click(b,'Poista')
                click(b,'Vahvista poisto')
                click(b,'Kortit')
                b.locator('.sync-button.pending').wait_for()
                sync(b);ok(b)
                assert json.loads(base64.b64decode(vault['body']))['data']['tree']['nodes']==[]
                reader=make();start(reader)
                assert local(reader)['days']==before and local(reader)['tree']['nodes']==[]
                reader.close()
            if width in (390,1280):
                # A correction from another device must retain unrelated offline edits.
                vault['private']=True
                day='2026-03-29'
                def scenario(unit,edit):
                    page=make()
                    original=page.evaluate("""([unit,day,edit])=>{
                        const data=JSON.parse(localStorage['seuranta-v1-mode-sample'])
                        const label='Projekti',field={key:'work',label,unit,time:true,max:unit==='h'?10:600}
                        const node={id:'proj',label,kind:'slider',control:'number',independent:true,field}
                        const before={start:day,prefs:data.prefs,scoreVersion:1,tree:{nodes:[node],am:[],day:[],home:[]},
                            days:{[day]:{extra:{work:2}}}}
                        localStorage['tahti:v1:base']=JSON.stringify(before)
                        localStorage['tahti:v1:auto']='off'
                        localStorage['tahti:v1:token']='e2e-test-key'
                        localStorage['seuranta-v1-mode']='personal'
                        before.days[day].extra.other=11
                        if(edit)before.days[day].extra.work=edit
                        localStorage['seuranta-v1-mode-personal']=JSON.stringify(before)
                        return before
                    }""",[unit,day,edit])
                    remote=json.loads(json.dumps(original))
                    remote['tree']['nodes'][0]['field'].update(unit='min',max=600)
                    remote['days']={day:{'extra':{'work':120}},'2026-03-30':{'extra':{'work':90}}}
                    vault['body']=base64.b64encode(json.dumps({'app':'tahti','version':2,'data':remote}).encode()).decode()
                    vault['sha']='corrected'
                    page.reload()
                    sync(page)
                    return page,original
                gen=vault['generation']
                client,original=scenario('h',1.5)
                client.get_by_text('Aikayksiköt eroavat',exact=False).last.wait_for()
                assert local(client)['days']==original['days'] and vault['generation']==gen
                client.close()
                client,original=scenario('min',105)
                client.get_by_text('Tarkista erot',exact=True).wait_for()
                assert local(client)['days']==original['days'] and vault['generation']==gen
                client.close()
                client,original=scenario('min',None)
                ok(client)
                assert local(client)['days'][day]['extra']=={'work':120,'other':11}
                assert local(client)['days']['2026-03-30']['extra']['work']==90
                assert client.evaluate("JSON.parse(localStorage['tahti:v1:previous']).days")==original['days']
                assert vault['generation']==gen+1
                client.close()
            assert not errors,errors
            print('Holvi OK',width,flush=True)
            a.close();b.close()
        except Exception as e:
            print(errors,repr(e),flush=True)
            for x in browser.contexts:
                for page in x.pages:screen(page,'sync-error'+str(browser.contexts.index(x)))
            raise
