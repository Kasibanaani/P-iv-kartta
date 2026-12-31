import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ChevronDown,
  Check,
  Undo2,
  Redo2,
  Keyboard,
  Download,
  Play,
  Square,
  Plus,
  Layers,
  Scan,
  Minus,
} from 'lucide-react'
import { Editor, Btn, useMedia } from './ui'
import {
  uid,
  project,
  page,
  demo,
  all,
  devices,
  bar,
  node,
  kinds,
  geometry,
  descendants,
  clamp,
  validProject,
  copyLook,
} from './model'
import { read, save, download, dataUrl, deserialize } from './storage'
import Stage from './Stage'
import { Navigator, Inspector, Dialog } from './Panels'
import './style.css'

function App({ initial, failed }) {
  const [library, setLibrary] = useState(() => initial || [demo()])
  const p = library[0]
  const [pageId, setPage] = useState(p.pages[0].id),
    g = p.pages.find((g) => g.id === pageId) || p.pages[0]
  const [sel, select] = useState(() =>
    matchMedia('(max-width: 899px)').matches
      ? null
      : p.pages[0].items.find((e) => e.id === 'cta')?.id,
  )
  const [panel, show] = useState(''),
    [tab, setTab] = useState('design'),
    [preview, play] = useState(false),
    [saveState, saved] = useState(failed ? 'error' : 'ok')
  const [tool, setTool] = useState('select'),
    [snap, setSnap] = useState(true),
    [zoom, setZoom] = useState(0),
    [scale, setScale] = useState(1)
  const [message, setMessage] = useState(''),
    [motion, setMotion] = useState(''),
    [toggles, setToggles] = useState({})
  const [container, setContainer] = useState(null),
    [look, setLook] = useState(null)
  const history = useRef({ past: [], future: [] }),
    timer = useRef(),
    scroll = useRef(),
    upload = useRef(),
    fileMode = useRef(),
    startPage = useRef(),
    trail = useRef([])
  const mobile = useMedia('(max-width: 899px)')
  const [, W, H] = devices[p.device],
    cw = ['x', 'both'].includes(g.scroll) ? Math.max(W, g.width || W * 2) : W,
    ch = ['y', 'both'].includes(g.scroll) ? Math.max(H, g.height || H * 2) : H
  const list = all(p, g),
    e = list.find((n) => n.id === sel)
  function toast(s) {
    clearTimeout(timer.current)
    setMessage(s)
    timer.current = setTimeout(() => setMessage(''), 2600)
  }
  useEffect(() => {
    if (failed) return
    let live = true
    saved('saving')
    save(library).then(
      () => {
        if (live) saved('ok')
      },
      () => {
        if (live) saved('error')
      },
    )
    return () => {
      live = false
    }
  }, [library])
  function switchProject(next, remove = false) {
    setLibrary([
      next,
      ...library.filter((v) => v.id !== next.id && (!remove || v.id !== p.id)),
    ])
    history.current = { past: [], future: [] }
    select(null)
    setPage(next.pages[0].id)
    setTool('select')
    setTab('design')
    show('')
    setZoom(0)
    setMotion('')
  }
  function commit(next, key = '') {
    const h = history.current
    if (!key || key !== h.key || Date.now() - h.when > 550)
      h.past = [...h.past.slice(-79), { p, pageId, sel }]
    h.key = key
    h.when = Date.now()
    h.future = []
    setLibrary([next, ...library.slice(1)])
  }
  function undo(redo = false) {
    const h = history.current,
      stack = redo ? h.future : h.past
    if (!stack.length) return
    const prev = stack.pop()
    ;(redo ? h.past : h.future).push({ p, pageId, sel })
    h.key = ''
    setLibrary([prev.p, ...library.slice(1)])
    select(prev.sel)
    setPage(prev.pageId)
    setMotion('')
  }
  function go(id, m = '', selected = null) {
    if (!p.pages.some((n) => n.id === id)) return
    setPage(id)
    select(selected)
    setMotion(m)
    show('')
    setTab('design')
    setTool('select')
  }
  function patchPage(q, key = '') {
    commit(
      { ...p, pages: p.pages.map((v) => (v.id === g.id ? { ...v, ...q } : v)) },
      key,
    )
  }
  function replaceItems(items, key = '') {
    const shared = new Set(
      items
        .filter(
          (n) =>
            n.shared ||
            (p.shared.some((v) => v.id === n.id) && n.shared !== false),
        )
        .map((n) => n.id),
    )
    commit(
      {
        ...p,
        shared: items.filter((n) => shared.has(n.id)),
        pages: p.pages.map((v) =>
          v.id === g.id
            ? { ...g, items: items.filter((n) => !shared.has(n.id)) }
            : v,
        ),
      },
      key,
    )
  }
  function patch(q, n = e, merge = true) {
    if (n)
      replaceItems(
        list.map((v) => (v.id === n.id ? { ...v, ...q } : v)),
        merge ? n.id + Object.keys(q).join() : '',
      )
  }
  function createPage(link = false) {
    const next = page('Sivu ' + (p.pages.length + 1))
    next.bg = g.bg
    const map = (v) =>
      link && v.id === sel ? { ...v, action: 'page', target: next.id } : v
    commit({
      ...p,
      pages: [
        ...p.pages.map((pg) => ({ ...pg, items: pg.items.map(map) })),
        next,
      ],
      shared: p.shared.map(map),
    })
    setPage(next.id)
    select(null)
    setMotion('slide')
    show('')
    setTool('select')
    setTab('design')
    toast('Luotu ' + next.name)
  }
  function removePage() {
    const clear = (v) =>
      v.target === g.id ? { ...v, action: 'none', target: undefined } : v
    const pages = p.pages
      .filter((v) => v.id !== g.id)
      .map((pg) => ({ ...pg, items: pg.items.map(clear) }))
    commit({ ...p, pages, shared: p.shared.map(clear) })
    go(pages[0].id)
  }
  function pick(n, action = false) {
    select(n?.id)
    setTab(action ? 'action' : 'design')
    if (mobile && action) show('inspect')
  }
  function openTab(t) {
    setTab(t)
    if (mobile) show('inspect')
  }
  function insert(kind, extras = {}, parentId = null) {
    const parent = list.find((v) => v.id === parentId)
    const aw = parent?.w ?? W,
      ah = parent?.h ?? H
    const defaults = {
      button: [
        184,
        54,
        {
          fill: '#f0f1f3',
          alpha: 100,
          text: 'Painike',
          r: 18,
          color: '#171719',
          weight: 600,
        },
      ],
      shape: [118, 118, { alpha: 100, fill: '#b7bfcc' }],
      text: [200, 48, { text: 'Teksti', size: 24, weight: 600 }],
      box: [W - 48, 180, { fill: '#888888', alpha: 32, r: 22 }],
      icon: [48, 48, { icon: 'Heart', iconSize: 29 }],
      image: [W - 48, 220, { r: 14 }],
      bar: [W, 100, {}],
    }
    const [a, b, style] = defaults[kind]
    const w = Math.min(extras.w || a, aw),
      h = Math.min(extras.h || b, ah)
    const x = Math.round(
        (aw - w) / 2 + (parent ? 0 : scroll.current?.scrollLeft || 0),
      ),
      y = Math.round(
        (ah - h) / 2 + (parent ? 0 : scroll.current?.scrollTop || 0),
      )
    const shared =
      kind === 'bar' || (!!parent && p.shared.some((n) => n.id === parent.id))
    let added =
      kind === 'bar'
        ? bar(W, H, [g], true)
        : [
            node(kind, kinds[kind], x, y, w, h, {
              ...style,
              parent: parent?.id,
              ...extras,
              w,
              h,
            }),
          ]
    if (kind === 'bar' && extras.floating) {
      const [base, ...tabs] = added
      Object.assign(base, {
        x: 10,
        w: W - 20,
        y: H - 110,
        h: 84,
        r: 30,
        fill: '#242426',
        line: '#ffffff3b',
        alpha: 83,
        glass: 20,
        shadow: 18,
      })
      tabs.forEach((v, i) =>
        Object.assign(v, {
          x: Math.round(((W - 20) * (i + 0.5)) / 3) - 51,
          y: 10,
        }),
      )
    }
    if (kind === 'button' && parent?.type === 'bar')
      Object.assign(added[0], {
        w: Math.min(96, aw),
        h: Math.min(46, ah),
        x: Math.round((aw - Math.min(96, aw)) / 2),
      })
    added = added.map((n) => ({ ...n, shared }))
    replaceItems([...list, ...added])
    pick(added[0])
    setTool('select')
    show('')
    if (kind === 'bar') toast('Valitse painike ja liitä siihen sivu')
  }
  function add(parent = null, what = 'add') {
    setContainer(parent)
    show(what)
  }
  function addTab() {
    const existing = list.filter((n) => n.parent === e.id && n.type === 'tab')
    const next = node('tab', 'Valikko', 0, 7, 90, 64, {
      parent: e.id,
      text: 'Valikko',
      icon: 'Menu',
      iconSize: 24,
      size: 12,
      color: '#abb0b5',
      active: '#ffffff',
      action: 'none',
      shared: p.shared.includes(e),
    })
    const tabs = [...existing, next],
      size = e.w / tabs.length
    replaceItems(
      [...list, next].map((v) =>
        tabs.includes(v)
          ? { ...v, w: Math.floor(size), x: Math.round(tabs.indexOf(v) * size) }
          : v,
      ),
    )
    pick(next, true)
  }
  function copyStyle() {
    if (e) {
      setLook(copyLook(e))
      show('')
      toast('Tyyli kopioitu')
    }
  }
  function pasteStyle() {
    if (look && e) {
      patch(look, e, false)
      show('')
      toast('Tyyli liitetty')
    }
  }
  function duplicate() {
    if (!e) return
    const ids = descendants(list, sel),
      map = new Map([...ids].map((id) => [id, uid()]))
    const copies = list
      .filter((n) => ids.has(n.id))
      .map((n) => ({
        ...n,
        id: map.get(n.id),
        parent: map.get(n.parent) || n.parent,
        shared: p.shared.includes(n),
        ...(n === e
          ? {
              x: n.x + 12,
              y: n.y + (n.y + n.h + 12 > H ? -16 : 12),
              name: n.name + ' 2',
              locked: false,
            }
          : {}),
      }))
    replaceItems([...list, ...copies])
    select(map.get(sel))
    show('')
  }
  function remove() {
    if (!e || e.locked) return
    const ids = descendants(list, sel)
    replaceItems(list.filter((n) => !ids.has(n.id)))
    select(null)
    show('')
  }
  function reparent(parent, shared) {
    const ids = descendants(list, sel),
      prev = geometry(list, e),
      base = parent ? geometry(list, parent) : { x: 0, y: 0 }
    replaceItems(
      list.map((n) =>
        ids.has(n.id)
          ? {
              ...n,
              shared,
              ...(n === e
                ? { parent: parent?.id, x: prev.x - base.x, y: prev.y - base.y }
                : {}),
            }
          : n,
      ),
    )
  }
  function reorder(dir) {
    const siblings = list.filter(
        (v) =>
          v.parent === e.parent &&
          p.shared.includes(v) === p.shared.includes(e),
      ),
      other = siblings[siblings.indexOf(e) + dir]
    if (other)
      replaceItems(list.map((v) => (v === e ? other : v === other ? e : v)))
  }
  function togglePreview() {
    if (!preview) {
      startPage.current = g.id
      trail.current = []
      setToggles({})
      setTool('select')
      show('')
      setMotion('')
    } else {
      setPage(startPage.current)
      setMotion('')
    }
    play(!preview)
  }
  function act(n) {
    if (n.action === 'page' && n.target) {
      trail.current.push(g.id)
      setPage(n.target)
      setMotion(n.transition || 'fade')
    }
    if (n.action === 'back') go(trail.current.pop() || p.pages[0].id, 'right')
    if (n.action === 'toggle')
      setToggles({ ...toggles, [n.id]: !toggles[n.id] })
  }
  function chooseFile(mode) {
    fileMode.current = mode
    upload.current.accept =
      mode === 'project' ? '.json,application/json' : 'image/*,.svg'
    upload.current.click()
  }
  async function load(ev) {
    const file = ev.target.files[0]
    ev.target.value = ''
    if (!file) return
    try {
      if (fileMode.current === 'project') {
        const v = deserialize(await file.text())
        if (!validProject(v)) throw Error()
        switchProject({ ...v, id: uid() })
        return
      }
      const src = await dataUrl(file)
      const img = new Image()
      img.src = src
      await img.decode()
      if (!src.startsWith('data:image/')) throw Error()
      if (fileMode.current === 'replace') {
        patch({ src })
        show('')
      } else if (fileMode.current === 'bg') {
        const n = node('image', 'Taustakuva', 0, 0, W, H, {
          src,
          locked: true,
          fixed: true,
        })
        patchPage({ items: [n, ...g.items] })
        pick(n)
        show('')
      } else
        insert(
          'image',
          {
            src,
            name: file.name,
            w: W - 48,
            h: Math.round(
              clamp(((W - 48) * img.height) / img.width, 24, H * 0.75),
            ),
          },
          container,
        )
    } catch {
      toast('Tiedostoa ei voitu avata')
    }
  }
  function exportFile() {
    download(p).catch(() => toast('Vienti ei onnistunut'))
  }
  function zoomBy(step) {
    setZoom(clamp(Math.round(scale * 10 + step) / 10, 0.2, 3))
  }
  useEffect(() => {
    function keys(ev) {
      const k = ev.key.toLowerCase(),
        mod = ev.ctrlKey || ev.metaKey
      if (k === 'escape') {
        if (panel) show('')
        else if (preview) togglePreview()
        else {
          select(null)
          setTool('select')
        }
        return
      }
      if (ev.target.matches('input,textarea,select') || ev.altKey) return
      if (preview) {
        if (k === 'p') togglePreview()
        return
      }
      if (panel && panel !== 'inspect') return
      if (mod && ev.shiftKey && k === 'c') {
        ev.preventDefault()
        copyStyle()
        return
      }
      if (mod && ev.shiftKey && k === 'v') {
        ev.preventDefault()
        pasteStyle()
        return
      }
      if (mod && k === 'z') {
        ev.preventDefault()
        undo(ev.shiftKey)
        return
      }
      if (mod && k === 'd') {
        ev.preventDefault()
        duplicate()
        return
      }
      if (mod) return
      if (k === 'enter' && e?.text != null && !ev.target.closest('button'))
        show('inline')
      if (k === 'p') togglePreview()
      if (k === 'v') {
        setTool('select')
        show('')
      }
      if (k === 'h') {
        setTool('pan')
        show('')
      }
      if (k === 'a') add()
      if (k === 't') insert('text')
      if (k === 'b') insert('button')
      if (k === 's') openTab('design')
      if (k === 'l' && e) openTab('action')
      if (k === 'n') show('nav')
      if (k === '?') show('keys')
      if (k === '0') setZoom(0)
      if (k === 'delete' || k === 'backspace') {
        ev.preventDefault()
        remove()
      }
      if (k.startsWith('arrow') && e && !e.locked) {
        ev.preventDefault()
        const d = ev.shiftKey ? 10 : 1
        patch({
          x: e.x + (k === 'arrowright' ? d : k === 'arrowleft' ? -d : 0),
          y: e.y + (k === 'arrowdown' ? d : k === 'arrowup' ? -d : 0),
        })
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  const ctx = {
    p,
    g,
    list,
    e,
    sel,
    select,
    pick,
    commit,
    patch,
    patchPage,
    go,
    add,
    insert,
    container,
    replaceItems,
    createPage,
    removePage,
    remove,
    duplicate,
    reorder,
    reparent,
    tab,
    setTab,
    openTab,
    panel,
    show,
    mobile,
    W,
    H,
    cw,
    ch,
    tool,
    setTool,
    snap,
    setSnap,
    zoom,
    setZoom,
    setScale,
    scale,
    scroll,
    preview,
    togglePreview,
    act,
    toggles,
    motion,
    chooseFile,
    library,
    switchProject,
    copyStyle,
    pasteStyle,
    look,
    addTab,
    exportFile,
    toast,
    saveState,
  }
  return (
    <Editor.Provider value={ctx}>
      <input type="file" hidden ref={upload} onChange={load} />
      <main className={preview ? 'preview' : ''}>
        {!preview && (
          <header>
            <div className="cluster brand">
              <img src="/mark.svg" width="31" />
              <b>Appi-appi</b>
              <i />
              <button className="project" onClick={() => show('projects')}>
                {mobile && <img src="/mark.svg" width="24" />}
                <span>{p.name || 'Nimetön'}</span>
                <ChevronDown size={15} />
              </button>
              {saveState === 'ok' && (
                <span className="saved">
                  <Check size={15} />
                  Tallennettu
                </span>
              )}
              {saveState === 'error' && (
                <button onClick={exportFile}>Tallenna tiedostoon</button>
              )}
            </div>
            <div className="cluster zoom">
              <Btn
                i={Undo2}
                label="Kumoa"
                disabled={!history.current.past.length}
                onClick={() => undo()}
              />
              <Btn
                i={Redo2}
                label="Tee uudelleen"
                disabled={!history.current.future.length}
                onClick={() => undo(true)}
              />
              {!mobile && (
                <>
                  <i />
                  <Btn
                    label="Loitonna"
                    i={Minus}
                    size={16}
                    onClick={() => zoomBy(-1)}
                  />
                  <button
                    className="percent"
                    title="Sovita"
                    onClick={() => setZoom(0)}
                  >
                    {Math.round(scale * 100)} %
                  </button>
                  <Btn
                    label="Lähennä"
                    size={16}
                    i={Plus}
                    onClick={() => zoomBy(1)}
                  />
                  <Btn
                    label="Sovita ruutuun"
                    size={16}
                    i={Scan}
                    onClick={() => setZoom(0)}
                  />
                </>
              )}
            </div>
            <div className="cluster end">
              {mobile ? (
                <Btn
                  i={Layers}
                  label="Sivut ja tasot"
                  onClick={() => show('nav')}
                />
              ) : (
                <>
                  <Btn
                    i={Keyboard}
                    size={20}
                    label="Pikanäppäimet"
                    onClick={() => show('keys')}
                  />
                  <Btn
                    i={Download}
                    label="Vie projekti"
                    onClick={() => show('export')}
                  />
                  <i />
                </>
              )}
              <Btn
                className="primary"
                i={Play}
                size={16}
                label="Esikatsele"
                onClick={togglePreview}
              >
                {!mobile && 'Esikatsele'}
              </Btn>
            </div>
          </header>
        )}
        {!preview && !mobile && (
          <aside className="left">
            <Navigator />
          </aside>
        )}
        <Stage />
        {!preview && !mobile && (
          <aside className="right" key={(sel || g.id) + tab}>
            <Inspector />
          </aside>
        )}
        {preview && (
          <Btn
            label="Lopeta esikatselu"
            i={Square}
            className="stop"
            onClick={togglePreview}
          >
            {!mobile && 'Lopeta esikatselu'}
          </Btn>
        )}
        {panel && panel !== 'inline' && <Dialog />}
        {message && !panel && (
          <div role="status" className="toast">
            {message}
          </div>
        )}
      </main>
    </Editor.Provider>
  )
}
read().then(
  (v) => mount(v, false),
  () => mount(null, true),
)
function mount(v, failed) {
  createRoot(document.getElementById('root')).render(
    <App initial={v} failed={failed} />,
  )
}
