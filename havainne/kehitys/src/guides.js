import { clamp } from './model.js'

const same = (a, b) => Math.abs(a - b) < 0.005
const round = (n) => Math.round(n * 1000) / 1000
const axes = [
  ['x', 'w', 'w', 'e'],
  ['y', 'h', 'n', 's'],
]

// Each axis independently considers the viewport, parent and sibling layers.
// Only a moving edge may snap during a resize. The opposite one remains anchored.
function anchors(d, pos, size) {
  const lines = []
  const extent = d.viewport[size],
    origin = -d.origin[pos]
  for (let i = 0; i <= 4; i++)
    lines.push({
      at: origin + (extent * i) / 4,
      mark: ['', '¼', '½', '¾', ''][i],
    })
  if (d.item.parent || d.bounds[size] !== extent) {
    for (let i = 0; i <= 4; i++) lines.push({ at: (d.bounds[size] * i) / 4 })
  }
  for (const v of d.peers) {
    for (let j = 0; j <= 2; j++)
      lines.push({ at: v[pos] + (v[size] * j) / 2, peer: v.id })
  }
  return lines
}
function points(r, pos, size) {
  return [r[pos], r[pos] + r[size] / 2, r[pos] + r[size]]
}

function gaps(r, peers, pos, size) {
  const candidates = []
  const other = pos === 'x' ? 'y' : 'x',
    cross = pos === 'x' ? 'h' : 'w'
  const near = peers.filter(
    (v) => v[other] < r[other] + r[cross] && r[other] < v[other] + v[cross],
  )
  const left = near
    .filter((v) => v[pos] + v[size] <= r[pos])
    .sort((a, b) => b[pos] + b[size] - a[pos] - a[size])
  const right = near
    .filter((v) => v[pos] >= r[pos] + r[size])
    .sort((a, b) => a[pos] - b[pos])
  const a = left[0],
    b = right[0],
    prev = left[1],
    next = right[1]
  const end = (v) => v[pos] + v[size]
  function offer(start, distance, pairs) {
    if (distance > 0) candidates.push({ start, distance, pairs })
  }
  if (a && b) {
    const mid = (end(a) + b[pos] - r[size]) / 2
    offer(mid, mid - end(a), [
      [end(a), mid],
      [mid + r[size], b[pos]],
    ])
  }
  if (a && prev) {
    const dist = a[pos] - end(prev)
    offer(end(a) + dist, dist, [
      [end(prev), a[pos]],
      [end(a), end(a) + dist],
    ])
  }
  if (b && next) {
    const dist = next[pos] - end(b)
    offer(b[pos] - dist - r[size], dist, [
      [b[pos] - dist, b[pos]],
      [end(b), next[pos]],
    ])
  }
  return candidates
}
function setLength(rect, original, pos, size, negative, value) {
  rect[size] = clamp(value, 4, 9999)
  if (negative) rect[pos] = original[pos] + original[size] - rect[size]
}
export function adjust(d, dx, dy, threshold) {
  const { item, dir = '', peers } = d
  const rect = { x: item.x, y: item.y, w: item.w, h: item.h }
  const targets = {}
  for (const [pos, size, low, high] of axes) {
    const delta = pos === 'x' ? dx : dy
    targets[pos] = threshold ? anchors(d, pos, size) : []
    if (!dir) rect[pos] += delta
    else if (dir.includes(low) || dir.includes(high)) {
      const neg = dir.includes(low)
      setLength(rect, item, pos, size, neg, item[size] + (neg ? -delta : delta))
    }
  }
  const raw = { ...rect }
  for (const [pos, size, low, high] of axes) {
    const neg = dir.includes(low)
    if (!threshold || (dir && !neg && !dir.includes(high))) continue
    let best = threshold + 0.001,
      shift = 0
    function consider(delta) {
      if (Math.abs(delta) < best) {
        best = Math.abs(delta)
        shift = delta
      }
    }
    const edges = points(rect, pos, size)
    if (dir)
      for (const peer of peers)
        consider((peer[size] - rect[size]) * (neg ? -1 : 1))
    else
      for (const gap of gaps(rect, peers, pos, size))
        consider(gap.start - rect[pos])
    for (const target of targets[pos]) {
      for (const edge of dir ? [edges[neg ? 0 : 2]] : edges)
        consider(target.at - edge)
    }
    if (!dir) rect[pos] += shift
    else
      setLength(rect, item, pos, size, neg, rect[size] + (neg ? -shift : shift))
  }
  // A 1:1 lock works on both corner and edge grips, regardless of radius.
  if (threshold && dir && Math.abs(raw.w - raw.h) <= threshold * 1.35) {
    const side =
      dir.length === 1
        ? dir === 'e' || dir === 'w'
          ? item.h
          : item.w
        : rect.w !== raw.w
          ? rect.w
          : rect.h !== raw.h
            ? rect.h
            : Math.round((raw.w + raw.h) / 2)
    setLength(rect, item, 'x', 'w', dir.includes('w'), side)
    setLength(rect, item, 'y', 'h', dir.includes('n'), side)
  }
  for (const [pos, size] of axes) {
    rect[pos] = round(clamp(rect[pos], -rect[size] + 4, d.bounds[size] - 4))
    rect[size] = round(rect[size])
  }
  const lines = [],
    spaces = [],
    matches = []
  const circular =
    ['Ympyrä', 'Soikio'].includes(item.shape) ||
    ((!item.shape ||
      ['Kapseli', 'Pyöristetty', 'Suorakulmio'].includes(item.shape)) &&
      item.r >= rect.w / 2)
  const aspect =
    threshold && dir && rect.w === rect.h ? (circular ? 'Ympyrä' : 'Neliö') : ''
  if (threshold) {
    for (const [pos, size] of axes) {
      for (const t of targets[pos]) {
        if (!points(rect, pos, size).some((p) => same(p, t.at))) continue
        if (!lines.some((l) => l.pos === pos && same(l.at, t.at)))
          lines.push({ ...t, pos })
      }
      const gap = gaps(rect, peers, pos, size).find((v) =>
        same(v.start, rect[pos]),
      )
      if (gap) spaces.push({ ...gap, pos })
    }
    for (const peer of peers) {
      const w = same(rect.w, peer.w),
        h = same(rect.h, peer.h)
      if (w || h) matches.push({ peer, w, h })
    }
  }
  return {
    id: item.id,
    update: rect,
    origin: d.origin,
    lines,
    spaces,
    matches,
    aspect,
  }
}
