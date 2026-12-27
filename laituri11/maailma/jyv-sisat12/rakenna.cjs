// node rakenna.cjs   ·   Kaikki sisämitat pelimetreinä.
// Sisustus ja tilajako ovat fiktiota. Ulkoankkurien lähteet LAHTEET.md:ssä.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const rooms = []
const round = (v) => Math.round(100 * v) / 100
const palettes = {
  amber: ['#ab663a', '#e4b75d', '#685444', '#90503c'],
  clay: ['#934937', '#dea669', '#4e6466', '#c37452'],
  teal: ['#377579', '#94beb2', '#724a36', '#bd894a'],
  plum: ['#754960', '#d39985', '#564558', '#bd849e'],
  moss: ['#4b6b52', '#b7bf85', '#775f41', '#96824e'],
  ice: ['#46627d', '#90c1ce', '#525966', '#56879b'],
  ink: ['#464563', '#9b98bd', '#41444e', '#87678b'],
  sand: ['#99754b', '#ded0a4', '#584c40', '#af9773']
}
function building(key, title, door, w, h, levels) {
  const c = w / 2
  for (const [level, [tag, label, floor, palette, design]] of levels.entries()) {
    const stairs = [c, h - 5.4]
    const r = {
      id: key + '-' + tag,
      buildingId: 'jyv-' + key,
      level,
      levelLabel: level ? level + 1 + '. kerros' : 'Katukerros',
      name: title + ' · ' + label,
      door,
      size: [w, h],
      entry: level ? stairs : [c, h - 1.4],
      floor,
      walls: [],
      items: [],
      zones: []
    }
    if (levels.length > 1) r.stairs = stairs
    const [base, light, wood, trim] = palettes[palette]
    const item = (k, x, z, a, b, col) => r.items.push([k, ...[x, z, a, b].map(round), col])
    const zone = (id, name, x, z) => r.zones.push({ id, name, at: [round(x), round(z)] })
    const wall = (...a) => r.walls.push(a.map(round))
    const pane = (x, z, a, b) => item('window', x, z, a, b, '#aed8dc')
    const plant = (x, z) => item('plant', x, z, 0.55, 0.55, '#719674')
    const lamp = (x, z) => item('lamp', x, z, 0.38, 0.38, '#ffd99b')
    const rug = (x, z, a, b, col = base) => item('rug', x, z, a, b, col)
    const seat = (x, z, a, b, col = trim) => item('sofa', x, z, a, b, col)
    const table = (x, z, a, b, col = wood) => item('table', x, z, a, b, col)
    const ledge = (x, z, a, b) => item('counter', x, z, a, b, wood)
    const post = (x, z, a, b) => item('poster', x, z, a, b, light)
    const bench = (x, z, axis = false) => {
      seat(x, z, axis ? 0.68 : 2.2, axis ? 2.2 : 0.68)
      for (const s of [-1, 1])
        item(
          'mat',
          x + (axis ? 0 : s * 0.39),
          z + (axis ? s * 0.39 : 0),
          axis ? 0.55 : 0.04,
          axis ? 0.04 : 0.55,
          wood
        )
    }
    // Kaksipäinen porrasaula ja vapaa keskiviiva. Askelmat saa ylittää.
    rug(c, h - 1.45, 3.1, 1.65, trim)
    if (r.stairs) {
      const [x, z] = stairs
      for (const side of [-1, 1]) {
        wall(x + side * 1.52, z - 1.45, x + side * 1.52, z + 1.45)
        lamp(x + side * 1.86, z + 1.05)
      }
      item('mat', x, z, 2.72, 2.64, wood)
      for (let j = -3; j <= 3; j++) item('mat', x, z + j * 0.34, 2.39, 0.2, j === 3 ? light : base)
      zone('porras', 'Porrasaula', x, z)
    }
    for (const side of [-1, 1]) pane(c + side * 2.5, h - 0.22, 1.75, 0.2)
    // Opastus ja valaisimet vaihtelevat rakennuksen ja kerroksen mukaan.
    if (key === 'forum') {
      for (const sign of [-1, 1]) {
        const x = c + sign * 3.65
        pane(x, h - 5, 0.21, 3.55)
        ledge(x - sign * 0.61, h - 4.7, 0.68, 2.55)
        post(x - sign * 0.61, h - 4.45, 0.49, 0.68)
        plant(x - sign * 0.61, h - 6.47)
        item('mat', c + sign * 1.25, h - 2, 0.14, 2.91, light)
      }
    }
    if (key === 'matkakeskus') {
      for (const s of [-1, 1]) {
        const x = c + s * 3.2
        bench(x, h - 2.2, true)
        post(x, h - 3.98, 0.64, 0.74)
        for (let n = 0; n <= level; n++) item('mat', x + s * 0.67, h - 1.1 - n * 0.67, 0.48, 0.46, trim)
        item('mat', c + s * 0.85, h - 1.9, 0.26, 3.4, light)
      }
    }
    // Huoneryhmän paikallisakselit u vasemmalta oikealle, v ovelta taakse.
    // Toisen huoneen ovi on sivussa suoralta näkölinjalta.
    function suite(id, face, x1, z1, x2, z2, spec) {
      const wide = face === 'S' || face === 'N'
      const width = wide ? x2 - x1 : z2 - z1,
        depth = wide ? z2 - z1 : x2 - x1
      const point = (u, v) =>
        face === 'S'
          ? [x1 + u, z2 - v]
          : face === 'N'
            ? [x1 + u, z1 + v]
            : face === 'E'
              ? [x2 - v, z1 + u]
              : [x1 + v, z1 + u]
      const line = (a, b, x, z) => wall(...point(a, b), ...point(x, z))
      const add = (model, u, v, a, b, col) => item(model, ...point(u, v), wide ? a : b, wide ? b : a, col)
      const sections = spec.split('+')
      const split = sections.length === 2 ? round(depth * 0.55) : depth
      const m = width / 2
      const outer = (a, b) => a === 0 || a === w || b === 0 || b === h
      if (!outer(...point(0, 0.5))) line(0, 0, 0, depth)
      if (!outer(...point(width, 0.5))) line(width, 0, width, depth)
      if (!outer(...point(m, depth))) line(0, depth, width, depth)
      const opening = Math.min(1.48, width * 0.17)
      line(0, 0, m - opening, 0)
      line(m + opening, 0, width, 0)
      add('mat', m, 0.43, opening * 1.9, 0.63, trim)
      if (/^(shop|books|salon|garden|desk|cafe|tailor|gallery|food):/.test(spec)) {
        add('window', (m - opening) / 2, 0, m - opening - 0.35, 0.17, '#aed8dc')
        if (width > 8.3) add('window', width - (m - opening) / 2, 0, m - opening - 0.36, 0.17, '#aed8dc')
      }
      if (sections.length === 2) {
        const gap = m + Math.min(1.6, m - 1.4)
        line(0, split, gap - 0.78, split)
        line(gap + 0.78, split, width, split)
        add('mat', gap, split, 1.35, 0.56, light)
      }
      assert(width >= 4.9 && depth >= 4.9, r.id + ' ' + id + ' ' + [width, depth])
      for (let i = 0; i < sections.length; i++) {
        const [type, name, colour] = sections[i].split(':')
        const [a, b, d, e] = palettes[colour || palette]
        const back = i ? depth : split,
          start = i ? split : 0,
          L = back - start
        const mid = start + L / 2
        assert(L >= 4.2 && name, r.id + ' ' + id + ' ' + [spec, L])
        zone(id + (i ? '-sivu' : ''), name, ...point(m, mid))
        const obj = (model, u, v, A, B, col = d) => add(model, u, v, A, B, col)
        const left = Math.min(1.32, width * 0.19),
          right = width - left
        const places = (n, fn) => {
          for (let j = 0; j < n; j++) fn(start + 1.55 + ((L - 3.1) * (j + 0.5)) / n, j)
        }
        const stool = (u, v, col = a) => obj('chair', u, v, 0.52, 0.54, col)
        const surface = (u, v, sz = 1.5) => obj('table', u, v, 0.76, sz, d)
        const cup = (u, v) => obj('cup', u, v, 0.16, 0.16, '#f7e3c3')
        const book = (u, v) => obj('book', u, v, 0.24, 0.32, b)
        const pot = (u, v) => obj('plant', u, v, 0.52, 0.52, '#4f855d')
        const count = Math.max(1, Math.floor((L - 2.5) / 1.95))
        const long = Math.min(3.6, L - 2.65)
        const border = L > 6 ? 0.82 : 0.61
        const clearBack = i === 0 && sections.length > 1
        const textile = (w0, h0) => obj('rug', m, mid, w0, h0, a)
        const shelf = (u, v, len) => obj('shelf', u, v, 0.46, len, d)
        const work = (u, v) => {
          obj('desk', u, v, 0.76, 1.32, d)
          stool(u + (u < m ? 0.79 : -0.79), v, e)
          obj('paper', u, v + 0.42, 0.25, 0.31, '#e1d4b5')
        }
        const kitchen = (u, v) => {
          obj('sink', u, v - 0.6, 0.65, 1, d)
          obj('stove', u, v + 0.6, 0.65, 1, a)
        }
        const bright = type !== 'store' && type !== 'screen' && type !== 'film'
        if (!clearBack && bright && outer(...point(m, back)))
          obj('window', m, back - 0.2, Math.min(width - 2, 3.4), 0.18, '#91ccd7')
        if (bright || i) {
          obj('lamp', 0.49, start + border, 0.33, 0.33, b)
        }
        if (!i && width >= 6.3) obj('poster', m + opening + 0.67, 0.26, 0.66, 0.36, b)
        switch (type) {
          case 'books':
            shelf(0.46, mid, long)
            shelf(width - 0.46, mid, long)
            if (width >= 7) {
              shelf(2.07, mid, long - 0.4)
              shelf(width - 2.07, mid, long - 0.4)
            }
            if (!clearBack) {
              obj('counter', m, back - 0.83, 2.15, 0.62, e)
              book(m, back - 0.83)
            }
            break
          case 'shop':
            shelf(0.49, mid, long)
            obj('counter', right, mid, 0.74, Math.min(long, 2.45), a)
            obj('paper', right, mid, 0.23, 0.3, b)
            if (width >= 7.1) {
              obj('cabinet', 2.1, mid, 0.62, long - 0.32, e)
              obj('poster', 2.1, mid, 0.36, 0.5, b)
            }
            if (!clearBack) pot(width - 0.53, back - 0.57)
            break
          case 'tailor':
            textile(width * 0.64, L * 0.53)
            obj('cabinet', width - 0.54, mid, 0.62, long, d)
            surface(left, mid)
            obj('paper', left, mid, 0.44, 0.66, b)
            if (width >= 6.1) stool(left + 0.77, mid + 0.22, e)
            if (!clearBack) obj('mat', m, back - 0.86, 2.3, 0.8, e)
            break
          case 'cafe':
            places(count, (v, j) => {
              for (const u of [left, right]) {
                surface(u, v, 0.83)
                cup(u, v)
                stool(u, v + 0.75, j % 2 ? e : a)
                if ((L - 3.1) / count > 2) stool(u, v - 0.72)
              }
            })
            if (!clearBack) obj('counter', m, back - 0.65, 2.7, 0.64, d)
            break
          case 'food':
            kitchen(0.55, mid)
            obj('counter', right, mid, 0.76, long, e)
            places(count, (v) => cup(right, v))
            if (!clearBack) {
              obj('cabinet', m, back - 0.6, 2.3, 0.64, d)
              pot(width - 0.65, back - 0.55)
            }
            break
          case 'home':
            textile(width * 0.66, L * 0.65)
            obj('sofa', 0.77, mid, 0.9, Math.min(2.35, long), e)
            obj('cabinet', width - 0.54, mid, 0.52, Math.min(2.45, long), d)
            if (width >= 6.3) {
              surface(2, mid, 1.12)
              cup(2, mid + 0.12)
              book(2, mid - 0.23)
            }
            if (!clearBack) pot(0.6, back - 0.56)
            break
          case 'sleep':
            obj('bed', left, mid, width > 6 ? 1.56 : 1.17, 2.08, a)
            obj('cabinet', width - 0.57, mid, 0.64, long, d)
            obj('mat', m, mid, 0.76, Math.min(2.4, L - 1.3), e)
            if (!clearBack) obj('lamp', width - 1.46, back - 0.62, 0.36, 0.36, b)
            break
          case 'wash':
            obj('sink', 0.56, mid, 0.72, 1.18, d)
            obj('cabinet', width - 0.57, mid, 0.65, 1.56, a)
            obj('mat', m, mid, 1.45, 1.36, e)
            if (!clearBack) obj('counter', m, back - 0.62, 1.55, 0.62, b)
            break
          case 'office':
            places(count, (v) => work(left, v))
            if (width >= 6.85) places(count, (v) => work(right, v))
            else shelf(width - 0.55, mid, long)
            if (!clearBack) pot(width - 0.7, back - 0.64)
            break
          case 'meet':
            textile(width * 0.7, L * 0.72)
            for (const u of [left, right]) {
              surface(u, mid, Math.min(2.6, long))
              book(u, mid)
              for (const s of [-1, 1]) stool(u, mid + s * Math.min(1.66, long / 2 + 0.44))
            }
            break
          case 'salon':
            obj('sink', width - 0.55, mid, 0.7, 1.24, d)
            places(count, (v) => {
              obj('counter', 0.52, v, 0.63, 1.3, e)
              stool(1.46, v)
            })
            if (!clearBack) pot(width - 1, back - 0.6)
            break
          case 'studio':
            surface(left, mid, long)
            obj('poster', left, mid, 0.51, 0.77, b)
            obj('paper', left + 0.1, mid - 0.56, 0.28, 0.28, '#e8ceac')
            shelf(width - 0.54, mid, long)
            if (width > 6) stool(left + 0.81, mid)
            if (!clearBack) obj('lamp', width - 1.45, back - 0.55, 0.32, 0.32, b)
            break
          case 'store':
            for (const u of [0.62, width - 0.62])
              places(L < 5.1 ? 1 : count + 1, (v, j) => obj('crate', u, v, 0.79, 0.75, j % 2 ? a : d))
            if (width >= 7.2) shelf(2.1, mid, long)
            if (!clearBack) obj('cabinet', m, back - 0.61, 2.1, 0.63, d)
            break
          case 'repair':
            obj('counter', 0.62, mid, 0.83, long, d)
            obj('paper', 0.62, mid, 0.3, 0.44, b)
            places(count, (v, j) => obj(j % 2 ? 'crate' : 'cabinet', right, v, 0.91, 1.05, e))
            if (!clearBack) obj('sink', m, back - 0.6, 1.11, 0.65, d)
            break
          case 'gallery':
            textile(width * 0.56, L * 0.68)
            for (const u of [0.41, width - 0.41])
              places(count, (v, j) => obj('poster', u, v, 0.36, 1.05, j % 2 ? b : e))
            if (!clearBack) {
              obj('sofa', m, back - 0.72, 2.15, 0.69, d)
              pot(width - 0.56, back - 0.57)
            }
            break
          case 'garden':
            for (const u of [left, right]) places(count + 1, (v) => pot(u, v))
            if (!clearBack) obj('sink', m, back - 0.6, 1.35, 0.64, d)
            if (width >= 7.1) {
              obj('counter', 2.34, mid, 0.55, long, e)
              book(2.34, mid)
            }
            break
          case 'gym':
            for (const u of [left, right]) places(count, (v, j) => obj('mat', u, v, 0.82, 1.74, j % 2 ? e : a))
            if (!clearBack) obj('cabinet', m, back - 0.64, 2.5, 0.67, d)
            break
          case 'music':
            obj('rug', m, mid, width - 1.1, L - 1.9, a)
            obj('desk', left, mid, 0.73, 1.68, d)
            stool(right, mid)
            for (const s of [-1, 1]) obj('cabinet', right, mid + s * 0.95, 0.52, 0.54, e)
            if (!clearBack) post(...point(m, back - 0.33), 0.61, 0.38)
            break
          case 'film':
          case 'wait':
            for (const u of [left, right])
              places(count + 1, (v, j) => obj('sofa', u, v, Math.min(2, width * 0.29), 0.62, j % 2 ? a : e))
            if (!clearBack && type === 'film') obj('poster', m, back - 0.45, width * 0.67, 0.43, '#b8c8c9')
            break
          case 'desk':
            obj('counter', left, mid, 0.8, long, a)
            obj('paper', left, mid, 0.33, 0.43, b)
            obj('sofa', right, mid, 0.78, Math.min(2.22, long), d)
            if (!clearBack) obj('plant', width - 0.69, back - 0.66, 0.58, 0.58, '#4a8757')
            break
          case 'screen':
            for (const u of [left, right])
              places(count, (v, j) => {
                obj('desk', u, v, 0.72, 1.34, j % 2 ? d : a)
                stool(u + (u < m ? 0.78 : -0.78), v, e)
              })
            break
          default:
            throw Error('Tuntematon sisustus ' + type)
        }
      }
    }
    // Rivin osastot voivat olla eri levyisiä. Niille annetaan pysyvät
    // paikkatunnukset jo luonnissa. Pelkkä järjestysnumero ei ole viite.
    function row(edge, depth, from, to, list) {
      const names = list.split('|')
      const units = names.map((v) => Number(v.split('/')[0]) || 1)
      const total = units.reduce((a, b) => a + b, 0)
      let cursor = from
      names.forEach((key, i) => {
        const end = i === names.length - 1 ? to : cursor + ((to - from) * units[i]) / total
        const [address, spec] = key.split('/').at(-1).split('#')
        assert(address && spec, 'Tilan pysyvä tunnus tai kuvaus puuttuu ' + key)
        const id = edge + '-' + address
        // Syvennykset vuorottelevat näyteikkunoiden kanssa. Sivuoven
        // takahuone säilyttää koko syvyytensä.
        const inset = spec.includes('+')
          ? 0
          : Math.min(
              depth - 5.3,
              ((i + level + (edge === 'n' ? 2 : edge === 'l' ? 1 : 0)) % 3) * [0.58, 0.78, 0.85][level % 3]
            )
        const d = depth - Math.max(0, inset)
        if (edge === 'n') suite(id, 'S', cursor, 0, end, d, spec)
        if (edge === 'l') suite(id, 'E', 0, cursor, d, end, spec)
        if (edge === 'r') suite(id, 'W', w - d, cursor, w, end, spec)
        cursor = end
      })
    }
    function hall(name, y, span, depth, style) {
      zone('aula', name, c, y)
      if (style === 'atrium') {
        // Vaalea ruudukko ja neljä saareketta kehystävät aukiota.
        for (const s of [-1, 1]) {
          item('mat', c + s * 3.6, y, 0.35, 7.45, base)
          item('mat', c, y + s * 3.6, 7.45, 0.35, base)
          for (const dz of [-1.9, 1.9]) {
            const x = c + 2 * s
            table(x, y + dz, 1.7, 1.08)
            item('mat', x, y + dz, 1.53, 0.88, trim)
            item('book', x - 0.42, y + dz, 0.25, 0.3, light)
            item('book', x + 0.18, y + dz, 0.24, 0.34, base)
            plant(x + s * 0.98, y + dz + Math.sign(dz) * 0.82)
          }
        }
        for (const sign of [-1, 1]) {
          const off = sign * (span / 2 - 1)
          bench(c + off, y, true)
          for (const dz of [-2, 2]) plant(c + off, y + dz)
          for (const side of [-1, 1]) {
            const x = c + side * 2.5,
              z = y + sign * (depth / 2 - 1)
            ledge(x, z, 2.4, 0.74)
            item('book', x, z, 0.35, 0.38, light)
            lamp(x + side * 1.6, z)
          }
        }
      } else if (style === 'lobby') {
        for (const sign of [-1, 1]) {
          const x = c + sign * (span / 2 - 1.4)
          for (let j = 0; j < 3; j++) {
            const z = y + (j - 1) * 2.55
            bench(x, z)
            bench(x, z + 0.78)
          }
          lamp(x, y - 4.1)
          ledge(c + sign * 2.9, y + 5, 3.35, 0.78)
          post(c + sign * 2.9, y + 5, 0.83, 0.54)
        }
        item('mat', c, y, 1.75, depth, base)
      } else if (style === 'reading') {
        for (const sign of [-1, 1]) {
          const x = c + sign * (span / 2 - 1)
          item('shelf', x, y, 0.52, depth - 2.4, wood)
          for (const dz of [-1.85, 1.85]) {
            const u = c + sign * 2.9
            table(u, y + dz, 1.55, 1)
            item('book', u, y + dz, 0.31, 0.4, light)
            for (const s of [-1, 1]) item('chair', u, y + dz + s * 0.95, 0.56, 0.54, base)
          }
          lamp(x, y - depth / 2 + 0.53)
          plant(x, y + depth / 2 - 0.56)
        }
      } else if (style === 'bistro') {
        for (const side of [-1, 1]) {
          for (let i = -1; i <= 1; i++) {
            const x = c + side * (i === 0 ? 5.1 : 2.85),
              z = y + 3.35 * i
            rug(x, z, 3.05, 2.8, i === 0 ? trim : base)
            table(x, z, 1.56, 0.91)
            for (const s of [-1, 1]) {
              item('chair', x, z + s * 0.94, 0.5, 0.55, trim)
              item('cup', x + s * 0.38, z, 0.14, 0.14, light)
            }
          }
          plant(c + side * 5.3, y - 3.4)
          lamp(c + side * 5.3, y + 3.4)
        }
      } else if (style === 'bridge') {
        for (const side of [-1, 1]) {
          const x = c + side * 3
          wall(x, y - 4, x, y + 4)
          pane(x, y, 0.2, 7.6)
          bench(x + side * 0.87, y, true)
          for (const dz of [-4.6, 4.6]) lamp(x, y + dz)
        }
        rug(c, y, 3.8, 8.1)
      } else if (style === 'stage') {
        rug(c, y - 1.05, Math.min(span, 9), 4.8)
        for (const sign of [-1, 1]) {
          const x = c + sign * (span / 2 - 1.25)
          item('cabinet', x, y - 3, 0.83, 0.81, wood)
          lamp(x, y - 1.85)
          for (let j = 0; j < 3; j++) bench(c + sign * 2.25, y + j * 1.3)
        }
      } else if (style === 'winter') {
        for (const sign of [-1, 1]) {
          const x = c + sign * 3.6
          for (let i = -3; i <= 3; i++) plant(x + sign * Math.cos(i * 0.7), y + i * 1.28)
          bench(c + sign * 2.3, y, true)
          for (const dz of [-4.5, 4.5]) lamp(c + sign * 2.1, y + dz)
        }
      } else if (style === 'market') {
        for (const sign of [-1, 1]) {
          const x = c + sign * 3.6
          for (const dz of [-2.35, 2.35]) {
            ledge(x, y + dz, 3.28, 0.8)
            item('crate', x + sign * 1.19, y + dz + 1.04, 0.75, 0.75, trim)
            item('paper', x, y + dz, 0.34, 0.3, light)
            lamp(x - sign * 1.62, y + dz - 0.86)
          }
        }
      } else {
        const offset = span / 2 - 0.54
        rug(c, y, Math.min(3.25, span - 2), Math.min(depth, 3.6))
        if (style === 'quiet') {
          seat(c - offset, y, 0.78, 2.16)
          plant(c + offset, y - 0.87)
          lamp(c + offset, y + 0.62)
        } else if (style === 'counter') {
          ledge(c + offset, y, 0.72, 2.15)
          item('paper', c + offset, y, 0.3, 0.42, light)
          bench(c - offset, y, true)
        } else if (style === 'art') {
          for (const s of [-1, 1]) {
            item('poster', c + s * offset, y, 0.45, 1.46, trim)
            lamp(c + s * offset, y + s * 1.19)
          }
        } else if (style === 'loft') {
          for (const s of [-1, 1]) {
            const x = c + s * offset
            table(x, y, 0.66, 1.58)
            item('book', x, y, 0.3, 0.32, light)
          }
        } else if (style === 'green') {
          for (const s of [-1, 1]) for (const z of [-0.8, 0.8]) plant(c + s * offset, y + z)
        } else if (style === 'rail') {
          for (const s of [-1, 1]) bench(c + s * offset, y + s * 0.6, true)
        } else throw Error(style)
      }
    }
    const [top, left, right, offset, north, west, east, mode, promenade, extras] = design
    if (top) row('n', top, 0, w, north)
    const y0 = top ? top + offset : 0
    row('l', left, y0, h, west)
    row('r', right, y0, h, east)
    const span = w - 2 * Math.max(left, right)
    const y = (y0 + h - 8) / 2
    assert(span >= 7.6 && y - 1.6 > top && y + 1.8 < h - 7, r.id)
    hall(promenade, y, span - 3.5, h - y0 - 10, mode)
    if (top) {
      for (let sign of [-1, 1]) {
        const u = c + sign * (c - 1.3)
        if (level % 2) lamp(u, top + offset * 0.48)
        else plant(u, top + offset * 0.48)
      }
    } else pane(c, 0.2, 3.4, 0.18)
    if (extras)
      extras({
        c,
        w,
        h,
        item,
        suite,
        wall,
        lamp,
        pane,
        plant,
        seat,
        table,
        zone,
        rug,
        bench,
        ledge,
        post,
        base,
        light,
        trim,
        wood
      })
    // Saman seinän jakavien tilojen yhteiset osuudet piirretään kerran.
    const byLine = new Map()
    for (const [a, b, x, z] of r.walls) {
      const key = a === x ? 'x' + x : 'z' + z
      const pair = a === x ? [b, z] : [a, x]
      if (!byLine.has(key)) byLine.set(key, [])
      byLine.get(key).push(pair.sort((l, r) => l - r))
    }
    r.walls = []
    for (const [key, lines] of byLine) {
      const merged = []
      for (const [a, b] of lines.sort((l, r) => l[0] - r[0])) {
        const last = merged.at(-1)
        if (!last || last[1] < a) merged.push([a, b])
        else last[1] = Math.max(last[1], b)
      }
      const p = Number(key.slice(1))
      for (const [a, b] of merged) wall(...(key[0] === 'x' ? [p, a, p, b] : [a, p, b, p]))
    }
    rooms.push(r)
  }
}

// Forumin viisi erilaista kauppakäytävää. Yksittäiset liikkeet, niiden
// sivuhuoneet ja nimet ovat peliä varten kirjoitettuja.
building('forum', 'Forum', [49.6, 246.8], 40, 40, [
  [
    'katu',
    'Lasipiha',
    'tile',
    'teal',
    [
      10,
      10,
      10,
      3.6,
      'kivikello#shop:Kivikello:amber+repair:Kellosepän pöytä|1.4/kirjapuoti#books:Kirjapuoti:plum+store:Kirjakärryt|kukkakioski#garden:Kukkakioski:moss|teetiski#cafe:Teetiski:sand',
      'kenkapuoti#shop:Kenkäpuoti:clay+tailor:Sovitusnurkka|infopiste#desk:Infopiste:ice|paahtimo#food:Paahtimo:amber',
      'lehtikioski#books:Lehtikioski:sand|paperikauppa#shop:Paperikauppa:plum+studio:Kalligrafiahuone|parturi#salon:Parturi:teal',
      'atrium',
      'Lasipiha',
      ({ c, w, h, pane, post, bench, zone }) => {
        for (const x of [14, 26]) {
          bench(x, h - 3, true)
          pane(x, h - 0.21, 2.35, 0.2)
          post(x, 11, 0.84, 0.55)
        }
        zone('kaari', 'Kaaren kohtaamispiste', c, 11.85)
      }
    ]
  ],
  [
    'kangas',
    'Kangaskuja',
    'wood',
    'plum',
    [
      8,
      11.5,
      10,
      4.4,
      '1.3/retkipuoti#shop:Retkipuoti:moss|hattuhuone#tailor:Hattuhuone|peilisali#shop:Peilisali:teal|1.5/kalustenayttely#home:Kalustenäyttely:sand',
      'ompelimo#tailor:Ompelimo:amber+store:Lankalaatikot|asustepiste#shop:Asustepiste|salonki#tailor:Salonki+home:Sovitushuone:ice',
      'neulepuoti#tailor:Neulepuoti+studio:Värinäytteet|suutari#repair:Suutari:clay|sadetakkinurkka#shop:Sadetakkinurkka:ice|kampaamo#salon:Kampaamo',
      'bridge',
      'Lasinen ylikulku',
      ({ suite, zone, post }) => {
        suite('laikku', 'S', 15, 9.75, 25, 16.2, 'tailor:Kangassaari:moss')
        zone('laikun-takana', 'Pieni välikkö', 20, 8.9)
        post(21.5, 17, 0.9, 0.51)
      }
    ]
  ],
  [
    'maku',
    'Makutori',
    'tile',
    'clay',
    [
      10.2,
      9.6,
      8,
      3.4,
      'soppakeittio#food:Soppakeittiö+store:Maustekaappi|1.6/talvipoyta#cafe:Talvipöytä:teal|paistopiste#food:Paistopiste|jaatelopuoti#cafe:Jäätelöpuoti:plum|teekauppa#shop:Teekauppa:moss',
      'uunipiste#food:Uunipiste+wash:Tiskinurkka|pikkupoydat#cafe:Pikkupöydät:sand|yrttihuone#garden:Yrttihuone:moss',
      'ruokalistat#desk:Ruokalistat|pannubaari#cafe:Pannubaari:amber|lehtisohvat#home:Lehtisohvat:ice',
      'bistro',
      'Ruokasali',
      ({ c, wall, plant, bench, zone }) => {
        for (const s of [-1, 1]) {
          wall(c + 5.5 * s, 30, c + 5.5 * s, 35)
          bench(c + 6.3 * s, 32.5, true)
          plant(c + 6.35 * s, 30.6)
        }
        zone('parvi', 'Istumaparvi', 27.9, 33)
      }
    ]
  ],
  [
    'kuva',
    'Kuvapasaasi',
    'carpet',
    'ink',
    [
      7,
      8.4,
      11,
      3.2,
      '1.5/julkisten-veistosten-sali#gallery:Julkisten veistosten sali:ice|kuuntelukoppi#music:Kuuntelukoppi|pieni-katsomo#film:Pieni katsomo:plum|pelihuone#screen:Pelihuone|albumit#books:Albumit:sand',
      'grafiikkapaja#studio:Grafiikkapaja:plum|aanilevyt#books:Äänilevyt:teal|kino#film:Kino|konekokeilu#screen:Konekokeilu',
      'vaihtuva-nayttely#gallery:Vaihtuva näyttely+studio:Kehystämö:amber|kamerat#shop:Kamerat+store:Pimiö|kuulokesali#music:Kuulokesali',
      'stage',
      'Pieni näyttämö',
      ({ suite, zone, wall, post }) => {
        suite('elokuva', 'E', 11, 27.5, 16.5, 36, 'shop:Elokuvapuoti:clay')
        wall(23.9, 28.6, 23.9, 35.2)
        post(24.25, 31.6, 0.35, 0.9)
        zone('julisteet', 'Julistekuja', 25.7, 31)
      }
    ]
  ],
  [
    'latva',
    'Viherterassi',
    'concrete',
    'moss',
    [
      11,
      9,
      10.5,
      3,
      'taimipoydat#garden:Taimipöydät+wash:Kasteluhuone|1.6/venyttelysali#gym:Venyttelysali:plum|leposoppi#home:Leposoppi:ice+books:Lukualkovi|sitruunakahvila#cafe:Sitruunakahvila:amber',
      'hiuspaja#salon:Hiuspaja|pesupiste#wash:Pesupiste:teal|syysmyymala#garden:Syysmyymälä',
      'kasvikuvitus#studio:Kasvikuvitus+store:Kuivaushuone|talvihuone#home:Talvihuone:sand|ruukkupuoti#shop:Ruukkupuoti:clay',
      'winter',
      'Talvipuutarha',
      ({ plant, table, zone, item }) => {
        for (let i = 0; i < 5; i++) plant(12 + i * 3.6, 15.2)
        table(13, 31, 1.5, 2.5)
        item('cup', 13, 31, 0.16, 0.16, '#f9dda1')
        zone('pensas', 'Pensasaidan pää', 11, 16)
      }
    ]
  ]
])

// Matkakeskuksen tunnelma syntyy tiilenväreistä, kylmästä lasista,
// penkkiriveistä sekä valon ja vapaiden aulatilojen vaihtelusta.
building('matkakeskus', 'Matkakeskus', [383.5, 307.5], 40, 36, [
  [
    'halli',
    'Tiilihalli',
    'tile',
    'clay',
    [
      7,
      8,
      9,
      4,
      'lippupalvelu#desk:Lippupalvelu:ice|matkaneuvonta#desk:Matkaneuvonta|1.5/asemakahvila#cafe:Asemakahvila:amber|lehtitiski#shop:Lehtitiski|matkalukemista#books:Matkalukemista:teal',
      'paatypenkit#wait:Päätypenkit:ice|matkavarusteet#shop:Matkavarusteet|kahvikeittio#food:Kahvikeittiö',
      'pesupiste#wash:Pesupiste|perhetila#home:Perhetila:amber|pakettipalvelu#desk:Pakettipalvelu:ice',
      'lobby',
      'Pyöreä odotushalli',
      ({ c, wall, pane, post, plant, zone, base, item }) => {
        for (const s of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            const x = c + s * (2.5 + 2 * i),
              z = 11 + 0.38 * i * i
            pane(x, z, 1.88, 0.23)
            item('mat', x, z + 0.28, 1.87, 0.19, base)
          }
          post(c + s * 1.21, 9.29, 1.67, 0.75)
          wall(c + s * 4.7, 28, c + s * 6.7, 30)
          plant(c + s * 6.2, 31)
        }
        zone('aikanaytto', 'Aikataulutaulujen alla', 20, 10.6)
      }
    ]
  ],
  [
    'silta',
    'Sininen galleria',
    'concrete',
    'ice',
    [
      9.8,
      9.6,
      10.3,
      3.4,
      '1.4/matkakuvia#gallery:Matkakuvia|karttahyllyt#books:Karttahyllyt:amber+studio:Piirtopöytä|pienoismallit#gallery:Pienoismallit:teal+store:Kehykset|hiljainen-nurkka#home:Hiljainen nurkka',
      'lasikahvila#cafe:Lasikahvila:sand|matkamuistot#shop:Matkamuistot:clay+repair:Kaiverruspaja|lepotila#wait:Lepotila',
      'lukuparvi#wait:Lukuparvi|viherseinama#garden:Viherseinämä:moss|vaatenaulakko#shop:Vaatenaulakko:plum+tailor:Pukukoppi',
      'bridge',
      'Lasigalleria',
      ({ c, lamp, bench, pane, zone }) => {
        for (const s of [-1, 1]) {
          pane(c + s * 6.25, 30, 0.22, 5)
          bench(c + s * 5.4, 30, true)
          lamp(c + s * 5.4, 27.95)
        }
        zone('valopaa', 'Gallerian pääty', 20, 12)
      }
    ]
  ],
  [
    'ravintola',
    'Iltaravintola',
    'wood',
    'amber',
    [
      8.2,
      10,
      10,
      3.1,
      'lammin-keittio#food:Lämmin keittiö|leipomo#food:Leipomo:clay|aamupalapoydat#cafe:Aamupalapöydät|1.45/kabinetti#meet:Kabinetti:plum',
      'varaustiski#desk:Varaustiski:teal|kylmatiski#food:Kylmätiski+store:Tarjoiluvarasto|ikkunapoydat#cafe:Ikkunapöydät',
      'musiikkisyvennys#music:Musiikkisyvennys|sohvaryhma#home:Sohvaryhmä:ice|pannukahvila#cafe:Pannukahvila',
      'bistro',
      'Ravintolasali',
      ({ c, zone, plant, ledge, post }) => {
        for (const s of [-1, 1]) {
          ledge(c + 4.5 * s, 26, 3.2, 0.81)
          plant(c + 6.55 * s, 26)
          post(c + 4.5 * s, 26, 0.6, 0.34)
        }
        zone('tarjoilu', 'Tarjoilupöydät', 24, 27.6)
      }
    ]
  ],
  [
    'parvi',
    'Kaupunkiparvi',
    'carpet',
    'teal',
    [
      10,
      10,
      9.5,
      3.4,
      'huonetoimisto#office:Huonetoimisto+store:Mapit|1.4/neuvottelusali#meet:Neuvottelusali:amber|opastepaja#studio:Opastepaja:clay+gallery:Värimallit|vuokratoimisto#office:Vuokratoimisto:ice',
      'vastaanotto#desk:Vastaanotto|tyopisteet#office:Työpisteet|taukohuone#home:Taukohuone:amber',
      'kasikirjasto#books:Käsikirjasto:ink+store:Lehtikokoelma|tyohuone#office:Työhuone|pienryhma#meet:Pienryhmä',
      'reading',
      'Lukuparvi',
      ({ zone, wall, seat, plant }) => {
        for (const x of [14, 26]) {
          wall(x - 1.8, 28, x + 1.8, 28)
          seat(x, 29, 2.1, 0.82)
          plant(x, 30.6)
        }
        zone('ikkunat', 'Nurkkaikkuna', 26, 33)
      }
    ]
  ]
])

// Yksilölliset asuin-, työ-, palvelu- ja vapaa-ajan tilat.
// Pohjoissiipi ja sen edessä oleva poikkikäytävä ovat valinnaisia.
// Syvyydet, jaot ja aulan kalustus valitaan kerroksittain.
building('kangas', 'Kangastalo', [105.2, 123.7], 32, 30, [
  [
    'puoti',
    'Kangasmyymälä',
    'wood',
    'plum',
    [
      7,
      10,
      8,
      3,
      'mallikappaleet#tailor:Mallikappaleet|pakat#shop:Pakat|tilaustiski#desk:Tilaustiski',
      'nauhat#shop:Nauhat:teal+store:Rullat|poytaliinat#tailor:Pöytäliinat',
      'verhot#tailor:Verhot|napit#shop:Napit:amber|varikartat#books:Värikartat',
      'loft',
      'Kangaspöydät'
    ]
  ],
  [
    'kutomo',
    'Kutomo',
    'concrete',
    'clay',
    [
      0,
      9,
      10,
      0,
      '',
      'luomapuut#studio:Luomapuut|valineet#repair:Välineet|loimivarasto#store:Loimivarasto',
      'mallisto#tailor:Mallisto+studio:Painopöytä|suunnittelutiimi#meet:Suunnittelutiimi|varipesu#wash:Väripesu',
      'rail',
      'Kutomokäytävä'
    ]
  ],
  [
    'kerho',
    'Käsityökerho',
    'carpet',
    'moss',
    [
      10,
      7,
      9,
      3,
      'ohjekirjasto#books:Ohjekirjasto+store:Lehtikotelot|kerhohuone#meet:Kerhohuone|kaavoitus#studio:Kaavoitus',
      'keittokomero#food:Keittokomero|taukokulma#home:Taukokulma',
      'pistopoydat#tailor:Pistopöydät|kuvakudos#gallery:Kuvakudos',
      'art',
      'Kudosnäyttely'
    ]
  ]
])
building('kehra', 'Kehrän kortteli', [-199.7, 217.3], 26, 24, [
  [
    'arkadi',
    'Arkadi',
    'tile',
    'teal',
    [
      6,
      7,
      8,
      2.6,
      'talopalvelu#desk:Talopalvelu|pesuaineet#shop:Pesuaineet|kenkahuolto#repair:Kenkähuolto',
      'pyykkitupa#wash:Pyykkitupa|kuivaustila#store:Kuivaustila',
      'yhteishuone#home:Yhteishuone|keittio#food:Keittiö',
      'green',
      'Talvipuutarha'
    ]
  ],
  [
    'etela',
    'Eteläkoti',
    'wood',
    'sand',
    [
      0,
      8,
      6,
      0,
      '',
      'olohuone#home:Olohuone|ruokailukeittio#food:Ruokailukeittiö',
      'alkovi#sleep:Alkovi|kylpyhuone#wash:Kylpyhuone|kotityopoyta#studio:Kotityöpöytä',
      'quiet',
      'Lukusoppi'
    ]
  ],
  [
    'pohjoinen',
    'Pohjoiskoti',
    'carpet',
    'ice',
    [
      6.6,
      6.3,
      7.4,
      2.8,
      'sininen-huone#sleep:Sininen huone|keltainen-huone#sleep:Keltainen huone:amber',
      'avokeittio#food:Avokeittiö|oleskelu#home:Oleskelu',
      'pesuhuone#wash:Pesuhuone|kirjahyllyt#books:Kirjahyllyt',
      'loft',
      'Eteispöytä'
    ]
  ],
  [
    'ullakko',
    'Ullakkokoti',
    'wood',
    'clay',
    [
      7.1,
      8.6,
      8,
      2.5,
      'telineet#studio:Telineet|grafiikka#gallery:Grafiikka|viherikkuna#garden:Viherikkuna',
      'makuutila#sleep:Makuutila|oleskelu#home:Oleskelu',
      'keittio#food:Keittiö|suihku#wash:Suihku',
      'art',
      'Kuvaseinä'
    ]
  ]
])
building('messu', 'Lutakon näyttelytalo', [490, 553.7], 38, 35, [
  [
    'tori',
    'Messuaukio',
    'concrete',
    'amber',
    [
      9.5,
      10.5,
      9,
      4,
      'neuvonta#desk:Neuvonta|kirjat#shop:Kirjat+store:Pakkaukset|julisteita#gallery:Julisteita|rakennuspoyta#repair:Rakennuspöytä',
      'viherosasto#garden:Viherosasto|vapaa-aika#shop:Vapaa-aika|asut#tailor:Asut',
      'kioski#food:Kioski|taukokahvila#cafe:Taukokahvila|odotus#wait:Odotus',
      'market',
      'Myyntisaarekkeet'
    ]
  ],
  [
    'naytos',
    'Katsomot',
    'carpet',
    'ink',
    [
      6.5,
      8,
      9,
      3,
      'kuuntelu#screen:Kuuntelu|aanipiste#music:Äänipiste|koekatselu#film:Koekatselu',
      'violetti-sali#film:Violetti sali|odotuspenkit#wait:Odotuspenkit|sininen-sali#film:Sininen sali:ice',
      'soittoaula#home:Soittoaula|vaatesailytys#desk:Vaatesäilytys|ohjelmalehdet#shop:Ohjelmalehdet',
      'stage',
      'Estradi'
    ]
  ],
  [
    'hovi',
    'Kokouspiha',
    'tile',
    'teal',
    [
      10,
      10,
      10,
      3,
      'valosali#meet:Valosali|kaarisali#meet:Kaarisali|kirjoittamo#office:Kirjoittamo+store:Kansiot',
      'tulostus#office:Tulostus|vihrea-sali#meet:Vihreä sali:moss|ilmoittautuminen#desk:Ilmoittautuminen',
      'kokouskahvi#cafe:Kokouskahvi|kasikirjasto#books:Käsikirjasto+home:Vetäytymistila',
      'atrium',
      'Valopiha'
    ]
  ]
])
building('laituri', 'Sataman majatalo', [753.1, 913.8], 31, 27, [
  [
    'aula',
    'Vastaanotto',
    'tile',
    'ice',
    [
      6,
      8.4,
      9,
      3.2,
      'vastaanotto#desk:Vastaanotto|aamiainen#food:Aamiainen|ruokasali#cafe:Ruokasali',
      'matkalaukut#store:Matkalaukut|oleskelu#home:Oleskelu',
      'pesula#wash:Pesula|kartat#shop:Kartat',
      'counter',
      'Avainpöytä'
    ]
  ],
  [
    'satama',
    'Satamasiipi',
    'wood',
    'amber',
    [
      0,
      10,
      8,
      0,
      '',
      'hunajahuone#sleep:Hunajahuone+wash:Hunajan pesutila|kaarnahuone#sleep:Kaarnahuone+wash:Kaarnan pesutila',
      'tv-huone#home:Tv-huone|kivenharmaa#sleep:Kivenharmaa:ice|ruoko#sleep:Ruoko:moss',
      'quiet',
      'Sohvanurkka'
    ]
  ],
  [
    'selka',
    'Selkäsiipi',
    'carpet',
    'teal',
    [
      6.5,
      9.8,
      10,
      2.7,
      'pouta#sleep:Pouta|yhteinen-olohuone#home:Yhteinen olohuone|sumu#sleep:Sumu:ice',
      'usva#sleep:Usva+wash:Usvan pesutila|pilvi#sleep:Pilvi',
      'sade#sleep:Sade|tuuli#sleep:Tuuli+wash:Tuulen pesutila',
      'rail',
      'Lukunurkka'
    ]
  ],
  [
    'katto',
    'Kattosalonki',
    'wood',
    'moss',
    [
      8,
      7.6,
      8.2,
      3,
      'yrttiseina#garden:Yrttiseinä|teehuone#cafe:Teehuone|kasvipesu#wash:Kasvipesu',
      'majakanvalo#home:Majakanvalo|retkikirjat#books:Retkikirjat',
      'vesivarit#gallery:Vesivärit|aurinkohuone#meet:Aurinkohuone',
      'winter',
      'Viherkuja'
    ]
  ]
])
building('linja', 'Linjatalo', [266.6, 186], 30, 27, [
  [
    'asiakas',
    'Asiakassali',
    'tile',
    'ice',
    [
      6,
      9,
      8,
      3,
      'palvelu#desk:Palvelu|odotusaula#wait:Odotusaula|kopiopalvelu#desk:Kopiopalvelu',
      'tyopisteet#office:Työpisteet|esitteet#books:Esitteet',
      'asiakashuone#meet:Asiakashuone|kasienpesu#wash:Käsienpesu',
      'rail',
      'Jonotila'
    ]
  ],
  [
    'piirto',
    'Piirtämö',
    'wood',
    'teal',
    [
      0,
      10,
      9,
      0,
      '',
      'varipoydat#studio:Väripöydät+store:Paperit|taitto#office:Taitto|luonnokset#gallery:Luonnokset',
      'poytaryhma#meet:Pöytäryhmä|mallit#studio:Mallit|suunnittelu#screen:Suunnittelu',
      'art',
      'Julistekäytävä'
    ]
  ],
  [
    'toimi',
    'Toimistokerros',
    'carpet',
    'ink',
    [
      7,
      7.6,
      7.4,
      2.6,
      'kokous#meet:Kokous|avotoimisto#office:Avotoimisto|arkistohyllyt#books:Arkistohyllyt',
      'toimistosiipi#office:Toimistosiipi|hiljainen-tila#home:Hiljainen tila',
      'taukokeittio#food:Taukokeittiö|lasihuone#office:Lasihuone',
      'loft',
      'Seisomapöydät'
    ]
  ]
])
building('kaari', 'Kaaren korttelisali', [-391.9, 168.8], 25, 23, [
  [
    'liike',
    'Liikuntastudio',
    'concrete',
    'moss',
    [
      5.7,
      7.5,
      6.2,
      2.5,
      'jooga#gym:Jooga|venyttely#gym:Venyttely:plum|pesuhuone#wash:Pesuhuone',
      'ilmoittautuminen#desk:Ilmoittautuminen|valineet#shop:Välineet',
      'pukutila#salon:Pukutila|matot#store:Matot',
      'green',
      'Viheraula'
    ]
  ],
  [
    'valo',
    'Valosali',
    'wood',
    'ice',
    [
      0,
      6.3,
      8,
      0,
      '',
      'tanssipiste#music:Tanssipiste|peilisali#gym:Peilisali|pesupiste#wash:Pesupiste',
      'lepohuone#home:Lepohuone|harjoitus#gym:Harjoitus',
      'quiet',
      'Ikkunapenkki'
    ]
  ]
])
building('virta', 'Virtatalo', [376.1, 70.8], 29, 28, [
  [
    'laite',
    'Laitehuolto',
    'concrete',
    'clay',
    [
      7,
      10,
      7,
      2.9,
      'vastaanotto#desk:Vastaanotto|kaiuttimet#repair:Kaiuttimet|varaosat#shop:Varaosat',
      'huoltopoyta#repair:Huoltopöytä+store:Ruuvilaatikot|tietokoneet#screen:Tietokoneet',
      'laatikkorivisto#store:Laatikkorivistö|kellot#repair:Kellot|noutopiste#desk:Noutopiste',
      'counter',
      'Työstötila'
    ]
  ],
  [
    'aani',
    'Äänipaja',
    'carpet',
    'ink',
    [
      0,
      9.8,
      10.1,
      0,
      '',
      'kitara#music:Kitara|lyomasoittimet#music:Lyömäsoittimet|pesuallas#wash:Pesuallas',
      'nuottitelineet#studio:Nuottitelineet+store:Kotelot|miksaus#screen:Miksaus|levahdys#home:Levähdys',
      'rail',
      'Kuuntelupisteet'
    ]
  ]
])
building('elokuva', 'Kino Sointu', [-138.1, 580.9], 38, 31, [
  [
    'liput',
    'Lippuhalli',
    'tile',
    'plum',
    [
      8,
      9,
      8,
      3,
      'kassa#desk:Kassa|makeiskioski#shop:Makeiskioski|ensi-illat#gallery:Ensi-illat|odotus#home:Odotus',
      'teatterikahvila#cafe:Teatterikahvila|keittio#food:Keittiö',
      'vaatetiski#desk:Vaatetiski|trailerihuone#film:Trailerihuone',
      'atrium',
      'Lipuntarkastusaula'
    ]
  ],
  [
    'salit',
    'Elokuvasalit',
    'carpet',
    'ink',
    [
      5.6,
      10,
      10,
      2.8,
      'elokuvakirjat#books:Elokuvakirjat|kuulokkeet#music:Kuulokkeet|pesutila#wash:Pesutila',
      'paasali#film:Pääsali|aulajulisteet#gallery:Aulajulisteet',
      'sininen-sali#film:Sininen sali:ice|kultasali#film:Kultasali:amber',
      'stage',
      'Keskikatsomo'
    ]
  ],
  [
    'klubi',
    'Elokuvakerho',
    'wood',
    'sand',
    [
      0,
      8,
      11,
      0,
      '',
      'keskustelu#meet:Keskustelu|klubisohvat#home:Klubisohvat|lehdet#books:Lehdet',
      'kamerat#gallery:Kamerat+repair:Huolto|leikkaus#screen:Leikkaus|kuuntelu#music:Kuuntelu',
      'reading',
      'Lehtisali'
    ]
  ]
])
building('porras', 'Rinneasunnot', [-488.4, 509.4], 25, 22, [
  [
    'paja',
    'Pyörätupa',
    'concrete',
    'teal',
    [
      0,
      8,
      7.8,
      0,
      '',
      'pyorapenkki#repair:Pyöräpenkki|varaosat#shop:Varaosat|pesupaikka#wash:Pesupaikka',
      'laatikot#store:Laatikot|talokerho#home:Talokerho',
      'art',
      'Kuvakäytävä'
    ]
  ],
  [
    'parveke',
    'Parvekekoti',
    'wood',
    'moss',
    [
      5.5,
      6,
      7,
      2.8,
      'viherparveke#garden:Viherparveke|makuuhuone#sleep:Makuuhuone|pesuhuone#wash:Pesuhuone',
      'olohuone#home:Olohuone|keittio#food:Keittiö',
      'tyonurkka#studio:Työnurkka|lukutila#books:Lukutila',
      'quiet',
      'Eteinen'
    ]
  ],
  [
    'kulma',
    'Kulmakoti',
    'wood',
    'amber',
    [
      6.3,
      8.2,
      6,
      2.4,
      'paamakuuhuone#sleep:Päämakuuhuone|ruokailuhuone#home:Ruokailuhuone',
      'pesutila#wash:Pesutila|pikkukamari#sleep:Pikkukamari',
      'keittokomero#food:Keittokomero|soittotila#music:Soittotila',
      'green',
      'Kukkapöydät'
    ]
  ]
])
building('silmu', 'Silmun puutarhapuoti', [-269, 623.1], 32, 28, [
  [
    'taimi',
    'Taimitori',
    'tile',
    'moss',
    [
      7,
      8,
      8,
      3,
      'siemenet#shop:Siemenet|ruukut#garden:Ruukut|leikkokukat#garden:Leikkokukat|tilaus#desk:Tilaus',
      'yrttipoydat#garden:Yrttipöydät|multasakit#store:Multasäkit',
      'ruukutuspoyta#repair:Ruukutuspöytä|vesipiste#wash:Vesipiste',
      'winter',
      'Viherholvi'
    ]
  ],
  [
    'salonki',
    'Kukkasalonki',
    'wood',
    'plum',
    [
      6.6,
      9.6,
      7,
      3.4,
      'kahvisali#cafe:Kahvisali|sidonta#studio:Sidonta|kuivakukat#gallery:Kuivakukat',
      'kasvihuone#garden:Kasvihuone+store:Ruukkuvarasto|myymala#shop:Myymälä',
      'kurssitila#meet:Kurssitila|lukunurkka#home:Lukunurkka',
      'loft',
      'Maljakkopöydät'
    ]
  ]
])
building('vaneri', 'Vaneriverstas', [-554.9, 755.6], 31, 26, [
  [
    'saha',
    'Puutyösali',
    'concrete',
    'sand',
    [
      0,
      10.5,
      10,
      0,
      '',
      'viilaus#repair:Viilaus+store:Viilut|hionta#repair:Hionta|noutopoyta#desk:Noutopöytä',
      'piirto#studio:Piirto|sovitus#repair:Sovitus|pesupiste#wash:Pesupiste',
      'counter',
      'Puupöydät'
    ]
  ],
  [
    'malli',
    'Mallihuoneet',
    'wood',
    'clay',
    [
      7.1,
      9,
      8.3,
      3,
      'olohuonemalli#home:Olohuonemalli|vuodemalli#sleep:Vuodemalli|kalusteet#shop:Kalusteet',
      'neuvottelu#meet:Neuvottelu|pintamallit#studio:Pintamallit',
      'kuvastot#books:Kuvastot|toimisto#office:Toimisto',
      'art',
      'Vaneriseinä'
    ]
  ]
])
building('klinikka', 'Valon hyvinvointitalo', [-286.2, 395.8], 29, 28, [
  [
    'aula',
    'Odotus',
    'tile',
    'teal',
    [
      6.4,
      8.4,
      8,
      3.2,
      'palvelutiski#desk:Palvelutiski|odotuspenkit#wait:Odotuspenkit|kasienpesu#wash:Käsienpesu',
      'jalkahoito#salon:Jalkahoito|kasienhoito#salon:Käsienhoito',
      'leposali#home:Leposali|tuotepuoti#shop:Tuotepuoti|vesipiste#wash:Vesipiste',
      'rail',
      'Ikkuna-aula'
    ]
  ],
  [
    'liike',
    'Liiketerapia',
    'wood',
    'ice',
    [
      0,
      10,
      8,
      0,
      '',
      'harjoittelu#gym:Harjoittelu+store:Apuvälineet|tyohuone#office:Työhuone|taukotila#home:Taukotila',
      'matot#gym:Matot|tutkimustuoli#salon:Tutkimustuoli|pesu#wash:Pesu',
      'green',
      'Viherpenkki'
    ]
  ],
  [
    'arki',
    'Arjen ohjaus',
    'carpet',
    'moss',
    [
      7,
      9,
      7.5,
      2.6,
      'ryhmatila#meet:Ryhmätila|toimisto#office:Toimisto|kasityot#studio:Käsityöt',
      'opetuskeittio#food:Opetuskeittiö|kotimalli#home:Kotimalli',
      'lukulaituri#books:Lukulaituri|keskustelu#meet:Keskustelu',
      'quiet',
      'Aulan sohva'
    ]
  ]
])

building('lyhty', 'Lyhdyn asuntola', [766.3, 183.7], 25, 25, [
  [
    'sisa',
    'Yhteistupa',
    'tile',
    'amber',
    [
      6,
      7.5,
      6,
      2.5,
      'ilmoitustaulu#desk:Ilmoitustaulu|kirjanvaihto#books:Kirjanvaihto|pyykkitupa#wash:Pyykkitupa',
      'iso-keittio#food:Iso keittiö|ruokailu#cafe:Ruokailu',
      'tv-huone#home:Tv-huone|venytystila#gym:Venytystila',
      'green',
      'Kasvihuoneen eteinen'
    ]
  ],
  [
    'yksiot',
    'Pienet yksiöt',
    'wood',
    'clay',
    [
      0,
      7,
      8,
      0,
      '',
      'haapa#sleep:Haapa|keittio#food:Keittiö|kylpyhuone#wash:Kylpyhuone',
      'paju#sleep:Paju|oleskelu#home:Oleskelu|raita#sleep:Raita',
      'loft',
      'Työpisteet'
    ]
  ],
  [
    'solu',
    'Solukoti',
    'wood',
    'teal',
    [
      5.3,
      7.4,
      8.4,
      2.8,
      'sohvanurkka#home:Sohvanurkka|kuusi#sleep:Kuusi|koivu#sleep:Koivu:sand',
      'manty#sleep:Mänty|pesutila#wash:Pesutila',
      'ruokapoyta#food:Ruokapöytä|ompelupoyta#studio:Ompelupöytä',
      'quiet',
      'Yhteiseteinen'
    ]
  ],
  [
    'parvi',
    'Parviasunto',
    'carpet',
    'plum',
    [
      6.2,
      6,
      7,
      2.5,
      'piirtohuone#studio:Piirtohuone|kammari#sleep:Kammari',
      'pesuhuone#wash:Pesuhuone|keittio#food:Keittiö',
      'olohuone#home:Olohuone|levysoitin#music:Levysoitin',
      'art',
      'Piirroskäytävä'
    ]
  ]
])
building('satama', 'Sataman varikko', [337.1, 650], 32, 27, [
  [
    'tyo',
    'Melaverstas',
    'concrete',
    'teal',
    [
      0,
      10,
      10,
      0,
      '',
      'hoylapenkit#repair:Höyläpenkit|kahvamallit#studio:Kahvamallit|lakkalaatikot#store:Lakkalaatikot',
      'pesuallas#wash:Pesuallas|melat#repair:Melat+store:Kiinnikkeet|varaustiski#desk:Varaustiski',
      'loft',
      'Työsaarekkeet'
    ]
  ],
  [
    'klubi',
    'Melontakerho',
    'wood',
    'ice',
    [
      7.3,
      9,
      8,
      2.9,
      'retkikuvat#gallery:Retkikuvat|kerhotupa#home:Kerhotupa|vesistokirjat#books:Vesistökirjat',
      'kurssihuone#meet:Kurssihuone|varusteet#shop:Varusteet',
      'verryttely#gym:Verryttely|pesupaikka#wash:Pesupaikka',
      'art',
      'Viirikuja'
    ]
  ]
])
building('tori', 'Yötori', [-14.7, 496.9], 35, 31, [
  [
    'halli',
    'Kauppahalli',
    'tile',
    'clay',
    [
      9.5,
      9.5,
      9.5,
      3.5,
      'leipatiski#food:Leipätiski|mausteet#shop:Mausteet+store:Pussit|kalakauppa#food:Kalakauppa|vihannekset#garden:Vihannekset',
      'juustot#shop:Juustot|kahvi#cafe:Kahvi',
      'tee#shop:Tee|kastikkeet#food:Kastikkeet|keitto#cafe:Keitto',
      'market',
      'Toripöydät'
    ]
  ],
  [
    'koulu',
    'Ruokakoulu',
    'wood',
    'amber',
    [
      6.6,
      8,
      8,
      3,
      'leivonta#food:Leivonta|kasviskeittio#food:Kasviskeittiö:moss|astiahuolto#wash:Astiahuolto',
      'opetus#meet:Opetus|keittokirjat#books:Keittokirjat',
      'teesali#cafe:Teesali|kattaus#studio:Kattaus',
      'bistro',
      'Maistelupöydät'
    ]
  ]
])
building('ateljee', 'Iltavalon talo', [509.7, 43.2], 29, 25, [
  [
    'taide',
    'Piirustuskoulu',
    'concrete',
    'sand',
    [
      5.4,
      6,
      8.4,
      3.2,
      'kipsimallit#gallery:Kipsimallit|hiilisali#studio:Hiilisali|vesivarit#studio:Vesivärit:ice',
      'sivellinpesu#wash:Sivellinpesu|mallikuva-arkisto#books:Mallikuva-arkisto',
      'taidevalineet#shop:Taidevälineet|kehysvarasto#store:Kehysvarasto',
      'art',
      'Opiskelijagalleria'
    ]
  ],
  [
    'koti',
    'Ateljeekoti',
    'wood',
    'moss',
    [
      0,
      10.2,
      8.4,
      0,
      '',
      'kammari#sleep:Kammari+wash:Pieni kylpyhuone|maalaussali#studio:Maalaussali',
      'keittio#food:Keittiö|olohuone#home:Olohuone|kasviseina#garden:Kasviseinä',
      'green',
      'Vihereteinen'
    ]
  ],
  [
    'katto',
    'Kattoikkunat',
    'wood',
    'ice',
    [
      7.3,
      7.2,
      7.3,
      3,
      'sininen-galleria#gallery:Sininen galleria|vaalea-galleria#gallery:Vaalea galleria:sand',
      'puupiirrokset#studio:Puupiirrokset|grafiikka#studio:Grafiikka',
      'kahvipoydat#cafe:Kahvipöydät|katselusoppi#home:Katselusoppi',
      'quiet',
      'Parven sohva'
    ]
  ]
])
building('keila', 'Nuottikellari', [727, 490.7], 30, 31, [
  [
    'soitto',
    'Soittimet',
    'wood',
    'amber',
    [
      7,
      10,
      8,
      3,
      'puhaltimet#music:Puhaltimet|kielet#shop:Kielet|soitinkorjaus#repair:Soitinkorjaus|nouto#desk:Nouto',
      'kitarat#shop:Kitarat+store:Kotelot|kokeiluhuone#music:Kokeiluhuone|nuotit#books:Nuotit',
      'kuuntelu#screen:Kuuntelu|laitteet#shop:Laitteet|koskettimet#music:Koskettimet',
      'art',
      'Julistekäytävä'
    ]
  ],
  [
    'sali',
    'Konserttisali',
    'carpet',
    'plum',
    [
      6.5,
      7,
      7.6,
      3,
      'harjoitus#music:Harjoitus|pienryhma#music:Pienryhmä|lepo#home:Lepo',
      'vaatesailytys#desk:Vaatesäilytys|valiaika#cafe:Väliaika',
      'levynkannet#gallery:Levynkannet|kuuntelukatsomo#film:Kuuntelukatsomo',
      'stage',
      'Kamarilava'
    ]
  ]
])
building('tarra', 'Pieni toimitus', [858.2, 253.1], 24, 24, [
  [
    'jakelu',
    'Jakelupiste',
    'concrete',
    'ink',
    [
      0,
      7.5,
      6.6,
      0,
      '',
      'laatikot#store:Laatikot|osoitepalvelu#desk:Osoitepalvelu|lajittelu#repair:Lajittelu',
      'paivan-lehdet#books:Päivän lehdet|tilaukset#office:Tilaukset',
      'counter',
      'Tiskit'
    ]
  ],
  [
    'lehti',
    'Lehtitoimitus',
    'carpet',
    'ice',
    [
      6,
      7,
      7.4,
      2.6,
      'kirjoitus#office:Kirjoitus|ideahuone#meet:Ideahuone|kuvat#screen:Kuvat',
      'taitto#studio:Taitto|sidotut-vuosikerrat#books:Sidotut vuosikerrat',
      'taukotila#home:Taukotila|keittio#food:Keittiö',
      'loft',
      'Lukupöydät'
    ]
  ]
])
building('lumi', 'Lumirannan talo', [799.5, 773.7], 28, 27, [
  [
    'vuokra',
    'Retkivuokraamo',
    'tile',
    'ice',
    [
      7,
      7.2,
      9.8,
      3,
      'ajanvaraus#desk:Ajanvaraus|retkivarusteet#shop:Retkivarusteet|retkikartasto#books:Retkikartasto',
      'jalkineet#repair:Jalkineet|pukutila#salon:Pukutila',
      'reput#store:Reput+repair:Paikkaukset|kuivaushuone#wash:Kuivaushuone',
      'rail',
      'Sovituspenkit'
    ]
  ],
  [
    'talvi',
    'Talviurheiluseura',
    'wood',
    'teal',
    [
      0,
      8,
      8,
      0,
      '',
      'kuntosali#gym:Kuntosali|pukuhuone#wash:Pukuhuone|mitalit#gallery:Mitalit',
      'kurssisali#meet:Kurssisali|kerhotupa#home:Kerhotupa|kahvipannu#food:Kahvipannu',
      'quiet',
      'Ikkunaeteinen'
    ]
  ],
  [
    'kesa',
    'Kesäkoti',
    'wood',
    'sand',
    [
      5.5,
      8.3,
      7.9,
      3.1,
      'kukkahuone#garden:Kukkahuone|olohuone#home:Olohuone|makuutila#sleep:Makuutila',
      'aamiaiskeittio#food:Aamiaiskeittiö|suihku#wash:Suihku',
      'vierassoppi#sleep:Vierassoppi|maalaustila#studio:Maalaustila',
      'green',
      'Aamunurkka'
    ]
  ]
])
building('kamera', 'Kuvan talo', [-277, 880.9], 36, 31, [
  [
    'valokuva',
    'Valokuvapalvelu',
    'tile',
    'teal',
    [
      8.5,
      9.6,
      7.4,
      2.7,
      'kamerat#shop:Kamerat|kuvapiste#studio:Kuvapiste|tilaus#desk:Tilaus|objektiivit#repair:Objektiivit',
      'kuvaamo#studio:Kuvaamo+store:Taustakankaat|tulostuspiste#screen:Tulostuspiste',
      'albumit#books:Albumit|aula#wait:Aula|vedokset#gallery:Vedokset',
      'rail',
      'Asiakaspenkit'
    ]
  ],
  [
    'galleria',
    'Suuri galleria',
    'concrete',
    'clay',
    [
      7,
      7.2,
      8.6,
      3.1,
      'kuvat-jarvelta#gallery:Kuvat järveltä|kaupunkisarja#gallery:Kaupunkisarja|muotokuvat#gallery:Muotokuvat',
      'kuvitukset#gallery:Kuvitukset|heijastukset#film:Heijastukset',
      'yokuvat#gallery:Yökuvat|kahvilapoydat#cafe:Kahvilapöydät',
      'bridge',
      'Kuvakäytävä'
    ]
  ],
  [
    'tyo',
    'Kuvatoimisto',
    'carpet',
    'moss',
    [
      7.3,
      8,
      8,
      3,
      'kuvavalinnat#meet:Kuvavalinnat|kuvankasittely#screen:Kuvankäsittely|toimitus#office:Toimitus',
      'painopoyta#studio:Painopöytä|kokoelmat#books:Kokoelmat',
      'asiakastyo#office:Asiakastyö|taukonurkka#home:Taukonurkka',
      'reading',
      'Katselupöydät'
    ]
  ]
])
building('lanka', 'Langan pää', [-531.9, 994.3], 23, 23, [
  [
    'kauppa',
    'Käsityöliike',
    'wood',
    'plum',
    [
      6,
      6.5,
      6.5,
      2.4,
      'langat#shop:Langat|nauhat#shop:Nauhat|ohjeet#books:Ohjeet',
      'vaatteet#tailor:Vaatteet|kirjonta#studio:Kirjonta',
      'ompeleiden-korjaus#repair:Ompeleiden korjaus|kankaat#store:Kankaat',
      'quiet',
      'Ohjesohva'
    ]
  ]
])
building('kansi', 'Lehtikansi', [848.9, 639.5], 24, 21, [
  [
    'kulma',
    'Lehtikahvila',
    'tile',
    'amber',
    [
      0,
      7.5,
      7,
      0,
      '',
      'ulkomaat#books:Ulkomaat|sarjat#books:Sarjat|paivan-lehti#shop:Päivän lehti',
      'kahvi#food:Kahvi|lukupoydat#cafe:Lukupöydät',
      'rail',
      'Lukupenkit'
    ]
  ]
])
building('torni', 'Luhtitalo', [-84.3, 705.6], 26, 24, [
  [
    'pohja',
    'Talopesula',
    'tile',
    'teal',
    [
      5.8,
      6.3,
      7.5,
      3,
      'pyykki#wash:Pyykki|mankeli#tailor:Mankeli|pyykkikorit#store:Pyykkikorit',
      'yhteistiski#desk:Yhteistiski|korjaushuone#repair:Korjaushuone',
      'yhteissali#gym:Yhteissali|taukotupa#home:Taukotupa',
      'counter',
      'Viikkauspöytä'
    ]
  ],
  [
    'iso',
    'Perhekoti',
    'wood',
    'amber',
    [
      6,
      7.8,
      8,
      2.7,
      'kammari#sleep:Kammari|vihrea-huone#sleep:Vihreä huone:moss|alkovi#sleep:Alkovi',
      'keittio#food:Keittiö|olohuone#home:Olohuone',
      'kylpyhuone#wash:Kylpyhuone|kirjanurkka#books:Kirjanurkka',
      'loft',
      'Eteispöydät'
    ]
  ],
  [
    'pieni',
    'Kahtia jaettu koti',
    'wood',
    'ice',
    [
      0,
      8.3,
      7.5,
      0,
      '',
      'lansihuone#sleep:Länsihuone|keittio#food:Keittiö|pesuhuone#wash:Pesuhuone',
      'itahuone#sleep:Itähuone|tyohuone#studio:Työhuone|olohuone#home:Olohuone',
      'quiet',
      'Yhteinen eteinen'
    ]
  ],
  [
    'ylin',
    'Ullakko',
    'concrete',
    'ink',
    [
      7.3,
      9,
      8,
      2.5,
      'matkalaatikot#store:Matkalaatikot|kalusteet#store:Kalusteet|vanhat-kirjat#books:Vanhat kirjat',
      'puuverstas#repair:Puuverstas|vinttikomero#store:Vinttikomero',
      'kehykset#gallery:Kehykset|tyopoyta#studio:Työpöytä',
      'art',
      'Taulukuja'
    ]
  ]
])
building('ilta', 'Iltakoulu', [-390.7, 531.5], 32, 29, [
  [
    'tyopaja',
    'Avoin työpaja',
    'concrete',
    'clay',
    [
      7,
      10,
      10,
      3,
      'puupoydat#repair:Puupöydät|metalli#repair:Metalli|pesu#wash:Pesu',
      'kuviointi#studio:Kuviointi+store:Maalit|kankaat#tailor:Kankaat',
      'materiaalit#shop:Materiaalit|ilmoittautuminen#desk:Ilmoittautuminen',
      'counter',
      'Näytepöydät'
    ]
  ],
  [
    'luokka',
    'Oppisalit',
    'wood',
    'sand',
    [
      6.8,
      9,
      8.2,
      3.3,
      'kielikurssi#meet:Kielikurssi|lukusali#books:Lukusali|tietokoneluokka#screen:Tietokoneluokka',
      'opettajanhuone#office:Opettajanhuone|keittokomero#food:Keittokomero',
      'kuvaopetus#studio:Kuvaopetus|musiikki#music:Musiikki',
      'loft',
      'Ryhmätyö'
    ]
  ],
  [
    'liike',
    'Ilmaisusali',
    'carpet',
    'plum',
    [
      5.7,
      7.4,
      7.3,
      2.8,
      'liikesali#gym:Liikesali|saestys#music:Säestys|pukuhuone#salon:Pukuhuone',
      'lavastekuvat#gallery:Lavastekuvat|klubisohva#home:Klubisohva',
      'puvusto#tailor:Puvusto|pesuhuone#wash:Pesuhuone',
      'stage',
      'Pieni katsomo'
    ]
  ]
])
const data = { schema: 1, id: 'jyv-sisat12', city: 'jyv', rooms }
const file = path.join(__dirname, 'sisat.json')
const json = JSON.stringify(data) + '\n'
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(file, 'utf8'), json)
else fs.writeFileSync(file, json)
console.log(
  'Rakennuksia',
  new Set(rooms.map((r) => r.buildingId)).size,
  'tasoja',
  rooms.length,
  'paikkoja',
  rooms.reduce((sum, r) => sum + r.zones.length, 0),
  'esineitä ja pintoja',
  rooms.reduce((sum, r) => sum + r.items.length, 0),
  'tavua',
  Buffer.byteLength(json)
)
