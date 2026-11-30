const assert = require("node:assert/strict");
const {readFileSync, writeFileSync} = require("node:fs");
const {join} = require("node:path");
const {Script, createContext} = require("node:vm");

const html = readFileSync(join(__dirname, "../index.html"), "utf8");
const blocks = new Map([...html.matchAll(/<script(?: type="application\/json")? id="([^"]+)">\s*([\s\S]*?)<\/script>/g)].map(([, id, code]) => [id, code]));
const checkedScript = (id) => {
  assert.ok(blocks.has(id), id);
  return new Script(blocks.get(id), {filename: id});
};
const context = createContext({
  assert,
  TextEncoder,
  atob,
  Blob,
  Response,
  CompressionStream,
  document: {
    createElement: () => ({
      getContext: () => ({measureText: (text) => ({width: 6 * text.length})})
    }),
    getElementById: (id) => ({textContent: blocks.get(id)})
  }
});

checkedScript("paperipaja-core").runInContext(context);
checkedScript("paperipaja-pdf").runInContext(context);
checkedScript("paperipaja-app");

const checks = new Script(`
  (async () => {
    const project = starter();
    assert.equal(project.pages[0].items.length, 0);
    assert.equal(paperSize(project.pages[0]).join("×"), "210×297");

    const sheet = newPage("worksheet");
    sheet.items.find(item => item.role === "title").text = "Ääni ja yö";
    const cards = newPage("cards", {size: "A5", landscape: true});
    project.pages = [sheet, cards];
    const restored = normalizeProject(JSON.parse(JSON.stringify(project)));
    assert.equal(restored.pages[1].layoutSize.join("×"), "210×297");
    assert.equal(paperSize(restored.pages[1]).join("×"), "210×148");
    assert.equal(restored.pages[0].items.find(item => item.role === "title").text, "Ääni ja yö");
    assert.throws(() => normalizeProject({version: 2, pages: []}));

    const bitmapPdf = new PdfFile();
    const bitmap = await pdfBitmap(bitmapPdf, {
      width: 2,
      height: 1,
      getContext: () => ({
        getImageData: () => ({data: [0, 0, 255, 255, 255, 0, 0, 120]})
      })
    }, true);
    assert.equal(bitmap.width, 2);
    assert.match(bitmapPdf.objects[bitmap.resource - 1][0], /\\/SMask /);
    assert.match(bitmapPdf.objects[bitmap.resource - 1][0], /\\/FlateDecode/);

    const output = await renderPdf(restored.pages, "Paperipajan taittotesti");
    const pdf = new TextDecoder().decode(output);
    assert.match(pdf, /^%PDF-1\\.7/);
    assert.match(pdf, /\\/MediaBox \\[0 0 595\\.276 841\\.89\\]/);
    assert.match(pdf, /\\/MediaBox \\[0 0 595\\.276 419\\.528\\]/);
    assert.match(pdf, /\\/FontFile2 /);
    assert.match(pdf, /\\/ToUnicode /);
    assert.match(pdf, /\\/Count 2 /);
    const xref = Number(pdf.match(/startxref\\n(\\d+)/)[1]);
    assert.equal(new TextDecoder().decode(output.slice(xref, xref + 4)), "xref");
    return output;
  })()
`);
context.TextDecoder = TextDecoder;
checks.runInContext(context).then((bytes) => {
  writeFileSync(join(process.argv[2], "taitto.pdf"), bytes);
  console.log("Paperipajan JSON, arkkikoot ja PDF-rakenne kunnossa.");
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
