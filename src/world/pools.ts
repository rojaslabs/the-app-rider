import type { Point } from '../core/contracts'
import { smooth, wallFoot, waterfalls } from './landform'
import { curve, ringSpot } from './ringline'

// Where water runs, seen from above. Each waterfall has a spring in the upper wall, a stream across
// the bench, a pool beside the road and a culvert under it. From there a brook crosses the valley:
// the second joins the first, and that one reaches the lake.
export const streams = waterfalls.map((s, k) => {
  const { x, z, ux, uz } = ringSpot(s, 0)
  return { s, x, z, ux, uz, foot: wallFoot(s), top: 44, width: 4.2 - k * .6 }
})
export type Stream = (typeof streams)[number]
export const pools = streams.map(({ s }) => {
  const { x, z } = ringSpot(s, 4.5)
  return { x, z, r: 2.8 }
})
// Mouth of each culvert, on the face of the wall over the valley.
export const outlets = streams.map(({ s }) => ringSpot(s, -11.5))

export type Bend = Point & { s: number, half: number }
const mouth = (k: number): [number, number] => [outlets[k]!.x, outlets[k]!.z]
const brook = (k: number, bends: [number, number][], from: number, to: number): Bend[] => {
  const line = curve([mouth(k), ...bends], false), length = line[line.length - 1]!.s
  // Wide where the jet lands, then a narrow bed that grows on its way.
  return line.map(p => ({ ...p, half: from + (to - from) * p.s / length + 1.1 * smooth(1 - Math.abs(p.s - 5) / 5) }))
}
const away = (k: number, out: number): [number, number] => {
  const p = ringSpot(streams[k]!.s, -9 - out)
  return [p.x, p.z]
}
export const brooks = [
  brook(0, [away(0, 8), [-43, 59], [-37.5, 48], [-34, 40], [-33, 33], [-31, 24], [-27.5, 14], [-27, 3], [-29, -8], [-28.5, -18], [-31, -28], [-31, -37]], 1, 2.1),
  brook(1, [away(1, 8), [-2, 86], [-9, 77.5], [-17, 70], [-23.5, 62.5], [-26, 53.5], [-28.8, 46], [-34, 40.8]], .9, 1.2),
] as const
// The first metres are the wall itself.
export const landing = 4.6

// Upper streams as the same kind of line, from the spring to the lip of the lower wall.
export const headwaters = streams.map(o => Array.from({ length: Math.floor(o.top - o.foot - 2.5) + 1 }, (_, i): Bend => {
  const out = o.top - i
  return { x: o.x + o.uz * out, z: o.z - o.ux * out, s: i, half: o.width / 2 * (1 + .1 * Math.sin(out * .9 + o.s)) - .25 }
}))

// `sunk`: the most the water may stand at some points, as [metres along, level], to dig a small ravine.
export type Bed = { line: readonly Bend[], from: number, sunk: readonly (readonly [number, number])[] }
const ravines = [[[4, 8.4], [24, 5.3], [33, 3.7], [42, 2.6], [64, 1.9], [104, -.4]], []] as const
export const beds: readonly Bed[] = [...headwaters.map(line => ({ line, from: 0, sunk: [] })), ...brooks.map((line, k) => ({ line, from: landing, sunk: ravines[k]! }))]

// Pieces of every bed, indexed by eight-metre squares.
const cell = 8, reach = 12
const cells = new Map<number, [bed: number, piece: number][]>(), square = (cx: number, cz: number) => (cx + 5000) * 10000 + cz + 5000
beds.forEach(({ line, from }, k) => {
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!
    if (b.s <= from) continue
    for (let cx = Math.floor((Math.min(a.x, b.x) - reach) / cell); cx <= Math.floor((Math.max(a.x, b.x) + reach) / cell); cx++)
      for (let cz = Math.floor((Math.min(a.z, b.z) - reach) / cell); cz <= Math.floor((Math.max(a.z, b.z) + reach) / cell); cz++) {
        const key = square(cx, cz)
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key)!.push([k, i])
      }
  }
})
export type BedHit = { bed: number, piece: number, t: number, distance: number, half: number, s: number }
// The closest point of each bed within reach.
export function bedsNear({ x, z }: Point): BedHit[] {
  const found: BedHit[] = []
  for (const [bed, piece] of cells.get(square(Math.floor(x / cell), Math.floor(z / cell))) ?? []) {
    const a = beds[bed]!.line[piece - 1]!, b = beds[bed]!.line[piece]!, dx = b.x - a.x, dz = b.z - a.z
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)))
    const distance = Math.hypot(x - a.x - dx * t, z - a.z - dz * t), known = found.find(h => h.bed === bed)
    if (known && known.distance <= distance) continue
    const hit = { bed, piece, t, distance, half: a.half + (b.half - a.half) * t, s: a.s + (b.s - a.s) * t }
    if (known) Object.assign(known, hit)
    else if (distance < reach) found.push(hit)
  }
  return found
}

// Includes the walls that water falls down.
export const nearWater = (p: Point, margin: number) =>
  pools.some(o => Math.hypot(p.x - o.x, p.z - o.z) < o.r + margin)
  || bedsNear(p).some(hit => hit.distance < hit.half + margin)
  || outlets.some(o => Math.hypot(p.x - o.x, p.z - o.z) < 2 + margin)
  || streams.some(o => {
    const out = (p.x - o.x) * o.uz - (p.z - o.z) * o.ux, side = (p.x - o.x) * o.ux + (p.z - o.z) * o.uz
    return out > 0 && out < o.foot + 4 && Math.abs(side) < o.width / 2 + margin
  })
