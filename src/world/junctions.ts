import type { Point } from '../core/contracts'
import { blockSide } from './block'
import { natural } from './landform'
import { cityHosts, clearOfRoads, highways, ring, roadLevel, roadsNear, routes, townRoad, type RoadHit, type Route } from './roads'

// Where a street opens into another one. Around each meeting point the asphalt is a single surface
// with rounded corners: everything here follows from the distance to the edge of that shape.
type Arm = { route: Route, tip: Point, at: number, first: boolean, side: number, half: number, r: number, reach: number, along: number }
export type Junction = { x: number, z: number, host: Route | undefined, half: number, arms: Arm[], radius: number }
const town = 5 // half width of the loop of the villa

const loop = (p: Point): Pick<RoadHit, 'distance' | 'side' | 's'> => {
  const side = blockSide(p.x, p.z)
  return { distance: Math.abs(side), side, s: 0 }
}
const on = (route: Route | undefined, p: Point) => route ? roadsNear(p).find(hit => hit.route === route) : loop(p)
const lap = (host: Route | undefined, d: number) => host?.closed ? d - host.length * Math.round(d / host.length) : d

const streets = [ring, ...highways, ...cityHosts], corner = { station: 3, port: 4, market: 4 } as Record<string, number>
const arms = routes.filter(r => r.surface === 'street' && !r.closed && r.name !== 'pier').flatMap(route => [true, false].flatMap((first): (Arm & { host: Route | undefined, hostHalf: number })[] => {
  if (!first && route.deadEnd) return []
  const tip = route.points[first ? 0 : route.points.length - 1]!, inner = route.points[first ? 3 : route.points.length - 4]!
  // Avenues start in the villa; everything else, on another road.
  const inTown = first && townRoad(tip) < 1.5
  let host: Route | undefined, at = 0, best = Infinity
  if (!inTown) for (const o of streets) if (o !== route) for (const p of o.points) {
    const d = Math.hypot(p.x - tip.x, p.z - tip.z)
    if (d < best) { best = d; host = o; at = p.s }
  }
  const hostHalf = host ? host.width / 2 : town, half = route.width / 2, r = inTown ? 3 : corner[route.name] ?? 5
  const near = on(host, inner)
  // How squarely they meet: sharp angles need more room.
  const l = Math.hypot(inner.x - tip.x, inner.z - tip.z), sine = Math.max(.45, Math.min(1, Math.abs(near?.side ?? l) / l)), cosine = Math.sqrt(1 - sine * sine)
  return [{ route, tip: { x: tip.x, z: tip.z }, at, first, side: Math.sign(near?.side ?? 1), half, r, host, hostHalf, reach: (r + hostHalf + half * cosine) / sine + 1.6, along: (r + half + hostHalf * cosine) / sine + 1.6 }]
}))
// Junctions that touch are drawn as one.
export const junctions: readonly Junction[] = arms.reduce<Junction[]>((all, { host, hostHalf, ...arm }) => {
  const same = all.find(o => o.host === host && o.arms.some(b => host ? Math.abs(lap(host, b.at - arm.at)) < b.along + arm.along : Math.hypot(b.tip.x - arm.tip.x, b.tip.z - arm.tip.z) < 16))
  if (same) same.arms.push(arm)
  else all.push({ x: 0, z: 0, radius: 0, host, half: hostHalf, arms: [arm] })
  return all
}, [])
for (const o of junctions) {
  o.x = o.arms.reduce((sum, a) => sum + a.tip.x, 0) / o.arms.length
  o.z = o.arms.reduce((sum, a) => sum + a.tip.z, 0) / o.arms.length
  o.radius = Math.max(...o.arms.map(a => Math.hypot(a.tip.x - o.x, a.tip.z - o.z) + Math.max(a.reach, o.host ? a.along : 0))) + 3
}

const cell = 8, cells = new Map<number, Junction[]>(), square = (i: number, j: number) => (i + 500) * 1000 + j + 500
for (const o of junctions)
  for (let i = Math.floor((o.x - o.radius) / cell); i <= Math.floor((o.x + o.radius) / cell); i++)
    for (let j = Math.floor((o.z - o.radius) / cell); j <= Math.floor((o.z + o.radius) / cell); j++) {
      const list = cells.get(square(i, j))
      if (list) list.push(o)
      else cells.set(square(i, j), [o])
    }
const none: readonly Junction[] = []
export const junctionsNear = (p: Point) => cells.get(square(Math.floor(p.x / cell), Math.floor(p.z / cell))) ?? none

export type Spot = {
  rim: number // metres to the edge of the asphalt, negative inside
  out: number // the same for the main road alone
  host: Pick<RoadHit, 'distance' | 'side' | 's'>
  arms: readonly Side[] // side roads on this side of the main one, the closest first
}
// A side road as seen from a spot: `s` metres from the middle of the main road, `b` from its edge.
type Side = { arm: Arm, hit: RoadHit, s: number, b: number }
// How a spot lies with respect to a junction, or nothing if it is out of its reach.
export function spotAt(o: Junction, p: Point): Spot | undefined {
  const host = on(o.host, p)
  if (!host) return
  const out = host.distance - o.half
  let rim = out, inside = false
  const sides: Side[] = []
  const near = roadsNear(p)
  for (const a of o.arms) {
    if (o.host && Math.abs(lap(o.host, host.s - a.at)) < a.along && out < 1.4) inside = true
    if (host.side * a.side < 0) continue
    const own = near.find(h => h.route === a.route)
    if (!own) continue
    const from = a.first ? own.s : a.route.length - own.s, b = Math.abs(own.side) - a.half
    if (from > a.reach + 4) continue
    if (from < a.reach && b < 1.4) inside = true
    // Union of both roads with the corner between them rounded off.
    rim = Math.max(a.r, Math.min(rim, b)) - Math.hypot(Math.max(0, a.r - rim), Math.max(0, a.r - b))
    sides.push({ arm: a, hit: own, s: from, b })
  }
  if (!inside && !(rim < 1 && out < 9)) return
  return { rim, out, host, arms: sides.sort((a, b) => a.b - b.b) }
}

// The rounded corners belong to no road, but wheels need them: distance to their edge and level.
export function cornerAt(p: Point): { rim: number, level: number, own: number } | undefined {
  for (const o of junctionsNear(p)) {
    const spot = spotAt(o, p)
    const hit = spot?.arms[0]?.hit
    if (!spot || !hit || spot.rim > .9) continue
    const { host, out } = spot, aside = Math.max(0, Math.abs(hit.side) - hit.route.width / 2), over = Math.max(0, out)
    const main = o.host ? roadLevel(host as RoadHit, p) : natural(p.x, p.z), own = roadLevel(hit, p)
    const a = 1 / (over + .05), b = 1 / (aside + .05)
    return { rim: spot.rim, own: hit.own, level: (main * a + own * b) / (a + b) }
  }
}

// Whether the ribbon of a road leaves this cross-section to the drawing of a junction.
export function handedOver(route: Route, p: Point, s: number, margin = 1.3) {
  return junctionsNear(p).some(o => o.arms.some(a => a.route === route
    ? (a.first ? s : route.length - s) < a.reach - margin
    : o.host === route && Math.abs(lap(route, s - a.at)) < a.along - margin))
}

// Clear ground for scenery, away from the roads and from the corners between them.
export const clearGround = (p: Point, margin: number) => clearOfRoads(p, margin) && (cornerAt(p)?.rim ?? Infinity) > margin

// Metres to the closest edge of any asphalt, negative on it. Gravel ends exactly there.
export function offAsphalt(p: Point) {
  let gap = Math.min(townRoad(p) - town, cornerAt(p)?.rim ?? Infinity)
  for (const hit of roadsNear(p)) if (hit.route.surface === 'street' && !hit.past) gap = Math.min(gap, hit.distance - hit.route.width / 2)
  return gap
}
