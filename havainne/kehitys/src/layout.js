// Adapt to browser chrome and rotation without rewriting a device-sized project.
// Positions are fractions of the free space, so aligned edges stay attached.
function projectAxis(pos, size, from, to, stretch) {
  if (Math.abs(from - to) < 0.01) return [pos, size]
  if (stretch) return [(pos * to) / from, (size * to) / from]
  if (size >= Math.min(from, to) - 1) return [pos + (to - from) / 2, size]
  return [(pos * (to - size)) / (from - size), size]
}
export function fitLayer(item, from, to) {
  const full =
    item.type === 'image' || item.type === 'bar' || item.type === 'box'
  const [x, w] = projectAxis(
    item.x,
    item.w,
    from.w,
    to.w,
    full && Math.abs(item.w - from.w) < 0.01,
  )
  const [y, h] = projectAxis(
    item.y,
    item.h,
    from.h,
    to.h,
    full && Math.abs(item.h - from.h) < 0.01,
  )
  return { x, y, w, h }
}
export function layerSpace(layer, source, rendered, base, viewport, scroll) {
  if (layer.parent) {
    const original = source.find((n) => n.id === layer.parent)
    return [original, rendered.find((n) => n.id === layer.parent)]
  }
  return [
    base,
    {
      w: !layer.fixed && scroll.x ? base.w : viewport.w,
      h: !layer.fixed && scroll.y ? base.h : viewport.h,
    },
  ]
}
export function displayLayers(source, base, viewport, scroll) {
  if (base.w === viewport.w && base.h === viewport.h) return source
  const items = new Map()
  const render = (layer) => {
    if (items.has(layer.id)) return items.get(layer.id)
    const parent = source.find((n) => n.id === layer.parent)
    const [a, b] = parent
      ? [parent, render(parent)]
      : layerSpace(layer, source, [], base, viewport, scroll)
    const item = { ...layer, ...fitLayer(layer, a, b) }
    items.set(item.id, item)
    return item
  }
  return source.map(render)
}
