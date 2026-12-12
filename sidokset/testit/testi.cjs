const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.URL||'http://localhost/sidokset/'
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:require('fs').existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{})
 try{
 for(const width of [320,390,1280,1440]){
 const mobile=width<760
 const page=await b.newPage({viewport:{width,height:width===320?568:830},colorScheme:width===1280?'dark':'light'})
 const errors=[]
 page.setDefaultTimeout(4500)
 page.on('pageerror',e=>errors.push(e.message))
 if(!process.env.URL)await page.route(url,r=>r.fulfill({contentType:'text/html',path:'../index.html'}))
 await page.goto(url)
 const click=s=>page.locator(s).first().click()
 const count=async(s,n)=>assert.equal(await page.locator(s).count(),n)
 const layout=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1))
 const outside=async()=>{await page.mouse.click(6,5);await count('dialog[open]',0)}
 const tab=i=>click('nav [data-view="'+i+'"]')
 await layout()
 await count('.row',20);await count('.row.on',3)
 await click('[data-tag=mindfulness]');await count('.row',2)
 await click('[data-id=F01]');await click('#filter')
 await page.fill('#query','CBT');await count('.row.on',0)
 assert.equal(await page.evaluate(()=>selected.length),4)
 await page.fill('#query','');await click('[data-id=F01]')
 await click('#selection');await click('dialog [data-source]');await count('dialog mark',1);await outside()
 await tab(2);await count('article',2);await count('.trail',6);await layout()
 await click('#results [data-source=F07]');await click('#focusNode');await click('#undo')
 await tab(1);await count('article',5);await count('article:first-of-type .group button',2)
 await layout()
 await click('[data-mode="1"]');await count('article',0)
 await click('[data-mode="0"]');await count('article',5)
 await page.reload();await count('.row.on',3)
 assert.ok(await page.evaluate(()=>{
  let original=d.links
  d.links=d.links.filter(l=>l.to!=='F05'&&l.to!=='F11')
  let n=bridges().length
  d.links=original
  let bad=structuredClone(d);bad.links.push(bad.links[0])
  try{check(bad);return false}catch{return n===0}
 }))
 const fixture=await page.evaluate(()=>JSON.stringify({...d,review_status:'pending',links:d.links.map(({from,to})=>({from,to}))}))
 await click('#data')
 await page.setInputFiles('#file',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(fixture)})
 await page.waitForSelector('#sheet',{state:'hidden'})
 await count('.row',20)
 let writes=0,remote=null,authOK=true,pathsOK=true
 const encode=s=>Buffer.from(s).toString('base64')
 await page.route('https://api.github.com/**',r=>{
  const req=r.request(),path=new URL(req.url()).pathname
  const headers={'access-control-allow-origin':'*'}
  if(req.headers().authorization!=='Bearer fake-test-value')authOK=false
  if(path.endsWith('/tarkistus/dkt-cbt.json')&&req.method()==='GET')return r.fulfill({headers,json:{content:encode(fixture),encoding:'base64',sha:'1'}})
  if(!path.endsWith('/valinnat.json'))pathsOK=false
  if(req.method()==='PUT'){
   writes++
   remote={sha:'saved',encoding:'base64',content:req.postDataJSON().content}
   return r.fulfill({headers,json:{content:remote}})
  }
  return r.fulfill({headers,status:remote?200:404,json:remote||{}})
 })
 async function connect(share){
  await click('#data');await page.fill('#token','fake-test-value')
  assert.ok(await page.evaluate(()=>document.querySelector("#share").getBoundingClientRect().bottom<document.querySelector("#connect").getBoundingClientRect().top))
  if(share)await page.check('#share')
  await click('#connect');await page.waitForSelector('#sheet',{state:'hidden'})
 }
 await connect(false);await click('[data-id=F01]');await page.evaluate(()=>sync());assert.equal(writes,0)
 await click('#data');await click('#disconnect');await connect(true)
 await click('[data-id=F01]');await page.evaluate(()=>sync());assert.equal(writes,1)
 assert.deepEqual(JSON.parse(Buffer.from(remote.content,'base64')).selected,['F02','F10','F03','F01'])
 remote.sha='other';await click('[data-id=F01]');await page.evaluate(()=>sync())
 assert.equal(writes,1);await click('#data');await click('#remote');await page.waitForSelector('#sheet',{state:'hidden'})
 await count('.row.on',4)
 assert.ok(authOK&&pathsOK)
 assert.ok(await page.evaluate(()=>!JSON.stringify(localStorage).includes('fake-test-value')&&!JSON.stringify(sessionStorage).includes('fake-test-value')))
 await layout();assert.deepEqual(errors,[])
 console.log(width,'OK');await page.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
