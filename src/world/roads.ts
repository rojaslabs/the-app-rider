import type { Point } from '../core/contracts'
import { natural, smooth, summit } from './landform'
import { curve, ringPoints, step } from './ringline'

export type Road = { points: readonly Point[], width: number, surface: 'street' | 'trail' }
export type RoadPoint = Point & { y: number, s: number } // s: metres from the start
export type Route = Omit<Road, 'points'> & {
  name: string, points: readonly RoadPoint[], length: number, closed: boolean
  deadEnd: boolean // ends at a door or a viewpoint instead of another road
  // Metres over which the surface follows the existing ground before taking its own profile.
  ease: [start: number, end: number]
}

const waterline = -29
// Average the ground along the way, so the road glides over small lumps.
function profile(points: readonly (Point & { s: number })[], closed: boolean, reach: number, floor: number, ends?: readonly [number | undefined, number | undefined]) {
  const raw = points.map(p => Math.max(floor, natural(p.x, p.z)))
  const n = points.length, k = Math.round(reach / step)
  // The bridge arches over the water between the two shores.
  const wet = points.map((p, i) => p.z < waterline + 3 ? i : -1).filter(i => i >= 0)
  const total = points[n - 1]!.s
  let y = raw
  for (let pass = 0; pass < 2; pass++) {
    y = y.map((_, i) => {
      let sum = 0, weight = 0
      for (let d = -k; d <= k; d++) {
        const j = closed ? (i + d + n - 1) % (n - 1) : i + d
        if (j < 0 || j >= n) continue
        const w = k + 1 - Math.abs(d)
        sum += w * y[j]!
        weight += w
      }
      return sum / weight
    })
  }
  if (closed && wet.length) {
    const first = wet[0]!, last = wet[wet.length - 1]!
    for (const i of wet) y[i] = y[i]! + 4.7 * Math.sin(Math.PI * (i - first) / (last - first)) ** 1.35
  }
  const [from, to] = ends ?? []
  return y.map((value, i) => {
    const s = points[i]!.s
    if (from !== undefined) value += (from - y[0]!) * smooth(1 - s / 26)
    if (to !== undefined) value += (to - y[n - 1]!) * smooth(1 - (total - s) / 26)
    return value
  })
}

const ramp = (t: number) => .85 * t + .15 * smooth(t)

function route(name: string, surface: Road['surface'], width: number, points: readonly (readonly [number, number])[],
  options: { closed?: boolean, reach?: number, ease?: [number, number], ends?: readonly [number | undefined, number | undefined], bumps?: boolean, climb?: number, deadEnd?: boolean } = {}): Route {
  const { closed = false, reach = 15, ease = [0, 0], ends, bumps, climb, deadEnd = false } = options
  const line = curve(points, closed)
  const y = profile(line, closed, reach, surface === 'street' ? 1.1 : .25, ends)
  const length = line[line.length - 1]!.s
  // A steady ramp from the first level to the last.
  if (climb !== undefined) {
    const from = ends?.[0] ?? y[0]!, level = ends?.[0] === undefined ? 14 : 9
    line.forEach((p, i) => {
      const t = (p.s - level) / (length - level - 6)
      if (t > 0) y[i] = from + (climb - from) * ramp(Math.min(1, t))
      else if (ends?.[0] !== undefined) y[i] = from
    })
  }
  return {
    name, surface, width, closed, ease, length, deadEnd,
    points: line.map((p, i) => ({ ...p, y: y[i]! + (bumps ? rollers(p.s, length) : 0) })),
  }
}

// Rolling lumps of the bike park, faded out near both ends.
const rollers = (s: number, length: number) => .3 * (1 - Math.cos(s * Math.PI * 2 / 12)) * smooth((s - 14) / 8) * smooth((length - s - 14) / 8)

const at = (r: Route, x: number, z: number) => {
  const far = (p: RoadPoint) => Math.hypot(p.x - x, p.z - z)
  return [...r.points].sort((a, b) => far(a) - far(b))[0]!
}

export const ring = route('ring', 'street', 9, ringPoints, { closed: true, reach: 15 })

const junction = (x: number, z: number) => at(ring, x, z)
const west = junction(-62, 33), east = junction(107, 33), south = junction(45, 111)
const camp = junction(-64, -2), beach = junction(97, -28), hill = junction(-65, 3), cape = junction(105, -12)

const avenues = [
  route('west', 'street', 7, [[0, 33], [-16, 33], [-40, 33.5], [west.x, west.z]], { ease: [16, 0], climb: west.y }),
  route('east', 'street', 7, [[44, 33], [60, 33], [84, 32.5], [east.x, east.z]], { ease: [16, 0], ends: [undefined, east.y] }),
  route('south', 'street', 7, [[44.5, 40], [44.5, 56], [46, 82], [south.x, south.z]], { ease: [18, 0], ends: [undefined, south.y] }),
]
const joined = (r: Route, x: number, z: number) => at(r, x, z)
const parkWest = joined(avenues[2]!, 45.4, 74), parkEast = joined(avenues[1]!, 84, 32.5)
const woods = joined(avenues[0]!, -45, 33.4)
const paths = [
  // Along the beach, from the corner of town to the lighthouse.
  route('coast', 'trail', 3.4, [[46, -25.6], [58, -26], [74, -25.4], [88, -26], [beach.x, beach.z]], { reach: 8, ease: [8, 0], ends: [undefined, beach.y] }),
  route('lighthouse', 'trail', 3.4, [[cape.x, cape.z], [109, -11.5], [112.6, -13.6], [114, -16.6]], { reach: 5, ends: [cape.y, undefined], deadEnd: true }),
  // Through the pines and past the campsite.
  route('forest', 'trail', 3.4, [[woods.x, woods.z], [-43, 21], [-38, 7], [-42, -8], [-53, -6], [camp.x, camp.z]],
    { reach: 7, ends: [woods.y, camp.y] }),
  // Rollers through the fields.
  route('park', 'trail', 4, [[parkWest.x, parkWest.z], [58, 79], [74, 79], [85, 69], [86, 54], [84.5, 42], [parkEast.x, parkEast.z]],
    { reach: 9, ends: [parkWest.y, parkEast.y], bumps: true }),
  // Zigzag up the bench, between the lower and the upper cliffs.
  route('lookout', 'trail', 3.4, [[hill.x, hill.z], [-76, 3], [-88, 11], [-94, 24], [-86, 35], [-79, 46], [-86, 57], [-97, 65], [-97, 78], [-86, 86], [-76, 85]],
    { reach: 7, ends: [hill.y, undefined], climb: summit, deadEnd: true }),
]
// Short ways in: the forecourt of the service station, the barn and the mill.
const pumps = junction(61, 109), barnyard = junction(111, 60), sails = joined(paths[3]!, 68, 79.5)
const spurs = [
  route('station', 'street', 15, [[pumps.x, pumps.z], [61.6, 114], [62, 121.8]], { reach: 3, ends: [pumps.y, 9.2], deadEnd: true }),
  route('farm', 'trail', 3.6, [[barnyard.x, barnyard.z], [115, 61.4], [118.6, 63]], { reach: 4, ends: [barnyard.y, undefined], deadEnd: true }),
  route('mill', 'trail', 3, [[sails.x, sails.z], [69.8, 83], [70.4, 87]], { reach: 4, ends: [sails.y, undefined], deadEnd: true }),
]
export const routes: readonly Route[] = [ring, ...avenues, ...paths, ...spurs]

type Piece = { route: Route, a: RoadPoint, b: RoadPoint, rank: number }
export type RoadHit = { route: Route, distance: number, side: number, s: number, y: number, x: number, z: number, own: number, rank: number, past: boolean }

// Pieces indexed by eight-metre cells, each listed wherever it can matter.
const cell = 8, influence = 22
const cells = new Map<string, Piece[]>()
routes.forEach((r, rank) => {
  for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1]!, b = r.points[i]!, reach = influence + 1
    for (let cx = Math.floor((Math.min(a.x, b.x) - reach) / cell); cx <= Math.floor((Math.max(a.x, b.x) + reach) / cell); cx++) {
      for (let cz = Math.floor((Math.min(a.z, b.z) - reach) / cell); cz <= Math.floor((Math.max(a.z, b.z) + reach) / cell); cz++) {
        const key = cx + ',' + cz
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key)!.push({ route: r, a, b, rank })
      }
    }
  }
})

// Asked for thousands of times while the land is built, so it stays apart from the full answer.
function distanceTo({ a, b }: Piece, p: Point) {
  const dx = b.x - a.x, dz = b.z - a.z, px = p.x - a.x, pz = p.z - a.z
  const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / (dx * dx + dz * dz)))
  return Math.sqrt((px - dx * t) ** 2 + (pz - dz * t) ** 2)
}

function probe({ route: r, a, b, rank }: Piece, p: Point): RoadHit {
  const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (length * length)))
  const x = a.x + dx * t, z = a.z + dz * t, s = a.s + (b.s - a.s) * t
  const side = ((p.x - a.x) * -dz + (p.z - a.z) * dx) / length
  const own = Math.min(r.ease[0] ? smooth((s - 5) / r.ease[0]) : 1, r.ease[1] ? smooth((r.length - s - 5) / r.ease[1]) : 1)
  // Beyond the end of a road that stops in the middle of another one.
  const past = !r.closed && ((s <= 0 && r.ease[0] === 0) || s >= r.length) && Math.hypot(p.x - x, p.z - z) > .01
  return { route: r, distance: Math.hypot(p.x - x, p.z - z), side, s, y: a.y + (b.y - a.y) * t, x, z, own, rank, past }
}

// Every road within reach, once each, with the closest point on it.
export function roadsNear(p: Point) {
  const found: { piece: Piece, away: number }[] = []
  for (const piece of cells.get(Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell)) ?? []) {
    const away = distanceTo(piece, p)
    if (away - piece.route.width / 2 >= influence) continue
    const known = found.find(o => o.piece.route === piece.route)
    if (!known) found.push({ piece, away })
    else if (away < known.away) Object.assign(known, { piece, away })
  }
  return found.map(o => probe(o.piece, p))
}

// The road at a point: the widest one covering it, or else whichever edge is closest.
export function roadAt(p: Point, margin = influence): RoadHit | undefined {
  const pieces = cells.get(Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell))
  if (!pieces) return
  let best: RoadHit | undefined, edge = Infinity, order = Infinity
  for (const piece of pieces) {
    const out = distanceTo(piece, p) - piece.route.width / 2
    if (out > margin || out > Math.max(edge, 0)) continue
    const hit = probe(piece, p)
    // No road reaches back beyond the one it starts from.
    if (hit.past && hit.s <= 0) continue
    const inside = out <= 0, covered = edge <= 0
    const better = inside && covered ? piece.rank < order || (piece.rank === order && out < edge) : out < edge
    if (better) { best = hit; edge = out; order = piece.rank }
  }
  return best
}

export const townRoad = ({ x, z }: Point) => {
  const dx = Math.abs(x - 22) - 22, dz = Math.abs(z - 8) - 32
  return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.abs(Math.max(dx, dz))
}
export const onBridge = (z: number) => z < waterline

// Level of the finished surface, valid across the road and a little beyond.
export function roadLevel(hit: RoadHit, p: Point) {
  let level = hit.y
  if (hit.own < 1) {
    const land = natural(p.x, p.z)
    level = land + (hit.y - land) * hit.own
  }
  if (!hit.rank) return level
  // Minor roads lean into the major one they meet, without a step at its edge.
  for (const main of roadsNear(p)) {
    if (main.rank >= hit.rank || main.past) continue
    const t = 1 - smooth((main.distance - main.route.width / 2) / 9)
    if (t && main.own >= 1) level += (main.y - level) * t
  }
  return level
}

// Clear ground for scenery: no road within `margin` metres of its edge.
export const clearOfRoads = (p: Point, margin: number) => {
  const hit = roadAt(p, margin)
  return !hit || hit.distance - hit.route.width / 2 > margin
}
