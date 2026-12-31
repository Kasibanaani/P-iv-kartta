import assert from 'node:assert/strict'
import { adjust } from './src/guides.js'
import { fitLayer } from './src/layout.js'
const viewport = { w: 400, h: 800 }
const button = { x: 22, y: 130, w: 104, h: 50 }
const resize = (
  item,
  dir,
  dx,
  dy,
  peers = [],
  origin = { x: 0, y: 0 },
  threshold = 7,
) =>
  adjust(
    { item, dir, peers, origin, viewport, bounds: viewport },
    dx,
    dy,
    threshold,
  )
for (const part of [0.25, 0.5, 0.75]) {
  const q = resize(button, '', part * 400 - 72, part * 800 - 158)
  assert.equal(q.update.x + 52, 400 * part)
  assert.equal(q.update.y + 25, 800 * part)
  assert.equal(q.lines.filter((l) => l.mark).length, 2)
}
const other = { ...button, id: 'a', x: 236, y: 388 }
const aligned = resize(button, '', 5, 261, [other])
assert.equal(aligned.update.y, other.y)
assert.equal(aligned.lines.filter((l) => l.pos === 'y').length, 3)
assert(aligned.matches[0].w && aligned.matches[0].h)
const sized = resize({ ...button, w: 83, h: 42 }, 'se', 18, 10, [other])
assert.deepEqual([sized.update.w, sized.update.h], [104, 50])
const column = resize(button, '', 216, 37, [other])
assert.equal(column.update.x, other.x)
const nested = resize({ ...button, parent: 'group' }, '', 11, 3, [], {
  x: 16,
  y: 42,
})
assert.equal(nested.update.y + 42 + 25, 200)
for (const [shape, r, aspect] of [
  ['Suorakulmio', 0, 'Neliö'],
  ['Pyöristetty', 22, 'Neliö'],
  ['Soikio', 0, 'Ympyrä'],
  ['Ympyrä', 0, 'Ympyrä'],
]) {
  const square = resize({ ...button, shape, r }, 's', 0, 50)
  assert.equal(square.update.h, 104)
  assert.equal(square.aspect, aspect)
  const corner = resize({ ...button, shape, r }, 'nw', -4, -59)
  assert.equal(corner.update.w, corner.update.h)
  assert.equal(corner.update.x + corner.update.w, 126)
  assert.equal(corner.update.y + corner.update.h, 180)
}
const free = resize(button, 's', 0, 50, [other], { x: 0, y: 0 }, 0)
assert.equal(free.update.h, 100)
assert.equal(free.lines.length + free.matches.length, 0)
assert(!free.aspect)
const gap = resize({ x: 121, y: 300, w: 50, h: 30 }, '', 4, 0, [
  { x: 50, y: 300, w: 50, h: 30 },
  { x: 210, y: 300, w: 50, h: 30 },
])
assert.equal(gap.spaces[0].distance, 30)
const small = { w: 400, h: 686 }
const square = { x: 100, y: 300, w: 92, h: 92 }
const view = fitLayer(square, viewport, small)
assert.equal(view.w, view.h)
assert.deepEqual(fitLayer(view, small, viewport), square)
assert.equal(fitLayer({ ...button, y: 750 }, viewport, small).y, 636)
console.log('OK · kohdistus, mitat, tasavälit, kuvasuhde ja sovitus')
