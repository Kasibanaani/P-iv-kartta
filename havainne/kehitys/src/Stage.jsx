import React, { useLayoutEffect, useRef, useState } from 'react'
import {
  MousePointer2,
  Hand,
  Plus,
  Type,
  Shapes,
  Image,
  PanelBottom,
  MousePointerClick,
  Smartphone,
  ChevronDown,
  Wifi,
  Signal,
  Settings2,
  X,
  Check,
} from 'lucide-react'
import { useEditor, Btn } from './ui'
import { glyph } from './icons'
import { displayLayers, fitLayer, layerSpace } from './layout'
import { adjust } from './guides'
import Guides from './Guides'
import { devices, shapes, clamp, geometry } from './model'
function Status({ device }) {
  const style = device[4]
  return (
    <>
      <div className={'status ' + style}>
        <span>9:41</span>
        <div className="island" />
        <div>
          <Signal size={19} strokeWidth={3} />
          <Wifi size={17} strokeWidth={3} />
          <span className="battery" />
        </div>
      </div>
      {style && <div className="homeLine" />}
    </>
  )
}
const axes = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
function Handles({ down }) {
  return (
    <div className="handles">
      {axes.map((d) => (
        <span key={d} className={d} onPointerDown={(ev) => down(ev, d)} />
      ))}
    </div>
  )
}
function paint(e, active) {
  const color = active ? e.active || '#f1ffad' : e.color
  const fill = (hex, alpha) =>
    hex.slice(0, 7) +
    Math.round((alpha ?? 100) * 2.55)
      .toString(16)
      .padStart(2, '0')
  return {
    color,
    background: e.gradient
      ? 'linear-gradient(' +
        (e.angle || 0) +
        'deg,' +
        fill(e.fill, e.alpha) +
        ',' +
        fill(e.end || '#343847', e.alpha) +
        ')'
      : fill(e.fill, e.alpha),
    borderRadius: e.r,
    clipPath: shapes[e.shape] || undefined,
    boxShadow:
      [
        e.glow ? '0 0 ' + e.glow + 'px ' + (e.glowColor || e.fill) : '',
        e.shadow ? '0 ' + e.shadow / 3 + 'px ' + e.shadow + 'px #000b' : '',
        e.border
          ? 'inset 0 0 0 ' + e.border + 'px ' + (e.line || '#ffffff')
          : '',
      ]
        .filter(Boolean)
        .join(',') || undefined,
    backdropFilter: e.glass ? 'blur(' + e.glass + 'px)' : undefined,
    WebkitBackdropFilter: e.glass ? 'blur(' + e.glass + 'px)' : undefined,
    fontSize: e.size,
    fontWeight: e.weight,
    fontFamily: e.font || 'inherit',
    fontStyle: e.italic ? 'italic' : 'normal',
    letterSpacing: e.spacing || 0,
    textAlign: e.align,
    justifyContent:
      e.type === 'tab'
        ? 'center'
        : { left: 'flex-start', right: 'flex-end' }[e.align] || 'center',
    flexDirection:
      e.type === 'tab' ? 'column' : e.iconEnd ? 'row-reverse' : 'row',
  }
}
function Element({ n, env }) {
  const { sel, preview, g, toggles, list, act, tool, offset, gesture, begin } =
    env
  const item = n.id === gesture?.id ? { ...n, ...gesture.update } : n
  if (item.hidden) return null
  const Icon = glyph[item.icon]
  const active =
    (item.type === 'tab' && g.id === item.target) || toggles[item.id]
  const on = !preview && sel === item.id && tool === 'select'
  const down = (ev, dir) => begin(ev, item, dir)
  const shift =
    item.speed != null && !item.parent && !item.fixed ? 1 - item.speed : 0
  const style = {
    left: item.x + shift * offset.x,
    top: item.y + shift * offset.y,
    width: item.w,
    height: item.h,
    opacity: (item.opacity ?? 100) / 100,
    transform: item.rotation ? 'rotate(' + item.rotation + 'deg)' : undefined,
    borderRadius: item.r,
    overflow: item.clip ? 'hidden' : undefined,
  }
  const tap = preview && item.action && item.action !== 'none'
  return (
    <div
      data-item={item.name}
      className={
        'element ' +
        (tap ? 'tappable ' : '') +
        (on ? 'selected ' : '') +
        (item.locked ? 'locked ' : '')
      }
      style={style}
      onPointerDown={(ev) => down(ev)}
      onClick={(ev) => {
        if (tap) {
          ev.stopPropagation()
          act(item)
        }
      }}
      role={tap ? 'button' : undefined}
      tabIndex={tap ? 0 : undefined}
      onKeyDown={(ev) => {
        if (tap && ['Enter', ' '].includes(ev.key)) {
          ev.stopPropagation()
          act(item)
        }
      }}
    >
      <div className={'surface ' + item.type} style={paint(item, active)}>
        {item.src && (
          <img
            alt=""
            draggable="false"
            style={{ objectFit: item.fit || 'cover' }}
            src={item.src === 'polku' ? '/polku.webp' : item.src}
          />
        )}
        {!!item.shade && (
          <div className="shade" style={{ opacity: item.shade / 100 }} />
        )}
        {Icon && (
          <Icon
            color={item.iconColor || 'currentColor'}
            size={item.iconSize || 20}
            strokeWidth={item.icon === 'MountainSnow' ? 2.4 : 2}
            fill={active && item.action === 'toggle' ? 'currentColor' : 'none'}
          />
        )}
        {item.text && <span>{item.text}</span>}
      </div>
      {list
        .filter((v) => v.parent === item.id)
        .map((v) => (
          <Element key={v.id} n={v} env={env} />
        ))}
      {on && !item.locked && <Handles down={down} />}
    </div>
  )
}
function Screen({ scale, viewport }) {
  const ctx = useEditor(),
    {
      p,
      g,
      preview,
      scroll,
      tool,
      list: source,
      pick,
      W,
      H,
      cw,
      ch,
      patch,
      snap,
      motion,
    } = ctx
  const base = { w: W, h: H }
  const sx = cw > W,
    sy = ch > H
  const scrolling = { x: sx, y: sy }
  const list = displayLayers(source, base, viewport, scrolling)
  const [offset, setOffset] = useState({ x: 0, y: 0 }),
    [gesture, setGesture] = useState(null),
    drag = useRef()
  useLayoutEffect(() => {
    scroll.current?.scrollTo(0, 0)
    setOffset({ x: 0, y: 0 })
  }, [g.id, preview])
  const pan = tool === 'pan' && !preview
  function begin(ev, item, dir) {
    if (preview || ev.button !== 0) return
    if (pan || item?.locked || drag.current) {
      return
    }
    ev.stopPropagation()
    if (!item) {
      pick(null)
      return
    }
    ev.currentTarget.setPointerCapture(ev.pointerId)
    const parent = list.find((n) => n.id === item.parent)
    const location = geometry(list, item)
    const shift = (n) => {
      const speed = n.fixed ? 0 : (n.speed ?? 1)
      return { x: -offset.x * speed, y: -offset.y * speed }
    }
    const rootShift = shift(location.root)
    const origin = {
      x: location.x - item.x + rootShift.x,
      y: location.y - item.y + rootShift.y,
    }
    const bounds = parent || {
      w: item.fixed || !sx ? viewport.w : cw,
      h: item.fixed || !sy ? viewport.h : ch,
    }
    const peers = list
      .filter((v) => v.parent === item.parent && v.id !== item.id && !v.hidden)
      .map((v) => {
        if (parent) return v
        const adj = shift(v)
        return { ...v, x: v.x + adj.x - origin.x, y: v.y + adj.y - origin.y }
      })
      .filter(
        (v) =>
          v.x + origin.x < viewport.w &&
          v.x + v.w + origin.x > 0 &&
          v.y + origin.y < viewport.h &&
          v.y + v.h + origin.y > 0,
      )
    drag.current = {
      id: ev.pointerId,
      item,
      dir,
      x: ev.clientX,
      y: ev.clientY,
      bounds,
      viewport,
      origin,
      peers,
      space: layerSpace(item, source, list, base, viewport, scrolling),
    }
    if (dir || ctx.sel !== item.id) pick(item)
  }
  function move(ev) {
    const d = drag.current
    if (!d || d.id !== ev.pointerId) return
    const dx = Math.round((ev.clientX - d.x) / scale),
      dy = Math.round((ev.clientY - d.y) / scale)
    if (d.pan) {
      scroll.current.scrollTo(d.left - dx, d.top - dy)
      return
    }
    if (!d.update && Math.abs(dx) + Math.abs(dy) < 4) return
    const distance = ev.pointerType === 'touch' ? 7 : 5
    const threshold = snap && !ev.altKey ? Math.min(14, distance / scale) : 0
    const next = adjust(d, dx, dy, threshold)
    d.update = next.update
    setGesture(next)
  }
  function end(ev) {
    const d = drag.current
    if (!d || d.id !== ev.pointerId) return
    if (d.update) {
      const [original, display] = d.space
      const coords = fitLayer(d.update, display, original)
      for (const key of Object.keys(coords))
        coords[key] = Math.round(coords[key] * 1000) / 1000
      patch(coords, d.item, false)
    } else if (
      !d.pan &&
      !d.dir &&
      d.item.type === 'text' &&
      d.item.text != null &&
      (!d.item.action || d.item.action === 'none')
    ) {
      pick(d.item)
      ctx.show('inline')
    } else if (!d.pan && !d.dir)
      pick(
        d.item,
        d.item.type === 'tab' ||
          d.item.type === 'button' ||
          (d.item.action && d.item.action !== 'none'),
      )
    drag.current = null
    setGesture(null)
  }
  const env = { ...ctx, list, offset, gesture, begin }
  const render = (fixed) =>
    list
      .filter((n) => !n.parent && !!n.fixed === fixed)
      .map((n) => <Element n={n} key={n.id} env={env} />)
  return (
    <div
      className={'screen ' + (pan ? 'pan' : '')}
      style={{
        background: g.bg,
        borderRadius: ctx.mobile ? undefined : devices[p.device][3],
        '--scale': scale,
      }}
      onPointerDown={(ev) => {
        if (!pan) return begin(ev)
        if (ev.pointerType === 'touch') return
        ev.currentTarget.setPointerCapture(ev.pointerId)
        drag.current = {
          pan: true,
          id: ev.pointerId,
          x: ev.clientX,
          y: ev.clientY,
          top: scroll.current.scrollTop,
          left: scroll.current.scrollLeft,
        }
      }}
      onPointerMove={move}
      onPointerUp={end}
      onLostPointerCapture={(ev) => {
        if (drag.current?.id === ev.pointerId) {
          drag.current = null
          setGesture(null)
        }
      }}
      onPointerCancel={() => {
        setGesture(null)
        drag.current = null
      }}
    >
      <div
        ref={scroll}
        className="scroll"
        style={{
          overflowX: sx ? 'auto' : 'hidden',
          overflowY: sy ? 'auto' : 'hidden',
          touchAction:
            sx && sy ? 'pan-x pan-y' : sy ? 'pan-y' : sx ? 'pan-x' : 'none',
        }}
        onScroll={(ev) =>
          setOffset({
            x: sx ? ev.target.scrollLeft : 0,
            y: sy ? ev.target.scrollTop : 0,
          })
        }
      >
        <div
          className={'sheet ' + motion}
          key={g.id}
          style={{
            width: sx ? cw : viewport.w,
            height: sy ? ch : viewport.h,
            background: g.bg,
          }}
        >
          {render(false)}
        </div>
      </div>
      {render(true)}
      {gesture && (
        <Guides gesture={gesture} viewport={viewport} scale={scale} />
      )}
      {!ctx.mobile && p.status !== false && (
        <Status device={devices[p.device]} />
      )}
    </div>
  )
}
function QuickText() {
  const { e, patch, show, openTab, scale } = useEditor()
  const input = useRef(),
    box = useRef()
  const [value, setValue] = useState(e.text)
  useLayoutEffect(() => {
    const target = document.querySelector('.element.selected')
    const vv = window.visualViewport
    function place() {
      if (!target) return
      const rect = target.getBoundingClientRect(),
        width = Math.min(window.innerWidth - 24, Math.max(235, rect.width + 14))
      const top = vv?.offsetTop || 0
      Object.assign(box.current.style, {
        width: width + 'px',
        left:
          clamp(
            rect.left + (rect.width - width) / 2,
            12,
            innerWidth - width - 12,
          ) + 'px',
        top:
          clamp(
            rect.top - 4,
            top + 8,
            top + (vv?.height || innerHeight) - box.current.offsetHeight - 12,
          ) + 'px',
      })
    }
    place()
    input.current.focus({ preventScroll: true })
    input.current.select()
    vv?.addEventListener('resize', place)
    vv?.addEventListener('scroll', place)
    return () => {
      vv?.removeEventListener('resize', place)
      vv?.removeEventListener('scroll', place)
    }
  }, [])
  function apply(style = false) {
    patch({ text: value, name: e.name === e.text ? value : e.name })
    show('')
    if (style) openTab('design')
  }
  return (
    <div
      className="quickOverlay"
      onPointerDown={(ev) => {
        if (ev.target === ev.currentTarget) apply()
      }}
    >
      <div
        ref={box}
        className="quickText"
        role="dialog"
        aria-label="Muokkaa tekstiä"
      >
        <textarea
          ref={input}
          aria-label="Pikamuokkaus"
          style={{
            height: clamp(e.h * scale + 12, 56, 145),
            fontSize: clamp(e.size * scale, 16, 30),
            fontWeight: e.weight,
            textAlign: e.align,
          }}
          value={value}
          onChange={(ev) => setValue(ev.target.value)}
          onKeyDown={(ev) => {
            if (ev.key === 'Enter' && !ev.shiftKey) {
              ev.preventDefault()
              apply()
            }
          }}
        />
        <div className="cluster">
          <Btn i={X} label="Peruuta" onClick={() => show('')} />
          <Btn i={Settings2} label="Muokkaa tyyliä" onClick={() => apply(true)}>
            Tyyli
          </Btn>
          <Btn i={Check} label="Hyväksy" onClick={() => apply()}>
            Valmis
          </Btn>
        </div>
      </div>
    </div>
  )
}

function Dock() {
  const { tool, setTool, add, insert } = useEditor()
  return (
    <div className="dock cluster">
      <Btn
        label="Valitse ja siirrä (V)"
        i={MousePointer2}
        className={tool === 'select' ? 'primary' : ''}
        onClick={() => setTool('select')}
      />
      <Btn
        label="Vieritä (H)"
        i={Hand}
        className={tool === 'pan' ? 'primary' : ''}
        onClick={() => setTool('pan')}
      />
      <i />
      <Btn label="Lisää teksti (T)" i={Type} onClick={() => insert('text')} />
      <Btn label="Muodot" i={Shapes} onClick={() => add(null, 'shapes')} />

      <Btn
        label="Lisää painike (B)"
        i={MousePointerClick}
        onClick={() => insert('button')}
      />
      <Btn label="Lisää kuva" i={Image} onClick={() => add(null, 'image')} />
      <Btn
        label="Lisää alapalkki"
        i={PanelBottom}
        onClick={() => insert('bar')}
      />
      <i />
      <Btn i={Plus} label="Lisää elementti (A)" onClick={() => add()}>
        Lisää
      </Btn>
    </div>
  )
}
export default function Stage() {
  const ctx = useEditor(),
    { p, W, H, mobile, preview, zoom, setScale, show, e } = ctx
  const ref = useRef(),
    [rect, set] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([entry]) => set(entry.contentRect))
    obs.observe(ref.current)
    return () => obs.disconnect()
  }, [])
  const rim = mobile ? 0 : 11
  const fit = Math.min(
    (rect.width - (mobile ? 0 : 40)) / (W + rim * 2),
    rect.height / (H + rim * 2),
  )
  const full = mobile && rect.width > 0 && rect.height > 0
  const scale = full
    ? Math.min(rect.width / W, (1.3 * rect.height) / H)
    : Math.max(0.1, preview ? fit : zoom || fit)
  const viewport = full
    ? { w: rect.width / scale, h: rect.height / scale }
    : { w: W, h: H }
  if (Math.abs(viewport.w - W) < 0.001) viewport.w = W
  if (Math.abs(viewport.h - H) < 0.001) viewport.h = H
  useLayoutEffect(() => {
    setScale(scale)
  }, [scale])
  const inspect =
    mobile && e && ['inspect', 'palette', 'styles', 'icons'].includes(ctx.panel)
  // Keep the selected object above the mobile sheet without changing the project's coordinates.
  useLayoutEffect(() => {
    const area = ref.current,
      space = area.firstElementChild
    if (!inspect) {
      space.style.translate = ''
      return
    }
    const selected = area.querySelector('.selected'),
      dialog = document.querySelector('.dialog')
    if (!selected || !dialog) return
    const center = () => {
      space.style.translate = ''
      const a = area.getBoundingClientRect(),
        b = selected.getBoundingClientRect(),
        limit = window.innerHeight - dialog.offsetHeight
      const shift = clamp(
        b.y + b.height / 2 - (a.y + limit) / 2,
        0,
        Math.max(0, space.offsetHeight - (limit - a.y) + 20),
      )
      space.style.translate = '0 ' + -shift + 'px'
    }
    center()
    const observer = new ResizeObserver(center)
    observer.observe(dialog)
    observer.observe(area)
    return () => observer.disconnect()
  }, [inspect, e?.id, ctx.panel, ctx.tab, scale])
  const device = devices[p.device]
  return (
    <div className="workspace">
      {!preview && !mobile && (
        <div className="deviceRow">
          <button onClick={() => show('device')}>
            <Smartphone size={16} />
            {device[0]}
            <ChevronDown size={14} />
          </button>
        </div>
      )}
      <div className="frameArea" ref={ref}>
        <div
          className="frameSpace"
          style={{
            width: (viewport.w + 2 * rim) * scale,
            height: (viewport.h + 2 * rim) * scale,
          }}
        >
          <div
            className="frame"
            style={{
              width: viewport.w + 2 * rim,
              height: viewport.h + 2 * rim,
              transform: 'scale(' + scale + ')',
              padding: rim,
              borderRadius: mobile ? 0 : device[3] + rim,
            }}
          >
            <Screen scale={scale} viewport={viewport} />
          </div>
        </div>
      </div>
      {!preview && !mobile && <Dock />}
      {ctx.panel === 'inline' && e && <QuickText />}
    </div>
  )
}
