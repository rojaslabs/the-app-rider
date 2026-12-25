import type { Grip, Loft, Page, Point, Ring, Skin } from '../shapes/loft'
import type { Look } from './figure'
import { fabric, shade, tailor, type Pattern, type Tailor } from './cloth'

// Everything below the neck. Clothes are volumes of their own, with thickness at every edge.
const chest = 1
export type Build = { wide: number, belly: number, shoulders: number, hips: number, bust: number, limbs: number }
export const build = ({ build = 1, shape, child }: Look): Build => ({
  wide: 1 + (build - 1) * .5 - (child ? .04 : 0), belly: Math.max(0, build - 1) * .24, limbs: 1 + (build - 1) * .5 - (child ? .05 : 0),
  shoulders: shape === 'broad' ? 1.12 : shape === 'curvy' ? .94 : 1, hips: shape === 'curvy' ? 1.1 : shape === 'broad' ? .95 : 1, bust: shape === 'curvy' ? .02 : 0,
})

// The trunk at one height: half width, and depth to the front and to the back.
const trunk: readonly (readonly [y: number, wide: number, front: number, back: number, z: number])[] = [
  [.74, .16, .105, .118, -.004], [.82, .164, .106, .124, -.004], [.9, .16, .104, .12, -.002], [.98, .147, .1, .104, 0], [1.06, .131, .093, .088, .002], [1.14, .136, .1, .09, .002], [1.22, .147, .108, .1, 0],
  [1.3, .15, .102, .108, -.004], [1.36, .136, .088, .104, -.01], [1.4, .108, .072, .09, -.014], [1.43, .074, .058, .07, -.014], [1.455, .056, .052, .056, -.01],
]
export function slice(y: number, b: Build, loose = 0): Omit<Ring, 'grip'> & { d: readonly [number, number] } {
  let i = 1
  while (i < trunk.length - 1 && trunk[i]![0] < y) i++
  const [p, q] = [trunk[i - 1]!, trunk[i]!], t = Math.min(1, Math.max(0, (y - p[0]) / (q[0] - p[0]))), mix = (k: 1 | 2 | 3 | 4) => p[k] + (q[k] - p[k]) * t
  const round = Math.exp(-(((y - 1.03) / .13) ** 2)), low = Math.max(0, Math.min(1, (1.0 - y) / .1)), high = Math.max(0, Math.min(1, (y - 1.14) / .14)) * Math.max(0, Math.min(1, (1.46 - y) / .06)), bosom = Math.exp(-(((y - 1.245) / .055) ** 2)) * b.bust
  const w = mix(1) * b.wide * (1 + (b.hips - 1) * low + (b.shoulders - 1) * high) + b.belly * round * .55 + loose
  return { at: [0, y, mix(4)], w, d: [mix(2) * b.wide + b.belly * round * 1.25 + bosom + loose, mix(3) * b.wide + b.belly * round * .3 + loose], n: 2.25 }
}
// The spine bends between the hips and the ribs.
const spine = (y: number): Grip => { const t = Math.min(1, Math.max(0, (y - .94) / .18)); return t >= 1 ? chest : [0, chest, t] }

const armPath = (b: Build) => [
  [.06, 1.362, -.014, .03, .05], [.115, 1.368, -.013, .045, .058], [.16 * b.shoulders, 1.352, -.012, .05, .06], [.188 * b.shoulders, 1.302, -.012, .05, .058], [.201 * b.shoulders, 1.235, -.013, .045, .052],
  [.207 * b.shoulders, 1.165, -.014, .041, .046], [.21 * b.shoulders, 1.12, -.014, .039, .043], [.213 * b.shoulders, 1.075, -.011, .039, .043], [.217 * b.shoulders, 1.0, -.004, .037, .041], [.22 * b.shoulders, .93, .003, .031, .034], [.222 * b.shoulders, .885, .007, .025, .029],
] as const
export function drawArms(body: Loft, look: Look, b: Build, skin: string, sleeve: { color: string, second: string, pattern?: Pattern, loose: number, end: number, cuff?: string, roll?: boolean, patch?: string }) {
  const path = armPath(b), { limbs } = b
  // `t` runs along the path, one unit per point.
  const spot = (t: number): readonly [Point, Point, number, number] => {
    const i = Math.min(path.length - 2, Math.floor(t)), f = t - i, a = path[i]!, c = path[i + 1]!, mix = (k: number) => a[k]! + (c[k]! - a[k]!) * f
    const before = path[Math.max(0, i - (f < .5 ? 1 : 0))]!, after = path[Math.min(path.length - 1, i + (f < .5 ? 1 : 2))]!
    return [[mix(0), mix(1), mix(2)], [before[0] - after[0], before[1] - after[1], before[2] - after[2]], mix(3), mix(4)]
  }
  // By place along the arm, so the elbow and the shoulder fold where they should.
  const grip = (t: number, upper: number): Grip => t < 1 ? [chest, upper, t * .22] : t < 2.6 ? [chest, upper, .22 + (t - 1) / 1.6 * .78] : t < 5 ? upper : t < 7 ? [upper, upper + 1, (t - 5) / 2] : upper + 1
  const ring = (t: number, upper: number, loose: number, more: Partial<Ring> = {}): Ring => {
    const [at, axis, w, d] = spot(t), k = t > 1.5 ? limbs : 1
    return { at, axis, w: w * k + loose, d: d * k + loose, n: 2.2, grip: grip(t, upper), v: t / (path.length - 1), ...more }
  }
  const { color, second, pattern, loose, end, cuff = color, roll, patch } = sleeve
  const page = end > 0 ? body.page(112, 128, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, 0, 10), dark = shade(color, .6)
    fabric(t, color, pattern, second, .8)
    t.fade(0, 3.4, shade(color, 1.25), .35)
    t.line([[Math.PI * .5, 2.4], [Math.PI * .5, 10]], dark, 1.4, .5)
    // Heights here run downwards along the arm.
    for (const [a, y, c, z] of [[-.8, 5.1, .9, 5.5], [-.9, 6.3, .7, 6], [-2.4, 2.9, -1.2, 3.4], [.4, 8.3, 1.8, 8.6]] as const) for (const k of [7, 4]) t.line([[a, y], [(a + c) / 2, (y + z) / 2 + .15], [c, z]], dark, k, .16)
    t.line([[-3.1, 1.9], [3.1, 1.9]], dark, 1.4, .4)
    if (patch) { t.patch([[-1.95, 2.9], [-1.2, 2.9], [-1.2, 4], [-1.58, 4.4], [-1.95, 4]], patch); for (const y of [3.3, 3.65]) t.line([[-1.85, y], [-1.58, y + .3], [-1.3, y]], color, 1.8) }
    t.band(end - .7, end + .1, shade(cuff, .96), cuff === color ? .5 : 1)
    t.line([[-3.2, end - .7], [3.2, end - .7]], shade(cuff, .55), 1.4, .7)
  }) : undefined
  const flesh = body.page(48, 64, (brush, wide, tall) => {
    brush.fillStyle = skin
    brush.fillRect(0, 0, wide, tall)
    const t = tailor(brush, wide, tall, 0, 10)
    t.fade(10, 5, shade(skin, .9, '#e2553f'), .5)
  })
  for (const mirror of [false, true]) {
    const upper = mirror ? 3 : 5, how = { mirror, sides: 11 } satisfies Skin
    if (page) {
      const stops = [0, .6, 1, 1.5, 2, 2.5, 3, 4, 5, 5.5, 6, 6.5, 7, 8, 9, 9.7].filter(t => t < end - .15)
      const full = loose + (end > 7 ? .003 : .006)
      const cloth = [...stops.map(t => ring(t, upper, loose + (t > 6 && t < 8.6 && end > 9 ? .003 : 0))), ring(end - .04, upper, full), ring(end, upper, full, { crease: true }), ring(end - .02, upper, full - .008, { crease: true }), ring(end - .5, upper, full - .01)]
      if (roll) {
        // Rolled up: a thicker band before the edge.
        const last = cloth.splice(-4)
        cloth.push(ring(end - .75, upper, full), ring(end - .74, upper, full + .006, { crease: true }), ring(end - .06, upper, full + .007), ...last.slice(1).map((r, i) => i ? r : ring(end, upper, full + .003, { crease: true })))
      }
      body.rings(cloth, { ...how, page })
      // The arm itself, from inside the sleeve to the wrist.
      if (end < 9.3) body.rings([end - .6, end, (end + 10) / 2, 6.6, 7.2, 8, 9, 10].filter((t, i, all) => t >= end - .6 && all.indexOf(t) === i).sort((p, q) => p - q).map(t => ring(t, upper, -.002)), { ...how, page: flesh, sides: 9 })
    } else {
      // Bare arm from shoulder to wrist (swimwear and beachwear).
      body.rings([0, .6, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10].map(t => ring(t, upper, t < 2 ? 0 : -.002)), { ...how, page: flesh, sides: 9 })
    }
    hand(body, b, skin, mirror, upper + 1)
  }
}
function hand(body: Loft, b: Build, skin: string, mirror: boolean, grip: number) {
  const out = .222 * b.shoulders, k = .92 + b.limbs * .1, how = { mirror, grip, sides: 8 }, warm = shade(skin, .95, '#e2553f', .16)
  const tone = (p: Point) => 1 - .16 * Math.min(1, Math.max(0, (.85 - p[1]) / .12))
  const part = (x: number, y: number, z: number, w: number, d: number, axis: Point = [0, 1, 0]): Ring => ({ at: [out + x, y, z], w: w * k, d: d * k, axis, n: 2.5 })
  body.rings([part(-.001, .905, .006, .019, .024), part(.001, .875, .009, .0185, .026), part(.003, .85, .011, .0165, .036), part(.002, .818, .014, .016, .0395), part(-.002, .796, .017, .0145, .037, [.25, 1, 0]), part(-.01, .772, .02, .0128, .034, [.45, 1, 0]), part(-.02, .752, .022, .011, .029, [.8, 1, 0]), part(-.028, .744, .022, .006, .018, [1, .8, 0])], { ...how, color: warm, tone })
  body.rings([part(-.004, .868, .034, .012, .013, [.1, 1, -.7]), part(-.009, .845, .052, .0122, .0125, [.2, 1, -.6]), part(-.013, .82, .063, .0112, .0118, [.2, 1, -.3]), part(-.016, .797, .067, .0095, .01, [.2, 1, -.1]), part(-.017, .786, .067, .004, .005)], { ...how, color: warm, tone, sides: 7 })
}

const legPath = [[.06, .93, -.002, .083, .095], [.082, .84, -.002, .083, .096], [.09, .74, 0, .076, .086], [.093, .62, .003, .064, .072], [.095, .54, .004, .057, .064], [.096, .49, .004, .055, .061], [.097, .43, -.001, .053, .06], [.097, .33, -.008, .052, .06], [.097, .2, -.008, .043, .049], [.097, .1, -.006, .036, .042], [.097, .05, -.006, .035, .041]] as const
export function drawLegs(body: Loft, look: Look, b: Build, skin: string, wear: { color?: string, end: number, flare?: number, roll?: string, sock?: string, jeans?: boolean, tights?: string }) {
  const { limbs, hips } = b, { color, end, flare = 0, roll, sock = '#f3ead6', jeans, tights } = wear
  const spot = (y: number, loose: number, more: Partial<Ring> = {}): Ring => {
    let i = 1
    while (i < legPath.length - 1 && legPath[i]![1] > y) i++
    const a = legPath[i - 1]!, c = legPath[i]!, t = Math.min(1, Math.max(0, (a[1] - y) / (a[1] - c[1]))), mix = (k: 0 | 2 | 3 | 4) => a[k] + (c[k] - a[k]) * t
    const k = y > .5 ? limbs * (1 + (hips - 1) * Math.min(1, (y - .5) / .3)) : 1 + (limbs - 1) * .5
    return { at: [mix(0) * (1 + (hips - 1) * .5 + (limbs - 1) * .35), y, mix(2)], w: mix(3) * k + loose, d: mix(4) * k + loose, n: 2.25, ...more }
  }
  const grip = (y: number, thigh: number): Grip => y > .9 ? [0, thigh, .5] : y > .8 ? [0, thigh, .5 + (.9 - y) * 5] : y > .55 ? thigh : y > .43 ? [thigh, thigh + 1, (.55 - y) / .12] : thigh + 1
  const paint = color && body.page(112, 144, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, .93, end), dark = shade(color, .55)
    fabric(t, color, undefined, color)
    if (jeans) { const g = brush.createRadialGradient(wide / 2, tall * .3, 4, wide / 2, tall * .3, wide * .42); g.addColorStop(0, `${shade(color, 1.32)}aa`); g.addColorStop(1, `${color}00`); brush.fillStyle = g; brush.fillRect(0, 0, wide, tall) }
    t.fade(end, end + .3, dark, .3)
    // Seams on both sides and down the front, as drawn with a pencil.
    t.line([[Math.PI / 2, .93], [Math.PI / 2, end]], dark, 1.8, .8)
    t.line([[-Math.PI / 2, .9], [-Math.PI / 2, end]], dark, 1.6, .5)
    if (jeans) t.line([[Math.PI / 2 + .13, .93], [Math.PI / 2 + .13, end]], '#e0a860', 1, .6, [3, 2])
    else t.line([[0, .84], [.03, end]], shade(color, 1.25), 1.5, .5)
    for (const [a, y, c, z] of [[-.9, .53, .7, .505], [-.6, .475, .9, .455], [-1.2, .83, -.1, .8], [.2, .815, 1.2, .84], [2.2, .47, 3, .49], [-.8, end + .1, .5, end + .075], [-.3, end + .05, 1, end + .065]] as const) t.fold(a, y, c, z, color, 4.5, .36)
    t.line([[.62, .93], [1.2, .85], [1.5, .845]], dark, 1.6, .7)
  })
  const bare = tights ?? skin
  const flesh = body.page(64, 96, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, .95, .03)
    brush.fillStyle = bare
    brush.fillRect(0, 0, wide, tall)
    if (!tights) { t.patch([[-.7, .52], [.7, .52], [.6, .45], [-.6, .45]], shade(skin, .9, '#e2553f'), .35); t.line([[-.5, .452], [0, .442], [.5, .452]], shade(skin, .7), 1.6, .5) }
    t.fade(.6, .9, shade(bare, .55), .6)
    if (!look.barefoot) {
      t.band(.16, 0, sock)
      for (const y of [.15, .14]) t.line([[-3.2, y], [3.2, y]], shade(sock, .75), 1, .6)
    }
  })
  for (const mirror of [false, true]) {
    const thigh = mirror ? 7 : 9, how = { mirror, sides: 11 } satisfies Skin
    if (paint) {
      const open = (y: number) => .004 + flare * Math.max(0, (.93 - y) / (.93 - end)) ** 1.4, stops = [.95, .89, .83, .76, .68, .6, .55, .52, .49, .46, .43, .37, .28, .2].filter(y => y > end + .04)
      const cloth = [...stops.map(y => spot(y, open(y), { grip: grip(y, thigh) })), spot(end, open(end) + .002, { grip: grip(end, thigh), crease: true }), spot(end + .002, open(end) - .007, { grip: grip(end, thigh), crease: true }), spot(end + .05, open(end) - .009, { grip: grip(end, thigh) })]
      body.rings(cloth, { ...how, page: paint })
      if (roll) {
        const at = (y: number, more: number, crease = false): Ring => spot(y, open(end) + more, { grip: grip(end, thigh), ...crease ? { crease } : {} })
        body.rings([at(end + .046, -.002), at(end + .048, .006, true), at(end + .024, .009), at(end - .003, .008, true), at(end, -.006)], { ...how, color: roll })
      }
    }
    const from = paint ? end + .05 : .93
    body.rings([.93, .85, .76, .66, .57, .52, .48, .43, .36, .29, .2, .13, .07, .035].filter(y => y <= from + .02).map(y => spot(y, -.003, { grip: y < .1 ? mirror ? 11 : 12 : grip(y, thigh), v: (.95 - y) / .92 })), { ...how, page: flesh, sides: 9 })
  }
  drawShoes(body, look, limbs)
}
function drawShoes(body: Loft, look: Look, limbs: number) {
  const { shoes = '#4a3429', boots, barefoot, skin } = look, x = .097 * (1 + (limbs - 1) * .35) + .004, k = 1 + (limbs - 1) * .25, light = parseInt(shoes.slice(1, 3), 16) > 150
  const ring = (y: number, z: number, w: number, front: number, back: number, crease = false, n = 2.7): Ring => ({ at: [x, y, z], w: w * k, d: [front, back], n, ...crease ? { crease } : {} })
  if (barefoot) {
    const sole = look.shoes, warm = shade(skin, .96, '#e2553f', .14)
    const footPage = sole ? body.page(64, 32, (brush, wide, tall) => {
      const t = tailor(brush, wide, tall, 0, 1)
      brush.fillStyle = warm
      brush.fillRect(0, 0, wide, tall)
      t.line([[-1.2, .1], [-.4, .58], [0, .65], [.4, .58], [1.2, .1]], sole, 4.2, .95)
    }) : undefined
    body.pair(mirror => {
      const foot = mirror ? 11 : 12, how = { mirror, grip: foot, sides: 12 }
      if (sole) body.rings([ring(0, .03, .001, .002, .002), ring(0, .03, .044, .114, .088, true), ring(.015, .03, .044, .114, .088, true), ring(.016, .03, .036, .104, .078)], { ...how, color: sole })
      const base = sole ? .014 : 0
      const footRings = [
        ring(base, .028, .001, .002, .002), ring(base, .028, .039, .105, .082, true),
        ring(base + .026, .022, .038, .096, .078), ring(base + .048, .004, .035, .064, .054), ring(base + .068, -.008, .032, .038, .042),
      ]
      body.rings(footRings, footPage ? { ...how, page: footPage } : { ...how, color: warm })
    })
    return
  }
  const sole = light ? '#fbf7ee' : shade(shoes, .5)
  const upper = body.page(96, 48, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, 0, 1), dark = shade(shoes, .5)
    fabric(t, shoes, undefined, shoes)
    t.fade(1, .3, dark, .35)
    t.line([[-.5, 1], [-.42, .42], [0, .3], [.42, .42], [.5, 1]], dark, 1.5, .8)
    if (!boots || light) for (const y of [.5, .62, .74]) t.line([[-.36, y], [.36, y + .02]], light ? '#c9bfae' : '#d8cdb8', 2)
    t.line([[-1.2, 0], [-1.35, .55], [-1.9, .8]], dark, 1.3, .6)
    t.line([[1.2, 0], [1.35, .55], [1.9, .8]], dark, 1.3, .6)
  })
  // Boots go under the trousers.
  const top = boots && look.bottom[0] !== 'trousers' ? [ring(.1, -.012, .04, .05, .052), ring(.17, -.012, .043, .05, .052), ring(.2, -.012, .047, .053, .055, true), ring(.198, -.012, .036, .042, .044)] : [ring(.093, -.014, .037, .044, .05, true), ring(.09, -.014, .03, .036, .042)]
  body.pair(mirror => {
    const shin = mirror ? 8 : 10, foot = mirror ? 11 : 12, how = { mirror, grip: foot, sides: 14 }
    body.rings([ring(0, .03, .001, .002, .002), ring(0, .03, .046, .117, .092, true), ring(.024, .03, .048, .12, .094, true), ring(.025, .03, .04, .11, .084)], { ...how, color: sole })
    body.rings([ring(.022, .03, .044, .115, .089), ring(.044, .028, .0455, .108, .088), ring(.062, .016, .044, .096, .078), ring(.078, -.004, .041, .066, .06), ...top.map(r => ({ ...r, grip: r.at[1] > .1 ? shin : [shin, foot, .6] as const }))], { ...how, page: upper })
  })
}

// The clothes of the trunk, from the hem to the neck.
export type Shirt = { color: string, second: string, pattern?: Pattern, loose: number, hem: number, flare?: number, neck: number, bare?: boolean, details?: (t: Tailor) => void }
export function drawTop(body: Loft, b: Build, { color, second, pattern, loose, hem, flare = 0, neck, bare, details }: Shirt) {
  const high = 1.47, low = hem, page = body.page(240, 176, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, high, low), dark = shade(color, .58)
    if (bare) {
      brush.fillStyle = color
      brush.fillRect(0, 0, wide, tall)
      t.fade(high, 1.32, shade(color, .94, '#e2553f'), .24)
      t.fade(low, low + .16, shade(color, .86), .22)
      t.line([[-.65, 1.37], [0, 1.35], [.65, 1.37]], shade(color, .78), 1.4, .35)
    } else {
      fabric(t, color, pattern, second)
      t.fade(high, 1.25, shade(color, 1.22), .3)
      t.fade(low, low + .22, dark, .34)
      // Shadow under the arms, and creases where the waist turns.
      for (const side of [-1, 1]) {
        const g = brush.createRadialGradient(t.X(side * 1.57), t.Y(1.24), 2, t.X(side * 1.57), t.Y(1.24), 34)
        g.addColorStop(0, `${dark}cc`); g.addColorStop(1, `${dark}00`)
        brush.fillStyle = g
        brush.fillRect(0, 0, wide, tall)
        t.line([[side * 1.57, 1.3], [side * 1.6, low]], dark, 1.4, .5)
        t.fold(side * 1.35, 1.09, side * .55, 1.055, color, 5, .3)
        t.fold(side * 1.3, 1.0, side * .7, 1.03, color, 4, .26)
        t.fold(side * 1.25, 1.27, side * .75, 1.31, color, 4, .22)
        t.fold(side * 2.1, 1.1, side * 2.8, 1.07, color, 5, .26)
      }
    }
    details?.(t)
  })
  const loft: Ring[] = [], put = (y: number, more: number, crease = false) => { const r = slice(y, b, loose + more); loft.push({ ...r, grip: spine(y), v: (high - y) / (high - low), ...crease ? { crease } : {} }) }
  put(hem + .05, flare - .012); put(hem + .001, flare - .008, true); put(hem, flare + .002, true)
  for (const y of [.8, .86, .92, .98, 1.04, 1.1, 1.17, 1.24, 1.3, 1.36, 1.4, 1.43]) if (y > hem + .02 && y < neck - .008) put(y, flare * Math.max(0, 1 - (y - hem) / .26) ** 1.3)
  put(neck, 0, true); put(neck - .002, -.007, true); put(neck - .03, -.012)
  body.rings(loft, { page, sides: 22 })
  return page
}
// Skirts and the tails of long coats: a bell that swings with the hips.
export function drawSkirt(body: Loft, b: Build, { color, second = color, pattern, top, hem, flare, loose = .006, folds = 0, details }: { color: string, second?: string, pattern?: Pattern, top: number, hem: number, flare: number, loose?: number, folds?: number, details?: (t: Tailor) => void }) {
  const page: Page = body.page(200, 120, (brush, wide, tall) => {
    const t = tailor(brush, wide, tall, top, hem), dark = shade(color, .55)
    fabric(t, color, pattern, second)
    t.fade(hem, hem + .28, dark, .3)
    for (let i = 0; i < 9; i++) { const a = -2.9 + i * .72; t.line([[a, top - .1 - (i % 3) * .05], [a * 1.02, hem]], dark, 3, folds ? .4 : .2); t.line([[a + .1, top - .1 - (i % 3) * .05], [a * 1.02 + .1, hem]], shade(color, 1.25), 2, folds ? .3 : .14) }
    t.line([[-3.2, hem + .022], [3.2, hem + .022]], dark, 1.2, .5)
    details?.(t)
  })
  const n = 7, legs = (y: number): Grip => y > .9 ? spine(y) : 0
  const rings: Ring[] = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1), y = top + (hem - top) * t, r = slice(Math.max(.86, y), b, loose + flare * t ** 1.15)
    return { ...r, at: [0, y, r.at[2]], grip: legs(y), v: t }
  })
  const end = rings.at(-1)!, d = end.d as readonly [number, number]
  rings[n - 1] = { ...end, crease: true }
  rings.push({ ...end, w: end.w - .008, d: [d[0] - .008, d[1] - .008], crease: true }, { ...end, at: [0, hem + .1, end.at[2]], w: end.w - .03, d: [d[0] - .03, d[1] - .03] })
  body.skin(rings.map(({ grip = 0, ...ring }) => ({
    ...ring.crease ? { crease: true } : {}, ...ring.v === undefined ? {} : { v: ring.v }, grip,
    points: Array.from({ length: 20 }, (_, k) => {
      const a = (k / 20 * 2 - 1) * Math.PI, wave = 1 + folds * Math.max(0, (top - ring.at[1]) / (top - hem)) * Math.sin(k * 2.51), [front, back] = ring.d as readonly [number, number]
      const bent = (v: number) => Math.sign(v) * Math.abs(v) ** .92
      return [Math.sin(a) * ring.w * wave, ring.at[1], ring.at[2] + bent(Math.cos(a)) * (Math.cos(a) > 0 ? front : back) * wave] as Point
    }),
  })), { page })
}
