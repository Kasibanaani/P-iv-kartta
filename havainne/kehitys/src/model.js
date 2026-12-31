export const devices = [
  ['iPhone 15 Pro', 393, 852, 54, 'island'],
  ['iPhone 16 Pro', 402, 874, 56, 'island'],
  ['iPhone 16 Pro Max', 440, 956, 61, 'island'],
  ['iPhone 13 mini', 375, 812, 44, 'notch'],
  ['iPhone SE', 375, 667, 2, ''],
  ['Pixel 9', 412, 923, 38, 'dot'],
  ['Galaxy S24', 360, 780, 30, 'dot'],
  ['iPad mini', 744, 1133, 21, ''],
]
export const uid = () => Math.random().toString(36).slice(2, 12)
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
export const node = (type, name, x, y, w, h, extras = {}) => ({
  id: uid(),
  type,
  name,
  x,
  y,
  w,
  h,
  fill: '#ffffff',
  alpha: 0,
  color: '#ffffff',
  r: 0,
  size: 16,
  weight: 500,
  align: 'center',
  ...extras,
})
export function page(name = 'Etusivu') {
  return { id: uid(), name, bg: '#15171c', scroll: 'none', items: [] }
}
export function project(name) {
  return { name, id: uid(), device: 0, pages: [page()], shared: [] }
}
export function all(p, g) {
  return [...g.items, ...p.shared]
}
export function descendants(list, id) {
  const ids = new Set([id])
  for (let i = 0; i < list.length; i++) {
    let size = ids.size
    for (const e of list) if (ids.has(e.parent)) ids.add(e.id)
    if (ids.size === size) break
  }
  return ids
}
export function geometry(list, e) {
  let { x, y } = e,
    root = e
  while (root.parent) {
    const p = list.find((n) => n.id === root.parent)
    if (!p) break
    x += p.x
    y += p.y
    root = p
  }
  return { x, y, root }
}
export const lime = '#d2fa86'
export const kinds = {
  bar: 'Alapalkki',
  button: 'Painike',
  shape: 'Muoto',
  text: 'Teksti',
  icon: 'Kuvake',
  box: 'Osio',
  image: 'Kuva',
  tab: 'Valikkopainike',
}
export function bar(width, height, pages, custom = false) {
  const b = node('bar', 'Alapalkki', 0, height - 100, width, 100, {
    fixed: true,
    fill: '#101113',
    alpha: custom ? 100 : 75,
    glass: 18,
    border: 1,
    line: '#ffffff19',
  })
  const tabs = custom
    ? ['Koti', 'Haku', 'Profiili']
    : ['Etusivu', 'Suosikit', 'Profiili']
  const icons = custom
    ? ['House', 'Search', 'UserRound']
    : ['Compass', 'Heart', 'UserRound']
  return [
    b,
    ...tabs.map((text, i) =>
      node('tab', text, Math.round(((i + 0.5) * width) / 3) - 51, 7, 102, 64, {
        parent: b.id,
        text,
        icon: icons[i],
        size: 12,
        iconSize: 24,
        weight: 550,
        color: '#b3b4b8',
        active: custom ? '#ffffff' : lime,
        target: pages[i]?.id,
        action: pages[i] ? 'page' : 'none',
        transition: 'fade',
      }),
    ),
  ]
}
export function demo() {
  const p = project('Polku'),
    g = p.pages[0],
    detail = page('Reitti'),
    saved = page('Suosikit'),
    profile = page('Profiili')
  p.pages.push(detail, saved, profile)
  p.shared = bar(393, 852, [g, saved, profile])
  const picture = node('image', 'Taustakuva', 0, 0, 393, 852, {
    src: 'polku',
    locked: true,
    shade: 95,
  })
  const header = node('box', 'Yläpalkki', 24, 68, 345, 46)
  const brand = node('icon', 'Polku', 0, 0, 122, 46, {
    icon: 'MountainSnow',
    iconSize: 35,
    text: 'Polku',
    size: 26,
    weight: 750,
    align: 'left',
    parent: header.id,
  })
  const like = node('icon', 'Tykkää', 298, 0, 46, 46, {
    icon: 'Heart',
    iconSize: 23,
    fill: '#141514',
    alpha: 32,
    border: 1,
    line: '#ffffff55',
    glass: 14,
    r: 24,
    action: 'toggle',
    active: lime,
    parent: header.id,
  })
  const place = node('text', 'Sijainti', 26, 459, 300, 30, {
    text: 'Lofootit, Norja',
    icon: 'MapPin',
    iconSize: 18,
    iconColor: lime,
    size: 16,
    weight: 520,
    align: 'left',
  })
  const title = node('text', 'Reinebringen', 24, 491, 345, 60, {
    text: 'Reinebringen',
    size: 48,
    weight: 680,
    spacing: -2.3,
    align: 'left',
  })
  const stats = node('box', 'Reittitiedot', 26, 563, 338, 34)
  const metrics = ['2,1 km', '448 m', '2 h'].map((text, i) =>
    node('text', text, [0, 124, 251][i], 0, 90, 34, {
      text,
      icon: ['Route', 'Mountain', 'Clock3'][i],
      iconSize: 20,
      weight: 500,
      size: 16,
      align: 'left',
      parent: stats.id,
    }),
  )
  const lines = [104, 229].map((x) =>
    node('shape', 'Erotin', x, 8, 1, 18, { alpha: 35, parent: stats.id }),
  )
  const cta = node('button', 'Näytä reitti', 26, 637, 341, 62, {
    id: 'cta',
    icon: 'ArrowRight',
    iconEnd: true,
    iconSize: 22,
    fill: lime,
    alpha: 100,
    color: '#151c10',
    r: 31,
    size: 18,
    weight: 650,
    text: 'Näytä reitti',
    action: 'page',
    target: detail.id,
    transition: 'slide',
  })
  g.items = [
    picture,
    header,
    brand,
    like,
    place,
    title,
    stats,
    ...metrics,
    ...lines,
    cta,
  ]
  const label = (text, y, size = 34) =>
    node('text', text, 25, y, 343, 60, {
      text,
      size,
      weight: 650,
      align: 'left',
      spacing: -0.7,
    })
  const back = node('button', 'Takaisin', 25, 640, 343, 58, {
    text: 'Takaisin',
    icon: 'ArrowLeft',
    r: 29,
    fill: lime,
    alpha: 100,
    color: '#111511',
    action: 'page',
    target: g.id,
    transition: 'right',
  })
  detail.items = [
    { ...picture, id: uid(), h: 530 },
    label('Reinebringen', 397, 42),
    label('Lofootit, Norja', 454, 20),
    node('text', 'Kuvaus', 25, 511, 342, 83, {
      text: 'Polku nousee kivisiä portaita pitkin harjanteelle. Huipulta avautuu näkymä vuonolle ja Reinen kylään.',
      size: 17,
      weight: 420,
      align: 'left',
      color: '#ced1ce',
    }),
    back,
  ]
  saved.items = [
    label('Suosikit', 87),
    {
      ...picture,
      id: uid(),
      x: 25,
      y: 176,
      w: 343,
      h: 295,
      r: 25,
      locked: false,
      action: 'page',
      target: detail.id,
    },
    { ...cta, id: uid(), text: 'Reinebringen', name: 'Reinebringen', y: 490 },
  ]
  profile.items = [
    label('Profiili', 87),
    node('icon', 'Käyttäjä', 129, 211, 135, 135, {
      icon: 'UserRound',
      iconSize: 68,
      r: 68,
      color: lime,
      fill: '#272a26',
      alpha: 100,
    }),
    { ...label('Retkeilijä', 368, 26), align: 'center' },
    { ...back, id: uid(), text: 'Etusivulle' },
  ]
  for (const pg of p.pages) pg.bg = '#101113'
  return p
}
export const icons = [
  'Heart',
  'Star',
  'House',
  'Map',
  'Compass',
  'Search',
  'UserRound',
  'Settings',
  'Bell',
  'Menu',
  'Plus',
  'X',
  'Check',
  'Bookmark',
  'ShoppingBag',
  'Camera',
  'Calendar',
  'MessageCircle',
  'Mail',
  'Phone',
  'Clock3',
  'Sun',
  'Moon',
  'ArrowRight',
  'ArrowLeft',
  'ArrowUp',
  'ArrowDown',
  'ChevronRight',
  'Play',
  'Pause',
  'Music',
  'Volume2',
  'Share2',
  'Activity',
  'Flame',
  'MountainSnow',
  'Route',
  'MapPin',
  'Cloud',
  'Mountain',
  'Trees',
  'Leaf',
  'Coffee',
  'Bike',
  'Zap',
  'Smile',
  'Lock',
  'Globe',
  'Ellipsis',
  'Image',
  'Sparkles',
  'List',
  'Grid2X2',
  'Info',
]
const polygon = (sides, inner = 1, angle = -90) =>
  'polygon(' +
  Array.from({ length: sides }, (_, i) => {
    const a = ((angle + (i * 360) / sides) * Math.PI) / 180,
      r = i % 2 ? inner : 1
    return 50 + r * Math.cos(a) * 50 + '% ' + (50 + r * Math.sin(a) * 50) + '%'
  }).join(',') +
  ')'
export const shapes = {
  Suorakulmio: '',
  Pyöristetty: '',
  Ympyrä: 'ellipse(50% 50%)',
  Soikio: 'ellipse(50% 50%)',
  Kapseli: '',
  Kolmio: 'polygon(50% 0,100% 100%,0 100%)',
  Vinoneliö: polygon(4),
  Viisikulmio: polygon(5),
  Kuusikulmio: polygon(6, 1, 0),
  Kahdeksankulmio: polygon(8, 1, 22.5),
  Tähti: polygon(10, 0.46),
  Säde: polygon(16, 0.49),
  Sinetti: polygon(30, 0.83),
  Kukka: polygon(20, 0.71),
  Risti:
    'polygon(34% 0,66% 0,66% 34%,100% 34%,100% 66%,66% 66%,66% 100%,34% 100%,34% 66%,0 66%,0 34%,34% 34%)',
  Nuoli: 'polygon(0 34%,60% 34%,60% 0,100% 50%,60% 100%,60% 66%,0 66%)',
  Väkänen: 'polygon(0 0,60% 0,100% 50%,60% 100%,0 100%,40% 50%)',
  Puhekupla: 'polygon(0 0,100% 0,100% 75%,44% 75%,15% 100%,15% 75%,0 75%)',
  Suunnikas: 'polygon(25% 0,100% 0,75% 100%,0 100%)',
  Puolikas: 'ellipse(50% 100% at 50% 100%)',
  Viiva: '',
}
export function resizeProject(p, device) {
  const [, a, b] = devices[p.device],
    [, w, h] = devices[device]
  const resize = (e) => ({
    ...e,
    x: Math.round((e.x * w) / a),
    w: Math.round((e.w * w) / a),
    y: Math.round((e.y * h) / b),
    h: Math.round((e.h * h) / b),
    size: Math.round(e.size * Math.min(w / a, h / b)),
  })
  return {
    ...p,
    device,
    shared: p.shared.map(resize),
    pages: p.pages.map((g) => ({
      ...g,
      width: Math.round(((g.width || a) * w) / a),
      height: Math.round(((g.height || b) * h) / b),
      items: g.items.map(resize),
    })),
  }
}
export function validProject(p) {
  if (
    !Number.isInteger(p?.device) ||
    !devices[p?.device] ||
    !Array.isArray(p?.pages) ||
    !p.pages.length ||
    !Array.isArray(p.shared) ||
    typeof p.name !== 'string'
  )
    return false
  const ids = new Set()
  for (const g of p.pages) {
    if (
      typeof g.bg !== 'string' ||
      !Array.isArray(g.items) ||
      typeof g.name !== 'string' ||
      typeof g.id !== 'string' ||
      ids.has(g.id)
    )
      return false
    ids.add(g.id)
    const nodes = all(p, g),
      byId = new Map(nodes.map((n) => [n.id, n]))
    if (nodes.length !== byId.size) return false
    for (let e of nodes) {
      if (
        Object.values(e).some((v) => typeof v === 'object' && v !== null) ||
        typeof e.fill !== 'string' ||
        typeof e.color !== 'string' ||
        typeof e.type !== 'string' ||
        !Object.hasOwn(kinds, e.type) ||
        typeof e.id !== 'string' ||
        typeof e.name !== 'string' ||
        (e.text != null && typeof e.text !== 'string') ||
        ![e.x, e.y, e.w, e.h].every(Number.isFinite) ||
        (e.src && e.src !== 'polku' && !/^data:image\//.test(e.src))
      )
        return false
      const seen = new Set()
      while (e.parent) {
        if (seen.has(e.id)) return false
        seen.add(e.id)
        e = byId.get(e.parent)
        if (!e) return false
      }
    }
  }
  return true
}

export const finishes = [
  [
    'Huurrelasi',
    {
      fill: '#ffffff',
      alpha: 19,
      glass: 20,
      border: 1,
      line: '#ffffff77',
      shadow: 16,
    },
  ],
  [
    'Savulasi',
    {
      fill: '#161b22',
      alpha: 55,
      glass: 25,
      border: 1,
      line: '#ffffff44',
      shadow: 25,
    },
  ],
  [
    'Usva',
    {
      fill: '#cfdce8',
      alpha: 40,
      glass: 10,
      gradient: true,
      end: '#47445c',
      angle: 155,
      border: 1,
      line: '#ffffff66',
    },
  ],
  [
    'Jää',
    {
      fill: '#c1efff',
      gradient: true,
      end: '#5899c7',
      angle: 165,
      color: '#0c2340',
      shadow: 14,
    },
  ],
  [
    'Revontulet',
    {
      fill: '#86ffe5',
      end: '#a58aff',
      gradient: true,
      angle: 110,
      color: '#101b2c',
      glow: 23,
      glowColor: '#5ac2e1',
    },
  ],
  [
    'Auringonlasku',
    {
      fill: '#ffbf83',
      end: '#f16f88',
      gradient: true,
      angle: 120,
      color: '#401b24',
      shadow: 18,
    },
  ],
  [
    'Kulta',
    {
      fill: '#fff5cc',
      end: '#b88f3f',
      gradient: true,
      angle: 135,
      color: '#30200f',
      border: 1,
      line: '#ebce8a',
    },
  ],
  [
    'Neon',
    {
      fill: '#0e1517',
      alpha: 93,
      border: 2,
      line: '#96f9cf',
      color: '#96f9cf',
      glow: 19,
      glowColor: '#71e2c4',
    },
  ],
  ['Sammal', { fill: '#314833', color: '#edffb9', border: 1, line: '#7c8e60' }],
  ['Paperi', { fill: '#f1e7d0', color: '#473d2e', shadow: 10 }],
  [
    'Grafiitti',
    {
      fill: '#3c3e42',
      gradient: true,
      end: '#18191f',
      angle: 165,
      border: 1,
      line: '#ffffff33',
      shadow: 15,
    },
  ],
  ['Ääriviiva', { fill: '#ffffff', alpha: 0, border: 1, line: '#ffffff' }],
].map(([name, value]) => [
  name,
  {
    glass: 0,
    alpha: 100,
    glow: 0,
    gradient: false,
    border: 0,
    color: '#ffffff',
    shadow: 0,
    ...value,
  },
])
export function copyLook(e) {
  const keys =
    'alpha fill color border line gradient end angle r glass glow glowColor shadow opacity font size weight spacing italic iconColor iconSize active'.split(
      ' ',
    )
  return Object.fromEntries(keys.map((k) => [k, e[k]]))
}
