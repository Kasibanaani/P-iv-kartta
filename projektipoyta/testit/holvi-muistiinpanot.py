"""Browser checks with a synthetic Holvi. Set --url to the real Pages entry point for release checks."""
import argparse
import base64
import hashlib
import json
import shutil
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

API = "https://api.github.com/repos/**"
PINS = "data/projektipoyta/_pinnit.json"
INDEX = "data/projektipoyta/_muistiinpanoindeksi.json"
WORKSPACE = "data/projektipoyta.json"
CANVAS = "data/projektipoyta/kanvaasit/synteettinen.canvas"
FIRST = "tieto/reitti/harjoitus.md"
SECOND = "tieto/toinen.md"
HIDDEN = "tieto/vanha-piilotettu.md"
UNVERIFIED = "tieto/tuore-piilotettu.md"
ARCHIVED = "arkisto/vanha.md"
BODY = "# Harjoituksen otsikko\n\nKokonainen ensimmäinen kappale.\n\n[[toinen]]\n\nLoppuun asti säilynyt kappale.\n"
SECOND_BODY = "# Toinen muistiinpano\n\nEnsimmäinen osa.\n\n---\n\nToinen osa.\n\n---\n\nLoppu.\n"
WORKSPACE_STATE = {
    "version": 1, "demo": False, "accent": "coral",
    "people": [{"id": "owner", "name": "Pääkäyttäjä", "handle": "paakayttaja", "permission": "admin"}],
    "projects": [{"id": "synteettinen", "name": "Kuvitteellinen projekti", "description": "",
                  "owner": "owner", "color": "coral", "start": "", "end": ""}],
    "notes": [{"id": "local-note", "title": "Projektin vanha muistiinpano", "body": "Projektin teksti",
               "day": "2026-12-08", "author": "owner", "targetType": "project", "targetId": "synteettinen"}],
    "sessions": [{"id": "local-slot", "title": "Kuvitteellinen slotti", "day": "2026-12-08", "start": 540,
                  "duration": 60, "notes": "Slotin vanha teksti", "assignees": ["owner"],
                  "creator": "owner", "projectId": "synteettinen", "locked": False}],
    "templates": [], "rules": [], "tasks": [],
}


def blob(text):
    data = text.encode()
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()


class Vault:
    def __init__(self, with_index=True):
        self.revision = 1
        self.reads = []
        self.writes = []
        self.conflict = False
        self.files = {
            FIRST: "---\notsikko: Harjoituksen otsikko\ntagit: [temaattinen]\n---\n" + BODY,
            SECOND: SECOND_BODY,
            HIDDEN: "---\nnakyy: ei\n---\nPiilotettu sisältö.\n",
            UNVERIFIED: '---\n  otsikko: Testi\n  nakyy: "ei" # muutos\n---\nTuore piilotettu teksti.\n',
            ARCHIVED: "# Arkiston teksti\n",
            WORKSPACE: json.dumps(WORKSPACE_STATE),
            CANVAS: json.dumps({"nodes": [{"id": "reference", "type": "file", "file": FIRST,
                                          "x": 0, "y": 0, "width": 200, "height": 100}], "edges": []}),
            PINS: json.dumps({"version": 1, "pins": []}),
        }
        if with_index:
            self.files[INDEX] = json.dumps({"version": 1, "notes": {
                FIRST: {"sha": blob(self.files[FIRST]), "title": "Harjoituksen otsikko", "hidden": False,
                        "description": "Kuvitteellisen kokeen kuvaus", "tags": ["temaattinen"]},
                SECOND: {"sha": blob(self.files[SECOND]), "title": "Toinen muistiinpano", "hidden": False},
                HIDDEN: {"sha": blob(self.files[HIDDEN]), "hidden": True},
                UNVERIFIED: {"sha": "0" * 40, "title": "Vanha julkinen nimi", "hidden": False},
                ARCHIVED: {"sha": blob(self.files[ARCHIVED]), "title": "Arkiston otsikko", "hidden": False},
            }})

    def agent_pin(self, project=""):
        data = self.pins()
        data["pins"].append({"path": SECOND, "projectId": project, "source": "ai", "reason": "Kuvitteellinen perustelu"})
        self.files[PINS] = json.dumps(data)
        self.revision += 1

    def pins(self):
        return json.loads(self.files[PINS])

    def route(self, route):
        path = unquote(urlsplit(route.request.url).path)
        path = path.removeprefix("/repos/Kasibanaani/vault123")
        method = route.request.method
        if method == "GET" and path == "/branches/main":
            return route.fulfill(json={"commit": {"sha": f"head-{self.revision}", "commit": {"tree": {"sha": f"tree-{self.revision}"}}}})
        if method == "GET" and path.startswith("/git/trees/"):
            self.reads.append("tree")
            return route.fulfill(json={"tree": [{"path": name, "type": "blob", "mode": "100644", "sha": blob(text)}
                                                 for name, text in self.files.items()]})
        if path.startswith("/contents/"):
            name = path.removeprefix("/contents/")
            text = self.files.get(name)
            if method == "GET":
                self.reads.append(name)
                if text is None:
                    return route.fulfill(status=404, json={})
                return route.fulfill(json={"content": base64.b64encode(text.encode()).decode(),
                                           "encoding": "base64", "sha": blob(text)})
            self.writes.append(name)
            assert method == "PUT" and name == PINS, (method, name)
            posted = route.request.post_data_json
            if self.conflict:
                self.conflict = False
                self.agent_pin("synteettinen")
                return route.fulfill(status=409, json={"message": "Conflict"})
            assert posted["sha"] == blob(text)
            self.files[name] = base64.b64decode(posted["content"]).decode()
            self.revision += 1
            return route.fulfill(json={"content": {"sha": blob(self.files[name])}})
        raise AssertionError((method, path))


def nav(page, name):
    page.get_by_label("Päävalikko").click()
    page.get_by_role("navigation", name="Työtila").get_by_role("button", name=name, exact=True).click()


def open_page(browser, url, width, vault):
    context = browser.new_context(viewport={"width": width, "height": 850}, has_touch=width < 500)
    context.route(API, vault.route)
    context.add_init_script("""localStorage.setItem('projektipoyta.holvi.avain', 'synthetic-browser-test');""")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    response = page.goto(url)
    assert response and response.status == 200
    if "tila=holvi" not in page.url:
        # The canonical entry point defaults to local on a fresh browser; select the real Holvi mode.
        page.get_by_label("Työtila: Paikallinen. Vaihda työtilaa").click()
        page.locator('[data-action="switch-mode"][data-id="holvi"]').click()
    page.wait_for_function("localStorage.getItem('projektipoyta.holvi.data.v1')?.includes('Kuvitteellinen projekti')")
    return context, page, errors


def exercise(browser, url, width):
    vault = Vault()
    original = vault.files.copy()
    context, page, errors = open_page(browser, url, width, vault)
    assert {INDEX, PINS, "tree"}.isdisjoint(vault.reads), vault.reads  # Calendar is lazy.
    nav(page, "Muistiinpanot")
    expect(page.get_by_role("heading", name="Pinnatut")).to_be_visible()
    expect(page.get_by_text("Ei näkyviä pinnejä.")).to_be_visible()
    expect(page.get_by_text("Projektin vanha muistiinpano")).to_be_visible()
    expect(page.get_by_text("Slotin vanha teksti")).to_be_visible()
    search = page.get_by_role("searchbox")
    results = page.locator("[data-vault-results]")
    for term in ("Harjoituksen otsikko", "#temaattinen", "temaattinen", "kokeen kuvaus", "reitti/harjoitus"):
        search.fill(term)
        expect(results.get_by_role("button", name="Pinnaa: Harjoituksen otsikko")).to_be_visible()
    search.fill("#temaattine")
    expect(results.get_by_text("Ei osumia tarkistetuissa hakutiedoissa.")).to_be_visible()
    search.fill("vanha")
    expect(results.get_by_text("vanha-piilotettu")).to_have_count(0)
    expect(results.get_by_text("Arkiston otsikko")).to_have_count(0)
    assert not any(path.endswith(".md") for path in vault.reads), vault.reads

    search.fill("#temaattinen")
    vault.conflict = True
    results.get_by_role("button", name="Pinnaa: Harjoituksen otsikko").click()
    pins = page.locator("[data-vault-pins]")
    expect(pins.get_by_role("button", name="Poista pinni: Harjoituksen otsikko")).to_be_visible()
    expect(pins.get_by_text("Kuvitteellinen perustelu")).to_be_visible()
    assert len(vault.pins()["pins"]) == 2
    assert not any(path.endswith(".md") for path in vault.reads)

    pins.get_by_role("button", name="Harjoituksen otsikko", exact=False).filter(has_text="Harjoituksen otsikko").click()
    note = page.locator("#vault-notes")
    expect(note.locator(".vault-note-body")).to_have_text(BODY)
    assert [path for path in vault.reads if path.endswith(".md")] == [FIRST]
    expect(note.get_by_role("button", name="Poista pinni: Harjoituksen otsikko")).to_be_visible()
    note.get_by_label("Pinnin kohde").select_option("synteettinen")
    note.get_by_role("button", name="Pinnaa: Harjoituksen otsikko").click()
    expect(note.get_by_role("button", name="Poista pinni: Harjoituksen otsikko")).to_be_visible()
    note.get_by_role("button", name="Sulje").click()

    nav(page, "Projektit")
    page.locator('[data-action="project"][data-id="synteettinen"]').first.click()
    project_pins = page.locator('#detail [data-vault-pins]')
    expect(project_pins.get_by_text("Harjoituksen otsikko")).to_be_visible()
    project_pins.get_by_role("button", name="Poista pinni: Harjoituksen otsikko").click()
    expect(project_pins.get_by_text("Harjoituksen otsikko")).to_have_count(0)
    assert any(pin["path"] == FIRST and pin["projectId"] == "" for pin in vault.pins()["pins"])
    page.reload()
    nav(page, "Muistiinpanot")
    expect(pins.get_by_role("button", name="Poista pinni: Harjoituksen otsikko")).to_be_visible()
    vault.agent_pin()
    page.evaluate('window.dispatchEvent(new Event("online"))')
    agent_open = pins.locator('[data-vault-catalogue="open"][data-project=""][data-path="' + SECOND + '"]')
    expect(agent_open).to_be_visible()
    agent_open.click()
    expect(note.locator(".vault-note-body")).to_have_text(SECOND_BODY)
    note.get_by_role("button", name="Sulje").click()
    pins.get_by_role("button", name="Poista pinni: Harjoituksen otsikko").click()
    expect(pins.get_by_text("Harjoituksen otsikko")).to_have_count(0)

    search.fill("tuore-piilotettu")
    expect(results.get_by_text(UNVERIFIED)).to_have_count(0)
    results.get_by_role("button", name="Hae myös tarkistamattomista nimistä ja poluista").click()
    results.get_by_role("button", name="tuore piilotettu", exact=False).click()
    expect(note.get_by_text("Muistiinpano on piilotettu", exact=False)).to_be_visible()
    expect(note.get_by_text("Tuore piilotettu teksti.", exact=True)).to_have_count(0)
    note.get_by_role("button", name="Sulje").click()
    assert vault.writes and set(vault.writes) == {PINS}
    assert all(vault.files[name] == data for name, data in original.items() if name != PINS)
    assert not errors, errors
    context.close()

    context, page, errors = open_page(browser, url, width, Vault(with_index=False))
    nav(page, "Muistiinpanot")
    page.get_by_role("searchbox").fill("reitti/harjoitus")
    expect(page.get_by_text("Hakemisto on vajaa.", exact=False)).to_be_visible()
    page.get_by_role("button", name="Hae myös tarkistamattomista nimistä ja poluista").click()
    page.get_by_role("button", name="harjoitus", exact=False).filter(has_text=FIRST).click()
    expect(page.locator(".vault-note-body")).to_have_text(BODY)
    assert not errors, errors
    context.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:3000/projektipoyta/")
    parser.add_argument("--browser", choices=["chromium", "webkit"], default="chromium")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        options = {"executable_path": shutil.which("chromium")} if args.browser == "chromium" else {}
        browser = getattr(playwright, args.browser).launch(**options)
        for width in (320, 390, 1280, 1440):
            exercise(browser, args.url, width)
            print(f"PASS {args.browser} {width} px", flush=True)


if __name__ == "__main__":
    main()
