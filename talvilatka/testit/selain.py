"""Kokeile lätkän oikeaa sivua. --base hyväksyy myös Pagesin repon juuriosoitteen."""
import argparse
import os
import threading
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def site(base):
    if base:
        yield base.rstrip("/") + "/"
        return
    root = Path(__file__).resolve().parents[2]
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Static, directory=str(root)))
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}/"
    finally:
        server.shutdown()
        server.server_close()
        t.join()


# Testissä vain ajastin ja satunnaisluvut korvataan. Piirto ja tapahtumat kulkevat
# samojen selainkuuntelijoiden läpi kuin julkaistussa pelissä.
CLOCK = """() => {
    const make = Hockey.create;
    let t=0, next=0;
    const queue=new Map();
    let seed=123;
    Hockey.create=()=>window.matchGame=make(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
    window.requestAnimationFrame=f=>{queue.set(++next,f);return next};
    window.cancelAnimationFrame=id=>queue.delete(id);
    window.advance=(n,ms=50)=>{
        while(n--){
            t+=ms;
            const frames=Array.from(queue.values());queue.clear();
            frames.forEach(f=>f(t));
        }
    };
}"""


def target(button):
    assert button.is_visible(), button
    box = button.bounding_box()
    v = button.page.viewport_size
    assert min(box["width"], box["height"]) >= 44, box
    for axis, extent in (("x", "width"), ("y", "height")):
        assert 0 <= box[axis] and box[axis] + box[extent] <= v[extent] + .1, box
    assert button.evaluate("""b=>{
        const r=b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }""")


def exercise(browser, base, size, from_menu):
    w, h = size
    touch = w < 1000
    context = browser.new_context(viewport={"width": w, "height": h}, locale="fi-FI",
                                  is_mobile=touch, has_touch=touch,
                                  device_scale_factor=2 if w == 390 else 1)
    page = context.new_page()
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    play = urljoin(base, "talvilatka/")
    hub = urljoin(base, "kuura/")
    game = page.main_frame

    def press(selector):
        button = game.locator(selector)
        target(button)
        if touch:
            button.tap()
        else:
            button.click()

    try:
        if from_menu:
            assert page.goto(hub).ok
            press("#menu #hockey")
            page.wait_for_url(hub + "#talvilatka")
            game = page.wait_for_selector("#laji iframe", state="visible").content_frame()
            assert game.url == play
        else:
            assert page.goto(play).ok
        read = game.evaluate
        assert read("document.body.dataset.mode==='menu'")
        assert read("document.querySelector('#menu a').href") == hub
        assert read("menu.scrollWidth<=innerWidth && menu.scrollHeight<=innerHeight+1")
        target(game.locator("#menu a"))
        assert game.locator(".fingers" if touch else ".keys").is_visible()
        read(CLOCK)
        press("#action")
        read("advance(1)")
        assert read("document.body.dataset.mode==='play' && matchGame.time===90")
        assert read("document.querySelector('#exit').href") == hub
        target(game.locator("#exit"))
        target(game.locator("#pause"))
        assert read("""() => {
            const a=score.getBoundingClientRect(),b=document.getElementById('pause').getBoundingClientRect();
            return a.left>exit.getBoundingClientRect().right && a.right<b.left;
        }""")
        if touch:
            cdp = context.new_cdp_session(page) if browser.browser_type.name == "chromium" else None
            points = {}

            def finger(kind, i, x, y):
                if kind in ("touchEnd", "touchCancel"):
                    ended = points.pop(i)
                else:
                    points[i] = dict(x=x, y=y, id=i)
                if cdp:
                    cdp.send("Input.dispatchTouchEvent", dict(type=kind, touchPoints=([ended] if kind=='touchEnd' else list(points.values()))))
                else:
                    event = {"touchStart": "pointerdown", "touchMove": "pointermove",
                             "touchEnd": "pointerup", "touchCancel": "pointercancel"}[kind]
                    game.dispatch_event("#rink", event, dict(pointerType="touch", pointerId=i,
                                                            clientX=x, clientY=y, bubbles=True))

            left, right, y = round(w*.24), round(w*.74), round(h*.72)
            dx, dy = (0, -52) if h > w else (52, 0)
            finger("touchStart", 1, left, y)
            finger("touchMove", 1, left+dx, y+dy)
            read("advance(4)")
            assert read("matchGame.players[0].vx>3.5 && Math.abs(matchGame.players[0].vz)<.1")
            # Sama vasen kosketus pysyy pohjassa sekä syötön että vedon yli.
            finger("touchStart", 2, right, y)
            finger("touchEnd", 2, right, y)
            assert read("matchGame.puck.flight==='pass' && matchGame.selected!==0")
            read("advance(8)")
            assert read("matchGame.owner?.id===matchGame.selected && matchGame.owner.vx>3")
            finger("touchStart", 2, right, y)
            finger("touchMove", 2, right+dx, y+dy)
            finger("touchEnd", 2, right+dx, y+dy)
            assert read("matchGame.puck.flight==='shot' && matchGame.puck.vx>17")
            finger("touchEnd", 1, left+dx, y+dy)
            finger("touchStart", 1, left, y)
            finger("touchMove", 1, left+dx, y+dy)
            read("window.addEventListener('pointercancel',()=>window.cancelSeen=true,{once:true})")
            finger("touchCancel", 1, left+dx, y+dy)
            # Chromium toimittaa peruutuksen joskus vasta seuraavalla tapahtumakierroksella.
            game.wait_for_function("window.cancelSeen===true", polling=20)
            read("advance(1)")
            assert read("matchGame.players[matchGame.selected].effort===0")
            # Nopea sivuttaisveto takaisin lähtökohtaan peruuttaa eleen.
            read("Hockey.faceoff(matchGame,0)")
            finger("touchStart", 2, right, y)
            finger("touchMove", 2, right+dx, y+dy)
            finger("touchMove", 2, right, y)
            finger("touchEnd", 2, right, y)
            assert read("matchGame.owner?.id===0")
            read("Hockey.faceoff(matchGame,1)")
            page.touchscreen.tap(right, y)
            assert read("matchGame.selected!==0")
            if w == 390:
                page.set_viewport_size({"width": h, "height": w})
                game.wait_for_function("!View.portrait", polling=50)
                target(game.locator("#pause"))
                assert read("document.body.dataset.mode==='play' && matchGame.puck.team===1")
            press("#pause")
        else:
            page.keyboard.down("d")
            read("advance(4)")
            assert read("matchGame.players[0].vx>3.5")
            page.keyboard.press("e")
            assert read("matchGame.puck.flight==='pass'")
            read("advance(8)")
            page.keyboard.press("Space")
            assert read("matchGame.puck.flight==='shot'")
            page.keyboard.up("d")
            page.keyboard.press("Escape")
        before = read("matchGame.time")
        read("advance(10)")
        assert read("document.body.dataset.mode==='pause'") and read("matchGame.time") == before
        press("#action")
        read("advance(2)")
        assert read("matchGame.time") < before
        assert read("matchGame.players[matchGame.selected].effort===0")
        # Aseta kiekko maalin eteen ja testaa koko näyttöketju.
        read("""() => {
            Hockey.faceoff(matchGame,0); matchGame.owner=null;
            Object.assign(matchGame.puck,{x:17.19,z:1.55,vx:6,vz:0,flight:'shot'});
            advance(1);
        }""")
        assert read("matchGame.phase==='goal' && home.textContent==='1' && !notice.hidden")
        read("advance(35)")
        assert read("matchGame.owner?.team===1")
        read("matchGame.time=.11;advance(4)")
        assert read("document.body.dataset.mode==='over' && label.textContent==='Pelaa uudelleen'")
        press("#action")
        read("advance(1)")
        assert read("matchGame.time===90 && matchGame.score.join('')==='00'")
        if w == 390:
            read("advance(1700,100)")
            assert read("document.body.dataset.mode==='over' && matchGame.time===0")
            press("#action")
        if from_menu:
            press("#exit")
            page.wait_for_url(hub)
            page.locator("#home #menu").wait_for(state="visible")
        assert not errors, errors
        print(f"  {w}×{h}  OK", flush=True)
    finally:
        if errors:
            print(errors)
        context.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--base")
    cli.add_argument("--from-menu", action="store_true", help="mene Kuuran valikon kautta ja takaisin")
    cli.add_argument("--webkit", action="store_true")
    args = cli.parse_args()
    with site(args.base) as root_url, sync_playwright() as pw:
        browser = (pw.webkit.launch() if args.webkit else
                   pw.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN")))
        try:
            print(root_url, browser.browser_type.name, browser.version, flush=True)
            for size in [(390,844), (844,390), (320,568), (568,320), (1280,720), (1440,900)]:
                exercise(browser, root_url, size, args.from_menu)
        finally:
            browser.close()
