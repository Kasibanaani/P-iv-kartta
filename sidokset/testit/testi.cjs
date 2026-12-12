const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.URL||'http://localhost/sidokset/'
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:require('fs').existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{})
 try{
 for(const width of [320,390,1280,1440]){
 const page=await b.newPage({viewport:{width,height:width===320?568:830},colorScheme:width===1280?'dark':'light'})
 const errors=[]
 page.setDefaultTimeout(4000)
 page.on('pageerror',e=>errors.push(e.message))
 if(!process.env.URL)await page.route(url,r=>r.fulfill({contentType:'text/html',path:'../index.html'}))
 await page.goto(url)
 const click=s=>page.locator(s).first().click()
 const count=async(s,n)=>assert.equal(await page.locator(s).count(),n)
 const layout=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1))
 await layout()
 await count('.row',20);await count('.row.on',3);await count('.card',5)
 await count('.card:first-child .badge',0)
 await count('.card:first-of-type .badge',2)
 await page.selectOption('#tag','mindfulness');await count('.row',2)
 await click('[data-id=F01]');await page.selectOption('#tag','CBT')
 await count('.row.on',0);assert.equal(await page.evaluate(()=>selected.length),4)
 await page.selectOption('#tag','');await click('[data-id=F01]')
 await click('#list [data-source=F01]');await count('dialog mark',1);await click('#back')
 const mobile=width<760
 await click(mobile?'nav [data-view="2"]':'[data-mode="2"]')
 await count('.card',2);await count('.route strong',4);await layout()
 assert.ok((await page.innerText('#results')).includes('F06 → F04 → F02'))
 await click('#results [data-source=F07]');await click('#focusNode');await click('#undo')
 await click(mobile?'nav [data-view="1"]':'[data-mode="0"]')
 await click('[data-mode="1"]');await count('.card',0)
 await click('[data-mode="0"]');await count('.card',5)
 await click('#notes');await page.fill('#thought','oma tulkinta');await click('#back')
 await page.reload();if(mobile)await click('nav [data-view="1"]');await click('#notes');assert.equal(await page.inputValue('#thought'),'oma tulkinta');await click('#back')
 const result=await page.evaluate(()=>{
  let original=d.links
  d.links=d.links.filter(l=>l.to!=='F05'&&l.to!=='F11')
  let n=bridges().length
  d.links=original
  let bad=structuredClone(d);bad.links.push(bad.links[0])
  try{check(bad);return false}catch{return n===0}
 })
 assert.equal(result,true)
 await click('#data')
 const fixture=await page.evaluate(()=>JSON.stringify({...d,review_status:'pending'}))
 await page.setInputFiles('#file',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(fixture)})
 await page.waitForSelector('#sheet',{state:'hidden'})
 assert.ok((await page.textContent('#results')).includes('tarkistamatta'))
 await layout();assert.deepEqual(errors,[])
 console.log(width,'OK');await page.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
