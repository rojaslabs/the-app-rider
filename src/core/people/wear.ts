import { shade } from './cloth'
import { away, blend, gem, hoops, mean, normal, plane, plus, sheet, tint, tube, type Facet, type Point, type Tint } from './facets'

// What people wear on their heads, cut in the same planes as the heads and to their size.
export type Hat = 'beret' | 'straw' | 'beanie' | 'cap' | 'kerchief' | 'bowler' | 'baker' | 'helmet'
const cream = '#f3ead6'
// Around the hairline: half width, and how far it goes forwards and backwards.
const fit = { w: 8, front: 9.5, back: 8.6 }, lean = .1
const round = (y: number, k: number, more = 0) => ({ y, w: fit.w * k + more, front: fit.front * k + more, back: fit.back * k + more })

export function drawHat([shape, felt]: readonly [Hat, string], band = shade(felt, .55)): Facet[] {
  const main = tint(felt, shade(felt, .6)), trim = tint(band, shade(band, .6))
  // The inside of the rim keeps the light out.
  const lining = (y: number): ReturnType<typeof round> & { tint: Tint } => ({ ...round(y, .6), tint: [main[1], main[1]] })
  if (shape === 'straw' || shape === 'bowler') {
    const straw = shape === 'straw', reach = straw ? 8.6 : 3.4, dip = straw ? -.7 : .9
    return [
      ...hoops([round(6.2, .6), { ...round(6.2 + dip, 1, reach), tint: [main[1], main[1]] }, { ...round(6.8 + dip, 1, reach + .1) }, round(7, 1.02)], main, lean),
      ...hoops([round(6.4, 1.02), { ...round(8.8, 1, .1), tint: trim }], trim, lean),
      ...hoops(straw ? [round(8.7, .98), round(12.4, .9), round(14.4, .76), round(14.9, .4)] : [round(8.7, .98), round(12, .93), round(14.6, .74), round(15.9, .4)], main, lean),
    ]
  }
  if (shape === 'beanie') return [
    ...hoops([lining(5.2), round(5, 1.02), round(5.4, 1.07), round(8, 1.06), round(8.4, 1)], trim, lean),
    ...hoops([round(8.2, 1), round(11.4, .92), round(14, .68), round(15.2, .32)], main, lean),
    ...gem([0, 16.6, 0], 2.3, tint(cream), 3, .2),
  ]
  if (shape === 'cap') {
    // The peak: a sheet that comes out of the rim, bends down at the sides and has a dark side below.
    const peak = (y: number, z: number, w: number, drop: number): Point[] => [-1, -.62, -.2, .2, .62, 1].map(t => [t * w, y - drop * t * t, z - 2.6 * t * t]), rows = [peak(7.6, 9.2, 7.2, 1.2), peak(7, 12.6, 6.9, 1.7), peak(6, 15.4, 5.6, 1.6)], low = rows.map(row => row.map(p => plus(p, [0, -.45, 0])))
    return [
      ...hoops([lining(6), round(5.9, 1), round(9.4, 1), round(12.4, .86), round(14.2, .58), round(14.8, .24)], main, lean),
      ...sheet(rows, trim, [0, -20, 8]), ...sheet(low, [trim[1], trim[1]], [0, 30, 8]),
      ...rows[2]!.slice(1).map((p, i) => plane(away([rows[2]![i]!, p, low[2]![i + 1]!, low[2]![i]!], [0, 6, 8]), trim)), ...gem([0, 15.1, 0], .7, trim),
    ]
  }
  if (shape === 'beret') return [
    ...hoops([lining(5.8), round(5.7, 1), round(7.2, 1.02)], trim, lean),
    ...hoops([round(7, .98), { ...round(8.6, 1.3), x: 1.1, z: -.8 }, { ...round(11, 1.22), x: 1.5, z: -1.2 }, { ...round(12.8, .82), x: 1.5, z: -1.4 }, { ...round(13.4, .3), x: 1.4, z: -1.4 }], main, lean, 11),
    ...tube([[1.4, 13, -1.4], [1.7, 14.9, -1.7]], [.45, .3], main, 5),
  ]
  if (shape === 'helmet') {
    // Hard hat: smooth protective dome with front brim and top reinforcing ridge.
    const visor = (y: number, z: number, w: number, drop: number): Point[] => [-1, -.62, -.2, .2, .62, 1].map(t => [t * w, y - drop * t * t, z - 2.4 * t * t])
    const rows = [visor(7.2, 9.2, 7.6, .8), visor(6.8, 12.2, 7.2, 1.1), visor(6.2, 14.2, 5.4, 1.0)], low = rows.map(row => row.map(p => plus(p, [0, -.42, 0])))
    return [
      ...hoops([lining(6), round(5.8, 1.04, .9), round(6.6, 1.08, 1.1), round(8.2, 1.06, .6), round(11.6, .98, .2), round(14.2, .74), round(15.2, .3)], main, lean),
      ...sheet(rows, main, [0, -20, 8]), ...sheet(low, [main[1], main[1]], [0, 30, 8]),
      ...rows[2]!.slice(1).map((p, i) => plane(away([rows[2]![i]!, p, low[2]![i + 1]!, low[2]![i]!], [0, 6, 8]), main)),
      ...tube([[0, 14.9, 6.2], [0, 15.8, 2.2], [0, 15.8, -2.6], [0, 14.6, -6.2]], [.9, 1.05, 1.05, .85], trim, 4),
    ]
  }
  if (shape === 'baker') return [
    ...hoops([lining(5.8), round(5.7, 1), round(11.4, 1.03), round(11.6, .9)], tint(shade(felt, .95), shade(felt, .66)), lean),
    ...hoops([round(11, .94), { ...round(13, 1.24), z: -.4 }, { ...round(16, 1.34), z: -.8 }, { ...round(18.6, 1.08), z: -1 }, { ...round(19.8, .5), z: -1 }], tint(felt, shade(felt, .68)), lean, 11),
  ]
  // A kerchief: from the forehead to the nape, tied behind, with dots.
  const slope = .5, cloth = hoops([{ y: 3.6, w: 5, front: 6, back: 6 }, { y: 3.4, w: 8, front: 9.6, back: 8.8, tint: [main[1], main[1]] }, { y: 6.6, w: 7.9, front: 8.4, back: 8.8 }, { y: 10, w: 6.2, front: 5.6, back: 7.4 }, { y: 12, w: 3, front: 2.4, back: 3.6 }], main, slope)
  const dots = cloth.slice(12, 48).map(([corners], i): Facet => {
    const out = normal(corners), p = plus(blend(mean(corners), corners[i % 4]!, .22), out, .06), side = away([[-.52, 0], [0, .52], [.52, 0], [0, -.52]].map(([x, y]) => plus(plus(p, unitSide(out), x!), up(out), y!)), [0, 5, 0])
    return plane(side, tint(cream), [], out)
  })
  const knot: Point = [0, -1.4, -9.2]
  return [...cloth, ...dots, ...gem(knot, [1.7, 1.3, 1.2], main), ...[-1, 1].flatMap(m => tube([knot, plus(knot, [m * 1.6, -3, -1.2]), plus(knot, [m * 2.9, -6, -.6])], [.8, [1.5, .5], [1.1, .3]], main, 4))]
}
const unitSide = ([x, , z]: Point): Point => { const l = Math.hypot(x, z) || 1; return [z / l, 0, -x / l] }
const up = (out: Point): Point => { const side = unitSide(out); return [out[1] * side[2] - out[2] * side[1], out[2] * side[0] - out[0] * side[2], out[0] * side[1] - out[1] * side[0]] }

// One lens and one arm; the other side is the same in the mirror.
export function drawGlasses(tints: Tint): Facet[] {
  const n = 10, eye: Point = [3.1, -.25, 8.2], across: Point = [.886, 0, -.464], thin = .2, ring = Array.from({ length: n + 1 }, (_, i): Point => { const a = i / n * Math.PI * 2; return plus(plus(eye, across, Math.cos(a) * 2.15), [0, 1, 0], Math.sin(a) * 1.95) })
  return [...tube(ring, ring.map(() => thin), tints, 4), ...tube([plus(plus(eye, across, 2.1), [0, .5, 0]), [6.7, .9, 3.6], [7.1, .9, -1.4]], [thin, thin, thin], tints, 4), ...tube([[0, .5, 9.5], plus(plus(eye, across, -2.1), [0, .4, 0])], [thin, thin], tints, 4)]
}
