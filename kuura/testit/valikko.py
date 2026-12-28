"""Testaa pelaajan reitti valikosta peliin ja yhdellä painalluksella takaisin."""
import argparse
import os
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
LIVE = "https://kasibanaani.github.io/P-iv-kartta/"
SIZES = [(320, 568), (390, 844), (568, 320), (844, 390), (1280, 720), (1440, 900)]
# Valikon valinta, kansio, lajin aloitus, paluu pelin sisältä.
ROUTES = [
    ("#start", "kuura/", None, "#hud #games"),
    ("#fight", "lumisota/", "#start", "#hud a[href='../kuura/']"),
    ("#hockey", "talvilatka/", "#action", "#hud a[href='../kuura/']"),
]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def site(live):
    if live:
        yield LIVE
        return
    handler = partial(QuietHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()


def target(locator):
    locator.wait_for(state="visible")
    # Tarkista ennen Playwrightin automaattista vieritystä.
    assert locator.evaluate("""el => {
        const {x,y,width:w,height:h,right,bottom}=el.getBoundingClientRect();
        return w>=44 && h>=44 && x>=-0.5 && y>=-0.5 &&
               right<=innerWidth+.5 && bottom<=innerHeight+.5 &&
               el.contains(document.elementFromPoint(x+w/2,y+h/2));
    }"""), f"Kohde pieni, peitossa tai ruudun ulkopuolella: {locator}"


def observe_round(page, folder):
    # Ota talteen normaalisti käynnistetty kierros yhtä tarkistusta varten.
    # Tehdas palautetaan heti. Testi ei aseta pelitilaa tai muuta kelloa.
    page.evaluate("""folder => {
        const [api, key] = folder === 'kuura/' ? [Rinne, 'fresh'] :
            folder === 'lumisota/' ? [Snow, 'game'] : [Hockey, 'create'];
        const create = api[key];
        api[key] = (...args) => {
            api[key] = create;
            const state = create(...args);
            window.readRound = () => state;
            return state;
        };
    }""", folder)


def play(page, folder, size, touch):
    width, height = size
    meter = "#left" if folder == "kuura/" else "#clock"
    value = page.locator(meter).inner_text()
    if folder == "kuura/":
        if touch:
            page.mouse.move(width * .16, height * .60)
            page.mouse.down()
            page.mouse.move(width * .35, height * .60)
        else:
            page.keyboard.down("ArrowRight")
        try:
            page.wait_for_function("() => readRound().x > .1 && readRound().lean > .2")
        finally:
            if touch:
                page.mouse.up()
            else:
                page.keyboard.up("ArrowRight")
        action = "käännös oikealle"
    else:
        if touch:
            page.touchscreen.tap(int(width * .78), int(height * .61))
        else:
            page.keyboard.press("e")
        if folder == "lumisota/":
            page.wait_for_function("() => readRound().balls.some(b => b.by === 0)")
            action = "oma pallo ilmassa"
        else:
            page.wait_for_function("""() => readRound().players[0].action === 'pass' &&
                readRound().selected !== 0""")
            action = "syöttö ja ohjaus vastaanottajalle"
    page.wait_for_function(
        "([q, old]) => document.querySelector(q).innerText !== old",
        arg=[meter, value])
    return action


def run(browser, base, size):
    width, height = size
    touch = width < 1000
    context = browser.new_context(viewport={"width": width, "height": height},
                                  has_touch=touch, is_mobile=touch, locale="fi-FI")
    page = context.new_page()
    page.set_default_timeout(15000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)

    def press(control):
        target(control)
        if touch:
            control.tap()
        else:
            control.click()

    hub = urljoin(base, "kuura/")
    try:
        assert page.goto(hub).ok
        # Tämä selainprofiili on tyhjä ja häviää testin jälkeen.
        page.evaluate("localStorage.setItem('testi:toinen-sovellus', 'säilytä')")
        for choice, folder, start, back in ROUTES:
            page.wait_for_url(hub)
            item = page.locator("#menu " + choice)
            if not start:
                observe_round(page, folder)
            press(item)
            page.wait_for_url(urljoin(base, folder))
            if start:
                home = page.locator("#menu a[href='../kuura/']")
                target(home)
                if width == 320 and folder == "lumisota/":
                    # Pienellä pystynäytöllä selaimen palkit vievät osan korkeudesta.
                    page.set_viewport_size({"width": 320, "height": 480})
                    target(home)
                    assert home.evaluate("""el => {
                        const text = document.createRange();
                        text.selectNodeContents(document.querySelector("#menu h1"));
                        return text.getBoundingClientRect().top >= el.getBoundingClientRect().bottom;
                    }"""), "Otsikko peittää paluun"
                    page.set_viewport_size({"width": width, "height": height})
                observe_round(page, folder)
                press(page.locator(start))
            page.locator("#hud").wait_for(state="visible")
            target(page.locator("#pause"))
            action = play(page, folder, size, touch)
            if size == (390, 844):
                page.set_viewport_size({"width": height, "height": width})
                target(page.locator("#pause"))
                target(page.locator(back))
                page.set_viewport_size({"width": width, "height": height})
            press(page.locator(back))
            page.wait_for_url(hub)
            page.locator("#home #menu").wait_for(state="visible")
            for selector, path, _, _ in ROUTES:
                option = page.locator("#menu " + selector)
                target(option)
                assert option.is_enabled()
                if path != "kuura/":
                    assert option.evaluate("el => el.href") == urljoin(base, path)
            assert page.evaluate("localStorage.getItem('testi:toinen-sovellus')") == "säilytä"
            assert not errors, errors
            print(f"  {width}×{height}  {folder} {action} → Kuura (3/3)", flush=True)
    finally:
        if errors:
            print(errors)
        context.close()


def without_webgl(browser, base):
    """WebGL:n puuttuminen ei saa peittää toisten lajien linkkejä."""
    page = browser.new_page(viewport={"width": 320, "height": 568})
    try:
        page.add_init_script("""const real = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
                return kind.includes("webgl") ? null : real.call(this, kind, ...args);
            };""")
        assert page.goto(urljoin(base, "kuura/")).ok
        assert page.locator("#start").is_disabled()
        for folder in ("lumisota", "talvilatka"):
            target(page.locator(f"#menu a[href='../{folder}/']"))
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="käytä julkaistua GitHub Pages -osoitetta")
    parser.add_argument("--webkit", action="store_true", help="käytä WebKitiä Chromiumin sijaan")
    args = parser.parse_args()
    with site(args.live) as base, sync_playwright() as pw:
        options = {}
        if args.live and os.getenv("HTTPS_PROXY"):
            options["proxy"] = {"server": os.environ["HTTPS_PROXY"]}
        browser = pw.webkit.launch(**options) if args.webkit else pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM_BIN"), args=["--enable-unsafe-swiftshader"], **options)
        try:
            print(base, browser.browser_type.name, browser.version, flush=True)
            without_webgl(browser, base)
            for size in SIZES:
                run(browser, base, size)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
