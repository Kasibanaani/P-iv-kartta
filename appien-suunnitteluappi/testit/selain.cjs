const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const app = "appien-suunnitteluappi";
const storageKey = app + "-project-v1";
const options = { timeout: 4000 };
const editor = page => page.locator("#editor");
const preview = page => page.locator("#play");
const click = (scope, name) => scope.getByRole("button", { name, exact: typeof name === "string" }).click();
const heading = (page, id, name) => page.locator(id).filter({ hasText: name }).waitFor(options);
const stored = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);

async function useDemo(page) {
  await click(page, "Kokeile");
  await heading(page, "#play-title", "Rupeama");
  const toggle = preview(page).getByRole("switch", { name: "Rauhallinen työhetki" });
  await toggle.click();
  assert(await toggle.isChecked());
  await click(preview(page), "Avaa mittari");
  await heading(page, "#play-title", "Mittari");
}
async function chooseScore(page, score) {
  const scale = preview(page).getByRole("slider", { name: "Rupeaman arvio" });
  await scale.press("Home");
  for (let count = 0; count < score; count++) await scale.press("ArrowRight");
  assert.equal(await scale.inputValue(), String(score));
}
async function branches(page) {
  await useDemo(page);
  const detail = preview(page).getByRole("textbox", { name: "Tarkenne" });
  assert.equal(await detail.count(), 0);
  await chooseScore(page, 3);
  await detail.fill("Tauko auttoi.");
  await click(preview(page), "Valmis");
  await heading(page, "#play-title", "Yhteenveto");
  assert.equal(await page.locator("#play .result-detail").textContent(), "Tarkenne: Tauko auttoi.");
  assert.equal(await page.locator("#play output").textContent(), "75 %");
  assert.equal(await page.locator("#play .result-count").textContent(), "Simuloituja kirjauksia: 1");
  await click(preview(page), "Takaisin mittariin");
  await click(preview(page), "Valmis");
  assert.equal(await page.locator("#play .result-count").textContent(), "Simuloituja kirjauksia: 1");

  await click(preview(page), "Aloita alusta");
  await click(preview(page), "Avaa mittari");
  await chooseScore(page, 4);
  await detail.fill("Tämä piiloutuu.");
  const scale = preview(page).getByRole("slider");
  await scale.press("ArrowLeft");
  assert.equal(await detail.inputValue(), "Tämä piiloutuu.");
  await scale.press("ArrowLeft");
  assert.equal(await detail.count(), 0);
  await scale.press("ArrowRight");
  assert.equal(await detail.inputValue(), "");
  await scale.press("ArrowLeft");
  await click(preview(page), "Valmis");
  assert.equal(await page.locator("#play .result-detail").count(), 0);
  assert.equal(await page.locator("#play output").textContent(), "50 %");
  assert.equal(await page.locator("#play .result-count").textContent(), "Simuloituja kirjauksia: 1");
}

async function projectEditing(page) {
  await click(page, "Luonnostele");
  const original = await stored(page);
  await click(editor(page), /Mittari iPhone/);
  await page.getByLabel("Ruudun selite").fill("Säilyy uudelleenavauksessa.");
  await page.getByLabel("Ruudun selite").press("Tab");
  await page.getByLabel("Laitekehys").selectOption("ipad-wide");
  assert.match(await page.locator("#screen-meta").textContent(), /1180 × 820/);
  await page.getByLabel("Laitekehys").selectOption("desktop");
  assert.match(await page.locator("#screen-meta").textContent(), /1440 × 900/);
  await page.getByLabel("Laitekehys").selectOption("ipad");
  assert.match(await page.locator("#screen-meta").textContent(), /820 × 1180/);
  await page.getByLabel("Laitekehys").selectOption("iphone");
  await click(editor(page), "Kalibroi 50 mm");
  await page.locator("#calibration-px").fill("240");
  await click(page, "Tallenna tälle selaimelle");
  assert.match(await page.locator("#zoom-status").textContent(), /66,6 mm/);
  await page.getByLabel("Mittakaava").selectOption("fit");

  await click(editor(page), "Kynä");
  const board = await page.locator("#hold .device").boundingBox();
  await page.mouse.move(board.x + 30, board.y + 55);
  await page.mouse.down();
  await page.mouse.move(board.x + 105, board.y + 75, { steps: 6 });
  await page.mouse.up();
  const pen = (await stored(page)).screens[1].strokes;
  assert(pen.length === 1 && pen[0].length >= 5);
  await page.getByLabel("Näytä kynätaso").uncheck();
  assert(await page.locator("#hold .ink").isHidden());
  await page.getByLabel("Näytä kynätaso").check();

  await click(editor(page), "Teksti");
  const id = (await stored(page)).screens[1].items.at(-1).id;
  const created = page.locator('.edit-object[data-item="' + id + '"]');
  const before = (await stored(page)).screens[1].items.at(-1);
  const rect = await created.boundingBox();
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width / 2 + 16, rect.y + rect.height / 2 + 18, { steps: 4 });
  await page.mouse.up();
  const after = (await stored(page)).screens[1].items.at(-1);
  assert(after.x > before.x && after.y > before.y);
  await created.press("ArrowRight");
  assert.equal((await stored(page)).screens[1].items.at(-1).x, after.x + 1);
  await click(page, "Kumoa");
  assert.equal((await stored(page)).screens[1].items.at(-1).x, after.x);
  await click(page, "Tee uudelleen");

  await page.getByLabel("Toteutushuomio").fill("Selite osalle");
  await page.getByLabel("Toteutushuomio").press("Tab");
  const beforeReload = await stored(page);
  await page.reload();
  await heading(page, "#screen-title", "Mittari");
  assert.deepEqual(await stored(page), beforeReload);
  assert.equal((await stored(page)).id, original.id);
  assert.equal((await stored(page)).screens[1].note, "Säilyy uudelleenavauksessa.");
  assert.equal((await stored(page)).screens[1].items.at(-1).note, "Selite osalle");

  await click(page, "Projekti");
  const [backup] = await Promise.all([page.waitForEvent("download"), click(page, "Vie projektitiedosto")]);
  await click(page, "Uusi tyhjä projekti");
  await heading(page, "#screen-title", "Aloitus");
  await click(page, "Projekti");
  await page.locator("#file-input").setInputFiles({
    name: backup.suggestedFilename(), mimeType: "application/json", buffer: await fs.readFile(await backup.path())
  });
  await heading(page, "#screen-title", "Rupeama");
  const imported = await stored(page);
  assert.deepEqual(imported.screens, beforeReload.screens);
  assert.equal(imported.id, beforeReload.id);
}

async function exporting(page, context) {
  await context.setOffline(true);
  await click(page, "Jaa tekoälylle");
  await page.getByLabel("Yhteenveto", { exact: true }).uncheck();
  await click(page, "Muodosta vienti");
  await page.locator("#export-package").waitFor(options);
  const code = await page.locator("#export-id").textContent();
  assert.match(code, /^AP-[A-Z2-9]{8}$/);
  assert((await page.locator("#export-text").inputValue()).includes(code));
  for (const [button, extension] of [["Lataa PNG", "png"], ["Lataa Markdown", "md"], ["Lataa JSON", "json"]]) {
    const [download] = await Promise.all([page.waitForEvent("download"), click(page, button)]);
    const bytes = await fs.readFile(await download.path());
    assert.equal(download.suggestedFilename(), code + "." + extension);
    if (extension === "png") {
      assert.equal(bytes.subarray(1, 4).toString(), "PNG");
      assert(bytes.length > 5000);
      const stamp = await page.evaluate(() => {
        const image = document.querySelector("#export-preview");
        return { label: image.alt, width: image.naturalWidth, audit: window.canvasWrites };
      });
      assert(stamp.width > 0 && stamp.label.includes(code));
      assert(stamp.audit.some(entry => entry.text === code && entry.y > 650), "PNG: vientitunnus piirrettiin alatunnisteeseen");
      if (process.env.APPIPAJA_TEST_PNG) await fs.writeFile(process.env.APPIPAJA_TEST_PNG, bytes);
    } else if (extension === "json") {
      const data = JSON.parse(bytes);
      assert.equal(data.exportId, code);
      assert.equal(data.image.filename, code + ".png");
      assert.deepEqual(data.image.includedScreens, ["rupeama", "mittari"]);
      assert.equal(data.project.screens[1].inkStrokeCount, 1);
      assert(!data.project.screens[1].strokes && !bytes.includes("data:image"));
      assert(!bytes.includes("Tauko auttoi.") && !bytes.includes("Tämä piiloutuu."));
    } else assert(bytes.includes(code) && bytes.includes("75 %"));
  }
  await click(page, "Muodosta vienti");
  await page.waitForFunction(old => document.querySelector("#export-id").textContent !== old, code);
  assert((await page.locator("#export-text").inputValue()).includes(await page.locator("#export-id").textContent()));
  await context.setOffline(false);
}
async function customFlow(page) {
  await click(page, "Luonnostele");
  await click(page, "Projekti");
  await page.locator("#editor-palette").selectOption("forest");
  await page.locator("#project-palette").selectOption("rose");
  await page.locator("#project-theme").selectOption("dark");
  await click(page, "Uusi tyhjä projekti");
  await click(editor(page), "Lisää ruutu");
  await page.getByLabel("Ruudun nimi").fill("Oma kohde");
  await page.getByLabel("Ruudun nimi").press("Tab");
  const destination = (await stored(page)).screens[1].id;
  await click(editor(page), /Aloitus iPhone/);
  await click(editor(page), "Painike");
  await page.getByLabel("Painikkeen toiminto").selectOption("go");
  await page.getByLabel("Kohderuutu").selectOption(destination);
  await click(page, "Projekti");
  assert.equal(await page.locator("#editor-palette").inputValue(), "forest");
  await page.locator("#project-palette").selectOption("rose");
  await page.locator("#project-theme").selectOption("dark");
  await click(page, "Sulje");
  await click(page, "Kokeile");
  assert.equal(await page.locator("#play-hold .device").getAttribute("data-palette"), "dark");
  assert.equal(await page.locator("#play-hold .device").evaluate(element => element.style.getPropertyValue("--bg")), "#241B19");
  await click(preview(page), "Painike");
  await heading(page, "#play-title", "Oma kohde");
}
async function layout(browser, url, width, height, touch) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  try {
    const page = await context.newPage();
    await page.goto(url);
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(await overflow(), false, "editorin vaakavieritys " + width);
    await useDemo(page);
    await chooseScore(page, 3);
    await click(preview(page), "Valmis");
    assert.equal(await page.locator("#play output").textContent(), "75 %");
    assert.equal(await overflow(), false, "prototyypin vaakavieritys " + width);
    if (width === 820) {
      await click(page, "Luonnostele");
      await click(editor(page), "Kynä");
      const session = await context.newCDPSession(page);
      const rect = await page.locator("#hold .device").boundingBox();
      const x = Math.round(rect.x + rect.width / 2), y = Math.round(rect.y + rect.height / 2);
      const zoomBefore = await page.locator("#zoom-status").textContent();
      const touch = (type, delta = 0) => session.send("Input.dispatchTouchEvent", {
        type, touchPoints: type === "touchEnd" ? [] : [{ x: x - 20 - delta, y, id: 1 }, { x: x + 20 + delta, y, id: 2 }]
      });
      await touch("touchStart");
      await touch("touchMove", 28);
      await touch("touchEnd");
      assert.notEqual(await page.locator("#zoom-status").textContent(), zoomBefore);
      assert.equal((await stored(page)).screens[0].strokes.length, 0);
    }
  } finally { await context.close(); }
}

async function main() {
  const html = await fs.readFile(path.join(__dirname, "..", "index.html"));
  const server = http.createServer((request, response) => {
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.end(html);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const errors = [];
    await context.addInitScript(() => {
      window.canvasWrites = [];
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...rest) {
        window.canvasWrites.push({ text, x, y });
        return fillText.call(this, text, x, y, ...rest);
      };
    });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(String(error)));
    page.on("dialog", box => box.accept());
    await page.goto(url);
    await branches(page);
    console.log("Demon molemmat haarat, tarkenteen tyhjennys ja kertakirjaus toimivat.");
    await projectEditing(page);
    console.log("Kehykset, kalibrointi, kynätaso, asettelu, kumoaminen ja uudelleenavaus toimivat.");
    await exporting(page, context);
    console.log("Offline-vienti: PNG:n alatunniste, Markdown ja JSON käyttävät samaa vientitunnusta.");
    await customFlow(page);
    console.log("Oma ruutusiirtymä ja editorin sekä prototyypin erilliset värit toimivat.");
    assert.deepEqual(errors, []);
    for (const [width, height, touch] of [[1280, 800, false], [820, 1180, true], [390, 844, true], [320, 650, true]]) {
      await layout(browser, url, width, height, touch);
    }
    console.log("Käyttö ja asettelu 1440, 1280, 820, 390 ja 320 px; simuloitu kaksisormizoom 820 px.");
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
