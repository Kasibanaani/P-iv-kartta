"""Paikallinen peliosoite, oikeat DOM-ohjaimet, kosketus ja tallennuksen jatkuvuus.
Asenna Playwright Pythonille ja Chromium tai WebKit vain testiympäristöön.
Selain valitaan BROWSER-muuttujalla, valinnainen polku on BROWSER_PATH.
"""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import json
import os
import sys
import time

root = Path(__file__).resolve().parents[2]
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/pelistudio-maailma/"
engine = os.environ.get("BROWSER", "chromium")
flags = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if engine == "chromium" else []
with sync_playwright() as pw:
    browser = getattr(pw, engine).launch(executable_path=os.environ.get("BROWSER_PATH") or None, args=flags)
    page = browser.new_page(viewport={"width":390, "height":844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda e: errors.append(e.text) if e.type == "error" or "INVALID_OPERATION" in e.text else None)
    page.on("console", lambda e: print("virhe",e.text[:600]) if e.type == "error" else None)
    page.on("pageerror", lambda e: print("virhe",str(e)[:600]))
    page.add_init_script("""if(!localStorage.otherGame) localStorage.otherGame='check-1'""")
    start = time.monotonic()
    page.goto(url)
    wait = page.wait_for_function
    ev = page.evaluate
    game = lambda: json.loads(ev("localStorage.getItem('vajoama:v1')"))["game"]
    click = lambda sel: ev("s=>document.querySelector(s).click()", sel)
    button = lambda name: ev("s=>Array.from(document.querySelectorAll('#body button')).find(b=>b.textContent===s).click()", name)
    wait("!document.querySelector('#title').hidden || document.getElementById('loading').textContent.includes('epäonnistui')")
    assert not errors, errors
    print(engine, "aloitus", round(time.monotonic()-start, 2), "s", ev("({size:Gfx.size,soft:Gfx.soft,smooth:Gfx.sm})"))
    assert ev("Gfx.sm && Gfx.gl.getError()===0")
    def snap(name):
        if os.getenv("SNAPS") and engine=="webkit":
            page.screenshot(path=str(root/'.git'/('vajoama-'+name+'.png')))
    assert ev("""()=>{const h=document.getElementById('hud');
        return h.getContext('2d').getImageData(h.width>>1,h.height>>1,1,1).data[3]>0}""")
    snap("alku")
    page.tap("#go")
    button("Käynnistä luotain")
    # Mitataan todellinen piirto selaimessa ohjelmiston kuorman alla.
    print("kuvavälit (ms)", ev("""async()=>{let t=performance.now(),a=[];
        for(let i=0;i<8;i++){await new Promise(r=>requestAnimationFrame(r));const q=performance.now();a.push(Math.round(q-t));t=q;}
        return a;}"""))
    snap("ydin")
    def touch(kind, ident, x, y):
        ev("""([k,id,x,y])=>document.getElementById('pad').dispatchEvent(new PointerEvent('pointer'+k,
           {pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}))""", [kind,ident,x,y])
    touch("down", 4, 300, 641)
    touch("move", 4, 300, 574)
    touch("cancel", 4, 300, 574)
    touch("down", 11, 72, 670)
    touch("move", 11, 72, 712)
    touch("down", 12, 300, 641)
    touch("move", 12, 300, 574)
    ev("async()=>{for(let i=0;i<4;i++)await new Promise(r=>requestAnimationFrame(r))}")
    touch("move", 12, 300, 641)
    touch("up", 12, 300, 641)
    touch("up", 11, 72, 712)
    click("#pause")
    before = game()
    assert before["z"] > 195 and abs(before["c"]+1.570796327)<.001 and not before["done"][0]
    print("alas + tähtäys + peruutus", before["z"])
    button("Jatka")
    touch("down", 3, 300, 640)
    touch("move", 3, 300, 590)
    touch("up", 3, 300, 590)
    wait("document.getElementById('heading').textContent==='Sulut avattiin sisältä'")
    button("Avaa kartta")
    def fits():
        return ev("""()=>{let els=[...document.querySelectorAll('button')].filter(e=>e.offsetParent);
        return els.filter(e=>{let b=e.getBoundingClientRect();return b.width<43.5||b.height<43.5||b.left<-.51||b.right>innerWidth+.51})
          .map(e=>[e.id,e.textContent]);}""")
    for w,h in [(320,568),(390,664),(390,844),(844,390),(1280,720),(1440,900)]:
        page.set_viewport_size({"width":w,"height":h})
        wait("w=>window.innerWidth===w",arg=w)
        assert not fits(), (w, fits())
        print("kartta",w,h)
    page.set_viewport_size({"width":320,"height":568})
    wait("window.innerWidth===320")
    button("Retket")
    assert not fits(), fits()
    snap("retket")
    click('[data-sector="0"]')
    assert not fits(), fits()
    button("Kaikki syvänteet")
    button("Paja")
    assert ev("document.querySelectorAll('button.route').length") == 4
    button("Arkisto")
    assert ev("document.querySelectorAll('button.route').length") == 9
    button("Sivulöydöt • 0 / 6")
    assert ev("document.querySelectorAll('button.route').length") == 6
    click("#close")
    page.keyboard.down("w")
    ev("async()=>{for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r))}")
    page.keyboard.up("w")
    page.keyboard.press("p")
    wait("document.getElementById('heading').textContent==='Tauko'")
    assert not fits(), fits()
    click("#cam")
    click("#snd")
    button("Vie tai tuo tallennus")
    button("Näytä teksti kopiointiin")
    raw=ev("document.getElementById('code').value")
    v=json.loads(raw)
    assert v["done"][0] and v["z"]<before["z"]+1
    for changes in [{"help":1000000000},{"done":[1,0,0,0,0,0,1,0,0],"visit":[1,0,0,0,0,0,1,0,0],"lights":15,"help":0},{"elapsed":[0,0,0,0,0,1,0,0,0]}]:
        ev("r=>document.getElementById('code').value=r",json.dumps({**v,**changes}))
        button("Tuo tekstistä")
        assert ev("document.getElementById('msg').textContent") and game()==v
    ev("document.getElementById('code').value='{}'")
    button("Tuo tekstistä")
    assert ev("document.getElementById('msg').textContent") and game()==v
    with page.expect_download() as downloaded:
        button("Lataa tiedosto")
    file=downloaded.value
    assert file.suggested_filename=="Vajoama.json" and json.loads(file.path().read_text())==v
    page.reload()
    wait("!document.querySelector('#title').hidden")
    click("#go")
    click("#pause")
    assert game()["done"]==v["done"] and abs(game()["z"]-v["z"])<.05
    assert ev("document.querySelector('#cam').textContent.includes('Käsin')")
    assert ev("document.querySelector('#snd').textContent.includes('pois')")
    button("Aloita alusta")
    button("Peruuta")
    assert game()["done"][0]
    button("Aloita alusta")
    button("Korvaa ja aloita alusta")
    assert not game()["done"][0]
    button("Käynnistä luotain")
    click("#pause")
    button("Vie tai tuo tallennus")
    ev("r=>document.getElementById('code').value=r",raw)
    button("Tuo tekstistä")
    button("Tuo tallennus")
    assert game()["done"]==v["done"]
    click("#pause")
    button("Vie tai tuo tallennus")
    page.set_input_files("#file", file.path())
    wait("document.getElementById('heading').textContent==='Korvataanko peli?'")
    button("Tuo tallennus")
    assert game()["done"]==v["done"]
    ev("""()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;}""")
    wait("document.getElementById('heading').textContent==='Tauko'")
    button("Jatka")
    print("sovelluksen vaihto, näppäimistö, asetukset, tauko, resetin varmistus, lataus ja vienti/tuonti ok")
    if len(sys.argv)>1:
        click("#pause")
        button("Vie tai tuo tallennus")
        page.set_input_files("#file", sys.argv[1]+".verkko")
        wait("document.getElementById('heading').textContent==='Korvataanko peli?'")
        button("Tuo tallennus")
        page.keyboard.press("e")
        wait("document.querySelectorAll('.pipeArea button').length===9")
        assert not fits(), fits()
        snap("putket")
        for j in range(9):
            for _ in range(3-(7*j+2+j%3+1)%3):
                if game()["done"][2]:
                    break
                click(f".pipeArea button:nth-child({j+1})")
        assert game()["done"][2]
        button("Jatka matkaa")
        print("putkisto ratkaistu käyttöliittymällä")
        click("#pause")
        button("Vie tai tuo tallennus")
        page.set_input_files("#file", sys.argv[1])
        wait("document.getElementById('heading').textContent==='Korvataanko peli?'")
        button("Tuo tallennus")
        assert sum(game()["done"])==9 and not game()["won"]
        page.keyboard.down("ArrowUp")
        wait("document.getElementById('heading').textContent==='Kenen kaupunki?'",timeout=240000)
        page.keyboard.up("ArrowUp")
        button("Jätä kaupunki veden alle")
        button("Jatka tutkimista")
        assert game()["won"]
        print("botin oikea tallennus → loppu → vapaa jatko")
        click("#pause")
        button("Vie tai tuo tallennus")
        page.set_input_files("#file", sys.argv[1]+".paine")
        wait("document.getElementById('heading').textContent==='Korvataanko peli?'")
        button("Tuo tallennus")
        assert game()["deep"]["guide"]==29
        page.keyboard.press("e")
        wait("document.getElementById('heading').textContent==='Paineentasaus'")
        assert not fits(), fits()
        snap("venttiili")
        click(".gauges button:nth-child(2)")
        partial_save=game()["deep"]
        assert partial_save["moves"]==1
        page.reload()
        wait("!document.getElementById('title').hidden")
        click("#go")
        assert game()["deep"]==partial_save
        page.keyboard.press("e")
        wait("document.getElementById('heading').textContent==='Paineentasaus'")
        for j in [2,2,2,1]:
            click(f".gauges button:nth-child({j})")
        assert game()["deep"]["steps"][1]==1 and game()["deep"]["moves"]==0
        print("painepaneelin tuonti, jatkaminen ja ratkaisu ok")
    # Varmista, ettei epäonnistuva tarkistus korvaa jo toimivaa kopiota.
    assert ev("""()=>{const v=localStorage.getItem('vajoama:v1'),check=TJ.okSave;
         try{TJ.okSave=()=>false;document.getElementById('pause').click();
         return !document.getElementById('warning').hidden&&v===localStorage.getItem('vajoama:v1');}
         finally{TJ.okSave=check;}}""")
    assert ev("localStorage.otherGame")== "check-1"
    assert not errors,errors
    print("ok",engine)
    browser.close()
server.shutdown()
