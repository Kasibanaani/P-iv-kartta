const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const {pageWith,appUrl}=require("./prosessit.cjs");

async function check(browser,width){
  const phone=width<720;
  const {page,context,errors}=await pageWith(browser,{viewport:{width,height:800},hasTouch:phone,isMobile:phone,
    colorScheme:[320,1280].includes(width)?"dark":"light"});
  try {
    await page.goto(appUrl);
    await page.locator(".calendar-scroll").waitFor();
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    if(process.env.SHOTS) await page.screenshot({path:"/tmp/day"+width+".png"});
    if(phone){
      const day=await page.evaluate(()=>dayPlus(focusedDay,1));
      const client=await context.newCDPSession(page);
      for(const x of [240,210,160,100,60,0]) await client.send("Input.dispatchTouchEvent",{
        type:x===240?"touchStart":x?"touchMove":"touchEnd",touchPoints:x?[{x,y:350}]:[]});
      await page.waitForFunction(day=>focusedDay===day,day);
      assert.equal(await page.locator("dialog[open]").count(),0);
    }
    await page.locator(".calendar-menu:visible summary").first().click();
    await page.locator('[name="hour-size"]:visible').selectOption("108");
    assert.equal(await page.locator(".grid-body").evaluate(el=>el.offsetHeight),24*108);
    await page.locator(".main-menu summary").first().click();
    await page.locator('[data-action="settings"]').click();
    await page.getByRole("button",{name:"Kanerva"}).click();
    if(phone) await page.locator(".sheet-grip").click();
    else await page.mouse.click(2,2);
    await page.locator("#detail").waitFor({state:"hidden"});
    await page.reload();
    assert.equal(await page.locator(".grid-body").evaluate(el=>el.offsetHeight),24*108);
    assert.equal(await page.locator("#lake").evaluate(el=>el.style.getPropertyValue("--hue")),"65deg");
    await page.goto(appUrl+"?kokeilu=1&demo=luovutus");
    if(phone) await page.locator('[data-process="zoom-in"]:visible').tap();
    const grip=page.locator('[data-process-card="lahettaja"] .process-grip');
    if(process.env.SHOTS) await page.screenshot({path:"/tmp/map"+width+".png"});
    if(phone) await grip.tap();
    else await grip.click();
    await page.locator("#process-detail").waitFor();
    if(phone){
      const box=await page.locator("#process-detail .sheet-grip").boundingBox();
      await page.mouse.move(150,box.y+10);
      await page.mouse.down();
      await page.mouse.move(150,box.y+110,{steps:5});
      await page.mouse.up();
    }else await page.keyboard.press("Escape");
    await page.locator("#process-detail").waitFor({state:"hidden"});
    if(phone){
      const client=await context.newCDPSession(page);
      const before=await page.evaluate(()=>currentProcess().scale);
      for(const gap of [30,45,65,90,0]) await client.send("Input.dispatchTouchEvent",{
        type:gap===30?"touchStart":gap?"touchMove":"touchEnd",
        touchPoints:gap?[{x:160-gap,y:450},{x:160+gap,y:450}]:[]});
      assert(await page.evaluate(()=>currentProcess().scale)>before);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS huurre",width);
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {for(const w of [390,1440,320,1280]) await check(browser,w);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
