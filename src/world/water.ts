import { dotAt } from './climate'
import type { Point } from '../core/contracts'
import { beds, headwaters, landing, pools, streams, type Bend } from './pools'
import { botanicPond, canyonOasis, canyonOasisAt, gardenBridgeHeight, lagoon, lagoonAt, mysticLagoon, mysticLagoonAt, tulipCanal } from './country'
import { forestBrookAt } from './mysticBrooks'
import { basins, groundHeight, height, lakeLevel, levels } from './relief'
import { ringSpot } from './ringline'
import { roadAt, townRoad } from './roads'

export type Flow = Point & {
  ux: number, uz: number // across the stream
  half: number, y: number
  fall: number // 0 running over the ground, 1 in the air
  time: number // seconds a drop takes to get here from the top
}
const step = .25, pace = 2.6

// Water keeps to its bed until the ground drops away faster than a jet would. Anything painted
// along `time` speeds up with the water.
function run(line: readonly Bend[], bed: (i: number, t: number, p: Point) => number, start?: number) {
  const points: Flow[] = []
  let y = start, drop = 0, time = 0
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!, length = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(length / step))
    // Turn gently from one piece to the next.
    const c = line[Math.max(0, i - 2)]!, d = line[Math.min(line.length - 1, i + 1)]!
    const from = Math.atan2(b.x - c.x, b.z - c.z), to = from + Math.atan2(Math.sin(Math.atan2(d.x - a.x, d.z - a.z) - from), Math.cos(Math.atan2(d.x - a.x, d.z - a.z) - from))
    for (let k = 0; k < n; k++) {
      const t = k / n, p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, floor = bed(i, t, p), h = length / n
      const before = y ?? floor, air = before - drop * h - .5 * 9.81 * (h / pace) ** 2
      if (floor >= air) {
        y = floor
        drop = Math.min(2, Math.max(0, (before - y) / h)) * .5
      } else {
        y = air
        drop += 9.81 * h / pace ** 2
      }
      const way = from + (to - from) * t
      time += Math.hypot(h, y - before) / (1.5 + pace * Math.min(drop, 3))
      points.push({ ...p, ux: Math.cos(way), uz: -Math.sin(way), half: a.half + (b.half - a.half) * t, y, fall: Math.min(1, drop / 2.4), time })
    }
  }
  return points
}

const level = (bed: number, i: number, t: number) => levels[bed]![i - 1]! + (levels[bed]![i]! - levels[bed]![i - 1]!) * t
// From each spring to the pool beside the road, and from each culvert to the lake.
export const courses: readonly (readonly Flow[])[] = [
  ...streams.map((o, k) => {
    const line = headwaters[k]!, last = line[line.length - 1]!, end = ringSpot(o.s, 3.4)
    const wall = Array.from({ length: Math.ceil(Math.hypot(end.x - last.x, end.z - last.z)) }, (_, i) => ({
      x: last.x - o.uz * (i + 1), z: last.z + o.ux * (i + 1), s: last.s + i + 1, half: last.half,
    }))
    const points = run([...line, ...wall], (i, t, p) => i < line.length ? level(k, i, t) : Math.max(basins[k]!.level, height(p) + .1))
    return points.slice(0, points.findIndex((p, i) => i / 4 > line.length && p.y <= basins[k]!.level + .01) + 1)
  }),
  ...streams.map((_, k) => {
    const foot = levels[k + 2]!.find(y => !Number.isNaN(y))!
    return run(beds[k + 2]!.line, (i, t, p) =>
      beds[k + 2]!.line[i - 1]!.s < landing ? Math.max(foot, height(p) + .1) : level(k + 2, i, t), basins[k]!.level - .55)
  }),
]
// Where each course lands after its last leap, for foam and spray.
export const landings = courses.map((course, k) => {
  const wet = course.map((p, i) => p.fall > .55 ? i : -1).filter(i => i >= 0 && (k < 2 || i < 60))
  const i = Math.min(course.length - 1, (wet.at(-1) ?? 0) + 1), lip = course.slice(0, i).map(p => p.fall < .1).lastIndexOf(true)
  return { ...course[i]!, lip: course[Math.max(0, lip)]!.time }
})

// The same noise the shaders read, to find the puddles they paint.
function grain(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), ease = (t: number) => t * t * (3 - 2 * t)
  const u = ease(x - i), v = ease(y - j)
  return (dotAt(i, j) * (1 - u) + dotAt(i + 1, j) * u) * (1 - v) + (dotAt(i, j + 1) * (1 - u) + dotAt(i + 1, j + 1) * u) * v
}
const puddle = ({ x, z }: Point) => grain(x * .37, z * .37) * .72 + grain(x * 1.3, z * 1.3) * .28

export type Water = { kind: 'stream' | 'pool' | 'puddle', level: number, depth: number, drift: Point }
const still = { x: 0, z: 0 }

// Points of every course by two-metre squares.
const cell = 2, cells = new Map<string, Flow[]>()
for (const course of courses) for (const p of course) {
  const key = Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell)
  if (!cells.has(key)) cells.set(key, [])
  cells.get(key)!.push(p)
}

// Water a wheel or a boot can touch at this spot, if any. `wet` is how soaked the streets are.
export function waterAt(p: Point, wet = 0): Water | undefined {
  for (const [k, { x, z, r }] of pools.entries()) {
    const depth = Math.hypot(p.x - x, p.z - z) < r + 1 ? basins[k]!.level - groundHeight(p) : 0
    if (depth > .02) return { kind: 'pool', level: basins[k]!.level, depth, drift: still }
  }
  if (p.z < -29) {
    // Out on the bridge or the pier there is a deck in between.
    const floor = groundHeight(p), depth = lakeLevel - floor
    if (depth > .02 && height(p) - floor < .5) return { kind: 'pool', level: lakeLevel, depth, drift: still }
  }
  if (lagoonAt(p.x, p.z) < 1.1) {
    const depth = lagoon.level - groundHeight(p)
    if (depth > .02) return { kind: 'pool', level: lagoon.level, depth, drift: still }
  }
  if (mysticLagoonAt(p.x, p.z) < 1.1) {
    const depth = mysticLagoon.level - groundHeight(p)
    if (depth > .02) return { kind: 'pool', level: mysticLagoon.level, depth, drift: still }
  }
  if (canyonOasisAt(p.x, p.z) < 1.05) {
    const depth = canyonOasis.level - groundHeight(p)
    if (depth > .02) return { kind: 'pool', level: canyonOasis.level, depth, drift: still }
  }
  if (gardenBridgeHeight(p.x, p.z, -Infinity) === undefined) {
    if (Math.abs(p.x - tulipCanal.x) < tulipCanal.halfW && Math.abs(p.z - tulipCanal.z) < tulipCanal.halfL) {
      return { kind: 'pool', level: tulipCanal.level, depth: .22, drift: still }
    }
    if (Math.hypot((p.x - botanicPond.x) / botanicPond.w, (p.z - botanicPond.z) / botanicPond.d) < 1) {
      return { kind: 'pool', level: botanicPond.level, depth: .24, drift: still }
    }
  }
  const woodlandBrook = forestBrookAt(p)
  if (woodlandBrook) return woodlandBrook
  let near: Flow | undefined, gap = Infinity
  const cx = Math.floor(p.x / cell), cz = Math.floor(p.z / cell)
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const q of cells.get((cx + i) + ',' + (cz + j)) ?? []) {
    const d = Math.hypot(q.x - p.x, q.z - p.z)
    if (d < gap) { gap = d; near = q }
  }
  if (near && gap < near.half + .5 && near.fall < .5) {
    const depth = near.y - height(p)
    // Below a bridge there is water, but not for whoever is on top.
    if (depth > .02) return { kind: 'stream', level: near.y, depth, drift: { x: -near.uz * 1.3, z: near.ux * 1.3 } }
  }
  if (wet > .35 && (townRoad(p) < 5 || roadAt(p, 0)?.route.surface === 'street') && puddle(p) > .645)
    return { kind: 'puddle', level: height(p) + .012, depth: .02, drift: still }
}
