"""Hiiren vapautus ja WebGL-yhteyden katkeamisesta palautuminen."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    engine=os.getenv("BROWSER","chromium")
    args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"] if engine=="chromium" else []
    b=getattr(pw,engine).launch(executable_path=os.getenv("BROWSER_PATH") or None,args=args)
    p=b.new_page(viewport={"width":1280,"height":720})
    p.set_default_timeout(180000)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto((Path(__file__).resolve().parents[1]/"index.html").as_uri())
    p.wait_for_function("document.getElementById('load').hidden")
    p.click("#go")
    p.get_by_role("button",name="Käynnistä luotain").click()
    p.mouse.move(660,295)
    p.mouse.down()
    p.mouse.move(640,88)
    p.mouse.up()
    p.wait_for_function("document.getElementById('heading').textContent==='Sulut avattiin sisältä'")
    print(engine,"hiiren vapautus käynnisti ytimen")
    p.get_by_role("button",name="Jatka matkaa").click()
    p.keyboard.down("w")
    p.evaluate("async()=>{for(let i=0;i<4;i++)await new Promise(r=>requestAnimationFrame(r));}")
    p.keyboard.up("w")
    if p.evaluate("!!Gfx.gl.getExtension('WEBGL_lose_context')"):
        with p.expect_navigation():
            p.evaluate("Gfx.gl.getExtension('WEBGL_lose_context').loseContext()")
        p.wait_for_function("document.getElementById('load').hidden")
        assert p.locator("#go").inner_text()=="Jatka matkaa"
        p.click("#go")
        p.click("#pause")
        s=p.evaluate("JSON.parse(localStorage.getItem('vajoama:v1')).game")
        assert s["done"][0] and s["z"]<195
        print(engine,"WebGL-palautus onnistui",s["z"])
    else:
        print("WEBGL_lose_context puuttuu, palautusta ei voitu kokeilla")
    assert not errors,errors
    b.close()
