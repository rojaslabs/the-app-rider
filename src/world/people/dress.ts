import type { Loft, Point, Ring, Row } from '../../core/shapes/loft'
import type { Look } from '../folk'
import { build, drawArms, drawLegs, drawNeck, drawSkirt, drawTop, slice } from './body'
import { fabric, shade, tailor, type Tailor } from './cloth'
import { skull, type Head } from './head'

const chest = 1, cream = '#f3ead6'
type Outer = (y: number) => ReturnType<typeof slice>

// A piece laid over the front of the clothes: bibs and aprons. Each row gives a height and how far it
// goes around, in radians.
function panel(body: Loft, over: Outer, rows: readonly (readonly [y: number, around: number])[], color: string, details?: (t: Tailor) => void) {
  const high = rows[0]![0], low = rows.at(-1)![0], n = 23
  const page = body.page(120, 112, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, high, low), dark = shade(color, .62)
    fabric(t, color, undefined, color)
    t.fade(low, low + .2, dark, .26)
    for (const [a, b, c, d] of [[-1.7, high - .1, -1.5, low + .05], [1.4, high - .16, 1.6, low + .04], [-.5, 1.0, -.7, low + .1]] as const) t.line([[a, b], [c, d]], dark, 3.5, .2)
    brush.strokeStyle = shade(color, .7)
    brush.globalAlpha = .7
    brush.setLineDash([4, 3])
    brush.strokeRect(4, 4, wide - 8, tall - 8)
    brush.setLineDash([])
    brush.globalAlpha = 1
    details?.(t)
  })
  const line = (y: number, around: number, lift: number, v: number, crease = false): Row => {
    const { at, w, d } = over(y), [front, back] = d as readonly [number, number]
    const e = 2 / 2.25
    return {
      grip: y > 1.12 ? chest : y > .94 ? [0, chest, (y - .94) / .18] : 0, v, ...crease ? { crease } : {},
      points: Array.from({ length: n }, (_, k) => {
        const f = k / (n - 1) * 2 - 1, a = f * around, edge = Math.abs(f) > .99 ? -.012 : 0, z = Math.cos(a), c = Math.sin(a)
        return [Math.sign(c) * Math.abs(c) ** e * (w + lift + edge), y, at[2] + Math.sign(z) * Math.abs(z) ** e * ((z > 0 ? front : back) + lift + edge)] as Point
      }),
    }
  }
  const list = rows.flatMap(([y, around], i) => {
    const next = rows[i + 1]
    if (!next) return [line(y, around, .015, 1)]
    const steps = Math.max(1, Math.round((y - next[0]) / .03))
    return Array.from({ length: steps }, (_, k) => { const t = k / steps, h = y + (next[0] - y) * t; return line(h, around + (next[1] - around) * t, .015, (high - h) / (high - low)) })
  })
  body.skin([line(high - .012, rows[0]![1], -.002, 0), line(high, rows[0]![1], .014, 0, true), ...list, line(low + .002, rows.at(-1)![1], -.004, 1)].map((row, i, all) => i === all.length - 2 ? { ...row, crease: true } : row), { page, open: true })
}
// A flat ribbon along some points, lying on the body: straps, belts and ties.
function ribbon(body: Loft, points: readonly Point[], wide: number, color: string, grip = chest, thick = .004) {
  body.rings(points.map((at, i): Ring => {
    const a = points[Math.max(0, i - 1)]!, b = points[Math.min(points.length - 1, i + 1)]!
    return { at, axis: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: wide, d: thick, n: 4 }
  }), { color, grip, sides: 6 })
}
// The same, by angle around the body and height, following whatever is worn there.
function strap(body: Loft, over: Outer, path: readonly (readonly [angle: number, y: number])[], wide: number, color: string, lift = .005) {
  const n = 20, e = 2 / 2.25
  ribbon(body, Array.from({ length: n + 1 }, (_, i) => {
    const f = i / n * (path.length - 1), k = Math.min(path.length - 2, Math.floor(f)), t = f - k, a = path[k]![0] + (path[k + 1]![0] - path[k]![0]) * t, y = path[k]![1] + (path[k + 1]![1] - path[k]![1]) * t
    const { at, w, d } = over(y), [front, back] = d as readonly [number, number], s = Math.sin(a), c = Math.cos(a)
    return [Math.sign(s) * Math.abs(s) ** e * (w + lift), y, at[2] + Math.sign(c) * Math.abs(c) ** e * ((c > 0 ? front : back) + lift)] as Point
  }), wide, color)
}
function wire(body: Loft, points: readonly Point[], thick: number, color: string, grip: number, sides = 4) {
  body.rings(points.map((at, i): Ring => {
    const a = points[Math.max(0, i - 1)]!, b = points[Math.min(points.length - 1, i + 1)]!
    return { at, axis: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: thick, d: thick }
  }), { color, grip, sides })
}
// Folded collars: a stand around the neck and two points that lie on the chest.
function collar(body: Loft, color: string, { size = 1, gap = .2, high = 1.47, loose = 0 } = {}) {
  const n = 19, tone = (p: Point) => p[1] < 1.445 ? 1 : .94
  const line = (put: (a: number, front: number) => readonly [r: number, y: number], crease = false): Row => ({
    grip: chest, ...crease ? { crease } : {},
    points: Array.from({ length: n }, (_, k) => {
      const a = gap + k / (n - 1) * (Math.PI * 2 - 2 * gap), front = Math.max(0, Math.cos(a)), [r, y] = put(a, front)
      return [Math.sin(a) * r * 1.02, y, Math.cos(a) * r - .008] as Point
    }),
  })
  body.skin([
    line(() => [.058 + loose, high - .045]), line((_, f) => [.0575 + loose, high - .002 - f * .012]), line((_, f) => [.0615 + loose, high + .002 - f * .012], true),
    line((_, f) => [.077 + loose + .006 * size, high - .02 - f * .018]), line((_, f) => [.09 + loose + .012 * size + f ** 3 * .004 * size, high - .032 * size - f ** 5 * .036 * size], true), line((_, f) => [.084 + loose + .012 * size + f ** 3 * .004 * size, high - .034 * size - f ** 5 * .036 * size]),
  ], { color, tone, open: true })
}

const pocket = (t: Tailor, a: number, y: number, wide: number, tall: number, color: string, flap?: string) => {
  const dark = shade(color, .5)
  t.patch([[a - wide, y], [a + wide, y], [a + wide * .96, y - tall], [a - wide * .96, y - tall]], shade(color, .93))
  t.line([[a - wide, y], [a - wide * .96, y - tall], [a + wide * .96, y - tall], [a + wide, y]], dark, 1.5, .75)
  if (flap) { t.patch([[a - wide * 1.08, y + .012], [a + wide * 1.08, y + .012], [a + wide * 1.05, y - tall * .32], [a - wide * 1.05, y - tall * .32]], flap); t.line([[a - wide * 1.05, y - tall * .34], [a + wide * 1.05, y - tall * .34]], dark, 1.6, .7) }
  else t.line([[a - wide, y], [a + wide, y]], dark, 1.8, .8)
}

export function dress(body: Loft, head: Head, look: Look) {
  const { skin, top: [kind, main, second = cream], bottom: [lower, below], pattern, apron, belt } = look, b = build(look)
  const skirted = lower === 'skirt' || lower === 'dress', overalls = kind === 'overalls', long = kind === 'coat'
  const color = lower === 'dress' && !long ? below : main
  const tucked = look.tucked ?? (skirted || !!belt), dark = shade(color, .5)

  // The trunk. Under a waistcoat or a coat only the collar of what is below shows.
  const loose = { shirt: .008, tee: .009, sweater: .017, coat: .024, vest: .02, overalls: .008 }[kind]
  const hem = long ? skirted ? .9 : .8 : kind === 'sweater' ? skirted ? .95 : .9 : overalls || tucked ? .93 : .86, flare = long ? .014 : tucked || kind === 'sweater' ? 0 : .012
  const buttons = (t: Tailor, a: number, tint: string, from = 1.4) => { for (let y = from; y > hem + .03; y -= .075) t.patch(Array.from({ length: 8 }, (_, i) => [a + Math.cos(i * .785) * .055, y + Math.sin(i * .785) * .007]), tint) }
  const neck = kind === 'tee' ? 1.434 : kind === 'vest' ? 1.428 : 1.445
  const shirtTop = { color, second, ...pattern && pattern !== 'buttons' ? { pattern } : kind === 'sweater' ? { pattern: 'knit' as const } : {}, loose, hem, flare, neck }
  drawNeck(body, skin, .1)
  if (kind === 'vest') drawTop(body, b, { color: second, second: shade(second, .85), loose: .007, hem: .95, neck: 1.445, details: t => { t.line([[0, 1.5], [0, .9]], shade(second, .6), 1.4, .6); buttons(t, .05, shade(second, .6)) } })
  drawTop(body, b, { ...shirtTop, details: t => {
    if (kind === 'shirt' || (lower === 'dress' && !long)) {
      if (kind === 'shirt') { t.line([[-.1, 1.5], [-.1, hem]], dark, 1.3, .7); t.line([[.1, 1.5], [.1, hem]], dark, 1.1, .5); buttons(t, 0, shade(color, 1.5, cream)); pocket(t, .62, 1.29, .24, .075, color) }
      t.band(hem + .02, hem, dark, .25)
    }
    if (kind === 'tee' && lower !== 'dress') { t.band(1.5, 1.41, shade(second, .97), pattern ? 1 : .0); t.line([[-3.2, hem + .018], [3.2, hem + .018]], dark, 1.1, .5) }
    if (kind === 'sweater') {
      for (const [from, to] of [[1.5, 1.42], [hem + .055, hem]] as const) { t.band(from, to, shade(color, .84)); for (let a = -3.1; a < 3.1; a += .13) t.line([[a, from], [a, to]], dark, 1.1, .45) }
      if (pattern === 'buttons') { t.line([[0, 1.5], [0, hem]], dark, 2, .9); buttons(t, .09, second, 1.36); pocket(t, .8, 1.04, .3, .075, color); pocket(t, -.8, 1.04, .3, .075, color) }
    }
    if (long) {
      t.patch([[-.3, 1.5], [.3, 1.5], [0, 1.27]], second)
      t.line([[-.3, 1.5], [0, 1.27], [.3, 1.5]], dark, 2, .8)
      t.line([[0, 1.27], [0, hem]], dark, 2.4, .95)
      t.line([[.13, 1.27], [.13, hem]], dark, 1.2, .5)
      buttons(t, .065, shade(look.trim ?? second, .95), 1.22)
      const flap = look.trim ?? shade(color, .84)
      for (const s of [-1, 1]) pocket(t, s * .92, 1.0, .33, .1, color, flap)
      t.line([[-3.2, 1.085], [3.2, 1.085]], dark, 1.5, .55)
      t.line([[-1.9, 1.36], [-1.2, 1.32], [1.2, 1.32], [1.9, 1.36]], dark, 1.3, .4)
    }
    if (kind === 'vest') {
      t.patch([[-.42, 1.5], [.42, 1.5], [.07, hem - .02], [-.07, hem - .02]], second)
      t.line([[0, 1.5], [0, hem]], shade(second, .6), 1.4, .7)
      buttons(t, 0, shade(second, .62))
      for (const s of [-1, 1]) { t.line([[s * .42, 1.5], [s * .07, hem - .02]], dark, 2.2, .9); if (!look.quilted) pocket(t, s * .85, 1.08, .26, .05, color) }
      if (look.quilted) for (let y = 1.34; y > hem; y -= .07) for (const s of [-1, 1]) { t.line([[s * 3.2, y], [s * (.09 + .33 * (y - hem) / .5), y - .008]], dark, 2.6, .75); t.line([[s * 3.2, y - .012], [s * (.1 + .33 * (y - hem) / .5), y - .02]], shade(color, 1.3), 3, .4) }
    }
    // What lies under a bib or an apron takes its colour, so no belly shows through.
    const under = (tint: string, around: number) => t.patch([[-.55, 1.26], [.55, 1.26], [.68, 1.12], [around, 1.05], [around, hem], [-around, hem], [-around, 1.05], [-.68, 1.12]], tint)
    if (overalls) under(second, 3.2)
    if (apron) under(apron, 1.4)
    if (look.logo) { t.patch(Array.from({ length: 16 }, (_, i) => [Math.cos(i * .3927) * .34, 1.24 + Math.sin(i * .3927) * .045]), look.logo); t.patch([[-.2, 1.225], [-.05, 1.265], [.03, 1.245], [.1, 1.26], [.22, 1.225]], color) }
  } })

  // Sleeves.
  const over = kind === 'vest' ? second : color, bare = kind === 'tee' || (lower === 'dress' && !long)
  const rolled = !bare && (look.rolled ?? (kind === 'overalls' || !!apron && !long))
  drawArms(body, look, b, skin, {
    color: over, second: kind === 'vest' ? shade(second, .85) : second, ...pattern && pattern !== 'buttons' && kind !== 'vest' ? { pattern } : {}, loose: long ? .015 : bare ? .009 : kind === 'sweater' ? .009 : .006,
    end: bare ? 3.3 : rolled ? 6.7 : 9.75, roll: rolled, ...long ? { cuff: look.trim ?? shade(color, .84) } : kind === 'sweater' ? { cuff: shade(color, .82) } : {}, ...look.patch ? { patch: look.patch } : {},
  })

  // From the waist down.
  const trousers = overalls ? second : below, jeans = overalls || look.jeans
  if (lower === 'trousers' || lower === 'shorts' || overalls) {
    const pelvis = (y: number, by = 1): Ring => { const r = slice(y, b, .003), [f, k] = r.d; return { ...r, w: r.w * by, d: [f * by, k * by], grip: y > .97 ? [0, chest, .35] : 0 } }
    body.rings([{ ...pelvis(.795, .3) }, pelvis(.8, .62), pelvis(.83, .9), pelvis(.88), pelvis(.94), pelvis(1), pelvis(1.03)], { color: trousers, sides: 16, tone: p => .8 + .2 * Math.min(1, Math.max(0, (p[1] - .8) / .12)) })
  }
  drawLegs(body, look, b, skin, {
    ...lower === 'trousers' || overalls ? { color: trousers, end: look.roll ? .135 : .075, flare: look.wideLegs ? .035 : .006 } : lower === 'shorts' ? { color: below, end: .53, flare: .022 } : { end: 1 },
    ...look.roll ? { roll: look.roll } : {}, ...jeans ? { jeans: true } : {}, ...look.socks ? { sock: look.socks } : {}, ...look.tights ? { tights: look.tights } : {},
  })
  const bell = (from: number, hemline: number, wide: number, more: number): Outer => y => { const t = Math.min(1, Math.max(0, (from - y) / (from - hemline))); const r = slice(Math.max(.86, y), b, more + wide * t ** 1.15); return { ...r, at: [0, y, r.at[2]] } }
  let outer: Outer = y => slice(Math.max(.86, y), b, loose + (y < hem ? 0 : flare * Math.max(0, 1 - (y - hem) / .26)))
  if (skirted) {
    const hemline = look.length ?? (lower === 'dress' ? .46 : .5), from = 1.03, wide = lower === 'dress' ? .085 : .075, more = lower === 'dress' ? .011 : kind === 'sweater' ? .006 : .012
    drawSkirt(body, b, { color: below, second, ...lower === 'dress' && pattern && pattern !== 'buttons' ? { pattern } : look.print ? { pattern: look.print } : {}, top: from, hem: hemline, flare: wide, loose: more, folds: look.pleats ?? .05 })
    const skirt = bell(from, hemline, wide, more)
    outer = y => y > 1.03 ? slice(y, b, loose) : skirt(y)
    if (!long && kind !== 'sweater') body.rings([1.04, 1.038, 1.005, 1.003].map((y, i) => ({ ...slice(y, b, i % 3 ? .02 : .008), crease: i % 3 > 0, grip: [0, chest, .6] as const })), { color: belt ?? shade(below, .72), sides: 22 })
  } else if (belt) {
    body.rings([1.022, 1.02, .985, .983].map((y, i) => ({ ...slice(y, b, i % 3 ? .013 : .004), crease: i % 3 > 0, grip: [0, chest, .5] as const })), { color: belt, sides: 16 })
    const { at, d } = slice(1, b, .015)
    body.rings([-.013, -.012, .012, .013].map((y, i): Ring => ({ at: [0, 1.002 + y, at[2] + d[0]], w: i % 3 ? .022 : .001, d: i % 3 ? .005 : .001, n: 6, crease: i % 3 > 0 })), { color: '#d9b25a', grip: [0, chest, .5], sides: 12 })
  }
  if (long) {
    const end = look.length ?? (skirted ? .62 : .66)
    if (skirted || look.length) drawSkirt(body, b, { color, top: 1.0, hem: end, flare: skirted ? .095 : .06, loose: .029, details: t => { t.line([[0, 1], [.04, end]], dark, 2.6, .9) } })
  }

  // Bibs, straps and aprons go over everything else.
  const worn: Outer = y => slice(y, b, loose + .004)
  const strapTo = (color: string, y: number, around: number, wide = .013) => {
    for (const m of [-1, 1]) strap(body, worn, [[m * around, y - .012], [m * .62, 1.34], [m * .9, 1.405], [m * 1.57, 1.428], [m * 2.25, 1.405], [m * 2.6, 1.3], [m * 3.2, 1.05]], wide, color)
  }
  if (overalls) {
    panel(body, y => slice(y, b, loose), [[1.27, .62], [1.13, .72], [1.075, 1.5], [1.0, 3.05], [.955, 3.05]], second, t => { pocket(t, 0, 1.22, .75, .075, second); t.line([[-3, 1.02], [3, 1.02]], '#e0a860', 1.2, .7, [3, 2]) })
    strapTo(shade(second, .92), 1.265, .55)
    body.pair(mirror => { const { at, w, d } = slice(1.255, b, loose + .024); body.ball([Math.sin(.55) * w, 1.255, at[2] + Math.cos(.55) * d[0]], .009, .009, .005, { color: '#e0b95c', grip: chest, mirror, sides: 6 }, 3) })
  }
  if (apron) {
    const low = skirted ? Math.max(.56, (look.length ?? .5) + .07) : .62, wrap: Outer = y => { const r = outer(Math.max(low, y)); return skirted ? r : { ...r, w: r.w + Math.max(0, 1 - y) * .05, d: [r.d[0] + Math.max(0, .95 - y) * .1, r.d[1]] } }
    panel(body, wrap, [[1.29, .58], [1.12, .72], [1.045, 1.45], [.96, 1.5], [low, 1.35]], apron, t => { pocket(t, .9, .93, .95, .1, apron); t.line([[-3, 1.045], [3, 1.045]], shade(apron, .55), 2, .6) })
    strapTo(shade(apron, .93), 1.285, .5, .009)
    // Tied behind.
    const { at, d } = slice(1.04, b, loose + .012), z = at[2] - d[1]
    body.rings([1.052, 1.05, 1.03, 1.028].map((y, i) => ({ ...slice(y, b, loose + (i % 3 ? .02 : .004)), crease: i % 3 > 0, grip: [0, chest, .7] as const })), { color: shade(apron, .9), sides: 22 })
    body.pair(mirror => { for (const [x, y] of [[.075, 1.075], [.045, .92]] as const) ribbon(body, [[0, 1.04, z - .008], [x * .6, (1.04 + y) / 2 + .02, z - .024], [x, y, z - .012]].map(([x, y, z]) => [mirror ? -x! : x!, y!, z!] as Point), .016, shade(apron, .95), 0, .005) })
  }

  // Around the neck.
  if (kind === 'shirt' || kind === 'vest') collar(body, kind === 'vest' ? second : color)
  if (long && !look.hood && !look.scarf) collar(body, look.trim && !look.patch ? look.trim : shade(color, .92), { size: 1.35, gap: .3, loose: .01 })
  if (long && look.hood) {
    collar(body, second, { size: .8 })
    const n = 11
    body.rings(Array.from({ length: n }, (_, i): Ring => {
      const a = .45 + i / (n - 1) * (Math.PI * 2 - .9), back = (1 - Math.cos(a)) / 2, r = .094 + .03 * back
      return { at: [Math.sin(a) * r, 1.438 + .012 * back, Math.cos(a) * r * 1.05 - .014], axis: [Math.cos(a), 0, -Math.sin(a)], w: .016 + .03 * back, d: .024 + .014 * back }
    }), { color: look.hood, grip: chest, sides: 8, tone: p => p[1] > 1.43 ? 1.05 : .82 })
  }
  if (look.scarf) {
    const wool = look.scarf, page = body.page(96, 32, (brush, wide, tall) => { brush.fillStyle = wool; brush.fillRect(0, 0, wide, tall); brush.fillStyle = shade(wool, .72); for (let x = 0; x < wide; x += 7) { brush.globalAlpha = .5; brush.fillRect(x, 0, 2, tall) } brush.globalAlpha = 1 })
    const coil = (y: number, r: number, thick: number, lean: number) => body.skin(Array.from({ length: 17 }, (_, i) => {
      const a = i / 16 * Math.PI * 2, cx = Math.sin(a), cz = Math.cos(a), h = y + lean * cx - .012 * cz
      return { grip: chest, points: Array.from({ length: 7 }, (_, k) => { const t = k / 7 * Math.PI * 2, out = r + Math.cos(t) * thick * .8; return [cx * out, h + Math.sin(t) * thick, cz * out * .98 - .006] as Point }) }
    }), { page })
    coil(1.432, .078, .026, .006)
    coil(1.468, .068, .022, -.008)
    const front = (y: number) => slice(y, b, loose + .02)
    for (const [x, end, turn] of [[.045, 1.14, .1], [.012, 1.22, -.1]] as const) {
      const rows = [1.425, 1.36, 1.28, end + .03, end].map((y): Ring => { const s = front(y); return { at: [x + turn * (1.42 - y) * .5, y, s.at[2] + s.d[0] + .004], axis: [turn, -1, 0], w: .03, d: .009, n: 3.5 } })
      body.rings(rows, { page, grip: chest, sides: 8 })
      for (let i = -2; i < 3; i++) wire(body, [[x + turn * .14 + i * .012, end, front(end).at[2] + front(end).d[0] + .004], [x + turn * .15 + i * .014, end - .028, front(end).at[2] + front(end).d[0] + .004]], .0035, shade(wool, .85), chest, 4)
    }
  }
  if (look.bag) {
    const hip = slice(.95, b, loose + .03)
    strap(body, y => slice(y, b, loose + .008), [[-1.62, .97], [-1.0, 1.08], [-.2, 1.22], [.5, 1.34], [1.0, 1.4], [1.57, 1.43], [2.2, 1.4], [2.8, 1.3], [3.7, 1.14], [4.62, .97]], .011, shade(look.bag, .8))
    const x = -hip.w - .03
    body.rings([.835, .84, .96, .985, .99].map((y, i): Ring => ({ at: [x, y, 0], w: i % 4 ? .03 : .001, d: i % 4 ? .075 : .001, n: 5, crease: i % 4 > 0 })), { color: look.bag, grip: 0, sides: 12 })
    body.rings([.905, .91, .99, .995].map((y, i): Ring => ({ at: [x - .004, y, 0], w: i % 3 ? .033 : .001, d: i % 3 ? .078 : .001, n: 5, crease: i % 3 > 0 })), { color: shade(look.bag, .82), grip: 0, sides: 12 })
    body.ball([x - .038, .925, 0], .006, .009, .012, { color: '#e0b95c', grip: 0, sides: 6 }, 3)
  }
  if (look.glasses) {
    const { place } = head, tint = look.glasses
    body.pair(mirror => {
      const spot = (x: number, y: number, z: number) => { const p = place(x, y, z); return [mirror ? -p[0] : p[0], p[1], p[2]] as Point }
      wire(body, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI * 2; return spot(.0335 + .0215 * Math.cos(a), -.0055 + .019 * Math.sin(a), .1 - .012 * Math.max(0, Math.cos(a))) }), .0024, tint, skull)
      wire(body, [spot(.055, -.002, .088), spot(.074, .004, .05), spot(.078, .004, -.006)], .0024, tint, skull)
    })
    wire(body, [place(-.012, -.002, .103), place(0, .001, .106), place(.012, -.002, .103)], .0024, tint, skull)
  }
  if (look.hat) drawHat(body, head, look.hat, look.band)
}

export type Hat = 'beret' | 'straw' | 'beanie' | 'cap' | 'kerchief' | 'bowler' | 'baker'
function drawHat(body: Loft, { place, k }: Head, [shape, felt]: readonly [Hat, string], band = shade(felt, .55)) {
  // Rings around the head: height over the eyes, depth, half width, half depth and a crisp edge.
  type Line = readonly [y: number, z: number, wide: number, deep: number, crease?: boolean]
  const tilt: Point = [.03, 1, -.06]
  const rings = (lines: readonly Line[], color: string, { sides = 18, page, tone }: { sides?: number, page?: ReturnType<Loft['page']>, tone?: (p: Point) => number } = {}) =>
    body.rings(lines.map(([y, z, w, d, crease]): Ring => ({ at: place(0, y, z), w: w * k, d: d * k, axis: tilt, ...crease ? { crease } : {} })), { color, grip: skull, sides, ...page ? { page } : {}, ...tone ? { tone } : {} })
  const weave = (color: string, step: number, slant = 0) => body.page(96, 64, (brush, wide, tall) => {
    brush.fillStyle = color
    brush.fillRect(0, 0, wide, tall)
    brush.strokeStyle = shade(color, .68)
    brush.globalAlpha = .55
    for (let i = -tall; i < wide + tall; i += step) { brush.beginPath(); brush.moveTo(i, 0); brush.lineTo(i + slant * tall, tall); brush.stroke() }
    if (slant) for (let y = 0; y < tall; y += step) { brush.beginPath(); brush.moveTo(0, y); brush.lineTo(wide, y); brush.stroke() }
    brush.globalAlpha = 1
  })
  if (shape === 'straw') {
    const page = weave(felt, 5, .5)
    rings([[.07, -.006, .07, .08], [.056, -.006, .125, .14], [.05, -.008, .175, .19], [.046, -.008, .186, .2, true], [.052, -.008, .186, .2, true], [.06, -.008, .15, .165], [.07, -.008, .07, .08]], felt, { page })
    rings([[.062, -.008, .095, .108], [.1, -.01, .092, .105], [.142, -.012, .082, .094], [.158, -.012, .07, .08], [.162, -.014, .04, .046], [.156, -.014, .001, .001]], felt, { page })
    rings([[.066, -.008, .098, .112, true], [.092, -.009, .0965, .1105, true], [.0925, -.009, .09, .1]], band)
  }
  if (shape === 'bowler') {
    rings([[.066, -.006, .07, .08], [.056, -.006, .122, .138], [.066, -.006, .136, .15], [.07, -.006, .137, .151], [.068, -.006, .13, .144], [.062, -.006, .07, .08]], felt)
    rings([[.06, -.008, .094, .108], [.11, -.01, .0925, .106], [.142, -.012, .078, .09], [.162, -.012, .05, .058], [.168, -.012, .001, .001]], felt)
    rings([[.064, -.008, .097, .1115, true], [.09, -.009, .0965, .111, true], [.0905, -.009, .09, .1]], band)
  }
  if (shape === 'beret') {
    rings([[.05, -.006, .083, .097], [.049, -.006, .0885, .1025, true], [.07, -.007, .0885, .1025, true], [.0705, -.007, .084, .098]], band)
    const lay = (y: number, x: number, z: number, w: number, d: number): Ring => ({ at: place(x, y, z), w: w * k, d: d * k, axis: [-.11, 1, -.1] })
    body.rings([lay(.056, 0, -.007, .08, .094), lay(.053, .004, -.01, .104, .115), lay(.072, .01, -.016, .121, .128), lay(.1, .012, -.02, .11, .116), lay(.12, .012, -.022, .066, .07), lay(.125, .012, -.022, .001, .001)], { color: felt, grip: skull, sides: 18 })
    body.ball(place(.013, .13, -.023), .005, .009, .005, { color: felt, grip: skull, sides: 5 }, 3)
  }
  if (shape === 'beanie') {
    const page = weave(felt, 4)
    rings([[.035, -.012, .084, .098], [.034, -.012, .091, .1055, true], [.05, -.012, .0945, .109], [.076, -.012, .092, .1065, true], [.0765, -.012, .086, .1]], band)
    rings([[.07, -.012, .0885, .103], [.105, -.013, .084, .098], [.137, -.015, .064, .076], [.155, -.017, .036, .044], [.161, -.018, .001, .001]], felt, { page })
    body.ball(place(0, .172, -.018), .021 * k, .02 * k, .021 * k, { color: cream, grip: skull }, 5)
  }
  if (shape === 'cap') {
    rings([[.05, -.01, .084, .098], [.049, -.01, .0885, .1025, true], [.08, -.01, .0895, .1035], [.112, -.012, .078, .09], [.132, -.014, .05, .058], [.14, -.014, .001, .001]], felt)
    const peak = (z: number, y: number, w: number): Ring => ({ at: place(0, y, z), w: w * k, d: .0035, axis: [0, -.22, 1], n: 3 })
    body.rings([peak(.07, .062, .076), peak(.09, .062, .0775), peak(.115, .057, .072), peak(.135, .05, .058), peak(.148, .045, .034), peak(.152, .043, .004)], { color: band, grip: skull, sides: 10 })
    body.ball(place(0, .14, -.014), .007, .005, .007, { color: band, grip: skull, sides: 6 }, 3)
  }
  if (shape === 'kerchief') {
    const page = body.page(96, 64, (brush, wide, tall) => { fabric({ brush, wide, tall }, felt, 'dots', cream, .9); brush.fillStyle = shade(felt, .6); brush.globalAlpha = .7; brush.fillRect(0, tall - 5, wide, 1.5); brush.globalAlpha = 1 })
    const line = (y: number, slope: number, w: number, d: number): Ring => ({ at: place(0, y, -.014), w: w * k, d: d * k, axis: [0, 1, -slope] })
    body.rings([line(.128, .1, .001, .001), line(.124, .14, .04, .046), line(.104, .2, .073, .083), line(.074, .3, .0885, .103), line(.045, .42, .0915, .112), { ...line(.03, .5, .0915, .117), crease: true }, line(.031, .5, .084, .106)], { page, grip: skull, sides: 18 })
    body.ball(place(0, -.036, -.118), .017, .012, .012, { color: felt, grip: skull }, 4)
    body.pair(mirror => ribbon(body, [place(mirror ? -.004 : .004, -.036, -.118), place(mirror ? -.02 : .02, -.066, -.134), place(mirror ? -.034 : .034, -.1, -.13)], .014, felt, skull))
  }
  if (shape === 'baker') {
    rings([[.05, -.008, .084, .098], [.049, -.008, .0885, .1035, true], [.112, -.008, .0915, .1065, true], [.113, -.008, .085, .1]], shade(felt, .93))
    const tone = (p: Point) => .93 + .1 * Math.sin(Math.atan2(p[0], p[2]) * 9)
    rings([[.108, -.008, .087, .102], [.128, -.01, .108, .122], [.155, -.014, .122, .134], [.182, -.016, .116, .126], [.198, -.016, .08, .086], [.202, -.016, .001, .001]], felt, { tone, sides: 20 })
  }
}
