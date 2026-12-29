"""Testaa pelaajan reitti valikosta peliin ja yhdellä painalluksella takaisin."""
import argparse
import os
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urljoin, urldefrag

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
    # Välineen esikatselu voi luoda mallin jo ennen lähtöä. Palauta tehdas lähdön jälkeen.
    page.evaluate("""folder => {
        const [api, key] = folder === 'kuura/' ? [Rinne, 'fresh'] :
            folder === 'lumisota/' ? [Snow, 'game'] : [Hockey, 'create'];
        const create = api[key];
        window.stopWatch = () => { api[key] = create };
        api[key] = (...args) => {
            if (folder !== 'kuura/') window.stopWatch();
            const state = create(...args);
            window.readRound = () => state;
            return state;
        };
    }""", folder)


def play(page, game, folder, size, touch):
    width, height = size
    meter = "#left" if folder == "kuura/" else "#clock"
    value = game.locator(meter).inner_text()
    if folder == "kuura/":
        if touch:
            page.mouse.move(width * .16, height * .60)
            page.mouse.down()
            page.mouse.move(width * .35, height * .60)
        else:
            page.keyboard.down("ArrowRight")
        try:
            game.wait_for_function("() => readRound().x > .1 && readRound().lean > .2")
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
            game.wait_for_function("() => readRound().balls.some(b => b.by === 0)")
            action = "oma pallo ilmassa"
        else:
            game.wait_for_function("""() => readRound().players[0].action === 'pass' &&
                readRound().selected !== 0""")
            action = "syöttö ja ohjaus vastaanottajalle"
    game.wait_for_function(
        "([q, old]) => document.querySelector(q).innerText !== old",
        arg=[meter, value])
    return action


def frame(page, base, folder):
    page.wait_for_url(urljoin(base, "kuura/#" + folder.rstrip("/")))
    element = page.wait_for_selector("#laji iframe", state="visible")
    child = element.content_frame()
    assert child and child.url == urljoin(base, folder)
    assert len(page.frames) == 2 and not page.locator("main").is_visible()
    assert element.evaluate("f => f.clientWidth===innerWidth && f.clientHeight===innerHeight")
    return child


def run(browser, base, size):
    width, height = size
    touch = width < 1000
    context = browser.new_context(viewport={"width": width, "height": height},
                                  has_touch=touch, is_mobile=touch, locale="fi-FI")
    page = context.new_page()
    page.set_default_timeout(int(os.getenv("KUURA_TIMEOUT", "25000")))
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
        # Alusta vanhat tiedot vain kerran erilliseen, tyhjään testiprofiiliin.
        page.add_init_script("""if (window === top && !localStorage.getItem('testi:toinen-sovellus')) {
            localStorage.setItem('testi:toinen-sovellus', 'säilytä');
            localStorage.setItem('kuura:rattikelkka:ennatys:1', '4321');
            localStorage.setItem('kuura:rattikelkka:saadot:1', JSON.stringify({steer:3,camera:4,distance:2}));
        }""")
        assert page.goto(hub).ok
        paths = []
        page.on("framenavigated", lambda f: paths.append(f.url) if f == page.main_frame else None)
        page.evaluate("window.originalKuura = true")
        for choice, folder, start, back in ROUTES:
            page.wait_for_url(hub)
            item = page.locator("#menu " + choice)
            press(item)
            if not start:
                for equipment in ("#sled", "#board", "#skis"):
                    target(page.locator(equipment))
                observe_round(page, folder)
                press(page.locator("#sled"))
                page.evaluate("stopWatch()")
            game = frame(page, base, folder) if start else page.main_frame
            if start:
                home = game.locator("#menu a[href='../kuura/']")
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
                observe_round(game, folder)
                press(game.locator(start))
            game.locator("#hud").wait_for(state="visible")
            target(game.locator("#pause"))
            action = play(page, game, folder, size, touch)
            if size == (390, 844):
                if folder == "lumisota/":
                    press(game.locator("#camera"))
                    assert game.locator("#camera span").inner_text() == "M"
                page.set_viewport_size({"width": height, "height": width})
                target(game.locator("#pause"))
                target(game.locator(back))
                if start:
                    # Kehys ei saa omaa näyttölovea WebKitissä. Simuloi pääikkunan reunat.
                    edges = page.add_style_tag(content="#laji{padding:0 59px 21px}")
                    game.wait_for_function("getComputedStyle(document.documentElement).getPropertyValue('--kuura-left')==='59px'")
                    assert game.locator(back).bounding_box()["x"] >= 59
                    target(game.locator("#pause"))
                    target(game.locator(back))
                    edges.evaluate("el => el.remove()")
                page.set_viewport_size({"width": width, "height": height})
            press(game.locator(back))
            page.wait_for_url(hub)
            page.locator("#home #menu").wait_for(state="visible")
            for selector, path, _, _ in ROUTES:
                option = page.locator("#menu " + selector)
                target(option)
                assert option.is_enabled()
                if path != "kuura/":
                    assert option.evaluate("el => el.href") == hub + "#" + path.rstrip("/")
            assert len(context.pages) == 1 and len(page.frames) == 1
            assert page.evaluate("window.originalKuura") and all(urldefrag(u).url == hub for u in paths), paths
            assert page.evaluate("localStorage.getItem('kuura:rattikelkka:ennatys:1')") == "4321"
            assert page.evaluate("localStorage.getItem('testi:toinen-sovellus')") == "säilytä"
            assert page.evaluate("JSON.parse(localStorage.getItem('kuura:rattikelkka:saadot:1'))") == {
                "steer": 3, "camera": 4, "distance": 2}
            assert "4321" in "".join(page.locator("#best").inner_text().split())
            assert not errors, errors
            print(f"  {width}×{height}  {folder} {action} → Kuura (3/3)", flush=True)
        if size == (390, 844):
            # Sulje näkymä ja avaa samassa profiilissa ilman alustusskriptiä.
            page.close()
            page = context.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)))
            assert page.goto(hub).ok
            assert "4321" in "".join(page.locator("#best").inner_text().split())
            press(page.locator("#guide"))
            press(page.locator("#settings"))
            assert page.locator("#camera").input_value() == "4"
            assert page.locator("#distance").input_value() == "2"
            press(page.locator("#again"))
            press(page.locator("#menu #fight"))
            snow = frame(page, base, "lumisota/")
            observe_round(snow, "lumisota/")
            press(snow.locator("#roam"))
            assert snow.locator("#camera span").inner_text() == "M"
            assert snow.locator("#clock").inner_text() == "Vapaa"
            page.touchscreen.tap(304, 516)
            snow.wait_for_function("() => readRound().free && readRound().balls.some(b => b.by === 0)")
            press(snow.locator("#hud a[href='../kuura/']"))
            page.wait_for_url(hub)
            target(page.locator("#menu #fight"))
            assert len(page.frames) == 1 and not errors, errors
            print("  Sama profiili avattu uudelleen • ennätys, kelkan säädöt, Lumisodan M-kamera ja Vapaa-heitto OK", flush=True)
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
            target(page.locator(f"#menu a[href='#{folder}']"))
    finally:
        page.close()


def navigation(browser, base):
    hub = urljoin(base, "kuura/")
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(int(os.getenv("KUURA_TIMEOUT", "25000")))
    try:
        assert page.goto(hub).ok
        manifest = page.locator('link[rel=manifest]').evaluate("el => el.href")
        assert manifest == hub + "manifest.webmanifest"
        data = page.evaluate("""async url => {
            const response = await fetch(url);
            if (!response.ok) throw Error(response.status);
            return response.json();
        }""", manifest)
        if browser.browser_type.name == "chromium":
            session = page.context.new_cdp_session(page)
            parsed = session.send("Page.getAppManifest")
            assert not parsed["errors"] and parsed["parsed"]["scope"] == hub, parsed["errors"]
            issues = session.send("Page.getInstallabilityErrors")["installabilityErrors"]
            assert not issues, issues
            session.detach()
        assert data["display"] == "standalone"
        assert all(urljoin(manifest, data[key]) == hub for key in ("scope", "id", "start_url"))
        assert page.locator('meta[name="apple-mobile-web-app-capable"]').get_attribute("content") == "yes"
        icons = {icon["src"]: int(icon["sizes"].split("x")[0]) for icon in data["icons"]}
        assert {192, 512} <= set(icons.values())
        icons[page.locator('link[rel=apple-touch-icon]').get_attribute("href")] = 180
        for src, size in icons.items():
            assert page.evaluate("""async ([src,size])=>{
                const img=new Image(); img.src=src; await img.decode();
                return img.naturalWidth===size && img.naturalHeight===size;
            }""", [urljoin(manifest, src), size])

        for choice, folder, start, back in ROUTES[1:]:
            # Vanha suora osoite toimii myös ilman kehystä.
            assert page.goto(urljoin(base, folder)).ok
            assert len(page.frames) == 1
            page.locator(start).tap()
            page.locator(back).tap()
            page.wait_for_url(hub)
            page.locator("#menu " + choice).tap()
            frame(page, base, folder)
            page.go_back()
            page.wait_for_url(hub)
            page.locator("#home #menu").wait_for(state="visible")
            assert len(page.frames) == 1
            page.go_forward()
            frame(page, base, folder).locator("#menu .back").tap()
            page.wait_for_url(hub)
            page.locator("#home #menu").wait_for(state="visible")
            assert len(page.frames) == 1
            # Suora pelilinkki ilman aiempaa valikkokäyntiä. Paluu ei saa viedä historiaan.
            assert page.goto(urljoin(base, folder)).ok
            assert page.goto(hub+"#"+folder.rstrip("/")).ok
            child = frame(page, base, folder)
            child.locator(start).tap()
            child.locator("#pause").tap()
            child.locator("a[href='../kuura/']:visible").first.tap()
            page.wait_for_url(hub)
            page.locator("#home #menu").wait_for(state="visible")
            assert len(page.frames) == 1 and len(page.context.pages) == 1
        print("  Manifesti, kuvakkeet, suorat ja vanhat osoitteet, paluu alusta ja tauolta, selaushistoria OK", flush=True)
        if base != LIVE:
            page.route(urljoin(base, "lumisota/"), lambda route: route.fulfill(status=503, body="Virhe"))
            page.locator("#fight").tap()
            page.get_by_text("Peli ei latautunut", exact=False).wait_for()
            page.locator("#paluu").tap()
            page.wait_for_url(hub)
            page.locator("#home #menu").wait_for(state="visible")
            assert len(page.frames) == 1
    finally:
        page.close()


def persistent(engine, base, options):
    """Uusi väliaikainen profiili, kaksi erillistä selaimen käynnistystä."""
    hub = urljoin(base, "kuura/")
    with TemporaryDirectory(prefix="kuura-pwa-") as folder:
        for visit in (1, 2):
            context = engine.launch_persistent_context(
                folder, viewport={"width": 390, "height": 844}, device_scale_factor=2,
                is_mobile=True, has_touch=True, locale="fi-FI", **options)
            try:
                page = context.pages[0] if context.pages else context.new_page()
                page.set_default_timeout(int(os.getenv("KUURA_TIMEOUT", "30000")))
                errors = []
                page.on("pageerror", lambda exc: errors.append(str(exc)))
                page.on("popup", lambda popup: errors.append(popup.url))
                page.add_init_script("""Object.defineProperty(navigator,'standalone',{get:()=>true});""")
                if visit == 1:
                    page.add_init_script("""if (window === top) {
                        localStorage.setItem('kuura:rattikelkka:ennatys:1', '4321');
                        localStorage.setItem('kuura:rattikelkka:saadot:1','{"steer":3,"camera":4,"distance":2}');
                    }""")
                reply = page.goto(hub)
                print(f"Käynnistys {visit}, HTTP {reply.status}", flush=True)
                # WebKit voi palauttaa uudella käynnistyksellä välimuistin tarkistuksen 304:n.
                assert reply.ok or (visit == 2 and reply.status == 304)
                assert page.evaluate("navigator.standalone")
                assert "4321" in "".join(page.inner_text("#best").split())
                page.locator("#start").tap()
                assert "4321" in "".join(page.inner_text("#sledBest").split())
                page.locator("#sled").tap()
                page.locator("#pause").tap()
                assert page.locator(".tune input").evaluate_all("list => list.map(el=>el.value)") == [
                    "3", "4", "4" if visit == 1 else "5", "2"]
                if visit == 1:
                    page.locator("#follow").press("End")
                page.touchscreen.tap(6, 266)
                page.locator("#hud #games").tap()
                history = page.evaluate("history.length")
                for choice, path, start, back in ROUTES[1:]:
                    page.locator(choice).tap()
                    child = frame(page, base, path)
                    child.locator(start).tap()
                    page.set_viewport_size({"width": 844, "height": 390})
                    child.locator(back).tap()
                    page.wait_for_url(hub)
                    page.locator("#home #menu").wait_for(state="visible")
                    page.set_viewport_size({"width": 390, "height": 844})
                    assert page.evaluate("history.length") == history
                    assert len(page.frames) == 1 and len(context.pages) == 1 and not errors, errors
            finally:
                context.close()
        print("Kaksi käynnistystä samalla levyprofiililla • simuloitu standalone, vanhat tiedot, seuranta ja molemmat paluut OK", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="käytä julkaistua GitHub Pages -osoitetta")
    parser.add_argument("--webkit", action="store_true", help="käytä WebKitiä Chromiumin sijaan")
    parser.add_argument("--profiili", action="store_true", help="testaa vain pysyvä profiili ja simuloitu sovellustila")
    args = parser.parse_args()
    with site(args.live) as base, sync_playwright() as pw:
        options = {}
        if args.live and os.getenv("HTTPS_PROXY"):
            options["proxy"] = {"server": os.environ["HTTPS_PROXY"]}
        if args.profiili:
            if not args.webkit:
                options.update(executable_path=os.getenv("CHROMIUM_BIN"), args=["--enable-unsafe-swiftshader"])
            persistent(pw.webkit if args.webkit else pw.chromium, base, options)
            return
        browser = pw.webkit.launch(**options) if args.webkit else pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM_BIN"), args=["--enable-unsafe-swiftshader"], **options)
        try:
            print(base, browser.browser_type.name, browser.version, flush=True)
            navigation(browser, base)
            without_webgl(browser, base)
            for size in SIZES:
                run(browser, base, size)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
