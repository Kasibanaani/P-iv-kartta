import React, { useState } from 'react'
import {
  Plus,
  ChevronRight,
  ChevronDown,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Copy,
  Trash2,
  Check,
  Home,
  File,
  FilePlus2,
  FolderOpen,
  MoreHorizontal,
  Smartphone,
  Download,
  Upload,
  Paintbrush,
  Keyboard,
  ArrowUp,
  ArrowDown,
  Palette,
  Magnet,
  RotateCw,
  Radius,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignLeft,
  AlignRight,
  AlignCenter,
  X,
  Image,
  Wallpaper,
  PanelBottom,
  MoveUpRight,
  ChevronsDownUp,
  SlidersHorizontal,
} from 'lucide-react'
import {
  Btn,
  Row,
  Field,
  Color,
  Range,
  Section,
  Options,
  Toggle,
  useEditor,
  glyphs,
} from './ui'
import {
  project,
  devices,
  descendants,
  resizeProject,
  shapes,
  icons,
  kinds,
  demo,
  finishes,
} from './model'
import { glyph } from './icons'
function Layer({ n, depth, expanded, setExpanded }) {
  const { list, pick, sel, patch, show, mobile } = useEditor(),
    children = list.filter((v) => v.parent === n.id)
  const Icon = glyphs[n.type],
    open = expanded.includes(n.id)
  return (
    <>
      <div
        className={
          'treeRow ' + (sel === n.id ? 'active ' : '') + (n.hidden ? 'dim' : '')
        }
        style={{ paddingLeft: 5 + depth * 14 }}
      >
        {children.length ? (
          <Btn
            size={14}
            i={open ? ChevronDown : ChevronRight}
            label={'Avaa taso ' + n.name}
            onClick={() =>
              setExpanded(
                open ? expanded.filter((v) => v !== n.id) : [...expanded, n.id],
              )
            }
          />
        ) : (
          <span style={{ width: 22 }} />
        )}
        <button
          className="nodeName"
          onClick={() => {
            pick(n)
            if (mobile) show('inspect')
          }}
        >
          <Icon size={16} />
          <span>{n.name}</span>
        </button>
        {n.locked && (
          <Btn
            size={14}
            i={Lock}
            label="Avaa lukitus"
            onClick={() => patch({ locked: false }, n)}
          />
        )}
        <Btn
          size={15}
          i={n.hidden ? EyeOff : Eye}
          label={n.hidden ? 'Näytä taso' : 'Piilota taso'}
          onClick={() => patch({ hidden: !n.hidden }, n)}
        />
      </div>
      {open &&
        children.map((c) => (
          <Layer
            key={c.id}
            {...{ n: c, depth: depth + 1, expanded, setExpanded }}
          />
        ))}
    </>
  )
}
export function Navigator() {
  const { p, g, list, go, show, createPage, select, openTab, mobile } =
    useEditor()
  const [expanded, setExpanded] = useState([])
  const roots = list
    .filter((n) => !n.parent)
    .sort((a, b) => (a.locked ? 1 : 0) - (b.locked ? 1 : 0))
  return (
    <>
      <section>
        <div className="sectionTitle">
          Sivut
          <Btn
            label="Uusi sivu"
            size={18}
            i={Plus}
            onClick={() => createPage()}
          />
        </div>
        <div className="pageList">
          {p.pages.map((pg, i) => (
            <div
              className={'treeRow page ' + (pg === g ? 'active' : '')}
              key={pg.id}
            >
              <button onClick={() => go(pg.id)} className="nodeName">
                <File size={16} />
                <span>{pg.name}</span>
                {i === 0 && <Home size={14} />}
              </button>
              <Btn
                label={'Muokkaa sivua ' + pg.name}
                size={16}
                i={MoreHorizontal}
                onClick={() => {
                  go(pg.id)
                  if (mobile) show('page')
                }}
              />
            </div>
          ))}
        </div>
      </section>
      <section className="layers">
        <div className="sectionTitle">
          Tasot
          <Btn
            i={ChevronsDownUp}
            size={16}
            label="Avaa tai sulje kaikki tasot"
            onClick={() =>
              setExpanded(expanded.length ? [] : list.map((n) => n.id))
            }
          />
        </div>
        {roots.map((n) => (
          <Layer key={n.id} {...{ n, depth: 0, expanded, setExpanded }} />
        ))}
        {!roots.length && (
          <button className="outline" onClick={() => show('add')}>
            <Plus />
            Lisää elementti
          </button>
        )}
      </section>
      <div className="navBottom">
        <Btn
          i={SlidersHorizontal}
          size={17}
          label="Sivun asetukset"
          onClick={() => {
            select(null)
            if (mobile) show('page')
          }}
        >
          Sivun asetukset
        </Btn>
      </div>
    </>
  )
}
function TextInput({ label, value, change }) {
  return (
    <input
      type="text"
      aria-label={label}
      value={value ?? ''}
      onChange={(ev) => change(ev.target.value)}
    />
  )
}
function PageSettings() {
  const {
    p,
    g,
    patchPage,
    cw,
    ch,
    W,
    H,
    chooseFile,
    show,
    snap,
    setSnap,
    commit,
  } = useEditor()
  return (
    <>
      <Section name="Sivu">
        <TextInput
          label="Sivun nimi"
          value={g.name}
          change={(name) => patchPage({ name }, 'pg')}
        />
        <Row title="Taustaväri">
          <Color color={g.bg} onChange={(bg) => patchPage({ bg }, 'bg')} />
        </Row>
        <button className="outline" onClick={() => chooseFile('bg')}>
          <Wallpaper />
          Tuo taustakuva
        </button>
      </Section>
      <Section name="Vieritys">
        <Options
          label="Vierityssuunta"
          value={g.scroll}
          options={{
            none: 'Ei vieritystä',
            y: 'Vain pystysuunnassa',
            x: 'Vain vaakasuunnassa',
            both: 'Molempiin suuntiin',
          }}
          onChange={(scroll) =>
            patchPage({
              scroll,
              width: g.width > W ? g.width : W * 2,
              height: g.height > H ? g.height : H * 2,
            })
          }
        />
        <div className="pair">
          <Field
            label="W"
            value={cw}
            disabled={cw === W && !['x', 'both'].includes(g.scroll)}
            min={W}
            onChange={(width) => patchPage({ width }, 'cw')}
          />
          <Field
            label="H"
            value={ch}
            disabled={ch === H && !['y', 'both'].includes(g.scroll)}
            min={H}
            onChange={(height) => patchPage({ height }, 'ch')}
          />
        </div>
      </Section>
      <Section name="Muokkain">
        <Toggle
          label="Kohdista automaattisesti"
          value={snap}
          onChange={setSnap}
        />
        <Toggle
          label="Näytä tilapalkki tietokoneella"
          value={p.status !== false}
          onChange={(status) => commit({ ...p, status })}
        />
        <button className="outline" onClick={() => show('device')}>
          <Smartphone />
          {devices[p.device][0]}
        </button>
      </Section>
      {p.pages.length > 1 && (
        <button className="danger link" onClick={() => show('removePage')}>
          <Trash2 />
          Poista sivu
        </button>
      )}
    </>
  )
}
function Placement() {
  const { e, list, patch, W, H, cw, ch, snap, setSnap } = useEditor()
  const parent = list.find((n) => n.id === e.parent),
    aw = parent?.w ?? (e.fixed ? W : cw),
    ah = parent?.h ?? (e.fixed ? H : ch)
  const alignments = [
    [AlignStartVertical, 'Vasen', { x: 0 }],
    [
      AlignCenterVertical,
      'Keskitä vaakasuunnassa',
      { x: Math.round((aw - e.w) / 2) },
    ],
    [AlignEndVertical, 'Oikea', { x: aw - e.w }],
    [AlignStartHorizontal, 'Ylös', { y: 0 }],
    [
      AlignCenterHorizontal,
      'Keskitä pystysuunnassa',
      { y: Math.round((ah - e.h) / 2) },
    ],
    [AlignEndHorizontal, 'Alas', { y: ah - e.h }],
  ]
  return (
    <Section
      name="Asettelu"
      tools={
        <Btn
          i={Magnet}
          label={
            snap ? 'Poista automaattinen kohdistus' : 'Kohdista automaattisesti'
          }
          className={snap ? 'highlight' : ''}
          size={16}
          onClick={() => setSnap(!snap)}
        />
      }
    >
      <div className="alignments">
        {alignments.map(([Icon, label, q], i) => (
          <React.Fragment key={label}>
            {i === 3 && <i />}
            <Btn label={label} i={Icon} size={16} onClick={() => patch(q)} />
          </React.Fragment>
        ))}
      </div>
      <div className="pair">
        {['x', 'y', 'w', 'h', 'rotation', 'r'].map((key, i) => (
          <Field
            key={key}
            min={i < 2 || i === 4 ? -10000 : i === 5 ? 0 : 1}
            label={
              [
                'X',
                'Y',
                'W',
                'H',
                <RotateCw size={15} />,
                <Radius size={15} />,
              ][i]
            }
            unit={i === 4 ? '°' : ''}
            value={e[key]}
            onChange={(v) => patch({ [key]: v })}
          />
        ))}
      </div>
    </Section>
  )
}
function Appearance() {
  const { e, patch, show, chooseFile } = useEditor()
  const set = (key) => (value) => patch({ [key]: value })
  const txt = e.text != null || ['button', 'tab', 'text'].includes(e.type)
  return (
    <>
      <Section
        name="Täyttö"
        tools={
          <div className="cluster">
            <Btn
              i={Paintbrush}
              label="Pintatyylit"
              size={16}
              onClick={() => show('styles')}
            />
            <Btn
              i={Palette}
              label="Väripaletit"
              size={17}
              onClick={() => show('palette')}
            />
          </div>
        }
      >
        <div className="colorRow">
          <Color
            color={e.fill}
            onChange={(fill) => patch({ fill, alpha: e.alpha || 100 })}
          />
          <Field
            unit="%"
            min={0}
            max={100}
            value={e.alpha}
            onChange={set('alpha')}
          />
          <Btn
            i={e.alpha ? Eye : EyeOff}
            size={16}
            label="Näytä tai piilota täyttö"
            onClick={() => patch({ alpha: e.alpha ? 0 : 100 })}
          />
        </div>
        <Options
          label="Täyttö"
          options={{ solid: 'Yksivärinen', gradient: 'Liukuväri' }}
          value={e.gradient ? 'gradient' : 'solid'}
          onChange={(v) =>
            patch({ gradient: v === 'gradient', alpha: e.alpha || 100 })
          }
        />
        {e.gradient && (
          <div className="pair">
            <Color color={e.end || '#343847'} onChange={set('end')} />
            <Field
              label={<RotateCw size={15} />}
              unit="°"
              value={e.angle}
              onChange={set('angle')}
            />
          </div>
        )}
      </Section>
      {e.src && (
        <Section name="Kuva">
          <Options
            value={e.fit || 'cover'}
            options={{ cover: 'Täytä', contain: 'Sovita', fill: 'Venytä' }}
            onChange={set('fit')}
          />
          <Range title="Tummennus" value={e.shade} onChange={set('shade')} />
          <button className="outline" onClick={() => chooseFile('replace')}>
            Vaihda kuva
          </button>
        </Section>
      )}
      {txt && (
        <Section
          name="Teksti"
          tools={
            <Btn
              label="Kursivoi"
              className={e.italic ? 'highlight' : ''}
              onClick={() => patch({ italic: !e.italic })}
            >
              <em>I</em>
            </Btn>
          }
        >
          <textarea
            rows={e.text?.length > 35 ? 3 : 1}
            aria-label="Teksti"
            value={e.text}
            onChange={(ev) =>
              patch({
                text: ev.target.value,
                name: e.name === e.text ? ev.target.value : e.name,
              })
            }
          />
          <Options
            label="Kirjasin"
            options={{
              inherit: 'Inter',
              Arial: 'Arial',
              Georgia: 'Georgia',
              Verdana: 'Verdana',
              'Courier New': 'Courier New',
              monospace: 'Tasalevyinen',
              cursive: 'Kaunokirjoitus',
            }}
            value={e.font || 'inherit'}
            onChange={set('font')}
          />
          <div className="colorRow">
            <Options
              label="Vahvuus"
              options={{
                300: 'Light',
                400: 'Regular',
                500: 'Medium',
                550: 'Medium +',
                600: 'Semi Bold',
                650: 'Semi Bold +',
                680: 'Bold −',
                700: 'Bold',
                750: 'Bold +',
                800: 'Extra Bold',
                900: 'Black',
              }}
              value={e.weight}
              onChange={(v) => patch({ weight: Number(v) })}
            />
            <Field
              label=""
              unit="px"
              min={1}
              value={e.size}
              onChange={set('size')}
            />
          </div>
          <div className="pair">
            <Color color={e.color} onChange={set('color')} />
            <div className="alignments">
              {[AlignLeft, AlignCenter, AlignRight].map((Icon, i) => {
                const a = ['left', 'center', 'right'][i]
                return (
                  <Btn
                    key={i}
                    size={15}
                    label={['Tasaa vasemmalle', 'Keskitä', 'Tasaa oikealle'][i]}
                    i={Icon}
                    className={a === e.align ? 'highlight' : ''}
                    onClick={() => patch({ align: a })}
                  />
                )
              })}
            </div>
          </div>
          <Range
            title="Kirjainväli"
            value={e.spacing}
            min={-5}
            max={20}
            step={0.1}
            onChange={set('spacing')}
          />
        </Section>
      )}
      {(txt || e.icon) && (
        <Section
          name="Kuvake"
          tools={
            <Btn
              i={e.icon ? glyph[e.icon] : Plus}
              label="Vaihda kuvake"
              onClick={() => show('icons')}
            />
          }
        >
          {e.icon && (
            <>
              <Row title="Väri">
                <Color
                  color={e.iconColor || e.color}
                  onChange={set('iconColor')}
                />
              </Row>
              <Range
                title="Koko"
                min={6}
                max={200}
                value={e.iconSize || 20}
                onChange={set('iconSize')}
              />
              {txt && (
                <Toggle
                  label="Tekstin jälkeen"
                  value={e.iconEnd}
                  onChange={set('iconEnd')}
                />
              )}
            </>
          )}
        </Section>
      )}
      <Section name="Tehosteet" fold>
        {[
          ['opacity', 'Peittävyys', 100],
          ['glass', 'Lasisuus'],
          ['glow', 'Hehku'],
          ['shadow', 'Varjo'],
          ['border', 'Reunaviiva'],
        ].map(([key, title, def]) => (
          <Range
            key={key}
            title={title}
            value={e[key] ?? def}
            max={key === 'border' ? 24 : 100}
            onChange={set(key)}
          />
        ))}
        {!!e.glow && (
          <Row title="Hehkuväri">
            <Color color={e.glowColor || e.fill} onChange={set('glowColor')} />
          </Row>
        )}
        {!!e.border && (
          <Row title="Viivan väri">
            <Color color={e.line || '#ffffff'} onChange={set('line')} />
          </Row>
        )}
      </Section>
    </>
  )
}
function Hierarchy() {
  const { p, list, e, reparent, add, patch, reorder } = useEditor()
  const forbidden = descendants(list, e.id)
  const shared = p.shared.includes(e)
  return (
    <Section name="Taso" fold>
      <TextInput
        label="Tason nimi"
        value={e.name}
        change={(name) => patch({ name })}
      />
      <div className="pair">
        <Btn
          className="outline"
          i={ArrowDown}
          label="Siirrä taaemmas"
          onClick={() => reorder(-1)}
        >
          Taaemmas
        </Btn>
        <Btn
          className="outline"
          i={ArrowUp}
          label="Siirrä edemmäs"
          onClick={() => reorder(1)}
        >
          Edemmäs
        </Btn>
      </div>
      <Options
        label="Ylätaso"
        value={e.parent || 'root'}
        options={{
          root: 'Sivun päätaso',
          ...Object.fromEntries(
            list
              .filter((v) => !forbidden.has(v.id))
              .map((v) => [v.id, 'Sisällä · ' + v.name]),
          ),
        }}
        onChange={(id) => {
          const n = list.find((n) => n.id === id)
          reparent(n, n ? p.shared.includes(n) : shared)
        }}
      />
      <button className="outline" onClick={() => add(e.id)}>
        <Plus />
        Lisää sisälle
      </button>
      <Toggle
        label="Rajaa sisältö"
        value={e.clip}
        onChange={(clip) => patch({ clip })}
      />
      <Toggle
        label="Lukitse sijainti"
        value={e.locked}
        onChange={(locked) => patch({ locked })}
      />
      {!e.parent && (
        <>
          <Toggle
            label="Näytä kaikilla sivuilla"
            value={shared}
            onChange={(b) => reparent(null, b)}
          />
          <Toggle
            label="Kiinnitä näyttöön"
            value={e.fixed}
            onChange={(fixed) => patch({ fixed })}
          />
          {!e.fixed && (
            <Range
              title="Vieritysnopeus"
              value={e.speed ?? 1}
              min={0}
              max={2}
              step={0.1}
              onChange={(speed) => patch({ speed })}
            />
          )}
        </>
      )}
    </Section>
  )
}
function Action() {
  const { p, e, g, go, createPage, patch, show } = useEditor()
  return (
    <>
      <div className="actions">
        <Section name="Painettaessa">
          <Options
            label="Painettaessa"
            value={e.action || 'none'}
            options={{
              none: 'Ei toimintoa',
              page: 'Avaa sivu',
              back: 'Palaa takaisin',
              toggle: 'Vaihda väriä',
            }}
            onChange={(action) =>
              patch({
                action,
                target:
                  action === 'page'
                    ? p.pages.find((n) => n !== g)?.id || g.id
                    : undefined,
              })
            }
          />
          {e.action === 'toggle' && (
            <Row title="Aktiivinen väri">
              <Color
                color={e.active || '#f1ffad'}
                onChange={(active) => patch({ active })}
              />
            </Row>
          )}
          {e.type === 'tab' && (
            <Row title="Aktiivinen väri">
              <Color
                color={e.active}
                onChange={(active) => patch({ active })}
              />
            </Row>
          )}
        </Section>
        <Section name="Linkitä sivuun">
          <button className="primary full" onClick={() => createPage(true)}>
            <FilePlus2 />
            Luo ja avaa uusi sivu
          </button>
          {p.pages.map((n) => (
            <button
              className={'choice ' + (n.id === e.target ? 'highlight' : '')}
              key={n.id}
              onClick={() => {
                patch({ action: 'page', target: n.id })
                go(n.id)
              }}
            >
              <File size={16} />
              {n.name}
              {n.id === e.target ? <Check /> : <MoveUpRight />}
            </button>
          ))}
        </Section>
        <Section name="Siirtymä">
          <Options
            label="Siirtymä"
            value={e.transition || 'fade'}
            options={{
              fade: 'Häivytys',
              slide: 'Liu’u vasemmalle',
              right: 'Liu’u oikealle',
              up: 'Nouse alhaalta',
              grow: 'Lähennys',
              none: 'Ei siirtymää',
            }}
            onChange={(transition) => patch({ transition })}
          />
        </Section>
      </div>
    </>
  )
}
export function Inspector() {
  const {
    e,
    tab,
    setTab,
    duplicate,
    remove,
    show,
    mobile,
    add,
    patch,
    addTab,
  } = useEditor()
  if (!e) return <PageSettings />
  return (
    <div key={e.id} className="inspector">
      <div className="tabs">
        {['Ulkoasu', 'Toiminta'].map((label, i) => (
          <button
            key={i}
            className={(i ? 'action' : 'design') === tab ? 'current' : ''}
            onClick={() => setTab(i ? 'action' : 'design')}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="elementTitle">
        {React.createElement(glyphs[e.type], { size: 18 })}
        <strong>{kinds[e.type]}</strong>
        <Btn
          i={Plus}
          size={17}
          label="Lisää sisälle"
          onClick={() => add(e.id)}
        />
        <Btn i={Copy} size={16} label="Monista" onClick={duplicate} />
        {e.locked ? (
          <Btn
            i={Unlock}
            label="Avaa lukitus"
            onClick={() => patch({ locked: false })}
          />
        ) : (
          <Btn i={Trash2} label="Poista" size={16} onClick={remove} />
        )}
      </div>
      {e.type === 'bar' && (
        <section>
          <button className="outline" onClick={addTab}>
            <Plus />
            Lisää valikkopainike
          </button>
        </section>
      )}
      {tab === 'action' ? (
        <Action />
      ) : (
        <>
          {!mobile && <Placement />}
          <Appearance />
          {mobile && <Placement />}
          <Hierarchy />
        </>
      )}
    </div>
  )
}
const shortcuts = {
  V: 'Valitse ja siirrä',
  H: 'Vieritä sivua',
  A: 'Lisää elementti',
  T: 'Lisää teksti',
  B: 'Lisää painike',
  N: 'Sivut ja tasot',
  S: 'Ulkoasu',
  L: 'Toiminta ja linkitys',
  P: 'Esikatselu',
  Nuolinäppäimet: 'Siirrä 1 px, vaihdolla 10 px',
  '⌘ / Ctrl + D': 'Monista',
  '⌘ / Ctrl + ⇧ + C': 'Kopioi tyyli',
  '⌘ / Ctrl + ⇧ + V': 'Liitä tyyli',
  '⌘ / Ctrl + Z': 'Kumoa, vaihdolla tee uudelleen',
  '⌫': 'Poista',
  Esc: 'Sulje tai poista valinta',
  0: 'Sovita ruutuun',
}
function Projects() {
  const { p, library, switchProject, show, chooseFile, commit, saveState } =
    useEditor()
  return (
    <div className="dialogBody">
      <button
        className="primary full"
        onClick={() => switchProject(project('Oma sovellus ' + library.length))}
      >
        <Plus />
        Uusi tyhjä projekti
      </button>
      <TextInput
        label="Projektin nimi"
        value={p.name}
        change={(name) => commit({ ...p, name }, 'name')}
      />
      <p>
        {saveState === 'error'
          ? 'Tallennus ei onnistunut. Vie projekti tiedostoon.'
          : 'Projektit tallentuvat tähän selaimeen.'}
      </p>
      {library.map((v) => (
        <button
          key={v.id}
          className={'choice ' + (v === p ? 'highlight' : '')}
          onClick={() => (v === p ? show('') : switchProject(v))}
        >
          <FolderOpen />
          {v.name || 'Nimetön'}
          {v === p && <Check />}
        </button>
      ))}
      <hr />
      <button className="choice" onClick={() => switchProject(demo())}>
        <MountainIcon />
        Uusi Polku-esimerkki
      </button>
      <button className="choice" onClick={() => show('export')}>
        <Download />
        Vie projekti
      </button>
      <button className="choice" onClick={() => chooseFile('project')}>
        <Upload />
        Tuo projekti
      </button>
      <button className="choice" onClick={() => show('keys')}>
        <Keyboard />
        Pikanäppäimet
      </button>
      <button className="choice danger" onClick={() => show('removeProject')}>
        <Trash2 />
        Poista nykyinen projekti
      </button>
    </div>
  )
}
const MountainIcon = glyph.MountainSnow
function Add() {
  const { insert, container, show, chooseFile, list, patch } = useEditor()
  return (
    <div className="gridMenu">
      {['button', 'text', 'shape', 'icon', 'image', 'box', 'bar']
        .filter((k) => k !== 'bar' || !container)
        .map((k) => (
          <button
            key={k}
            onClick={() =>
              k === 'shape'
                ? show('shapes')
                : k === 'icon'
                  ? show('newIcon')
                  : k === 'image'
                    ? chooseFile('image')
                    : insert(k, {}, container)
            }
          >
            {React.createElement(glyphs[k], { size: 25 })}
            {kinds[k]}
          </button>
        ))}
      {!container && (
        <button onClick={() => chooseFile('bg')}>
          <Wallpaper />
          Taustakuva
        </button>
      )}
      {!container && (
        <button onClick={() => insert('bar', { floating: true })}>
          <PanelBottom />
          Kelluva palkki
        </button>
      )}
    </div>
  )
}
function ShapeGrid() {
  const { container, insert } = useEditor()
  return (
    <div className="gridMenu">
      {Object.entries(shapes).map(([name, clipPath], i) => {
        const r = i === 1 ? 22 : i === 4 ? 99 : 0,
          w = [0, 1, 3, 4, 20].includes(i) ? 166 : 106,
          h = i === 20 ? 4 : i === 4 ? 56 : 106
        return (
          <button
            key={name}
            onClick={() =>
              insert('shape', { shape: name, name, r, w, h }, container)
            }
          >
            <span
              style={{
                clipPath,
                width: 36,
                height: (36 * h) / w,
                borderRadius: i === 1 ? 6 : r,
                background: 'currentColor',
                minHeight: 2,
              }}
            />
            {name}
          </button>
        )
      })}
    </div>
  )
}
function hsl(h, s, l) {
  const f = (n) => {
    const k = (n + h / 30) % 12
    return Math.round(
      255 *
        (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))),
    )
      .toString(16)
      .padStart(2, '0')
  }
  return '#' + f(0) + f(8) + f(4)
}
function Styles() {
  const { copyStyle, pasteStyle, look, patch } = useEditor()
  return (
    <div className="dialogBody">
      <div className="pair">
        <button className="outline" onClick={copyStyle}>
          <Copy />
          Kopioi tyyli
        </button>
        <button className="outline" disabled={!look} onClick={pasteStyle}>
          <Paintbrush />
          Liitä tyyli
        </button>
      </div>
      <strong>Keissin sävyt</strong>
      <div className="keissi">
        {[
          ['Sininen', '#23384b', '#84bdf5', '#d0e7ff'],
          ['Violetti', '#3e334f', '#c59beb', '#e5d6fa'],
          ['Oranssi', '#4b3525', '#efad69', '#ffdeb9'],
          ['Vihreä', '#1d4139', '#6bcdb0', '#cef2e9'],
          ['Harmaa', '#30353d', '#a0afc0', '#e2e5eb'],
          ['Ruusu', '#4b3040', '#e69bbb', '#ffe2ed'],
          ['Turkoosi', '#1f3b48', '#5ac5db', '#c0f7ff'],
          ['Kulta', '#49412b', '#e2be5b', '#ffe9b0'],
          ['Sammal', '#35412d', '#a6ca79', '#edffd8'],
          ['Indigo', '#303651', '#9aa8ec', '#e2e7ff'],
        ].map(([label, fill, line, color]) => (
          <button
            key={label}
            aria-label={label}
            style={{ background: fill, border: '1px solid ' + line }}
            onClick={() =>
              patch({
                fill,
                line,
                color,
                alpha: 100,
                border: 2,
                gradient: false,
                glow: 0,
                shadow: 0,
                glass: 0,
              })
            }
          />
        ))}
      </div>
      <strong>Pinnat</strong>
      <div className="finishes">
        {finishes.map(([name, q]) => (
          <button
            key={name}
            onClick={() => patch(q)}
            style={{
              background: q.gradient
                ? 'linear-gradient(' +
                  q.angle +
                  'deg,' +
                  q.fill +
                  ',' +
                  q.end +
                  ')'
                : q.fill +
                  Math.round(q.alpha * 2.55)
                    .toString(16)
                    .padStart(2, '0'),
              border: q.border ? q.border + 'px solid ' + q.line : 'none',
              color: q.color,
              boxShadow: q.glow ? '0 0 14px ' + q.glowColor : '0 4px 8px #0002',
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
function Palettes() {
  const { patch, e } = useEditor(),
    [family, set] = useState('0'),
    [key, select] = useState('fill')
  const choices = [
    [0, 0.74],
    [27, 0.39],
    [45, 0.9],
    [120, 0.5],
    [180, 0.6],
    [212, 0.71],
    [261, 0.72],
    [322, 0.65],
  ]
  const [h, s] = choices[family]
  return (
    <div className="dialogBody">
      <Options
        value={key}
        options={{
          fill: 'Täyttö',
          color: 'Teksti tai kuvake',
          end: 'Liukuvärin loppu',
          glowColor: 'Hehku',
        }}
        onChange={select}
      />
      <Options
        value={family}
        options={[
          'Hehku',
          'Maa',
          'Aurinko',
          'Metsä',
          'Meri',
          'Taivas',
          'Hämärä',
          'Kukka',
        ]}
        onChange={set}
      />
      {Array.from({ length: 32 }, (_, i) => (
        <div className="swatches" key={i}>
          {[0.13, 0.31, 0.52, 0.73, 0.89, 0.97].map((l, j) => {
            const angle =
              (h +
                (i % 8) * 5 -
                17 +
                (j < 3 ? 0 : [0, 38, 155, 210][Math.floor(i / 8)]) +
                360) %
              360
            const c = hsl(angle, s * (0.63 + (i % 4) * 0.12), l)
            return (
              <button
                key={j}
                title={c}
                style={{ background: c }}
                onClick={() =>
                  patch({
                    [key]: c,
                    ...(key === 'fill'
                      ? { alpha: e.alpha || 100 }
                      : key === 'end'
                        ? { gradient: true, alpha: e.alpha || 100 }
                        : key === 'glowColor'
                          ? { glow: e.glow || 18 }
                          : {}),
                  })
                }
              >
                {e[key] === c && <Check color={j < 3 ? 'white' : 'black'} />}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
export function Dialog() {
  const {
    panel,
    show,
    p,
    g,
    container,
    list,
    insert,
    patch,
    commit,
    switchProject,
    library,
    removePage,
    exportFile,
    chooseFile,
    mobile,
    e,
  } = useEditor()
  const close = () => show('')
  const titles = {
    projects: 'Projektit',
    nav: 'Sivut ja tasot',
    inspect: e?.name || 'Sivun asetukset',
    device: 'Laitteen koko',
    page: 'Sivun asetukset',
    add: container
      ? 'Lisää sisälle · ' + list.find((v) => v.id === container)?.name
      : 'Lisää elementti',
    shapes: 'Muodot',
    newIcon: 'Lisää kuvake',
    icons: 'Vaihda kuvake',
    palette: 'Väripaletit',
    styles: 'Pintatyylit',
    keys: 'Pikanäppäimet',
    export: 'Vie projekti',
    removeProject: 'Poistetaanko projekti?',
    removePage: 'Poistetaanko sivu?',
    image: 'Lisää kuva',
  }
  return (
    <div
      className="overlay"
      onPointerDown={(ev) => {
        if (ev.currentTarget === ev.target) close()
      }}
    >
      <div
        className={'dialog ' + panel}
        role="dialog"
        aria-modal="true"
        aria-label={titles[panel]}
        key={panel}
      >
        <div className="dialogHeader">
          <strong>{titles[panel]}</strong>
          <Btn i={X} label="Sulje" onClick={close} />
        </div>
        <div className="dialogContent">
          {panel === 'inspect' && <Inspector />}
          {panel === 'nav' && <Navigator />}
          {panel === 'page' && <PageSettings />}
          {panel === 'projects' && <Projects />}
          {panel === 'add' && <Add />}
          {panel === 'shapes' && <ShapeGrid />}
          {panel === 'palette' && <Palettes />}
          {panel === 'styles' && <Styles />}
          {panel === 'image' && (
            <div className="dialogBody">
              <button className="choice" onClick={() => chooseFile('image')}>
                <Image />
                Tuo kuva tai SVG
              </button>
              <button className="choice" onClick={() => chooseFile('bg')}>
                <Wallpaper />
                Tuo taustakuvaksi
              </button>
            </div>
          )}
          {['icons', 'newIcon'].includes(panel) && (
            <div className="iconGrid">
              {icons.map((name) => (
                <Btn
                  i={glyph[name]}
                  size={23}
                  key={name}
                  label={name}
                  onClick={() => {
                    if (panel === 'icons') {
                      patch({ icon: name })
                      show(mobile ? 'inspect' : '')
                    } else insert('icon', { icon: name }, container)
                  }}
                />
              ))}
              {panel === 'icons' && (
                <button
                  onClick={() => {
                    patch({ icon: undefined })
                    close()
                  }}
                >
                  Poista
                </button>
              )}
            </div>
          )}
          {panel === 'device' && (
            <div className="dialogBody">
              {devices.map(([name, w, h], i) => (
                <button
                  key={i}
                  className={'choice ' + (p.device === i ? 'highlight' : '')}
                  onClick={() => {
                    if (p.device !== i) commit(resizeProject(p, i))
                    close()
                  }}
                >
                  <Smartphone />
                  {name}
                  <small>
                    {w} × {h}
                  </small>
                  {p.device === i && <Check />}
                </button>
              ))}
              <p>
                Laitteen vaihto skaalaa projektin sivut uuteen kokoon. Näytön
                kulmat ja kamera-aukot ovat suuntaa antavia.
              </p>
            </div>
          )}
          {panel === 'keys' && (
            <div className="dialogBody">
              {Object.entries(shortcuts).map(([key, title]) => (
                <Row key={key} title={title}>
                  <kbd>{key}</kbd>
                </Row>
              ))}
            </div>
          )}
          {panel === 'export' && (
            <div className="dialogBody">
              <p>
                JSON-tiedosto sisältää projektin ”{p.name}” sivut, kuvat,
                tyylit, mitat ja toiminnot. Voit avata sen toisella laitteella
                tai antaa sen tekoälylle malliksi.
              </p>
              <button
                className="primary full"
                onClick={() => {
                  exportFile()
                  close()
                }}
              >
                <Download />
                Lataa projekti (.json)
              </button>
            </div>
          )}
          {panel === 'removePage' && (
            <div className="dialogBody">
              <p>Sivu ”{g.name}” ja linkit sille poistetaan.</p>
              <button className="outline danger" onClick={removePage}>
                Poista sivu
              </button>
            </div>
          )}
          {panel === 'removeProject' && (
            <div className="dialogBody">
              <p>Projektia ”{p.name}” ei voi palauttaa poiston jälkeen.</p>
              <button
                className="outline danger"
                onClick={() =>
                  switchProject(library[1] || project('Oma sovellus'), true)
                }
              >
                Poista projekti
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
