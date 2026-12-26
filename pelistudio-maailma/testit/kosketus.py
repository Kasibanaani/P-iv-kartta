"""Chromiumin oma kosketussyöte. Kaksi liikettä eri peukaloilla ja nopea uusintakosketus."""
import math
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("BROWSER_PATH") or None,
                                 args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True)
    page.set_default_timeout(180000)
    page.add_init_script("""window.time=0;window.requestAnimationFrame=f=>{window.frame=f;return 1;};
        Object.defineProperty(performance,'now',{value:()=>window.time});""")
    page.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri())
    page.wait_for_function("document.getElementById('load').hidden",polling=250)
    page.evaluate("""()=>{
      document.getElementById('go').click();document.querySelector('#body .primary').click();
      window.trusted=0;document.querySelector('#pad').addEventListener('pointerdown',e=>{if(e.isTrusted)trusted++;});
    }""")
    device=page.context.new_cdp_session(page)
    def send(kind,*points):
        device.send("Input.dispatchTouchEvent",{
            "type":"touch"+kind,
            "touchPoints":[{"id":finger,"x":x,"y":y,"radiusX":4,"radiusY":4} for finger,x,y in points]})
    def tick(n):
        page.evaluate("n=>{for(let i=0;i<n;i++)window.frame(window.time+=50);}",n)
    send("Start",(2,66,620),(3,302,630))
    send("Move",(2,66,566),(3,302,570))
    tick(3)
    send("Move",(2,66,566),(3,302,630))
    send("End")
    send("Start",(4,170,666))
    tick(20)
    send("End")
    page.evaluate("document.getElementById('pause').click()")
    s=page.evaluate("JSON.parse(localStorage.getItem('vajoama:v1')).game")
    assert page.evaluate("trusted")==3
    assert 194.33<s["z"]<194.95 and abs(s["x"]-192)<.001 and abs(s["c"]+math.pi/2)<.001,s
    assert not s["done"][0]
    print("Chromium • nopeat peräkkäiset kosketukset ja kaksoiskosketus",s["x"],s["z"],s["c"])
    browser.close()
