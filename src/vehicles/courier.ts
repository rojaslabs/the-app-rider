import { fabric, shade, tailor, type Tailor } from '../core/people/cloth'
import type { Figure } from '../core/people/figure'
import { carveFace, carveHair, drawFacets, type Cut } from '../core/people/facets'
import { loft, minus, type Grip, type Loft, type Page, type Point, type Ring, type Row, type Skin } from '../core/shapes/loft'

// The courier of App Rider: a young man with short hair, jacket, jeans, gloves and a delivery pack.
// He is always on screen and seldom stands, so he is modelled apart from the neighbours, on the same
// skeleton: denser, with the creases that clothes have on somebody who rides. He faces +z.
const skin = '#eeb48d', hair = '#744637', jacket = '#e8663a', rib = '#22405a', stripe = '#fbe6bf', amber = '#ffb23f'
const denim = '#3a5d8c', sock = '#f0ead9', shoe = '#f3eddf', gum = '#b9824f', glove = '#2c3442', cloth = '#17505f', flap = '#2b8a88', pale = '#ffe9bf'
const cut: Cut = { skin, hair, eyes: '#2f8f92', jaw: 1.05, chin: 1.08, brows: 1, smile: .5, blush: 1.15, shaved: .3 }
const chest = 1
// How high above the floor the hands hold the handlebar while the arms hang.
export const grasp = .822

const bell = (x: number) => Math.exp(-x * x), wave = (x: number) => Math.sin(x * Math.PI * 2)
const spine = (y: number): Grip => y > 1.14 ? chest : y > .96 ? [0, chest, (y - .96) / .18] : 0
// A smooth way through the points of a path.
function through(path: readonly Point[], n: number): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const f = i / n * (path.length - 1), a = Math.min(path.length - 2, Math.floor(f)), t = f - a
    const [p0, p1, p2, p3] = [path[Math.max(0, a - 1)]!, path[a]!, path[a + 1]!, path[Math.min(path.length - 1, a + 2)]!]
    return [0, 1, 2].map(c => .5 * (2 * p1[c]! + (p2[c]! - p0[c]!) * t + (2 * p0[c]! - 5 * p1[c]! + 4 * p2[c]! - p3[c]!) * t * t + (3 * p1[c]! - p0[c]! - 3 * p2[c]! + p3[c]!) * t ** 3)) as unknown as Point
  })
}
// Cords, laces, piping and webbing: a flat or a round section along a path.
function cord(body: Loft, path: readonly Point[], wide: number, thick: number, color: string, grip: Grip | ((p: Point) => Grip), how: Skin = {}, section = 2) {
  body.rings(path.map((at, i): Ring => {
    const a = path[Math.max(0, i - 1)]!, b = path[Math.min(path.length - 1, i + 1)]!
    return { at, axis: minus(b, a), w: wide, d: thick, n: section, grip: typeof grip === 'function' ? grip(at) : grip }
  }), { color, sides: 5, ...how })
}

// The jacket at one height: half width, front, back and how far forward.
const trunk: readonly (readonly [y: number, w: number, front: number, back: number, z: number])[] = [
  [.93, .16, .114, .127, 0], [.975, .163, .118, .129, 0], [1.02, .172, .13, .134, 0], [1.08, .172, .133, .13, .002], [1.15, .175, .134, .127, .002], [1.22, .183, .136, .131, 0],
  [1.29, .19, .134, .136, -.003], [1.345, .186, .122, .134, -.008], [1.385, .16, .102, .122, -.012], [1.415, .122, .083, .102, -.013], [1.44, .086, .07, .084, -.012],
]
function shell(y: number, lift = 0): Ring & { d: readonly [number, number] } {
  let i = 1
  while (i < trunk.length - 1 && trunk[i]![0] < y) i++
  const [p, q] = [trunk[i - 1]!, trunk[i]!], t = Math.min(1, Math.max(0, (y - p[0]) / (q[0] - p[0]))), mix = (k: 1 | 2 | 3 | 4) => p[k] + (q[k] - p[k]) * t
  return { at: [0, y, mix(4)], w: mix(1) + lift, d: [mix(2) + lift, mix(3) + lift], n: 2.35 }
}
// A place on the jacket, by the angle around the body from the front.
function on(angle: number, y: number, lift = 0): Point {
  const { at, w, d } = shell(y, lift), s = Math.sin(angle), c = Math.cos(angle), e = 2 / 2.35
  return [Math.sign(s) * Math.abs(s) ** e * w, y, at[2] + Math.sign(c) * Math.abs(c) ** e * (c > 0 ? d[0] : d[1])]
}

function drawJacket(body: Loft) {
  const dark = shade(jacket, .55), high = 1.44, low = .975
  const page = body.page(256, 160, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, high, low)
    fabric(t, jacket, undefined, jacket)
    t.fade(high, 1.24, shade(jacket, 1.2), .3)
    t.fade(low, low + .16, dark, .35)
    for (const side of [-1, 1]) {
      const g = brush.createRadialGradient(t.X(side * 1.57), t.Y(1.22), 2, t.X(side * 1.57), t.Y(1.22), 34)
      g.addColorStop(0, `${dark}aa`); g.addColorStop(1, `${dark}00`)
      brush.fillStyle = g
      brush.fillRect(0, 0, wide, tall)
      // Panels: one seam from the armpit and another over the chest, stitched on both sides.
      for (const [a, b] of [[1.62, 1.5], [.62, .52]] as const) { t.line([[side * a, 1.33], [side * b, low]], dark, 1.1, .75); t.line([[side * a + .035, 1.33], [side * b + .035, low]], shade(jacket, 1.35), .6, .8, [2, 1.6]) }
      // Slanted pockets with a dark welt.
      t.line([[side * .78, 1.12], [side * 1.02, 1.03]], shade(jacket, .32), 2.4, .95)
      t.line([[side * .81, 1.123], [side * 1.05, 1.033]], shade(jacket, 1.4), .8, .8)
    }
    // The yoke, edged by a line that shines at night.
    t.line([[-3.2, 1.318], [-1.75, 1.33], [-1.2, 1.312], [0, 1.3], [1.2, 1.312], [1.75, 1.33], [3.2, 1.318]], stripe, 3.4)
    t.line([[-3.2, 1.306], [-1.75, 1.318], [-1.2, 1.3], [0, 1.288], [1.2, 1.3], [1.75, 1.318], [3.2, 1.306]], dark, .8, .7)
    t.line([[0, 1.5], [0, low]], shade(jacket, .3), 2.6, .95)
    for (const [a, y, b, z] of [[-1.2, 1.09, -.3, 1.065], [.3, 1.05, 1.15, 1.08], [-1.3, 1.01, -.5, 1.025], [.6, 1.0, 1.3, 1.02], [2.2, 1.02, 2.95, 1.0], [-2.9, 1.03, -2.1, 1.01], [-1.4, 1.27, -.8, 1.21], [.8, 1.2, 1.4, 1.27]] as const) t.fold(a, y, b, z, jacket, 3.6, .3)
  })
  // Bent forwards, the cloth piles up over the belly, pulls from the armpits and stays smooth behind.
  const fold = (p: Point, out: Point) => {
    const front = Math.max(0, out[2]), side = Math.abs(out[0]), back = Math.max(0, -out[2]), away = Math.min(1, Math.abs(p[0]) / .02)
    return .0052 * bell((p[1] - 1.045) / .055) * front * wave((p[1] + .05 * Math.abs(p[0])) / .036) * (.45 + .55 * away)
      + .0042 * bell((p[1] - 1.25) / .07) * side * wave((p[1] - .42 * Math.abs(p[0]) - .1 * p[2]) / .05)
      + .003 * bell((p[1] - 1.02) / .035) * back * wave((p[1] + .2 * Math.abs(p[0])) / .034)
      // Shoulder blades, and the hollow between them.
      + .006 * back * bell((p[1] - 1.27) / .06) * (bell((Math.abs(p[0]) - .085) / .04) - .5 * bell(p[0] / .03))
  }
  const put = (y: number, lift = 0, more: Partial<Ring> = {}): Ring => ({ ...shell(y, lift), grip: spine(y), v: (high - y) / (high - low), ...more })
  body.rings([put(.985, -.022), put(.976, -.012, { crease: true }), put(.977, 0), put(.99, .004), ...[1.02, 1.05, 1.08, 1.115, 1.15, 1.185, 1.22, 1.255, 1.29, 1.32, 1.345, 1.365, 1.385, 1.4, 1.415, 1.43].map(y => put(y)), put(1.44)], { page, sides: 16, fold, flat: .75 })

  // Ribbed band at the waist, and the collar standing open around the neck.
  const knit = body.page(96, 24, (brush, wide, tall) => {
    brush.fillStyle = rib
    brush.fillRect(0, 0, wide, tall)
    for (let x = 0; x < wide; x += 2.4) { brush.fillStyle = shade(rib, x % 4.8 < 2.4 ? .7 : 1.25); brush.globalAlpha = .6; brush.fillRect(x, 0, 1, tall) }
    brush.globalAlpha = .8
    brush.fillStyle = stripe
    brush.fillRect(0, tall * .42, wide, tall * .14)
    brush.globalAlpha = 1
  })
  const band = (y: number, lift: number, crease = false): Ring => ({ ...shell(y, lift), grip: 0, v: (.978 - y) / .06, ...crease ? { crease } : {} })
  body.rings([band(.98, -.006), band(.97, .001), band(.945, .002), band(.922, -.002, true), band(.921, -.011, true), band(.94, -.02)], { page: knit, sides: 32 })
  const n = 34, collar = (r: number, y: number, dip: number, crease = false): Row => ({ grip: chest, v: Math.min(1, Math.max(0, (1.5 - y) / .07)), ...crease ? { crease } : {}, points: Array.from({ length: n }, (_, k) => {
    const gap = .2 + dip * 2, a = gap + k / (n - 1) * (Math.PI * 2 - 2 * gap), front = Math.max(0, Math.cos(a)) ** 2
    return [Math.sin(a) * r * 1.04, y - front * dip * .5 + .004 * Math.cos(a), Math.cos(a) * r * (Math.cos(a) > 0 ? 1.02 : 1.08) - .008] as Point
  }) })
  body.skin([collar(.074, 1.41, .02), collar(.071, 1.44, .04), collar(.0705, 1.468, .06), collar(.073, 1.492, .09, true), collar(.068, 1.494, .09, true), collar(.0655, 1.468, .06), collar(.066, 1.43, .04)], { page: knit, open: true })

  // The zip, down to the waist, with its pull.
  const zip = through([on(0, 1.425, .002), on(0, 1.35, .002), on(0, 1.24, .002), on(0, 1.12, .004), on(0, 1.03, .005), on(0, .985, .004)], 22)
  cord(body, zip, .0062, .0024, '#c9ced2', p => spine(p[1]), {}, 3)
  cord(body, [on(0, 1.41, .006), on(.01, 1.395, .009), on(.02, 1.372, .009)], .0036, .0018, pale, chest, {}, 3)
  // A folded handkerchief pocket on the heart, with a small mountain.
  const badge = body.page(40, 40, mountain)
  body.skin([[1.252, .001], [1.25, .0035], [1.23, .004], [1.21, .004], [1.192, .0035], [1.19, .001]].map(([y, lift]): Row => ({ grip: chest, points: [.5, .44, .38, .32, .26].map(a => on(a, y!, lift)) })), { page: badge, open: true, facing: [.3, 0, 1] })
}
function mountain(brush: CanvasRenderingContext2D, wide: number, tall: number) {
  const draw = (color: string, ...points: readonly (readonly [number, number])[]) => { brush.fillStyle = color; brush.beginPath(); points.forEach(([x, y], i) => brush[i ? 'lineTo' : 'moveTo'](x * wide, y * tall)); brush.fill() }
  brush.fillStyle = pale
  brush.fillRect(0, 0, wide, tall)
  brush.fillStyle = '#6fb3ba'
  brush.fillRect(wide * .09, tall * .09, wide * .82, tall * .82)
  brush.fillStyle = amber
  brush.beginPath()
  brush.arc(wide * .68, tall * .32, wide * .11, 0, 7)
  brush.fill()
  draw('#1c4b58', [.09, .8], [.38, .28], [.6, .62], [.72, .48], [.91, .78], [.91, .91], [.09, .91])
  draw('#ffffff', [.38, .28], [.28, .46], [.36, .43], [.42, .5], [.485, .44])
}

const armPath: readonly (readonly [x: number, y: number, z: number, w: number, d: number])[] = [
  [.075, 1.362, -.013, .036, .054], [.125, 1.37, -.013, .05, .064], [.172, 1.352, -.012, .057, .067], [.201, 1.3, -.012, .0555, .064], [.211, 1.235, -.013, .051, .058], [.213, 1.165, -.014, .0465, .052],
  [.214, 1.12, -.014, .0455, .05], [.216, 1.075, -.011, .045, .05], [.219, 1, -.004, .0425, .046], [.221, .94, .002, .037, .041], [.222, .9, .005, .0325, .036],
]
function drawArm(body: Loft, mirror: boolean, page: Page, knit: Page) {
  const upper = mirror ? 3 : 5, fore = upper + 1
  const spot = (t: number, lift = 0, more: Partial<Ring> = {}): Ring => {
    const i = Math.min(armPath.length - 2, Math.floor(t)), f = t - i, a = armPath[i]!, c = armPath[i + 1]!, mix = (k: number) => a[k]! + (c[k]! - a[k]!) * f
    const before = armPath[Math.max(0, i - (f < .5 ? 1 : 0))]!, after = armPath[Math.min(armPath.length - 1, i + (f < .5 ? 1 : 2))]!
    const grip: Grip = t < 1 ? [chest, upper, t * .2] : t < 2.8 ? [chest, upper, .2 + (t - 1) / 1.8 * .8] : t < 4.7 ? upper : t < 7.3 ? [upper, fore, (t - 4.7) / 2.6] : fore
    return { at: [mix(0), mix(1), mix(2)], axis: [before[0] - after[0], before[1] - after[1], before[2] - after[2]], w: mix(3) + lift, d: mix(4) + lift, n: 2.2, grip, v: t / 10, ...more }
  }
  // Deep creases in the bend of the elbow, which spread and fade around it, and cloth gathered at the cuff.
  const fold = (p: Point, out: Point) => {
    const inner = Math.max(0, out[2] + .15), y = p[1]
    return -.0095 * bell((y - 1.115) / .036) * inner * (.55 + .45 * wave((y + .012 * out[0]) / .027))
      + .0052 * bell((y - 1.12) / .075) * Math.abs(out[0]) * wave((y + .03 * out[2]) / .042)
      + .004 * bell((y - 1.26) / .05) * wave((y + .055 * out[0] - .02 * out[2]) / .052)
      + .005 * bell((y - .95) / .042) * wave((y + .014 * out[2] + .006 * out[0]) / .029)
      + .006 * bell((y - 1.115) / .03) * Math.max(0, -out[2]) // the elbow itself
  }
  body.rings([...Array.from({ length: 20 }, (_, i) => spot(i * .5)), spot(9.75), spot(10, .002), spot(10, -.004, { crease: true })], { mirror, page, sides: 10, fold, flat: .7 })
  const wrist = (y: number, r: number, crease = false): Ring => ({ at: [.222, y, .007], w: r, d: r * 1.12, n: 2.2, grip: fore, v: (.905 - y) / .034, ...crease ? { crease } : {} })
  body.rings([wrist(.906, .0285), wrist(.9, .032), wrist(.885, .031), wrist(.873, .029, true), wrist(.872, .024)], { mirror, page: knit, sides: 12 })
  drawFist(body, mirror, fore)
}
// Closed around the handlebar, knuckles to the front, in a glove without fingertips.
function drawFist(body: Loft, mirror: boolean, grip: number) {
  const out = .222, how = { mirror, grip, sides: 10 } satisfies Skin, warm = shade(skin, .97, '#e2553f', .14)
  const part = (x: number, y: number, z: number, w: number, d: number): Ring => ({ at: [out + x, y, z], w, d, n: 2.8 })
  body.rings([part(0, .89, .007, .0225, .0225), part(0, .876, .009, .025, .022), part(-.001, .86, .014, .034, .0215), part(-.001, .845, .02, .0405, .0215), part(0, .83, .025, .0425, .021), part(0, .818, .027, .041, .017), part(0, .812, .025, .034, .009)], { ...how, color: glove, tone: p => p[1] > .868 ? 1.25 : 1 })
  body.rings([part(0, .884, .0085, .0262, .0245), part(0, .8835, .0085, .0275, .0258), part(0, .873, .0105, .0285, .0255), part(0, .8725, .0105, .026, .0235)], { ...how, color: amber })
  for (const [i, long] of [.9, 1, .97, .84].entries()) {
    const x = out + (i - 1.5) * .0208, r = .0112 - (i === 3 ? .001 : 0), reach = .0278 * (.9 + .1 * long)
    const bend = (a: number, lift = 0): Point => [x + (i - 1.5) * -.0012 * a, grasp - .001 + Math.cos(a) * (reach + lift) * (a > 2 ? .93 : 1), .009 + Math.sin(a) * (reach + lift)]
    const finger = (from: number, to: number, n: number, fat: number, tip: boolean) => Array.from({ length: n + 1 }, (_, k): Ring => {
      const a = from + (to - from) * k / n, end = tip && k > n - 2 ? k === n ? .25 : .82 : 1, joint = 1 + .09 * bell((a - 1.75) / .22) + .07 * bell((a - 3.1) / .22)
      return { at: bend(a), axis: [0, Math.sin(a), -Math.cos(a)], w: r * fat * end * joint, d: r * fat * end * joint * .96 }
    })
    // The knuckle and the first joint wear the glove; the rest is bare.
    body.rings(finger(1.75, 1.75 + 2.75 * long, 9, 1, true), { ...how, color: warm, sides: 7, tone: p => p[1] < grasp - .018 ? .84 : 1 })
    body.rings([...finger(.25, 1.95, 6, 1.13, false), { ...finger(1.95, 1.96, 1, 1.02, false)[1]! }], { ...how, color: glove, sides: 7, tone: p => p[1] > grasp + .024 ? 1.35 : 1 })
  }
  const thumb = through([[-.02, .872, -.002], [-.0375, .853, -.011], [-.037, .83, -.024], [-.022, .812, -.029], [-.004, .803, -.025]], 10)
  for (const [from, to, fat, color] of [[0, 5, 1.12, glove], [4, 10, 1, warm]] as const) body.rings(thumb.slice(from, to + 1).map(([x, y, z], i, all): Ring => {
    const a = all[Math.max(0, i - 1)]!, c = all[Math.min(all.length - 1, i + 1)]!, r = (.0122 - .0002 * (from + i)) * fat * (from + i === 10 ? .35 : from + i === 9 ? .85 : 1)
    return { at: [out + x, y, z], axis: [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w: r, d: r * .94 }
  }), { ...how, color, sides: 8 })
}

const legPath: readonly (readonly [x: number, y: number, z: number, w: number, front: number, back: number])[] = [
  [.066, .95, 0, .08, .092, .104], [.08, .88, 0, .088, .098, .108], [.088, .8, .002, .087, .097, .1], [.091, .7, .004, .079, .09, .088], [.093, .6, .006, .069, .08, .076], [.095, .53, .006, .062, .074, .068], [.096, .49, .005, .0605, .073, .065], [.097, .44, 0, .059, .067, .068],
  [.098, .36, -.007, .0575, .061, .073], [.098, .28, -.01, .053, .057, .067], [.098, .2, -.01, .0475, .053, .057], [.098, .15, -.009, .0465, .052, .054],
]
function drawLeg(body: Loft, mirror: boolean, page: Page, inside: Page) {
  const thigh = mirror ? 7 : 9, shin = thigh + 1, foot = mirror ? 11 : 12
  const spot = (y: number, lift = 0, more: Partial<Ring> = {}): Ring => {
    let i = 1
    while (i < legPath.length - 1 && legPath[i]![1] > y) i++
    const a = legPath[i - 1]!, c = legPath[i]!, t = Math.min(1, Math.max(0, (a[1] - y) / (a[1] - c[1]))), mix = (k: 0 | 2 | 3 | 4 | 5) => a[k] + (c[k] - a[k]) * t
    const grip: Grip = y > .92 ? [0, thigh, .45] : y > .8 ? [0, thigh, .45 + (.92 - y) / .12 * .55] : y > .57 ? thigh : y > .41 ? [thigh, shin, (.57 - y) / .16] : shin
    return { at: [mix(0), y, mix(2)], w: mix(3) + lift, d: [mix(4) + lift, mix(5) + lift], n: 2.2, grip, v: (.96 - y) / .82, ...more }
  }
  const fold = (p: Point, out: Point) => {
    const y = p[1], front = Math.max(0, out[2]), back = Math.max(0, -out[2]), side = Math.abs(out[0])
    // The lap, the hollow of the knee, the kneecap, and the denim that rests on the shoe.
    return -.007 * bell((y - .895) / .035) * front * (.5 + .5 * wave((y - .12 * out[0] * .3) / .034))
      - .009 * bell((y - .485) / .036) * back * (.5 + .5 * wave((y + .01 * out[0]) / .027))
      + .0045 * bell((y - .49) / .075) * side * wave((y - .03 * out[2]) / .044)
      + .005 * bell((y - .5) / .04) * front
      + .003 * bell((y - .72) / .09) * wave((y + .05 * out[0] + .02 * out[2]) / .07)
      + .0048 * bell((y - .205) / .045) * wave((y + .012 * out[2] + .008 * out[0]) / .031)
  }
  body.rings([.955, .92, .88, .84, .8, .75, .7, .65, .6, .565, .53, .51, .49, .47, .44, .4, .36, .32, .28, .24, .2, .17, .152].map(y => spot(y)), { mirror, page, sides: 11, fold, flat: .7 })
  // Turned up, with the light side of the denim out.
  const roll = (y: number, lift: number, crease = false): Ring => spot(Math.max(.15, y), lift, { at: [.098, y, -.009], grip: shin, v: (.186 - y) / .05, ...crease ? { crease } : {} })
  body.rings([roll(.184, .001), roll(.186, .0065, true), roll(.165, .0095), roll(.142, .0085), roll(.138, .006, true), roll(.139, -.004), roll(.16, -.007)], { mirror, page: inside, sides: 20 })
  // Ankle and sock.
  const ankle = (y: number, w: number, d: number, more: Partial<Ring> = {}): Ring => ({ at: [.098, y, -.013], w, d, grip: y < .11 ? [shin, foot, .7] : shin, ...more })
  body.rings([ankle(.2, .04, .044), ankle(.15, .0375, .042), ankle(.12, .0365, .042), ankle(.095, .0375, .044), ankle(.075, .036, .042, { grip: foot })], { mirror, color: sock, sides: 10, fold: p => .0012 * wave(p[1] / .012), tone: p => p[1] > .128 && p[1] < .139 ? .55 : 1 })
}
// The outline of a shoe: by heights, how far it goes to the toe and to the heel, and how wide it is.
function drawShoe(body: Loft, mirror: boolean, page: Page) {
  const foot = mirror ? 11 : 12, shin = mirror ? 8 : 10, m = 26
  const slice = (y: number, front: number, back: number, wide: number, more: Partial<Row> = {}): Row => ({ grip: foot, ...more, points: Array.from({ length: m }, (_, k) => {
    const a = (k / m * 2 - 1) * Math.PI, z = Math.cos(a) * (Math.cos(a) > 0 ? front : back), s = Math.sin(a), f = z / (z > 0 ? .152 : .094)
    // Straight on the inside, full at the ball of the foot, narrow at the arch and round at the heel.
    const half = s > 0 ? .0405 + .009 * bell((z - .062) / .05) - .003 * bell((z + .01) / .03) : .0375 + .0075 * bell((z - .07) / .045) - .0065 * bell((z - .005) / .035)
    return [.1 + Math.sign(s) * Math.abs(s) ** .78 * half * wide + .006 * Math.max(0, f), y + Math.max(0, z - .1) * .16 * (y < .05 ? 1 : .4), z] as Point
  }) })
  body.skin([slice(.001, .13, .08, .7), slice(0, .145, .09, .95, { crease: true }), slice(.006, .15, .094, 1.02), slice(.018, .152, .095, 1.04), slice(.029, .151, .093, 1.02, { crease: true }), slice(.03, .146, .088, .95)], { mirror, color: gum, tone: p => p[1] > .012 && p[1] < .026 ? 1.62 : 1 })
  // Low at the toes, higher at the instep, and a padded collar around the ankle.
  const upper: readonly (readonly [y: number, front: number, back: number, wide: number])[] = [[.026, .146, .088, .97], [.038, .1475, .0895, .985], [.05, .143, .089, .97], [.06, .132, .087, .94], [.069, .114, .0845, .9], [.078, .09, .083, .87], [.087, .068, .0825, .86], [.096, .054, .0825, .87], [.105, .047, .0835, .89], [.111, .044, .084, .9]]
  body.skin([...upper.map(([y, f, b, w], i) => slice(y, f, b, w, { v: .04 + .86 * i / 9, ...y > .09 ? { grip: [foot, shin, .25] as const } : {} })), slice(.115, .041, .081, .85, { v: .95, grip: [foot, shin, .3] }), slice(.112, .036, .076, .76, { v: 1, crease: true, grip: [foot, shin, .3] }), slice(.09, .03, .07, .7, { v: 1 })], { mirror, page })
  // The rubber toe, the tongue and the laces.
  body.skin([[.027, .1505, .99], [.034, .1525, 1.01], [.045, .149, 1], [.054, .1405, .97], [.0555, .1365, .95]].map(([y, front, wide], i): Row => ({ grip: foot, ...i === 3 ? { crease: true } : {}, points: Array.from({ length: 15 }, (_, k) => slice(y!, front!, .09, wide! * 1.012).points[Math.round(6.5 + k * 13 / 14)]!) })), { mirror, color: '#fffaf0', open: true, facing: [0, .3, 1] })
  const tongue = through([[.103, .076, .098], [.103, .092, .072], [.101, .107, .053], [.1, .124, .041], [.1, .133, .035]], 8)
  cord(body, tongue, .0205, .0055, shade(shoe, .93), foot, { mirror, sides: 8 }, 4)
  for (let i = 0; i < 5; i++) {
    const z = .1 - i * .0135, y = .0735 + i * .0088 + (i > 2 ? .003 * (i - 2) : 0), w = .026 - i * .0008
    for (const s of [-1, 1]) cord(body, through([[.103 - s * w, y - .005, z + .002], [.103 - s * .01, y + .0062, z - .001], [.103 + s * .012, y + .0085, z - .006], [.103 + s * w, y + .001, z - .011]], 6), .0021, .0019, stripe, foot, { mirror, sides: 4 })
  }
  for (const s of [-1, 1]) cord(body, through([[.101, .121, .052], [.101 + s * .014, .13, .057], [.101 + s * .026, .121, .061], [.101 + s * .013, .118, .056], [.101, .12, .053]], 9), .0018, .0018, stripe, foot, { mirror, sides: 4 })
}

function drawSeat(body: Loft, page: Page) {
  const ring = (y: number, w: number, front: number, back: number, more: Partial<Ring> = {}): Ring => ({ at: [0, y, 0], w, d: [front, back], n: 2.3, grip: y > .955 ? [0, chest, .25] : 0, v: (1 - y) / .22, ...more })
  // Two cheeks and the seam between them, on the saddle.
  const fold = (p: Point, out: Point) => { const back = Math.max(0, -out[2] - Math.max(0, -out[1]) * .3), y = p[1]; return back * bell((y - .868) / .05) * (.014 * bell((Math.abs(p[0]) - .068) / .042) - .008 * bell(p[0] / .014)) }
  body.rings([ring(.782, .02, .02, .03), ring(.786, .062, .05, .062), ring(.8, .105, .078, .098), ring(.825, .138, .094, .118), ring(.86, .153, .103, .127), ring(.9, .157, .107, .126), ring(.94, .152, .106, .118), ring(.975, .147, .103, .111), ring(1, .144, .1, .106)], { page, sides: 18, fold, flat: .6 })
}

// The trousers and the sleeves share their cloth on both sides.
function drawClothes(body: Loft) {
  const seam = shade(denim, .5), thread = '#e6a65c'
  const weave = (t: Tailor) => { t.brush.globalAlpha = .055; t.brush.fillStyle = '#ffffff'; for (let i = -t.tall; i < t.wide; i += 2.4) { t.brush.beginPath(); t.brush.moveTo(i, 0); t.brush.lineTo(i + t.tall, t.tall); t.brush.lineTo(i + t.tall + .8, t.tall); t.brush.lineTo(i + .8, 0); t.brush.fill() } t.brush.globalAlpha = 1 }
  const legs = body.page(128, 192, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, .96, .14)
    fabric(t, denim, undefined, denim)
    weave(t)
    // Worn lighter over the thigh and the knee, darker at the seams.
    for (const [a, y, r, alpha] of [[0, .7, 46, .6], [0, .5, 26, .55], [3.1, .62, 30, .25], [-3.1, .62, 30, .25]] as const) {
      const g = brush.createRadialGradient(t.X(a), t.Y(y), 2, t.X(a), t.Y(y), r)
      g.addColorStop(0, shade(denim, 1.42)); g.addColorStop(1, `${shade(denim, 1.42)}00`)
      brush.globalAlpha = alpha
      brush.fillStyle = g
      brush.fillRect(0, 0, wide, tall)
      brush.globalAlpha = 1
    }
    t.fade(.14, .3, seam, .35)
    for (const s of [-1, 1]) {
      t.line([[s * 1.57, .96], [s * 1.57, .14]], seam, 2.6, .8)
      t.line([[s * 1.57 + .09, .96], [s * 1.57 + .09, .14]], thread, .7, .85, [2, 1.4])
    }
    t.line([[.62, .96], [.85, .885], [1.5, .875]], seam, 1.6, .9)
    t.line([[.6, .945], [.82, .872], [1.5, .862]], thread, .7, .85, [2, 1.4])
    for (const [a, y, b, z] of [[-1.1, .56, -.2, .545], [.3, .455, 1.1, .47], [2.2, .5, 3.1, .485], [-3.1, .47, -2.3, .49], [-.8, .85, .2, .835], [-.9, .23, .5, .215], [-.2, .18, 1, .19]] as const) t.fold(a, y, b, z, denim, 3.4, .34)
  })
  const inside = body.page(96, 20, (brush, wide, tall) => {
    const pale = shade(denim, 1.75, '#ffffff', .25), t = tailor(brush, wide, tall, 1, 0)
    fabric(t, pale, undefined, pale)
    weave(t)
    t.line([[-3.2, .78], [3.2, .78]], thread, .8, .9, [2, 1.4])
    t.fade(0, .5, shade(denim, .8), .4)
  })
  const seat = body.page(176, 72, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, 1, .78)
    fabric(t, denim, undefined, denim)
    weave(t)
    t.fade(.8, .9, seam, .4)
    t.line([[-3.13, 1], [-3.13, .78]], seam, 3, .8)
    t.line([[3.13, 1], [3.13, .78]], seam, 3, .8)
    t.line([[-3.2, .955], [-2.6, .945], [2.6, .945], [3.2, .955]], seam, 1.2, .7)
    // Back pockets, with their stitching.
    for (const s of [-1, 1]) {
      const a = (x: number) => s * x, shape = [[a(2.1), .925], [a(2.78), .925], [a(2.76), .855], [a(2.46), .836], [a(2.14), .855]] as const
      t.patch(shape, shade(denim, 1.12))
      t.line([...shape, shape[0]], seam, 1.6, .9)
      t.line([[a(2.15), .918], [a(2.73), .918], [a(2.72), .859], [a(2.46), .843], [a(2.19), .859], [a(2.15), .918]], thread, .7, .9, [2, 1.4])
      t.line([[a(2.18), .895], [a(2.46), .882], [a(2.71), .895]], thread, .7, .8)
    }
  })
  drawSeat(body, seat)
  const sleeve = body.page(128, 160, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, 0, 10), dark = shade(jacket, .55)
    fabric(t, jacket, undefined, jacket)
    t.fade(0, 3.4, shade(jacket, 1.2), .3)
    t.line([[-3.2, 1.75], [3.2, 1.75]], dark, 1.4, .6)
    t.line([[-3.2, 1.9], [3.2, 1.9]], shade(jacket, 1.35), .6, .7, [2, 1.6])
    // Two bands on the arm.
    t.band(3.55, 4.05, stripe)
    t.band(4.2, 4.38, rib)
    t.line([[-3.14, 2], [-3.14, 10]], dark, 1.6, .7)
    t.line([[3.14, 2], [3.14, 10]], dark, 1.6, .7)
    for (const [a, y, c, z] of [[-1, 5.4, .8, 5.7], [-.9, 6.2, .9, 6], [-.7, 6.7, .7, 6.9], [1.4, 5.3, 2.2, 6], [-2.2, 6.1, -1.4, 5.4], [-1, 8.6, .9, 8.9], [-.6, 9.2, 1.4, 9.3]] as const) for (const k of [4.6, 2.4]) t.line([[a, y], [(a + c) / 2, (y + z) / 2 + .14], [c, z]], dark, k, .17)
    t.fade(10, 8.6, dark, .3)
  })
  const cuff = body.page(64, 16, (brush, wide, tall) => { brush.fillStyle = rib; brush.fillRect(0, 0, wide, tall); for (let x = 0; x < wide; x += 2.4) { brush.globalAlpha = .6; brush.fillStyle = shade(rib, x % 4.8 < 2.4 ? .7 : 1.25); brush.fillRect(x, 0, 1, tall) } brush.globalAlpha = 1 })
  const upper = body.page(128, 56, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, 1, 0), dark = shade(shoe, .62)
    fabric(t, shoe, undefined, shoe)
    t.fade(0, .35, dark, .4)
    // Side panels, a slanted stripe and the heel.
    for (const s of [-1, 1]) {
      t.patch([[s * 1.15, .16], [s * 1.35, .16], [s * 1.95, .72], [s * 1.7, .74]], flap)
      t.patch([[s * 1.5, .16], [s * 1.62, .16], [s * 2.16, .68], [s * 2.02, .7]], jacket)
      t.line([[s * .5, .52], [s * .72, .66], [s * 1.1, .8], [s * 1.6, .9]], dark, 1, .8)
      t.line([[s * .95, .04], [s * .78, .3], [s * .5, .52]], dark, 1, .7)
      t.patch([[s * 2.62, .1], [s * 3.2, .1], [s * 3.2, .95], [s * 2.86, .92]], flap)
    }
    t.band(1, .9, shade(rib, 1.1))
  })
  for (const mirror of [false, true]) {
    drawArm(body, mirror, sleeve, cuff)
    drawLeg(body, mirror, legs, inside)
    drawShoe(body, mirror, upper)
  }
}

// The neck, soft as the face: a throat and two tendons.
function drawNeck(body: Loft) {
  const at = (y: number, z: number, w: number, d: number): Ring => ({ at: [0, y, z], w, d, grip: [chest, 2, Math.min(1, Math.max(0, (y - 1.41) / .09))] })
  const fold = (p: Point, out: Point) => (.003 * bell((Math.abs(p[0]) - .026 - (p[1] - 1.42) * .18) / .01) + .0035 * bell(p[0] / .009) * bell((p[1] - 1.478) / .014)) * Math.max(0, out[2])
  body.rings([at(1.38, -.012, .084, .062), at(1.41, -.013, .066, .059), at(1.44, -.01, .0555, .055), at(1.48, -.004, .0525, .054), at(1.53, .002, .052, .054), at(1.59, .004, .05, .056)], { color: skin, tone: p => 1 - .3 * Math.min(1, Math.max(0, (p[1] - 1.45) / .06)), sides: 20, fold, dense: true, flat: .3 })
}

// A rounded box on the back: a body with side pockets, a flap over it and an enamel badge.
function drawPack(body: Loft) {
  const m = 34, z = shell(1.2).at[2] - shell(1.2).d[1] - .072, webbing = shade(cloth, .72), dark = shade(cloth, .5), edge = shade(flap, .5)
  // Around the box at a steady pace from the rider's side, so what is painted behind is not stretched.
  const around = (w: number, d: number, y: number, cx = 0, cz = z): Point[] => {
    const r = Math.min(w, d) * .66, straight = [w - r, 2 * (d - r), 2 * (w - r), 2 * (d - r), w - r], turn = r * Math.PI / 2, whole = 4 * (w + d - 2 * r) + 4 * turn
    return Array.from({ length: m }, (_, k) => {
      let s = k / m * whole
      for (let side = 0; ; side++) {
        const [ux, uz] = ([[1, 0], [0, -1], [-1, 0], [0, 1], [1, 0]] as const)[side]!, [px, pz] = ([[0, d], [w, d - r], [w - r, -d], [-w, -d + r], [-w + r, d]] as const)[side]!
        if (s <= straight[side]! || side === 4) return [cx + px + ux * s, y, cz + pz + uz * s]
        s -= straight[side]!
        if (s <= turn) {
          const a = s / r, [nx, nz] = ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const)[side]!, [ox, oz] = ([[w - r, d - r], [w - r, -d + r], [-w + r, -d + r], [-w + r, d - r]] as const)[side]!
          return [cx + ox + (nx * Math.cos(a) + ux * Math.sin(a)) * r, y, cz + oz + (nz * Math.cos(a) + uz * Math.sin(a)) * r]
        }
        s -= turn
      }
    })
  }
  type Level = readonly [y: number, w: number, d: number, crease?: boolean]
  const box = (levels: readonly Level[], wide: number, tall: number, color: string, details: (t: Tailor) => void, at: readonly [number, number] = [0, z], fold?: Skin['fold']) => {
    const high = Math.max(...levels.map(o => o[0])), low = Math.min(...levels.map(o => o[0])), page = body.page(wide, tall, (brush, wide, tall) => {
      const t = tailor(brush, wide, tall, high, low)
      fabric(t, color, undefined, color)
      brush.globalAlpha = .12
      brush.fillStyle = '#ffffff'
      for (let x = 0; x < wide; x += 2) brush.fillRect(x, 0, .8, tall)
      brush.fillStyle = '#000000'
      for (let y = 0; y < tall; y += 2) brush.fillRect(0, y, wide, .8)
      brush.globalAlpha = 1
      t.fade(low, low + (high - low) * .45, shade(color, .55), .4)
      t.fade(high, high - (high - low) * .4, shade(color, 1.35), .3)
      details(t)
    })
    const rows = levels.flatMap((o, i): Level[] => {
      const q = levels[i + 1], n = q ? Math.max(1, Math.round((Math.abs(o[0] - q[0]) + Math.abs(o[1] - q[1])) / .019)) : 1
      if (!q) return [o]
      const p = o[3] ? o : levels[i - 1] ?? o, r = q[3] ? q : levels[i + 2] ?? q
      return [o, ...Array.from({ length: n - 1 }, (_, k): Level => { const t = (k + 1) / n, mix = (c: 0 | 1 | 2) => { const lin = o[c] + (q[c] - o[c]) * t, m0 = (q[c] - p[c]) / 2, m1 = (r[c] - o[c]) / 2, s = t * t * (3 - 2 * t); return c ? o[c] + (q[c] - o[c]) * s + ((t ** 3 - 2 * t * t + t) * m0 + (t ** 3 - t * t) * m1) * .6 : lin }; return [mix(0), mix(1), mix(2)] })]
    })
    body.skin(rows.map(([y, w, d, crease]): Row => ({ grip: chest, points: around(w, d, y, ...at), v: (high - y) / (high - low), ...crease ? { crease } : {} })), { page, ...fold ? { fold } : {} })
  }
  const slack = (p: Point, out: Point) => .0028 * Math.max(0, -out[2]) * bell((p[1] - 1.1) / .05) * wave((p[1] + .16 * Math.abs(p[0])) / .045)
  box([[1.4, .07, .03], [1.395, .122, .056], [1.36, .145, .069], [1.28, .153, .074], [1.18, .157, .077], [1.09, .155, .075], [1.05, .146, .068], [1.03, .12, .052], [1.027, .05, .02], [1.027, .002, .001]], 224, 104, cloth, t => {
    for (const s of [-1, 1]) t.line([[s * 1.12, 1.4], [s * 1.17, 1.03]], dark, 2, .7)
    t.band(1.052, 1.027, shade(cloth, .6))
  }, [0, z], slack)
  // The pocket behind, with a zip and a line that shines at night.
  box([[1.178, .08, .008], [1.176, .101, .014], [1.16, .107, .02], [1.11, .11, .0235], [1.07, .107, .021], [1.055, .098, .013], [1.054, .05, .006]], 128, 48, shade(cloth, 1.22), t => {
    t.line([[-2, 1.158], [2, 1.158]], dark, 2.4, .9)
    t.line([[-2, 1.158], [2, 1.158]], '#c9ced2', .9, .9, [1.4, 1])
    t.band(1.104, 1.088, amber)
    t.band(1.099, 1.096, '#fff3c9')
  }, [0, z - .073])
  body.ball([.068, 1.15, z - .0965], .0035, .009, .003, { color: amber, grip: chest, sides: 6 }, 4)
  // Side pockets, and a bottle in one of them.
  for (const s of [-1, 1]) box([[1.165, .012, .036], [1.163, .019, .045, true], [1.12, .0215, .048], [1.075, .02, .046], [1.055, .013, .036], [1.054, .004, .012]], 72, 32, shade(cloth, 1.1), t => { t.line([[-3.2, 1.158], [3.2, 1.158]], webbing, 3, 1) }, [s * .163, z + .004])
  const bottle = (y: number, r: number, crease = false): Ring => ({ at: [.168, y, z + .004], w: r, d: r, ...crease ? { crease } : {} })
  body.rings([bottle(1.08, .018), bottle(1.18, .0205), bottle(1.232, .0205), bottle(1.244, .014), bottle(1.246, .012)], { color: '#eef3ee', grip: chest, sides: 9, tone: p => p[1] > 1.196 && p[1] < 1.212 ? .5 : 1 })
  body.rings([bottle(1.242, .008), bottle(1.243, .0145, true), bottle(1.262, .0145), bottle(1.267, .011), bottle(1.268, .006), bottle(1.279, .006), bottle(1.28, .002)], { color: jacket, grip: chest, sides: 9 })
  box([[1.427, .002, .001], [1.427, .05, .02], [1.424, .112, .05], [1.408, .142, .069], [1.37, .158, .08], [1.31, .1635, .0835], [1.248, .165, .0845], [1.24, .164, .084, true], [1.2395, .156, .077, true], [1.27, .15, .072]], 224, 72, flap, t => {
    t.line([[-3.2, 1.25], [3.2, 1.25]], edge, 2.6, .95)
    t.line([[-3.2, 1.262], [3.2, 1.262]], pale, .8, .8, [2.4, 1.8])
    for (const s of [-1, 1]) t.line([[s * 1.12, 1.427], [s * 1.12, 1.24]], edge, 1.1, .5)
  }, [0, z], (p, out) => -.003 * bell((Math.abs(p[0]) - .094) / .012) * Math.max(0, -out[2]) * bell((p[1] - 1.26) / .05))
  // Two buckled straps hold the flap, and a loop to carry it by hand.
  for (const s of [-1, 1]) {
    const x = s * .094, back = (y: number, d: number): Point => [x, y, z - d]
    cord(body, through([back(1.412, .068), back(1.38, .079), back(1.32, .0845), back(1.26, .086), back(1.225, .084), back(1.185, .0795)], 12), .0115, .0028, webbing, chest, { sides: 6 }, 5)
    body.rings([1.268, 1.267, 1.231, 1.23].map((y, i): Ring => ({ at: [x, y, z - .0885], w: i % 3 ? .0165 : .001, d: i % 3 ? .0048 : .001, n: 5, crease: i % 3 > 0 })), { color: pale, grip: chest, sides: 12 })
    body.rings([1.258, 1.257, 1.241, 1.24].map((y, i): Ring => ({ at: [x, y, z - .0925], w: i % 3 ? .0095 : .001, d: i % 3 ? .003 : .001, n: 5, crease: i % 3 > 0 })), { color: shade(cloth, .6), grip: chest, sides: 10 })
  }
  cord(body, through([[-.036, 1.42, z + .046], [-.034, 1.447, z + .05], [0, 1.456, z + .052], [.034, 1.447, z + .05], [.036, 1.42, z + .046]], 12), .0042, .0085, webbing, chest, { sides: 6 }, 4)
  // Padded straps over the shoulders and under the arms.
  const path = ([[2.72, 1.375, .004], [2.25, 1.405, .009], [1.57, 1.425, .012], [1, 1.395, .011], [.78, 1.32, .01], [.76, 1.22, .01], [.98, 1.12, .009]] as const).map(([a, y, lift]) => on(a, y, lift))
  const lower = ([[.96, 1.125, .006], [1.3, 1.075, .006], [1.8, 1.05, .006], [2.35, 1.045, .003]] as const).map(([a, y, lift]) => on(a, y, lift))
  for (const mirror of [false, true]) {
    cord(body, through(path, 30), .0215, .0068, shade(cloth, 1.15), chest, { mirror, sides: 8 }, 3)
    cord(body, through(path, 30).map(([x, y, z]): Point => [x * 1.006, y + .002, z + (z > 0 ? .0045 : 0)]), .0085, .0062, webbing, chest, { mirror, sides: 6 }, 3)
    cord(body, through(lower, 12), .009, .003, webbing, chest, { mirror, sides: 6 }, 4)
    const [x, y, front] = on(.8, 1.2, .017)
    body.ball([x, y, front], .012, .008, .004, { color: pale, grip: chest, mirror, sides: 6 }, 4)
  }
  // Across the chest, so it does not swing.
  cord(body, Array.from({ length: 9 }, (_, i) => on((i / 8 * 2 - 1) * .72, 1.285, .009)), .007, .0026, webbing, chest, { sides: 6 }, 4)
  body.rings([-.017, -.016, .016, .017].map((x, i): Ring => ({ at: [x, 1.285, on(0, 1.285, .013)[2]], axis: [1, 0, 0], w: i % 3 ? .0095 : .001, d: i % 3 ? .0038 : .001, n: 5, crease: i % 3 > 0 })), { color: rib, grip: chest, sides: 10 })
  // The mountains of the messengers of the valley.
  const page = body.page(72, 72, mountain), back = z - .0835
  const badge = (w: number, y: number, lift: number): Row => ({ grip: chest, points: Array.from({ length: 7 }, (_, k): Point => [w * (1 - k / 3), y, lift]) })
  body.skin([badge(.031, 1.387, back + .015), badge(.035, 1.384, back + .003), badge(.0365, 1.345, back - .0035), badge(.035, 1.306, back - .0045), badge(.031, 1.303, back + .006)], { page, open: true, facing: [0, 0, -1] })
}

let made: Figure | undefined
// There is only one of him.
export const courier = () => made ??= sew()
function sew(): Figure {
  const body = loft(512, 1024, 2)
  drawFacets(body, [...carveFace(cut), ...carveHair(hair)], [0, 1.488, 0], 1.12, 2)
  drawNeck(body)
  drawJacket(body)
  drawClothes(body)
  drawPack(body)
  const geometry = body.geometry()
  return { geometry, ...body.canvas ? { sheet: body.canvas } : {} }
}
