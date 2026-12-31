import React, { useState, useRef, useLayoutEffect } from 'react'
import {
  X,
  Layers,
  Check,
  Plus,
  PanelBottom,
  Type,
  Undo2,
  Redo2,
  Play,
  Square,
  Hand,
  MousePointer2,
  Settings2,
  Magnet,
  Link2,
  Copy,
  Trash2,
  SlidersHorizontal,
  Smartphone,
  ChevronRight,
  Ellipsis,
} from 'lucide-react'
import { useEditor, Btn } from './ui'
import { clamp } from './model'

const positionKey = 'havainne.menu-position'
function lastPosition() {
  try {
    const pos = JSON.parse(localStorage.getItem(positionKey))
    if (Number.isFinite(pos?.x) && Number.isFinite(pos?.y)) return pos
  } catch {}
  return { x: 1, y: 0.34 }
}
function Actions() {
  const {
    e,
    g,
    p,
    show,
    undo,
    canUndo,
    canRedo,
    add,
    insert,
    pick,
    tool,
    setTool,
    openTab,
    togglePreview,
    snap,
    setSnap,
    duplicate,
    remove,
    saveState,
  } = useEditor()
  const select = tool === 'select'
  function finish(action) {
    return () => {
      show('')
      action()
    }
  }
  return (
    <>
      <button className="project menuProject" onClick={() => show('projects')}>
        <img src="/mark.svg" width="23" alt="" />
        <span>
          {p.name || 'Nimetön'}
          <small>
            {saveState === 'error' ? 'Tallennus ei onnistunut' : g.name}
          </small>
        </span>
        <ChevronRight size={17} />
      </button>
      <div className="menuQuick">
        <Btn
          i={Undo2}
          label="Kumoa"
          disabled={!canUndo}
          onClick={() => undo()}
        />
        <Btn
          i={Redo2}
          label="Tee uudelleen"
          disabled={!canRedo}
          onClick={() => undo(true)}
        />
        <Btn
          i={Play}
          label="Esikatsele"
          className="primary"
          onClick={togglePreview}
        >
          Esikatsele
        </Btn>
      </div>
      {e && select && (
        <div className="menuSelection">
          <div>
            <strong>{e.name || 'Valinta'}</strong>
            <Btn
              i={Check}
              label="Poista valinta"
              onClick={finish(() => pick(null))}
            >
              Valmis
            </Btn>
          </div>
          <div>
            <Btn
              i={Settings2}
              label="Muotoilu"
              onClick={() => openTab('design')}
            >
              Tyyli
            </Btn>
            <Btn i={Link2} label="Toiminta" onClick={() => openTab('action')} />
            {e.text != null && !e.hidden && (
              <Btn
                label="Muokkaa tekstiä"
                i={Type}
                onClick={() => show('inline')}
              />
            )}
            <Btn label="Monista" i={Copy} onClick={duplicate} />
            <Btn
              label="Poista"
              i={Trash2}
              disabled={e.locked}
              onClick={remove}
            />
          </div>
        </div>
      )}
      <div className="menuGrid">
        <Btn i={Plus} label="Lisää elementti (A)" onClick={() => add()}>
          Lisää
        </Btn>
        <Btn i={Type} label="Lisää teksti (T)" onClick={() => insert('text')}>
          Teksti
        </Btn>
        <Btn
          i={PanelBottom}
          label="Lisää alapalkki"
          onClick={() => insert('bar')}
        >
          Alapalkki
        </Btn>
        <Btn
          i={MousePointer2}
          label="Valitse ja siirrä (V)"
          aria-pressed={select}
          onClick={finish(() => setTool('select'))}
        >
          Valitse
        </Btn>
        <Btn
          i={Hand}
          label="Vieritä (H)"
          aria-pressed={!select}
          onClick={finish(() => setTool('pan'))}
        >
          Vieritä
        </Btn>
        <Btn
          i={Magnet}
          label="Apuviivat"
          aria-pressed={snap}
          onClick={() => setSnap(!snap)}
        >
          Apuviivat
        </Btn>
        <Btn i={Layers} label="Sivut ja tasot" onClick={() => show('nav')}>
          Tasot
        </Btn>
        <Btn
          i={SlidersHorizontal}
          label="Sivun asetukset"
          onClick={() => show('page')}
        >
          Sivu
        </Btn>
        <Btn
          i={Smartphone}
          label="Laitteen koko"
          onClick={() => show('device')}
        >
          Laite
        </Btn>
      </div>
    </>
  )
}
export default function FloatingMenu() {
  const { panel, show, preview, togglePreview, tool, saveState } = useEditor()
  const [pos, setPos] = useState(lastPosition)
  const area = useRef(),
    drag = useRef(),
    moved = useRef(false),
    button = useRef()
  const [bounds, resize] = useState({ w: 0, h: 0 })
  const open = panel === 'menu'
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([entry]) =>
      resize({ w: entry.contentRect.width, h: entry.contentRect.height }),
    )
    watch.observe(area.current)
    return () => watch.disconnect()
  }, [])
  const size = 50,
    maxX = Math.max(0, bounds.w - size),
    maxY = Math.max(0, bounds.h - size)
  const x = clamp(pos.x, 0, 1) * maxX,
    y = clamp(pos.y, 0, 1) * maxY
  const above = y > maxY / 2,
    free = above ? y : maxY - y
  const side = free < 260 && Math.max(x, maxX - x) > 280
  const width = Math.min(298, side ? Math.max(x, maxX - x) - 10 : bounds.w)
  const menuStyle = {
    width,
    left: side
      ? x > maxX / 2
        ? x - 10 - width
        : x + size + 10
      : clamp(x + size / 2 - width / 2, 0, bounds.w - width),
    maxHeight: side ? bounds.h : free - 9,
    ...(side
      ? { top: 0 }
      : above
        ? { bottom: bounds.h - y + 9 }
        : { top: y + size + 9 }),
  }
  function setXY(left, top, save) {
    const next = {
      x: clamp(left / (maxX || 1), 0, 1),
      y: clamp(top / (maxY || 1), 0, 1),
    }
    setPos(next)
    if (save)
      try {
        localStorage.setItem(positionKey, JSON.stringify(next))
      } catch {}
  }
  function move(ev, final = false) {
    const d = drag.current
    if (!d || d.id !== ev.pointerId) return
    const dx = ev.clientX - d.startX,
      dy = ev.clientY - d.startY
    if (Math.hypot(dx, dy) > 6) moved.current = true
    if (moved.current) setXY(d.x + dx, d.y + dy, final)
    if (final) drag.current = null
  }
  function close() {
    show('')
    button.current?.focus({ preventScroll: true })
  }
  return (
    <>
      {open && <div className="menuShade" onClick={close} />}
      <div className="floatArea" ref={area} hidden={!!panel && !open}>
        <button
          ref={button}
          className={'floatButton ' + (saveState === 'error' ? 'unsaved' : '')}
          aria-label={
            preview
              ? 'Lopeta esikatselu'
              : open
                ? 'Sulje valikko'
                : 'Avaa valikko'
          }
          aria-expanded={open}
          aria-description="Raahaa tai siirrä nuolinäppäimillä."
          aria-controls={open ? 'tools' : undefined}
          style={{ left: x, top: y }}
          onPointerDown={(ev) => {
            if (!ev.isPrimary || ev.button !== 0) return
            ev.currentTarget.setPointerCapture(ev.pointerId)
            moved.current = false
            drag.current = {
              id: ev.pointerId,
              x,
              y,
              startX: ev.clientX,
              startY: ev.clientY,
            }
          }}
          onPointerMove={(ev) => move(ev)}
          onPointerUp={(ev) => move(ev, true)}
          onLostPointerCapture={() => {
            drag.current = null
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
          onKeyDown={(ev) => {
            const step = ev.shiftKey ? 40 : 10
            const delta = {
              ArrowUp: [0, -step],
              ArrowDown: [0, step],
              ArrowLeft: [-step, 0],
              ArrowRight: [step, 0],
            }[ev.key]
            if (delta) {
              ev.preventDefault()
              ev.stopPropagation()
              setXY(x + delta[0], y + delta[1], true)
            }
          }}
          onClick={(ev) => {
            if (ev.detail !== 0 && moved.current) return
            if (preview) togglePreview()
            else if (open) close()
            else show('menu')
          }}
        >
          {preview ? (
            <Square fill="currentColor" size={16} />
          ) : open ? (
            <X size={24} />
          ) : tool === 'pan' ? (
            <Hand size={21} />
          ) : (
            <Ellipsis size={27} />
          )}
        </button>
        {open && (
          <div
            id="tools"
            role="dialog"
            aria-label="Työkalut"
            className="floatingMenu"
            style={menuStyle}
          >
            <Actions />
          </div>
        )}
      </div>
    </>
  )
}
