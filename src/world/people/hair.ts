import { cross, minus, unit, type Loft, type Point } from '../../core/shapes/loft'
import { shade } from './cloth'
import { skull, type Head } from './head'

export type Hair = 'short' | 'quiff' | 'bun' | 'long' | 'bob' | 'curly' | 'ponytail' | 'braid' | 'ring' | 'crop' | 'afro' | 'none'
const rad = Math.PI / 180

// How far above the edge of the hair a place of the head is, in metres: below 0 there is skin.
const nodes: readonly (readonly [yaw: number, y: number])[] = [[0, .068], [28, .066], [46, .056], [58, .034], [68, .012], [77, -.02], [84, -.012], [92, .012], [104, .016], [116, -.02], [132, -.062], [180, -.07]]
export function hairline(style: Hair) {
  return (yaw: number, y: number) => {
    const a = Math.abs(yaw) / rad
    let i = 1
    while (i < nodes.length - 1 && nodes[i]![0] < a) i++
    const [a0, y0] = nodes[i - 1]!, [a1, y1] = nodes[i]!, t = Math.min(1, Math.max(0, (a - a0) / (a1 - a0)))
    const edge = y0 + (y1 - y0) * t
    // Only a wreath is left around a bald head.
    if (style === 'ring') return a < 60 ? -1 : Math.min(y - edge, .035 + .012 * Math.min(1, (a - 60) / 60) - y)
    return style === 'none' ? -1 : y - edge
  }
}

export function drawHair(body: Loft, head: Head, style: Hair, color: string, hat: boolean) {
  if (style === 'none') return
  const { over, radius, place, k } = head, edge = hairline(style), light = shade(color, 1.22), dark = shade(color, .66)
  // Strands run down the page. Locks and the cap share it.
  const page = body.page(96, 96, (brush, wide, tall) => {
    brush.fillStyle = color
    brush.fillRect(0, 0, wide, tall)
    for (let i = 0; i < 46; i++) {
      const x = (i * 29) % wide, w = 1 + (i * 7) % 3
      brush.strokeStyle = i % 3 ? dark : light
      brush.globalAlpha = i % 3 ? .34 : .4
      brush.lineWidth = w
      brush.beginPath()
      brush.moveTo(x, -2)
      brush.bezierCurveTo(x + 3, tall * .3, x - 4, tall * .7, x + 2, tall + 2)
      brush.stroke()
    }
    brush.globalAlpha = 1
    const g = brush.createLinearGradient(0, 0, 0, tall)
    g.addColorStop(0, `${light}66`); g.addColorStop(.35, `${light}00`); g.addColorStop(.6, `${dark}00`); g.addColorStop(1, `${dark}aa`)
    brush.fillStyle = g
    brush.fillRect(0, 0, wide, tall)
  })
  const how = { page, grip: skull }
  // The cap: a second skin a little above the first, that sinks into it along the hairline.
  const fluffy = style === 'curly' || style === 'afro', thick = { short: .013, quiff: .013, crop: .0055, bun: .01, ponytail: .009, braid: .011, bob: .016, long: .015, curly: .026, afro: .045, ring: .013 }[style] * (hat && !fluffy ? .6 : 1)
  const cols = fluffy ? 34 : 28, turns = fluffy ? 20 : 17, low = -52
  const rows = Array.from({ length: turns + 1 }, (_, i) => {
    const pitch = 90 + (low - 90) * i / turns
    return Array.from({ length: cols }, (_, j) => {
      const yaw = (j / cols * 2 - 1) * Math.PI, r = radius(yaw, pitch * rad), y = Math.sin(pitch * rad) * r, above = edge(yaw, y)
      const crown = Math.max(0, Math.sin(pitch * rad))
      let t = thick * Math.sqrt(Math.min(1, Math.max(0, above) / .022)) * (1 + (style === 'short' || style === 'quiff' ? .75 * crown : style === 'crop' ? .3 * crown : .2 * crown))
      if (fluffy) t *= .72 + .5 * Math.abs(Math.sin(yaw * 4 + pitch * .07) * Math.cos(pitch * .105 + yaw * 1.5))
      else if (style !== 'crop') t += .0032 * Math.sin(yaw * 9 + Math.sin(pitch * .05) * 2) * Math.min(1, Math.max(0, above) / .03)
      if (hat) t *= Math.min(1, Math.max(.1, (.052 - y) / .04))
      return over(yaw / rad, pitch, above > 0 ? t + .0004 : above > -.03 ? -.01 : -.035)
    })
  })
  body.skin(rows.map(points => ({ points, grip: skull })), how)

  // A lock: a flat, pointed tongue of hair along a path, facing away from the head.
  const middle = place(0, .01, -.012)
  function lock(path: readonly Point[], wide: number, thick: number, { tip = .12, root = .55, sides = 6 } = {}) {
    const n = Math.max(6, path.length * 2), spots = Array.from({ length: n + 1 }, (_, i) => {
      // Smooth curve through the points of the path.
      const f = i / n * (path.length - 1), a = Math.min(path.length - 2, Math.floor(f)), t = f - a
      const [p0, p1, p2, p3] = [path[Math.max(0, a - 1)]!, path[a]!, path[a + 1]!, path[Math.min(path.length - 1, a + 2)]!]
      return [0, 1, 2].map(c => .5 * (2 * p1[c]! + (p2[c]! - p0[c]!) * t + (2 * p0[c]! - 5 * p1[c]! + 4 * p2[c]! - p3[c]!) * t * t + (3 * p1[c]! - p0[c]! - 3 * p2[c]! + p3[c]!) * t ** 3)) as unknown as Point
    })
    body.skin(spots.map((p, i) => {
      const t = i / n, along = unit(minus(spots[Math.min(n, i + 1)]!, spots[Math.max(0, i - 1)]!)), out = unit(minus(p, [middle[0], Math.min(middle[1], p[1]), middle[2]])), side = unit(cross(along, out)), up = cross(side, along)
      const fat = t < .3 ? root + (1 - root) * Math.sin(t / .3 * Math.PI / 2) : t > .55 ? tip + (1 - tip) * Math.cos((t - .55) / .45 * Math.PI / 2) : 1
      const w = i === n ? .0006 : wide * k * fat, h = i === n ? .0006 : thick * k * Math.max(.35, fat)
      return { grip: skull, points: Array.from({ length: sides }, (_, j) => {
        const a = (j / sides * 2 - 1) * Math.PI, x = Math.sin(a) * w, y = Math.cos(a) * h
        return [p[0] + side[0] * x + up[0] * y, p[1] + side[1] * x + up[1] * y, p[2] + side[2] * x + up[2] * y] as Point
      }) }
    }), how)
  }
  const on = (list: readonly (readonly [yaw: number, pitch: number, lift: number])[]) => list.map(([a, b, c]) => over(a, b, c))

  if ((style === 'short' || style === 'quiff') && !hat) {
    // Parted on one side, and combed over the other in a few thick locks.
    const high = style === 'quiff' ? .016 : 0
    lock(on([[26, 52, .012], [2, 50, .024 + high], [-26, 45, .02 + high * .5], [-52, 32, .008]]), .021, .011)
    lock(on([[27, 60, .014], [4, 60, .026 + high], [-28, 56, .025], [-62, 38, .012]]), .023, .011)
    lock(on([[24, 72, .014], [-10, 72, .025], [-48, 60, .022], [-84, 38, .012]]), .024, .011)
    lock(on([[34, 50, .008], [50, 46, .014], [66, 34, .013], [78, 14, .007]]), .019, .009)
    lock(on([[60, 70, .012], [86, 54, .018], [112, 30, .012]]), .024, .009)
    lock(on([[-100, 66, .014], [-120, 44, .018], [-138, 16, .01]]), .025, .009)
    lock(on([[170, 60, .014], [168, 34, .018], [172, 2, .009]]), .028, .009)
  }
  if (style === 'bob' || style === 'long' || style === 'braid' || style === 'bun' || style === 'ponytail') {
    // Swept from the parting to behind the ears.
    const loose = style === 'bob' || style === 'long'
    if (!hat) {
      lock(on([[18, 52, .008], [-8, 47, .017], [-38, 38, .016], [-66, 18, .01], [-84, 2, .008]]), .02, .009)
      lock(on([[20, 60, .01], [-14, 58, .02], [-52, 46, .018], [-86, 22, .012], [-108, 2, .008]]), .024, .009)
      lock(on([[22, 52, .008], [42, 43, .015], [64, 24, .012], [84, 4, .008]]), .02, .009)
      lock(on([[26, 62, .01], [56, 52, .018], [86, 28, .013], [108, 4, .008]]), .024, .009)
    }
    if (loose) {
      const fall = style === 'bob' ? -.112 : -.27
      for (const yaw of [-74, -98, -124, -152, 180, 152, 124, 98, 74]) {
        const a = yaw * rad, back = -Math.cos(a), front = Math.abs(yaw) < 90, r = .094 + .012 * Math.max(0, back)
        const down = style === 'long' && front ? fall * .8 : fall + (front ? .008 : 0), spread = style === 'bob' ? 1.1 : 1.04
        const spot = (y: number, s: number): Point => place(Math.sin(a) * r * s, y, Math.cos(a) * r * s * (front ? .7 : 1) - .012)
        lock([over(yaw, hat ? 24 : 48, hat ? -.004 : .006), over(yaw, hat ? 14 : 26, hat ? .008 : .014), spot(-.03, 1.06), spot(down * .7, spread), spot(down, style === 'bob' ? .94 : .86)], style === 'bob' ? .031 : .032, .0125, { tip: style === 'bob' ? .5 : .15, root: .4 })
      }
    }
    if (style === 'ponytail') {
      body.ball(place(0, .062, -.108), .017 * k, .017 * k, .014 * k, { color: '#c9493b', grip: skull })
      for (const [x, w, l] of [[0, .03, .2], [-.014, .022, .17], [.015, .022, .165]] as const) lock([place(x * .3, .062, -.1), place(x, .07, -.142), place(x * 1.6, .01, -.176), place(x * 1.3, -.07, -.158), place(x * 2, -l + .02, -.168)], w, .02, { root: .5 })
    }
    if (style === 'bun') {
      for (let i = 0; i < 3; i++) { const a = i * 2.1; lock(Array.from({ length: 5 }, (_, j) => place(Math.cos(a + j * .8) * .02, .1 + Math.sin(a + j * .8) * .017, -.09 - .004 * j)), .02, .018, { tip: .4 }) }
      body.ball(place(0, .098, -.094), .033 * k, .031 * k, .03 * k, how, 6)
      lock(on([[62, 26, .004], [66, 4, .008], [64, -22, .01]]), .005, .003)
      lock(on([[-62, 26, .004], [-67, 2, .008], [-64, -26, .012]]), .005, .003)
    }
    if (style === 'braid') {
      for (let i = 0; i < 9; i++) {
        const s = i % 2 ? 1 : -1, t = i / 8, w = .021 - .007 * t, y = -.03 - .029 * i, x = .03 + .045 * Math.min(1, t * 1.6), z = -.085 + .135 * Math.min(1, t * 1.25) + .003 * i
        lock([place(x + s * w * .8, y + .026, z - .002), place(x + s * w * .45, y, z + .007), place(x - s * w * .7, y - .034, z + .002)], w, .016, { tip: .7, root: .8 })
      }
      body.ball(place(.075, -.285, .056), .009, .007, .009, { color: '#e8b23c', grip: skull })
      lock([place(.075, -.285, .056), place(.077, -.31, .058), place(.075, -.335, .054)], .012, .01)
    }
  }
  if (style === 'curly' && !hat) for (let i = 0; i < 16; i++) {
    const yaw = -80 + i * 137.5 % 160, pitch = 40 + (i * 23) % 44
    body.ball(over(yaw, pitch, .019), (.019 + .004 * (i % 3)) * k, .019 * k, .02 * k, { grip: skull, color: i % 3 ? color : shade(color, 1.1), sides: 7 }, 5)
  }
}

export function drawBeard(body: Loft, head: Head, cut: 'full' | 'moustache' | 'goatee', color: string) {
  const { over, k } = head, how = { grip: skull, color }
  const tone = (p: Point) => .82 + .3 * Math.min(1, Math.max(0, (p[1] - 1.49) / .08))
  if (cut !== 'moustache') {
    const full = cut === 'full', width = full ? 82 : 24, m = full ? 23 : 11
    // From one ear to the other: under the lip, along the jaw and down past the chin.
    const rows = Array.from({ length: 8 }, (_, i) => Array.from({ length: m }, (_, j) => {
      const yaw = (j / (m - 1) * 2 - 1) * width, a = Math.abs(yaw) / width, t = i / 7
      const high = full ? -46 + 40 * Math.max(0, a - .16) ** .8 * 1.05 : -49, low = full ? -84 + 46 * a ** 2 : -80 + 14 * a * a
      const lift = Math.sin(Math.min(1, t * 1.25 + .02) * Math.PI) ** .6 * (full ? .015 : .012) * (1 - a ** 4) * (1 + .16 * Math.sin(j * 2.4)) - .0012
      return over(yaw, high + (low - high) * t, lift)
    }))
    body.skin(rows.map(points => ({ points, grip: skull })), { ...how, tone, open: true })
  }
  if (cut !== 'goatee') body.pair(mirror => {
    const spots = [[1, -30, .003, .005], [8, -30.5, .0065, .0075], [17, -32.5, .0065, .007], [26, -36, .004, .0045], [32, -36.5, .003, .0008]] as const
    body.rings(spots.map(([yaw, pitch, lift, r]) => ({ at: over(yaw, pitch, lift), w: r * k, d: r * k * .9, axis: [1, -.35, -.3] as Point })), { ...how, mirror, sides: 6 })
  })
}
