import { devices, shapes } from './model'
function database() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('appi-editor', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('editor')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
export async function read() {
  const db = await database()
  return new Promise((resolve, reject) => {
    const req = db.transaction('editor').objectStore('editor').get('library')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    db.close()
  })
}
export async function save(data) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('editor', 'readwrite')
    tx.objectStore('editor').put(data, 'library')
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error)
    db.close()
  })
}
export function dataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
// Keep media after the small, human-readable layout and reuse each image once.
export async function serialize(p) {
  const assets = {},
    keys = new Map()
  const strip = (n) => {
    if (!n.src) return n
    if (!keys.has(n.src)) keys.set(n.src, 'image-' + (keys.size + 1))
    return { ...n, src: keys.get(n.src) }
  }
  const pages = p.pages.map((g) => ({ ...g, items: g.items.map(strip) }))
  const shared = p.shared.map(strip)
  for (const [src, key] of keys) {
    if (src === 'polku') {
      const response = await fetch('/polku.webp')
      if (!response.ok) throw Error()
      assets[key] = await dataUrl(await response.blob())
    } else assets[key] = src
  }
  const [model, width, height, radius, cutout] = devices[p.device]
  const viewport = {
    model,
    width,
    height,
    radius,
    cutout,
    unit: 'CSS px',
    font: 'Inter',
    icons: 'Lucide',
  }
  const notes =
    'x and y are relative to parent or page. w and h are dimensions, r is corner radius. alpha and opacity are percentages. Shared layers appear on all pages. Page actions reference target page ids. Images reference assets by key.'
  return JSON.stringify(
    {
      format: 'Appi-appi/1',
      viewport,
      notes,
      project: { ...p, pages, shared },
      shapePaths: shapes,
      assets,
    },
    null,
    2,
  )
}
export function deserialize(raw) {
  const data = JSON.parse(raw)
  if (data.format !== 'Appi-appi/1') return data
  const project = data.project
  for (const n of [
    ...project.shared,
    ...project.pages.flatMap((g) => g.items),
  ]) {
    if (n.src) {
      if (!Object.hasOwn(data.assets, n.src)) throw Error()
      n.src = data.assets[n.src]
    }
  }
  return project
}
export async function download(p) {
  const json = await serialize(p)
  const a = document.createElement('a')
  a.download = p.name + '.json'
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
