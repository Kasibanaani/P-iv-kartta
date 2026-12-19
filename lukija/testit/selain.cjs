const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 try{
 for(const width of [320,390,1280,1440]){
  const p=await browser.newPage({viewport:{width,height:width<500?700:880},hasTouch:true});
  p.on('pageerror',err=>{throw err});
  await p.route('https://lukija.test/**',r=>r.fulfill({path:__dirname+(r.request().url().includes('selain.html')?'/selain.html':'/../index.html'),contentType:'text/html; charset=utf-8'}));
  await p.goto('https://lukija.test/testit/selain.html?leveys='+width);
  await p.locator('#result[data-done]').waitFor({timeout:15000});
  const result=await p.locator('#result').textContent();
  if(!result.startsWith('OK'))throw Error(result);console.log(result);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
